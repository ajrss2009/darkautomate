/**
 * CANVAS DE NÓS + AGENTE DIRETOR (ideia da Freezone do DramaClaw, código próprio).
 * - o canvas desenha a rota do projeto: cada etapa é um bloco, cada dependsOn é uma seta;
 * - o agente diretor recebe um pedido ("roteiro → 8 beats → áudio de cada beat → vídeo → montagem") e devolve uma
 *   rota NOVA (não grava nem roda: o usuário revisa no canvas, salva e manda rodar);
 * - stepOutputs mostra no bloco o que a etapa já produziu (arquivos principais por tipo de etapa).
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Binding, HarnessBinding, Project, Route, RouteStep, Settings, StepKind } from '../shared/types';
import { ALL_STEP_KINDS, validateRoute } from './library';
import { resolveHarness, runHarness } from './harness';

export interface CatalogStep { kind: StepKind; label: string; scope: 'project' | 'scene'; bindings: Binding[]; params: Record<string, unknown>; from: string }

/** Escopo padrão de um tipo de etapa (função pura). */
export function defaultScope(kind: StepKind): 'project' | 'scene' {
  return (['image', 'video', 'code_scene', 'motion_graphics', 'narration', 'sfx', 'stock_media'] as StepKind[]).includes(kind) ? 'scene' : 'project';
}

const bindingKey = (b: Binding | undefined) => (b ? JSON.stringify(b) : '');
/** Nome curto de um executor para o bloco/menus (função pura). */
export function bindingLabel(b: Binding | undefined): string {
  if (!b) return '—';
  const o = b as unknown as Record<string, unknown>;
  switch (b.type) {
    case 'harness': return `${o['harness']}${o['model'] ? '/' + o['model'] : ''}`;
    case 'comfyui': return `ComfyUI · ${String(o['workflow'] ?? '').replace(/\.json$/, '')}`;
    case 'wan2gp': return `Wan2GP · ${String(o['template'] ?? '').replace(/^wan2gp-|\.json$/g, '')}`;
    case 'builtin': return `app · ${o['tool']}`;
    case 'flow': return o['site'] === 'guru' ? `Guru · ${o['model'] ?? ''}` : 'Flow';
    case 'api': return `API · ${o['provider'] ?? ''}`;
    default: return b.type;
  }
}

/** Catálogo de etapas-modelo: uma por (tipo, executor principal) tirada das rotas da biblioteca. Função pura. */
export function stepCatalog(routes: Route[], max = 160): CatalogStep[] {
  const out: CatalogStep[] = [];
  const seen = new Set<string>();
  for (const r of routes) for (const st of r.steps ?? []) {
    const k = `${st.kind}|${bindingKey(st.bindings?.[0])}`;
    if (seen.has(k) || !st.bindings?.length) continue;
    seen.add(k);
    out.push({ kind: st.kind, label: st.label, scope: st.scope, bindings: st.bindings, params: st.params ?? {}, from: r.name });
    if (out.length >= max) return out;
  }
  return out;
}

/** Pedido ao modelo: tipos de etapa, executores conhecidos por tipo, a rota atual e o pedido. Função pura. */
export function directorPrompt(route: Route, catalog: CatalogStep[], request: string, project?: Pick<Project, 'name' | 'idea' | 'aspect' | 'targetDurationSec' | 'language'>): string {
  const byKind = new Map<string, string[]>();
  catalog.forEach((c, i) => { const l = byKind.get(c.kind) ?? []; if (l.length < 6) l.push(`#${i} ${bindingLabel(c.bindings[0])} — ${c.label}`); byKind.set(c.kind, l); });
  return [
    'Você é o AGENTE DIRETOR do Dark Automate (estúdio de vídeo por IA). Monte a ROTA de produção (etapas ligadas) que o usuário pede.',
    'Responda SÓ com um bloco ```json``` no formato:',
    '{"explain":"<1 a 3 frases em pt-BR dizendo o que montou>","steps":[{"id":"script","kind":"script","label":"Roteiro","scope":"project","dependsOn":[],"use":12}]}',
    'Regras:',
    `- "kind" é um destes: ${ALL_STEP_KINDS.join(', ')}.`,
    '- "id" curto em minúsculas (a-z, 0-9, _ ou -), único. "dependsOn" só com ids da própria lista, sem ciclos.',
    '- "scope": "scene" para etapas feitas cena a cena (image, video, narration, sfx…); "project" para o resto.',
    '- "use": número do executor do catálogo abaixo (#N) do mesmo tipo; se a etapa já existe na rota atual e o pedido não muda o executor, repita o mesmo id e omita "use" (o app mantém o executor dela).',
    '- "beats"/"cenas" viram o plano de cenas (scene_plan) e as etapas por cena (scope "scene"); "montagem" é edit; "áudio de cada beat" é narration por cena.',
    '- Não invente executores. Não rode nada: o usuário revisa e manda rodar.',
    '',
    project ? `## Projeto\n${project.name} — ${project.aspect ?? ''} · ${project.targetDurationSec ?? '?'} s · ${project.language ?? ''}\nIdeia: ${(project.idea ?? '').slice(0, 600)}` : '',
    '',
    '## Rota atual',
    ...(route.steps ?? []).map((s) => `- ${s.id} (${s.kind}, ${s.scope}) ← [${s.dependsOn.join(', ')}] · ${bindingLabel(s.bindings?.[0])}${s.enabled ? '' : ' · DESLIGADA'}`),
    '',
    '## Catálogo de executores por tipo',
    ...[...byKind].map(([k, l]) => `${k}:\n  ${l.join('\n  ')}`),
    '',
    `## Pedido\n${request}`,
  ].join('\n');
}

