import { providerNeedsKey } from './providers';
import { isEpisodesSkill, seriesTargetSec } from './episodes';
import { inferFightKind } from '../shared/fight-loras';
import { cinemaOf, capShotLengths } from './cinema';
import { ensureCutTimes } from './references';
import { remixPace, remixTargets } from './remix-long';
import { musicKey, writeMusicSource } from './soundtrack';
import * as fs from 'node:fs';
import { shotDurations, shotsWanted } from './free-shots';
import * as path from 'node:path';
import { toAbs, toRel } from './relpaths';
import * as crypto from 'node:crypto';
import type {
  Binding, EngineEvent, Project, Route, RouteStep, Scene, Settings,
} from '../shared/types';
import { bindingLabel, termsText } from '../shared/types';
import { AUTO_ORDER, abortMessage, isHttpHarness, resolveHarness, resolveHarnessCommand } from './harness';
import { duration as probeDuration } from './ffmpeg';
import { analyzeBeats, cutsOnBeat, snapToBeats } from './beat-grid';
import { musicAttachment } from './attachments';
import { autoCast, splitSpeakerTag, voiceSheet } from './cast';
import { syncBibleToLibrary } from './characters';
import { REMIX_CLIP_MAX, STORY_CLIP_MIN, isStoryTagged, storyClipMax } from './prompts';
import { CODE_SCENE_MIN_SEC, fitSceneKinds, isCastStory, isLongCodeVideo, isLyricVideo, isMusicClip, mergeShortCodeScenes, routeSceneKinds, splitLongScenes } from './prompts';
import { pluginsRoot } from './plugins';
import { stepTimeoutSec } from './timeouts';
import { applyPicks, candidatePlan, needsApproval, readPicks, sketchIntent, writeStoryboard } from './project-storyboard';
import { sceneFrameFile, frameLabel } from './frames';
import { freeGpuFromLocalLlm } from './local-llm';
import { estimateSpeechSec, h3Mode, isH3Video, isH3Voice, normalizeEmotion } from './speech-emotion';
import { applySkillMix } from './skill-mix';
import { normalizeShots } from './h3-ref2v';

export interface ExecContext {
  /** execução sem cache ("refazer"): os executores não reaproveitam o que guardaram */
  noCache?: boolean;
  /** thumbnail: nova tentativa porque o gerador não escreveu o texto (o pedido reforça o texto) */
  thumbTextRetry?: number;
  project: Project;
  projectDir: string;
  step: RouteStep;
  binding: Binding;
  scene?: Scene;
  sceneDir?: string;
  outDir: string;
  settings: Settings;
  signal: AbortSignal;
  log: (line: string) => void;
}
export interface ExecResult { files: string[]; data?: unknown }

/**
 * Vídeo pelo Guru Studio: se todos os modelos com áudio/fala da página falharem NAQUELA cena, ela sai pelo MiniMax H3
 * Taomate (ComfyUI local) — a reserva entra logo depois do Guru na cadeia quando a rota não a tem. Função pura.
 */
/** número da página do quadrinho de onde a cena veio ("pagina-07.webp", "page_3.png", "p12.jpg"); sem página → undefined */
export function panelPageOf(panel: unknown): number | undefined {
  const m = /(?:pagina|página|page|pag|p)[-_ ]?(\d{1,4})/i.exec(String(panel ?? '').split(/[\\/]/).pop() ?? '');
  return m ? Number(m[1]) : undefined;
}
/** ordena as cenas pela página de origem, mantendo a ordem do roteiro dentro de cada página (estável). Só quando quase todas têm página */
export function orderByPanelPage<T extends { panel?: unknown }>(list: T[]): T[] {
  const pages = list.map((s) => panelPageOf(s.panel));
  if (pages.filter((p) => p !== undefined).length < Math.max(2, list.length * 0.8)) return list;
  let last = 0;
  const key = pages.map((p) => (p === undefined ? last : (last = p)));
  return list.map((s, i) => ({ s, i, k: key[i]! })).sort((x, y) => x.k - y.k || x.i - y.i).map((x) => x.s);
}

export function withTaomateAfterGuru(step: Pick<RouteStep, 'kind'>, bindings: Binding[]): Binding[] {
  if (step.kind !== 'video') return bindings;
  const isGuru = (b: Binding) => b.type === 'flow' && (b as { site?: string }).site === 'guru';
  const last = bindings.map(isGuru).lastIndexOf(true);
  if (last < 0 || bindings.some((b) => b.type === 'comfyui' && /taomate/i.test(String((b as { workflow?: string }).workflow ?? '')))) return bindings;
  const tao = { type: 'comfyui', server: 'local', workflow: 'minimax-h3-taomate-ref2v.json' } as Binding;
  return [...bindings.slice(0, last + 1), tao, ...bindings.slice(last + 1)];
}
/** Motor que usa a GPU desta máquina: Wan2GP, ou ComfyUI num servidor local (id "local" ou endereço localhost/127.x). */
export function isLocalGpuBinding(b: Binding, servers: Array<{ id: string; url?: string }> = []): boolean {
  if (b.type === 'wan2gp') return true;
  if (b.type !== 'comfyui') return false;
  const id = String((b as { server?: string }).server ?? '');
  const srv = servers.find((s) => s.id === id);
  return id === 'local' || /\/\/(localhost|127\.|\[::1\])/i.test(String(srv?.url ?? ''));
}
export type Executor = (ctx: ExecContext) => Promise<ExecResult>;

export interface EngineDeps {
  executors: Partial<Record<Binding['type'], Executor>>;
  settings: Settings;
  emit: (e: EngineEvent) => void;
  sleep?: (ms: number) => Promise<void>;
  approve?: (stepId: string, sceneId?: string) => Promise<boolean>;
}

const realSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Limita quantas execuções de uma mesma etapa rodam ao mesmo tempo. */
export function semaphore(n: number) {
  let active = 0; const queue: Array<() => void> = [];
  return async <T>(fn: () => Promise<T>): Promise<T> => {
    while (active >= n) await new Promise<void>((r) => queue.push(r));
    active++;
    try { return await fn(); } finally { active--; queue.shift()?.(); }
  };
}
/**
 * Fila única por servidor de modelo local (Ollama, llama.cpp, LM Studio em localhost), compartilhada por todos os
 * projetos do lote: o servidor atende um pedido por vez na mesma GPU, e o tempo esperando na fila não conta no timeout.
 */
const localModelQueues = new Map<string, { busy: boolean; waiting: Array<() => void>; active?: number }>();
export function localModelKey(command: string): string | undefined {
  try {
    const u = new URL(command.trim());
    return /^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)$/i.test(u.hostname) ? `${u.hostname}:${u.port}` : undefined;
  } catch { return undefined; }
}
/** pedidos simultâneos por conta do Guru Studio (um gerando + um na fila do Guru) */
export const GURU_ACCOUNT_SLOTS = 2;
export async function acquireLocalModel(key: string, signal: AbortSignal, onWait: () => void): Promise<() => void> {
  let q = localModelQueues.get(key);
  if (!q) localModelQueues.set(key, q = { busy: false, waiting: [], active: 0 });
  const queue = q;
  /* conta do Guru Studio: 2 pedidos ao mesmo tempo (um gerando e um na fila do próprio Guru); modelo local: 1 */
  const cap = key.startsWith('guru:') ? GURU_ACCOUNT_SLOTS : 1;
  queue.active ??= queue.busy ? 1 : 0;
  if (queue.active >= cap) {
    onWait();
    await new Promise<void>((resolve, reject) => {
      const go = () => { signal.removeEventListener('abort', stop); resolve(); };
      const stop = () => { const i = queue.waiting.indexOf(go); if (i >= 0) queue.waiting.splice(i, 1); reject(new Error('cancelado')); };
      queue.waiting.push(go);
      signal.addEventListener('abort', stop, { once: true });
    });
  }
  queue.active = (queue.active ?? 0) + 1; queue.busy = true;
  let released = false;
  return () => {
    if (released) return; released = true;
    queue.active = Math.max(0, (queue.active ?? 1) - 1);
    const next = queue.waiting.shift();
    if (next) next(); else queue.busy = queue.active > 0;
  };
}

/** GPU local (ComfyUI/Wan2GP) processa uma cena por vez por padrão; APIs e harnesses acompanham as cenas simultâneas. */
/**
 * Etapas de áudio (narração e transcrição) de um bloco de etapas de cena que podem rodar antes das outras:
 * só as que dependem, dentro do bloco, de outras etapas de áudio (nunca de imagem/vídeo/código).
 */
export function splitAudio(block: RouteStep[]): { audio: RouteStep[]; rest: RouteStep[] } {
  const ids = new Set<string>();
  const audio: RouteStep[] = [];
  for (const st of block) {
    const inBlock = st.dependsOn.filter((d) => block.some((b) => b.id === d));
    if ((st.kind === 'narration' || st.kind === 'transcribe') && inBlock.every((d) => ids.has(d))) { audio.push(st); ids.add(st.id); }
  }
  return { audio, rest: block.filter((st) => !ids.has(st.id)) };
}

/** IMAGENS PRIMEIRO: as etapas de imagem (quadros) de TODAS as cenas antes dos vídeos — a GPU local carrega o modelo de
 *  imagem uma vez e depois o de vídeo, em vez de alternar os dois a cada cena (VRAM). Mesma regra do "narrar primeiro". */
export function splitImages(block: RouteStep[]): { images: RouteStep[]; rest: RouteStep[] } {
  const ids = new Set<string>();
  const images: RouteStep[] = [];
  for (const st of block) {
    const inBlock = st.dependsOn.filter((d) => block.some((b) => b.id === d));
    if (st.kind === 'image' && inBlock.every((d) => ids.has(d))) { images.push(st); ids.add(st.id); }
  }
  return { images, rest: block.filter((st) => !ids.has(st.id)) };
}

/**
 * Falha que não muda tentando de novo no MESMO executor: timeout de harness/API (o agente travou ou é lento demais),
 * modelo inexistente na conta e chave de API ausente. GPU local (ComfyUI/Wan2GP) continua com novas tentativas
 * (fila cheia e falta de VRAM costumam passar).
 */
