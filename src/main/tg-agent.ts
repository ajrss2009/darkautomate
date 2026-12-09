import * as fs from 'node:fs';
import type { Project } from '../shared/types';

/**
 * ASSISTENTE QUE AGE (Telegram): o modelo responde em texto e, quando o usuário pede algo, inclui UM bloco
 * ```acao {json}``` que o app executa — criar projeto (com confirmação ✅), ver a situação (percentual + última cena
 * em imagem e vídeo), parar, retomar e editar. Tudo aqui é função pura (testável sem app nem Telegram).
 */

export type AgentAction =
  | { action: 'create'; idea: string; name?: string; skillId?: string; durationSec?: number; aspect?: string; remixUrl?: string; similarity?: number; maxMin?: number;
      /** configuração salva (💾 Config) escolhida no /send: rota, skill, vozes, provedores… vêm dela */
      configId?: string; configName?: string }
  | { action: 'status'; project?: string }
  | { action: 'stop'; project: string }
  | { action: 'resume'; project: string }
  | { action: 'edit'; project: string; set: Record<string, unknown> };

export const REMIX_SKILL = 'remix-video-referencia';
const ASPECTS = ['16:9', '9:16', '1:1', '4:5'];

/** Instruções das ações para o prompt do assistente (skills = "id: nome" das disponíveis). */
export function agentInstructions(skills: string[]): string {
  return [
    'Você PODE agir no app. Quando o usuário pedir uma ação, responda com uma frase curta E, no fim, UM bloco assim:',
    '```acao',
    '{"action":"…", …}',
    '```',
    'Ações:',
    '- criar projeto: {"action":"create","idea":"ideia completa do vídeo","name":"título curto","skillId":"id da skill (opcional)","durationSec":60,"aspect":"9:16","maxMin":0}',
    `  remix de um vídeo: {"action":"create","idea":"o que mudar","remixUrl":"https://…","similarity":85} (skill ${REMIX_SKILL}; similarity 0–100, 100 = mais fiel)`,
    '  (o app mostra um resumo e só cria depois que o usuário tocar ✅ — não diga que já criou)',
    '- situação/progresso: {"action":"status","project":"id ou nome"} (sem project = o que está rodando ou o mais recente)',
    '- parar: {"action":"stop","project":"id"} · retomar/rodar: {"action":"resume","project":"id"}',
    '- editar: {"action":"edit","project":"id","set":{"maxProductionMin":0,"targetDurationSec":90,"aspect":"16:9","language":"pt-BR","name":"…","idea":"…","remixSimilarity":70,"sceneConcurrency":2}}',
    '  (maxProductionMin 0 = sem limite de tempo; mande só os campos que mudam)',
    'Use o id exato da lista de projetos. Campos que o usuário não disse ficam de fora. Pergunta comum (sem ação) = sem bloco.',
    skills.length ? `Skills: ${skills.slice(0, 40).join(' · ')}` : '',
  ].filter(Boolean).join('\n');
}

/** Separa o texto da resposta e o bloco de ação (```acao``` ou ```json``` com "action"). */
export function parseAction(reply: string): { text: string; action?: AgentAction } {
  const re = /```(?:acao|ação|action|json)?\s*(\{[\s\S]*?\})\s*```/i;
  const m = re.exec(reply);
  let raw = m?.[1];
  let text = m ? reply.replace(m[0], '') : reply;
  if (!raw) {
    const b = /(\{\s*"action"\s*:[\s\S]*\})\s*$/.exec(reply);
    if (b) { raw = b[1]; text = reply.slice(0, b.index); }
  }
  text = text.trim();
  if (!raw) return { text };
  let o: Record<string, unknown>;
  try { o = JSON.parse(raw) as Record<string, unknown>; } catch { return { text: text || reply.trim() }; }
  const a = validAction(o);
  return a ? { text, action: a } : { text: text || reply.trim() };
}

const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
const num = (v: unknown) => (v === null || v === '' || v === undefined || !Number.isFinite(Number(v)) ? undefined : Number(v));