/** JSON do modelo → rota válida (mantém executores das etapas que já existiam). Função pura. */
export function parseDirectorRoute(text: string, current: Route, catalog: CatalogStep[]): { route: Route; explain: string; errors: string[] } {
  const m = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  const raw = (m?.[1] ?? text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)).trim();
  let j: { explain?: unknown; steps?: unknown };
  try { j = JSON.parse(raw) as typeof j; } catch { return { route: current, explain: '', errors: ['o agente não devolveu um JSON válido'] }; }
  const list = Array.isArray(j.steps) ? j.steps as Array<Record<string, unknown>> : [];
  const used = new Set<string>();
  const slug = (x: unknown, i: number) => {
    let id = String(x ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || `etapa${i + 1}`;
    if (!/^[a-z0-9]/.test(id)) id = `e${id}`;
    let k = id, n = 2; while (used.has(k)) k = `${id}${n++}`; used.add(k); return k;
  };
  const prev = new Map((current.steps ?? []).map((s) => [s.id, s]));
  const steps: RouteStep[] = list.map((o, i) => {
    const id = slug(o['id'], i);
    const kind = (ALL_STEP_KINDS as string[]).includes(String(o['kind'])) ? o['kind'] as StepKind : (prev.get(id)?.kind ?? 'free');
    const old = prev.get(id);
    const pick = Number.isInteger(o['use']) ? catalog[o['use'] as number] : undefined;
    const cat = pick && pick.kind === kind ? pick : undefined;
    const fallback = catalog.find((c) => c.kind === kind);
    const bindings = cat?.bindings ?? (old && old.kind === kind ? old.bindings : fallback?.bindings) ?? [];
    return {
      ...(old && old.kind === kind ? old : {}),
      id, kind,
      label: String(o['label'] ?? old?.label ?? cat?.label ?? kind).slice(0, 120),
      scope: o['scope'] === 'scene' || o['scope'] === 'project' ? o['scope'] : (old?.scope ?? cat?.scope ?? defaultScope(kind)),
      dependsOn: Array.isArray(o['dependsOn']) ? (o['dependsOn'] as unknown[]).map(String) : [],
      enabled: o['enabled'] === false ? false : true,
      bindings: JSON.parse(JSON.stringify(bindings)) as Binding[],
      params: cat ? { ...cat.params } : { ...(old?.params ?? fallback?.params ?? {}) },
      retry: old?.retry ?? { max: 2, backoffMs: 1500 },
      timeoutSec: old?.timeoutSec ?? 1800,
    } as RouteStep;
  });
  /* dependências: só ids conhecidos (o modelo pode citar o id antes de normalizar) */
  const ids = new Set(steps.map((s) => s.id));
  const norm = (d: string) => d.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9_-]+/g, '_');
  for (const s of steps) s.dependsOn = [...new Set(s.dependsOn.map(norm).filter((d) => ids.has(d) && d !== s.id))];
  const route: Route = { ...current, steps };
  return { route, explain: String(j.explain ?? '').slice(0, 800), errors: validateRoute(route) };
}

/** Harness do agente: o das etapas de texto da rota do projeto (o mesmo que o projeto já usa); senão Claude. */
export function directorBinding(route: Route | undefined): HarnessBinding {
  for (const st of route?.steps ?? []) {
    if (!['script', 'scene_plan', 'asset_design', 'brief'].includes(st.kind)) continue;
    const b = st.bindings?.find((x) => x.type === 'harness') as HarnessBinding | undefined;
    if (b) return b;
  }
  return { type: 'harness', harness: 'claude', model: 'sonnet' } as HarnessBinding;
}