export function isPersistentFailure(reason: string, b: Binding, agentTimeouts = 0, settings?: Settings): boolean {
  if (/invalid model selection|not recognized as a known model|não existe nesta conta|sem chave de API/i.test(reason)) return true;
  if (!/^timeout \(/.test(reason)) return false;
  if (b.type === 'api') return true;
  if (b.type !== 'harness') return false;
  /* agente de linha de comando (OpenCode, Claude, Codex…): o que ele gravou fica na pasta, então 1 nova rodada continua dali */
  const cfg = b.harness !== 'auto' ? settings?.harnesses?.[b.harness] : undefined;
  return (cfg ? isHttpHarness(cfg) : false) || agentTimeouts > 1;
}

const isLocalGpu = (st: RouteStep) => st.bindings[0]?.type === 'comfyui' || st.bindings[0]?.type === 'wan2gp';

export const sceneDirOf = (projectDir: string, scene: Scene) => path.join(projectDir, 'scenes', scene.id);

/** Ordem topológica estável respeitando dependsOn. */
export function orderSteps(steps: RouteStep[]): RouteStep[] {
  const byId = new Map(steps.map((s) => [s.id, s]));
  const out: RouteStep[] = [];
  const state = new Map<string, 1 | 2>();
  const visit = (s: RouteStep) => {
    const st = state.get(s.id);
    if (st === 2) return;
    if (st === 1) throw new Error(`Ciclo de dependências na etapa "${s.id}"`);
    state.set(s.id, 1);
    for (const d of s.dependsOn) {
      const dep = byId.get(d);
      if (!dep) throw new Error(`Etapa "${s.id}" depende de "${d}", que não existe`);
      visit(dep);
    }
    state.set(s.id, 2);
    out.push(s);
  };
  steps.forEach(visit);
  return out;
}

function readJson<T>(file: string, fallback: T): T {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')) as T; } catch { return fallback; }
}
function writeJsonAtomic(file: string, data: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  /* drives sincronizados/cópias podem negar rename/delete de arquivos existentes:
     nesse caso, sobrescreve no lugar (copyFile) em vez de falhar. */
  try { fs.renameSync(tmp, file); }
  catch { fs.copyFileSync(tmp, file); fs.rmSync(tmp, { force: true }); }
}

/**
 * Projeto visto pelas etapas de UMA cena: skill e plugins trocados na regeneração ("regenerar com outra skill/plugin")
 * valem só para ela. Sem troca, o próprio projeto. Função pura.
 */
export function sceneProject(project: Project, scene?: Scene): Project {
  if (!scene || (!scene.skillOverride && !scene.pluginsOverride)) return project;
  return { ...project, ...(scene.skillOverride ? { skill: scene.skillOverride } : {}), ...(scene.pluginsOverride ? { plugins: scene.pluginsOverride } : {}) };
}

/** Etapas que juntam o que as anteriores produziram (legenda, montagem): refeitas quando uma dependência foi refeita. */
export const REASSEMBLE_KINDS = new Set<string>(['subtitles', 'edit']);

/**
 * TRILHA: YuE 2 no ComfyUI antes do Wan2GP em qualquer rota (o Wan2GP/ACE falhava por falta de RAM e a trilha caía na
 * música por código). Rota com Wan2GP e sem YuE ganha o yue2-text2music.json à frente. Ordem do resto mantida. Função pura.
 */
export function preferComfyMusic(step: Pick<RouteStep, 'kind'>, bindings: Binding[]): Binding[] {
  if (step.kind !== 'music') return bindings;
  const isWan = (b: Binding) => b.type === 'wan2gp';
  if (!bindings.some(isWan)) return bindings;
  const isYue = (b: Binding) => b.type === 'comfyui' && /yue/i.test((b as { workflow?: string }).workflow ?? '');
  const yue = bindings.filter(isYue);
  const lead = yue.length ? yue : [{ type: 'comfyui', server: 'local', workflow: 'yue2-text2music.json' } as Binding];
  const rest = bindings.filter((b) => !isYue(b));
  const at = rest.findIndex(isWan);
  return [...rest.slice(0, at), ...lead, ...rest.slice(at)];
}

/**
 * REFERÊNCIAS DO ELENCO em rotas que têm bíblia de personagens e quadros por cena mas NÃO têm a etapa library-refs
 * (ex.: "Quadrinho dinâmico"): com o Flow a 1ª cena servia de referência, mas com o Z-Image (só texto, ex.: anos 50)
 * nenhum retrato era criado — cada quadro inventava rostos e o H3 ficava sem as fotos do elenco. Insere a etapa logo
 * depois da bíblia (antes do plano de cenas), opcional, com os MESMOS geradores e a mesma ordem dos quadros.
 * Não mexe nas dependências dos quadros (não invalida o cache das cenas prontas). Função pura.
 */
export function withRefsStep<T extends { steps: RouteStep[] }>(route: T): T {
  const steps = route.steps ?? [];
  const isRefs = (st: RouteStep) => (st.bindings ?? []).some((b) => b.type === 'builtin' && (b as { tool?: string }).tool === 'library-refs');
  if (steps.some(isRefs) || steps.some((st) => st.id === 'refs')) return route;
  const bible = steps.find((st) => st.enabled && st.kind === 'asset_design' && st.id === 'bible');
  const IMG = new Set(['flow', 'comfyui', 'api', 'wan2gp']);
  const img = steps.find((st) => st.enabled && st.kind === 'image' && (st.bindings ?? []).some((b) => IMG.has(b.type)));
  if (!bible || !img) return route;
  const deps = steps.filter((st) => st.enabled && st.kind === 'asset_design' && ['bible', 'sets', 'objects'].includes(st.id)).map((st) => st.id);
  const at = Math.max(...deps.map((d) => steps.findIndex((st) => st.id === d))) + 1;
  const refs = {
    id: 'refs', kind: 'asset_design', label: 'Referências do elenco na biblioteca (automática: retrato, cenário, objeto)', scope: 'project',
    dependsOn: deps, enabled: true, optional: true, onFail: 'skip', retry: { max: 1, backoffMs: 1500 }, timeoutSec: 3600,
    params: { imageBindings: img.bindings.filter((b) => IMG.has(b.type)) },
    bindings: [{ type: 'builtin', tool: 'library-refs' }],
  } as unknown as RouteStep;
  return { ...route, steps: [...steps.slice(0, at), refs, ...steps.slice(at)] };
}

/**
 * Rotas de HISTÓRIA (quadrinho, drama, novela, storyboard…) e remix sem etapa de trilha (ex.: Quadrinho dinâmico) ganham a
 * trilha que acompanha o clima das cenas (musicBrief), antes da montagem: YuE 2 no ComfyUI, Wan2GP, biblioteca, música por
 * código. Opcional (falhou → monta sem música). A montagem passa a depender dela: com a trilha nova, é refeita.
 */
export function withMusicStep<T extends { id?: string; steps: RouteStep[] }>(route: T, project: Pick<Project, 'skillId' | 'routeId' | 'skill' | 'musicOff'>): T {
  const steps = route.steps ?? [];
  if (project.musicOff) return route;
  const tag = `${project.skillId ?? project.skill?.id ?? ''} ${project.routeId ?? route.id ?? ''}`;
  if (!/quadrinho|hist[oó]ria|novel|drama|dorama|story|comic|storyboard|remix/i.test(tag)) return route;
  if (steps.some((st) => st.kind === 'music')) return route;
  const edit = steps.find((st) => st.enabled && st.kind === 'edit');
  const plan = steps.find((st) => st.enabled && st.kind === 'scene_plan');
  if (!edit || !plan) return route;
  const music = {
    id: 'music', kind: 'music', label: 'Trilha de acordo com as cenas (automática, discreta sob as falas)', scope: 'project',
    dependsOn: [plan.id], enabled: true, optional: true, onFail: 'skip', retry: { max: 1, backoffMs: 1500 }, timeoutSec: 1800,
    params: { quality: 'standard' },
    bindings: [
      { type: 'comfyui', server: 'local', workflow: 'yue2-text2music.json' },
      { type: 'wan2gp', template: 'wan2gp-music-ace.json' },
      { type: 'builtin', tool: 'library-music' },
      { type: 'builtin', tool: 'music-code' },
    ],
  } as unknown as RouteStep;
  const at = steps.indexOf(edit);
  const edit2 = { ...edit, dependsOn: [...(edit.dependsOn ?? []), 'music'] };
  return { ...route, steps: [...steps.slice(0, at), music, edit2, ...steps.slice(at + 1)] };
}

/**
 * Opções de drama do projeto na rota: "sem trilha" retira as etapas de música (e a dependência da montagem);
 * "efeitos nos momentos dramáticos" acrescenta a etapa de efeitos por código depois dos clipes, antes da montagem.
 */
export function withDramaExtras<T extends { steps: RouteStep[] }>(route: T, project: Pick<Project, 'musicOff' | 'dramaSfx'>): T {
  let steps = route.steps ?? [];
  if (project.musicOff) {
    const ids = steps.filter((st) => st.kind === 'music').map((st) => st.id);
    if (ids.length) steps = steps.filter((st) => st.kind !== 'music').map((st) => (st.dependsOn ?? []).some((d) => ids.includes(d)) ? { ...st, dependsOn: st.dependsOn!.filter((d) => !ids.includes(d)) } : st);
  }
  if (project.dramaSfx && !steps.some((st) => st.kind === 'sfx')) {
    const edit = steps.find((st) => st.enabled && st.kind === 'edit');
    const clip = steps.find((st) => st.enabled && st.kind === 'video') ?? steps.find((st) => st.enabled && st.kind === 'image');
    if (edit && clip) {
      const fx = {
        id: 'sfx', kind: 'sfx', label: 'Efeitos sonoros nos momentos dramáticos (por código)', scope: 'scene', dependsOn: [clip.id],
        enabled: true, optional: true, onFail: 'skip', retry: { max: 1, backoffMs: 300 }, timeoutSec: 300, concurrency: 2,
        params: { dramatic: true, auto: false }, bindings: [{ type: 'builtin', tool: 'sfx-code' }],
      } as unknown as RouteStep;
      const at = steps.indexOf(edit);
      steps = [...steps.slice(0, at), fx, { ...edit, dependsOn: [...(edit.dependsOn ?? []), 'sfx'] }, ...steps.slice(at + 1)];
    }
  }
  return steps === route.steps ? route : { ...route, steps };
}

/** versão da LÓGICA de ferramentas embutidas: subir aqui quando a ferramenta passa a gerar outra coisa com os mesmos
 *  parâmetros (troca no H3: pedido v1.5 + roupa do vídeo) — senão o cache reaproveita a saída antiga e a etapa é pulada */
export const BUILTIN_TOOL_VERSION: Record<string, number> = { 'h3-character-swap': 10 };

/** Assinatura do CONTEÚDO da cena (título, fala, intenção e ações dos planos): o clipe guardado só vale para a mesma cena. Função pura. */
export function sceneSig(scene: Scene): string {
  const shots = ((scene as { shots?: Array<{ action?: string; line?: string }> }).shots ?? []).map((x) => [x.action ?? '', x.line ?? ''].join('|'));
  return crypto.createHash('sha1').update(JSON.stringify([scene.title, scene.narration, scene.visualIntent, shots])).digest('hex').slice(0, 16);
}
/** O clipe/imagem guardado na pasta da cena é DESTA cena? Pela assinatura gravada ao gerar; sem ela (projetos antigos), pelo pedido
    salvo em prompts/ ter a ação do 1º plano. Plano reescrito com os mesmos ids (Tifa × Lara v2, 31/12) reaproveitava os clipes da v1. */
export function sceneMediaMatches(sceneDir: string, sub: string, scene: Scene): boolean {
  try { return fs.readFileSync(path.join(sceneDir, sub, '.scene-sig'), 'utf8').trim() === sceneSig(scene); } catch { /* sem assinatura */ }
  const act = String(((scene as { shots?: Array<{ action?: string }> }).shots ?? [])[0]?.action ?? '').replace(/\s+/g, ' ').trim().slice(0, 50);
  if (!act) return true;
  try { const pr = fs.readdirSync(path.join(sceneDir, 'prompts')).map((n) => fs.readFileSync(path.join(sceneDir, 'prompts', n), 'utf8').replace(/\s+/g, ' ')).join('\n');
    return !pr || pr.includes(act); } catch { return true; }
}

export function cacheKey(project: Project, step: RouteStep, binding: Binding, scene?: Scene): string {
  const h = crypto.createHash('sha256');
  const tv = binding.type === 'builtin' ? BUILTIN_TOOL_VERSION[(binding as { tool?: string }).tool ?? ''] : undefined;
  h.update(JSON.stringify({
    kind: step.kind, binding, params: step.params, quality: project.quality, ...(tv ? { tv } : {}),
    memories: project.memories, vt: project.videoType, aspect: project.aspect,
    idea: step.scope === 'project' ? project.idea : undefined,
    // campos novos só entram na chave quando existem (projetos antigos mantêm o cache)
    styles: project.scriptStyle || project.videoStyle ? { s: project.scriptStyle, v: project.videoStyle } : undefined,
    refs: project.refScript || project.refVideo ? { s: project.refScript?.file, v: project.refVideo?.file } : undefined,
    agents: project.agents ? { o: project.agents.orchestrator?.id, w: project.agents.workers.map((w) => w.id) } : undefined,
    scene: scene ? { n: scene.narration, v: scene.visualIntent, k: scene.kind, d: step.kind === 'narration' ? undefined : scene.durationSec, notes: scene.notes, var: scene.variation, c: scene.camera, sp: scene.speaker } : undefined,
    sfx: step.kind === 'sfx' && scene && (scene.sfx?.length || scene.sfxCues?.length) ? { a: scene.sfx, b: scene.sfxCues } : undefined,
    /* trilha e volumes (edit): mudar um slider muda a chave e a montagem é refeita na próxima execução */
    mix: step.kind === 'edit' ? (() => {
      const m = { n: project.narrationVolume, mu: project.musicVolume, x: project.sfxVolume,
        tn: project.tracks?.narration?.muted || undefined, tm: project.tracks?.music?.muted || undefined, tx: project.tracks?.sfx?.muted || undefined };
      return Object.values(m).some((v) => v !== undefined) ? m : undefined;
    })() : undefined,
    /* regra de áudio da montagem v2: fala nativa do clipe quando não há narração (montagens mudas antigas são refeitas) */
    tl: step.kind === 'subtitles' ? 2 : undefined,   /* linha do tempo v2 (cena até o fim da fala do clipe): legendas refeitas */
    av: step.kind === 'edit' ? 4 : undefined,   /* v3: pensamento no volume das falas · v4: cena vai até o fim da fala do clipe */
    /* nome do personagem na tela: ligar/desligar refaz a montagem */
    nc: step.kind === 'edit' && project.nameCards ? 1 : undefined,
    fsh: project.faceSheets && (step.kind === 'video' || (step.bindings ?? []).some((b) => (b as { tool?: string }).tool === 'library-refs')) ? 1 : undefined,
    nv: step.kind === 'narration' && project.narrationVoice ? project.narrationVoice : undefined,
    cast: step.kind === 'narration' && scene?.speaker && project.cast?.length ? project.cast.find((m) => m.speaker === scene.speaker) : undefined,
    /* skill/plugins trocados só nesta cena: outra chave (a cena é refeita com eles) */
    so: scene?.skillOverride ? scene.skillOverride.id : undefined, po: scene?.pluginsOverride,
  }));
  return h.digest('hex').slice(0, 24) + (scene ? '-' + scene.id : '');
}

/** scenes.json em cache mas sem cenas não vale como "plano pronto" (refaz a etapa). */
function emptyPlan(step: RouteStep, files: string[]): boolean {
  if (step.kind !== 'scene_plan') return false;
  const f = files.find((x) => /scenes\.json$/i.test(x));
  if (!f) return false;
  try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); return !Array.isArray(j) || j.length === 0; } catch { return true; }
}

export function saveProject(projectDir: string, project: Project) {
  writeJsonAtomic(path.join(projectDir, 'project.json'), toRel(project, projectDir));
}

export interface RunOptions {
  project: Project;
  route: Route;
  projectDir: string;
  deps: EngineDeps;
  signal: AbortSignal;
  /** prazo esgotando: nenhuma cena/etapa nova começa, o que já roda termina (`signal` ainda corta tudo) */
  drain?: AbortSignal;
  /** executa só estas etapas (e, para cenas, só estas cenas) */
  only?: { stepIds?: string[]; sceneIds?: string[] };
  noCache?: boolean;
}