function validAction(o: Record<string, unknown>): AgentAction | undefined {
  switch (o.action) {
    case 'create': {
      const idea = str(o.idea), remixUrl = str(o.remixUrl);
      if (!idea && !remixUrl) return undefined;
      if (remixUrl && !/^https?:\/\/\S+$/i.test(remixUrl)) return undefined;
      const aspect = str(o.aspect);
      return {
        action: 'create', idea: idea ?? 'remix do vídeo original, mudando os personagens', name: str(o.name)?.slice(0, 80), skillId: str(o.skillId),
        durationSec: num(o.durationSec), aspect: aspect && ASPECTS.includes(aspect) ? aspect : undefined, remixUrl,
        similarity: num(o.similarity) === undefined ? undefined : Math.max(0, Math.min(100, Math.round(num(o.similarity)!))), maxMin: num(o.maxMin),
      };
    }
    case 'status': return { action: 'status', project: str(o.project) };
    case 'stop': case 'resume': { const p = str(o.project); return p ? { action: o.action, project: p } : undefined; }
    case 'edit': {
      const p = str(o.project);
      return p && o.set && typeof o.set === 'object' ? { action: 'edit', project: p, set: o.set as Record<string, unknown> } : undefined;
    }
    default: return undefined;
  }
}

const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** Acha o projeto pelo id ou nome (rows: mais recentes primeiro). Sem ref: o que está rodando, senão o mais recente. */
export function matchProject<T extends { id: string; name: string; status?: string }>(rows: T[], ref?: string): T | undefined {
  if (!ref?.trim()) return rows.find((r) => r.status === 'rodando' || r.status === 'running') ?? rows[0];
  const r = ref.trim();
  const exact = rows.find((x) => x.id === r);
  if (exact) return exact;
  const n = norm(r);
  return rows.find((x) => x.id.startsWith(r) || x.id.endsWith(r)) ?? rows.find((x) => norm(x.name) === n)
    ?? rows.find((x) => norm(x.name).includes(n) || (n.length > 3 && n.includes(norm(x.name))))
    ?? rows.find((x) => { const w = n.split(' ').filter((t) => t.length > 3); return w.length > 0 && w.every((t) => norm(x.name).includes(t)); });
}

/** Campos que o assistente pode editar → patch limpo + descrição do que mudou. */
export function editPatch(set: Record<string, unknown>): { patch: Record<string, unknown>; remixSimilarity?: number; changes: string[]; ignored: string[] } {
  const patch: Record<string, unknown> = {}, changes: string[] = [], ignored: string[] = [];
  let remixSimilarity: number | undefined;
  for (const [k, v] of Object.entries(set)) {
    switch (k) {
      case 'maxProductionMin': { const n = num(v); if (n === undefined || n < 0) { ignored.push(k); break; } patch[k] = Math.round(n); changes.push(n === 0 ? 'tempo máximo: sem limite' : `tempo máximo: ${Math.round(n)} min`); break; }
      case 'targetDurationSec': { const n = num(v); if (!n || n < 5) { ignored.push(k); break; } patch[k] = Math.round(n); changes.push(`duração: ${Math.round(n)} s`); break; }
      case 'sceneConcurrency': { const n = num(v); if (n === undefined) { ignored.push(k); break; } patch[k] = Math.max(0, Math.min(8, Math.round(n))); changes.push(`cenas ao mesmo tempo: ${patch[k]}`); break; }
      case 'aspect': if (typeof v === 'string' && ASPECTS.includes(v)) { patch[k] = v; changes.push(`formato: ${v}`); } else ignored.push(k); break;
      case 'language': case 'name': case 'idea': { const s = str(v); if (!s) { ignored.push(k); break; } patch[k] = s; changes.push(`${({ language: 'idioma', name: 'nome', idea: 'ideia' } as Record<string, string>)[k]}: ${s.slice(0, 60)}`); break; }
      case 'remixSimilarity': { const n = num(v); if (n === undefined) { ignored.push(k); break; } remixSimilarity = Math.max(0, Math.min(100, Math.round(n))); changes.push(`semelhança: ${remixSimilarity}%`); break; }
      default: ignored.push(k);
    }
  }
  return { patch, remixSimilarity, changes, ignored };
}