export async function directorPlan(s: Settings, routes: Route[], project: Project, draft: Route | undefined, request: string, projectDir: string, signal?: AbortSignal):
  Promise<{ route: Route; explain: string; errors: string[]; harness: string }> {
  const current: Route = (draft?.steps?.length ? draft : project.route) ?? { id: 'rota', name: 'Rota', description: '', videoTypes: [], steps: [] } as unknown as Route;
  const catalog = stepCatalog(routes);
  const b = directorBinding(project.route);
  const { cfg, model, id } = await resolveHarness(s, b);
  const dir = path.join(projectDir, 'prompts');
  fs.mkdirSync(dir, { recursive: true });
  const prompt = directorPrompt(current, catalog, request, project);
  fs.writeFileSync(path.join(dir, 'agente-diretor.txt'), prompt);
  const r = await runHarness(cfg, { cwd: dir, prompt, model, signal: signal ?? new AbortController().signal, timeoutSec: 300 });
  const out = parseDirectorRoute(r.stdout || '', current, catalog);
  if (!r.stdout?.trim()) out.errors.unshift(`o agente (${id}) não respondeu${r.stderr ? `: ${r.stderr.trim().split('\n').pop()?.slice(0, 160)}` : ''}`);
  return { ...out, harness: `${id}${model ? '/' + model : ''}` };
}

/** Arquivos principais que a etapa já produziu (para o bloco do canvas). Até `max`, mais recentes primeiro. */
export function stepOutputs(projectDir: string, step: Pick<RouteStep, 'id' | 'kind'>, max = 4): string[] {
  const p = (...x: string[]) => path.join(projectDir, ...x);
  const ex = (f: string) => fs.existsSync(f) ? [f] : [];
  const inScenes = (rel: (sceneDir: string) => string[]) => {
    let dirs: string[] = [];
    try { dirs = fs.readdirSync(p('scenes')).filter((d) => /^s\d+/i.test(d)).sort(); } catch { return []; }
    return dirs.flatMap((d) => rel(p('scenes', d)).filter((f) => fs.existsSync(f)));
  };
  const out = p('out');
  const byPrefix = (dir: string, re: RegExp) => { try { return fs.readdirSync(dir).filter((f) => re.test(f)).map((f) => path.join(dir, f)); } catch { return []; } };
  let files: string[];
  switch (step.kind) {
    case 'script': case 'ideation': files = ex(p('script.md')); break;
    case 'brief': files = ex(p('brief.md')); break;
    case 'scene_plan': files = ex(p('scenes.json')); break;
    case 'asset_design':
      files = step.id === 'sets' ? ex(p('assets', 'sets.md')) : /ref/.test(step.id) ? byPrefix(p('assets', 'characters'), /\.(png|jpe?g|webp)$/i) : ex(p('assets', 'assets.md'));
      break;
    case 'image': files = inScenes((d) => byPrefix(path.join(d, 'images'), /\.(png|jpe?g|webp)$/i).slice(0, 1)); break;
    case 'video': case 'code_scene': case 'motion_graphics': case 'stock_media': files = inScenes((d) => [path.join(d, 'clips', 'clip.mp4')]); break;
    case 'narration': files = inScenes((d) => [path.join(d, 'audio', 'narration.wav')]); break;
    case 'sfx': files = inScenes((d) => [path.join(d, 'audio', 'sfx.wav')]); break;
    case 'music': files = byPrefix(out, /^music\.(wav|mp3|flac|ogg)$/i); break;
    case 'subtitles': files = ex(path.join(out, 'subtitles.srt')); break;
    case 'edit': files = ex(path.join(out, 'final.mp4')); break;
    case 'thumbnail': files = byPrefix(out, /^thumbnail.*\.(png|jpe?g|webp)$/i); break;
    case 'metadata': files = byPrefix(out, /^metadata.*\.(json|md|txt)$/i); break;
    case 'review': files = ex(p('review.json')); break;
    default: files = [];
  }
  return files.sort((a, b) => { try { return fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs; } catch { return 0; } }).slice(0, max);
}

/** Quantos arquivos a etapa por cena já tem (ex.: 12/18 clipes). */
export function stepProgress(projectDir: string, step: Pick<RouteStep, 'id' | 'kind' | 'scope'>, sceneCount: number): string {
  if (step.scope !== 'scene' || !sceneCount) return '';
  return `${stepOutputs(projectDir, step, 9999).length}/${sceneCount}`;
}
