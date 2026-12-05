import type { SceneKind } from '../shared/types';

/*
 * ROTEIRO E HQ → CENAS (determinístico, sem IA):
 * o usuário cola o texto (formato de roteiro ou de quadrinhos) e o app reconhece episódios,
 * cabeçalhos INT./EXT., páginas, quadros, ação e diálogos. A análise é uma função pura:
 * não gasta LLM, não toca em disco e pode ser testada. "Importar como cenas" usa o resultado
 * para criar as cenas do projeto (o motor e o storyboard seguem o fluxo normal).
 *
 * Formatos aceitos:
 *  - Roteiro:   EPISÓDIO 1 / INT. COZINHA - NOITE / MARIA: fala / (sussurrando) / ação
 *  - Quadrinhos: PÁGINA 1 / QUADRO 2 / descrição do painel / JOÃO: balão
 *  - Simples:   CENA 1 - TÍTULO / ação / NOME: fala (sem cabeçalho de lugar)
 */

export type ScriptFormat = 'screenplay' | 'comic';

export interface ParsedDialogue {
  speaker?: string;
  text: string;
  /** rubrica entre parênteses imediatamente antes da fala */
  parenthetical?: string;
}

export interface ParsedScene {
  index: number;
  episode?: number;
  page?: number;
  panel?: number;
  heading?: string;
  location?: string;
  time?: string;
  action: string[];
  dialogue: ParsedDialogue[];
  title: string;
}

export interface ParsedScript {
  format: ScriptFormat;
  title?: string;
  episodes: number[];
  scenes: ParsedScene[];
  warnings: string[];
}

/** Campos que o parser devolve para `ops.addScene` (o tipo real é ScenePatch; evitamos importar main aqui). */
export interface ScriptScenePatch {
  title: string;
  narration: string;
  visualIntent: string;
  kind: SceneKind;
  durationSec?: number;
  speaker?: string;
}