/** Resumo do pedido de criação (mensagem com ✅/❌). */
export function createSummary(a: Extract<AgentAction, { action: 'create' }>, skillName?: string): string {
  return [
    a.remixUrl ? '🎬 Criar REMIX?' : '🎬 Criar projeto?',
    a.name ? `Nome: ${a.name}` : '',
    `Ideia: ${a.idea.slice(0, 500)}`,
    a.remixUrl ? `Vídeo original: ${a.remixUrl}` : '',
    a.remixUrl ? `Semelhança: ${a.similarity ?? 85}%` : '',
    a.configName ? `Configuração: 💾 ${a.configName} (rota, skill, vozes e provedores dela)` : skillName || a.skillId ? `Skill: ${skillName ?? a.skillId}` : 'Skill: padrão do Telegram',
    a.durationSec ? `Duração: ${Math.round(a.durationSec)} s` : '',
    a.aspect ? `Formato: ${a.aspect}` : '',
    a.maxMin !== undefined ? `Tempo máximo: ${a.maxMin ? `${a.maxMin} min` : 'sem limite'}` : '',
    '', 'Toque ✅ para criar e iniciar a produção.',
  ].filter((l, i, arr) => l !== '' || (i > 0 && arr[i - 1] !== '')).join('\n');
}

export interface ProjectStatus {
  percent: number; scenesDone: number; scenesTotal: number; state: string;
  stage?: string; etaMin?: number; finalFile?: string;
  last?: { index: number; id: string; image?: string; video?: string; at: number };
}

const mtime = (f?: string) => { try { return f ? fs.statSync(f).mtimeMs : 0; } catch { return 0; } };
const lastExisting = (l?: string[]) => [...(l ?? [])].reverse().find((f) => { try { return fs.existsSync(f); } catch { return false; } });

/**
 * Situação de um projeto: percentual (o progresso da execução quando roda; senão cenas com vídeo/total),
 * cenas prontas e a ÚLTIMA cena criada (a de arquivo mais novo), com imagem e vídeo.
 */
export function projectStatus(p: Pick<Project, 'scenes'>, o: { running: boolean; progress?: { done?: number; total?: number; label?: string; etaMs?: number }; finalFile?: string; failed?: boolean }): ProjectStatus {
  const scenes = p.scenes ?? [];
  let last: ProjectStatus['last'];
  let done = 0;
  scenes.forEach((s, i) => {
    const video = lastExisting(s.artifacts?.['video']);
    const image = lastExisting(s.artifacts?.['image']) ?? lastExisting(s.artifacts?.['keyframe']);
    if (video) done++;
    const at = Math.max(mtime(video), mtime(image));
    if (at && (!last || at >= last.at)) last = { index: i + 1, id: s.id, image, video, at };
  });
  const pg = o.progress;
  const hasFinal = !!o.finalFile && fs.existsSync(o.finalFile);
  const percent = o.running && pg?.total ? Math.round(((pg.done ?? 0) / pg.total) * 100)
    : hasFinal ? 100 : scenes.length ? Math.round((done / scenes.length) * 100) : 0;
  const state = o.running ? 'em produção' : hasFinal ? 'pronto' : o.failed ? 'falhou' : done ? 'parado' : 'novo';
  return {
    percent: Math.max(0, Math.min(100, percent)), scenesDone: done, scenesTotal: scenes.length, state,
    stage: o.running ? pg?.label : undefined, etaMin: o.running && pg?.etaMs ? Math.max(1, Math.round(pg.etaMs / 60_000)) : undefined,
    finalFile: hasFinal ? o.finalFile : undefined, last,
  };
}

/** Barra de texto: ▓▓▓▓░░░░░░ 40% */
export const bar = (pct: number) => `${'▓'.repeat(Math.round(pct / 10))}${'░'.repeat(10 - Math.round(pct / 10))} ${pct}%`;

export function statusCaption(name: string, id: string, st: ProjectStatus): string {
  return [
    `📊 ${name}`, bar(st.percent),
    `Estado: ${st.state}${st.stage ? ` · ${st.stage}` : ''}`,
    st.scenesTotal ? `Cenas com vídeo: ${st.scenesDone}/${st.scenesTotal}` : 'Cenas: ainda não planejadas',
    st.etaMin ? `Faltam ~${st.etaMin} min` : '',
    st.last ? `Última cena criada: ${st.last.index} (${st.last.id})` : '',
    id,
  ].filter(Boolean).join('\n');
}

/** Marco de 25% cruzado entre o percentual anterior e o atual (25, 50 ou 75); 100% é o aviso de "pronto". */
export function milestoneCrossed(prev: number, now: number): number | undefined {
  for (const m of [75, 50, 25]) if (now >= m && prev < m) return m;
  return undefined;
}