export async function runRoute(opts: RunOptions): Promise<{ ok: boolean; error?: string }> {
  const { project, projectDir, deps, signal } = opts;
  const withRefs = withRefsStep(opts.route);
  const withMusic = withMusicStep(withRefs, opts.project);
  const route = withDramaExtras(withMusic, opts.project);
  if (opts.project.musicOff) deps.emit({ t: 'log', line: 'sem trilha sonora (opção do projeto): a etapa de música não roda' } as EngineEvent);
  if (route.steps.some((st) => st.id === 'sfx' && (st.params as { dramatic?: boolean } | undefined)?.dramatic) && !withMusic.steps.some((st) => st.kind === 'sfx')) deps.emit({ t: 'log', line: 'efeitos sonoros nos momentos dramáticos: etapa incluída antes da montagem' } as EngineEvent);
  if (withMusic !== withRefs) deps.emit({ t: 'log', line: 'rota de história sem trilha: trilha de acordo com as cenas incluída antes da montagem (YuE 2 → Wan2GP → biblioteca → código)' } as EngineEvent);
  if (withRefs !== opts.route) deps.emit({ t: 'log', line: 'rota sem etapa de referências: retratos do elenco serão criados na biblioteca antes dos quadros (mesmos geradores dos quadros)' } as EngineEvent);
  const emit = deps.emit;
  /** cancelada ou drenando: não começa trabalho novo */
  const stopping = () => signal.aborted || !!opts.drain?.aborted;
  const stopMessage = () => abortMessage(signal.aborted || !opts.drain ? signal : opts.drain, 'Execução cancelada');
  /** sem reserva: só o primeiro executor de cada etapa; a falha aparece como está */
  const noFallback = route.noFallback ?? project.route?.noFallback ?? deps.settings.noFallback ?? false;

  /* Tipos de cena que esta rota realmente consegue produzir. Se o planejador
     escolher um tipo sem etapa (ex.: "motion" numa rota só com imagem), a cena
     virava um segmento preto; aqui ela é convertida para um tipo disponível. */
  const producible = new Set<string>();
  const producers: Array<{ kind: Scene['kind']; only?: string[] }> = [];
  const addProducer = (kind: Scene['kind'], st: RouteStep) => {
    /* etapa restrita a outros tipos (ex.: vídeo só para cenas code/mixed) não produz cenas desse tipo sozinha */
    if (!st.onlySceneKinds || st.onlySceneKinds.includes(kind)) producible.add(kind);
    producers.push({ kind, only: st.onlySceneKinds });
  };
  for (const st of route.steps ?? []) {
    if (!st.enabled) continue;
    if (st.kind === 'code_scene') addProducer('code', st);
    if (st.kind === 'motion_graphics') addProducer('motion', st);
    if (st.kind === 'stock_media') addProducer('stock', st);
    if (st.kind === 'image') addProducer('image', st);
    if (st.kind === 'video') addProducer('video', st);
  }
  if (producible.has('stock') && (producible.has('code') || producible.has('motion'))) producible.add('mixed');
  const fallbackKind = (['stock', 'code', 'image', 'video', 'motion', 'mixed'] as const).find((k) => producible.has(k));
  const STOP = new Set('a o as os de da do das dos em no na nos nas por para que e é um uma uns umas com ao à aos às se como porque sobre the of and to in on at for a an is are'.split(' ').filter(Boolean));
  const keywords = (text: string) => {
    const words = text.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w.toLowerCase()));
    return [...new Set(words)].slice(0, 6).join(' ');
  };
  /* rota que anima todas as cenas (UGC): uma cena "image" do plano vira "video" — o quadro (foto do produto) é animado */
  const animateAll = route.steps.some((st) => st.kind === 'video' && st.enabled !== false && st.params?.['animateImages'] === true);
  const stillAnime = () => project.skill?.id === 'anime_2d' && !(project.characters ?? []).some((ch) => (ch.entity ?? 'character') === 'character') && producible.has('image');
  const fitKinds = () => {
    for (const sc of project.scenes) {
      if (animateAll && sc.kind === 'image') { emit({ t: 'log', line: `cena ${sc.id}: imagem → vídeo (a rota anima todas as cenas)` }); sc.kind = 'video'; }
      /* anime 2D sem personagem da biblioteca: o vídeo IA (Muse) troca a protagonista mesmo com a referência — a cena fica
         na imagem do Flow (que segue a 1ª cena) com zoom lento. Pedido do usuário na bateria dark54. */
      if (stillAnime() && sc.kind === 'video') {
        emit({ t: 'log', line: `cena ${sc.id}: vídeo → imagem com zoom lento (anime sem personagem da biblioteca)` });
        sc.kind = 'image';
        sc.effects = { ...(sc.effects ?? {}), zoom: sc.effects?.zoom ?? 'in' };
      }
      if (!sc.searchTerms && (sc.kind === 'stock' || sc.kind === 'mixed' || sc.kind === 'image' || sc.kind === 'video')) {
        sc.searchTerms = keywords(`${sc.title} ${sc.visualIntent}`) || undefined;
      }
      if (!fallbackKind || producible.has(sc.kind)) continue;
      /* só converte para uma etapa que aceite a cena original; respeita o
         filtro onlySceneKinds (ex.: etapa stock limitada a stock/mixed não
         deve capturar uma cena de código). */
      /* a cena convertida passa a ter o tipo da etapa: etapa restrita ao PRÓPRIO tipo (ex.: image só para cenas
         image) também serve — senão a cena "stock" de uma rota com banco desligado ficava sem visual (cartão de título) */
      const candidates = producers.filter((p) => !p.only || p.only.includes(sc.kind) || (sc.kind === 'stock' && p.only.includes(p.kind)));
      const pick = candidates.find((p) => p.kind === fallbackKind) ?? candidates[0]
        /* o tipo tem etapa, mas restrita a outros tipos (ex.: rota imagem→clipe→código só para cenas code): usa o tipo que a rota produz */
        ?? (producers.some((p) => p.kind === sc.kind) ? { kind: fallbackKind } : undefined);
      if (!pick || pick.kind === sc.kind) continue;
      emit({ t: 'log', line: `cena ${sc.id}: tipo "${sc.kind}" não tem etapa nesta rota → usando "${pick.kind}"` });
      sc.kind = pick.kind;
    }
  };
  /* QUADRINHO EM EPISÓDIOS: a série cobre TODAS as páginas — a duração-alvo sai do número de páginas (≈ 25 s cada),
     senão o roteiro resumia a HQ na duração padrão da skill */
  if (isEpisodesSkill(project)) {
    const pages = (project.attachments ?? []).filter((a) => a.use === 'scene' && a.kind === 'image').length;
    const want = seriesTargetSec(pages);
    if (want && project.targetDurationSec !== want) {
      emit({ t: 'log', line: `episódios: ${pages} páginas → duração total ≈ ${Math.round(want / 60)} min (todas as páginas viram episódios de 60–180 s)` });
      project.targetDurationSec = want;
      saveProject(projectDir, project);
    }
  }
  emit({ t: 'run.start', projectId: project.id });
  const cachePath = path.join(projectDir, 'cache', 'index.json');
  const cache = toAbs(readJson<Record<string, string[]>>(cachePath, {}), projectDir);
  /* etapas refeitas NESTA execução: a montagem/legenda que depende delas não pode vir do cache (clipes novos com a
     mesma chave do projeto — p.ex. durações da canção corrigidas — ficavam fora do vídeo final) */
  const fresh = new Set<string>();
  const outDir = path.join(projectDir, 'out');
  fs.mkdirSync(outDir, { recursive: true });
  fitKinds();

  /* ── progresso / ETA (por cenas ou por entregáveis) ──────────────── */
  const t0 = Date.now();
  let lastEmit = 0, labelNow = '';
  let mode: 'scenes' | 'deliverables' = 'deliverables';
  const finishedProject = new Set<string>();     // etapas de escopo projeto concluídas
  /* arquivos de cada etapa de escopo projeto nesta execução: o cache de quem depende dela confere se está mais velho */
  const projectOut = new Map<string, string[]>();
  let planRef: { ordered: RouteStep[]; active: (st: RouteStep) => boolean } | null = null;
  /* fala do MiniMax H3: cenas cujo vídeo não trouxe fala voltam para a narração por TTS */
  const ttsFallback = new Set<string>();
  const h3VideoRoute = () => (planRef?.ordered ?? route.steps).some((st) => st.enabled && st.kind === 'video' && isH3Video(st.bindings[0]));
  /* fala no vídeo: opção do projeto com H3 na rota, ou o 1º executor de vídeo é um H3 com voz clonada */
  /* só no modo CLONAGEM a voz sai do vídeo (o TTS fica de reserva); na DUBLAGEM (padrão) o TTS roda e o H3 dubla os lábios */
  const speechInVideo = () => h3Mode(project) !== 'dub' &&
    ((!!project.h3Speech && h3VideoRoute()) || (planRef?.ordered ?? route.steps).some((st) => st.enabled && st.kind === 'video' && isH3Voice(st.bindings[0])));
  const sceneHasAudio = (sc: Scene) => { try { return fs.readdirSync(path.join(sceneDirOf(projectDir, sc), 'audio')).some((f) => f.startsWith('narration.') && !f.includes('.trim')); } catch { return false; } };
  const plannedScenes = () => project.scenes.filter((s) => !opts.only?.sceneIds || opts.only.sceneIds.includes(s.id));

  /** Etapas de cena que valem para esta cena. */
  const sceneStepsOf = (sc: Scene) => (planRef?.ordered ?? []).filter((st) =>
    planRef!.active(st) && st.scope === 'scene' && (!st.onlySceneKinds || st.onlySceneKinds.includes(sc.kind)));
  /** Cena "entregue": todas as etapas de cena terminaram (ok, pulada ou falha). */
  const sceneComplete = (sc: Scene) => {
    const sts = sceneStepsOf(sc);
    if (!sts.length) return false;
    return sts.every((st) => {
      const v = sc.status?.[st.id];
      return v === 'done' || v === 'skipped' || v === 'failed';
    });
  };
  /** Progresso atual: cenas (projeto com cenas) ou entregáveis (sem cenas). */
  function progressSnapshot(): { done: number; total: number } {
    const ordered = planRef?.ordered ?? [];
    const projectSteps = ordered.filter((st) => planRef!.active(st) && st.scope === 'project');
    const scs = plannedScenes();
    if (scs.length > 0) {
      mode = 'scenes';
      const doneScenes = scs.filter(sceneComplete).length;
      const doneProj = projectSteps.filter((st) => finishedProject.has(st.id)).length;
      return { done: doneScenes + doneProj, total: scs.length + projectSteps.length };
    }
    mode = 'deliverables';
    const doneProj = projectSteps.filter((st) => finishedProject.has(st.id)).length;
    return { done: doneProj, total: Math.max(projectSteps.length, 1) };
  }
  function emitProgress(force = false) {
    const now = Date.now();
    if (!force && now - lastEmit < 400) return;
    lastEmit = now;
    const { done, total } = progressSnapshot();
    const elapsedMs = now - t0;
    const etaMs = done > 0 && total > done ? Math.max(0, Math.round((elapsedMs / done) * (total - done))) : 0;
    emit({ t: 'run.progress', mode, done: Math.min(done, total), total, elapsedMs, etaMs, label: labelNow || undefined });
  }
  const markDone = (label?: string) => { if (label) labelNow = label; emitProgress(); };

  /* quantas cenas ao mesmo tempo: do projeto ou o padrão das configurações */
  const concScenes = Math.max(0, Math.min(8, Math.round(project.sceneConcurrency ?? deps.settings.defaults?.sceneConcurrency ?? 0)));
  /* narrar todas as cenas antes dos clipes: do projeto ou o padrão das configurações (ligado) */
  const audioFirst = project.audioFirst ?? deps.settings.defaults?.audioFirst ?? true;
  /* imagens de todas as cenas antes dos vídeos (VRAM): do projeto ou o padrão das configurações (ligado) */
  const imagesFirst = project.imagesFirst ?? deps.settings.defaults?.imagesFirst ?? true;

  try {
    const ordered = orderSteps(route.steps);
    const active = (st: RouteStep) => st.enabled && (!opts.only?.stepIds || opts.only.stepIds.includes(st.id));
    planRef = { ordered, active };
    emitProgress(true);
    await preflight(ordered, active);
    for (let si = 0; si < ordered.length; si++) {
      const step = ordered[si]!;
      if (stopping()) throw new Error(stopMessage());
      if (!active(step)) continue;
      if (step.scope === 'scene' && concScenes > 0) {
        // cenas simultâneas: cada cena percorre as etapas de cena consecutivas sem esperar as outras
        const block: RouteStep[] = [step];
        while (si + 1 < ordered.length) {
          const nx = ordered[si + 1]!;
          if (active(nx) && nx.scope !== 'scene') break;
          si++; if (active(nx)) block.push(nx);
        }
        /* narrar primeiro: narração + transcrição de TODAS as cenas (em paralelo), depois os clipes.
           Áudio é rápido, a duração total aparece logo e a GPU local não alterna entre modelo de voz e de vídeo a cada cena. */
        const sa = audioFirst ? splitAudio(block) : { audio: [], rest: block };
        const audio = sa.audio.length && sa.rest.length ? sa.audio : [];
        const afterAudio = audio.length ? sa.rest : block;
        if (audio.length) {
          emit({ t: 'log', line: `narrar primeiro: ${audio.map((b) => b.id).join(' + ')} de todas as cenas, depois ${afterAudio.map((b) => b.id).join(' → ')}` });
          await runScenePipeline(audio, concScenes);
        }
        const { images, rest } = imagesFirst ? splitImages(afterAudio) : { images: [], rest: afterAudio };
        if (images.length && rest.length) {
          emit({ t: 'log', line: `imagens primeiro: ${images.map((b) => b.id).join(' + ')} de todas as cenas, depois ${rest.map((b) => b.id).join(' → ')} (a GPU não alterna os modelos a cada cena)` });
          await runScenePipeline(images, concScenes);
          await runScenePipeline(rest, concScenes);
        } else if (afterAudio.length) await runScenePipeline(afterAudio, concScenes);
      } else if (step.scope === 'project') {
        emit({ t: 'step.queued', stepId: step.id });
        const r = await runUnit(step, undefined);
        finishedProject.add(step.id);
        markDone(step.id);
        if (!r.ok && (step.onFail ?? 'stop') === 'stop' && !step.optional) {
          throw new Error(`Etapa "${step.id}" falhou: ${r.reason}`);
        }
        // cache-hit não recarrega: preserva edições manuais e status das cenas
        if (r.ok && step.kind === 'scene_plan' && (!r.cached || project.scenes.length === 0)) {
          loadScenes();
          /* plano vazio com etapas por cena na rota: parar já (antes, seguia até a montagem e falhava minutos depois) */
          if (project.scenes.length === 0 && ordered.some((st) => active(st) && st.scope === 'scene')) {
            throw new Error('o plano de cenas ficou vazio (scenes.json sem cenas) — execute de novo para refazer o plano');
          }
          fitKinds();
          /* várias skills: cada cena recebe a dela pela cota de tempo (blocos ou intercaladas) */
          const shares = applySkillMix(project);
          if (shares) emit({ t: 'log', stepId: step.id, line: `skills por cena: ${(project.skillMix?.items ?? []).map((m) => `${m.name} ${shares[m.skillId] ?? 0}% (pedido ${m.pct}%)`).join(' · ')}` });
          emitProgress(true);      // as cenas apareceram: o progresso passa a ser por cenas
        }
        /* história com elenco: a bíblia e as falas definem o elenco (uma voz distinta por personagem) */
        /* bíblia (agente de elenco/cenografia): os itens criados vão para a BIBLIOTECA e ficam ligados ao projeto */
        if (r.ok && step.kind === 'asset_design') {
          try {
            const n = syncBibleToLibrary(deps.settings, project, projectDir, (line) => emit({ t: 'log', stepId: step.id, line }));
            if (n.created || n.linked) {
              saveProject(projectDir, project);
              emit({ t: 'log', stepId: step.id, line: `biblioteca: ${n.characters} personagem(ns), ${n.locations} cenário(s), ${n.props} objeto(s) — ${n.created} novo(s) para reutilizar` });
              if (n.warnings.length) emit({ t: 'log', stepId: step.id, line: `biblioteca: ${n.warnings.slice(0, 3).join('; ')}` });
            }
          } catch (e) { emit({ t: 'log', stepId: step.id, line: `biblioteca: não consegui salvar os itens (${(e as Error).message.slice(0, 160)})` }); }
        }
        if (r.ok && (step.kind === 'scene_plan' || step.kind === 'asset_design') && isCastStory(project)) fillCast();
        /* storyboard: depois do plano de cenas (também em cache), e aprovação do usuário se pedida */
        if (r.ok && step.kind === 'scene_plan' && project.storyboard?.enabled && project.scenes.length) await storyboardGate();
      } else {
        const scenes = project.scenes.filter((s) =>
          (!opts.only?.sceneIds || opts.only.sceneIds.includes(s.id)) &&
          (!step.onlySceneKinds || step.onlySceneKinds.includes(s.kind)));
        const conc = Math.max(1, step.concurrency ?? 1);
        let idx = 0;
        let failure: string | undefined;
        const worker = async () => {
          while (idx < scenes.length && !failure && !stopping()) {
            const scene = scenes[idx++]!;
            emit({ t: 'step.queued', stepId: step.id, sceneId: scene.id });
            const r = await runUnit(step, scene);
            markDone(`${step.id} · ${scene.id}`);
            /* vídeo que falhou também passa: com a fala no vídeo, a cena precisa da narração por TTS */
            if (r.ok || step.kind === 'video') await afterStep(step, scene);
            if (!r.ok && (step.onFail ?? 'stop') === 'stop' && !step.optional) {
              failure = `Cena ${scene.index} · etapa "${step.id}" falhou: ${r.reason}`;
            }
          }
        };
        await Promise.all(Array.from({ length: Math.min(conc, Math.max(1, scenes.length)) }, worker));
        if (stopping()) throw new Error(stopMessage());
        if (failure) throw new Error(failure);
      }
      saveProject(projectDir, project);
    }
    emitProgress(true);
    emit({ t: 'run.done', ok: true });
    return { ok: true };
  } catch (e) {
    const error = (e as Error).message;
    emit({ t: 'run.done', ok: false, error });
    return { ok: false, error };
  } finally {
    /* cena interrompida (cancelamento/prazo) não fica "em execução" para sempre: volta a pendente */
    for (const sc of project.scenes) {
      for (const [k, v] of Object.entries(sc.status ?? {})) if (v === 'running') sc.status[k] = 'pending';
    }
    saveProject(projectDir, project);
  }

  /**
   * Storyboard do plano de cenas (out/storyboard.html). Com aprovação: pausa até o usuário responder na tela
   * (deps.approve) — sem quem aprove (lote/MCP), para com a mensagem e a aprovação feita depois vale na próxima execução.
   */
  async function storyboardGate() {
    applyPicks(project.scenes, readPicks(projectDir));
    const want = candidatePlan(project.storyboard);
    if ((want.sketch || want.frame) && needsApproval(project)) await makeCandidates(want);
    const { board, html } = writeStoryboard(project, projectDir);
    emit({ t: 'log', stepId: 'storyboard', line: `🎞 storyboard: ${board.panels.length} quadros (${Math.round(board.totalSec)} s) → ${path.relative(projectDir, html)}` });
    if (!needsApproval(project)) return;
    if (!deps.approve) throw new Error('storyboard aguardando aprovação: abra o projeto, aprove o storyboard e execute de novo');
    emit({ t: 'gate.waiting', stepId: 'storyboard', storyboard: html });
    const ok = await deps.approve('storyboard');
    if (!ok) throw new Error('storyboard reprovado pelo usuário: ajuste as cenas no editor (ou refaça o plano) e execute de novo');
    applyPicks(project.scenes, readPicks(projectDir));
    const chosen = project.scenes.filter((s) => s.firstFrame).length, sk = project.scenes.filter((s) => s.sketch).length;
    project.storyboard = { ...project.storyboard!, approvedHash: board.hash, approvedAt: new Date().toISOString() };
    emit({ t: 'log', stepId: 'storyboard', line: `✓ storyboard aprovado${chosen || sk ? ` (${chosen} quadro(s) inicial(is) e ${sk} esboço(s) escolhidos)` : ''} — seguindo para a produção das cenas` });
    saveProject(projectDir, project);
  }

  /** Gera as opções de cada cena (esboço em traço e/ou quadro inicial) com a etapa de imagem da rota. */
  async function makeCandidates(want: { sketch: number; frame: number }) {
    const imgStep = (planRef?.ordered ?? route.steps).find((st) => st.enabled && st.kind === 'image' && st.bindings.length);
    if (!imgStep) { emit({ t: 'log', stepId: 'storyboard', line: 'storyboard: a rota não tem etapa de imagem — sem opções de esboço/quadro para escolher' }); return; }
    emit({ t: 'log', stepId: 'storyboard', line: `🎨 storyboard: gerando ${[want.sketch && `${want.sketch} esboço(s)`, want.frame && `${want.frame} quadro(s) inicial(is)`].filter(Boolean).join(' e ')} por cena com ${bindingLabel(imgStep.bindings[0]!)}…` });
    for (const sc of [...project.scenes].sort((a, b) => a.index - b.index)) {
      if (stopping()) throw new Error(stopMessage());
      const codeOnly = sc.kind === 'code' || sc.kind === 'motion';
      for (const kind of ['sketch', 'frame'] as const) {
        const n = kind === 'frame' && codeOnly ? 0 : want[kind];
        const list = (sc.candidates?.[kind] ?? []).filter((f) => fs.existsSync(path.join(projectDir, f)));
        for (let i = list.length; i < n; i++) {
          const rel = await oneCandidate(imgStep, sc, kind, i);
          if (!rel) break;
          list.push(rel);
        }
        if (list.length) sc.candidates = { ...(sc.candidates ?? {}), [kind]: list };
      }
      saveProject(projectDir, project);
    }
  }
  async function oneCandidate(step: RouteStep, sc: Scene, kind: 'sketch' | 'frame', i: number): Promise<string | undefined> {
    const dir = path.join(sceneDirOf(projectDir, sc), 'candidates');
    const tmp = path.join(dir, `tmp-${kind}-${i}`);
    fs.mkdirSync(tmp, { recursive: true });
    const scene: Scene = { ...sc, visualIntent: kind === 'sketch' ? sketchIntent(sc) : sc.visualIntent, variation: (sc.variation ?? 0) + 101 + i + (kind === 'sketch' ? 50 : 0), firstFrame: undefined, status: {}, artifacts: {} };
    try {
      for (const b of step.bindings) {
        const exec = deps.executors[b.type];
        if (!exec || signal.aborted) continue;
        try {
          const r = await exec({ project: sceneProject(project, sc), projectDir, step, binding: b, scene, sceneDir: tmp, outDir: path.join(projectDir, 'out'), settings: execSettings(), signal,
            log: (line) => emit({ t: 'log', stepId: 'storyboard', sceneId: sc.id, line }) });
          const img = r.files.find((f) => /\.(png|jpe?g|webp)$/i.test(f) && fs.existsSync(f));
          if (!img) continue;
          const name = `${kind}-${i + 1}${path.extname(img).toLowerCase()}`;
          fs.copyFileSync(img, path.join(dir, name));
          emit({ t: 'log', stepId: 'storyboard', sceneId: sc.id, line: `cena ${sc.index}: ${kind === 'sketch' ? 'esboço' : 'quadro'} ${i + 1} pronto` });
          return path.relative(projectDir, path.join(dir, name)).split(path.sep).join('/');
        } catch (e) { emit({ t: 'log', stepId: 'storyboard', sceneId: sc.id, line: `cena ${sc.index}: ${bindingLabel(b)} falhou (${(e as Error).message.slice(0, 160)})` }); }
      }
      return undefined;
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }

  /**
   * Pré-checagem: qual harness/modelo cada etapa vai usar (resolve "auto") e se
   * está tudo instalado. Não bloqueia a execução — só informa.
   */
  async function preflight(ordered: RouteStep[], active: (st: RouteStep) => boolean) {
    try {
      const steps: Array<{ id: string; kind: string; label: string; binding: string; harness?: string; model?: string; ok?: boolean; note?: string }> = [];
      for (const st of ordered) {
        if (!active(st)) continue;
        const b = st.bindings?.[0];
        const item: (typeof steps)[number] = { id: st.id, kind: st.kind, label: st.label, binding: b ? bindingLabel(b) : '(sem executor)', ok: true };
        if (b?.type === 'harness') {
          try {
            const r = await resolveHarness(deps.settings, { type: 'harness', harness: b.harness, model: b.model }, (route ?? project.route)?.harnessFallback);
            item.harness = r.id;
            item.model = r.model || r.cfg.defaultModel || '(padrão)';
            if (isHttpHarness(r.cfg)) item.note = `HTTP ${r.cfg.command.trim()}`;
            else {
              const cmd = resolveHarnessCommand(r.cfg);
              if (!cmd.found) { item.ok = false; item.note = `comando "${r.cfg.command.trim()}" não encontrado no PATH`; }
              else if (cmd.command !== r.cfg.command.trim()) item.note = `usando ${cmd.command}`;
            }
          } catch (e) { item.ok = false; item.note = (e as Error).message; }
        }
        steps.push(item);
      }
      emit({ t: 'run.preflight', steps, plugins: project.plugins });
      const hs = steps.filter((s) => s.harness).map((s) => `${s.id}: ${s.harness}${s.model && s.model !== '(padrão)' ? '/' + s.model : ''}`);
      if (hs.length) emit({ t: 'log', line: `rota "${route.name}" — provedor/modelo por etapa → ${hs.join(' · ')}` });
      for (const s of steps.filter((x) => x.ok === false)) emit({ t: 'log', line: `⚠ etapa ${s.id}: ${s.note}` });
      if (project.plugins?.length) emit({ t: 'log', line: `plugins ativos: ${project.plugins.join(', ')}` });
      if (noFallback) emit({ t: 'log', line: '🚫 sem reserva: cada etapa usa só o primeiro provedor; se falhar, a execução para com o erro' });
    } catch { /* pré-checagem nunca impede a execução */ }
  }

  /** Trilha que conduz a edição: música do usuário (arquivo/trecho/coletânea) ou a canção gerada (out/music.mp3). */
  function drivingMusic(): string | undefined {
    const att = musicAttachment(project, projectDir);
    if (att) return att;
    const song = path.join(projectDir, 'out', 'music.mp3');
    return isLyricVideo(project) && fs.existsSync(song) ? song : undefined;
  }
  /**
   * Videoclipe (canção com letra, pasta do usuário, trecho de música): cada corte entre cenas vai para a batida
   * mais próxima (tempo forte preferido), sem passar do limite do clipe. Cenas com duração manual ficam como estão.
   */
  function beatSnapScenes(list: Array<Partial<Scene>>, maxClip: number): Array<Partial<Scene>> | undefined {
    const musical = isLyricVideo(project) || !!project.skill?.musicVideo || !!project.musicSegment || /^music/.test(String(project.skill?.appearance ?? ''));
    if (!musical || isMusicClip(project) || list.length < 2 || !deps.settings.ffmpeg) return undefined;
    const music = drivingMusic();
    if (!music) return undefined;
    try {
      const grid = analyzeBeats(deps.settings.ffmpeg, music);
      if (grid.beats.length < 8 || grid.confidence < 0.15) { emit({ t: 'log', line: `beat grid: batida pouco clara em ${path.basename(music)} — cortes ficam como no plano` }); return undefined; }
      const durs = list.map((s) => Math.max(0.5, Number(s.durationSec) || 0));
      if (durs.some((d) => !(d > 0))) return undefined;
      const r = snapToBeats(durs, grid, { maxSec: maxClip > 0 ? maxClip : undefined, locked: list.map((s) => !!s.manualDuration) });
      const qa = cutsOnBeat(r.durations, grid.beats);
      try { fs.mkdirSync(path.join(projectDir, 'out'), { recursive: true }); fs.writeFileSync(path.join(projectDir, 'out', 'beats.json'), JSON.stringify(grid, null, 1)); } catch { /* opcional */ }
      project.beatSync = { bpm: grid.bpm, cuts: qa.cuts, onBeat: qa.onBeat };
      emit({ t: 'log', line: `beat grid: ${grid.bpm} BPM (${grid.beats.length} batidas) — ${qa.onBeat}/${qa.cuts} cortes no beat (±1 quadro)` });
      if (!r.snapped) return undefined;
      return list.map((s, i) => ({ ...s, durationSec: r.durations[i] }));
    } catch (e) { emit({ t: 'log', line: `⚠ beat grid: ${(e as Error).message.split('\n')[0]}` }); return undefined; }
  }

  function loadScenes() {    const file = path.join(projectDir, 'scenes.json');
    const raw = toAbs(readJson<Array<Partial<Scene>>>(file, []), projectDir);
    let list = Array.isArray(raw) ? raw : [];
    /* Clipe musical = UMA cena em loop. Modelos pequenos às vezes devolvem duas
       variações da mesma cena; manter só a primeira evita gerar dois vídeos. */
    const editStep = (project.route?.steps ?? []).find((st) => st.id === 'edit' && st.kind === 'edit');
    const perTrack = !!(editStep?.params as Record<string, unknown> | undefined)?.perTrackLoop
      || String((editStep?.params as Record<string, unknown> | undefined)?.loopMode ?? '') === 'per-track';
    if (isMusicClip(project) && list.length > 1 && !perTrack) {
      emit({ t: 'log', line: `clipe musical: ${list.length} cenas no scenes.json → usando só a primeira (loop único)` });
      list = list.slice(0, 1);
    }
    /* vídeo em código: menos cenas, de 10 a 19 s; se o modelo devolveu cenas curtas, junta as seguidas */
    if (!project.sceneSec && isLongCodeVideo(project, routeSceneKinds(project), pluginsRoot(deps.settings))) {
      const merged = mergeShortCodeScenes(list);
      if (merged.length !== list.length) {
        emit({ t: 'log', line: `vídeo em código: ${list.length} cenas curtas → ${merged.length} cenas de ≥ ${CODE_SCENE_MIN_SEC} s (trechos seguidos juntados)` });
        list = merged;
        try { fs.writeFileSync(file, JSON.stringify(list, null, 2)); } catch { /* só o projeto em memória */ }
      }
    }
    /* tipo que a rota não produz (ex.: "code" numa rota de vídeo IA) vira o que ela produz — senão a cena ficava sem
       visual e a montagem punha um cartão com o título */
    {
      const kinds = routeSceneKinds(project);
      const fit = fitSceneKinds(list, kinds);
      if (fit.changed) { emit({ t: 'log', line: `plano de cenas: ${fit.changed} cena(s) com tipo que a rota não produz → ${kinds.has('video') ? 'video' : 'image'}` }); list = fit.list; }
      /* clipe com limite (params.maxClipSec da etapa de vídeo, ex.: 10 s do H3/Muse): cena maior vira várias seguidas */
      const vstep = (project.route?.steps ?? []).find((st) => st.enabled && st.kind === 'video');
      const maxClip = Number((vstep?.params as Record<string, unknown> | undefined)?.['maxClipSec'] ?? 0);
      const split = splitLongScenes(list, maxClip);
      if (split.changed) { emit({ t: 'log', line: `plano de cenas: cenas com mais de ${maxClip} s divididas (${list.length} → ${split.list.length} cenas)` }); list = split.list; }
      const beat = beatSnapScenes(list, maxClip);
      if (beat) list = beat;
      if (fit.changed || split.changed || beat) { try { fs.writeFileSync(file, JSON.stringify(list, null, 2)); } catch { /* só o projeto em memória */ } }
    }
    /* remix: MESMO RITMO do original — uma cena por plano medido, com a mesma duração */
    if (/remix/i.test(project.skillId ?? '')) {
      ensureCutTimes(project);
      const pace = remixPace(project);
      const shots = remixTargets(project.refVideo?.edit, Number(project.refVideo?.durationSec) || 0).map((t) => Math.round(t.dur * pace * 100) / 100);
      if (shots?.length && list.length === shots.length) {
        /* a fala ADAPTADA tem de caber: plano curto do original (2,6 s) com 12 palavras cortava o diálogo no meio —
           a cena cresce até a fala caber (máx. 15 s, limite do H3); falas que já cabem mantêm o ritmo do original */
        const wps = (project.skill?.formatDna?.wpm ?? 156) / 60;
        const rd = remixDurations(list, shots, wps);
        list = rescaleShotTimes(rd.list as typeof list, shots) as typeof list;
        const grown = rd.grown;
        if (rd.sum > rd.goal + 0.05 || grown.length) emit({ t: 'log', line: `remix: duração do plano ${rd.sum.toFixed(1)} s (original ${rd.goal.toFixed(1)} s)${rd.sum > rd.goal * 1.05 ? ' — ⚠ as falas não cabem no tempo do original: encurte as falas' : ' ✓'}` });
        emit({ t: 'log', line: `remix: durações das ${shots.length} cenas = planos do original (${shots.map((x) => x.toFixed(1)).join(' · ')} s)` });
        if (grown.length) emit({ t: 'log', line: `remix: ${grown.length} cena(s) alongada(s) para a fala caber inteira: ${grown.join(' · ')}` });
      } else if (shots?.length) emit({ t: 'log', line: `⚠ remix: ${list.length} cenas no plano × ${shots.length} planos no original — durações mantidas` });
    }
    /* QUADRINHO: o plano às vezes junta no FIM as cenas extras (um painel que não virou cena, sem fala) — na parte 3 do
       Ressuscitei foram 36 cenas mudas depois da última fala. Cada cena volta para junto da página de onde veio */
    if (!/remix/i.test(project.skillId ?? '')) {
      const before = list.map((s) => (s as { id?: string }).id ?? '').join(',');
      list = orderByPanelPage(list as Array<{ panel?: unknown }>) as typeof list;
      if (list.map((s) => (s as { id?: string }).id ?? '').join(',') !== before) emit({ t: 'log', line: 'quadrinho: cenas reordenadas pela página de origem (as extras sem fala ficam junto da sua página, não no fim)' });
    }
    const prevScenes = new Map(project.scenes.map((x) => [x.id, x]));
    const bibleVoices = voiceSheet(projectDir);
    project.scenes = list.map((s, i) => {
      /* diálogo: "NOME: fala" numa linha só vira "speaker" + fala (o nome não é falado) */
      const raw = s.narration ?? '';
      const single = !/[\r\n]/.test(raw.trim()) ? splitSpeakerTag(raw) : undefined;
      const declared = typeof s.speaker === 'string' && s.speaker.trim() ? s.speaker.trim() : undefined;
      /* MiniMax H3 ref2v: planos escritos pelo harness; sem "narration", as falas dos planos viram a narração da cena */
      /* a voz de cada fala vem da bíblia ("## Vozes") quando ela tem a pessoa: o plano do 4B inventava "female, 22 years"
         para o menino de 12 anos que a bíblia descrevia — o H3 falava com voz de moça */
      const shots = normalizeShots((s as { shots?: unknown }).shots)?.map((x) => {
        /* "HARUTO (Pensamento)" / "AKIKO (Lembrança)": o H3 precisa do NOME puro (é o rótulo da foto); pensamento vira thought */
        const par = x.speaker && /\(([^)]*)\)/.exec(x.speaker)?.[1];
        const y = par ? { ...x, speaker: x.speaker!.replace(/\s*\(.*?\)\s*/g, ' ').trim(), ...(/pensa|thought|inner/i.test(par) ? { thought: true } : {}) } : x;
        const v = y.speaker && bibleVoices.find((b) => b.name.trim().toUpperCase() === y.speaker!.trim().toUpperCase())?.voice;
        return v ? { ...y, voice: v } : y;
      });
      const shotLines = (shots ?? []).filter((x) => x.line && x.speaker);
      const speaker = declared ?? single?.speaker ?? shotLines[0]?.speaker;
      const narration0 = single?.speaker && (!declared || declared.toLowerCase() === single.speaker.toLowerCase()) ? single.text : raw;
      const narration = narration0.trim() || shotLines.map((x) => x.line).join(' ');
      const str = (v: unknown, n: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : undefined);
      const sx = s as Record<string, unknown>;
      return {
        shots,
        location: str(sx.location, 80),
        props: Array.isArray(sx.props) ? (sx.props as unknown[]).map(String).map((x) => x.trim()).filter(Boolean).slice(0, 4) : undefined,
        wardrobe: sx.wardrobe && typeof sx.wardrobe === 'object' && !Array.isArray(sx.wardrobe)
          ? Object.fromEntries(Object.entries(sx.wardrobe as Record<string, unknown>).filter(([k, v]) => k.trim() && typeof v === 'string' && v.trim()).slice(0, 6).map(([k, v]) => [k.trim(), String(v).trim().slice(0, 240)]))
          : undefined,
        panel: str(sx.panel, 200),
        panelNote: str(sx.panelNote, 120),
        /* lutas épicas: tipo de luta da cena (LoRAs do MiniMax H3) e golpe final */
        fight: str(sx.fight, 30),
        loras: Array.isArray(sx.loras) ? (sx.loras as unknown[]).map((x) => String(x).toLowerCase().trim()).filter((x) => /^[a-z]{3,10}$/.test(x)).slice(0, 4) : undefined,
        finisher: sx.finisher === true ? true : undefined,
        /* parte/episódio (quadrinho viral: 1–3; quadrinho em episódios: até 60) */
        part: Number(sx.part) >= 1 && Number(sx.part) <= 60 ? Math.round(Number(sx.part)) : undefined,
        /* episódios: a cena da prévia (gancho) e a frase da recapitulação (pensamento da protagonista) */
        hook: sx.hook === true ? true : undefined,
        recap: str(sx.recap, 200),
        setting: str(sx.setting, 400),
        soundscape: str(sx.soundscape, 400),
        music: str(sx.music, 300),
        id: s.id ?? `s${String(i + 1).padStart(2, '0')}`,
        index: i + 1,
        title: s.title ?? `Cena ${i + 1}`,
        narration,
        visualIntent: s.visualIntent ?? '',
        /* H3 ref2v: fala densa demais para o clipe sai embolada ou cortada → alonga a cena (até 10 s) para no máximo ~2,6 palavras/s */
        durationSec: shots?.length && !s.manualDuration && Number(s.durationSec) > 0 && narration.split(/\s+/).filter(Boolean).length > 2.7 * Number(s.durationSec)
          ? Math.min(10, Math.max(Number(s.durationSec), Math.ceil(narration.split(/\s+/).filter(Boolean).length / 2.6)))
          : s.durationSec,
        manualDuration: s.manualDuration,
        keepSpeech: (s as { keepSpeech?: boolean }).keepSpeech,
        speechMax: Number((s as { speechMax?: number }).speechMax) > 0 ? Number((s as { speechMax?: number }).speechMax) : undefined,
        subtitle: s.subtitle,
        effects: s.effects,
        variation: s.variation,
        kind: s.kind ?? 'image',
        camera: s.camera,
        searchTerms: termsText(s.searchTerms) || [s.title, s.visualIntent].filter(Boolean).join(' ').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter((w) => w.length > 2).slice(0, 6).join(' ') || undefined,
        videoPrompt: s.videoPrompt,
        speaker,
        emotion: normalizeEmotion(s.emotion),
        thought: (s as { thought?: unknown; pensamento?: unknown }).thought === true || (s as { pensamento?: unknown }).pensamento === true || undefined,
        delivery: typeof s.delivery === 'string' && s.delivery.trim() ? s.delivery.trim().slice(0, 120) : undefined,
        userMedia: typeof s.userMedia === 'string' && s.userMedia.trim() ? s.userMedia.trim() : undefined,
        clipStart: Number(s.clipStart) > 0 ? Math.round(Number(s.clipStart) * 100) / 100 : undefined,
        trimStart: Number(s.trimStart) > 0 ? Math.round(Number(s.trimStart) * 1000) / 1000 : undefined,
        clipCrop: s.clipCrop && Number(s.clipCrop.w) > 0 && Number(s.clipCrop.h) > 0
          ? { w: Math.round(Number(s.clipCrop.w)), h: Math.round(Number(s.clipCrop.h)), x: Math.max(0, Math.round(Number(s.clipCrop.x) || 0)), y: Math.max(0, Math.round(Number(s.clipCrop.y) || 0)) }
          : undefined,
        notes: s.notes,
        mixSkill: typeof s.mixSkill === 'string' && s.mixSkill.trim() ? s.mixSkill.trim().slice(0, 80) : undefined,
        sfx: Array.isArray(s.sfx) ? s.sfx.map(String) : undefined,
        sfxCues: Array.isArray(s.sfxCues) ? s.sfxCues : undefined,
        overrides: s.overrides,
        status: {},
        artifacts: {},
      };
    });
    /* ACABAMENTO DE CINEMA: nenhum plano acima do limite (cinema.maxShotSec) — o modelo às vezes estica um plano */
    { const cm = cinemaOf(project);
      if (cm.maxShotSec) {
        const r = capShotLengths(project.scenes, cm.maxShotSec);
        project.scenes = r.scenes;
        if (r.fixed.length) emit({ t: 'log', line: `planos de no máximo ${cm.maxShotSec} s: ${r.fixed.length} cena(s) ajustada(s) — ${r.fixed.slice(0, 6).join(' · ')}` });
      } }
    /* opções/escolhas do storyboard sobrevivem ao recarregar o plano (mesma cena, mesmo visual) */
    for (const sc of project.scenes) {
      const pv = prevScenes.get(sc.id);
      if (!pv || pv.visualIntent !== sc.visualIntent) continue;
      if (pv.candidates) sc.candidates = pv.candidates;
      if (pv.firstFrame) sc.firstFrame = pv.firstFrame;
      if (pv.sketch) sc.sketch = pv.sketch;
      if (!sc.emotion && pv.emotion) sc.emotion = pv.emotion;
      if (!sc.delivery && pv.delivery) sc.delivery = pv.delivery;
    }
    /* SÉRIE: o episódio 2+ abre no último quadro do episódio anterior (cena 1 = continuação; a imagem da cena é pulada) */
    const op = project.series?.openingFrame;
    const first = project.scenes[0];
    if (op && first && !first.firstFrame && (project.series?.episode ?? 1) > 1) {
      const abs = path.isAbsolute(op) ? op : path.join(projectDir, op);
      if (fs.existsSync(abs)) { first.firstFrame = op; emit({ t: 'log', line: `🎞 série: a cena ${first.id} começa no último quadro do Ep. ${project.series!.episode - 1}` }); }
    }
    /* HISTÓRIA: cada clipe de 2 a 10 s (a duração definida à mão no editor vale como está) */
    if (isStoryTagged(project)) {
      const fixed = clampStoryScenes(project.scenes, storyClipMax(project));
      if (fixed.length) emit({ t: 'log', line: `história: duração de clipe entre ${STORY_CLIP_MIN} e ${storyClipMax(project)} s — ajustadas: ${fixed.join(' · ')}` });
      const long = project.scenes.filter((s) => !s.manualDuration && (s.narration ?? '').split(/\s+/).filter(Boolean).length > 2.8 * storyClipMax(project)).map((s) => s.id);
      if (long.length) emit({ t: 'log', line: `⚠ história: fala longa demais para ${storyClipMax(project)} s em ${long.join(', ')} — encurte a fala (ou divida a cena) no editor` });
    }
    emit({ t: 'log', line: `scenes.json carregado: ${project.scenes.length} cenas` });
  }

  /**
   * Reservas de harness para uma etapa cuja cadeia se esgotou: a lista da rota (harnessFallback) ou,
   * sem ela, os harnesses usados nas outras etapas da rota e, por último, os instalados (ordem do "auto").
   * Só para etapas executadas por harness; não repete os que já foram tentados.
   */
  function harnessFallbacks(chain: Binding[], tried: Set<string>): Binding[] {
    const tpl = [...chain].reverse().find((b) => b.type === 'harness') as Extract<Binding, { type: 'harness' }> | undefined;
    if (!tpl) return [];
    const rt = route ?? project.route;
    /* reservas explícitas: as da rota/projeto, senão as padrão das Configurações */
    const explicit = rt?.harnessFallback?.length ? rt.harnessFallback : deps.settings.harnessFallback?.length ? deps.settings.harnessFallback : undefined;
    const fromRoute = (explicit
      ?? (rt?.steps ?? []).flatMap((st) => st.bindings).filter((b): b is Extract<Binding, { type: 'harness' }> => b.type === 'harness' && b.harness !== 'auto').map((b) => b.harness)) as string[];
    const ids = [...new Set([...fromRoute, ...(explicit ? [] : AUTO_ORDER)])];
    const out: Binding[] = [];
    for (const id of ids) {
      if (tried.has(id) || id === 'auto') continue;
      const cfg = deps.settings.harnesses[id as keyof Settings['harnesses']];
      if (!cfg) continue;
      /* local (HTTP) só se a rota indicar; CLI só se estiver instalado */
      if (isHttpHarness(cfg) ? !fromRoute.includes(id) : !resolveHarnessCommand(cfg).found) continue;
      const sameModel = (rt?.steps ?? []).flatMap((st) => st.bindings).find((b) => b.type === 'harness' && b.harness === id) as Extract<Binding, { type: 'harness' }> | undefined;
      out.push({ ...tpl, harness: id as typeof tpl.harness, model: sameModel?.model, effort: sameModel?.effort ?? tpl.effort });
      if (out.length >= 3) break;
    }
    return out;
  }

  /**
   * CLIPE/IMAGEM JÁ GERADOS desta cena (vídeo → clips/, imagem → frames/): pela chave do cache ou, se a chave mudou
   * (provedor, parâmetro ou plano regravado depois), por um resultado guardado DESTA cena cujo arquivo existe —
   * reaproveita em vez de gerar de novo (retomar um lote gastava horas/créditos refazendo clipes prontos).
   * Chamada ANTES da fila da GPU: cena pronta não espera atrás de uma geração. "Regerar cena" usa noCache.
   */
  function reuseSceneMedia(step: RouteStep, scene: Scene, bindings: Binding[]): boolean {
    const sub = step.kind === 'video' ? 'clips' : step.kind === 'image' ? 'frames' : undefined;
    if (!sub || opts.noCache || !bindings.length) return false;
    /* arquivo do usuário na cena ou quadro inicial escolhido (storyboard/continuidade): o caminho normal decide */
    if (scene.userMedia || (step.kind === 'image' && (scene.firstFrame || scene.continuityFrom))) return false;
    const ok = (files: string[] | undefined) => !!files?.length && files.every((f) => fs.existsSync(f) && fs.statSync(f).size > 0);
    let files = bindings.map((b) => cache[cacheKey(project, step, b, scene)]).find(ok);
    if (!files) {
      const dir = path.join(sceneDirOf(projectDir, scene), sub) + path.sep;
      files = Object.values(cache).find((fl) => ok(fl) && fl.every((f) => f.startsWith(dir)));
      if (!files) return false;
      if (!sceneMediaMatches(sceneDirOf(projectDir, scene), sub, scene)) { emit({ t: 'log', stepId: step.id, sceneId: scene.id, line: `${step.id}: o arquivo guardado é de outra versão da cena (plano reescrito) — gera de novo` }); return false; }
      emit({ t: 'log', stepId: step.id, sceneId: scene.id, line: `${step.id}: ${path.basename(files[0]!)} já gerado para esta cena — reaproveitado (a configuração mudou depois)` });
      cache[cacheKey(project, step, bindings[0]!, scene)] = files;
      try { writeJsonAtomic(cachePath, toRel(cache, projectDir)); } catch { /* grava na próxima etapa */ }
    }
    emit({ t: 'step.cache_hit', stepId: step.id, sceneId: scene.id });
    finish(step, scene, files);
    return true;
  }

  /* sem GPU local: o Whisper das legendas e das conferências roda na CPU */
  function execSettings(): typeof deps.settings { return project.localGpu === false ? { ...deps.settings, whisper: { ...(deps.settings.whisper ?? { python: 'python', model: 'small' }), device: 'cpu' } } as typeof deps.settings : deps.settings; }
  async function runUnit(step: RouteStep, scene?: Scene): Promise<{ ok: boolean; reason?: string; cached?: boolean }> {
    const sceneId = scene?.id;
    let bindings: Binding[] = (scene?.overrides?.[step.id] as Binding[] | undefined) ?? step.bindings;
    /* trilha por código escolhida no projeto: vai à frente em qualquer rota (as outras ficam de reserva) */
    if (step.kind === 'music' && project.codeMusic && bindings.length && !bindings.some((b) => b.type === 'builtin' && (b.tool === 'lyric-song' || b.tool === 'clip-musical'))) {
      const isCode = (b: Binding) => b.type === 'builtin' && b.tool === 'music-code';
      bindings = [{ type: 'builtin', tool: 'music-code' }, ...bindings.filter((b) => !isCode(b))];
    }
    bindings = preferComfyMusic(step, bindings);
    bindings = withTaomateAfterGuru(step, bindings);
    /* LUTA MISTA (usuário, 01/01): cenas sem ação (diálogo, encontro, desfecho) no motor local; cenas de ação no serviço de nuvem da rota.
       O outro lado fica de reserva, atrás. */
    if (step.kind === 'video' && scene && (step.params as { hybridAction?: boolean } | undefined)?.hybridAction) {
      const local = bindings.filter((b) => isLocalGpuBinding(b, deps.settings.comfyServers as never));
      const cloud = bindings.filter((b) => !isLocalGpuBinding(b, deps.settings.comfyServers as never));
      const action = inferFightKind(scene) !== 'dialogo';
      bindings = action ? [...cloud, ...local] : [...local, ...cloud];
      emit({ t: 'log', stepId: step.id, sceneId, line: `luta mista: cena ${action ? 'de AÇÃO → nuvem primeiro' : 'sem ação → local primeiro'}` });
    }
    /* projeto "sem GPU local" (pedido do usuário, 29/12): os motores locais saem da cadeia; sem nenhum de fora, a etapa falha */
    /* localGpuSteps: etapas liberadas na GPU local mesmo assim (quadros no Guru, animação no Wan2GP UltraFrame — pedido de 29/12) */
    if (project.localGpu === false && !(project.localGpuSteps ?? []).includes(step.id)) {
      const keep = bindings.filter((b) => !isLocalGpuBinding(b, deps.settings.comfyServers as never));
      if (keep.length !== bindings.length) emit({ t: 'log', stepId: step.id, sceneId, line: `sem GPU local: ${bindings.length - keep.length} motor(es) local(is) fora da cadeia${keep.length ? '' : ' — não sobrou motor'}` });
      if (!keep.length) { if (scene) scene.status[step.id] = 'failed'; return { ok: false, reason: 'sem GPU local: esta etapa só tem motores locais' }; }
      bindings = keep;
    }
    const sceneDir = scene ? sceneDirOf(projectDir, scene) : undefined;
    if (sceneDir) fs.mkdirSync(sceneDir, { recursive: true });
    if (scene) scene.status[step.id] = 'running';

    if (bindings.length === 0) {
      if (scene) scene.status[step.id] = 'skipped';
      emit({ t: 'step.skipped', stepId: step.id, sceneId, reason: 'sem bindings' });
      return { ok: true };
    }
    /* legendas desligadas no projeto: a etapa é pulada (o lyric video sempre tem a letra) e um .srt antigo sai do vídeo */
    if (step.kind === 'subtitles' && project.subtitles === 'off' && !isLyricVideo(project)) {
      try { fs.rmSync(path.join(projectDir, 'out', 'subtitles.srt'), { force: true }); } catch { /* ignora */ }
      emit({ t: 'step.skipped', stepId: step.id, sceneId, reason: 'legendas desligadas neste projeto (ligue no editor, cartão "Legendas")' });
      return { ok: true };
    }

    /* cena sem fala (pausa dramática, só imagem): nada a narrar; a montagem põe silêncio na duração da cena */
    if ((step.kind === 'narration' || step.kind === 'transcribe') && scene && !scene.narration?.trim()) {
      scene.status[step.id] = 'skipped';
      scene.artifacts[step.id] = [];
      emit({ t: 'step.skipped', stepId: step.id, sceneId, reason: 'cena sem fala — fica em silêncio' });
      return { ok: true };
    }

    /* audioOverride da cena: clipe/lyric não tem voz — a narração (e a transcrição) são puladas
       para que documentário + clipe possam conviver no mesmo vídeo (catálogo pág. 35-37). */
    if ((step.kind === 'narration' || step.kind === 'transcribe') && scene) {
      const contract = scene.audioOverride?.contract;
      if (contract === 'musica' || contract === 'silencio') {
        scene.status[step.id] = 'skipped';
        scene.artifacts[step.id] = [];
        emit({ t: 'step.skipped', stepId: step.id, sceneId, reason: `áudio da cena = ${contract === 'musica' ? 'só música (sem voz)' : 'silenciar voz'} — contrato de áudio da cena` });
        return { ok: true };
      }
    }

    /* fala do MiniMax H3: a voz sai do próprio vídeo (emoção e lábios juntos); o TTS fica de reserva */
    if (step.kind === 'narration' && scene && speechInVideo() && !ttsFallback.has(scene.id)) {
      scene.status[step.id] = 'skipped';
      scene.artifacts[step.id] = [];
      emit({ t: 'step.skipped', stepId: step.id, sceneId, reason: 'fala gerada no vídeo pelo MiniMax H3 (a narração por TTS entra só se o vídeo vier sem fala)' });
      return { ok: true };
    }
    /* clonagem/áudio interno do H3: a cena mantém a duração do plano.
       O áudio fora da fala esperada é silenciado depois (keepVideoSpeech), sem encolher o clipe. */
    if (step.kind === 'video' && scene && speechInVideo() && scene.narration?.trim() && !scene.manualDuration) {
      const sec = estimateSpeechSec(scene.narration, (project.skill?.formatDna?.wpm ?? 156) / 60);
      if (Math.abs((scene.durationSec ?? 0) - sec) > 0.8) {
        emit({ t: 'log', stepId: step.id, sceneId, line: `🗣 fala estimada em ${sec} s para uma cena de ${scene.durationSec ?? '?'} s — a cena mantém a duração do plano (o áudio fora da fala é silenciado)` });
      }
    }
    /* quadro inicial escolhido (storyboard) ou continuidade da cena anterior: vira a imagem da cena */
    /* novo ângulo pedido (angleRefresh): a etapa roda mesmo com quadro escolhido — ela redesenha os quadros prontos */
    /* a etapa que faz o 1º E o último quadro do remix não pula pela escolha do 1º: sem o último a cena ia ao vídeo só com o 1º (ep2 s11/s14/s17/s20, 29/12) */
    const needsLast = !!scene && bindings.some((b) => b.type === 'builtin' && (b as { tool?: string }).tool === 'remix-storyboard-frames') && !fs.existsSync(path.join(projectDir, 'storyboard', `${scene.id}-fim.png`));
    /* REFAZER pedido (execução sem cache) na etapa dos quadros do remix: o 1º quadro marcado como "escolhido" é o próprio
       resultado dela — pular fazia o conserto das cenas 22/26/27 do ep2 (30/12) não refazer nada e montar com o quadro velho */
    const redoOwn = !!scene && !!opts.noCache && bindings.some((b) => b.type === 'builtin' && (b as { tool?: string }).tool === 'remix-storyboard-frames') && /(^|[\\/])storyboard[\\/][^\\/]+-inicio\.png$/.test(String(scene.firstFrame ?? ''));
    if (step.kind === 'image' && scene && (scene.firstFrame || scene.continuityFrom) && !needsLast && !redoOwn && !(step.params as Record<string, unknown> | undefined)?.['angleRefresh']) {
      const f = sceneFrameFile(project, scene, projectDir, 'first');
      if (f && fs.existsSync(f)) {
        const why = scene.firstFrame ? 'quadro inicial escolhido no storyboard' : `continuidade da cena ${scene.continuityFrom}`;
        emit({ t: 'log', stepId: step.id, sceneId, line: `🎞 ${why}: ${frameLabel(f)}` });
        finish(step, scene, [f]);
        return { ok: true, cached: true };
      }
    }

    // cache: qualquer binding da cadeia com artefato válido evita reexecução
    const staleUpstream = REASSEMBLE_KINDS.has(step.kind) && step.dependsOn.find((d) => fresh.has(d));
    if (staleUpstream) emit({ t: 'log', stepId: step.id, sceneId, line: `"${staleUpstream}" foi refeita nesta execução → ${step.id} refeita (sem cache)` });
    /* REFAZER SÓ CENAS (sceneIds sem stepIds): o sem-cache vale para as etapas das cenas; roteiro, bíblia e plano (etapas do projeto)
       ficam no cache — senão o plano inteiro era reescrito e o projeto perdia as cenas prontas (Tifa × Lara, 31/12) */
    const keepProject = !scene && !!opts.only?.sceneIds?.length && !opts.only?.stepIds?.length;
    if ((!opts.noCache || keepProject) && !staleUpstream) {
      for (const b of bindings) {
        const hit = cache[cacheKey(project, step, b, scene)];
        if (hit && hit.length > 0 && hit.every((f) => fs.existsSync(f)) && !emptyPlan(step, hit)) {
          const older = !scene && olderThanDeps(step, hit);
          if (older) { emit({ t: 'log', stepId: step.id, line: `"${older}" é mais nova que o resultado guardado → ${step.id} refeita (sem cache)` }); break; }
          emit({ t: 'step.cache_hit', stepId: step.id, sceneId });
          finish(step, scene, hit);
          return { ok: true, cached: true };
        }
      }
      if (scene && reuseSceneMedia(step, scene, bindings)) return { ok: true, cached: true };
    }

    let lastReason = 'sem tentativas';
    /* a cadeia cresce uma vez: esgotados os harnesses da etapa, entram as reservas indicadas pela rota */
    /* "sem reserva" = o PRIMEIRO PROVEDOR UTILIZÁVEL: um provedor sem chave ou não instalado é pulado sem contar
       (antes a cadeia era cortada no 1º — OpenAI TTS sem chave parava a narração com ComfyUI/Wan2GP logo atrás) */
    const chain: Binding[] = [...bindings];
    const tried = new Set<string>();
    let extended = noFallback;
    for (let bi = 0; ; bi++) {
      if (bi >= chain.length) {
        if (extended || signal.aborted) break;
        extended = true;
        const extra = harnessFallbacks(chain, tried);
        if (!extra.length) break;
        emit({ t: 'log', stepId: step.id, sceneId, line: `tentativas esgotadas — reservas de harness da rota: ${extra.map((b) => bindingLabel(b)).join(' → ')}` });
        emit({ t: 'step.fallback', stepId: step.id, sceneId, from: bindingLabel(chain[chain.length - 1]!), to: bindingLabel(extra[0]!), reason: lastReason });
        chain.push(...extra);
      }
      const binding = chain[bi]!;
      const label = bindingLabel(binding);

      /* provedor que nem está instalado: não gasta tentativas nem tempo — vai
         direto para o próximo da cadeia (o aviso já saiu na pré-checagem). */
      let localKey: string | undefined;
      /* Guru Studio: a conta gera UM pedido por vez — as cenas esperam na fila da conta e a espera não conta no tempo máximo
         (antes, com 3 cenas em paralelo, a 2ª e a 3ª estouravam o tempo esperando e o pedido já pago ficava sem baixar) */
      if (binding.type === 'flow' && (binding as { site?: string }).site === 'guru') localKey = `guru:${project.flowAccount || (binding as { account?: string }).account || 'padrão'}`;
      if (binding.type === 'harness') {
        try {
          const r = await resolveHarness(deps.settings, binding, (route ?? project.route)?.harnessFallback);
          tried.add(r.id);
          if (isHttpHarness(r.cfg)) localKey = localModelKey(r.cfg.command);
          if (!isHttpHarness(r.cfg) && !resolveHarnessCommand(r.cfg).found) {
            lastReason = `${r.id}: comando "${r.cfg.command.trim()}" não encontrado`;
            emit({ t: 'step.fallback', stepId: step.id, sceneId, from: label, to: chain[bi + 1] ? bindingLabel(chain[bi + 1]!) : '(fim da cadeia)', reason: `${r.id} não está instalado — sem novas tentativas` });
            emit({ t: 'log', stepId: step.id, sceneId, line: `pulando ${label}: ${r.id} não está instalado (configure em Providers (provedores) ou use "auto")` });
            continue;
          }
        } catch { /* deixa o executor reportar o motivo real */ }
      }
      /* API sem chave (ou provedor removido): também não gasta tentativas */
      if (binding.type === 'api') {
        const p = deps.settings.providers.find((x) => x.id === binding.provider);
        const noKey = !p ? 'não configurado' : !p.apiKey && providerNeedsKey(p) ? 'sem chave de API' : '';
        if (noKey) {
          lastReason = `provider "${binding.provider}" ${noKey}`;
          emit({ t: 'step.fallback', stepId: step.id, sceneId, from: label, to: chain[bi + 1] ? bindingLabel(chain[bi + 1]!) : '(fim da cadeia)', reason: `${lastReason} — sem novas tentativas` });
          emit({ t: 'log', stepId: step.id, sceneId, line: `pulando ${label}: ${lastReason} (Configurações → Providers)` });
          continue;
        }
      }

      const key = cacheKey(project, step, binding, scene);
      emit({ t: 'step.start', stepId: step.id, sceneId, binding: label });
      /* imagem/vídeo na GPU local: o modelo local do llama.cpp (roteiro/revisão) sai da VRAM antes — uma etapa por vez */
      if (binding.type === 'wan2gp' || binding.type === 'comfyui') await freeGpuFromLocalLlm((line) => emit({ t: 'log', stepId: step.id, sceneId, line }));
      const exec = deps.executors[binding.type];
      if (!exec) {
        lastReason = `sem executor para "${binding.type}"`;
      } else {
        /* modelos (harness/API) erram de forma intermitente (laço, página quebrada, resposta cortada): pelo menos
           settings.stepAttempts tentativas (padrão 2) mesmo quando a rota pede 1 — essencial para deixar um lote rodando */
        const isModel = binding.type === 'harness' || binding.type === 'api';
        const maxTries = Math.max(1, step.retry.max, isModel ? Math.min(5, deps.settings.stepAttempts ?? 2) : 1);
        let agentTimeouts = 0;
        /* elenco e cenários do motor do plugin: o agente lê a API inteira e grava vários arquivos (rotas antigas tinham 900 s) */
        /* vídeo livre em planos de 3–4 s (modelo local): cada plano é uma página — até 15 min por plano */
        const shotsFree = step.kind === 'free' && binding.type === 'harness' && shotsWanted(binding.harness, project.targetDurationSec || 15);
        const timeoutSec = shotsFree ? Math.max(stepTimeoutSec(step, project.targetDurationSec), shotDurations(Math.min(180, project.targetDurationSec || 15)).length * 1500 + 600) : stepTimeoutSec(step, project.targetDurationSec);
        for (let attempt = 1; attempt <= maxTries; attempt++) {
          if (signal.aborted) return { ok: false, reason: 'cancelado' };
          emit({ t: 'step.attempt', stepId: step.id, sceneId, binding: label, attempt });
          let release: (() => void) | undefined;
          if (localKey) {
            try {
              release = await acquireLocalModel(localKey, signal, () => emit({ t: 'log', stepId: step.id, sceneId, line: `[${label}] ${localKey!.startsWith('guru:') ? `na fila da conta do Guru Studio (${GURU_ACCOUNT_SLOTS} pedidos por vez)` : 'na fila do modelo local (outro pedido em andamento)'} — a espera não conta no tempo máximo` }));
            } catch { return { ok: false, reason: 'cancelado' }; }
          }
          const ac = new AbortController();
          const onAbort = () => ac.abort(signal.reason);
          signal.addEventListener('abort', onAbort, { once: true });
          const timer = setTimeout(() => ac.abort(new Error(`timeout (${timeoutSec}s)`)), timeoutSec * 1000);
          try {
            const res = await exec({
              project: sceneProject(project, scene), projectDir, step, binding, scene, sceneDir, outDir,
              settings: execSettings(), signal: ac.signal, noCache: !!opts.noCache,
              log: (line) => emit({ t: 'log', stepId: step.id, sceneId, line }),
            });
            release?.(); /* aprovação e gravação do cache não seguram a fila do modelo local */
            if (step.kind === 'free' && (project.clipCount ?? 1) > 1) {
              const cd = path.join(outDir, 'cortes');
              const clips = fs.existsSync(cd) ? fs.readdirSync(cd).filter((f) => /^corte-\d+\.mp4$/i.test(f)).sort().map((f) => path.join(cd, f)).filter((f) => fs.statSync(f).size > 0) : [];
              emit({ t: 'log', stepId: step.id, line: `✂ cortes: ${clips.length} de ${project.clipCount} entregues em out/cortes${clips.length < project.clipCount! ? ' — ⚠ faltaram cortes' : ''}` });
              for (const f of clips) if (!res.files.includes(f)) res.files.push(f);
            }
            const bad = res.files.filter((f) => !fs.existsSync(f) || fs.statSync(f).size === 0);
            if (bad.length > 0) throw new Error(`arquivo(s) ausente(s)/vazio(s): ${bad.map((b) => path.basename(b)).join(', ')}`);
            if (res.files.length === 0 && !step.optional) throw new Error('nenhum artefato produzido');
            if (step.gate === 'approve' && deps.approve) {
              emit({ t: 'gate.waiting', stepId: step.id, sceneId });
              const ok = await deps.approve(step.id, sceneId);
              if (!ok) throw new Error('reprovado pelo usuário');
            }
            fresh.add(step.id);
            if (res.files.length > 0) {
              cache[key] = res.files;
              writeJsonAtomic(cachePath, toRel(cache, projectDir));
              const sub = step.kind === 'video' ? 'clips' : step.kind === 'image' ? 'frames' : undefined;
              if (scene && sub) { try { fs.mkdirSync(path.join(sceneDirOf(projectDir, scene), sub), { recursive: true }); fs.writeFileSync(path.join(sceneDirOf(projectDir, scene), sub, '.scene-sig'), sceneSig(scene)); } catch { /* opcional */ } }
            }
            finish(step, scene, res.files);
            if (step.kind === 'music' && !scene && res.files.length) writeMusicSource(path.join(projectDir, 'out'), { by: 'route', key: musicKey(project) });
            emit({ t: 'step.done', stepId: step.id, sceneId, binding: label, files: res.files });
            return { ok: true };
          } catch (e) {
            release?.();
            lastReason = ac.signal.aborted && !signal.aborted ? `timeout (${timeoutSec}s)` : (e as Error).message;
            emit({ t: 'log', stepId: step.id, sceneId, line: `[${label}] tentativa ${attempt} falhou: ${lastReason}` });
            if (signal.aborted) return { ok: false, reason: 'cancelado' };
            /* falha que se repetiria igual (estourou o tempo, modelo inexistente, sem chave): vai direto ao próximo
               executor da cadeia — repetir um timeout de 15 min no mesmo harness só dobrava a espera */
            if (/^timeout \(/.test(lastReason)) agentTimeouts++;
            if (attempt < maxTries && isPersistentFailure(lastReason, binding, agentTimeouts, deps.settings)) {
              emit({ t: 'log', stepId: step.id, sceneId, line: `[${label}] sem nova tentativa neste executor (${/^timeout/.test(lastReason) ? 'estourou o tempo' : 'erro de configuração'})` });
              break;
            }
            if (attempt < maxTries && agentTimeouts === 1 && /^timeout \(/.test(lastReason)) emit({ t: 'log', stepId: step.id, sceneId, line: `[${label}] o agente estourou o tempo — nova rodada continua do que já gravou na pasta` });
            if (attempt < maxTries) await (deps.sleep ?? realSleep)(step.retry.backoffMs * attempt);
          } finally {
            clearTimeout(timer);
            signal.removeEventListener('abort', onAbort);
            release?.();
          }
        }
      }
      const next = chain[bi + 1];
      /* sem reserva: este provedor foi de fato tentado e falhou — a falha aparece como está */
      /* pedido seu: cena do Guru Studio que falhou em todos os modelos com áudio vai ao MiniMax H3 Taomate mesmo sem reserva */
      const guruToTaomate = step.kind === 'video' && binding.type === 'flow' && (binding as { site?: string }).site === 'guru' && !!next && next.type === 'comfyui' && /taomate/i.test(String((next as { workflow?: string }).workflow ?? ''));
      if (noFallback && !guruToTaomate) {
        if (next) emit({ t: 'log', stepId: step.id, sceneId, line: `🚫 sem reserva: ${label} falhou — ${bindingLabel(next)} e os demais não são tentados` });
        break;
      }
      if (next) emit({ t: 'step.fallback', stepId: step.id, sceneId, from: label, to: bindingLabel(next), reason: lastReason });
    }
    if (scene) scene.status[step.id] = 'failed';
    emit({ t: 'step.failed', stepId: step.id, sceneId, reason: lastReason });
    return { ok: false, reason: lastReason };
  }

  async function runScenePipeline(block: RouteStep[], conc: number) {
    const scenes = project.scenes.filter((s) => !opts.only?.sceneIds || opts.only.sceneIds.includes(s.id));
    const limit = new Map(block.map((st) => [st.id, semaphore(Math.max(1, st.concurrency ?? (isLocalGpu(st) ? 1 : conc)))]));
    emit({ t: 'log', line: `cenas simultâneas: ${scenes.length} cena(s), até ${conc} ao mesmo tempo · etapas: ${block.map((b) => b.id).join(' → ')}` });
    let idx = 0;
    let failure: string | undefined;
    const worker = async () => {
      while (idx < scenes.length && !failure && !stopping()) {
        const scene = scenes[idx++]!;
        const startedScene = Date.now();
        for (const st of block) {
          if (failure || stopping()) return;
          if (st.onlySceneKinds && !st.onlySceneKinds.includes(scene.kind)) continue;
          emit({ t: 'step.queued', stepId: st.id, sceneId: scene.id });
          /* clipe/imagem pronto não entra na fila da GPU (senão espera atrás de uma geração de minutos) */
          const pre = reuseSceneMedia(st, scene, (scene.overrides?.[st.id] as Binding[] | undefined) ?? st.bindings);
          const r = pre ? { ok: true, cached: true } : await limit.get(st.id)!(() => runUnit(st, scene));
          markDone(`${st.id} · ${scene.id}`);
          if (r.ok || st.kind === 'video') await afterStep(st, scene);
          if (r.ok) { /* segue */ }
          else if ((st.onFail ?? 'stop') === 'stop' && !st.optional) { failure = `Cena ${scene.index} · etapa "${st.id}" falhou: ${r.reason}`; return; }
        }
        emit({ t: 'log', line: `cena ${scene.id} concluída em ${((Date.now() - startedScene) / 1000).toFixed(1)}s (${conc} em paralelo)` });
        saveProject(projectDir, project);
      }
    };
    await Promise.all(Array.from({ length: Math.min(conc, Math.max(1, scenes.length)) }, worker));
    if (stopping()) throw new Error(stopMessage());
    if (failure) throw new Error(failure);
  }

  /** Narração concluída => duração da cena passa a ser a do áudio (a menos que o usuário a tenha fixado). */
  async function afterStep(step: RouteStep, scene: Scene) {
    /* vídeo do H3 sem fala (outro provedor da rota, ou o H3 falhou na fala): narra por TTS agora */
    if (step.kind === 'video' && scene.narration?.trim() && speechInVideo() && !sceneHasAudio(scene)) {
      const nar = (planRef?.ordered ?? []).find((st) => st.kind === 'narration' && st.enabled);
      if (nar) {
        ttsFallback.add(scene.id);
        emit({ t: 'log', stepId: nar.id, sceneId: scene.id, line: 'o vídeo desta cena veio sem a fala do MiniMax H3 — narrando por TTS' });
        const r = await runUnit(nar, scene);
        if (r.ok) await afterStep(nar, scene);
      }
      return;
    }
    /* a narração por TTS substitui o áudio que veio do clipe: a folga de 0,15 s volta a valer */
    if (step.kind === 'narration') fs.rmSync(path.join(sceneDirOf(projectDir, scene), 'audio', '.from-video'), { force: true });
    if (step.kind !== 'narration' || scene.manualDuration) return;
    /* clonagem/áudio interno: a duração é a do plano (ou a do clipe H3); o TTS é só reserva
       e não pode encolher a cena planejada */
    if (speechInVideo()) return;
    const a = scene.artifacts[step.id]?.find((f) => /\.(mp3|wav|m4a|ogg|flac)$/i.test(f));
    if (!a) return;
    const d = await probeDuration(deps.settings.ffprobe, a);
    if (d > 0.2) scene.durationSec = Math.round((d + 0.15) * 100) / 100;
  }

  function fillCast() {
    const dir = path.join(deps.settings.workspace, 'voices');
    let files: string[] = [];
    try { files = fs.readdirSync(dir).filter((f) => /\.(mp3|wav|m4a|flac|ogg)$/i.test(f)).sort().map((f) => path.join(dir, f)); } catch { /* sem pasta de vozes */ }
    const before = JSON.stringify(project.cast ?? []);
    const added = autoCast(project, projectDir, files);
    for (const m of (project.cast ?? []).filter((x) => added.includes(x.speaker))) {
      emit({ t: 'log', line: `elenco: ${m.speaker} → ${m.refAudio ? `voz ${path.basename(m.refAudio)}` : 'voz padrão da rota'}${m.voice ? ` · API ${m.voice}` : ''}` });
    }
    /* vozes que faltavam em membros já existentes também precisam ser gravadas */
    if (added.length || JSON.stringify(project.cast ?? []) !== before) saveProject(projectDir, project);
  }

  /** dependência de escopo projeto cujo arquivo é mais novo que o resultado em cache desta etapa (ex.: roteiro refeito, plano antigo) */
  function olderThanDeps(step: RouteStep, hit: string[]): string | undefined {
    const mine = Math.min(...hit.map((f) => fs.statSync(f).mtimeMs));
    /* dependência de escopo projeto: arquivos desta execução; de escopo cena: artefatos das cenas (ex.: trilha de 84 s guardada e cenas novas) */
    /* só esta etapa rodando ("Montar de novo"): a dependência de projeto não está em projectOut — usa o resultado
       guardado dela (trilha refeita antes e montagem em cache com a trilha velha) */
    const cachedOf = (d: string): string[] | undefined => {
      const ds = route.steps.find((x) => x.id === d);
      if (!ds || ds.scope !== 'project') return undefined;
      /* a trilha pode ter saído de um provedor que o motor põe na frente (YuE do ComfyUI) */
      for (const b of [...preferComfyMusic(ds, ds.bindings ?? []), { type: 'builtin', tool: 'music-code' } as Binding]) { const h = cache[cacheKey(project, ds, b)]; if (h?.length && h.every((x) => fs.existsSync(x))) return h; }
      return undefined;
    };
    for (const d of step.dependsOn) for (const f of projectOut.get(d) ?? cachedOf(d) ?? project.scenes.flatMap((sc) => sc.artifacts?.[d] ?? [])) {
      try { if (fs.statSync(f).mtimeMs > mine + 1000) return d; } catch { /* sumiu: o próprio passo trata */ }
    }
    return undefined;
  }
  function finish(step: RouteStep, scene: Scene | undefined, files: string[]) {
    if (!scene) projectOut.set(step.id, files);
    if (scene) {
      scene.status[step.id] = 'done';
      scene.artifacts[step.id] = files;
    }
  }
}

/** remix: folga depois da última palavra (a cena termina aqui: é o teto, o som de fundo do clipe não estica) */
const REMIX_SPEECH_TAIL = 0.3;

/**
 * REMIX: durações das cenas = planos do original. Uma fala que não cabe alonga a cena (fala estimada + 0,3 s, máx. 15 s)
 * e o tempo extra sai das cenas com folga (mudas primeiro, nunca abaixo de 1,2 s nem da fala) para o total continuar o
 * do original. speechMax = a duração: teto da cena na montagem. Cenas com duração do usuário (manualDuration sem
 * keepSpeech) ficam como estão. Função pura.
 */
export function remixDurations<T extends { id?: string; narration?: string; durationSec?: number; manualDuration?: boolean; keepSpeech?: boolean; speechMax?: number }>(scenes: T[], shots: number[], wps: number):
  { list: T[]; grown: string[]; goal: number; sum: number } {
  const needOf = (s: T) => (s.narration?.trim() ? estimateSpeechSec(s.narration, wps) + REMIX_SPEECH_TAIL : 0);
  const grown: string[] = [];
  const list = scenes.map((s, i) => {
    if (s.manualDuration && s.keepSpeech !== true) return s;
    const dur = Math.min(REMIX_CLIP_MAX, Math.max(shots[i]!, needOf(s)));
    if (dur > shots[i]! + 0.05) grown.push(`${s.id ?? i + 1} ${shots[i]!.toFixed(1)}→${dur.toFixed(1)} s`);
    return { ...s, durationSec: Math.round(dur * 100) / 100, manualDuration: true, keepSpeech: true };
  });
  const goal = shots.reduce((a, b) => a + b, 0);
  let extra = list.reduce((a, s) => a + (Number(s.durationSec) || 0), 0) - goal;
  const room = list.map((s) => (s.keepSpeech === true ? Math.max(0, (Number(s.durationSec) || 0) - Math.max(1.2, needOf(s))) : 0));
  for (const mute of [true, false]) {
    if (extra <= 0.05) break;
    const idx = room.map((_, i) => i).filter((i) => room[i]! > 0.01 && !list[i]!.narration?.trim() === mute);
    const avail = idx.reduce((a, i) => a + room[i]!, 0);
    if (!(avail > 0)) continue;
    const k = Math.min(1, extra / avail);
    for (const i of idx) { const cut = room[i]! * k; list[i] = { ...list[i]!, durationSec: Math.round(((Number(list[i]!.durationSec) || 0) - cut) * 100) / 100 }; room[i]! -= cut; extra -= cut; }
  }
  const out = list.map((s) => (s.keepSpeech === true ? { ...s, speechMax: s.durationSec } : s));
  return { list: out, grown, goal, sum: out.reduce((a, s) => a + (Number(s.durationSec) || 0), 0) };
}

/** Cena alongada/encurtada para a fala caber: os planos de dentro (mapa de planos) acompanham na mesma proporção —
 *  senão um plano começava depois do fim da cena (s04 de 1,2 s com plano em 1,93 s). Função pura. */
export function rescaleShotTimes<T extends { durationSec?: number; shots?: Array<{ t?: number }> }>(scenes: T[], shots: number[]): T[] {
  return scenes.map((s, i) => {
    const was = shots[i], now = Number(s.durationSec);
    if (!s.shots?.length || !(was! > 0) || !(now > 0) || Math.abs(now - was!) < 0.05) return s;
    const k = now / was!;
    return { ...s, shots: s.shots.map((x) => (typeof x.t === 'number' ? { ...x, t: Math.round(x.t * k * 100) / 100 } : x)) };
  });
}

/** História: duração de cada cena (não manual) entre 2 s e max (10 s; remix 15 s), no lugar. Devolve "sNN a→b s" das que mudaram. */
export function clampStoryScenes(scenes: Array<Pick<Scene, 'id' | 'durationSec' | 'manualDuration'>>, max = 10): string[] {
  const out: string[] = [];
  for (const s of scenes) {
    const d = Number(s.durationSec);
    if (s.manualDuration || !(d > 0)) continue;
    const c = Math.min(max, Math.max(STORY_CLIP_MIN, d));
    if (Math.abs(c - d) > 0.01) { out.push(`${s.id} ${d}→${c} s`); s.durationSec = c; }
  }
  return out;
}