const TIMES = new Set(['DAY', 'NIGHT', 'DIA', 'NOITE', 'MANHA', 'MANHÃ', 'TARDE', 'ANOITECER', 'AMANHECER', 'DAWN', 'DUSK', 'MORNING', 'AFTERNOON', 'EVENING', 'CONTINUOUS', 'CONTINUO', 'CONTÍNUO', 'LATER', 'DEPOIS']);
const EPISODE = /^(?:EPIS[ÓO]DIO|EPISODE|CAP[ÍI]TULO|CHAPTER)\s*[ºª#]?\s*(\d+)\s*[:.\-–—]?\s*(.*)$/i;
const TITLE = /^(?:T[ÍI]TULO|TITLE)\s*[:.\-–—]\s*(.+)$/i;
const PAGE = /^(?:P[ÁA]GINA|PAGE)\s*[ºª#]?\s*(\d+)\s*[:.\-–—]?\s*(.*)$/i;
const PANEL = /^(?:QUADRO|PANEL|Q)\s*[ºª#]?\s*(\d+)\s*[:.\-–—]?\s*(.*)$/i;
const SCENE = /^(?:CENA|SCENE)\s*[ºª#]?\s*(\d+)\s*[:.\-–—]?\s*(.*)$/i;
const HEADING = /^(INT\.?\/EXT\.?|INT\.?|EXT\.?|I\/E)\s+(.+)$/i;
const PAREN = /^\((.{1,160})\)$/;
const TRANSITION = /^(?:CORTE PARA|CUT TO|FADE (?:IN|OUT|TO BLACK)|DISSOLVE TO|SMASH CUT|MATCH CUT|FLASHBACK|FIM|THE END)\b/i;
const ONLY_NUMBER = /^\d{1,3}$/;
const DIALOGUE = /^([^:]{1,40}):\s*(.+)$/;
const SPEAKER_ONLY = /^([^:]{1,40}):\s*$/;

/** Prefixo aceito como nome de personagem: MAIÚSCULAS, ou até 3 palavras capitalizadas. */
function isSpeakerName(raw: string): boolean {
  const name = raw.trim().replace(/\s+/g, ' ');
  if (!name || name.length > 40) return false;
  if (DIALOGUE.test(name + ': x') === false) return false;
  if (!/^[A-Za-zÀ-ÿ0-9 .'’\-()]+$/.test(name)) return false;
  if (/[.!?]$/.test(name)) return false;
  const allCaps = name === name.toUpperCase() && /[A-ZÀ-Ý]/.test(name);
  if (allCaps) return true;
  const words = name.split(' ').filter(Boolean);
  return words.length <= 3 && words.every((w) => /^[A-ZÀ-Ý]/.test(w));
}

function cleanLine(line: string): string {
  return line.replace(/\t/g, '  ').replace(/\s+$/g, '');
}

function headingParts(rest: string): { location?: string; time?: string } {
  const parts = rest.split(/\s+[-–—]\s+/).map((x) => x.trim()).filter(Boolean);
  const last = parts[parts.length - 1] ?? '';
  const time = TIMES.has(last.toUpperCase().replace(/\.$/, '')) ? last : undefined;
  if (time && parts.length > 1) parts.pop();
  return { location: parts.join(' - ') || undefined, time };
}

function titleFromHeading(location: string | undefined, time: string | undefined, fallback: string): string {
  const loc = location?.replace(/^["“]|["”]$/g, '').trim();
  if (!loc) return fallback;
  const t = time ? time.charAt(0).toUpperCase() + time.slice(1).toLowerCase() : '';
  const name = loc === loc.toUpperCase() ? loc.charAt(0) + loc.slice(1).toLowerCase() : loc.charAt(0).toUpperCase() + loc.slice(1);
  return `${name}${t ? ` — ${t}` : ''}`;
}

function parsePanelTitle(sc: ParsedScene): string {
  const page = sc.page ? `Página ${sc.page} · ` : '';
  const action = sc.action.find((x) => x.trim());
  return `${page}Quadro ${sc.panel ?? sc.index}${action ? ` — ${action.slice(0, 60)}` : ''}`;
}

/**
 * Analisa o texto e devolve as cenas. Aceita roteiro (INT./EXT.), quadrinhos (PÁGINA/QUADRO)
 * e uma sequência simples de CENA. Nunca lança por conteúdo vazio: devolve avisos.
 */
export function parseScript(text: string, o: { format?: ScriptFormat } = {}): ParsedScript {
  const raw = String(text ?? '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const lines = raw.split('\n').map(cleanLine);
  const meaningful = lines.filter((l) => l.trim()).length;
  const warnings: string[] = [];
  const scenes: ParsedScene[] = [];
  const episodes: number[] = [];
  let format: ScriptFormat = o.format ?? 'screenplay';
  let title: string | undefined;
  let episode: number | undefined;
  let page: number | undefined;
  let cur: ParsedScene | undefined;
  let pendingSpeaker: string | undefined;
  let pendingParen: string | undefined;
  let sawHeading = false;
  let sawPanel = false;
  let sawEpisode = false;
  let beforeFirstScene = true;

  const start = (seed: Partial<ParsedScene> = {}): ParsedScene => {
    const sc: ParsedScene = { index: scenes.length + 1, episode, page, action: [], dialogue: [], title: '', ...seed };
    scenes.push(sc); cur = sc; beforeFirstScene = false;
    return sc;
  };

  const addAction = (line: string) => {
    if (!cur) start();
    cur!.action.push(line);
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const trimmed = line.trim();
    if (!trimmed) continue;

    /* ---- episódio / capítulo ---- */
    const ep = EPISODE.exec(trimmed);
    if (ep) {
      episode = Number(ep[1]);
      sawEpisode = true;
      if (!episodes.includes(episode)) episodes.push(episode);
      cur = undefined; pendingSpeaker = undefined; pendingParen = undefined;
      const rest = ep[2]?.trim();
      if (rest && !title) title = rest.replace(/^[-–—:]\s*/, '').slice(0, 120);
      continue;
    }

    /* ---- título explícito (TÍTULO: ...) ---- */
    const tt = TITLE.exec(trimmed);
    if (tt && beforeFirstScene) { title = tt[1]!.trim().slice(0, 120); continue; }

    /* ---- página de HQ ---- */
    const pg = PAGE.exec(trimmed);
    if (pg) {
      page = Number(pg[1]);
      format = 'comic';
      cur = undefined; pendingSpeaker = undefined; pendingParen = undefined;
      continue;
    }

    /* ---- quadro / painel ---- */
    const pn = PANEL.exec(trimmed);
    if (pn) {
      format = 'comic';
      sawPanel = true;
      const panel = Number(pn[1]);
      const sc = start({ panel });
      const rest = pn[2]?.trim();
      if (rest) sc.action.push(rest);
      sc.title = parsePanelTitle(sc);
      continue;
    }

    /* ---- cabeçalho de cena (roteiro) ---- */
    const hd = HEADING.exec(trimmed);
    if (hd) {
      format = o.format ?? 'screenplay';
      sawHeading = true;
      const { location, time } = headingParts(hd[2]!);
      const sc = start({ heading: trimmed, location, time });
      sc.title = titleFromHeading(location, time, `Cena ${scenes.length}`);
      continue;
    }

    /* ---- CENA N - título (formato simples) ---- */
    const sn = SCENE.exec(trimmed);
    if (sn) {
      const sc = start({ heading: trimmed });
      sc.title = (sn[2]?.trim() || `Cena ${sn[1]}`).slice(0, 120);
      continue;
    }

    /* ---- título do roteiro (primeira linha antes da primeira cena; precisa haver mais conteúdo) ---- */
    if (beforeFirstScene && !title && meaningful > 1 && trimmed.length <= 120 && !DIALOGUE.test(trimmed) && !PAREN.test(trimmed)) {
      const t = trimmed.replace(/^(?:T[ÍI]TULO|TITLE)\s*[:.\-–—]\s*/i, '').trim();
      if (t) title = t.slice(0, 120);
      continue;
    }

    /* ---- transições e números de página soltos ---- */
    if (TRANSITION.test(trimmed) || ONLY_NUMBER.test(trimmed)) continue;

    /* ---- rubrica (parênteses) ---- */
    const pa = PAREN.exec(trimmed);
    if (pa) { pendingParen = pa[1]!.trim(); continue; }

    /* ---- NOME: (fala na linha seguinte) ---- */
    const so = SPEAKER_ONLY.exec(trimmed);
    if (so && isSpeakerName(so[1]!)) { pendingSpeaker = so[1]!.trim(); continue; }

    /* ---- NOME: fala ---- */
    const dl = DIALOGUE.exec(trimmed);
    if (dl && isSpeakerName(dl[1]!)) {
      if (!cur) start();
      const d: ParsedDialogue = { speaker: dl[1]!.trim().replace(/\s+/g, ' '), text: dl[2]!.trim() };
      if (pendingParen) { d.parenthetical = pendingParen; pendingParen = undefined; }
      cur!.dialogue.push(d);
      pendingSpeaker = undefined;
      continue;
    }

    /* ---- fala pendente (nome sozinho na linha anterior) ---- */
    if (pendingSpeaker) {
      if (!cur) start();
      const d: ParsedDialogue = { speaker: pendingSpeaker, text: trimmed };
      if (pendingParen) { d.parenthetical = pendingParen; pendingParen = undefined; }
      cur!.dialogue.push(d);
      pendingSpeaker = undefined;
      continue;
    }

    /* ---- ação / descrição do painel ---- */
    addAction(trimmed);
  }

  /* títulos finais: quadros usam a primeira ação; cenas de roteiro usam o cabeçalho */
  for (const sc of scenes) {
    if (sc.panel !== undefined) sc.title = parsePanelTitle(sc);
    else if (!sc.title) sc.title = sc.heading ? titleFromHeading(sc.location, sc.time, sc.heading) : `Cena ${sc.index}`;
  }

  if (!format && sawPanel) format = 'comic';
  if (!scenes.length) warnings.push('nenhuma cena reconhecida: use EPISÓDIO/INT.-EXT. (roteiro) ou PÁGINA/QUADRO (HQ), ou pelo menos uma linha de ação');
  else {
    if (format === 'comic' && !sawPanel) warnings.push('nenhum QUADRO/PANEL encontrado: cada bloco virou uma cena');
    if (format === 'screenplay' && !sawHeading) warnings.push('nenhum cabeçalho INT./EXT. encontrado: cada bloco virou uma cena');
    if (sawEpisode && episodes.length && !scenes.some((s) => s.episode !== undefined)) warnings.push('episódio reconhecido, mas nenhuma cena ficou dentro dele');
    const empty = scenes.filter((s) => !s.action.length && !s.dialogue.length);
    if (empty.length) warnings.push(`${empty.length} cena(s) sem ação nem fala`);
    if (scenes.length > 200) warnings.push(`${scenes.length} cenas: confira se o texto não tem quebras no lugar errado`);
  }

  return { format, title, episodes, scenes, warnings };
}

/** Converte o resultado em campos de cena: fala vira narração, ação + lugar viram o visual. */
export function scriptScenes(parsed: ParsedScript, o: { kind?: SceneKind; defaultDurationSec?: number } = {}): ScriptScenePatch[] {
  return parsed.scenes.map((s) => {
    const dialogue = s.dialogue.map((d) => `${d.speaker ? `${d.speaker}: ` : ''}${d.parenthetical ? `(${d.parenthetical}) ` : ''}${d.text}`).join('\n').trim();
    const action = s.action.join(' ').replace(/\s+/g, ' ').trim();
    const place = [s.heading, s.page ? `página ${s.page}` : '', s.panel ? `quadro ${s.panel}` : ''].filter(Boolean).join(' · ');
    const visual = [place, action].filter(Boolean).join('. ').replace(/\.\s*\./g, '.').trim();
    const words = dialogue.split(/\s+/).filter(Boolean).length;
    const durationSec = o.defaultDurationSec ?? (words ? Math.min(12, Math.max(2, Math.round((words / 2.6) * 10) / 10)) : 4);
    return {
      title: s.title.slice(0, 120),
      narration: dialogue.slice(0, 4000),
      visualIntent: (visual || s.title).slice(0, 2000),
      kind: o.kind ?? (dialogue ? 'video' : 'image'),
      durationSec,
      ...(s.dialogue[0]?.speaker ? { speaker: s.dialogue[0].speaker } : {}),
    };
  });
}

/** Resumo curto para a tela de análise. */
export function scriptSummary(parsed: ParsedScript): string {
  const falas = parsed.scenes.reduce((a, s) => a + s.dialogue.length, 0);
  const acoes = parsed.scenes.reduce((a, s) => a + s.action.length, 0);
  const tipo = parsed.format === 'comic' ? 'HQ' : 'Roteiro';
  const eps = parsed.episodes.length ? ` · ${parsed.episodes.length} episódio(s)` : '';
  return `${tipo}: ${parsed.scenes.length} cena(s)${eps} · ${falas} fala(s) · ${acoes} linha(s) de ação`;
}
