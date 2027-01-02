import { VISUAL_STYLES } from '../shared/visual-styles';
import type { Agent, Attachment, Binding, CastMember, EngineEvent, ExecutorProfile, FxSegment, Project, Route, Scene, SceneKind, Settings, Skill, StockSource, SubtitleStyle, ThumbnailTemplate, TrackState } from '../shared/types';
import { KIND_LABEL as KIND_LABEL_NP } from './library-ui';
import { LANGUAGES, renderRoutesLib, renderSettings, renderSkills, openSkillFromVideos, type Ctx } from './library-ui';
import { artIcon, bindingArt, effectiveByCategory, fallbackChips, openProjectExecutorsModal, openProvidersModal, renderProvidersPage, type ProvidersChoice } from './providers-ui';
import { renderAutomations, type AutoCtx } from './automations-ui';
import { renderTelegramPage, type TelegramCtx } from './telegram-page';
import { renderCanvasPage, type CanvasCtx } from './canvas-page';
import { renderStoryboardPage, type StoryboardCtx } from './storyboard-page';
import { renderPluginsPage, type PluginsCtx } from './plugins-page';
import { designTemplateCards, openThumbStudio, thumbPreview } from './thumb-studio';
import { promptComposer } from './prompt-composer';
import { DRAMA_ANGLES, DRAMA_NICHES, DRAMA_SATURATED, dramaIdea } from '../shared/drama-niches';
import { THUMB_DESIGN_TEMPLATES } from '../shared/thumbdesign';
import { routeIcon, skillIcon, withIcon } from '../shared/list-icons';
import { bigPreview, clampEdLayout, TL_K_MIN } from '../shared/ed-layout';
import { PERIOD_STYLES, projectPeriod } from '../shared/period-style';
import { nextPartName as nextPartLabel, partNumber } from '../shared/next-part';
import { projectTemplate } from '../shared/project-template';
const nextPartNo = (name: string): number => partNumber(name) + 1;
import { PRESETS, paletteBox, type Pal } from './palette-editor';
import { renderVideosPage, type VideosCtx } from './videos-page';
import { renderChannelsPage, type ChannelsCtx } from './channels-page';
import { renderCharactersPage, charImage, missingImagesBar, KIND_LABEL, type CharactersCtx, type CharRow } from './characters-page';
import { voicePicker, type NarrationVoice } from './voice-picker';
import { AGENT_TYPES, agentType } from './agents-ui';
import type { PluginStyle } from '../shared/types';
import { WAN2GP_SMOOTH, WAN2GP_UPSCALE } from '../shared/types';
import { helpButton } from './carousel';
import { CATEGORIES, CATEGORY_INFO, applyExecutorProfile, applyStepBindings } from '../shared/profiles';
import { checkSkillRoute, checkSkillMix, routesForMix, routeHasTool } from '../shared/compat';
import { addSegLayer, layersOf, placeSeg, segAt, segEnd, segsAt, totalOf } from '../shared/fx';
import { SUBTITLE_FONTS, subtitleFontCss } from '../shared/subtitle-fonts';
import { renderAgents } from './agents-ui';
import { icon } from './icons';
import { startI18n, t } from './i18n';
import { askConfirm, showMessage } from './dialogs';

/* ───────── tipos da API exposta pelo preload ───────── */
interface ProjectRow {
  id: string; name: string; videoType: string; createdAt: string; scenes: number; hasFinal: boolean; running: boolean; totalMs?: number; firstFrame?: string | null; typeId?: string; language?: string;
  status?: 'running' | 'done' | 'failed' | 'partial' | 'new'; scenesWithMedia?: number; frameFromFinal?: boolean; runs?: number; lastRunAt?: string; lastRunOk?: boolean; updatedAt?: string;
  skillId?: string; skillName?: string; routeName?: string; aspect?: string; targetDurationSec?: number; dir?: string;
  cost?: { perVideo: number; currency: string; lines: Array<{ item: string; qty: string; cost: number }>; assumptions: string[] };
}

/** selo $ (fundo verde) com o custo estimado do vídeo; o detalhe fica na dica */
function costBadge(p: Pick<ProjectRow, 'cost'>): HTMLElement | null {
  const c = p.cost; if (!c) return null;
  const fmt = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const tip = ['Custo estimado deste vídeo', ...c.lines.map((l) => `${l.item}: ${l.qty} = ${c.currency} ${fmt(l.cost)}`), ...c.assumptions.map((a) => `• ${a}`),
    '(GPU local, assinatura e harness grátis contam 0 — os preços vêm do clone associado ao canal, se houver)'].join('\n');
  return h('span', { class: 'cost-badge', title: tip }, h('b', {}, '$'), ` ${c.currency === 'USD' ? '' : c.currency + ' '}${fmt(c.perVideo)}`);
}
interface Forge {
  setDefaultSkill(id: string): Promise<string>;
  refVideoDownload(url: string): Promise<string>;
  sceneClearMedia(id: string, sceneId: string): Promise<unknown>;
  scenePrompts(id: string, sceneId: string): Promise<unknown>; sceneUseFile(id: string, sceneId: string, file?: string): Promise<unknown>;
  projectConfigList(): Promise<unknown>; projectConfigSave(id: string, o?: unknown): Promise<unknown>; projectConfigImportFile(): Promise<unknown>;
  projectConfigApply(id: string, cfgId: string, password?: string, withInput?: boolean): Promise<unknown>; projectConfigDelete(id: string): Promise<unknown>;
  meta(): Promise<{ videoTypes: Array<{ id: string; label: string; defaultAspect: string; defaultDurationSec: number; sceneKind?: SceneKind }>; routes: Route[]; skills: Skill[]; agents: Agent[]; thumbnails: ThumbnailTemplate[]; voices: Array<{ name: string; path: string }>; profiles?: ExecutorProfile[]; sfxLibrary?: SfxItem[] }>;
  migrateLanguage(id: string, o: { language: string; visuals?: boolean; run?: boolean }): Promise<{ project: Project; run?: { ok: boolean; error?: string } }>;
  deriveProject(id: string, i: Record<string, unknown>): Promise<Project>;
  sfxPreview(name: string): Promise<string>;
  sfxApply(id: string, sceneIds: string[]): Promise<{ project: Project; result: Record<string, string> }>;
  sfxFit(id: string, sceneIds: string[], o: { names?: string[] }): Promise<{ project: Project; result: Record<string, string> }>;
  youtubeUpload(id: string, o?: { account?: string; visibility?: string }): Promise<{ url?: string }>;
  getSettings(): Promise<Settings>;
  setSettings(s: Settings): Promise<boolean>;
  detectHarnesses(): Promise<Record<string, { installed: boolean; version?: string }>>;
  pingComfy(id: string, url?: string): Promise<{ ok: boolean; error?: string }>;
  wan2gpModels(): Promise<unknown>;
  wan2gpDefaults(m: string): Promise<unknown>;
  listProjects(): Promise<ProjectRow[]>;
  createProject(i: unknown): Promise<Project>;
  seriesFormulas(): Promise<Array<{ id: string; name: string; premise: string }>>;
  seriesNext(id: string, o?: { run?: boolean }): Promise<{ project: Project; run?: boolean }>;
  projectNextPart(id: string): Promise<{ project?: Project; canceled?: boolean }>;
  projectNextPartDraft(id: string): Promise<NextPartDraft>;
  listFolds(): Promise<Array<{ id: string; name: string; angle?: string; skillId?: string }>>;
  getProject(id: string): Promise<Project>;
  updateProject(id: string, patch: unknown): Promise<Project>;
  deleteProjects(ids: string[]): Promise<boolean>;
  duplicateProject(id: string, name?: string): Promise<Project>;
  refreshProject(id: string): Promise<ProjectRow>;
  resume(id: string, only?: unknown): Promise<{ ok: boolean; error?: string }>;
  batchCreate(ideas: string[], base: unknown): Promise<Project[]>;
  saveRoute(id: string, r: Route): Promise<Project>;
  setCloneEngine(id: string, engine: 'viggle' | 'h3' | 'h3swap' | 'guru' | 'guruh3' | 'h3wan' | 'h3trechos' | 'h3pika' | 'h3cont'): Promise<Project>;
  redoSteps(id: string, stepIds: string[]): Promise<{ ok: boolean; error?: string }>;
  projectMedia(id: string): Promise<{ final: string | null; subtitles: string | null; music: string | null; narration: string | null; episodes?: Array<{ label: string; file: string }> }>;
  autoShowFile(file: string): Promise<boolean>;
  audioPeaks(file: string): Promise<{ rate: number; peaks: Array<[number, number]> }>;
  previewClip(o: { image?: string; text?: string; aspect?: string }): Promise<string>;
  musicPick(id: string): Promise<string | null>;
  musicClear(id: string): Promise<boolean>;
  musicMoods(): Promise<Array<{ id: string; label: string }>>;
  musicCode(id: string, mood: string, variant?: number): Promise<string>;
  applyMusic(id: string): Promise<{ ok: boolean; error?: string; message?: string }>;
  attachPick(mode: 'files' | 'folder'): Promise<string[]>;
  attach(id: string, o: { mode?: 'files' | 'folder'; paths?: string[] }): Promise<Project>;
  detach(id: string, file: string): Promise<Project>;
  setAttachment(id: string, file: string, patch: { use?: Attachment['use']; note?: string; character?: string }): Promise<Project>;
  openFolder(id: string): Promise<string>;
  /* biblioteca de personagens e canais (Novo projeto) */
  charactersList(entity?: string): Promise<CharRow[]>;
  charactersSave(c: Record<string, unknown>): Promise<CharRow>;
  charactersGenerateCode(input: Record<string, unknown>): Promise<string>;
  charactersAddFiles(id: string): Promise<unknown>;
  charactersAddFolder(id: string): Promise<unknown>;
  saveText(input: Record<string, unknown>): Promise<string | null>;
  openText(input?: Record<string, unknown>): Promise<{ file: string; content: string } | null>;
  pickImage(input?: Record<string, unknown>): Promise<string | null>;
  projectAutoCast(id: string): Promise<{ added: string[]; cast: CastMember[] }>;
  styleExtract(o?: unknown): Promise<unknown>;
  storyEpisodeLink(id: string, n: number, projectId: string): Promise<unknown>;
  storyboardPick(id: string, sceneId: string, kind: 'frame' | 'sketch', rel: string | null): Promise<unknown>;
  storyboardPng(id: string): Promise<string>;
  channelsGet(): Promise<unknown>;
  /* storyboard do projeto (plano de cenas) e aprovação da execução pausada */
  projectStoryboard(id: string, regenerate?: boolean): Promise<unknown>;
  projectStoryboardSet(id: string, o: { enabled?: boolean; approval?: boolean }): Promise<unknown>;
  projectApprove(id: string, ok: boolean): Promise<unknown>;
  /* roteiro/HQ determinístico: analisar e importar como cenas (sem IA) */
  scriptAnalyze(text: string): Promise<{ parsed: ScriptPreview; summary: string }>;
  scriptImport(id: string, text: string, o?: { replace?: boolean }): Promise<{ project: Project; imported: number; warnings: string[]; summary: string }>;
  /* interface Vila e Storyboard 3D */
  vilaOpen(): Promise<boolean>; vilaClose(): Promise<boolean>;
  vilaOpenEditor(id: string): Promise<unknown>; vilaOpenStoryboard(id: string): Promise<unknown>; vilaOpenMcp(): Promise<unknown>;
  vilaSave(o?: unknown): Promise<unknown>; vilaProjects(): Promise<unknown>; vilaTelegram(o?: unknown): Promise<unknown>;
  vilaCreateProject(o?: unknown): Promise<Project>; vilaRunProject(id: string): Promise<unknown>;
  uiGet(): Promise<'classic' | 'vila'>; uiSet(mode: 'classic' | 'vila'): Promise<'classic' | 'vila'>;
  storyboard3dOpen(o?: { projectId?: string; sceneId?: string }): Promise<unknown>;
  openPath(file: string): Promise<string>;
  projectsRoot(): Promise<string>;
  openProjectsRoot(): Promise<string>;
  setProjectsDir(dir: string, move: boolean): Promise<{ dir: string; moved: number }>;
  listAgents(): Promise<Agent[]>;
  listPlugins(): Promise<Array<{ id: string; name: string; description?: string; skills?: string[]; commands?: string[]; agents?: string[] }>>;
  openFile(o?: { title?: string; filters?: Array<{ name: string; extensions: string[] }> }): Promise<string | null>;
  openDir(o?: { title?: string; defaultPath?: string }): Promise<string | null>;
  importMedia(src: string, kind: 'skill' | 'thumb'): Promise<string>;
  skillPreviews(): Promise<Record<string, string>>;
  setTheme(t: 'dark' | 'light'): Promise<string>;
  addScene(id: string, afterId: string | null, partial: unknown): Promise<{ project: Project; scene: Scene }>;
  updateScene(id: string, sceneId: string, patch: unknown, regenerate?: boolean): Promise<{ project: Project }>;
  deleteScenes(id: string, sceneIds: string[]): Promise<Project>;
  moveScene(id: string, sceneId: string, toIndex: number): Promise<Project>;
  duplicateScene(id: string, sceneId: string): Promise<Project>;
  trimScene(id: string, sceneId: string, o: { cutStart?: number; cutEnd?: number }): Promise<Project>;
  splitScene(id: string, sceneId: string, at: number): Promise<{ project: Project; scene: Scene }>;
  insertClip(id: string, where: { at: 'start' | 'end' } | { at: 'before' | 'after'; sceneId: string } | { at: 'time'; time: number }, file?: string): Promise<{ project: Project; scene: Scene } | null>;
  exportEditor(id: string, target: 'davinci' | 'capcut' | 'premiere'): Promise<{ dir: string; main: string; notes: string[] }>;
  watermarkPick(id: string): Promise<string | null>;
  publishKit(id: string): Promise<{ dir: string; video: string; files: string[] }>;
  communityPost(id: string): Promise<{ post?: { text: string; image?: string; language: string }; dir?: string }>;
  rewriteScenes(id: string, o: unknown): Promise<{ project: Project; result: { summary: string } }>;
  visualPrompt(id: string, o: unknown): Promise<{ project: Project }>;
  regenerate(id: string, o: unknown): Promise<{ project: Project }>;
  renderFinal(id: string): Promise<{ ok: boolean; error?: string }>;
  run(id: string, only?: unknown): Promise<{ ok: boolean; error?: string }>;
  cancel(id: string): Promise<boolean>;
  runBatch(ids: string[], concurrency?: number): Promise<Array<{ id: string; ok?: boolean; error?: string }>>;
  cancelBatch(): Promise<boolean>;
  mediaUrl(path: string): string;
  onEvent(cb: (e: EngineEvent & { projectId?: string }) => void): () => void;
}
/* ───────── indicador global de atividade (tudo, menos pesquisas) ─────────
 * Qualquer chamada longa ao processo principal mostra um selo discreto com spinner e o que está acontecendo.
 * Pesquisas (Finder, redes, pesquisa de lacunas) ficam de fora: elas já têm a própria barra/status na tela. */
const rawForge = (window as unknown as { forge: Forge }).forge;
const BUSY_SKIP = /^(finder|social|research|web)/i;
const BUSY_LABELS: Array<[RegExp, string]> = [
  [/preview|generate|sheet|voicePreview/i, 'Desenhando / gerando…'],
  [/render|final|run|resume|regenerate|redo|replan|derive|migrate/i, 'Produzindo o vídeo…'],
  [/save|create|delete|duplicate|update|set|add|import|install|attach|detach|remove/i, 'Salvando…'],
  [/cancel|stop/i, 'Parando…'],
  [/list|get|catalog|meta|media|status|projects|characters|load|check|test/i, 'Carregando…'],
];
let busyCount = 0, busyShowTimer = 0, busyHideTimer = 0;
function busyEl(): HTMLElement {
  let el = document.getElementById('app-busy');
  if (el) return el;
  el = h('div', { id: 'app-busy', class: 'app-busy', role: 'status', 'aria-live': 'polite' }, h('span', { class: 'app-busy-spin' }), h('span', { class: 'app-busy-lbl' }, 'Processando…'));
  document.body.append(el);
  return el;
}
function busyStart(label: string) {
  busyCount++;
  window.clearTimeout(busyHideTimer);
  window.clearTimeout(busyShowTimer);
  busyShowTimer = window.setTimeout(() => { const el = busyEl(); const lbl = el.querySelector('.app-busy-lbl'); if (lbl) lbl.textContent = label; el.classList.add('on'); }, 220);
}
function busyDone() {
  busyCount = Math.max(0, busyCount - 1);
  if (busyCount === 0) {
    window.clearTimeout(busyShowTimer);
    busyHideTimer = window.setTimeout(() => document.getElementById('app-busy')?.classList.remove('on'), 260);
  }
}
/* O objeto do preload vem do contextBridge e é CONGELADO: usar Proxy violaria o invariante das propriedades
 * somente-leitura (o app quebrava em "get on proxy property ... is read-only"). Montamos um objeto novo,
 * copiando tudo e embrulhando só as funções. */
const wrapFn = (key: string, value: (...a: unknown[]) => unknown) => (...args: unknown[]) => {
  const out = value.apply(rawForge, args);
  if (BUSY_SKIP.test(key) || !out || typeof (out as Promise<unknown>).then !== 'function') return out;
  const label = BUSY_LABELS.find(([re]) => re.test(key))?.[1] ?? 'Processando…';
  busyStart(label);
  return (out as Promise<unknown>).finally(() => busyDone());
};
const forgePairs = Object.entries(rawForge as unknown as Record<string, unknown>);
const forge = (forgePairs.length ? Object.fromEntries(forgePairs.map(([key, value]) =>
  [key, typeof value === 'function' ? wrapFn(key, value as (...a: unknown[]) => unknown) : value])) : rawForge) as unknown as Forge;
/** (diagnóstico/teste) quantas operações estão em andamento agora */
(window as unknown as { __forgeBusy?: () => number }).__forgeBusy = () => busyCount;
/** a mesma instância do Proxy, para diagnóstico e testes (window.forge continua o objeto cru do preload) */
(window as unknown as { __forge?: Forge }).__forge = forge;
interface SfxItem { id: string; label: string; icon: string; tags: string; dur: number }
let sfxLib: SfxItem[] = [];
const loadSfxLib = async () => { if (!sfxLib.length) sfxLib = (await forge.meta()).sfxLibrary ?? []; return sfxLib; };
void loadSfxLib().catch(() => { /* biblioteca de efeitos indisponível: a faixa mostra 🔊 */ });
/** Efeitos da cena como texto editável: "nome", "nome@2.5" ou "nome:palavra". */
const sceneSfx = (sc: Scene): string[] => [...(sc.sfx ?? []), ...(sc.sfxCues ?? []).map((c) => c.name + (c.word ? ':' + c.word : typeof c.at === 'number' ? '@' + c.at : ''))];

/* ───────── helpers de DOM ───────── */
type Child = Node | string | null | undefined | false;
function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string | boolean | ((e: Event) => void)> = {}, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (typeof v === 'function') el.addEventListener(k.replace(/^on/, ''), v);
    else if (typeof v === 'boolean') { if (v) el.setAttribute(k, ''); }
    else el.setAttribute(k, v);
  }
  for (const c of kids) if (c) el.append(c);
  return el;
}
const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T | null;
const main = document.getElementById('main')!;
const basename = (p: string) => p.split(/[\\/]/).pop() ?? p;

function toast(msg: string, bad = false) {
  const t = $('#toast') ?? document.body.appendChild(h('div', { id: 'toast' }));
  t.textContent = msg; t.className = bad ? 'bad show' : 'show';
  window.setTimeout(() => t.classList.remove('show'), bad ? 6000 : 2800);
}
async function guard<T>(fn: () => Promise<T>): Promise<T | undefined> {
  try { return await fn(); } catch (e) { toast((e as Error).message, true); return undefined; }
}

/* ───────── estado ───────── */
let tab = 'projects';
let current: Project | undefined;
let selected: string[] = [];          // ids de cenas selecionadas (ordem de clique)
let anchor: string | undefined;
let pxPerSec = 48;
/** cursor da timeline (segundos do vídeo): onde "Dividir", "Cortar início/fim" e "Inserir no cursor" agem */
let cursorT = 0;
/** skill padrão dos projetos novos (📌) */
let defaultSkillId = 'quadrinho-video-dialogos';
void forge.getSettings().then((s) => { const d = (s.defaults as { newProjectSkill?: string } | undefined)?.newProjectSkill; if (d) defaultSkillId = d; }).catch(() => {});
let projChecked = new Set<string>();
/* fila do lote: ids de projetos; persiste no localStorage */
const QKEY = 'filmforge.batchQueue';
let queue: string[] = (() => { try { const v = JSON.parse(localStorage.getItem(QKEY) ?? '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; } })();
const queueStatus = new Map<string, { s: 'run' | 'ok' | 'fail'; err?: string }>();
let queueConc = 1;
let lastList: ProjectRow[] = [];
const saveQueue = () => { try { localStorage.setItem(QKEY, JSON.stringify(queue)); } catch { /* sem storage */ } };
function enqueue(ids: string[]) {
  let added = 0;
  for (const id of ids) if (!queue.includes(id)) { queue.push(id); queueStatus.delete(id); added++; }
  saveQueue(); toast(added ? `${added} projeto(s) no lote (${queue.length} na fila)` : 'Já estava no lote');
}
let busy = '';
let batchState: { total: number; done: number; failed: number; running: string[]; finished: boolean } | undefined;
let playToken = 0;
let media: { final: string | null; subtitles: string | null; music: string | null; narration: string | null; episodes?: Array<{ label: string; file: string }> } = { final: null, subtitles: null, music: null, narration: null };
let runProgress: { mode?: 'scenes' | 'deliverables'; done: number; total: number; etaMs: number; elapsedMs: number; label?: string } | null = null;
let progHide: number | undefined;
/** projetos executando agora (o evento run.start/run.done mantém isto) */
const runningIds = new Set<string>();
/** última pré-checagem (harness/modelo por etapa) */
let preflight: { projectId?: string; steps: Array<{ id: string; kind: string; label: string; binding: string; harness?: string; model?: string; ok?: boolean; note?: string }>; plugins?: string[] } | null = null;
/** plugin (e estilo) escolhido na aba Plugins para abrir o Novo projeto já marcado */
let pendingPlugin: { id: string; style?: string } | undefined;
/** ideia vinda de "Obter vídeos" (Criar vídeo inspirado) */
let pendingIdea: string | undefined;
/** episódio de uma série (Biblioteca → Histórias) aberto no Novo projeto já preenchido */
let pendingEpisode: { storyId: string; n: number; name: string; idea: string; targetDurationSec: number; characterIds: string[]; variants: Record<string, string>; series: Record<string, unknown>; missing: string[] } | undefined;
/** ➕ Parte N: o Novo projeto abre preenchido com as definições e o elenco do projeto anterior */
interface NextPartDraft { prevId: string; prevName: string; part: number; name: string; idea: string; skillId?: string; aspect?: string; language?: string; targetDurationSec?: number;
  visualStyle?: string; remixMode?: string; remixSimilarity?: number; remix: boolean; characterIds: string[]; variants: Record<string, string>; missing: string[] }
let pendingNextPart: NextPartDraft | undefined;
async function openNextPartInNew(id: string): Promise<void> { pendingNextPart = await forge.projectNextPartDraft(id); go('new'); }
export function openEpisodeInNew(ep: NonNullable<typeof pendingEpisode>): void { pendingEpisode = ep; go('new'); }
/** skill a pré-selecionar no Novo projeto (ex.: canal clonado) */
let pendingSkill: string | undefined;
/** dobra de nicho escolhida (id em library/folds) para o próximo projeto */
let pendingFold: string | undefined;
/** dobra escolhida no formulário do Novo projeto (chip abaixo da skill) */
let formFold: { id: string; name: string; angle?: string } | undefined;
/** plugins instalados (carregados ao abrir o editor) */
let pluginCache: Array<{ id: string; name: string; description?: string; styles?: PluginStyle[] }> = [];
/** rotas da biblioteca (para avisar quando a rota congelada do projeto está desatualizada) */
let routeCache: Route[] = [];
const logLines: Array<{ cls: string; text: string; file?: string }> = [];
const MEDIA_RE = /\.(png|jpe?g|webp|gif|mp4|webm|mov|mp3|wav|m4a|ogg|flac)$/i;
const TEXT_RE = /\.(md|json|srt|html|txt)$/i;
/** Prévia de um arquivo gerado: imagem, vídeo, áudio ou trecho de texto. `full=false` mostra só um chip (entradas antigas). */
function previewNode(file: string, full = true): HTMLElement {
  const url = forge.mediaUrl(file) + '?t=' + Date.now();
  const name = basename(file);
  const chip = h('span', { class: 'tag pvname', title: file }, '🗎 ' + name);
  if (!full) return h('div', { class: 'l-file' }, chip);
  let body: HTMLElement | null = null;
  if (/\.(png|jpe?g|webp|gif)$/i.test(file)) body = h('img', { class: 'pv', src: url, alt: name });
  else if (/\.(mp4|webm|mov)$/i.test(file)) body = h('video', { class: 'pv', src: url, controls: true, muted: true, preload: 'metadata' });
  else if (/\.(mp3|wav|m4a|ogg|flac)$/i.test(file)) body = h('audio', { controls: true, src: url, preload: 'metadata' });
  else if (TEXT_RE.test(file)) {
    const pre = h('pre', { class: 'pvtext' }, 'carregando…');
    void fetch(url).then((r) => r.text()).then((t) => { pre.textContent = t.slice(0, 1200) + (t.length > 1200 ? '\n…' : ''); }).catch(() => { pre.textContent = '(sem prévia)'; });
    body = h('details', {}, h('summary', {}, 'ver conteúdo'), pre);
  }
  return h('div', { class: 'l-file' }, chip, body);
}
const logNode = (l: { cls: string; text: string; file?: string }, full = true) => l.file ? previewNode(l.file, full) : h('div', { class: l.cls }, l.text);
const recentPreview = new Map<string, number>();
function pushPreview(file: string) {
  const now = Date.now();
  if (now - (recentPreview.get(file) ?? 0) < 2500) return;
  recentPreview.set(file, now);
  if (recentPreview.size > 400) recentPreview.clear();
  pushLog('l-file', file, file);
}

const go = (t: string) => document.querySelector<HTMLElement>(`#nav [data-tab="${t}"]`)?.click();
/* a Vila pede para abrir uma cena no editor clássico (vila:open-editor) */
(window as unknown as { __vilaOpenEditor?: (id?: string) => Promise<void> }).__vilaOpenEditor = async (id?: string) => {
  try {
    if (id) current = await (window as unknown as { forge: Forge }).forge.getProject(id);
    go('editor');
  } catch (e) { console.error('vilaOpenEditor', e); }
};
document.getElementById('nav')!.addEventListener('click', (e) => {
  const t = (e.target as HTMLElement).closest<HTMLElement>('button')?.dataset['tab'];
  if (!t) return;
  tab = t; playToken++;
  document.querySelectorAll('#nav button').forEach((b) => b.classList.toggle('active', (b as HTMLElement).dataset.tab === t));
  void render();
});

/* ───────── menu com ícones e tema claro/escuro ───────── */
document.querySelectorAll<HTMLButtonElement>('#nav button').forEach((b) => { const t = b.dataset['tab']; if (t) b.prepend(icon(t)); });
let theme: 'dark' | 'light' = 'dark';
try { const v = localStorage.getItem('filmforge.theme'); if (v === 'light' || v === 'dark') theme = v; } catch { /* sem storage */ }
function applyTheme(t: 'dark' | 'light') {
  theme = t; document.documentElement.dataset['theme'] = t;
  const b = document.getElementById('theme-toggle');
  if (b) { b.replaceChildren(icon(t === 'dark' ? 'sun' : 'moon'), t === 'dark' ? 'Tema claro' : 'Tema escuro'); b.title = t === 'dark' ? 'Mudar para o tema claro' : 'Mudar para o tema escuro'; }
  try { localStorage.setItem('filmforge.theme', t); } catch { /* sem storage */ }
}
applyTheme(theme);
void forge.getSettings().then((s) => { if (s.theme && s.theme !== theme) applyTheme(s.theme); startI18n(s.uiLanguage); }).catch(() => {});
document.getElementById('theme-toggle')?.addEventListener('click', () => { applyTheme(theme === 'dark' ? 'light' : 'dark'); void forge.setTheme(theme); });
/* idioma escolhido em Configurações → Aplicação */
window.addEventListener('ff:lang', (e) => { startI18n((e as CustomEvent).detail as 'pt-BR' | 'en' | 'es'); void render(); });

/* ───────── eventos do motor ───────── */
let logProject = '';
/** Ao abrir um projeto, traz o log salvo no project.json (da última execução). */
function hydrateLog(p?: Project) {
  if (!p || p.id === logProject) return;
  logProject = p.id;
  logLines.length = 0;
  for (const line of p.log ?? []) {
    const cls = /✗|falhou/.test(line) ? 'l-bad' : /✓|concluído/.test(line) ? 'l-ok' : 'muted';
    logLines.push({ cls, text: line });
  }
}
function pushLog(cls: string, text: string, file?: string) {
  logLines.push({ cls, text, file });
  if (logLines.length > 2000) logLines.shift();
  const box = $('#log');
  if (box) {
    const stick = box.scrollHeight - box.scrollTop - box.clientHeight < 60;   // só acompanha se o usuário está no fim
    box.append(logNode(logLines[logLines.length - 1]!));
    if (stick) box.scrollTop = box.scrollHeight;
  }
}
let refreshTimer: number | undefined;
function scheduleRefresh() {
  window.clearTimeout(refreshTimer);
  refreshTimer = window.setTimeout(async () => {
    if (!current) return;
    const p = await guard(() => forge.getProject(current!.id)); if (!p) return;
    current = p; media = (await guard(() => forge.projectMedia(p.id))) ?? media;
    if (tab === 'editor') renderEditor(true);
  }, 350);
}
forge.onEvent((e) => {
  const multi = !!batchState && !batchState.finished && batchState.running.length > 1;
  const where = (x: { stepId?: string; sceneId?: string }) => `${multi && e.projectId ? e.projectId.slice(0, 16) + ' · ' : ''}${x.sceneId ? x.sceneId + ' · ' : ''}${x.stepId ?? ''}`;
  switch (e.t) {
    case 'run.start': {
      /* o mesmo projeto pode anunciar o início mais de uma vez (captura de links → motor): só a primeira limpa o log */
      const isNew = !runningIds.has(e.projectId ?? '');
      runningIds.add(e.projectId ?? '');
      if (isNew) { logLines.length = 0; logProject = e.projectId ?? ''; pushLog('muted', `▶ ${e.projectId}`); }
      break;
    }
    case 'step.start': pushLog('', `${where(e)} → ${e.binding}`); break;
    case 'step.attempt': if (e.attempt > 1) pushLog('muted', `${where(e)} tentativa ${e.attempt}`); break;
    case 'step.cache_hit': pushLog('l-ok', `${where(e)} ✓ cache`); break;
    case 'step.fallback': pushLog('l-fb', `${where(e)} ⤵ fallback: ${e.from} → ${e.to} (${e.reason})`); break;
    case 'step.done': pushLog('l-ok', `${where(e)} ✓ ${e.binding}`); for (const f of e.files ?? []) if (MEDIA_RE.test(f)) pushPreview(f); break;
    case 'step.failed': pushLog('l-bad', `${where(e)} ✗ ${e.reason}`); break;
    case 'step.skipped': pushLog('muted', `${where(e)} pulado: ${e.reason}`); break;
    case 'gate.waiting':
      pushLog('l-fb', `${where(e)} aguardando aprovação`);
      if (e.projectId) void openStoryboardModal(e.projectId, true);
      break;
    case 'log': if (e.line.startsWith('@file:')) pushPreview(e.line.slice(6)); else pushLog(e.line.startsWith('[stderr]') ? 'l-fb' : 'muted', `${where(e)} ${e.line}`); break;
    case 'run.progress':
      runProgress = { mode: e.mode, done: e.done, total: e.total, etaMs: e.etaMs, elapsedMs: e.elapsedMs, label: e.label };
      window.clearTimeout(progHide);
      paintProgress();
      if (e.done >= e.total) progHide = window.setTimeout(() => { runProgress = null; paintProgress(); }, 8000);
      break;
    case 'run.preflight':
      preflight = { projectId: e.projectId, steps: e.steps, plugins: e.plugins };
      pushLog('muted', `pré-checagem: ${e.steps.length} etapa(s)${e.plugins?.length ? ` · plugins: ${e.plugins.join(', ')}` : ''}`);
      for (const st of e.steps) if (st.harness) pushLog('muted', `${st.id} → ${st.harness}${st.model ? '/' + st.model : ''}${st.ok === false ? ' ⚠' : ''}`);
      {
        const bad = e.steps.filter((s) => s.ok === false);
        if (bad.length) toast(`Provedor indisponível em ${bad.length} etapa(s): ${bad[0]!.id} — ${bad[0]!.note ?? 'não encontrado'}`, true);
      }
      // mostra na hora (o card/log não esperam a próxima troca de aba)
      if (tab === 'run') renderRun();
      else if (tab === 'editor') renderEditor(true);
      break;
    case 'run.done':
      runningIds.delete(e.projectId ?? '');
      pushLog(e.ok ? 'l-ok' : 'l-bad', e.ok ? '■ concluído' : `■ falhou: ${e.error}`);
      if (runProgress) { runProgress = { ...runProgress, done: runProgress.total, etaMs: 0 }; paintProgress(); progHide = window.setTimeout(() => { runProgress = null; paintProgress(); }, 8000); }
      break;
    case 'batch.update': batchState = e; for (const id of e.running) queueStatus.set(id, { s: 'run' }); if (tab === 'batch') { updateBatchBar(); refreshQueue(); } if (e.finished) { toast(`Lote concluído: ${e.done - e.failed} ok, ${e.failed} com erro`, e.failed > 0); if (tab === 'projects' || tab === 'batch') void render(); } break;
  }
  if (current && e.projectId === current.id && (e.t === 'step.done' || e.t === 'step.cache_hit' || e.t === 'run.done' || e.t === 'step.failed')) scheduleRefresh();
  if (e.t === 'step.start') runStep = `${(e as { stepId?: string }).stepId ?? ''}${(e as { sceneId?: string }).sceneId ? ' · ' + (e as { sceneId?: string }).sceneId : ''}`;
  if (e.t === 'run.start' || e.t === 'run.done' || e.t === 'step.start' || e.t === 'batch.update') paintRunIndicator();
  /* prévia de plugin pronta (gerada em segundo plano depois da instalação) */
  if ((e as { t: string }).t === 'plugins.changed') { pluginCache = []; if (tab === 'plugins') void render(); }
  /* clonagem de canal: indicador global (visível em qualquer tela) */
  if ((e as { t: string }).t === 'clone.progress') paintCloneIndicator(e as unknown as CloneState);
});

/* ───────── indicador global da clonagem de canal ───────── */
interface CloneState { running: boolean; name?: string; stage: string; pct: number; label: string; startedAt?: string; error?: string }
const CLONE_STAGES: Array<[string, string]> = [['list', 'Listar vídeos'], ['thumbs', 'Thumbnails'], ['videos', 'Vídeos: quadros, cortes, fala'], ['ai', 'DNA pela IA'], ['save', 'Skill, rota e dobras'], ['render', 'Banner, thumb e demo'], ['done', 'Pronto']];
let cloneHide: number | undefined;
function paintCloneIndicator(st: CloneState | null | undefined) {
  let el = document.getElementById('clone-indicator');
  if (!st) { el?.remove(); return; }
  if (!el) { el = h('div', { id: 'clone-indicator', class: 'clone-ind', title: 'Clonagem de canal — clique para ver os canais clonados', onclick: () => { go('videos'); } }); document.body.append(el); }
  window.clearTimeout(cloneHide);
  const idx = CLONE_STAGES.findIndex(([k]) => k === st.stage);
  const done = !st.running && !st.error && st.stage === 'done';
  const mins = st.startedAt ? Math.max(0, Math.round((Date.now() - Date.parse(st.startedAt)) / 60000)) : 0;
  el.className = `clone-ind${st.error ? ' err' : done ? ' ok' : ' run'}`;
  el.replaceChildren(
    h('div', { class: 'row' }, h('span', { class: 'clone-ind-ic' }, st.error ? '⛔' : done ? '✅' : '🧬'),
      h('strong', { class: 'grow' }, st.error ? `Clonagem falhou: ${st.name ?? ''}` : done ? `Canal clonado: ${st.name ?? ''}` : `Clonando ${st.name ?? ''}`),
      h('span', { class: 'muted small' }, st.error ? '' : `${st.pct}%${mins ? ` · ${mins} min` : ''}`),
      h('button', { class: 'x', title: 'Esconder', onclick: (ev) => { ev.stopPropagation(); el!.remove(); } }, '×')),
    h('div', { class: 'clone-ind-bar' }, h('span', { style: `width:${st.error ? 100 : st.pct}%` })),
    h('div', { class: 'muted small' }, st.error ?? st.label),
    h('div', { class: 'clone-ind-steps' }, ...CLONE_STAGES.slice(0, -1).map(([k, label], i) => h('span', { class: `clone-st${i < idx || done ? ' ok' : i === idx && !st.error ? ' now' : ''}` }, label))));
  if (done || st.error) cloneHide = window.setTimeout(() => document.getElementById('clone-indicator')?.remove(), done ? 15000 : 30000);
}
/* janela recarregada no meio de uma clonagem: o indicador volta */
void (async () => { try { const st = (await (forge as unknown as { channelStatus: () => Promise<CloneState | null> }).channelStatus()); if (st?.running) paintCloneIndicator(st); } catch { /* ignora */ } })();

/* ───────── faixa de execução no topo (visível em qualquer tela) ─────────
 * Vem do processo principal (runs.active): execuções desta janela e de outros processos (linha de comando). */
interface ActiveRun { id: string; name: string; pid: number; step?: string; done?: number; total?: number; etaMs?: number; elapsedMs?: number; startedAt: string; headless?: boolean; external?: boolean }
let activeRuns: ActiveRun[] = [];
const runPct = (r: ActiveRun) => (r.total ? Math.round(Math.min(1, (r.done ?? 0) / r.total) * 100) : -1);
function paintRunBanner() {
  const bar = document.getElementById('titlebar'); if (!bar) return;
  document.body.classList.toggle('is-running', activeRuns.length > 0);
  let el = document.getElementById('run-banner');
  if (!activeRuns.length) { el?.remove(); return; }
  if (!el) { el = h('div', { id: 'run-banner' }); bar.append(el); }
  const r = activeRuns[0]!, pct = runPct(r);
  const mins = Math.max(0, Math.round((Date.now() - Date.parse(r.startedAt)) / 60000));
  const info = [r.step ? `etapa ${r.step}` : 'preparando…', pct >= 0 ? `${pct}%` : '', r.etaMs && r.etaMs > 0 ? `~${fmtMs(r.etaMs)} restantes` : '', mins ? `${mins} min` : '', r.external ? 'fora desta janela' : '']
    .filter(Boolean).join(' · ');
  el.replaceChildren(
    h('span', { class: 'rb-dot' }), h('span', { class: 'rb-spin' }),
    h('strong', { class: 'rb-name', title: r.id }, `${t('Executando')}: ${r.name}`),
    ...(activeRuns.length > 1 ? [h('span', { class: 'rb-more', title: activeRuns.slice(1).map((x) => x.name).join('\n') }, `+${activeRuns.length - 1}`)] : []),
    h('span', { class: 'rb-info' }, info),
    h('span', { class: `rb-bar${pct < 0 ? ' ind' : ''}` }, h('span', { style: pct >= 0 ? `width:${Math.max(3, pct)}%` : '' })),
    h('button', { class: 'rb-btn', title: 'Abrir o projeto no editor', onclick: () => void guard(async () => { current = await forge.getProject(r.id); media = await forge.projectMedia(r.id); go('editor'); }) }, 'Abrir'),
    ...(!r.external ? [h('button', { class: 'rb-btn stop', title: 'Parar agora — o que já foi gerado fica salvo', onclick: () => void guard(async () => { await forge.cancel(r.id); toast('Parando… o que já foi gerado fica salvo'); }) }, '⏹ Parar')] : []));
  /* selo nos projetos em execução (lista de projetos) */
  document.querySelectorAll('tr[data-row]').forEach((tr) => tr.classList.toggle('row-running', activeRuns.some((x) => x.id === (tr as HTMLElement).dataset['row'])));
}
forge.onEvent((e) => { if ((e as { t: string }).t === 'runs.active') { activeRuns = (e as unknown as { runs: ActiveRun[] }).runs ?? []; paintRunBanner(); } });

/* ───────── indicador animado de execução no menu lateral ───────── */
let runStep = '';
function paintRunIndicator() {
  const n = runningIds.size + (batchState && !batchState.finished ? batchState.running.filter((id) => !runningIds.has(id)).length : 0);
  const on = n > 0;
  for (const t of ['run', 'projects', 'batch']) document.querySelector(`#nav button[data-tab="${t}"]`)?.classList.toggle('is-running', on && (t === 'run' || (t === 'batch' && !!batchState && !batchState.finished)));
  const box = document.getElementById('run-indicator');
  if (!box) return;
  box.classList.toggle('on', on);
  const txt = box.querySelector('.ri-txt');
  if (txt) txt.textContent = on ? `${t('Executando')} ${n > 1 ? `${n} ${t('projetos')}` : ''}${runStep ? ` · ${runStep}` : ''}` : '';
  if (!on) runStep = '';
}
document.getElementById('run-indicator')?.addEventListener('click', () => go('run'));

/* ───────── seleção de mídia por cena ───────── */
const files = (sc: Scene) => Object.values(sc.artifacts).flat();
const byName = (sc: Scene, n: string) => files(sc).find((f) => basename(f) === n);
function pickVisual(sc: Scene): { path: string; video: boolean } | undefined {
  const order: Record<SceneKind, string[]> = {
    image: ['frame.png', 'clip.mp4', 'code.mp4', 'motion.mp4'], video: ['clip.mp4', 'frame.png', 'code.mp4', 'motion.mp4'],
    code: ['code.mp4', 'clip.mp4', 'frame.png', 'motion.mp4'], motion: ['motion.mp4', 'code.mp4', 'clip.mp4', 'frame.png'],
    mixed: ['clip.mp4', 'code.mp4', 'motion.mp4', 'frame.png'], stock: ['clip.mp4', 'frame.png', 'code.mp4', 'motion.mp4'],
  };
  for (const n of order[sc.kind]) { const f = byName(sc, n); if (f) return { path: f, video: n.endsWith('.mp4') }; }
  // fallback: mídia com outro nome (workflows/APIs que não seguem o padrão da etapa)
  const all = files(sc);
  const v = all.find((f) => /\.(mp4|webm|mov)$/i.test(f) && !/thumb|sheet/i.test(f));
  if (v) return { path: v, video: true };
  const i = all.find((f) => /\.(png|jpe?g|webp|gif)$/i.test(f) && !/thumb|sheet|frame_\d/i.test(f));
  return i ? { path: i, video: false } : undefined;
}
const pickAudio = (sc: Scene) => files(sc).find((f) => /narration\.(mp3|wav|m4a|ogg|flac)$/i.test(f));
const dur = (sc: Scene) => Math.max(0.5, sc.durationSec ?? 4);
const sceneSteps = (p: Project) => (p.route?.steps ?? []).filter((s) => s.scope === 'scene' && s.enabled);

/* ───────── aba Projetos ───────── */
/* ───────── helpers das abas Projetos / Novo / Lote ───────── */
function fmtMs(ms: number): string {
  const sec = Math.round(ms / 1000), hh = Math.floor(sec / 3600), mm = Math.floor((sec % 3600) / 60), ss = sec % 60;
  return hh ? `${hh}h ${String(mm).padStart(2, '0')}m` : mm ? `${mm}m ${String(ss).padStart(2, '0')}s` : `${ss}s`;
}
const fmtDate = (iso?: string) => iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—';
const STATUS: Record<string, [string, string]> = { running: ['executando', 'running'], done: ['concluído', 'done'], failed: ['falhou', 'failed'], partial: ['incompleto', 'running'], new: ['novo', ''] };
const statusTag = (p: ProjectRow) => { const [l, c] = STATUS[p.status ?? 'new'] ?? ['—', '']; return h('span', { class: `tag ${c}`, 'data-status': p.status ?? 'new' }, l); };
const frameCell = (p: ProjectRow) => p.firstFrame
  ? h('div', { class: 'ffwrap' }, h('img', { class: 'ff', src: forge.mediaUrl(p.firstFrame) + '?t=' + Date.now(), alt: 'frame' }),
    p.frameFromFinal ? null : h('span', { class: 'ffbadge', title: 'Vídeo ainda incompleto: frame de uma cena gerada' }, 'parcial'))
  : h('div', { class: 'ff empty' }, '—');

function updateBatchBar() {
  const bar = $('#batchbar'); if (!bar) return;
  if (!batchState) { bar.textContent = ''; return; }
  const b = batchState;
  bar.textContent = b.finished ? `Lote finalizado: ${b.done}/${b.total} (${b.failed} erro/s)`
    : `Lote: ${b.done}/${b.total} concluídos · em execução: ${b.running.join(', ') || '—'}${b.failed ? ` · ${b.failed} erro/s` : ''}`;
}
const batchRunning = () => !!batchState && !batchState.finished;

/** Exclui projetos da pasta de projetos, sempre pedindo confirmação. */
async function deleteWithConfirm(rows: ProjectRow[]): Promise<boolean> {
  if (!rows.length) return false;
  const names = rows.slice(0, 6).map((p) => `• ${p.name}`).join('\n') + (rows.length > 6 ? `\n… e mais ${rows.length - 6}` : '');
  if (!await askConfirm(`Excluir ${rows.length} projeto(s) da pasta de projetos?\n\n${names}\n\nTodos os arquivos gerados (roteiro, cenas, vídeo final) serão apagados do disco. Não há como desfazer.`)) return false;
  await forge.deleteProjects(rows.map((p) => p.id));
  const gone = new Set(rows.map((p) => p.id));
  gone.forEach((id) => { projChecked.delete(id); queueStatus.delete(id); });
  queue = queue.filter((id) => !gone.has(id)); saveQueue();
  if (current && gone.has(current.id)) current = undefined;
  return true;
}

function runProject(id: string, name: string) {
  void guard(async () => {
    current = await forge.getProject(id);
    toast(`Executando "${name}"…`); go('run');
    void forge.run(id).then((r) => { toast(r.ok ? `"${name}" concluído` : `"${name}" falhou: ${r.error ?? ''}`, !r.ok); if (tab === 'projects' || tab === 'batch') void render(); })
      .catch((e) => toast((e as Error).message, true));
  });
}

/** Continua uma execução parada/falha: o cache do motor pula o que já foi feito. */
function resumeProject(id: string, name: string) {
  void guard(async () => {
    current = await forge.getProject(id);
    toast(`Continuando "${name}"…`); go('run');
    void forge.resume(id).then((r) => { toast(r.ok ? `"${name}" concluído` : `"${name}" falhou: ${r.error ?? ''}`, !r.ok); if (tab === 'projects' || tab === 'batch') void render(); })
      .catch((e) => toast((e as Error).message, true));
  });
}

/* ───────── aba Projetos (lista) ───────── */
let projFilter = { q: '', st: '' };
async function renderProjects() {
  const list = (await guard(() => forge.listProjects())) ?? [];
  lastList = list;
  const root = (await guard(() => forge.projectsRoot())) ?? '';
  const rows = list.filter((p) => (!projFilter.q || p.name.toLowerCase().includes(projFilter.q.toLowerCase())) && (!projFilter.st || p.status === projFilter.st));
  const checked = () => list.filter((p) => projChecked.has(p.id));
  const q = h('input', { id: 'pf-q', placeholder: 'Buscar por nome…', value: projFilter.q }) as HTMLInputElement;
  q.addEventListener('change', () => { projFilter.q = q.value; void renderProjects(); });
  const st = h('select', { id: 'pf-st' }, ...[['', 'Todos os status'], ['done', 'Concluídos'], ['partial', 'Incompletos'], ['failed', 'Com falha'], ['running', 'Executando'], ['new', 'Novos']].map(([v, l]) => h('option', { value: v! }, l))) as HTMLSelectElement;
  st.value = projFilter.st; st.addEventListener('change', () => { projFilter.st = st.value; void renderProjects(); });

  const all = h('input', { type: 'checkbox', id: 'chk-all' });
  all.addEventListener('change', () => { rows.forEach((p) => (all.checked ? projChecked.add(p.id) : projChecked.delete(p.id))); void renderProjects(); });

  const trs = rows.map((p) => {
    const cb = h('input', { type: 'checkbox', 'data-id': p.id }); cb.checked = projChecked.has(p.id);
    cb.addEventListener('change', () => { cb.checked ? projChecked.add(p.id) : projChecked.delete(p.id); });
    const inQ = queue.includes(p.id);
    const live = activeRuns.find((x) => x.id === p.id);
    return h('tr', { 'data-row': p.id, class: live ? 'row-running' : '' },
      h('td', {}, cb),
      h('td', {}, frameCell(p)),
      h('td', {}, h('strong', {}, p.name), costBadge(p), h('span', { class: 'run-badge', title: live?.step ? `etapa ${live.step}` : '' }, '● executando'), h('div', { class: 'muted' }, [p.skillName ?? p.videoType, p.routeName].filter(Boolean).join(' · ')),
        h('div', { class: 'muted pdir', title: p.dir ?? '' }, p.id)),
      h('td', {}, statusTag(p), h('div', { class: 'muted' }, p.scenes ? `${p.scenesWithMedia ?? 0}/${p.scenes} cenas com mídia` : 'sem cenas'),
        p.status === 'failed' ? h('div', { class: 'muted' }, 'última execução falhou') : null),
      h('td', { class: 'muted' }, h('div', {}, 'criado ' + fmtDate(p.createdAt)), h('div', {}, p.lastRunAt ? 'última exec. ' + fmtDate(p.lastRunAt) : 'nunca executado')),
      h('td', { class: 'prodtime' }, p.totalMs ? fmtMs(p.totalMs) : h('span', { class: 'muted' }, '—'), h('div', { class: 'muted' }, p.runs ? `${p.runs} execução(ões)` : '')),
      h('td', { class: 'muted' }, `${p.aspect ?? ''} ${p.targetDurationSec ? '· ' + p.targetDurationSec + 's' : ''}`),
      h('td', {}, h('div', { class: 'acts' },
        h('button', { class: 'open', title: 'Abrir no editor', onclick: () => void guard(async () => { current = await forge.getProject(p.id); selected = []; go('editor'); }) }, '✎ Editar'),
        p.running
          ? h('button', { class: 'run', title: 'Parar a execução (o que já foi gerado fica salvo)', onclick: () => void guard(async () => { await forge.cancel(p.id); toast(`Parando "${p.name}"…`); window.setTimeout(() => void renderProjects(), 1500); }) }, '⏹ Parar')
          : h('button', { class: 'run primary', title: 'Executar a rota deste projeto', onclick: () => runProject(p.id, p.name) }, '▶ Executar'),
        !p.running && (p.status === 'partial' || p.status === 'failed')
          ? h('button', { class: 'resume', title: 'Continuar de onde parou (o que já foi gerado está em cache)', onclick: () => resumeProject(p.id, p.name) }, '⏵ Continuar')
          : null,
        h('button', { class: 'ref', title: 'Atualizar este projeto (relê do disco e refaz a miniatura)', onclick: () => void guard(async () => { await forge.refreshProject(p.id); toast(`"${p.name}" atualizado`); await renderProjects(); }) }, '↻ Atualizar'),
        h('button', { class: 'q-add', onclick: () => { if (inQ) { queue = queue.filter((x) => x !== p.id); queueStatus.delete(p.id); saveQueue(); } else enqueue([p.id]); void renderProjects(); } }, inQ ? '✓ No lote' : '＋ Lote'),
        h('button', { class: 'dup', onclick: () => void guard(async () => { await forge.duplicateProject(p.id); void renderProjects(); }) }, 'Duplicar'),
        /* ➕ Parte N: série a partir deste projeto — mesmo elenco (retratos, cenários e objetos copiados); personagens novos entram se o roteiro, gibi ou storyboard pedir */
        h('button', { class: 'next-part', disabled: !!p.running,
          title: `Cria "${nextPartLabel(p.name)}": mesmo elenco (retratos, cenários e objetos copiados), rota, vozes, estilo e legendas; abre o Novo projeto preenchido (definições e elenco da biblioteca já marcados) para você anexar o roteiro, as páginas do gibi, o storyboard ou, no remix, o vídeo novo — personagens novos que a parte pedir entram na bíblia`,
          onclick: () => void guard(() => openNextPartInNew(p.id)) }, `➕ Parte ${nextPartNo(p.name)}`),
        h('button', { class: 'derive', title: 'Criar um NOVO projeto a partir deste trocando estilo/skill, rota, formato, idioma ou duração (o original não muda)', disabled: !!p.running, onclick: () => void openDeriveDialog(p) }, '🔀 Variação'),
        /* 💾 Template: o MESMO arquivo do Novo projeto (todas as configurações + elenco), para reabrir com "📥 Template" */
        h('button', { class: 'tpl-save', title: 'Salvar o template de configurações deste projeto (o mesmo .fftemplate.json do Novo projeto): skill, rota e executores, formato, vozes, elenco, legendas, música, estilo, publicação — sem as cenas. Use "📥 Template" no Novo projeto para aplicar.',
          onclick: () => void guard(async () => {
            const full = await forge.getProject(p.id);
            const file = await forge['saveText']({ title: 'Salvar template do projeto', defaultName: `${p.name.replace(/[^\w\-À-ÿ ]+/g, '').replace(/\s+/g, '-').toLowerCase().slice(0, 50) || 'projeto'}.fftemplate.json`, content: JSON.stringify(projectTemplate(full), null, 2), ext: 'json' });
            if (file) toast('Template salvo — use "📥 Template" no Novo projeto para aplicar');
          }) }, '💾 Template'),
        h('button', { class: 'cfg-save', title: 'Salvar a configuração COMPLETA deste projeto (rota com o provedor/modelo de cada etapa, vozes, elenco, legenda, efeitos, música, publicação) e os provedores que ela usa — ou aplicar uma configuração salva', disabled: !!p.running, onclick: () => void openProjectConfigDialog(p) }, '💾 Config'),
        h('button', { class: 'lang-mig', title: 'Criar uma cópia em outro idioma: traduz o roteiro e refaz narração, legendas e cenas com texto', disabled: !!p.running, onclick: () => openMigrateDialog(p) }, '🌐 Idioma'),
        h('button', { class: 'ren', onclick: () => void guard(async () => { const n = prompt('Novo nome:', p.name); if (n && n.trim()) { await forge.updateProject(p.id, { name: n.trim() }); void renderProjects(); } }) }, 'Renomear'),
        h('button', { class: 'fold', title: 'Abrir a pasta do projeto', onclick: () => void forge.openFolder(p.id) }, 'Pasta'),
        h('button', { class: 'danger del', disabled: p.running, onclick: () => void guard(async () => { if (await deleteWithConfirm([p])) void renderProjects(); }) }, 'Excluir'))));
  });

  main.replaceChildren(
    h('h2', {}, 'Projetos'),
    h('div', { class: 'row' }, h('span', { class: 'muted' }, 'Salvos em:'), h('code', { id: 'proj-root' }, root),
      h('button', { id: 'open-root', onclick: () => void forge.openProjectsRoot() }, 'Abrir pasta'),
      h('button', { id: 'change-root', title: 'Configurações → Pastas', onclick: () => go('settings') }, 'Alterar local…'),
      h('button', { class: 'primary', id: 'go-new', onclick: () => go('new') }, '＋ Novo projeto')),
    h('div', { class: 'row' }, q, st,
      h('button', { id: 'b-addsel', onclick: () => { const ids = checked().map((p) => p.id); if (!ids.length) { toast('Selecione projetos na tabela.', true); return; } enqueue(ids); void renderProjects(); } }, '＋ Selecionados ao lote'),
      h('button', { class: 'danger', id: 'b-del', onclick: () => void guard(async () => { const sel = checked(); if (!sel.length) throw new Error('Selecione projetos.'); if (await deleteWithConfirm(sel)) void renderProjects(); }) }, 'Excluir selecionados')),
    list.length === 0 ? h('p', { class: 'muted' }, 'Nenhum projeto ainda. Use "＋ Novo projeto".') :
      rows.length === 0 ? h('p', { class: 'muted' }, 'Nenhum projeto com este filtro.') :
        h('table', { id: 'ptable' }, h('thead', {}, h('tr', {}, h('th', {}, all), h('th', {}, 'Frame'), h('th', {}, 'Projeto'), h('th', {}, 'Status'), h('th', {}, 'Datas'), h('th', {}, 'Tempo de geração'), h('th', {}, 'Formato'), h('th', {}, 'Ações'))), h('tbody', {}, ...trs)));
}

/* ───────── aba Novo projeto ───────── */
const MIX_INFO: Record<string, [string, string[]]> = {
  motion: ['Motion graphics', ['code_scene', 'motion_graphics']],
  stock: ['Banco de imagens/vídeos', ['stock_media']],
  ai: ['Vídeo IA (MiniMax)', ['video']],
};
const THUMB_LAYOUTS: Array<[NonNullable<ThumbnailTemplate['layout']>, string, string]> = [
  ['impacto', 'Impacto', 'YouTube thumbnail, 16:9, one large clear subject on the left, dramatic rim light, saturated contrasting colors, bold 3-word title text "{{thumb_text}}" in thick sans-serif, high contrast, topic: {{title}}'],
  ['explicativo', 'Explicativo', 'YouTube thumbnail, 16:9, clean {{style}} illustration explaining {{title}}, big readable text "{{thumb_text}}" at the top, simple background, three-color palette'],
  ['documentario', 'Documentário', 'YouTube thumbnail, 16:9, cinematic documentary still about {{title}}, moody lighting, shallow depth of field, small elegant title "{{thumb_text}}" bottom left'],
  ['minimal', 'Minimalista', 'YouTube thumbnail, 16:9, minimal flat background in one bold color, huge centered text "{{thumb_text}}", one small icon about {{title}}'],
  ['split', 'Antes × depois', 'YouTube thumbnail, 16:9, split screen comparison about {{title}}, left side vs right side, arrow in the middle, bold text "{{thumb_text}}"'],
];
const layoutOf = (t: ThumbnailTemplate): NonNullable<ThumbnailTemplate['layout']> =>
  t.layout ?? (['impacto', 'explicativo', 'documentario'].includes(t.id) ? (t.id as 'impacto') : 'minimal');

/** Esboço visual (16:9) da composição de um template de thumbnail. */
function thumbSketch(layout: string): SVGSVGElement {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 160 90'); svg.setAttribute('class', 'tsketch');
  const add = (tag: string, a: Record<string, string>) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); svg.append(e); return e; };
  add('rect', { x: '0', y: '0', width: '160', height: '90', class: layout === 'documentario' ? 'ts-dark' : 'ts-bg' });
  const txt = (x: number, y: number, w: number, hh: number) => add('rect', { x: String(x), y: String(y), width: String(w), height: String(hh), rx: '2', class: 'ts-txt' });
  if (layout === 'impacto') { add('circle', { cx: '45', cy: '50', r: '30', class: 'ts-subj' }); txt(88, 24, 62, 14); txt(88, 44, 50, 14); }
  else if (layout === 'explicativo') { txt(30, 8, 100, 14); add('rect', { x: '50', y: '30', width: '60', height: '50', rx: '6', class: 'ts-subj' }); }
  else if (layout === 'documentario') { add('rect', { x: '0', y: '0', width: '160', height: '90', class: 'ts-vign' }); add('circle', { cx: '110', cy: '40', r: '22', class: 'ts-subj' }); txt(10, 70, 60, 8); }
  else if (layout === 'split') { add('rect', { x: '0', y: '0', width: '80', height: '90', class: 'ts-subj' }); add('path', { d: 'M72 45h16m-6-6 6 6-6 6', class: 'ts-line' }); txt(40, 70, 80, 12); }
  else { txt(25, 32, 110, 24); add('circle', { cx: '80', cy: '72', r: '7', class: 'ts-subj' }); }
  return svg;
}

/** Janela modal: mostra visualmente os templates de thumbnail, escolhe um ou cria um novo. */
/* ───────── referência para títulos/thumbnail: canal clonado, canal, vídeo, link ou arquivo ───────── */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const xapi = () => forge as unknown as Record<string, (...a: any[]) => Promise<any>>;
type CraftSource = { kind: 'clone'; id: string } | { kind: 'channel' | 'video' | 'link'; url: string } | { kind: 'file'; path: string };

async function craftSourcePicker(prefix: string, kinds: Array<CraftSource['kind']>): Promise<{ el: HTMLElement; value: () => CraftSource; label: () => string }> {
  const clones = ((await guard(() => xapi()['channelList']!())) ?? []) as Array<{ id: string; source: { name: string }; brand?: { names?: string[] } }>;
  const LABEL: Record<CraftSource['kind'], string> = { clone: '🧬 Canal clonado', channel: '📺 Canal (link)', video: '▶ Vídeo (link)', link: '🔗 Link (imagem, vídeo ou canal)', file: '🖼 Imagem do computador' };
  const kind = h('select', { id: `${prefix}-kind` }, ...kinds.map((k) => h('option', { value: k }, LABEL[k]))) as HTMLSelectElement;
  if (!clones.length && kinds.length > 1) kind.value = kinds.find((k) => k !== 'clone')!;
  const clone = h('select', { id: `${prefix}-clone`, class: 'grow' }, ...(clones.length ? clones.map((c) => h('option', { value: c.id }, `${c.source.name}${c.brand?.names?.[0] ? ` → ${c.brand.names[0]}` : ''}`)) : [h('option', { value: '' }, 'nenhum canal clonado (Obter vídeos → Clonar canal)')])) as HTMLSelectElement;
  const url = h('input', { id: `${prefix}-url`, class: 'grow', placeholder: 'https://www.youtube.com/@canal  ·  https://youtu.be/…  ·  link de imagem' }) as HTMLInputElement;
  let file = '';
  const fileLbl = h('span', { class: 'muted' }, 'nenhuma imagem');
  const pick = h('button', { onclick: () => void guard(async () => { const f = await forge.openFile({ title: 'Thumbnail de referência', filters: [{ name: 'Imagens', extensions: ['png', 'jpg', 'jpeg', 'webp'] }] }); if (f) { file = f; fileLbl.textContent = basename(f); } }) }, 'Escolher…');
  const box = h('div', { class: 'row grow' });
  const paint = () => box.replaceChildren(...(kind.value === 'clone' ? [clone] : kind.value === 'file' ? [pick, fileLbl] : [url]));
  kind.addEventListener('change', paint); paint();
  const value = (): CraftSource => {
    const k = kind.value as CraftSource['kind'];
    if (k === 'clone') { if (!clone.value) throw new Error('Nenhum canal clonado: clone um canal em "Obter vídeos" ou use um link.'); return { kind: 'clone', id: clone.value }; }
    if (k === 'file') { if (!file) throw new Error('Escolha a imagem.'); return { kind: 'file', path: file }; }
    if (!url.value.trim()) throw new Error('Cole o link.');
    return { kind: k, url: url.value.trim() };
  };
  const label = () => kind.value === 'clone' ? `canal clonado "${clone.selectedOptions[0]?.textContent ?? ''}"` : kind.value === 'file' ? basename(file) : url.value.trim();
  return { el: h('div', { class: 'row' }, h('label', {}, 'Referência', kind), box), value, label };
}

async function harnessPicker(prefix: string): Promise<{ el: HTMLElement; harness: () => string; model: () => string | undefined }> {
  const cat = ((await guard(() => xapi()['catalog']!())) ?? { harnesses: [] }) as { harnesses: Array<{ id: string; models?: string[] }> };
  const hs = ['auto', ...cat.harnesses.map((x) => x.id)];
  const sel = h('select', { id: `${prefix}-harness` }, ...hs.map((x) => h('option', { value: x }, x === 'auto' ? 'auto (primeiro disponível)' : x))) as HTMLSelectElement;
  const model = h('select', { id: `${prefix}-model` }) as HTMLSelectElement;
  const paint = () => model.replaceChildren(h('option', { value: '' }, 'modelo padrão'), ...(cat.harnesses.find((x) => x.id === sel.value)?.models ?? []).map((m) => h('option', { value: m }, m)));
  sel.addEventListener('change', paint); paint();
  return { el: h('div', { class: 'row' }, h('label', {}, 'IA', sel), h('label', {}, 'Modelo', model)), harness: () => sel.value, model: () => model.value || undefined };
}

/** Log de um processo longo (eventos "craft") dentro de um modal. */
const craftLog = (pre: HTMLElement) => (forge as unknown as { onEvent: (cb: (e: { t: string; stepId?: string; line?: string }) => void) => () => void })
  .onEvent((e) => { if (e.t === 'log' && e.stepId === 'craft' && e.line) { pre.textContent += e.line + '\n'; pre.scrollTop = pre.scrollHeight; } });

interface TitlePick { title: string; thumbText?: string; pattern: string; source: string }
/** Sugestões de título no padrão de um canal clonado, canal ou vídeo. */
async function openTitleModal(idea: string, language: string, onPick: (p: TitlePick) => void) {
  const src = await craftSourcePicker('tt', ['clone', 'channel', 'video']);
  const ai = await harnessPicker('tt');
  const ideaIn = h('textarea', { id: 'tt-idea', rows: '2' }) as HTMLTextAreaElement; ideaIn.value = idea;
  const keywordIn = h('input', { id: 'tt-keyword', class: 'grow', placeholder: 'Palavra-chave principal (opcional): ex. café' }) as HTMLInputElement;
  const log = h('pre', { class: 'pvtext svlog', id: 'tt-log' });
  const out = h('div', { id: 'tt-out' });
  const close = () => bg.remove();
  const go = h('button', { class: 'primary', id: 'tt-go', onclick: () => void (async () => {
    let off: (() => void) | undefined;
    try {
      const source = src.value();
      go.setAttribute('disabled', ''); log.textContent = ''; out.replaceChildren(h('div', { class: 'muted' }, '⏳ Lendo os títulos da referência, escrevendo e pontuando as sugestões…'));
      off = craftLog(log);
      const r = (await xapi()['suggestTitles']!({ source, idea: ideaIn.value, language, keyword: keywordIn.value.trim() || undefined, harness: ai.harness(), model: ai.model() })) as {
        label: string; pattern: string; structure: { summary: string };
        titles: Array<{ title: string; type: string; formula?: string; why?: string; thumbText?: string; score?: number; verdict?: string; checks?: Array<{ label: string; ok: boolean; detail: string }> }>;
        finalists?: Array<{ title: string; type: string; formula?: string; why?: string; thumbText?: string; score?: number }>;
        stats?: { generated: number; approved: number; review: number; rejected: number };
        niche?: { label: string; titles: number; channels: number; comparison: string[] };
      };
      const tagOf = (v?: string) => v === 'aprovado' ? 'done' : v === 'revisar' ? 'running' : 'failed';
      const s = r.stats;
      out.replaceChildren(...([
        h('div', { class: 'card' }, h('strong', {}, `📐 Estrutura de ${r.label}`), h('div', { class: 'muted small' }, r.structure.summary), r.pattern ? h('div', {}, h('strong', {}, 'Esqueleto: '), r.pattern) : null,
          s ? h('div', { class: 'small', style: 'margin-top:6px' }, h('strong', {}, '🎯 Scorer: '), `${s.generated} gerados · ${s.approved} aprovados (≥80) · ${s.review} em revisão (50–79) · ${s.rejected} reprovados (<50, não aparecem)`) : null,
          r.niche ? h('details', { class: 'small', style: 'margin-top:4px' }, h('summary', {}, `📚 Benchmark: ${r.niche.titles} títulos de ${r.niche.channels} canais`), ...r.niche.comparison.map((l) => h('div', { class: 'muted small' }, l))) : null),
        h('div', { class: 'tt-list' }, ...r.titles.map((t) => {
          const bad = (t.checks ?? []).filter((c) => !c.ok);
          return h('button', { class: 'tcard tt-item', 'data-title': t.title, title: [t.formula, t.why, ...bad.map((c) => `reprova: ${c.label} (${c.detail})`)].filter(Boolean).join(' — '), onclick: () => { onPick({ title: t.title, thumbText: t.thumbText, pattern: r.pattern || r.structure.summary, source: r.label }); close(); } },
            h('span', { class: 'row' }, h('strong', { class: 'grow' }, t.title), h('span', { class: `tag ${tagOf(t.verdict)}`, title: bad.map((c) => `${c.label}: ${c.detail}`).join('\n') || 'passa nas seis checagens' }, `${t.score ?? '–'}/100`)),
            h('span', { class: 'muted small' }, `${t.type} · ${t.title.length} car.${t.thumbText ? ` · thumb: "${t.thumbText}"` : ''}${bad.length ? ` · reprova: ${bad.map((c) => c.label).join(', ')}` : ''}`),
            t.why ? h('span', { class: 'muted small' }, t.why) : null);
        })),
        r.finalists && r.finalists.length >= 2 ? h('div', { class: 'row' }, h('span', { class: 'sp' }),
          h('button', { id: 'tt-ab', onclick: () => void guard(async () => {
            const [a, b] = r.finalists!;
            await xapi()['abCreate']!({ a: { title: a!.title, thumbText: a!.thumbText, score: a!.score }, b: { title: b!.title, thumbText: b!.thumbText, score: b!.score }, channelId: source.kind === 'clone' ? source.id : undefined, channelUrl: source.kind === 'channel' ? source.url : undefined });
            toast('Teste A/B criado com os 2 melhores');
            await openAbModal();
          }) }, '📊 Testar os 2 melhores (A/B)')) : null,
      ] as Array<HTMLElement | null>).filter((x): x is HTMLElement => !!x));
    } catch (e) { out.replaceChildren(h('div', { class: 'tag failed' }, '⛔ ' + (e as Error).message)); }
    finally { go.removeAttribute('disabled'); off?.(); }
  })() }, '💡 Sugerir títulos');
  const bg = h('div', { class: 'modal-bg', id: 'title-modal', onclick: (e) => { if (e.target === bg) close(); } }, h('div', { class: 'modal pmodal' },
    h('div', { class: 'row' }, h('h3', {}, '💡 Títulos no padrão de um canal ou vídeo'), h('span', { class: 'sp' }), h('button', { onclick: close }, '✕')),
    h('p', { class: 'muted' }, 'Mede a estrutura dos títulos da referência e escreve títulos novos para a sua ideia no mesmo esqueleto. Antes de mostrar, um scorer determinístico de 100 pontos reprova o que não tem gancho, passa de 60 caracteres, repete a thumbnail, copia o canal ou promete o que o roteiro não entrega — acima de 80 vai para a tela, abaixo de 50 nem aparece. Clique num título para usar.'),
    src.el, h('label', {}, 'Ideia do vídeo', ideaIn), h('label', {}, 'Palavra-chave', keywordIn), ai.el,
    h('div', { class: 'row actions pfoot' }, h('span', { class: 'sp' }), h('button', { id: 'tt-nb-open', onclick: () => void openNicheModal() }, '📚 Benchmark'), h('button', { id: 'tt-ab-open', onclick: () => void openAbModal() }, '📊 A/B'), go), log, out));
  document.body.append(bg);
}

/** Modela uma thumbnail (template + brief) a partir de canal clonado, canal, vídeo, link ou imagem. */
async function openThumbModelModal(onDone: (tpl: ThumbnailTemplate) => void) {
  const src = await craftSourcePicker('tm', ['clone', 'channel', 'video', 'link', 'file']);
  const ai = await harnessPicker('tm');
  const name = h('input', { id: 'tm-name', placeholder: 'Nome do template (opcional)' }) as HTMLInputElement;
  const note = h('input', { id: 'tm-note', class: 'grow', placeholder: 'Observação (opcional): ex. sem rosto, foco no objeto, cores do meu canal…' }) as HTMLInputElement;
  const log = h('pre', { class: 'pvtext svlog', id: 'tm-log' });
  const out = h('div', { id: 'tm-out' });
  const close = () => bg.remove();
  const go = h('button', { class: 'primary', id: 'tm-go', onclick: () => void (async () => {
    let off: (() => void) | undefined;
    try {
      const source = src.value();
      go.setAttribute('disabled', ''); log.textContent = ''; out.replaceChildren(h('div', { class: 'muted' }, '⏳ Baixando as thumbnails e modelando o estilo…'));
      off = craftLog(log);
      const r = (await xapi()['modelThumbnail']!({ source, name: name.value.trim() || undefined, note: note.value.trim() || undefined, harness: ai.harness(), model: ai.model() })) as {
        template: ThumbnailTemplate; refs: string[]; label: string; brief: { focal?: string; textOverlay?: string; palette?: string[]; composition?: string; mobile?: string; avoid?: string[] }; variants: Array<{ name: string; change: string; hypothesis?: string }>;
        briefScore?: { score: number; verdict: string; checks: Array<{ label: string; ok: boolean; detail: string }> } };
      const b = r.brief;
      const bs = r.briefScore;
      out.replaceChildren(h('div', { class: 'card svresult' },
        h('strong', {}, `✓ Template "${r.template.name}" criado a partir de ${r.label}`),
        bs ? h('div', { class: 'row' }, h('span', { class: `tag ${bs.verdict === 'aprovado' ? 'done' : bs.verdict === 'revisar' ? 'running' : 'failed'}`, title: bs.checks.map((c) => `${c.label}: ${c.detail}`).join('\n') }, `Brief ${bs.score}/100`), h('span', { class: 'muted small' }, bs.checks.filter((c) => !c.ok).map((c) => `${c.label} (${c.detail})`).join(' · ') || 'passa no brief')) : null,
        h('div', { class: 'tm-refs' }, ...r.refs.slice(0, 6).map((f) => h('img', { class: 'tsketch', src: forge.mediaUrl(f), alt: '' }))),
        b.focal ? h('div', {}, h('strong', {}, '🎯 Ponto focal: '), b.focal) : null,
        b.textOverlay ? h('div', {}, h('strong', {}, '🔤 Texto: '), b.textOverlay) : null,
        b.palette?.length ? h('div', { class: 'row' }, h('strong', {}, '🎨 Paleta: '), ...b.palette.map((c) => { const sw = h('span', { class: 'chip', title: c }, c); sw.style.borderLeft = `14px solid ${c}`; return sw; })) : null,
        b.composition ? h('div', {}, h('strong', {}, '📐 Composição: '), b.composition) : null,
        b.mobile ? h('div', {}, h('strong', {}, '📱 Celular (168×94): '), b.mobile) : null,
        b.avoid?.length ? h('div', {}, h('strong', {}, '🚫 Evitar: '), b.avoid.join(' · ')) : null,
        r.variants.length ? h('div', {}, h('strong', {}, '🧪 Variantes A/B: '), ...r.variants.map((v) => h('div', { class: 'muted small' }, `${v.name} — muda: ${v.change}${v.hypothesis ? ` (${v.hypothesis})` : ''}`))) : null,
        h('details', {}, h('summary', { class: 'muted small' }, 'prompt do template'), h('pre', { class: 'pvtext' }, r.template.prompt)),
        h('div', { class: 'row actions' }, h('span', { class: 'sp' }), h('button', { onclick: close }, 'Fechar'), h('button', { class: 'primary', id: 'tm-use', onclick: () => { close(); onDone(r.template); } }, 'Usar este template'))));
      toast(`Template "${r.template.name}" criado`);
    } catch (e) { out.replaceChildren(h('div', { class: 'tag failed' }, '⛔ ' + (e as Error).message)); }
    finally { go.removeAttribute('disabled'); off?.(); }
  })() }, '🧬 Modelar');
  const bg = h('div', { class: 'modal-bg', id: 'thumb-model-modal', onclick: (e) => { if (e.target === bg) close(); } }, h('div', { class: 'modal pmodal' },
    h('div', { class: 'row' }, h('h3', {}, '🧬 Modelar thumbnail'), h('span', { class: 'sp' }), h('button', { onclick: close }, '✕')),
    h('p', { class: 'muted' }, 'Baixa as thumbnails da referência (as mais vistas do canal, a do vídeo ou a imagem do link) e uma IA com visão escreve um template no mesmo estilo + um brief: ponto focal, texto (até 3 palavras), paleta em hex, composição, legibilidade no celular, o que evitar e 3 variantes A/B. Use uma IA que enxerga imagens (Claude, Antigravity/Gemini, Codex ou um modelo local com visão).'),
    src.el, h('div', { class: 'row' }, name, note), ai.el,
    h('div', { class: 'row actions pfoot' }, h('span', { class: 'sp' }), go), log, out));
  document.body.append(bg);
}

interface AbTestView {
  id: string; createdAt: string; channelId?: string; channelUrl?: string; changes: string[]; baseline?: number; winner?: string; measuredAt?: string;
  variants: Array<{ key: string; title: string; thumbText?: string; url?: string; views?: number; ratio?: number; score?: number }>;
}
interface AbChampionView { title: string; ratio: number; channel?: string; at: string }

/**
 * O LOOP, FECHADO: o teste A/B fica registrado, é medido por views ÷ mediana do canal
 * e o vencedor volta ao banco (entra no prompt das próximas sugestões).
 */
async function openAbModal() {
  const out = h('div', { id: 'ab-out' });
  const close = () => bg.remove();
  const paint = () => void (async () => {
    const r = (await guard(() => xapi()['abList']!())) as { tests: AbTestView[]; champions: AbChampionView[] } | undefined;
    if (!r) return;
    const champs = r.champions.length ? h('div', { class: 'card' },
      h('strong', {}, '🏆 Campeões (voltam ao prompt das próximas gerações)'),
      ...r.champions.map((c) => h('div', { class: 'small' }, `${Math.round(c.ratio * 100)}% da mediana · ${c.title}`))) : null;
    const cards = r.tests.length ? r.tests.map((t) => {
      const inputs = t.variants.map((v) => h('input', { class: 'grow', placeholder: `link do vídeo ${v.key}`, value: v.url ?? '' }) as HTMLInputElement);
      const measure = h('button', { class: 'primary', onclick: () => void guard(async () => {
        await xapi()['abPatch']!(t.id, { variants: inputs.map((i) => ({ url: i.value.trim() || undefined })) });
        const m = (await xapi()['abMeasure']!(t.id)) as AbTestView;
        toast(m.winner === 'empate' ? 'A/B: empate (diferença < 10%)' : `A/B: venceu ${m.winner}`);
        await paint();
      }) }, '📏 Medir');
      return h('div', { class: 'card' },
        h('div', { class: 'row' }, h('strong', {}, `A/B ${t.id.slice(-5)}`),
          t.changes.length > 1 ? h('span', { class: 'tag failed' }, `${t.changes.length} variáveis`) : h('span', { class: 'tag done' }, `1 variável: ${t.changes[0] ?? '—'}`),
          h('span', { class: 'sp' }),
          t.winner ? h('span', { class: `tag ${t.winner === 'empate' ? 'running' : 'done'}` }, t.winner === 'empate' ? 'empate' : `venceu ${t.winner}`) : null),
        ...t.variants.map((v, i) => h('div', { class: 'row small' },
          h('strong', {}, v.key), h('span', { class: 'grow' }, v.title),
          h('span', { class: 'muted' }, v.views !== undefined ? `${v.views} views · ${Math.round((v.ratio ?? 0) * 100)}%` : 'não medido'), inputs[i]!)),
        h('div', { class: 'row' }, h('span', { class: 'muted small' }, t.baseline ? `mediana do canal: ${Math.round(t.baseline)} views` : 'sem mediana: cole o link do canal ou as views'), h('span', { class: 'sp' }), measure));
    }) : [h('div', { class: 'muted' }, 'nenhum teste A/B ainda — sugira títulos e clique em "Testar os 2 melhores".')];
    out.replaceChildren(...([champs, ...cards].filter(Boolean) as HTMLElement[]));
  })();
  const bg = h('div', { class: 'modal-bg', id: 'ab-modal', onclick: (e) => { if (e.target === bg) close(); } }, h('div', { class: 'modal pmodal' },
    h('div', { class: 'row' }, h('h3', {}, '📊 A/B de títulos'), h('span', { class: 'sp' }), h('button', { onclick: close }, '✕')),
    h('p', { class: 'muted' }, 'Um teste muda UMA variável. Publique as duas variantes, cole os links e o app mede views ÷ mediana do canal: vencer exige mais de 10% sobre a segunda (senão é empate). O título vencedor volta ao banco e entra no prompt das próximas sugestões.'),
    out));
  document.body.append(bg);
  await paint();
}

interface NicheCorpusView {
  id: string; label: string; query?: string; channelUrl?: string; channelId?: string; builtAt: string;
  channels: Array<{ url?: string; name?: string; titles: number }>;
  titles: Array<{ title: string; views?: number }>;
}

/**
 * BENCHMARK DE NICHO: em vez de 30 títulos de um canal, o corpus do mercado.
 * Coleta por busca (vários ângulos) + canais que aparecem, acumulando entre execuções.
 */
async function openNicheModal() {
  const query = h('input', { class: 'grow', id: 'nb-query', placeholder: 'Tema do nicho: ex. café especial' }) as HTMLInputElement;
  const channel = h('input', { class: 'grow', id: 'nb-channel', placeholder: 'Canal de referência (opcional): https://www.youtube.com/@canal' }) as HTMLInputElement;
  const target = h('input', { id: 'nb-target', type: 'number', min: '60', max: '5000', value: '1000', style: 'width:90px' }) as HTMLInputElement;
  const maxCh = h('input', { id: 'nb-channels', type: 'number', min: '0', max: '40', value: '12', style: 'width:70px' }) as HTMLInputElement;
  const log = h('pre', { class: 'pvtext svlog', id: 'nb-log' });
  const out = h('div', { id: 'nb-out' });
  const close = () => bg.remove();
  const tagOf = (n: number) => n >= 300 ? 'done' : 'running';
  const existing = h('div', { class: 'muted small' });
  const paintExisting = () => void (async () => {
    const list = (await guard(() => xapi()['nicheList']!())) as NicheCorpusView[] | undefined;
    existing.replaceChildren(...(list?.length ? [h('strong', {}, 'Corpora salvos: '), ...list.map((c) => h('span', { class: `tag ${tagOf(c.titles.length)}`, title: `${c.channels.length} canais` }, `${c.label} · ${c.titles.length} títulos`))] : [h('span', {}, 'nenhum corpus ainda')]));
  })();
  const go = h('button', { class: 'primary', id: 'nb-go', onclick: () => void (async () => {
    let off: (() => void) | undefined;
    try {
      if (!query.value.trim() && !channel.value.trim()) throw new Error('informe o tema do nicho (ou um canal de referência)');
      go.setAttribute('disabled', ''); log.textContent = ''; out.replaceChildren(h('div', { class: 'muted' }, '⏳ Buscando o nicho por vários ângulos e abrindo os canais…'));
      off = craftLog(log);
      const r = (await xapi()['nicheBuild']!({ query: query.value.trim() || undefined, channelUrl: channel.value.trim() || undefined, target: Number(target.value) || 1000, maxChannels: Number(maxCh.value) || 12 })) as { corpus: NicheCorpusView; structure: { summary: string }; comparison?: string[] };
      const c = r.corpus;
      out.replaceChildren(h('div', { class: 'card' },
        h('div', { class: 'row' }, h('strong', { class: 'grow' }, `📚 ${c.label}`), h('span', { class: `tag ${tagOf(c.titles.length)}` }, `${c.titles.length} títulos · ${c.channels.length} canais`)),
        h('div', { class: 'muted small' }, r.structure.summary),
        r.comparison?.length ? h('details', { open: '' }, h('summary', {}, 'Canal × nicho (o que muda)'), ...r.comparison.map((l) => h('div', { class: 'small' }, l))) : null,
        h('div', { class: 'muted small' }, `canais: ${c.channels.slice(0, 8).map((x) => x.name ?? x.url ?? '?').join(' · ')}${c.channels.length > 8 ? ` +${c.channels.length - 8}` : ''}`),
        c.titles.length < 300 ? h('div', { class: 'tag running' }, 'amostra pequena — rode de novo para acumular') : null,
        h('div', { class: 'muted small' }, 'As próximas sugestões de título usam este corpus automaticamente (a estrutura do nicho substitui a do canal quando há 60+ títulos).')));
      toast(`Benchmark: ${c.titles.length} títulos de ${c.channels.length} canais`);
      paintExisting();
    } catch (e) { out.replaceChildren(h('div', { class: 'tag failed' }, '⛔ ' + (e as Error).message)); }
    finally { go.removeAttribute('disabled'); off?.(); }
  })() }, '📚 Coletar');
  const bg = h('div', { class: 'modal-bg', id: 'niche-modal', onclick: (e) => { if (e.target === bg) close(); } }, h('div', { class: 'modal pmodal' },
    h('div', { class: 'row' }, h('h3', {}, '📚 Benchmark do nicho'), h('span', { class: 'sp' }), h('button', { onclick: close }, '✕')),
    h('p', { class: 'muted' }, 'Trinta títulos de um canal é anedota; o nicho pede escala. O app busca o tema por vários ângulos (termo exato, como, por que, dicas, erros, 2026…), abre os canais que aparecem e acumula os títulos entre execuções. A estrutura resultante — e a diferença em pontos percentuais contra o seu canal — é a régua usada nas sugestões.'),
    h('label', {}, 'Tema do nicho', query), h('label', {}, 'Canal de referência', channel),
    h('div', { class: 'row' }, h('label', {}, 'Meta de títulos', target), h('label', {}, 'Canais a abrir', maxCh)),
    existing,
    h('div', { class: 'row actions pfoot' }, h('span', { class: 'sp' }), go), log, out));
  document.body.append(bg);
  await paintExisting();
}

/**
 * Storyboard do projeto: quadros do plano de cenas (tempo, ato, visual, câmera, narração, efeitos).
 * waiting = a execução está pausada esperando a resposta (Aprovar segue; Reprovar para a execução).
 */
interface BoardPanel { id: string; index: number; title: string; from: number; to: number; act?: string; narration: string; visual: string; camera?: string; kind: string; sfx?: string[]; image?: string;
  candidates?: { sketch?: string[]; frame?: string[] }; firstFrame?: string; lastFrame?: string; frameMode?: 'still' | 'first_last'; continuityFrom?: string; sketch?: string; speaker?: string; emotion?: string }

/* Roteiro/HQ: o que a análise determinística devolve para a tela */
interface ScriptDialoguePreview { speaker?: string; text: string; parenthetical?: string }
interface ScriptScenePreview { index: number; title: string; heading?: string; episode?: number; page?: number; panel?: number; action: string[]; dialogue: ScriptDialoguePreview[] }
interface ScriptPreview { format: 'screenplay' | 'comic'; title?: string; episodes: number[]; scenes: ScriptScenePreview[]; warnings: string[] }
let storyboardOpen = '';
async function openStoryboardModal(projectId: string, waiting = false) {
  if (storyboardOpen === projectId) return;
  const r = await guard(() => (forge.projectStoryboard(projectId) as Promise<{ board: { name: string; hash: string; totalSec: number; panels: BoardPanel[] }; html: string; dir?: string; approved: boolean; waiting: boolean; options?: { approval?: boolean } }>));
  if (!r) return;
  storyboardOpen = projectId;
  const close = () => { storyboardOpen = ''; bg.remove(); };
  const live = waiting || r.waiting;
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  /* pasta do projeto: os quadros/opções do storyboard são caminhos relativos a ela */
  const dir = r.dir ?? lastList.find((x) => x.id === projectId)?.dir;
  const abs = (f: string) => forge.mediaUrl(/^[a-z]:|^\//i.test(f) || !dir ? f : `${dir}/${f}`);
  /* opções geradas (esboço em traço / quadro inicial): clique escolhe; clicar de novo tira a escolha */
  const options = (p: BoardPanel, kind: 'sketch' | 'frame', mainImg: HTMLImageElement | null) => {
    const list = p.candidates?.[kind] ?? [];
    if (!list.length) return null;
    const picked = () => (kind === 'frame' ? p.firstFrame : p.sketch);
    const row = h('div', { class: 'sb-opts' }, h('span', { class: 'muted small' }, kind === 'sketch' ? '✏️ Esboços:' : '🖼 Quadro inicial:'));
    const paint = () => row.querySelectorAll('img').forEach((im) => im.classList.toggle('on', im.getAttribute('data-rel') === picked()));
    for (const rel of list) row.append(h('img', { src: abs(rel), alt: '', 'data-rel': rel, title: kind === 'frame' ? 'Usar como a imagem desta cena' : 'Usar como composição desta cena', onclick: () => void guard(async () => {
      const next = picked() === rel ? null : rel;
      await forge.storyboardPick(projectId, p.id, kind, next);
      if (kind === 'frame') p.firstFrame = next ?? undefined; else p.sketch = next ?? undefined;
      if (mainImg && (next || p.firstFrame || p.sketch)) mainImg.src = abs((p.firstFrame ?? p.sketch ?? next)!);
      paint();
    }) }));
    paint();
    return row;
  };
  const grid = h('div', { class: 'sb-grid' }, ...r.board.panels.map((p) => { const mainImg = p.image ? h('img', { src: abs(p.image), alt: '' }) as HTMLImageElement : null; return h('div', { class: 'sb-card' },
    p.lastFrame && p.frameMode === 'first_last' ? h('div', { class: 'sb-pair' }, mainImg, h('span', { class: 'sb-last' }, h('img', { src: abs(p.lastFrame), alt: '', title: 'Último quadro: o vídeo termina nele' }), h('i', {}, 'fim'))) : mainImg,
    options(p, 'sketch', mainImg), options(p, 'frame', mainImg),
    h('div', { class: 'sb-head' }, h('span', { class: 'sb-n' }, String(p.index)), h('strong', {}, p.title), h('span', { class: 'sp' }), h('span', { class: 'muted' }, `${mmss(p.from)}–${mmss(p.to)}`)),
    p.act ? h('span', { class: 'sb-act' }, p.act) : null,
    h('p', {}, h('b', {}, 'Visual: '), p.visual), p.camera ? h('p', {}, h('b', {}, 'Câmera: '), p.camera) : null,
    h('p', { class: 'muted' }, `${p.speaker ? `${p.speaker}: ` : ''}“${p.narration}”${p.emotion ? ` · 🎭 ${p.emotion}` : ''}`), p.sfx?.length ? h('p', { class: 'muted' }, `🔊 ${p.sfx.join(', ')}`) : null); }));
  const answer = async (ok: boolean) => {
    const res = await guard(() => (forge.projectApprove(projectId, ok) as Promise<{ live: boolean }>));
    if (!res) return;
    toast(ok ? (res.live ? 'Storyboard aprovado — a produção continua' : 'Storyboard aprovado — vale na próxima execução') : 'Storyboard reprovado — a execução parou; ajuste as cenas e execute de novo', !ok);
    close();
  };
  const bg = h('div', { class: 'modal-bg', id: 'storyboard-modal' }, h('div', { class: 'modal pmodal' },
    h('div', { class: 'row' }, h('h3', {}, `🎞 Storyboard — ${r.board.name}`), h('span', { class: 'sp' }), h('button', { onclick: close }, '✕')),
    h('div', { class: 'muted' }, `${r.board.panels.length} quadros · ${mmss(r.board.totalSec)}${live ? ' · ⏸ a execução está esperando sua aprovação' : r.approved ? ' · ✓ este plano já foi aprovado' : ''}`),
    grid,
    h('div', { class: 'row actions' },
      h('button', { onclick: () => void guard(() => forge.openPath(r.html)) }, '🌐 Abrir no navegador (imprimir/PDF)'),
      h('button', { title: 'Salva o storyboard como uma imagem PNG (out/storyboard.png) e abre', onclick: () => void guard(async () => { const f = await forge.storyboardPng(projectId); toast('Storyboard salvo em imagem'); await forge.openPath(f); }) }, '🖼 Salvar como imagem'),
      h('button', { onclick: () => void guard(async () => { close(); await forge.projectStoryboard(projectId, true); void openStoryboardModal(projectId, live); }) }, '↻ Atualizar'),
      h('span', { class: 'sp' }),
      live || !r.approved ? h('button', { class: 'tbtn regen', onclick: () => void answer(false) }, live ? '✗ Reprovar (parar)' : '✗ Fechar sem aprovar') : null,
      live || !r.approved ? h('button', { class: 'primary', onclick: () => void answer(true) }, '✓ Aprovar storyboard') : null)));
  document.body.append(bg);
}

/**
 * Roteiro/HQ → cenas (determinístico): cola o texto, analisa e importa.
 * Reconhece EPISÓDIO/INT.-EXT. (roteiro) e PÁGINA/QUADRO (HQ) sem gastar IA.
 * O mesmo cartão é usado na aba Roteiro e no botão do Editor.
 */
function scriptCard(p: Project, onImported: (project: Project) => void): HTMLElement {
  const ta = h('textarea', { id: 'script-text', rows: '12', placeholder:
    'EPISÓDIO 1\n\nINT. COZINHA - NOITE\nA porta bate. MARIA segura o envelope.\nMARIA: Você guardou?\nJOÃO: (sussurrando) Ele sabe.\n\n' +
    '— ou uma HQ —\nPÁGINA 1\nQUADRO 1\nA rua vazia, chuva fina.\nJOÃO: Ela não devia estar aqui.' }) as HTMLTextAreaElement;
  const summary = h('div', { class: 'muted', id: 'script-summary' }, 'Cole o roteiro ou a HQ e clique em Analisar. Nada é enviado para a IA.');
  const preview = h('div', { class: 'script-preview', id: 'script-preview' });
  const warnings = h('div', { class: 'muted', id: 'script-warnings' });
  let parsed: ScriptPreview | null = null;
  const addBtn = h('button', { class: 'primary', disabled: true }, '➕ Adicionar ao final') as HTMLButtonElement;
  const replaceBtn = h('button', { disabled: true }, '↻ Substituir cenas') as HTMLButtonElement;
  const analyzeBtn = h('button', {}, '🔎 Analisar roteiro') as HTMLButtonElement;

  const analyze = async () => {
    const r = await guard(() => forge.scriptAnalyze(ta.value));
    if (!r) return;
    parsed = r.parsed;
    summary.textContent = `${r.summary}${r.parsed.title ? ` · “${r.parsed.title}”` : ''}`;
    warnings.textContent = r.parsed.warnings.length ? `⚠ ${r.parsed.warnings.join(' · ')}` : '';
    preview.replaceChildren(...r.parsed.scenes.slice(0, 80).map((s) => h('div', { class: 'script-scene' },
      h('div', { class: 'row' }, h('strong', {}, `${s.index}. ${s.title}`), h('span', { class: 'sp' }),
        h('span', { class: 'muted' }, [s.episode !== undefined ? `ep ${s.episode}` : '', s.page !== undefined ? `pág ${s.page}` : '', s.panel !== undefined ? `quadro ${s.panel}` : ''].filter(Boolean).join(' · '))),
      s.action.length ? h('div', { class: 'muted' }, s.action.join(' ')) : null,
      ...s.dialogue.slice(0, 8).map((d) => h('div', {}, `${d.speaker ? `${d.speaker}: ` : ''}${d.parenthetical ? `(${d.parenthetical}) ` : ''}${d.text}`)))));
    const empty = !r.parsed.scenes.length;
    addBtn.disabled = empty; replaceBtn.disabled = empty || !p.scenes.length;
    analyzeBtn.textContent = `🔎 Analisar de novo (${r.parsed.scenes.length} cena${r.parsed.scenes.length === 1 ? '' : 's'})`;
  };
  analyzeBtn.addEventListener('click', () => void analyze());

  const doImport = async (replace: boolean) => {
    if (!parsed) return;
    if (replace && !await askConfirm(`Substituir as ${p.scenes.length} cena(s) atuais pelas ${parsed.scenes.length} cena(s) do texto?`)) return;
    const r = await guard(() => forge.scriptImport(p.id, ta.value, { replace }));
    if (!r) return;
    toast(`${r.imported} cena(s) importada(s)${r.warnings.length ? ` · ${r.warnings[0]}` : ''}`);
    onImported(r.project);
  };
  addBtn.addEventListener('click', () => void doImport(false));
  replaceBtn.addEventListener('click', () => void doImport(true));

  return h('div', { class: 'card' },
    h('label', {}, 'Texto', ta), summary, preview, warnings,
    h('div', { class: 'row actions' }, analyzeBtn, h('span', { class: 'sp' }), addBtn, replaceBtn));
}

let scriptOpen = '';
async function openScriptModal(p: Project) {
  if (scriptOpen === p.id) return;
  scriptOpen = p.id;
  const close = () => { scriptOpen = ''; bg.remove(); };
  const card = scriptCard(p, (project) => {
    current = project; selected = [];
    void (async () => { media = await forge.projectMedia(project.id); close(); renderEditor(true); })();
  });
  const bg = h('div', { class: 'modal-bg', id: 'script-modal', onclick: (e) => { if (e.target === bg) close(); } },
    h('div', { class: 'modal pmodal' },
      h('div', { class: 'row' }, h('h3', {}, '📜 Roteiro / HQ → cenas'), h('span', { class: 'sp' }), h('button', { onclick: close }, '✕')),
      h('p', { class: 'muted' }, 'Análise local e determinística: episódios, cabeçalhos INT./EXT., páginas, quadros, ação e falas. O texto não vai para nenhum modelo.'),
      card));
  document.body.append(bg);
  card.querySelector('textarea')?.focus();
}

/** Aba Roteiro: escolhe o projeto, cola o texto e importa as cenas. */
async function renderScriptPage() {
  if (!lastList.length) lastList = (await guard(() => forge.listProjects())) ?? [];
  if (!current) {
    const cards = lastList.map((p) => h('button', { class: 'pcard', onclick: () => void guard(async () => {
      current = await forge.getProject(p.id); selected = []; media = await forge.projectMedia(p.id); await renderScriptPage();
    }) }, h('strong', {}, p.name), h('span', { class: 'muted' }, `${p.scenes} cena(s) · ${p.videoType}`)));
    main.replaceChildren(h('h2', {}, 'Roteiro'), h('p', { class: 'muted' }, 'Escolha um projeto para colar o roteiro ou a HQ e importar como cenas.'),
      lastList.length ? h('div', { class: 'pgrid' }, ...cards) : h('p', { class: 'muted' }, 'Nenhum projeto ainda. Crie um em Novo projeto.'));
    return;
  }
  const p = current;
  main.replaceChildren(
    h('div', { class: 'row' }, h('h2', {}, 'Roteiro'), h('span', { class: 'sp' }), h('span', { class: 'muted' }, `Projeto: ${p.name}`),
      h('button', { onclick: () => { current = undefined; void renderScriptPage(); } }, 'Trocar projeto')),
    h('p', { class: 'muted' }, 'Cole o roteiro (EPISÓDIO / INT.-EXT. / NOME: fala) ou a HQ (PÁGINA / QUADRO). A análise é local e não gasta IA.'),
    scriptCard(p, (project) => { current = project; selected = []; void (async () => { media = await forge.projectMedia(project.id); await renderScriptPage(); })(); }));
}

/** Aba Vila: abre a janela 3D (a interface completa fica em vila.html). */
function renderVilaPage() {
  main.replaceChildren(
    h('h2', {}, 'Vila'),
    h('p', { class: 'muted' }, 'Uma vila 3D onde cada prédio é um projeto ou canal; o terreno livre cria um novo projeto nos modos guiado ou avançado.'),
    h('div', { class: 'card' }, h('div', { class: 'row' },
      h('button', { class: 'primary', id: 'vila-open', onclick: () => void guard(async () => { await forge.vilaOpen(); }) }, '🏘 Abrir a Vila'),
      h('span', { class: 'muted' }, 'Abre em uma janela separada; o menu clássico continua funcionando.'))));
}

async function openThumbModal(currentId: string, onPick: (id: string) => void) {
  const s = await forge.getSettings();
  const list = s.thumbnails ?? [];
  const close = () => bg.remove();
  const preview = (t: ThumbnailTemplate) => t.preview ? h('img', { class: 'tsketch', src: forge.mediaUrl(t.preview), alt: t.name })
    : t.design ? thumbPreview(t.design, { w: 1280, h: 720, text: 'TEXTO DA THUMB' }, 200) : thumbSketch(layoutOf(t));
  const grid = h('div', { class: 'tgrid' }, ...list.map((t) => h('button', { class: `tcard${t.id === currentId ? ' sel' : ''}`, 'data-thumb': t.id, onclick: () => { onPick(t.id); close(); } },
    preview(t), h('strong', {}, t.name), h('span', { class: 'muted' }, t.prompt.slice(0, 90) + (t.prompt.length > 90 ? '…' : '')))));
  // formulário de novo template
  let layout: NonNullable<ThumbnailTemplate['layout']> = 'impacto'; let media: string | undefined;
  const nm = h('input', { placeholder: 'Nome do template', id: 'tn-name' }) as HTMLInputElement;
  const pr = h('textarea', { id: 'tn-prompt', rows: '4' }) as HTMLTextAreaElement; pr.value = THUMB_LAYOUTS[0]![2];
  const mediaLbl = h('span', { class: 'muted' }, 'sem imagem de exemplo');
  const lays = h('div', { class: 'tgrid small' });
  const paintLays = () => lays.replaceChildren(...THUMB_LAYOUTS.map(([id, label, prompt]) => h('button', { class: `tcard${id === layout ? ' sel' : ''}`, 'data-layout': id, onclick: () => { layout = id; pr.value = prompt; paintLays(); } }, thumbSketch(id), h('strong', {}, label))));
  paintLays();
  const form = h('div', { class: 'card tform', id: 'thumb-new' },
    h('strong', {}, 'Novo template'), h('label', {}, 'Nome', nm), h('label', {}, 'Composição', lays),
    h('label', {}, 'Prompt (variáveis: {{title}} {{thumb_text}} {{style}} {{idea}})', pr),
    h('div', { class: 'row' }, h('button', { onclick: () => void guard(async () => {
      const f = await forge.openFile({ title: 'Imagem de exemplo', filters: [{ name: 'Imagens', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif'] }] });
      if (f) { media = await forge.importMedia(f, 'thumb'); mediaLbl.textContent = basename(f); }
    }) }, 'Imagem de exemplo (opcional)…'), mediaLbl),
    h('div', { class: 'row' }, h('button', { class: 'primary', id: 'tn-save', onclick: () => void guard(async () => {
      if (!nm.value.trim() || !pr.value.trim()) throw new Error('Informe nome e prompt.');
      const fresh = await forge.getSettings();
      let id = nm.value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'tpl'; let n = 2;
      while ((fresh.thumbnails ?? []).some((x) => x.id === id)) id = `${id}-${n++}`;
      fresh.thumbnails = [...(fresh.thumbnails ?? []), { id, name: nm.value.trim(), prompt: pr.value.trim(), layout, preview: media }];
      await forge.setSettings(fresh); toast(`Template "${nm.value.trim()}" criado`); onPick(id); close();
    }) }, 'Salvar e usar')));
  form.style.display = 'none';
  const bg = h('div', { class: 'modal-bg', id: 'thumb-modal', onclick: (e) => { if (e.target === bg) close(); } },
    h('div', { class: 'modal' },
      h('div', { class: 'row' }, h('h3', {}, 'Template de thumbnail'), h('span', { class: 'sp' }),
        h('button', { class: 'primary', id: 'tn-model', title: 'Modela o estilo das thumbnails de um canal clonado, canal, vídeo ou link (IA com visão)', onclick: () => void openThumbModelModal((tpl) => { onPick(tpl.id); close(); }) }, '🧬 Modelar de canal/vídeo/link'),
        h('button', { id: 'tn-open', onclick: () => { form.style.display = form.style.display === 'none' ? '' : 'none'; } }, '＋ Novo template'),
        h('button', { onclick: close, title: 'Fechar' }, '✕')),
      h('p', { class: 'muted' }, 'Escolha a composição da thumbnail (gerada só para vídeos 16:9). O modelo de imagem é o da tarefa "Thumbnail" da rota.'),
      h('h4', {}, '🎨 Visuais (desenhados por código — funcionam sem gerador de imagem)'),
      designTemplateCards(currentId, (id) => { onPick(id); close(); }),
      h('h4', {}, 'Por prompt de imagem (IA)'),
      grid, form));
  document.body.append(bg);
}

/** 💡 Nichos e ângulos para dramas: escolhe nicho, ângulo e premissa e preenche a ideia (premissa, vilão, hook, gancho). */
function dramaNicheBox(idea: HTMLTextAreaElement): HTMLElement {
  const niche = h('select', { id: 'np-niche', title: 'Nicho com demanda no Brasil (novelas verticais)' }, ...DRAMA_NICHES.map((n) => h('option', { value: n.id, title: n.why }, n.label))) as HTMLSelectElement;
  const angle = h('select', { id: 'np-angle', title: 'Ângulo do episódio (gire entre episódios)' }, ...DRAMA_ANGLES.map((a) => h('option', { value: a.id }, a.label))) as HTMLSelectElement;
  const prem = h('select', { id: 'np-premise', title: 'Premissa em uma frase' }) as HTMLSelectElement;
  const why = h('div', { class: 'muted small' });
  const paint = () => {
    const n = DRAMA_NICHES.find((x) => x.id === niche.value) ?? DRAMA_NICHES[0]!;
    prem.replaceChildren(...n.premises.map((p, i) => h('option', { value: String(i) }, p)));
    why.textContent = `Por que: ${n.why}. Vilões típicos: ${n.villains.join(', ')}. Tropos saturados (${DRAMA_SATURATED.join(', ')}) só como tempero.`;
  };
  niche.addEventListener('change', paint); paint();
  return h('details', { class: 'card', id: 'np-niches' },
    h('summary', {}, '💡 Nichos e ângulos para dramas / novelas'),
    h('div', { class: 'row' }, h('label', { class: 'grow' }, 'Nicho', niche), h('label', { class: 'grow' }, 'Ângulo do episódio', angle)),
    h('div', { class: 'row' }, h('label', { class: 'grow' }, 'Premissa', prem),
      h('button', { onclick: () => { idea.value = `${idea.value.trim() ? `${idea.value.trim()}\n\n` : ''}${dramaIdea(niche.value, angle.value, Number(prem.value) || 0)}`; idea.dispatchEvent(new Event('input')); toast('ideia preenchida com nicho, premissa, vilão, hook e gancho'); } }, '↳ Usar na ideia')),
    why);
}

async function renderNew() {
  const meta = await forge.meta();
  const skills = meta.skills ?? [];
  const agents = meta.agents ?? [];
  const previews = (await guard(() => forge.skillPreviews())) ?? {};
  const name = h('input', { placeholder: 'Nome do vídeo', id: 'np-name' });
  const idea = h('textarea', { placeholder: 'Ideia, roteiro ou tema', id: 'np-idea' });
  const periodSel = h('select', { id: 'np-period', title: 'Estilo de época: texto de estilo + LoRA de época (Z-Image) nos retratos e cenários' },
    h('option', { value: 'auto' }, 'Época: automática (pela história)'), h('option', { value: 'none' }, 'Época: nenhuma'),
    ...PERIOD_STYLES.map((x) => h('option', { value: x.id }, `Época: ${x.label}`))) as HTMLSelectElement;
  const promptList = h('textarea', { id: 'np-prompt-list', rows: '4', placeholder: 'Opcional (histórias e clipes musicais): um prompt por linha — cada um guia uma cena, na ordem; o roteiro escreve falas, planos e figurinos a partir dele.' }) as HTMLTextAreaElement;
  const autoUp = h('input', { type: 'checkbox', id: 'np-autoupload' }) as HTMLInputElement;
  const agySel = agyAccountSelect('np-agy');
  const flowSel = agyAccountSelect('np-flow', '', undefined, 'flow');
  const chSel = channelSelect('np-channel');
  /* PUBLICAR EM VÁRIAS REDES: o canal de destino e os perfis ligados a ele já vêm marcados */
  const pub = publishTargetsBox('np-publish');
  /* CLIP DE VENDA: um vídeo do produto (arquivo ou vídeo pronto de outro projeto, ex.: um UGC) entra no vídeo final */
  const prod = productClipBox('np-product');
  /* MÚSICA DO PROJETO: um arquivo (trilha) ou uma pasta (coletânea: as faixas em ordem, com transições) */
  const mus = musicSourceBox('np-music');
  /* CORTES DE LIVE: quantos clipes distintos a execução entrega (um MP4 por corte) */
  const clipN = h('input', { type: 'number', id: 'np-clips', min: '1', max: '10', step: '1', value: '1', class: 'num', title: 'Cortes de live: quantos cortes distintos sair desta live (1 a 10). Cada um vira um MP4 em out/cortes.' }) as HTMLInputElement;
  const clipBox = h('label', { class: 'inline', id: 'np-clips-box' }, '✂ Quantidade de clipes', clipN);
  /* série de microdrama: fórmula da série e quantos episódios a temporada terá (o Ep. 1 é este projeto) */
  const serFormula = h('select', { id: 'np-series-formula', title: 'Fórmula da série: o roteiro de cada episódio segue a premissa, o arco e as reviravoltas dela' }) as HTMLSelectElement;
  void forge.seriesFormulas().then((list) => serFormula.replaceChildren(...list.map((f) => h('option', { value: f.id, title: f.premise }, f.name)))).catch(() => undefined);
  const serEps = h('input', { type: 'number', id: 'np-series-eps', min: '1', max: '200', step: '1', value: '10', class: 'num', title: 'Episódios previstos na temporada (o próximo é gerado sob demanda: "Próximo episódio")' }) as HTMLInputElement;
  const serieBox = h('div', { class: 'row', id: 'np-series-box', style: 'display:none' }, h('label', { class: 'inline' }, '🎬 Fórmula da série', serFormula), h('label', { class: 'inline' }, 'Episódios', serEps));
  /* CONFIGURAÇÃO SALVA: rota com provedores por etapa, vozes, legenda, efeitos… de um projeto anterior */
  const npCfg = h('select', { id: 'np-config', title: 'Usa a configuração completa salva de outro projeto (botão 💾 Config na lista de projetos). Vence a rota e os ajustes escolhidos aqui.' }, h('option', { value: '' }, '— nenhuma —')) as HTMLSelectElement;
  const npCfgPw = h('input', { id: 'np-config-pw', type: 'password', placeholder: 'senha das chaves (se houver)', autocomplete: 'off', style: 'display:none' }) as HTMLInputElement;
  const cfgInputs = new Map<string, { title: string; idea: string }>();
  void guard(() => forge.projectConfigList() as Promise<Array<{ id: string; name: string; secrets: string; route?: string; input?: { title: string; idea: string } }>>).then((l) => { for (const c of l ?? []) { if (c.input) cfgInputs.set(c.id, c.input); npCfg.append(h('option', { value: c.id, 'data-secrets': c.secrets }, `${c.name}${c.route ? ` · ${c.route}` : ''}${c.input?.idea.trim() ? ' · 📝' : ''}${c.secrets === 'encrypted' ? ' · 🔐' : ''}`)); } });
  npCfg.addEventListener('change', () => void (async () => {
    npCfgPw.style.display = npCfg.selectedOptions[0]?.getAttribute('data-secrets') === 'encrypted' ? '' : 'none';
    /* configuração com título e prompt de entrada: preenche os campos (pergunta antes de trocar o que já foi digitado) */
    const ci = cfgInputs.get(npCfg.value); if (!ci) return;
    const n = name as HTMLInputElement, d = idea as HTMLTextAreaElement;
    const typed = (n.value.trim() && ci.title.trim() && n.value !== ci.title) || (d.value.trim() && ci.idea.trim() && d.value !== ci.idea);
    if (typed && !await askConfirm('Trocar o título e o prompt digitados pelos da configuração salva?', { danger: false, ok: 'Trocar' })) return;
    if (ci.title.trim()) { n.value = ci.title; n.dispatchEvent(new Event('input')); }
    if (ci.idea.trim()) { d.value = ci.idea; d.dispatchEvent(new Event('input')); }
  })());
  const cfgBox = h('div', { class: 'row', id: 'np-config-box' }, h('strong', {}, '💾 Configuração salva'), npCfg, npCfgPw);
  /* AVATAR REATIVO: pasta com as poses em PNG (avatar_neutro.png, avatar_surpreso.png…) */
  let avatarDir = '';
  const avLbl = h('span', { class: 'muted', id: 'np-avatar-lbl' }, 'nenhuma');
  const avatarBox = h('div', { class: 'row', id: 'np-avatar-box', title: 'Poses do avatar: PNG com fundo transparente, um por pose (avatar_neutro, avatar_surpreso, avatar_cetico, avatar_medo, avatar_riso, avatar_pensativo, avatar_apontando, avatar_perfil). O roteiro só usa as poses que existem.' },
    h('strong', {}, '🎭 Poses do avatar'),
    h('button', { onclick: () => void guard(async () => { const d = await (forge as unknown as { openDir: (o: unknown) => Promise<string | null> }).openDir({ title: 'Pasta com as poses do avatar (PNG)' }); if (d) { avatarDir = d; avLbl.textContent = '📁 ' + basename(d); } }) }, '📁 Pasta…'), avLbl);
  chSel.addEventListener('change', () => pub.selectChannel(chSel.value));
  if (pendingIdea) { (idea as HTMLTextAreaElement).value = pendingIdea; pendingIdea = undefined; }
  const episode = pendingEpisode; pendingEpisode = undefined;
  const nextPart = pendingNextPart; pendingNextPart = undefined;
  if (nextPart) { (name as HTMLInputElement).value = nextPart.name; (idea as HTMLTextAreaElement).value = nextPart.idea; }
  if (episode) { (name as HTMLInputElement).value = episode.name; (idea as HTMLTextAreaElement).value = episode.idea; }
  const episodeBox = episode ? h('div', { class: 'card np-episode' }, h('strong', {}, `📖 ${String(episode.series['title'] ?? '')} — episódio ${episode.n} de ${String(episode.series['total'] ?? '?')}`),
    h('div', { class: 'muted small' }, 'Elenco, cenários, objetos e variações do episódio já estão escolhidos abaixo; o roteiro recebe o "anteriormente" da série e termina com o gancho.'),
    episode.missing.length ? h('div', { class: 'tag running' }, `⚠ fora da Biblioteca: ${episode.missing.join(', ')}`) : null)
    : nextPart ? h('div', { class: 'card np-episode np-next-part' }, h('strong', {}, `➕ Parte ${nextPart.part} de "${nextPart.prevName}"`),
      h('div', { class: 'muted small' }, `Definições do projeto anterior (rota e executores, skill, vozes, estilo, legendas, música, efeitos, publicação) entram ao criar; retratos, cenários e objetos são copiados. O elenco da biblioteca já está marcado abaixo — desmarque quem não aparece e acrescente quem for novo. Anexe ${nextPart.remix ? 'o vídeo original da parte nova (Vídeo de referência) e, se quiser, ' : ''}o roteiro, as páginas do gibi ou o storyboard desta parte em Anexos. Personagens novos que eles pedirem entram na bíblia.`),
      nextPart.missing.length ? h('div', { class: 'tag running' }, `⚠ fora da Biblioteca (vêm pelos retratos copiados): ${nextPart.missing.join(', ')}`) : null)
    : null;
  const ideaLbl = h('span', {}, 'Ideia / prompt simples (o sistema acrescenta a skill, os estilos, o idioma e as referências)');
  const favs = skills.filter((k) => k.favorite), builtin = skills.filter((k) => k.builtin && !k.favorite), mine = skills.filter((k) => !k.builtin && !k.favorite);
  const skill = h('select', { id: 'np-skill' }, h('option', { value: '' }, '— escolha uma skill (tipo de vídeo) —'),
    favs.length ? h('optgroup', { label: '⭐ Favoritas' }, ...favs.map((k) => h('option', { value: k.id, title: k.description ?? '' }, withIcon(skillIcon(k), k.name)))) : null,
    h('optgroup', { label: '🎬 Tipos de vídeo (padrão)' }, ...builtin.map((k) => h('option', { value: k.id, title: k.description ?? '' }, withIcon(skillIcon(k), k.name)))),
    mine.length ? h('optgroup', { label: '🧠 Minhas skills' }, ...mine.map((k) => h('option', { value: k.id, title: k.description ?? '' }, withIcon(skillIcon(k), k.name)))) : null) as HTMLSelectElement;
  /* ícone da rota = tipo de vídeo + quem executa (🖥️ GPU local, ☁️ API, 🌊 Google Flow) */
  const routeOpt = (r: Route) => h('option', { value: r.id, title: r.description ?? '' }, withIcon(routeIcon(r), r.name));
  const favRoutes = meta.routes.filter((r) => r.favorite);
  const route = h('select', { id: 'np-route', title: 'Ícones: 🖥️ GPU local (ComfyUI/Wan2GP) · ☁️ API na nuvem · 🌊 Google Flow' }, h('option', { value: '' }, '— escolha uma rota —'),
    favRoutes.length ? h('optgroup', { label: '⭐ Favoritas' }, ...favRoutes.map(routeOpt)) : null,
    ...(favRoutes.length ? [h('optgroup', { label: 'Todas as rotas' }, ...meta.routes.filter((r) => !r.favorite).map(routeOpt))] : meta.routes.map(routeOpt))) as HTMLSelectElement;
  const scriptStyle = h('textarea', { id: 'np-script-style', rows: '3', placeholder: 'Opcional. Ex.: tom bem-humorado, frases curtas, começar com uma pergunta provocativa, falar em 2ª pessoa ("você")…' });
  const videoStyle = h('textarea', { id: 'np-video-style', rows: '3', placeholder: 'Opcional. Ex.: paleta azul e laranja, traço grosso, câmera sempre em movimento lento, sem texto na tela…' });
  /* ESTILO VISUAL das histórias (realista, Niji realista, anime, cartoon, 3D): entra no começo do Estilo de vídeo */
  const visualSel = h('select', { id: 'np-visual-style', title: 'Aparência de retratos, cenários e vídeo em toda skill de história (quadrinho → vídeo, dorama, microdrama, remix…). Prevalece sobre a aparência descrita na skill.' },
    h('option', { value: '' }, '— padrão da skill —'), ...VISUAL_STYLES.map((v) => h('option', { value: v.id, title: v.hint }, `${v.label} — ${v.hint}`))) as HTMLSelectElement;
  /* CARTÃO DO ESTILO: imagens de exemplo, descrição e modelo/LoRA do estilo escolhido */
  const visualCard = h('div', { class: 'np-vcard', id: 'np-visual-card' });
  const paintVisualCard = () => {
    const v = VISUAL_STYLES.find((x) => x.id === visualSel.value);
    visualCard.style.display = v ? '' : 'none';
    if (!v) { visualCard.replaceChildren(); return; }
    visualCard.replaceChildren(
      ...(v.previews?.length ? [h('div', { class: 'np-vcard-imgs' }, ...v.previews.map((src) => h('img', { src, alt: v.label, loading: 'lazy' })))] : []),
      h('div', { class: 'np-vcard-txt' }, h('b', {}, v.label), h('span', {}, v.hint), ...(v.engine ? [h('small', { class: 'muted' }, `🧩 ${v.engine}`)] : [])));
  };
  visualSel.addEventListener('change', paintVisualCard);
  /* valor trocado por código (parte nova, modelo salvo): o select não dispara change */
  new MutationObserver(paintVisualCard).observe(visualSel, { attributes: true, childList: true });
  setTimeout(paintVisualCard, 0);
  const musicStyle = h('textarea', { id: 'np-music-style', rows: '2', placeholder: 'Opcional (clipes musicais). Ex.: lo-fi, chill, vinil, café, noturno, instrumental.' });
  const musicMode = h('select', { id: 'np-music-mode' }, ...[['instrumental', 'Instrumental'], ['song', 'Canção (com letra)']].map(([v, l]) => h('option', { value: v }, l))) as HTMLSelectElement;
  /* coletânea: o usuário estima a duração mínima e máxima (minutos) e o tamanho de cada faixa */
  const musMin = h('input', { id: 'np-music-min', type: 'number', min: '1', max: '240', step: '1', value: '30', class: 'num' }) as HTMLInputElement;
  const musMax = h('input', { id: 'np-music-max', type: 'number', min: '1', max: '240', step: '1', value: '60', class: 'num' }) as HTMLInputElement;
  const musTrack = h('input', { id: 'np-music-track', type: 'number', min: '60', max: '300', step: '10', value: '150', class: 'num' }) as HTMLInputElement;
  const musInfo = h('span', { class: 'muted', id: 'np-music-info' });
  const paintMusInfo = () => { const a = Number(musMin.value) || 1, b = Math.max(a, Number(musMax.value) || a), t = Math.min(300, Math.max(60, Number(musTrack.value) || 150)); const n = Math.max(1, Math.round(((a + b) / 2) * 60 / t)); musInfo.textContent = `≈ ${n} faixas de ${Math.round(((a + b) / 2) * 60 / n)} s (alvo ${Math.round((a + b) / 2)} min)`; };
  for (const x of [musMin, musMax, musTrack]) x.addEventListener('input', paintMusInfo);
  paintMusInfo();
  const waveform = h('select', { id: 'np-waveform' }, ...[['line', 'Onda: linha'], ['p2p', 'Onda: barras'], ['cline', 'Onda: preenchida'], ['dot', 'Onda: pontos'], ['bars', 'Espectro: barras'], ['peaks', 'Espectro: barras com picos'], ['mirror', 'Espectro: espelhado'], ['smooth', 'Espectro: curva suave'], ['dots', 'Espectro: pontos saltando'], ['circle', 'Espectro: círculo (centro)'], ['none', 'Sem visualizador']].map(([v, l]) => h('option', { value: v }, l))) as HTMLSelectElement;
  const waveColor = h('input', { id: 'np-waveform-color', type: 'color', value: '#00e5ff', title: 'Cor do visualizador' }) as HTMLInputElement;
  const perTrackLoop = h('input', { id: 'np-per-track-loop', type: 'checkbox', title: 'Cada música da coletânea ganha a sua cena em loop (senão, o mesmo loop para todas)' }) as HTMLInputElement;
  const aspect = h('select', { id: 'np-aspect' }, ...['9:16', '16:9', '1:1', '4:5'].map((a) => h('option', { value: a }, a))) as HTMLSelectElement;
  const dsec = h('input', { type: 'number', value: String(episode?.targetDurationSec ?? nextPart?.targetDurationSec ?? 60), min: '5', id: 'np-dur' }) as HTMLInputElement;
  const lang = h('select', { id: 'np-lang' }, ...LANGUAGES.map(([v, l]) => h('option', { value: v }, l))) as HTMLSelectElement;
  const quality = h('select', {}, ...['standard', 'depth', 'polished', 'verified', 'ultra'].map((q) => h('option', { value: q }, q))) as HTMLSelectElement;
  const npFreeEngine = freeEngineSelect('np-free-engine', '');
  const profile = h('select', {}, ...[['default', 'Padrão da rota'], ['local', '100% local'], ['commercial', 'Comercial primeiro'], ['cheap', 'Barato']].map(([v, l]) => h('option', { value: v! }, l))) as HTMLSelectElement;
  const cfg = (await guard(() => forge.getSettings())) ?? undefined;
  /* tempo máximo: valor padrão das Configurações; sem padrão configurado = "Sem limite" marcado (a produção roda até terminar) */
  const defMax = Math.max(0, Math.round(cfg?.defaults?.maxProductionMin ?? 0));
  const maxMin = h('input', { type: 'number', value: String(defMax || 60), min: '5', step: '5', id: 'np-maxmin', class: 'num' }) as HTMLInputElement;
  const noLimit = timeLimitToggle('np-nolimit', maxMin, defMax === 0);
  /* legendas da fala e ordem da produção: padrões das Configurações */
  const subsSel = subtitlesSelect('np-subs', cfg?.defaults?.subtitles ?? 'off');
  /* fonte e estilo da legenda escolhidos já na criação (o editor também permite trocar depois) */
  const subsFont = h('select', { id: 'np-subs-font', title: 'Fonte da legenda: vale na prévia e no .ass gravado no vídeo final' },
    ...SUBTITLE_FONTS.map((f) => h('option', { value: f.id }, f.label))) as HTMLSelectElement;
  const subsKind = h('select', { id: 'np-subs-kind', title: 'Estilo da legenda (o do canal/skill quando vazio)' },
    h('option', { value: '' }, 'estilo do canal/skill'), ...SUB_KINDS.map(([v, l]) => h('option', { value: v }, l))) as HTMLSelectElement;
  /* posição da legenda já na criação: 📱 Instagram = base do texto a ~21% da altura, acima da legenda e dos botões do Reels */
  const subsPos = h('select', { id: 'np-subs-pos', title: 'Posição da legenda no vídeo (📱 Instagram: na altura das legendas dos dramas curtos, fora da área dos botões do Reels)' },
    ...[['', 'embaixo (padrão)'], ['instagram', '📱 Instagram (altura dos dramas curtos)'], ['middle', 'no meio'], ['top', 'em cima']].map(([v, l]) => h('option', { value: v }, l))) as HTMLSelectElement;
  const paintSubs = () => { const off = subsSel.value === 'off'; subsFont.disabled = off; subsKind.disabled = off; subsPos.disabled = off; };
  subsSel.addEventListener('change', paintSubs); paintSubs();
  /* MARCA D'ÁGUA no projeto novo (o editor continua podendo mudar): texto da marca em cima do vídeo final */
  const wmOn = h('input', { type: 'checkbox', id: 'np-wm' }) as HTMLInputElement;
  const wmText = h('input', { id: 'np-wm-text', class: 'grow', placeholder: '@seucanal — texto da marca d\'água' }) as HTMLInputElement;
  const wmPos = h('select', { id: 'np-wm-pos', title: 'Onde a marca aparece' },
    ...[['br', 'canto inferior direito'], ['bl', 'canto inferior esquerdo'], ['tr', 'canto superior direito'], ['tl', 'canto superior esquerdo'], ['center', 'centro']].map(([v, l]) => h('option', { value: v }, l))) as HTMLSelectElement;
  const wmOpacity = h('input', { type: 'number', id: 'np-wm-opacity', min: '0.05', max: '1', step: '0.05', value: '0.6', title: 'Opacidade da marca (0,05 a 1)' }) as HTMLInputElement;
  const wmSize = h('input', { type: 'number', id: 'np-wm-size', min: '4', max: '60', step: '1', value: '12', title: 'Tamanho da marca em pontos' }) as HTMLInputElement;
  const wmRow = h('div', { class: 'row' }, h('label', { class: 'inline chk', title: 'Grava a marca d\'água (texto) em todo o vídeo final, como no editor' }, wmOn, '✒️ Marca d\'água'), wmText, wmPos, wmOpacity, wmSize);
  const paintWm = () => { wmText.disabled = !wmOn.checked; wmPos.disabled = !wmOn.checked; wmOpacity.disabled = !wmOn.checked; wmSize.disabled = !wmOn.checked; };
  wmOn.addEventListener('change', paintWm);
  paintWm();
  /* CATÁLOGO 11/2026: disclosure contínuo + perfil exato do gerador (um guia de família) + contrato de prompt */
  const discLabel = h('input', { id: 'np-disc-label', class: 'grow', value: '#publi — parceria paga' }) as HTMLInputElement;
  const discWhole = h('input', { type: 'checkbox', id: 'np-disc-whole', checked: true }) as HTMLInputElement;
  const genOn = h('input', { type: 'checkbox', id: 'np-gen-on' }) as HTMLInputElement;
  const genProvider = h('input', { id: 'np-gen-provider', placeholder: 'provider (minimax, byteplus…)' }) as HTMLInputElement;
  const genModel = h('input', { id: 'np-gen-model', class: 'grow', placeholder: 'ID EXATO do modelo — não use Fast/Pro/Mini/Developer' }) as HTMLInputElement;
  const selectNp = (id: string, items: Array<[string, string]>) => h('select', { id }, ...items.map(([v, l]) => h('option', { value: v }, l))) as HTMLSelectElement;
  const genFamily = selectNp('np-gen-family', [['01', '01 · Seedance'], ['02', '02 · MiniMax/Wan/HappyHorse'], ['03', '03 · Google/Veo'], ['04', '04 · Kling/Grok/Vidu/BACH']]);
  const genTask = selectNp('np-gen-task', [['i2v', 'i2v'], ['t2v', 't2v'], ['r2v', 'r2v'], ['first_last', 'first/last'], ['edit', 'edição']]);
  const genRes = selectNp('np-gen-res', [['1080p', '1080p'], ['720p', '720p'], ['4K', '4K']]);
  const genAudio = selectNp('np-gen-audio', [['post', 'montado na pós'], ['native', 'nativo do modelo'], ['guided', 'guiado']]);
  const genEvidence = selectNp('np-gen-evidence', [['provider', 'provider'], ['host', 'host'], ['marketplace', 'marketplace'], ['unknown', 'desconhecido']]);
  const genSecs = h('input', { id: 'np-gen-secs', type: 'number', min: '1', max: '30', value: '10', class: 'num' }) as HTMLInputElement;
  const genRefs = h('input', { id: 'np-gen-refs', class: 'grow', placeholder: 'papéis das refs: identity, wardrobe, location' }) as HTMLInputElement;
  const genNeg = h('input', { type: 'checkbox', id: 'np-gen-neg' }) as HTMLInputElement;
  const genRewrite = h('input', { type: 'checkbox', id: 'np-gen-rewrite' }) as HTMLInputElement;
  const fmtSel = selectNp('np-fmt', [['', 'sem contrato (padrão)'], ['microdrama', 'microdrama'], ['dramatizado', 'clipe dramatizado'], ['dossie', 'dossiê/relato'], ['trailer', 'concept trailer'], ['ugc', 'UGC demo'], ['musica', 'música funcional'], ['inserto', 'inserto visual']]);
  const catalogBox = h('div', { class: 'card' },
    h('div', { class: 'row' }, h('label', { class: 'inline chk', title: 'Obrigatório para publicar: visível do início ao fim (portaria 23/10/2026)' }, discWhole, '✓ visível o tempo todo'), discLabel),
    h('p', { class: 'muted small' }, 'Sem disclosure contínuo, o job com publicação não agenda. Campos por plataforma: is_aigc (TikTok Content), is_ai_generated (TikTok Business/Meta), GenAI no YouTube Music.'),
    h('div', { class: 'row' }, h('label', { class: 'inline chk' }, genOn, '🎯 Perfil exato do gerador'), genProvider, genModel),
    h('div', { class: 'row' }, genFamily, genTask, genRes, genAudio, genSecs, genEvidence),
    h('div', { class: 'row' }, genRefs, h('label', { class: 'inline chk' }, genNeg, 'campo negativo'), h('label', { class: 'inline chk' }, genRewrite, 'plataforma reescreve')),
    h('p', { class: 'muted small' }, 'Um gerador, um guia de família, um prompt: o app carrega SÓ o guia escolhido e valida ID exato, envelope, papéis das refs e áudio antes de gastar crédito.'),
    h('div', { class: 'row' }, h('label', {}, 'Contrato de prompt', fmtSel)));
  const audioFirstCb = h('input', { type: 'checkbox', id: 'np-audio-first' }) as HTMLInputElement; audioFirstCb.checked = cfg?.defaults?.audioFirst ?? true;
  const codeMusicCb = h('input', { type: 'checkbox', id: 'np-code-music' }) as HTMLInputElement;
  /* opções de drama/remix: trilha (padrão ligada), nome do personagem e efeitos nos momentos dramáticos (padrões da skill) */
  const musicOnCb = h('input', { type: 'checkbox', id: 'np-music-on' }) as HTMLInputElement; musicOnCb.checked = true;
  const nameCardsCb = h('input', { type: 'checkbox', id: 'np-name-cards' }) as HTMLInputElement;
  const dramaSfxCb = h('input', { type: 'checkbox', id: 'np-drama-sfx' }) as HTMLInputElement;
  const faceSheetsCb = h('input', { type: 'checkbox', id: 'np-face-sheets' }) as HTMLInputElement;
  const fightPiCb = h('input', { type: 'checkbox', id: 'np-fight-pi' }) as HTMLInputElement;
  /* storyboard depois do plano de cenas; com aprovação, a execução pausa até você aprovar */
  const storyCb = h('input', { type: 'checkbox', id: 'np-storyboard' }) as HTMLInputElement;
  const storyApproveCb = h('input', { type: 'checkbox', id: 'np-storyboard-approve' }) as HTMLInputElement;
  storyApproveCb.checked = true; storyApproveCb.disabled = true;
  const sketchMode = h('select', { id: 'np-storyboard-sketch', title: 'Com aprovação: o app gera opções por cena com a etapa de imagem da rota e você escolhe a melhor no storyboard' },
    ...[['', 'sem opções'], ['sketch', '✏️ esboço em traço'], ['frame', '🖼 quadro inicial'], ['both', '✏️ esboço + 🖼 quadro']].map(([v, l]) => h('option', { value: v }, l))) as HTMLSelectElement;
  const sketchCount = h('select', { id: 'np-storyboard-count' }, ...['1', '2', '3', '4'].map((v) => h('option', { value: v, ...(v === '2' ? { selected: true } : {}) }, `${v} opção(ões) por cena`))) as HTMLSelectElement;
  const paintSketch = () => { sketchMode.disabled = !storyCb.checked || !storyApproveCb.checked; sketchCount.disabled = sketchMode.disabled || !sketchMode.value; };
  storyCb.addEventListener('change', () => { storyApproveCb.disabled = !storyCb.checked; paintSketch(); });
  storyApproveCb.addEventListener('change', paintSketch); sketchMode.addEventListener('change', paintSketch); paintSketch();
  const h3SpeechCb = h('input', { type: 'checkbox', id: 'np-h3-speech' }) as HTMLInputElement;
  const h3ModeSel = h('select', { id: 'np-h3-mode', title: 'Dublagem: a narração é gerada por TTS com a voz clonada (OmniVoice, Fish Audio…) e o H3 só sincroniza os lábios com ela — a cena dura o tempo da fala. Clonagem: o próprio H3 gera a voz a partir da voz de referência (a cena dura o tempo estimado da fala).' },
    h('option', { value: 'dub' }, '🎙 dublagem (TTS + lábios)'), h('option', { value: 'clone' }, '🧬 clonagem (voz do H3 com referência)'), h('option', { value: 'internal' }, '🔊 áudio interno (voz do H3, sem referência)')) as HTMLSelectElement;
  h3ModeSel.disabled = true;
  h3SpeechCb.addEventListener('change', () => { h3ModeSel.disabled = !h3SpeechCb.checked; });

  /* ── 🖼 estilo a partir de uma imagem de referência ── */
  let styleRef: { file?: string; stylePrompt: string; avoid?: string; tags?: string[]; medium?: string; lighting?: string; palette?: string[]; by?: string; at?: string } | undefined;
  const styleBox = h('div', { class: 'card', id: 'np-style-ref' });
  const paintStyle = () => {
    const pickBtn = h('button', { class: 'small primary', onclick: () => void guard(async () => {
      pickBtn.setAttribute('disabled', ''); pickBtn.textContent = '⏳ lendo o estilo da imagem…';
      try { const r = await forge['styleExtract']() as typeof styleRef | null; if (r) { styleRef = r; toast('Estilo extraído da imagem'); } }
      finally { paintStyle(); }
    }) }, styleRef ? '↻ Outra imagem' : '🖼 Estilo de uma imagem') as HTMLButtonElement;
    if (!styleRef) { styleBox.replaceChildren(h('div', { class: 'row' }, h('strong', {}, '🖼 Estilo a partir de uma imagem'), h('span', { class: 'muted small' }, ' (opcional) — envie uma imagem: a IA descreve o estilo e o app mede a paleta; vale para todas as cenas e a thumbnail'), h('span', { class: 'sp' }), pickBtn)); return; }
    const sp = h('textarea', { rows: '3' }) as HTMLTextAreaElement; sp.value = styleRef.stylePrompt; sp.addEventListener('input', () => { styleRef!.stylePrompt = sp.value; });
    const av = h('input', { value: styleRef.avoid ?? '', placeholder: 'o que evitar' }) as HTMLInputElement; av.addEventListener('input', () => { styleRef!.avoid = av.value; });
    const sw = h('div', { class: 'row wrap' }, ...(styleRef.palette ?? []).map((x) => { const s0 = h('span', { class: 'np-pal-sw', title: x }); s0.style.background = x; return s0; }));
    const img = styleRef.file ? h('img', { class: 'np-style-img', src: forge.mediaUrl(styleRef.file), alt: '' }) : null;
    styleBox.replaceChildren(h('div', { class: 'row' }, h('strong', {}, '🖼 Estilo da imagem'), h('span', { class: 'muted small' }, [styleRef.medium, styleRef.lighting, styleRef.by && `por ${styleRef.by}`].filter(Boolean).join(' · ')), h('span', { class: 'sp' }), pickBtn,
      h('button', { class: 'small', onclick: () => { styleRef = undefined; paintStyle(); } }, '✕ Remover')),
      h('div', { class: 'row' }, img, h('div', { class: 'grow' }, h('label', {}, 'Estilo (vai em todas as cenas)', sp), h('label', {}, 'Evitar', av), sw,
        styleRef.tags?.length ? h('div', { class: 'muted small' }, styleRef.tags.map((t) => `#${t}`).join(' ')) : null)));
  };
  paintStyle();

  /* ── 👥 personagens da biblioteca (viram o elenco: folha como referência, aparência fixa e voz) ──
     Escolhidos aparecem como cartões; "Escolher" abre o painel com busca/filtros; "Biblioteca" abre a Biblioteca
     inteira num MODAL (criar/editar personagens, rigs, folhas) sem sair do Novo projeto — nada do formulário se perde. */
  const pickedChars = new Set<string>(episode?.characterIds ?? nextPart?.characterIds ?? []);
  const charVariants: Record<string, string> = { ...(episode?.variants ?? nextPart?.variants ?? {}) };
  const charsBox = h('div', { class: 'card', id: 'np-characters' });
  let charRows: CharRow[] = [];
  let repaintChars: () => void = () => {};
  const isCode = (c: CharRow) => c.kind === 'codigo' || !!c.code || !!c.models?.length || !!c.rig || !!c.byCode;
  const entLabel = (c: CharRow) => c.entity === 'location' ? '🏞 cenário' : c.entity === 'prop' ? '📦 objeto' : KIND_LABEL[c.kind] ?? '';
  const badges = (c: CharRow) => [
    (c.sheet || c.portrait) && h('span', { class: 'ch-badge ok' }, 'folha ✓'),
    (c.voice?.refAudio || c.voice?.apiVoice) && h('span', { class: 'ch-badge ok' }, 'voz ✓'),
    c.rig && h('span', { class: 'ch-badge ok', title: 'Rig articulado em camadas: anda, fala e gesticula nas cenas por código' }, '🦴 rig'),
    c.models?.length && h('span', { class: 'ch-badge ok', title: 'Modelo 3D para cenas por código' }, '🧊 3D'),
    (c.byCode || c.code) && !c.rig && h('span', { class: 'ch-badge' }, '💻 código'),
  ].filter((x): x is HTMLSpanElement => !!x);
  const thumb = (c: CharRow) => { const img = charImage(forge as never, c); return img ? h('img', { src: img, alt: '' }) : h('span', { class: 'chr-ph' }, c.name.slice(0, 1)); };
  const loadChars = async () => { charRows = ((await guard(() => forge.charactersList())) ?? []) as CharRow[]; for (const id of [...pickedChars]) if (!charRows.some((c) => c.id === id)) pickedChars.delete(id); };
  /* a Biblioteca inteira num modal (mesma tela da aba Biblioteca); ao fechar, a lista e os cartões são recarregados */
  const openLibraryModal = (onClose?: () => void) => {
    const body = h('div', { class: 'lib-modal-body' });
    let bg: HTMLElement;
    const close = () => void (async () => { bg.remove(); document.removeEventListener('keydown', onKey, true); await loadChars(); repaintChars(); onClose?.(); })();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.ff-dialog')) { e.stopPropagation(); close(); } };
    bg = h('div', { class: 'modal-bg lib-modal-bg', id: 'np-library-modal' },
      h('div', { class: 'modal lib-modal' },
        h('div', { class: 'row lib-modal-head' }, h('strong', { class: 'grow' }, '📚 Biblioteca'), h('span', { class: 'muted small' }, 'crie ou edite aqui — o Novo projeto continua como está'), h('button', { class: 'primary', id: 'np-library-close', onclick: close }, 'Concluir')),
        body));
    document.addEventListener('keydown', onKey, true);
    document.body.append(bg);
    void renderCharactersPage({ forge: forge as unknown as CharactersCtx['forge'], toast, main: body, guard, openEpisode: (ep) => { close(); openEpisodeInNew(ep as never); } });
  };
  const openPanel = () => {
    let filter: 'all' | 'character' | 'location' | 'prop' = 'all';
    let mode: 'all' | 'image' | 'code' = 'all';
    let onlyPicked = false;
    let term = '';
    const grid = h('div', { class: 'np-lib-grid' });
    const count = h('span', { class: 'muted small' });
    const missSlot = h('div', {});
    const paintMiss = () => missSlot.replaceChildren(...[missingImagesBar({ forge: forge as unknown as CharactersCtx['forge'], guard, toast }, charRows, () => void loadChars().then(() => { paintMiss(); paintPanel(); }))].filter((x): x is HTMLElement => !!x));
    const paintPanel = () => {
      count.textContent = `${pickedChars.size} escolhido(s)`;
      const list = charRows.filter((c) => (filter === 'all' || (c.entity ?? 'character') === filter) && (mode === 'all' || (mode === 'code' ? isCode(c) : !isCode(c)))
        && (!onlyPicked || pickedChars.has(c.id)) && (!term || `${c.name} ${c.look} ${(c.tags ?? []).join(' ')}`.toLowerCase().includes(term)));
      grid.replaceChildren(...(list.length ? list.map((ch) => {
        const card = h('button', { class: `np-lib-card${pickedChars.has(ch.id) ? ' on' : ''}`, 'data-pick-char': ch.id, title: `${ch.look}${ch.voice?.description ? ` · voz: ${ch.voice.description}` : ''}`, onclick: () => {
          if (pickedChars.has(ch.id)) pickedChars.delete(ch.id); else pickedChars.add(ch.id);
          card.classList.toggle('on', pickedChars.has(ch.id)); count.textContent = `${pickedChars.size} escolhido(s)`;
        } }, h('span', { class: 'np-lib-check' }, '✓'), thumb(ch), h('strong', {}, ch.name), h('small', { class: 'muted' }, entLabel(ch)), h('div', { class: 'ch-badges' }, ...badges(ch)));
        return card;
      }) : [h('div', { class: 'muted small' }, charRows.length ? 'Nada com esse filtro.' : 'A Biblioteca está vazia — clique em “＋ Criar na Biblioteca”.')]));
    };
    const tabBtns = ([['all', 'Tudo'], ['character', '👥 Personagens'], ['location', '🏞 Cenários'], ['prop', '📦 Objetos']] as const).map(([k, l]) =>
      h('button', { class: `lib-tab${filter === k ? ' on' : ''}`, onclick: () => { filter = k; for (const [i, b] of tabBtns.entries()) b.classList.toggle('on', i === ['all', 'character', 'location', 'prop'].indexOf(k)); paintPanel(); } }, l));
    const modeBtns = ([['all', 'Todas as origens'], ['image', 'Por imagem'], ['code', 'Por código / 3D']] as const).map(([k, l]) =>
      h('button', { class: `small${mode === k ? ' primary' : ''}`, onclick: () => { mode = k; for (const [i, b] of modeBtns.entries()) b.classList.toggle('primary', i === ['all', 'image', 'code'].indexOf(k)); paintPanel(); } }, l));
    const pickedOnly = h('input', { type: 'checkbox' }) as HTMLInputElement;
    pickedOnly.addEventListener('change', () => { onlyPicked = pickedOnly.checked; paintPanel(); });
    const q = h('input', { placeholder: 'Buscar por nome, aparência ou etiqueta', class: 'grow', oninput: () => { term = q.value.toLowerCase(); paintPanel(); } }) as HTMLInputElement;
    let bg: HTMLElement;
    const close = () => { bg.remove(); repaintChars(); };
    bg = h('div', { class: 'modal-bg', id: 'np-char-panel-modal', onclick: (e) => { if (e.target === bg) close(); } },
      h('div', { class: 'modal np-lib-modal' },
        h('div', { class: 'row' }, h('h3', { class: 'grow' }, '📚 Escolher da Biblioteca'),
          h('button', { class: 'small', id: 'np-lib-create', title: 'Abre a Biblioteca por cima (criar ou editar personagens, cenários, objetos, rigs); ao concluir, volta aqui', onclick: () => openLibraryModal(() => { paintMiss(); paintPanel(); }) }, '＋ Criar na Biblioteca'),
          h('button', { onclick: close }, '✕')),
        h('p', { class: 'muted small' }, 'Clique para escolher. Os escolhidos entram no projeto com folha/aparência fixa, voz, rig articulado e modelos 3D — e economizam tokens porque o app reutiliza o que já existe.'),
        missSlot,
        h('div', { class: 'lib-tabs' }, ...tabBtns), h('div', { class: 'row wrap' }, ...modeBtns, h('label', { class: 'np-only-picked' }, pickedOnly, 'só os escolhidos')), q,
        grid,
        h('div', { class: 'row actions' }, count, h('span', { class: 'sp' }),
          h('button', { class: 'small', onclick: () => { pickedChars.clear(); paintPanel(); } }, 'Limpar'),
          h('button', { class: 'primary', onclick: close }, 'Concluir'))));
    document.body.append(bg);
    paintMiss();
    paintPanel();
    q.focus();
  };
  const paintChars = () => {
    const picked = charRows.filter((c) => pickedChars.has(c.id));
    const card = (ch: CharRow) => {
      const v = charVariants[ch.id];
      return h('div', { class: 'np-pick-card', 'data-picked': ch.id, title: ch.look }, thumb(ch),
        h('div', { class: 'grow' }, h('strong', {}, ch.name), h('div', { class: 'muted small' }, entLabel(ch), v ? ` · variação: ${v}` : ''), h('div', { class: 'ch-badges' }, ...badges(ch))),
        h('button', { class: 'small', title: 'Tirar do projeto', onclick: () => { pickedChars.delete(ch.id); paintChars(); } }, '✕'));
    };
    const group = (e: string, title: string) => { const g = picked.filter((x) => (x.entity ?? 'character') === e); return g.length ? h('div', { class: 'np-pick-group' }, h('div', { class: 'muted small' }, title), h('div', { class: 'np-pick-cards' }, ...g.map(card))) : null; };
    charsBox.replaceChildren(...([
      h('div', { class: 'row' }, h('strong', {}, '📚 Elenco, cenários e objetos'),
        h('span', { class: 'muted small' }, charRows.length ? ` ${pickedChars.size} de ${charRows.length} escolhido(s) — folha, aparência fixa, voz, rig e 3D em todas as cenas` : ' a Biblioteca está vazia'), h('span', { class: 'sp' }),
        h('button', { class: 'small primary', id: 'np-char-panel', title: 'Painel com busca e filtros para escolher personagens, cenários e objetos', onclick: openPanel }, '🔎 Escolher'),
        h('button', { class: 'small', id: 'np-library-open', title: 'Abre a Biblioteca num modal (criar/editar sem sair do Novo projeto)', onclick: () => openLibraryModal() }, '📚 Biblioteca')),
      picked.length ? null : h('div', { class: 'muted small np-pick-empty' }, charRows.length ? 'Nenhum escolhido — o vídeo cria o elenco sozinho. Clique em “Escolher” para usar personagens, cenários e objetos fixos.' : 'Crie personagens, cenários e objetos em “Biblioteca” — eles ficam para todos os projetos.'),
      group('character', '👥 Personagens'), group('location', '🏞 Cenários'), group('prop', '📦 Objetos'),
    ] as Array<HTMLElement | null>).filter((x): x is HTMLElement => !!x));
  };
  repaintChars = paintChars;
  paintChars();
  void loadChars().then(paintChars);

  /* ── 🧠 misturar skills (percentual de tempo de cada uma) ── */
  const mixRows: Array<{ skill: HTMLSelectElement; pct: HTMLInputElement }> = [];
  const mixMode = h('select', { id: 'np-mix-mode' }, h('option', { value: 'blocks' }, 'Sequencial (o % da 1ª, depois o % da 2ª…)'), h('option', { value: 'best' }, 'Mesclada (a skill mais adequada a cada cena, nos percentuais)'), h('option', { value: 'interleave' }, 'Intercaladas (alternando pela cota)')) as HTMLSelectElement;
  const mainPct = h('input', { type: 'number', min: '5', max: '95', step: '5', value: '60', class: 'num', id: 'np-mix-main' }) as HTMLInputElement;
  const mixList = h('div', { class: 'np-mix-list' });
  const mixSum = h('span', { class: 'muted small' });
  const paintMixSum = () => { const t = Number(mainPct.value || 0) + mixRows.reduce((a, r) => a + Number(r.pct.value || 0), 0); mixSum.textContent = mixRows.length ? `soma ${t}% ${t === 100 ? '✓' : '(o app ajusta para 100%)'}` : ''; };
  mainPct.addEventListener('input', paintMixSum);
  const addMix = () => {
    if (mixRows.length >= 3) return;
    const sel = h('select', {}, ...skills.filter((k) => k.id !== skill.value).map((k) => h('option', { value: k.id }, withIcon(skillIcon(k), k.name)))) as HTMLSelectElement;
    const pct = h('input', { type: 'number', min: '5', max: '95', step: '5', value: String(Math.max(5, 100 - Number(mainPct.value || 60) - mixRows.reduce((a, r) => a + Number(r.pct.value || 0), 0))), class: 'num' }) as HTMLInputElement;
    pct.addEventListener('input', paintMixSum);
    const row = { skill: sel, pct };
    mixRows.push(row);
    const el = h('div', { class: 'row' }, sel, pct, h('span', {}, '%'), h('button', { class: 'small', onclick: () => { mixRows.splice(mixRows.indexOf(row), 1); el.remove(); paintMixSum(); } }, '✕'));
    mixList.append(el); paintMixSum();
  };
  const mixBox = h('details', { class: 'card', id: 'np-mix' },
    h('summary', {}, h('strong', {}, '🧠 Misturar skills'), h('span', { class: 'muted small' }, ' (opcional) — várias skills no mesmo vídeo, com o percentual de tempo de cada uma')),
    (() => {
      const light = h('div', { class: 'muted small', id: 'np-mix-light' });
      const paintLight = () => {
        if (!mixRows.length) { light.replaceChildren(); return; }
        const picked = [skill.value, ...mixRows.map((r) => r.skill.value)].map((id) => skills.find((k) => k.id === id)).filter(Boolean) as Skill[];
        const rep = checkSkillMix(picked as never);
        const secs = Math.max(1, Number(dsec.value) || 60);
        const shares = [Number(mainPct.value) || 60, ...mixRows.map((r) => Number(r.pct.value) || 0)];
        const LABEL: Record<'green' | 'yellow' | 'red', string> = { green: '🟢 compatível', yellow: '🟡 só com audioOverride por cena', red: '🔴 incompatível — o vídeo troca de língua no meio' };
        light.replaceChildren(
          h('strong', {}, `Semáforo: ${LABEL[rep.level]} · famílias ${rep.families.join(' + ')}`),
          h('div', {}, picked.map((s, i) => `${s.name}: ~${Math.round(secs * (shares[i] ?? 0) / 100)} s`).join(' · ')),
          ...rep.issues.map((x: string) => h('div', {}, `• ${x}`)),
          ...(rep.requiredSteps.length ? [h('div', { class: 'muted' }, `Etapas exigidas por todas: ${rep.requiredSteps.join(', ')}`)] : []),
          (() => {
            const cand = routesForMix(meta.routes, rep.requiredSteps)[0];
            if (!cand) return h('div', { class: 'muted' }, 'Nenhuma rota existente produz todas as etapas exigidas pela mistura.');
            return h('div', {}, 'Rota sugerida para A+B: ', h('strong', {}, cand.name), ' ',
              h('button', { class: 'small', title: 'Usar esta rota no projeto', onclick: () => { route.value = cand.id; route.dispatchEvent(new Event('change', { bubbles: true })); } }, 'Usar'));
          })(),
        );
      };
      mainPct.addEventListener('input', paintLight); dsec.addEventListener('input', paintLight); mixList.addEventListener('change', paintLight);
      return light;
    })(),
    h('div', { class: 'muted small' }, 'A skill escolhida acima é a PRINCIPAL: ela define o roteiro, a voz, a trilha e as legendas. As outras entram em cenas próprias pela cota de tempo — o app confere a divisão depois do plano de cenas e o storyboard mostra a skill de cada cena. A rota precisa produzir os tipos de cena de todas (o app avisa se não).'),
    h('div', { class: 'row' }, h('label', {}, 'Skill principal (%)', mainPct), h('label', {}, 'Distribuição', mixMode), mixSum),
    mixList, h('button', { class: 'small', onclick: () => addMix() }, '＋ Adicionar skill'));

  /* ── 🎨 paleta do vídeo e da thumbnail (vence a do canal e a do formato) ── */
  const palOn = h('input', { type: 'checkbox', id: 'np-palette-on' }) as HTMLInputElement;
  const palVideo = paletteBox('🎬 Vídeo (cenas, texto, legendas)', PRESETS[0]![1]);
  const palThumb = paletteBox('🖼 Thumbnail', PRESETS[0]![1]);
  const palBody = h('div', { class: 'np-pal-body' });
  const presetRow = h('div', { class: 'row wrap' }, h('span', { class: 'muted small' }, 'Prontas:'), ...PRESETS.map(([n, p]) => {
    const sw = h('span', { class: 'np-pal-sw' }); sw.style.background = `linear-gradient(90deg, ${p.background} 0 50%, ${p.accent} 50% 75%, ${p.secondary} 75%)`;
    return h('button', { class: 'small', title: `${p.background} · ${p.text} · ${p.accent}`, onclick: () => { palVideo.set(p); palThumb.set(p); palOn.checked = true; palBody.hidden = false; } }, sw, n);
  }), h('button', { class: 'small', title: 'Copia as paletas do canal de destino (aba Canais → Identidade visual)', onclick: () => void guard(async () => {
    if (!chSel.value) { toast('Escolha o canal de destino primeiro', true); return; }
    const st = (await forge.channelsGet()) as { list: Array<{ id: string; identity?: { palettes?: { video?: Pal; thumbnail?: Pal } } }> };
    const ident = st.list.find((x) => x.id === chSel.value)?.identity?.palettes;
    if (!ident?.video && !ident?.thumbnail) { toast('Esse canal ainda não tem paleta (aba Canais → Identidade visual)', true); return; }
    if (ident.video) palVideo.set(ident.video); if (ident.thumbnail ?? ident.video) palThumb.set((ident.thumbnail ?? ident.video)!);
    palOn.checked = true; palBody.hidden = false; toast('Paleta do canal copiada');
  }) }, '📺 Copiar do canal'));
  palBody.append(presetRow, h('div', { class: 'ch-pals' }, palVideo.el, palThumb.el));
  palBody.hidden = true;
  palOn.addEventListener('change', () => { palBody.hidden = !palOn.checked; });
  const paletteCard = h('div', { class: 'card', id: 'np-palette' },
    h('label', { class: 'inline chk', title: 'As cores entram nas cenas (imagem, vídeo, código), no texto na tela, nas cores da legenda e na thumbnail — e vencem a paleta do canal e a do formato' }, palOn, h('strong', {}, '🎨 Definir a paleta deste vídeo e da thumbnail')),
    palBody);
  const defConc = Math.max(1, Math.min(8, Math.round(cfg?.defaults?.sceneConcurrency ?? 3)));
  const conc = h('input', { type: 'number', value: String(defConc), min: '1', max: '8', id: 'np-conc', class: 'num' }) as HTMLInputElement;
  /* reservas de harness deste projeto: começa com as das Configurações; vazio = padrão */
  let npFallback: string[] = [...(cfg?.harnessFallback ?? [])];
  let npNoFallback = !!cfg?.noFallback;
  const npFallbackBox = fallbackChips('np-fallback', npFallback, (next) => { npFallback = next; }, cfg ? Object.keys(cfg.harnesses) : undefined,
    { value: npNoFallback, onChange: (v) => { npNoFallback = v; } });
  const info = h('div', { class: 'card skillinfo', id: 'np-skill-info' });
  /* dobra de nicho escolhida (vem de "Obter vídeos" → canal clonado) */
  const foldBox = h('div', { class: 'card', id: 'np-fold-box' });
  const paintFold = () => {
    foldBox.style.display = formFold ? '' : 'none';
    foldBox.replaceChildren(...(formFold ? [
      h('div', { class: 'row' }, h('span', { class: 'tag done' }, '🧬 Dobra de nicho'), h('strong', { class: 'grow' }, formFold.name),
        h('button', { class: 'small', title: 'Tirar a dobra deste projeto', id: 'np-fold-clear', onclick: () => { formFold = undefined; paintFold(); } }, '✕')),
      formFold.angle ? h('div', { class: 'muted small' }, `Ângulo: ${formFold.angle}`) : null,
      h('div', { class: 'muted small' }, 'O projeto fica ligado a esta dobra (aparece nas métricas da dobra) e a skill recebe o bloco da dobra nas diretrizes.'),
    ].filter((x) => !!x) as HTMLElement[] : []));
  };
  paintFold();

  // arquivos de referência (opcionais)
  let refScript: string | undefined, refVideo: string | undefined;
  const fileChip = (get: () => string | undefined, clear: () => void, repaint: () => void) => {
    const f = get(); return f ? h('span', { class: 'tag done', title: f }, '🗎 ' + basename(f), h('button', { class: 'x', title: 'Remover', onclick: () => { clear(); repaint(); } }, '×')) : h('span', { class: 'muted' }, 'nenhum arquivo');
  };
  /* título escolhido nas sugestões (estrutura do canal/vídeo de referência) */
  let titlePick: TitlePick | undefined;
  const titleBox = h('div', { id: 'np-title-model' });
  const paintTitle = () => titleBox.replaceChildren(...(titlePick ? [h('div', { class: 'row' }, h('span', { class: 'tag done' }, `💡 título no padrão de ${titlePick.source}`),
    titlePick.thumbText ? h('span', { class: 'chip' }, `thumb: "${titlePick.thumbText}"`) : null, h('span', { class: 'muted small grow' }, titlePick.pattern.slice(0, 160)),
    h('button', { class: 'small', title: 'Tirar o modelo de título', onclick: () => { titlePick = undefined; paintTitle(); } }, '✕'))] : []));
  const scriptBox = h('span', {}), videoBox = h('span', {});
  const scriptUse = h('input', { type: 'checkbox', id: 'np-ref-script-use' }) as HTMLInputElement;
  const paintRefs = () => {
    scriptBox.replaceChildren(fileChip(() => refScript, () => { refScript = undefined; }, paintRefs));
    videoBox.replaceChildren(fileChip(() => refVideo, () => { refVideo = undefined; }, paintRefs));
  };
  paintRefs();
  const pickScript = h('button', { id: 'np-ref-script', onclick: () => void guard(async () => {
    const f = await forge.openFile({ title: 'Roteiro de referência', filters: [{ name: 'Texto, legenda, áudio ou vídeo', extensions: ['txt', 'md', 'srt', 'vtt', 'json', 'mp4', 'mov', 'mkv', 'webm', 'mp3', 'wav', 'm4a', 'ogg'] }] });
    if (f) { refScript = f; paintRefs(); }
  }) }, 'Escolher arquivo…');
  /* remix (skill Remix de vídeo): o que muda em relação ao vídeo de referência */
  const remixModeSel = h('select', { id: 'np-remix-mode', title: 'Só para a skill Remix de vídeo' },
    h('option', { value: 'same' }, 'Remix: mesma história e mesmas falas'),
    h('option', { value: 'new-lines' }, 'Remix: mesma história, falas novas'),
    h('option', { value: 'new-story' }, 'Remix: nova história, mesma forma (molde)')) as HTMLSelectElement;
  /* remix: SEMELHANÇA com o original (100 % = o mais próximo; 0 % = o mais criativo) */
  const simLabel = (v: number) => v >= 85 ? 'muito próximo' : v >= 60 ? 'próximo' : v >= 35 ? 'equilibrado' : v >= 15 ? 'livre' : 'máxima criatividade';
  const remixSim = h('input', { id: 'np-remix-sim', type: 'range', min: '0', max: '100', step: '5', value: '85', class: 'grow',
    title: 'Semelhança com o vídeo original: 100% = o mais próximo (mesmo enquadramento, luz, ambiente, ações); 0% = o mais criativo possível' }) as HTMLInputElement;
  const remixSimOut = h('span', { id: 'np-remix-sim-val', class: 'chip' }, `85% · ${simLabel(85)}`);
  remixSim.addEventListener('input', () => { remixSimOut.textContent = `${remixSim.value}% · ${simLabel(Number(remixSim.value))}`; });
  const remixSimRow = h('div', { class: 'row', title: 'Só para a skill Remix de vídeo' },
    h('span', { class: 'muted small' }, 'Semelhança: 0% criativo'), remixSim, h('span', { class: 'muted small' }, '100% original'), remixSimOut);
  /* clonar vídeo: motor escolhido no projeto */
  const cloneEngineSel = h('select', { id: 'np-clone-engine', title: 'Só para a skill Clonar vídeo' },
    h('option', { value: 'h3swap' }, 'Clonar: MiniMax H3 Character Swap (padrão)'),
    h('option', { value: 'viggle' }, 'Clonar: Viggle 2 no Wan2GP (troca um ou mais personagens de uma vez; até ~12 s)'),
    h('option', { value: 'h3' }, 'Clonar: MiniMax H3 vídeo-para-vídeo'),
    h('option', { value: 'guru' }, 'Clonar: Guru Motion Control (Kling, ilimitado, sem GPU)'),
    h('option', { value: 'guruh3' }, 'Clonar: Guru Motion + troca no MiniMax H3 (Wan2GP)'), h('option', { value: 'h3wan' }, 'Clonar: só MiniMax H3 (troca no Wan2GP, sem Guru)'), h('option', { value: 'h3trechos' }, 'Clonar: MiniMax H3 Ref2VA UltraFrame em trechos de 5 s (Wan2GP, vários personagens)'), h('option', { value: 'h3pika' }, 'Clonar: MiniMax H3 + Pika H3 Flex em trechos de 5 s (Wan2GP, 6 passos, mais rápido)'), h('option', { value: 'h3cont' }, 'Clonar: MiniMax H3 troca contínua (Singularity V2 + Character Swap v1.5, 4 passos, vários personagens)')) as HTMLSelectElement;
  const pickVideo = h('button', { id: 'np-ref-video', onclick: () => void guard(async () => {
    const f = await forge.openFile({ title: 'Vídeo de referência', filters: [{ name: 'Vídeo', extensions: ['mp4', 'mov', 'mkv', 'webm', 'avi', 'm4v', 'gif'] }] });
    if (f) { refVideo = f; paintRefs(); }
  }) }, 'Escolher arquivo…');
  /* ou o LINK do vídeo (YouTube, TikTok, Instagram…): o app baixa e usa como referência do remix/clone */
  const refVidUrl = h('input', { id: 'np-ref-url', type: 'url', placeholder: 'ou cole o link do vídeo (YouTube, TikTok, Instagram…)', class: 'grow' }) as HTMLInputElement;
  const getUrl = h('button', { id: 'np-ref-url-get', title: 'Baixa o vídeo do link (yt-dlp) e usa como vídeo de referência', onclick: () => void guard(async () => {
    const u = refVidUrl.value.trim(); if (!u) throw new Error('Cole o link do vídeo.');
    getUrl.setAttribute('disabled', 'true'); getUrl.textContent = '⏳ Baixando…';
    try { refVideo = await forge.refVideoDownload(u); paintRefs(); toast('Vídeo baixado — é a referência do remix'); refVidUrl.value = ''; }
    finally { getUrl.removeAttribute('disabled'); getUrl.textContent = '⬇ Baixar'; }
  }) }, '⬇ Baixar');
  /* arquivos do usuário: copiados para o projeto ao criar */
  const attachFiles: string[] = [];
  const attachBox = h('span', { class: 'row wrap', id: 'np-attach-list' });
  const paintAttach = () => attachBox.replaceChildren(...(attachFiles.length ? attachFiles.map((f, i) => h('span', { class: 'tag done', title: f }, '📎 ' + basename(f),
    h('button', { class: 'x', title: 'Remover', onclick: () => { attachFiles.splice(i, 1); paintAttach(); } }, '×'))) : [h('span', { class: 'muted' }, 'nenhum arquivo')]));
  paintAttach();
  const addAttach = (mode: 'files' | 'folder') => void guard(async () => { for (const f of await forge.attachPick(mode)) if (!attachFiles.includes(f)) attachFiles.push(f); paintAttach(); });
  /* arrastar e soltar arquivos direto no prompt do novo projeto (vídeos do tutorial, imagens, áudios, textos) */
  idea.title = 'Você pode arrastar arquivos para cá (ou usar "Arquivos…" abaixo)';
  idea.addEventListener('dragover', (e) => { e.preventDefault(); idea.classList.add('drop'); });
  idea.addEventListener('dragleave', () => idea.classList.remove('drop'));
  idea.addEventListener('drop', (e) => {
    e.preventDefault(); idea.classList.remove('drop');
    const pick = (forge as unknown as { pathForFile?: (f: File) => string }).pathForFile;
    const paths = Array.from(e.dataTransfer?.files ?? []).map((f) => (pick ? pick(f) : '')).filter((p): p is string => !!p);
    for (const p of paths) if (!attachFiles.includes(p)) attachFiles.push(p);
    if (paths.length) { paintAttach(); toast(`${paths.length} arquivo(s) anexado(s) ao projeto`); }
  });
  const pickAttachFiles = h('button', { id: 'np-attach-files', onclick: () => addAttach('files') }, 'Arquivos…');
  const pickAttachFolder = h('button', { id: 'np-attach-folder', onclick: () => addAttach('folder') }, 'Pasta…');

  // template de thumbnail (modal visual)
  let thumbId = '';
  const thumbBox = h('div', { class: 'thumbpick', id: 'np-thumb' });
  const paintThumb = () => {
    const all: ThumbnailTemplate[] = [...(meta.thumbnails ?? []), ...THUMB_DESIGN_TEMPLATES];
    const t = all.find((x) => x.id === thumbId) ?? all[0];
    thumbBox.replaceChildren(t ? (t.preview ? h('img', { class: 'tsketch', src: forge.mediaUrl(t.preview), alt: '', onerror: (e: Event) => { (e.currentTarget as HTMLElement).replaceWith(t.design ? thumbPreview(t.design, { w: 1280, h: 720, text: 'TEXTO DA THUMB' }, 160) : thumbSketch(layoutOf(t))); } }) : t.design ? thumbPreview(t.design, { w: 1280, h: 720, text: 'TEXTO DA THUMB' }, 160) : thumbSketch(layoutOf(t))) : h('span', { class: 'muted' }, 'sem templates'),
      h('div', {}, h('strong', {}, t ? t.name : '—'), h('div', { class: 'muted' }, thumbFrom())),
      h('button', { id: 'np-thumb-open', onclick: () => void openThumbModal(thumbId || t?.id || '', async (id) => { thumbId = id; thumbManual = true; thumbMode = 'template'; meta.thumbnails = (await forge.meta()).thumbnails; paintThumb(); paintThumbSrc(); }) }, 'Escolher, criar ou modelar…'));
  };

  /* ── 🏷 TÍTULO E THUMBNAIL: o que decide o clique ──
     título com nota ao vivo (6 checagens, sem IA), texto da thumbnail e de onde vem a thumbnail:
     o modelo do canal de destino (padrão), outro modelo, ou uma REFERÊNCIA (imagem ou link de vídeo) */
  let thumbManual = false;
  let thumbMode: 'channel' | 'template' | 'ref' = 'channel';
  let thumbRefFile: string | undefined;
  let chList: Array<{ id: string; name: string; thumbnailTemplate?: string }> = [];
  const chOf = () => chList.find((x) => x.id === chSel.value);
  const tplName = (id?: string) => [...(meta.thumbnails ?? []), ...THUMB_DESIGN_TEMPLATES].find((x) => x.id === id)?.name;
  function thumbFrom(): string {
    const ch = chOf();
    if (thumbMode === 'ref') return '🔗 a referência vence: este modelo só desenha o texto por cima';
    if (!thumbManual && ch?.thumbnailTemplate && thumbId === ch.thumbnailTemplate) return `📺 modelo do canal "${ch.name}"`;
    return thumbId ? 'escolhido por você' : '(padrão: o do canal ou o da skill)';
  }
  const thumbText = h('input', { id: 'np-thumb-text', maxlength: '40', placeholder: 'Texto da thumbnail — até 3 palavras (vazio: o SEO escolhe)' }) as HTMLInputElement;
  const refUrl = h('input', { id: 'np-thumb-ref-url', class: 'grow', placeholder: 'Link de um vídeo (YouTube) ou de uma imagem/página…' }) as HTMLInputElement;
  const refNote = h('input', { id: 'np-thumb-ref-note', class: 'grow', placeholder: 'O que manter da referência (opcional): ex. rosto à direita, texto amarelo…' }) as HTMLInputElement;
  const refFileBox = h('span', {});
  const paintRefFile = () => refFileBox.replaceChildren(thumbRefFile
    ? h('span', { class: 'tag done', title: thumbRefFile }, '🖼 ' + basename(thumbRefFile), h('button', { class: 'x', title: 'Remover', onclick: () => { thumbRefFile = undefined; paintRefFile(); } }, '×'))
    : h('span', { class: 'muted small' }, 'nenhuma imagem'));
  paintRefFile();
  const refPick = h('button', { class: 'small', id: 'np-thumb-ref-file', onclick: () => void guard(async () => {
    const f = await forge.openFile({ title: 'Thumbnail de referência', filters: [{ name: 'Imagem', extensions: ['jpg', 'jpeg', 'png', 'webp'] }] });
    if (f) { thumbRefFile = f; refUrl.value = ''; paintRefFile(); }
  }) }, 'Imagem…');
  const refBox = h('div', { class: 'np-thumbref', id: 'np-thumb-ref' },
    h('div', { class: 'row' }, refPick, refFileBox, h('span', { class: 'muted small' }, 'ou'), refUrl),
    h('div', { class: 'row' }, refNote),
    h('div', { class: 'muted small' }, 'A imagem (ou a thumbnail do vídeo do link) vai junto para o projeto; a paleta é medida e a thumbnail segue a composição, o texto e o contraste dela — sem copiar texto, logo ou rosto.'));
  const srcSeg = h('div', { class: 'seg', id: 'np-thumb-src' });
  const paintThumbSrc = () => {
    const ch = chOf();
    srcSeg.replaceChildren(...([['channel', ch?.thumbnailTemplate ? `📺 Do canal (${tplName(ch.thumbnailTemplate) ?? ch.thumbnailTemplate})` : '📺 Do canal'], ['template', '🖼 Outro modelo'], ['ref', '🔗 Referência (imagem ou link)']] as Array<[typeof thumbMode, string]>).map(([k, l]) =>
      h('button', { class: thumbMode === k ? 'on' : '', 'data-thumb-src': k, disabled: k === 'channel' && !ch?.thumbnailTemplate,
        title: k === 'channel' && !ch ? 'Escolha o canal de destino' : k === 'channel' && !ch?.thumbnailTemplate ? 'O canal não tem modelo de thumbnail (Canais e perfis → 🖼 Modelo de thumbnail)' : '',
        onclick: () => { thumbMode = k; if (k === 'channel' && ch?.thumbnailTemplate) { thumbId = ch.thumbnailTemplate; thumbManual = false; } paintThumb(); paintThumbSrc(); } }, l)));
    refBox.hidden = thumbMode !== 'ref';
  };
  /* canal de destino → modelo de thumbnail do canal (se o usuário não escolheu outro) */
  const applyChannelThumb = () => {
    const ch = chOf();
    if (!thumbManual && thumbMode !== 'ref') { thumbId = ch?.thumbnailTemplate ?? ''; thumbMode = ch?.thumbnailTemplate ? 'channel' : thumbMode === 'channel' ? 'template' : thumbMode; }
    paintThumb(); paintThumbSrc();
  };
  chSel.addEventListener('change', applyChannelThumb);
  void (xapi()['channelsGet']!() as Promise<{ list?: Array<{ id: string; name: string; thumbnailTemplate?: string }> }>).then((st) => { chList = st.list ?? []; applyChannelThumb(); }).catch(() => {});
  /* nota do título ao vivo */
  const titleScore = h('div', { class: 'np-tscore', id: 'np-title-score' });
  let tsSeq = 0, tsTimer: ReturnType<typeof setTimeout> | undefined;
  const paintTitleScore = () => {
    if (tsTimer) clearTimeout(tsTimer);
    tsTimer = setTimeout(() => void (async () => {
      const seq = ++tsSeq;
      const title = (name as HTMLInputElement).value.trim();
      if (!title) { titleScore.replaceChildren(h('span', { class: 'muted small' }, 'Escreva o título para ver a nota (tamanho, gancho, palavra-chave, promessa, texto da thumbnail).')); return; }
      const r = (await guard(() => xapi()['titlesScore']!({ title, thumbText: thumbText.value.trim() || titlePick?.thumbText || undefined, promise: (idea as HTMLTextAreaElement).value.slice(0, 800) || undefined }))) as
        { total: number; verdict: 'aprovado' | 'revisar' | 'reprovado'; checks: Array<{ label: string; ok: boolean; detail: string; applicable?: boolean }> } | undefined;
      if (seq !== tsSeq || !r) return;
      titleScore.replaceChildren(
        h('span', { class: `np-tscore-n ${r.verdict}`, title: 'Nota do título (0–100): mede, não opina' }, String(Math.round(r.total))),
        h('div', { class: 'grow' }, h('strong', {}, r.verdict === 'aprovado' ? '✓ Título forte' : r.verdict === 'revisar' ? '⚠ Dá para melhorar' : '✗ Título fraco'),
          h('div', { class: 'np-tchecks' }, ...r.checks.filter((x) => x.applicable !== false).map((x) => h('span', { class: `chip${x.ok ? ' on' : ''}`, title: x.detail }, `${x.ok ? '✓' : '✗'} ${x.label}`)))),
        h('button', { class: 'small', title: 'Títulos no padrão de um canal clonado, canal ou vídeo (com nota)', onclick: () => void openTitleModal((idea as HTMLTextAreaElement).value || (name as HTMLInputElement).value, lang.value, (p) => { titlePick = p; (name as HTMLInputElement).value = p.title; if (p.thumbText && !thumbText.value) thumbText.value = p.thumbText; paintTitle(); paintTitleScore(); }) }, '💡 Sugerir títulos'));
    })(), 350);
  };
  name.addEventListener('input', paintTitleScore);
  thumbText.addEventListener('input', paintTitleScore);
  const chSlot = h('div', { class: 'np-tt-ch' });
  const titleThumbCard = h('div', { class: 'card np-titlethumb', id: 'np-title-thumb' },
    h('div', { class: 'row' }, h('strong', { class: 'grow' }, '🏷 Título e thumbnail'), h('span', { class: 'muted small' }, 'é o que decide o clique')),
    titleScore,
    h('div', { class: 'row' }, h('label', { class: 'grow' }, 'Texto da thumbnail', thumbText), chSlot),
    h('div', { class: 'muted small' }, 'Thumbnail a partir de:'), srcSeg, refBox, thumbBox);
  paintThumb(); paintThumbSrc(); paintTitleScore();

  // equipe de agentes
  const agentTitle = (a: Agent) => (a.persona ? `${a.persona} · ${a.name}` : a.name);
  const orch = h('select', { id: 'np-orch' }, h('option', { value: '' }, 'Nenhum (sem brief)'), ...agents.filter((a) => a.role === 'orchestrator').map((a) => h('option', { value: a.id }, `${a.icon ?? '🧭'} ${agentTitle(a)}`))) as HTMLSelectElement;
  const workerBoxes = agents.filter((a) => a.role === 'worker').map((a) => {
    const cb = h('input', { type: 'checkbox', 'data-worker': a.id }) as HTMLInputElement;
    const t = agentType(a);
    const el = h('label', { class: 'np-agent', title: a.description, style: `--c:${AGENT_TYPES[t].color}` }, cb, h('span', { class: 'np-agent-ic' }, a.icon ?? AGENT_TYPES[t].icon),
      h('span', { class: 'np-agent-txt' }, h('strong', {}, agentTitle(a)), h('span', { class: 'muted small' }, `${AGENT_TYPES[t].label} · ${(a.handles ?? []).map((k) => KIND_LABEL_NP[k] ?? k).join(', ')}`), h('span', { class: 'np-agent-hit small' })));
    cb.addEventListener('change', () => el.classList.toggle('on', cb.checked));
    return { a, cb, el };
  });
  const teamInfo = h('div', { class: 'muted', id: 'np-team-info' });
  /* o que cada obreiro assume NA rota escolhida (sem etapa = sem efeito) e quem a skill sugere */
  const paintAgentHits = () => {
    const r = meta.routes.find((x) => x.id === route.value);
    const sk = skill.value;
    for (const x of workerBoxes) {
      const steps = (r?.steps ?? []).filter((st) => st.enabled && (x.a.handles ?? []).some((k) => k === st.id || k === st.kind));
      const hit = x.el.querySelector('.np-agent-hit') as HTMLElement | null;
      if (hit) { hit.textContent = !r ? '' : steps.length ? `→ assume: ${steps.map((st) => st.label).join(', ')}` : '⚠ sem etapa nesta rota'; hit.className = `np-agent-hit small${r && !steps.length ? ' warn' : ''}`; }
      x.el.classList.toggle('suggested', !!sk && (x.a.skills ?? []).includes(sk));
      x.el.title = `${x.a.description}${sk && (x.a.skills ?? []).includes(sk) ? '\n⭐ sugerido pela skill escolhida' : ''}`;
    }
  };
  route.addEventListener('change', paintAgentHits); skill.addEventListener('change', paintAgentHits);
  queueMicrotask(paintAgentHits);
  const paintTeam = () => {
    const o = agents.find((a) => a.id === orch.value);
    const w = workerBoxes.filter((x) => x.cb.checked).map((x) => agentTitle(x.a));
    teamInfo.textContent = o ? `${agentTitle(o)} escreve o brief antes de tudo${w.length ? ` · obreiros: ${w.join(', ')}` : ''}.` : w.length ? `Obreiros: ${w.join(', ')} (sem orquestrador, sem brief).` : 'Sem equipe: cada etapa usa o executor da rota.';
  };
  orch.addEventListener('change', paintTeam); workerBoxes.forEach((x) => x.cb.addEventListener('change', paintTeam));

  // plugins (formato Claude): opcional, muda o prompt de todas as etapas
  const pluginList = ((await guard(() => forge.listPlugins())) ?? []) as Array<{ recommended?: { label?: string; kinds: string[]; bindings: unknown[] }; id: string; name: string; displayName?: string; description?: string; skills?: string[]; commands?: string[]; agents?: string[]; styles?: PluginStyle[]; cover?: string; preview?: string; kit?: { kind: 'player' | 'piece' | 'pages' | 'node-film'; styles: string[]; examples: number; needsLibrary?: boolean; repo?: string }; items?: Array<{ kind: string; name: string; description?: string; image?: string }> }>;
  const pluginStyles: Record<string, string> = {};
  const pluginBoxes = pluginList.map((k) => {
    const cb = h('input', { type: 'checkbox', 'data-plugin': k.id }) as HTMLInputElement;
    const caps = [k.styles?.length ? `${k.styles.length} estilos` : '', !k.styles?.length && k.skills?.length ? `${k.skills.length} skill(s)` : '', k.commands?.length ? `${k.commands.length} comando(s)` : '', k.agents?.length ? `${k.agents.length} agente(s)` : ''].filter(Boolean).join(' · ');
    /* plugin de estilos: galeria compacta para escolher UM estilo (só ele entra no prompt) */
    const gallery = h('div', { class: 'np-pstyles', 'data-plugin-styles': k.id });
    const paintGallery = () => {
      gallery.style.display = cb.checked && k.styles?.length ? '' : 'none';
      const styles = k.styles ?? [];
      const missingVideos = styles.filter((st) => st.videoUrl && !st.video);
      gallery.replaceChildren(...styles.map((st) => h('button', { class: `np-pstyle${pluginStyles[k.id] === st.id ? ' on' : ''}`, 'data-style': st.id, title: st.summary ?? st.name,
        onclick: () => { pluginStyles[k.id] = st.id; paintGallery(); } },
        /* prévia em vídeo do estilo (biblioteca de estilos): gerada sob demanda pelo motor do plugin */
        st.video ? h('video', { src: forge.mediaUrl(st.video), autoplay: true, loop: true, muted: true, playsinline: true }) : st.cover ? h('img', { src: forge.mediaUrl(st.cover), alt: '' }) : h('span', {}, '🎨'),
        st.videoUrl && !st.video ? h('span', { class: 'np-pstyle-video', title: 'Baixar e mostrar o vídeo de exemplo deste estilo', onclick: (e) => { e.stopPropagation(); e.preventDefault(); const el = e.currentTarget as HTMLElement; el.textContent = '⏳ baixando…'; void guard(async () => { try { const f = await (forge as unknown as { pluginStyleVideo: (id: string, style: string) => Promise<string> }).pluginStyleVideo(k.id, st.id); st.video = f; paintGallery(); } catch (err) { el.textContent = '▶ vídeo'; throw err; } }); } }, '▶ vídeo') : null, h('span', {}, st.name),
        k.kit?.kind === 'pages' && pluginStyles[k.id] === st.id && !st.video ? h('span', { class: 'np-pstyle-gen', 'data-style-preview': st.id, title: 'Renderiza 3 s da demo deste estilo com a biblioteca do plugin (sem IA)', onclick: (e) => { e.stopPropagation(); const el = e.currentTarget as HTMLElement; el.textContent = '⏳';
          void guard(async () => { const f = await (forge as unknown as { pluginPreview: (id: string, force?: boolean, style?: string) => Promise<string> }).pluginPreview(k.id, false, st.id); st.video = f; paintGallery(); }); } }, '🎬 prévia 3 s') : null)),
        ...(missingVideos.length > 1 ? [h('button', { class: 'np-pstyle np-pstyle-dl', title: 'Baixar todos os vídeos de exemplo que ainda faltam', onclick: (e) => { e.stopPropagation(); e.preventDefault(); const el = e.currentTarget as HTMLButtonElement; const todo = missingVideos.slice(); el.disabled = true; el.replaceChildren(h('span', { class: 'np-pstyle-dl-ic' }, '⏳'), h('span', {}, `0/${todo.length}`)); void guard(async () => { let done = 0; for (const st of todo) { el.replaceChildren(h('span', { class: 'np-pstyle-dl-ic' }, '⏳'), h('span', {}, `${done + 1}/${todo.length}`)); try { st.video = await (forge as unknown as { pluginStyleVideo: (id: string, style: string) => Promise<string> }).pluginStyleVideo(k.id, st.id); done++; } catch { /* segue para o próximo */ } } paintGallery(); }); } }, h('span', { class: 'np-pstyle-dl-ic' }, '⬇'), h('span', {}, `baixar ${missingVideos.length} vídeos`))] : []));
    };
    /* plugin com várias skills: escolha UM template (só ele entra no prompt) ou "automático" (todas; o modelo escolhe por cena) */
    const skills = (k.items ?? []).filter((it) => it.kind === 'skill');
    const skillRow = h('div', { class: 'np-pskills', 'data-plugin-skills': k.id });
    const paintSkills = () => {
      skillRow.style.display = cb.checked && !k.styles?.length && !k.kit && skills.length > 1 ? '' : 'none';
      const pick = (name?: string) => (e: Event) => { e.preventDefault(); if (name) pluginStyles[k.id] = name; else delete pluginStyles[k.id]; paintSkills(); };
      skillRow.replaceChildren(
        h('span', { class: 'muted small np-pskills-hint' }, '🎞️ Template (clique para escolher):'),
        h('button', { class: `np-pskill${!pluginStyles[k.id] ? ' on' : ''}`, 'data-template': '', title: 'Todas as skills entram no prompt e o modelo escolhe o formato de cada cena', onclick: pick() },
          h('span', { class: 'np-pskill-ic' }, '✨'), h('strong', {}, 'Automático'), h('span', { class: 'muted' }, 'o modelo escolhe por cena')),
        ...skills.map((it) => h('button', { class: `np-pskill${pluginStyles[k.id] === it.name ? ' on' : ''}`, 'data-template': it.name, title: it.description ?? it.name, onclick: pick(it.name) },
          it.image ? h('img', { src: forge.mediaUrl(it.image), alt: '' }) : h('span', { class: 'np-pskill-ic' }, '🧠'), h('strong', {}, it.name),
          it.description ? h('span', { class: 'muted' }, it.description.slice(0, 90) + (it.description.length > 90 ? '…' : '')) : null)));
    };
    const cover = k.cover ?? k.styles?.find((st) => st.cover)?.cover ?? skills.find((it) => it.image)?.image;
    /* plugin com motor próprio: a prévia de 2–3 s renderizada por ele (ou o botão para gerar) */
    const previewEl = k.preview ? h('video', { class: 'np-pcover np-pvideo', src: forge.mediaUrl(k.preview), autoplay: true, loop: true, muted: true, playsinline: true }) as HTMLVideoElement : null;
    if (previewEl) previewEl.muted = true;
    const genBtn = k.kit && !k.preview ? h('button', { class: 'small np-pgen', 'data-preview': k.id, title: 'Renderiza 3 s do exemplo do plugin com o motor dele (sem IA)', onclick: (e) => { e.preventDefault(); e.stopPropagation(); const b = e.currentTarget as HTMLButtonElement; b.disabled = true; b.textContent = '⏳ gerando prévia…';
      void guard(async () => { await (forge as unknown as { pluginPreview: (id: string) => Promise<string> }).pluginPreview(k.id); pluginCache = []; void render(); }); } }, '🎬 Gerar prévia (3 s)') : null;
    const kitStyles = k.kit?.kind === 'player' && k.kit.styles.length ? h('div', { class: 'np-kitstyles', 'data-kit-styles': k.id }) : null;
    const kitDefault = k.kit?.styles.includes('dusk') ? 'dusk' : k.kit?.styles[0];
    const paintKit = () => { if (!kitStyles) return; kitStyles.style.display = cb.checked ? '' : 'none';
      if (cb.checked && kitDefault && !pluginStyles[k.id]) pluginStyles[k.id] = kitDefault;   // o estilo fica gravado no projeto
      kitStyles.replaceChildren(h('span', { class: 'muted small' }, '🎨 Estilo do motor:'), ...k.kit!.styles.map((st) => h('button', { class: `chip${pluginStyles[k.id] === st ? ' on' : ''}`, 'data-kit-style': st, onclick: (e) => { e.preventDefault(); pluginStyles[k.id] = st; paintKit(); } }, st))); };
    const card = h('label', { class: 'np-pcard', title: k.description ?? '' },
      previewEl ?? (cover ? h('img', { class: 'np-pcover', src: forge.mediaUrl(cover), alt: '' }) : h('span', { class: 'np-pcover np-pnocover' }, '🧩')),
      h('span', { class: 'np-pinfo' }, h('span', { class: 'row' }, cb, h('strong', {}, k.displayName ?? k.name)), caps ? h('span', { class: 'muted' }, caps) : null,
        k.description ? h('span', { class: 'muted np-pdesc' }, k.description) : null,
        skills.length === 1 && !k.styles?.length ? h('span', { class: 'tag' }, `🧠 ${skills[0]!.name}`) : null,
        k.recommended ? h('span', { class: 'tag running', title: `Com o plugin ativo, esta LLM vai à frente nas etapas: ${k.recommended.kinds.map((x) => KIND_LABEL_NP[x] ?? x).join(', ')} (os executores da rota ficam de reserva).` }, `🤖 LLM indicada: ${k.recommended.label ?? k.recommended.bindings.map((b) => (b as { harness?: string; model?: string }).harness + '/' + (b as { model?: string }).model).join(' → ')}`) : null,
        k.kit ? h('span', { class: 'tag done' }, k.kit.kind === 'player' ? '🎬 motor próprio: cenas renderizadas pelo plugin' : k.kit.kind === 'pages' ? (k.kit.needsLibrary ? '📦 biblioteca de estilos (baixe na aba Plugins)' : `🎬 biblioteca de ${k.kit.styles.length} estilos: cenas renderizadas pelo plugin`) : k.kit.kind === 'node-film' ? '🧩 biblioteca de desenho do plugin' : '🎬 motor próprio (peças: prévia)') : null, genBtn));
    const paint = () => { card.classList.toggle('on', cb.checked); paintGallery(); paintSkills(); paintKit(); };
    cb.addEventListener('change', paint);
    if (pendingPlugin?.id === k.id) { cb.checked = true; if (pendingPlugin.style) pluginStyles[k.id] = pendingPlugin.style; }
    paint();
    return { k, cb, el: h('div', { class: 'np-plugin' }, card, kitStyles, skillRow, gallery) };
  });
  pendingPlugin = undefined;

  /* ── provedores (perfil de executores): janela ilustrada ── */
  let providers: ProvidersChoice | undefined;
  const chainsNow = () => providers?.chains ?? (providers?.profileId ? (meta.profiles ?? []).find((p) => p.id === providers!.profileId)?.chains : undefined);
  const provBox = h('div', { class: 'card provbox', id: 'np-providers' });
  let onProvidersChanged: () => void = () => {};
  const routePlan = provBox;   // compatível com o nome antigo
  const paintRoutePlan = () => {
    const r = meta.routes.find((x) => x.id === route.value);
    const eff = effectiveByCategory(r, chainsNow());
    const tiles = CATEGORIES.filter((k) => eff[k].steps.length || eff[k].locked.length).map((k) => {
      const b = eff[k].binding ?? eff[k].locked[0]?.bindings[0];
      const art = b ? bindingArt(b) : undefined;
      return h('div', { class: 'pmini', 'data-cat': k, title: [...eff[k].steps, ...eff[k].locked].map((s) => s.label).join(', ') },
        h('span', { class: 'picon' }, CATEGORY_INFO[k].icon),
        h('span', { class: 'ptxt' }, h('strong', {}, CATEGORY_INFO[k].label), h('span', { class: 'muted' }, ...(art ? [artIcon(art.icon), ` ${art.title} · ${art.sub}`] : ['—']))));
    });
    provBox.replaceChildren(
      h('div', { class: 'row' }, h('strong', {}, '🎛 Provedores'), h('span', { class: `tag${providers ? ' done' : ''}`, id: 'np-prov-label' }, providers?.label ?? 'Como a rota define'), helpButton('providers', '❔'), h('span', { class: 'sp' }),
        h('button', { class: 'small', title: 'Criar e editar perfis de provedores', onclick: () => go('providers') }, 'Gerenciar perfis'),
        h('button', { id: 'np-prov-open', disabled: !r, onclick: () => void openProvidersModal({ forge: forge as unknown as Record<string, (...a: unknown[]) => Promise<unknown>>, toast, language: lang.value }, {
          route: r, current: providers, onPick: async (ch) => { providers = ch; meta.profiles = (await forge.meta()).profiles; paintRoutePlan(); },
        }) }, 'Escolher provedores…')),
      r ? h('div', { class: 'pminis' }, ...tiles) : h('div', { class: 'muted' }, 'Escolha uma rota para ver quem executa cada parte.'),
      r && providers?.steps ? h('div', { class: 'pchips', id: 'np-steps' }, h('span', { class: 'muted' }, '⚖ Por etapa: '), ...r.steps.filter((st) => providers!.steps![st.id]).map((st) => h('span', { class: 'chip' }, `${st.label} → ${bindingArt(providers!.steps![st.id]!).title}${(providers!.steps![st.id] as { model?: string }).model ? ` (${(providers!.steps![st.id] as { model?: string }).model})` : ''}`))) : '');
    paintVoice();
    onProvidersChanged();
  };

  /* ── elenco (skills com várias vozes) ── */
  let cast: CastMember[] = [];
  /* voz da narração deste projeto (OmniVoice/Wan2GP: arquivo da pasta voices; API: voz do provedor) */
  const npCatalog = ((await guard(() => (forge as unknown as Record<string, () => Promise<unknown>>)['catalog']!())) ?? { apis: [] }) as { apis: Parameters<typeof voicePicker>[0]['apis'] };
  let npVoice: NarrationVoice = {};
  /* motor da narração escolhido aqui (modelo local ou API/modelo): vira o executor da etapa de narração */
  let npEngine: Binding | undefined;
  let refreshSums: () => void = () => {};
  const voiceBox = voicePicker({ forge: forge as unknown as Parameters<typeof voicePicker>[0]['forge'], guard, route: undefined, language: 'pt-BR', value: npVoice, onChange: (v) => { npVoice = v; refreshSums(); },
    voices: meta.voices ?? [], apis: npCatalog.apis, onEngine: (b) => { npEngine = b; refreshSums(); } }) as HTMLElement & { repaint: (r?: Route, l?: string) => void; reset?: () => void; setValue?: (v: NarrationVoice, e?: Binding) => void };
  /* a voz segue a rota JÁ com o perfil/provedores escolhidos (a narração pode ter mudado de motor) */
  const effectiveRoute = (): Route | undefined => {
    const r = meta.routes.find((x) => x.id === route.value);
    if (!r) return undefined;
    const prof = providers?.profileId ? (meta.profiles ?? []).find((p) => p.id === providers!.profileId) : undefined;
    let eff = applyExecutorProfile(r, prof);
    if (providers?.chains) eff = applyExecutorProfile(eff, { id: 'projeto', name: 'Só neste projeto', chains: providers.chains }, true);
    return applyStepBindings(eff, providers?.steps);
  };
  const paintVoice = () => voiceBox.repaint(effectiveRoute(), lang.value);
  route.addEventListener('change', paintVoice); lang.addEventListener('change', paintVoice);
  const castBox = h('div', { class: 'card', id: 'np-cast' });
  const paintCast = () => {
    const k = skills.find((x) => x.id === skill.value);
    castBox.style.display = k?.multiVoice ? '' : 'none';
    if (!k?.multiVoice) return;
    const voices = meta.voices ?? [];
    castBox.replaceChildren(h('h3', {}, '🎭 Elenco (uma voz por personagem)'),
      h('div', { class: 'muted' }, 'Cada cena tem um "speaker". A voz de referência (OmniVoice) dá o timbre do personagem; a voz da API é usada quando a narração cai para a API. Personagens fora da lista usam a voz padrão da rota.'),
      ...cast.map((m, i) => {
        const nm = h('input', { value: m.speaker, placeholder: 'Nome do personagem', 'data-field': 'cast-name' }) as HTMLInputElement;
        nm.addEventListener('input', () => { m.speaker = nm.value; });
        const ref = h('select', { 'data-field': 'cast-ref' }, h('option', { value: '' }, '(voz padrão da rota)'), ...voices.map((v) => h('option', { value: v.path }, '🗣 ' + v.name))) as HTMLSelectElement;
        ref.value = m.refAudio ?? ''; ref.addEventListener('change', () => { m.refAudio = ref.value || undefined; });
        const api = h('input', { value: m.voice ?? '', placeholder: 'voz da API (ex.: nova)', class: 'num', 'data-field': 'cast-voice' }) as HTMLInputElement;
        api.addEventListener('input', () => { m.voice = api.value.trim() || undefined; });
        const ds = h('input', { value: m.description ?? '', placeholder: 'Aparência fixa (ex.: mulher, 30 anos, casaco vermelho)', class: 'grow', 'data-field': 'cast-desc' }) as HTMLInputElement;
        ds.addEventListener('input', () => { m.description = ds.value.trim() || undefined; });
        return h('div', { class: 'row castrow' }, h('span', { class: 'picon' }, '🎭'), nm, ref, api, ds, h('button', { class: 'small danger', onclick: () => { cast.splice(i, 1); paintCast(); } }, '✕'));
      }),
      h('button', { id: 'np-cast-add', onclick: () => { cast.push({ speaker: '' }); paintCast(); } }, '＋ Personagem'));
  };

  /* ── campos de música: só aparecem em rotas de música ── */
  const musicBox = h('div', { id: 'np-music' });
  const paintMusic = () => {
    const r = meta.routes.find((x) => x.id === route.value);
    const clip = routeHasTool(r, 'clip-musical'), lyric = routeHasTool(r, 'lyric-song');
    musicBox.style.display = clip || lyric ? '' : 'none';
    musicMode.parentElement && (musicMode.parentElement.style.display = clip ? '' : 'none');
    waveform.parentElement && (waveform.parentElement.style.display = clip ? '' : 'none');
    for (const el of [waveColor, perTrackLoop]) el.parentElement && (el.parentElement.style.display = clip ? '' : 'none');
    /* skill que já pede um loop por faixa: vem marcado */
    const ed = r?.steps.find((st) => st.bindings.some((b) => b.type === 'builtin' && b.tool === 'clip-musical'));
    perTrackLoop.checked = !!(ed?.params as Record<string, unknown> | undefined)?.['perTrackLoop'];
    const row = document.getElementById('np-music-len'); if (row) row.style.display = clip ? '' : 'none';
  };

  const showSkill = () => {
    const k = skills.find((x) => x.id === skill.value);
    if (!k) { info.replaceChildren(h('span', { class: 'muted' }, 'Escolha uma skill para ver o resumo e como será o vídeo de saída.')); return; }
    const r = meta.routes.find((x) => x.id === route.value);
    const sug = k.routeId ? meta.routes.find((x) => x.id === k.routeId)?.name ?? k.routeId : '';
    const media = k.previewMedia ?? previews[k.id];
    let mediaEl: HTMLElement;
    if (!media) mediaEl = h('div', { class: `skillmedia anim a-${k.appearance ?? 'custom'}` }, h('span', {}, k.name));
    else if (/\.(mp4|webm|mov)$/i.test(media)) {
      // demonstração da skill toca SEM áudio (propriedade, não só atributo: o atributo não silencia em todos os casos)
      const v = h('video', { class: 'skillmedia', src: forge.mediaUrl(media), autoplay: true, loop: true, playsinline: true, title: 'Demonstração da skill (sem áudio)' });
      v.muted = true; v.volume = 0; v.defaultMuted = true; v.disablePictureInPicture = true;
      mediaEl = v;
    } else mediaEl = h('img', { class: 'skillmedia', src: forge.mediaUrl(media), alt: k.name });
    const vtDef = meta.videoTypes.find((v) => v.id === k.appearance);
    const rep = checkSkillRoute(k, r, vtDef?.sceneKind, k.routeId ? meta.routes.find((x) => x.id === k.routeId) : undefined);
    const compat = r ? h('div', { class: 'compat', id: 'np-compat' },
      ...rep.errors.map((e) => h('div', { class: 'tag failed' }, '⛔ ' + e)),
      ...rep.warnings.map((e) => h('div', { class: 'tag running' }, '⚠ ' + e)),
      ...rep.ok.map((e) => h('div', { class: 'tag done' }, '✓ ' + e)),
      (rep.errors.length || rep.warnings.length) && k.routeId && k.routeId !== r.id
        ? h('button', { class: 'small', id: 'np-use-suggested', onclick: () => { route.value = k.routeId!; route.dispatchEvent(new Event('change')); } }, `Usar a rota sugerida da skill`) : null) : null;
    info.replaceChildren(h('div', { class: 'skillrow' }, mediaEl, h('div', { class: 'grow' },
      h('div', { class: 'row' }, h('strong', {}, k.name), k.builtin ? h('span', { class: 'tag' }, '🔒 padrão') : h('span', { class: 'tag done' }, 'minha'),
        k.freeform ? h('span', { class: 'tag running' }, 'vídeo livre') : null,
        k.presentation === 'mixed' ? h('span', { class: 'tag' }, 'misto: ' + (k.mixSources ?? ['motion', 'stock']).map((m) => MIX_INFO[m]?.[0] ?? m).join(' + ')) : null),
      h('p', { class: 'summary' }, k.description),
      h('h4', {}, 'Como será o vídeo de saída'),
      h('pre', { class: 'outstyle', id: 'np-output-style' }, k.outputStyle || k.global || '(esta skill não descreve o estilo de saída)'),
      h('div', { class: 'muted' }, `Padrões: ${k.aspect ?? '—'} · ≈ ${k.durationSec ?? '—'}s${sug ? ' · rota sugerida: ' + sug : ''}`),
      ...(r ? [h('div', { class: 'muted' }, `Rota escolhida: ${r.name} — ${r.description}`)] : []),
      compat)));
  };
  skill.addEventListener('change', () => {
    const k = skills.find((x) => x.id === skill.value);
    if (k) {
      if (k.aspect) aspect.value = k.aspect;
      if (k.durationSec) dsec.value = String(k.durationSec);
      musicOnCb.checked = true; nameCardsCb.checked = !!k.nameCards; dramaSfxCb.checked = !!k.dramaSfx;
      lang.value = k.language ?? 'pt-BR';
      if (k.routeId && meta.routes.some((r) => r.id === k.routeId)) route.value = k.routeId;
      ideaLbl.textContent = k.freeform ? 'Prompt (vai direto ao harness pela rota "Vídeo livre"; nada de roteiro, cenas ou narração)' : 'Ideia / prompt simples (o sistema acrescenta a skill, os estilos, o idioma e as referências)';
      for (const x of workerBoxes) if (x.a.skills?.includes(k.id)) x.cb.checked = true;
      const so = agents.find((a) => a.role === 'orchestrator' && a.skills?.includes(k.id)); if (so) orch.value = so.id;
    }
    showSkill(); paintTeam(); paintCast(); paintRoutePlan(); paintMusic(); paintVoice();
  });
  route.addEventListener('change', showSkill);
  const paintClips = () => { serieBox.style.display = (skill as HTMLSelectElement).value === 'microdrama-serie' ? '' : 'none'; const isShorts = (skill as HTMLSelectElement).value === 'shorts-de-video-longo' || (route as HTMLSelectElement).value === 'shorts-de-video-longo'; clipBox.style.display = isShorts || /cortes/.test((route as HTMLSelectElement).value) ? '' : 'none'; clipN.max = isShorts ? '30' : '10'; if (isShorts && Number(clipN.value) < 2) clipN.value = '5'; clipBox.firstChild!.textContent = isShorts ? '✂ Quantidade de shorts (10–30 s cada)' : '✂ Quantidade de clipes'; avatarBox.style.display = /avatar/.test((skill as HTMLSelectElement).value) ? '' : 'none'; };
  route.addEventListener('change', paintClips); skill.addEventListener('change', () => setTimeout(paintClips, 0)); paintClips();
  /* ➕ Parte N: skill, formato, idioma, estilo e remix do projeto anterior */
  if (nextPart) {
    if (nextPart.skillId && Array.from(skill.options).some((o) => o.value === nextPart.skillId)) { skill.value = nextPart.skillId; skill.dispatchEvent(new Event('change')); }
    if (nextPart.aspect) aspect.value = nextPart.aspect;
    if (nextPart.language && Array.from(lang.options).some((o) => o.value === nextPart.language)) lang.value = nextPart.language;
    if (nextPart.visualStyle && Array.from(visualSel.options).some((o) => o.value === nextPart.visualStyle)) { visualSel.value = nextPart.visualStyle; paintVisualCard(); }
    if (nextPart.remixMode) remixModeSel.value = nextPart.remixMode;
    if (Number.isFinite(nextPart.remixSimilarity)) { remixSim.value = String(nextPart.remixSimilarity); remixSim.dispatchEvent(new Event('input')); }
  }
  /* a rota mudou: as escolhas por etapa eram da rota anterior */
  route.addEventListener('change', () => { if (providers?.steps) { providers = { ...providers, steps: undefined, label: providers.label.replace(/ \+ \d+ etapa.*$/, '') }; } });
  route.addEventListener('change', paintRoutePlan);
  route.addEventListener('change', paintMusic);
  showSkill(); paintTeam(); paintRoutePlan(); paintCast();

  /* motor de voz escolhido no painel de voz → executor da etapa de narração (vence perfil e categorias) */
  const withNarrationEngine = (): Record<string, Binding> | undefined => {
    const narrId = meta.routes.find((x) => x.id === route.value)?.steps.find((st) => st.kind === 'narration' && st.enabled)?.id;
    if (!npEngine || !narrId) return providers?.steps;
    const b = JSON.parse(JSON.stringify(npEngine)) as Binding;
    if (b.type === 'api' && npVoice.apiVoice) b.voice = npVoice.apiVoice;
    if ((b.type === 'comfyui' || b.type === 'wan2gp') && npVoice.refAudio) (b as { refAudio?: string }).refAudio = npVoice.refAudio;
    return { ...(providers?.steps ?? {}), [narrId]: b };
  };
  const build = () => {
    /* roteiro importado "como está": a ideia pode ficar vazia (o roteiro já diz do que trata o vídeo) */
    if (scriptUse.checked && refScript && !idea.value.trim()) idea.value = `Vídeo a partir do roteiro importado (${basename(refScript)})`;
    /* LISTA DE PROMPTS: guia o roteiro (uma cena por prompt, na ordem) */
    { const list = promptList.value.split(/\r?\n/).map((x) => x.replace(/^\s*(?:\d+[.)-]|[-*•])\s*/, '').trim()).filter(Boolean);
      if (list.length && !/LISTA DE PROMPTS/.test(idea.value)) idea.value = `${idea.value.trim() ? `${idea.value.trim()}\n\n` : ''}LISTA DE PROMPTS (guia do roteiro: uma cena por prompt, nesta ordem; escreva falas, planos e figurinos a partir de cada um, sem pular nem juntar):\n${list.map((x, i) => `${i + 1}. ${x}`).join('\n')}`; }
    if (!name.value.trim() || !idea.value.trim()) throw new Error('Informe nome e ideia/prompt.');
    if (!skill.value) throw new Error('Escolha uma skill (tipo de vídeo).');
    if (!route.value) throw new Error('Escolha uma rota.');
    return {
      name: name.value.trim(), idea: idea.value.trim(), videoType: 'custom', skillId: skill.value, routeId: route.value,
      aspect: aspect.value, targetDurationSec: Number(dsec.value) || 60, quality: quality.value, profile: profile.value, language: lang.value,
      freeEngine: npFreeEngine.value === '2d' || npFreeEngine.value === '3d' ? npFreeEngine.value : undefined,
      watermark: wmOn.checked && wmText.value.trim() ? { enabled: true, text: wmText.value.trim(), position: wmPos.value as 'tl' | 'tr' | 'bl' | 'br' | 'center', opacity: Math.min(1, Math.max(0.05, Number(wmOpacity.value) || 0.6)), size: Math.min(60, Math.max(4, Number(wmSize.value) || 12)) } : undefined,
      disclosure: { label: discLabel.value.trim() || '#publi — parceria paga', position_sec: 0.5, visible_whole: discWhole.checked, platform_tool: true, ai_label: true, music_genai: true },
      generator_profile: genOn.checked ? {
        provider: genProvider.value.trim() || 'custom', model_id: genModel.value.trim(),
        family_guide: genFamily.value as '01' | '02' | '03' | '04', task_mode: genTask.value as 't2v' | 'i2v' | 'r2v' | 'first_last' | 'edit',
        duration_sec: Number(genSecs.value) || 10, resolution: genRes.value as '720p' | '1080p' | '4K', aspect: aspect.value as never,
        refs: genRefs.value.split(',').map((s, i) => ({ type: 'image' as const, role: s.trim(), slot: i + 1 })).filter((r) => !!r.role),
        audio: genAudio.value as 'native' | 'guided' | 'post', negative_field: genNeg.checked, prompt_rewrite: genRewrite.checked,
        evidence: genEvidence.value as 'provider' | 'host' | 'marketplace' | 'unknown',
      } : undefined,
      prompt_format: (fmtSel.value || undefined) as never,
      thumbnailTemplate: thumbId || undefined, scriptStyle: scriptStyle.value.trim() || undefined, videoStyle: videoStyle.value.trim() || undefined, visualStyle: visualSel.value || undefined,
      musicStyle: musicStyle.value.trim() || undefined, musicMode: musicMode.value as 'instrumental' | 'song', musicMinMin: Number(musMin.value) || undefined, musicMaxMin: Number(musMax.value) || undefined, musicTrackSec: Number(musTrack.value) || undefined, waveform: waveform.value as import('../shared/types').WaveformStyle, waveformColor: waveColor.value, perTrackLoop: perTrackLoop.checked,
      refScriptFile: refScript, refVideoFile: refVideo, refVideoUrl: !refVideo && refVidUrl.value.trim() ? refVidUrl.value.trim() : undefined, refScriptUse: !!refScript && scriptUse.checked, remixMode: remixModeSel.value as 'same' | 'new-lines' | 'new-story', remixSimilarity: Number(remixSim.value),cloneEngine: cloneEngineSel.value as 'viggle' | 'h3' | 'h3swap' | 'guru' | 'guruh3' | 'h3wan' | 'h3trechos' | 'h3pika' | 'h3cont', attachFiles: attachFiles.length ? [...attachFiles] : undefined,
      subtitles: subsSel.value as 'off' | 'srt' | 'burn', subtitleFont: subsFont.value || undefined, subtitleKind: (subsKind.value || undefined) as SubtitleStyle['kind'], subtitlePosition: (subsPos.value || undefined) as SubtitleStyle['position'] | undefined,
      audioFirst: audioFirstCb.checked, codeMusic: codeMusicCb.checked || undefined,
      musicOff: !musicOnCb.checked || undefined, nameCards: nameCardsCb.checked, dramaSfx: dramaSfxCb.checked, faceSheets: faceSheetsCb.checked || undefined, fightPiH3: fightPiCb.checked || undefined,
      storyboard: storyCb.checked ? { enabled: true, approval: storyApproveCb.checked, sketches: storyApproveCb.checked && sketchMode.value ? { mode: sketchMode.value as 'sketch' | 'frame' | 'both', count: Number(sketchCount.value) || 2 } : undefined } : undefined,
      characterIds: pickedChars.size ? [...pickedChars] : undefined,
      characterVariants: Object.keys(charVariants).length ? Object.fromEntries(Object.entries(charVariants).filter(([id]) => pickedChars.has(id))) : undefined,
      series: episode?.series as never,
      nextPartOf: nextPart?.prevId,
      styleRef: styleRef?.stylePrompt?.trim() ? styleRef : undefined,
      h3Speech: h3SpeechCb.checked || undefined,
      h3SpeechMode: h3SpeechCb.checked && (h3ModeSel.value === 'clone' || h3ModeSel.value === 'internal') ? h3ModeSel.value as 'clone' | 'internal' : undefined,
      skillMix: mixRows.length ? [{ skillId: skill.value, pct: Number(mainPct.value) || 50 }, ...mixRows.map((r) => ({ skillId: r.skill.value, pct: Number(r.pct.value) || 10 }))] : undefined,
      skillMixMode: mixRows.length ? mixMode.value as 'blocks' | 'interleave' | 'best' : undefined,
      palette: palOn.checked ? { video: palVideo.value(), thumbnail: palThumb.value() } : undefined,
      maxProductionMin: noLimit.checked ? 0 : Number(maxMin.value) || 0, sceneConcurrency: Math.max(1, Math.min(8, Number(conc.value) || 1)),
      orchestratorId: orch.value || undefined, workerIds: workerBoxes.filter((x) => x.cb.checked).map((x) => x.a.id),
      plugins: pluginBoxes.filter((x) => x.cb.checked).map((x) => x.k.id),
      pluginStyles: Object.fromEntries(Object.entries(pluginStyles).filter(([id]) => pluginBoxes.some((x) => x.k.id === id && x.cb.checked))),
      executorProfile: providers?.profileId, executorChains: providers?.chains, executorSteps: withNarrationEngine(),
      /* igual às Configurações = não grava no projeto (continua seguindo o padrão se ele mudar) */
      harnessFallback: npFallback.length && JSON.stringify(npFallback) !== JSON.stringify(cfg?.harnessFallback ?? []) ? npFallback as never : undefined,
      noFallback: npNoFallback !== !!cfg?.noFallback ? npNoFallback : undefined,
      cast: cast.filter((m) => m.speaker.trim()),
      narrationVoice: npVoice.refAudio || npVoice.apiVoice ? npVoice : undefined,
      autoUpload: autoUp.checked && !pub.targets().length ? { visibility: 'UNLISTED' } : undefined,
      productClip: prod.value(),
      musicSource: mus.value(),
      musicSegment: mus.segment(),
      avatarDir: avatarDir || undefined,
      configId: npCfg.value || undefined, configPassword: npCfgPw.value || undefined,
      seriesFormula: (skill as HTMLSelectElement).value === 'microdrama-serie' ? serFormula.value || undefined : undefined,
      seriesEpisodes: (skill as HTMLSelectElement).value === 'microdrama-serie' ? Number(serEps.value) || 10 : undefined,
      clipCount: Number(clipN.value) > 1 ? Math.min((skill as HTMLSelectElement).value === 'shorts-de-video-longo' ? 30 : 10, Math.round(Number(clipN.value))) : undefined,
      publishTargets: pub.targets().length ? pub.targets() : undefined,
      publishVisibility: pub.targets().length ? pub.visibility() as 'UNLISTED' : undefined,
      agyAccount: agySel.value || undefined,
      flowAccount: flowSel.value || undefined,
      channelId: chSel.value || undefined,
      foldId: formFold?.id,
      /* título escolhido nas sugestões: se o nome foi editado depois, vale só a estrutura */
      titleModel: titlePick ? { source: titlePick.source, pattern: titlePick.pattern, chosen: name.value.trim() === titlePick.title ? titlePick.title : undefined, thumbText: thumbText.value.trim() || titlePick.thumbText }
        : thumbText.value.trim() ? { source: 'Novo projeto', pattern: '', chosen: name.value.trim() || undefined, thumbText: thumbText.value.trim() } : undefined,
      thumbRef: thumbMode === 'ref' && (thumbRefFile || refUrl.value.trim()) ? { file: thumbRefFile, url: thumbRefFile ? undefined : refUrl.value.trim(), note: refNote.value.trim() || undefined } : undefined,
    };
  };
  const make = async () => {
    const input = build();
    void autoUp;
    if (/remix/i.test(input.skillId ?? '') && !input.refVideoFile && !input.refVideoUrl) throw new Error('Remix precisa do vídeo original: escolha o arquivo em "Vídeo de referência" ou cole o link do vídeo.');
    if (input.refVideoUrl) toast('Baixando o vídeo do link e preparando a referência (transcrição/quadros)…');
    else if (input.refScriptFile || input.refVideoFile) toast('Preparando arquivos de referência (transcrição/quadros)…');
    const p = await forge.createProject(input);
    /* época escolhida no Novo projeto (automática = padrão, nada a gravar) */
    if (periodSel.value !== 'auto') { try { await forge.updateProject((p as { id: string }).id, { period: periodSel.value } as never); } catch { /* segue: dá para escolher no editor */ } }
    if (input.routeId && p.routeId !== input.routeId) {
      toast(`Rota ajustada para "${p.route?.name ?? p.routeId}": a skill escolhida gera cenas e a rota anterior não tinha a etapa "Planejar cenas".`, true);
    }
    for (const n of [p.refScript?.note, p.refVideo?.note]) if (n) toast('Referência: ' + n, true);
    if (episode) void forge['storyEpisodeLink'](episode.storyId, episode.n, p.id).catch(() => {});
    return p;
  };
  const create = h('button', { class: 'primary', id: 'np-create', onclick: () => void guard(async () => { current = await make(); selected = []; go('editor'); }) }, 'Criar projeto');
  const createQ = h('button', { id: 'np-create-queue', onclick: () => void guard(async () => {
    const p = await make(); enqueue([p.id]); (name as HTMLInputElement).value = ''; (idea as HTMLTextAreaElement).value = ''; toast(`"${p.name}" criado e colocado no lote`);
  }) }, '＋ Criar e pôr no lote');
  const createRun = h('button', { id: 'np-create-run', onclick: () => void guard(async () => { const p = await make(); runProject(p.id, p.name); }) }, '▶ Criar e executar');

  const templateOf = () => ({
    kind: 'filmforge-project-template', version: 1, savedAt: new Date().toISOString(),
    name: name.value.trim(), idea: idea.value.trim(), skillId: skill.value, routeId: route.value,
    aspect: aspect.value, targetDurationSec: Number(dsec.value) || 60, quality: quality.value, profile: profile.value, language: lang.value,
    scriptStyle: scriptStyle.value, videoStyle: videoStyle.value, visualStyle: visualSel.value, musicStyle: musicStyle.value, musicMode: musicMode.value,
    musicMinMin: musMin.value, musicMaxMin: musMax.value, musicTrackSec: musTrack.value, waveform: waveform.value, waveformColor: waveColor.value,
    codeMusic: codeMusicCb.checked, audioFirst: audioFirstCb.checked, subtitles: subsSel.value, subtitleFont: subsFont.value, subtitleKind: subsKind.value, subtitlePosition: subsPos.value,
    freeEngine: npFreeEngine.value, thumbnailTemplate: thumbId || undefined,
    palette: palOn.checked ? { video: palVideo.value(), thumbnail: palThumb.value() } : undefined,
    pluginIds: pluginBoxes.filter((x) => x.cb.checked).map((x) => x.k.id), pluginStyles: { ...pluginStyles },
    characterIds: [...pickedChars], characterVariants: { ...charVariants },
    storyboard: storyCb.checked ? { enabled: true, approval: storyApproveCb.checked, sketches: storyApproveCb.checked && sketchMode.value ? { mode: sketchMode.value, count: Number(sketchCount.value) || 2 } : undefined } : undefined,
    h3Speech: h3SpeechCb.checked, h3SpeechMode: h3SpeechCb.checked ? h3ModeSel.value : undefined,
    /* v2: TODAS as opções — provedores (perfil, por parte, por etapa), reservas e "sem reserva", voz e motor da narração,
       elenco, equipe de agentes, produção, contas, canal, envio, mistura de skills, estilo de imagem, título e thumbnail */
    providers: providers ? JSON.parse(JSON.stringify(providers)) : undefined,
    harnessFallback: [...npFallback], noFallback: npNoFallback,
    narrationVoice: { ...npVoice }, narrationEngine: npEngine ? JSON.parse(JSON.stringify(npEngine)) : undefined,
    cast: JSON.parse(JSON.stringify(cast)),
    orchestratorId: orch.value || undefined, workerIds: workerBoxes.filter((x) => x.cb.checked).map((x) => x.a.id),
    sceneConcurrency: Number(conc.value) || undefined, maxProductionMin: Number(maxMin.value) || undefined,
    agyAccount: agySel.value || undefined, flowAccount: flowSel.value || undefined, channelId: chSel.value || undefined, autoUpload: autoUp.checked || undefined,
    publishTargets: pub.targets().length ? pub.targets() : undefined, publishVisibility: pub.targets().length ? pub.visibility() : undefined, productClip: prod.value(),
    skillMix: mixRows.length ? { main: Number(mainPct.value) || 60, mode: mixMode.value, items: mixRows.map((r) => ({ skillId: r.skill.value, pct: Number(r.pct.value) || 0 })) } : undefined,
    styleRef: styleRef ? JSON.parse(JSON.stringify(styleRef)) : undefined,
    titleModel: titlePick ? JSON.parse(JSON.stringify(titlePick)) : undefined,
    thumb: { mode: thumbMode, manual: thumbManual, text: thumbText.value.trim() || undefined, refFile: thumbRefFile, refUrl: refUrl.value.trim() || undefined, refNote: refNote.value.trim() || undefined },
  });
  const savePrompt = () => void guard(async () => {
    const lines = [
      `# ${name.value.trim() || 'Projeto'}`, '',
      '## Ideia', idea.value.trim() || '(sem ideia)', '',
      '## Configuração',
      `- Skill: ${skill.value}`, `- Rota: ${route.value}`, `- Formato: ${aspect.value} · ${dsec.value || 60}s · ${quality.value}`,
      `- Perfil de executores: ${profile.value}`, `- Idioma: ${lang.value}`,
      scriptStyle.value ? `- Estilo de roteiro: ${scriptStyle.value}` : '', videoStyle.value ? `- Estilo de vídeo: ${videoStyle.value}` : '',
      `- Legendas: ${subsSel.value}${subsKind.value ? ` · ${subsKind.value}` : ''}${subsFont.value ? ` · ${subsFont.value}` : ''}`,
      `- Trilha: ${codeMusicCb.checked ? 'por código' : 'da rota'} · narrar primeiro: ${audioFirstCb.checked ? 'sim' : 'não'}`,
      pickedChars.size ? `- Elenco/cenários da Biblioteca: ${charRows.filter((c) => pickedChars.has(c.id)).map((c) => c.name).join(', ')}` : '',
      pluginBoxes.some((x) => x.cb.checked) ? `- Plugins: ${pluginBoxes.filter((x) => x.cb.checked).map((x) => x.k.name).join(', ')}` : '',
      '', '## Template', 'Use "📥 Importar template" no Novo projeto para reaplicar exatamente estas configurações.', '',
    ].filter(Boolean).join('\n');
    const file = await forge['saveText']({ title: 'Salvar prompt do projeto', defaultName: `${(name.value.trim() || 'projeto').replace(/[^\w\-À-ÿ ]+/g, '').replace(/\s+/g, '-').toLowerCase().slice(0, 50)}-prompt.md`, content: lines, ext: 'md' });
    if (file) toast('Prompt salvo');
  });
  const saveTemplate = () => void guard(async () => {
    const file = await forge['saveText']({ title: 'Salvar template do projeto', defaultName: `${(name.value.trim() || 'projeto').replace(/[^\w\-À-ÿ ]+/g, '').replace(/\s+/g, '-').toLowerCase().slice(0, 50)}.fftemplate.json`, content: JSON.stringify(templateOf(), null, 2), ext: 'json' });
    if (file) toast('Template salvo — use "📥 Importar template" em outro projeto');
  });
  const importTemplate = () => void guard(async () => {
    const r = (await forge['openText']({ title: 'Abrir template do projeto', ext: 'json' })) as { file: string; content: string } | null;
    if (!r) return;
    let t: Record<string, any>;
    try { t = JSON.parse(r.content) as Record<string, any>; } catch { throw new Error('arquivo não é um template JSON válido'); }
    if (t['kind'] !== 'filmforge-project-template') throw new Error('este arquivo não é um template do Dark Automate');
    const missing: string[] = [];
    if (t['skillId'] && !skills.some((k) => k.id === t['skillId'])) missing.push(`skill "${t['skillId']}"`);
    if (t['routeId'] && !meta.routes.some((x) => x.id === t['routeId'])) missing.push(`rota "${t['routeId']}"`);
    const set = (el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement, v: unknown) => { if (v !== undefined && v !== null) el.value = String(v); };
    if (t['skillId']) { skill.value = String(t['skillId']); skill.dispatchEvent(new Event('change')); }
    if (t['routeId']) { route.value = String(t['routeId']); route.dispatchEvent(new Event('change')); }
    set(aspect, t['aspect']); set(dsec, t['targetDurationSec']); set(quality, t['quality']); set(profile, t['profile']); set(lang, t['language']);
    set(scriptStyle, t['scriptStyle']); set(videoStyle, t['videoStyle']); set(visualSel, t['visualStyle']); paintVisualCard(); set(musicStyle, t['musicStyle']); set(musicMode, t['musicMode']);
    set(musMin, t['musicMinMin']); set(musMax, t['musicMaxMin']); set(musTrack, t['musicTrackSec']); set(waveform, t['waveform']); set(waveColor, t['waveformColor']);
    codeMusicCb.checked = !!t['codeMusic']; audioFirstCb.checked = !!t['audioFirst'];
    set(subsSel, t['subtitles']); set(subsFont, t['subtitleFont']); set(subsKind, t['subtitleKind']); set(subsPos, t['subtitlePosition']); paintSubs();
    set(npFreeEngine, t['freeEngine']);
    if (t['thumbnailTemplate']) thumbId = String(t['thumbnailTemplate']);
    const pal = t['palette'] as { video?: unknown; thumbnail?: unknown } | undefined;
    if (pal) { palOn.checked = true; palVideo.set(pal.video as never); palThumb.set(pal.thumbnail as never); } else palOn.checked = false;
    const ids = new Set<string>(Array.isArray(t['characterIds']) ? t['characterIds'].map(String) : []);
    pickedChars.clear(); for (const id of ids) pickedChars.add(id);
    for (const [k, v] of Object.entries((t['characterVariants'] ?? {}) as Record<string, unknown>)) charVariants[k] = String(v);
    repaintChars();
    const pl = new Set<string>(Array.isArray(t['pluginIds']) ? t['pluginIds'].map(String) : []);
    for (const x of pluginBoxes) x.cb.checked = pl.has(x.k.id);
    if (t['pluginStyles'] && typeof t['pluginStyles'] === 'object') Object.assign(pluginStyles, t['pluginStyles']);
    const sb = t['storyboard'] as { enabled?: boolean; approval?: boolean; sketches?: { mode?: string; count?: number } } | undefined;
    storyCb.checked = !!sb?.enabled; storyApproveCb.checked = !!sb?.approval; storyApproveCb.disabled = !storyCb.checked;
    if (sb?.sketches?.mode) sketchMode.value = sb.sketches.mode; if (sb?.sketches?.count) sketchCount.value = String(sb.sketches.count); paintSketch();
    h3SpeechCb.checked = !!t['h3Speech']; h3ModeSel.value = String(t['h3SpeechMode'] ?? 'dub');
    if (t['name']) name.value = String(t['name']); if (t['idea']) idea.value = String(t['idea']);
    /* v2: aplicado DEPOIS da skill e da rota (a troca de rota limpa os provedores por etapa e a skill marca agentes) */
    if (t['providers'] !== undefined) providers = t['providers'] ? JSON.parse(JSON.stringify(t['providers'])) as ProvidersChoice : undefined;
    if (Array.isArray(t['harnessFallback']) || typeof t['noFallback'] === 'boolean') (npFallbackBox as HTMLElement & { set?: (l?: string[], o?: boolean) => void }).set?.(Array.isArray(t['harnessFallback']) ? t['harnessFallback'].map(String) : npFallback, typeof t['noFallback'] === 'boolean' ? t['noFallback'] : undefined);
    paintRoutePlan();
    if (t['narrationVoice'] || t['narrationEngine']) voiceBox.setValue?.((t['narrationVoice'] ?? {}) as NarrationVoice, t['narrationEngine'] as Binding | undefined);
    paintVoice();
    if (Array.isArray(t['cast'])) { cast = JSON.parse(JSON.stringify(t['cast'])) as CastMember[]; paintCast(); }
    if ('orchestratorId' in t) orch.value = String(t['orchestratorId'] ?? '');
    if (Array.isArray(t['workerIds'])) { const w = new Set(t['workerIds'].map(String)); for (const x of workerBoxes) { x.cb.checked = w.has(x.a.id); x.el.classList.toggle('on', x.cb.checked); } }
    paintTeam();
    if (t['sceneConcurrency']) conc.value = String(t['sceneConcurrency']); if (t['maxProductionMin']) maxMin.value = String(t['maxProductionMin']);
    if ('agyAccount' in t) agySel.value = String(t['agyAccount'] ?? ''); if ('flowAccount' in t) flowSel.value = String(t['flowAccount'] ?? '');
    if ('channelId' in t) { chSel.value = String(t['channelId'] ?? ''); chSel.dispatchEvent(new Event('change')); }
    if ('autoUpload' in t) autoUp.checked = !!t['autoUpload'];
    if ('productClip' in t) prod.set(t['productClip'] as never);
    if ('publishTargets' in t) pub.set((t['publishTargets'] as string[] | undefined) ?? [], t['publishVisibility'] as string | undefined);
    const mix = t['skillMix'] as { main?: number; mode?: string; items?: Array<{ skillId: string; pct: number }> } | undefined;
    if (mix?.items?.length) {
      while (mixRows.length) { mixRows.pop(); } mixList.replaceChildren();
      if (mix.main) mainPct.value = String(mix.main); if (mix.mode) mixMode.value = mix.mode;
      for (const it of mix.items) { addMix(); const row = mixRows[mixRows.length - 1]; if (row) { row.skill.value = it.skillId; row.pct.value = String(it.pct); } }
      paintMixSum();
    }
    if (t['styleRef']) { styleRef = JSON.parse(JSON.stringify(t['styleRef'])) as typeof styleRef; paintStyle(); }
    if (t['titleModel']) { titlePick = JSON.parse(JSON.stringify(t['titleModel'])) as TitlePick; paintTitle(); }
    const th = t['thumb'] as { mode?: typeof thumbMode; manual?: boolean; text?: string; refFile?: string; refUrl?: string; refNote?: string } | undefined;
    if (th) {
      if (th.mode) thumbMode = th.mode; thumbManual = !!th.manual; thumbText.value = th.text ?? '';
      thumbRefFile = th.refFile; refUrl.value = th.refUrl ?? ''; refNote.value = th.refNote ?? '';
      if (t['thumbnailTemplate']) thumbId = String(t['thumbnailTemplate']);
      paintRefFile(); paintThumb(); paintThumbSrc(); paintTitleScore();
    }
    sums.forEach((f) => f()); paintReview();
    toast(missing.length ? `Template importado — não encontrei neste app: ${missing.join(', ')}` : 'Template importado (todas as opções)', missing.length > 0);
  });

  main.replaceChildren(h('h2', {}, 'Novo projeto'),
    h('div', { class: 'card' },
      h('div', { class: 'row' }, h('label', { class: 'grow' }, 'Nome / título do vídeo', name),
        h('button', { id: 'np-titles', title: 'Títulos no padrão de um canal clonado, canal ou vídeo', onclick: () => void openTitleModal(idea.value || name.value, lang.value, (p) => { titlePick = p; (name as HTMLInputElement).value = p.title; paintTitle(); }) }, '💡 Sugerir títulos')),
      titleBox,
      h('label', {}, ideaLbl, promptComposer({ forge: xapi() as never, toast, guard }, idea as HTMLTextAreaElement, {
        drop: false,   // arrastar e soltar já anexa ao projeto (handler acima)
        language: () => lang.value,
        onFiles: (paths) => { for (const p0 of paths) if (!attachFiles.includes(p0)) attachFiles.push(p0); paintAttach(); toast(`${paths.length} arquivo(s) anexado(s) ao projeto`); },
      })),
      dramaNicheBox(idea as HTMLTextAreaElement),
      h('div', { class: 'row' }, h('label', { class: 'grow' }, 'Skill (tipo de vídeo) *', skill), h('label', { class: 'grow' }, 'Rota *', route)),
      info,
      episodeBox,
      mixBox,
      charsBox,
      styleBox,
      paletteCard,
      foldBox,
      routePlan,
      voiceBox,
      castBox,
      h('h3', {}, 'Estilo e referências (opcionais)'),
      h('div', { class: 'row' }, h('label', { class: 'grow' }, '🎨 Estilo visual', visualSel)), visualCard,
      h('div', { class: 'row' }, h('label', { class: 'grow' }, 'Estilo de roteiro', scriptStyle), h('label', { class: 'grow' }, 'Estilo de vídeo', videoStyle)),
      h('label', { class: 'grow', title: 'Histórias e clipes musicais: cada linha guia uma cena, na ordem' }, '📝 Lista de prompts (guia o roteiro)', promptList),
      h('div', { class: 'row' }, h('label', { title: 'Anos 50 — Technicolor: retratos e cenários no Z-Image com a LoRA Technicolor' }, '🎞 Estilo de época', periodSel)),
      (musicBox.replaceChildren(
        h('div', { class: 'row' }, h('label', { class: 'grow' }, 'Estilo musical (clipe musical / lyric video)', musicStyle)),
        h('div', { class: 'row' }, h('label', {}, 'Música', musicMode), h('label', {}, 'Visualizador', waveform), h('label', {}, 'Cor', waveColor), h('label', { class: 'check' }, perTrackLoop, ' Um loop por música')),
        h('div', { class: 'row', id: 'np-music-len', title: 'Instrumental + geração local usa o workflow YuE 2 instrumental (LoRA, sem voz).' }, h('label', {}, 'Coletânea: mínimo (min)', musMin), h('label', {}, 'máximo (min)', musMax), h('label', {}, 'cada faixa (s)', musTrack), musInfo)), musicBox),
      h('div', { class: 'row' },
        h('div', { class: 'grow refbox' }, h('strong', {}, 'Roteiro (importar)'), h('div', { class: 'muted' }, 'Texto, legenda ou um vídeo/áudio (transcrito pelo Whisper). Por padrão a IA só adapta o ESTILO dele; marque abaixo para usar o texto como o roteiro deste vídeo.'), h('div', { class: 'row' }, pickScript, scriptBox),
          h('label', { class: 'inline chk', title: 'A etapa de roteiro grava o seu texto sem IA; o plano de cenas divide a fala literalmente' }, scriptUse, '📜 Usar como o roteiro do vídeo (sem reescrever)')),
        h('div', { class: 'grow refbox' }, h('strong', {}, 'Vídeo de referência'), h('div', { class: 'muted' }, 'Inspira o vídeo final: paleta, composição, ritmo de cortes e movimento (os harnesses recebem quadros-chave).'), h('div', { class: 'row' }, pickVideo, videoBox), h('div', { class: 'row' }, refVidUrl, getUrl), h('div', { class: 'row' }, remixModeSel, cloneEngineSel), remixSimRow)),
      h('div', { class: 'row' },
        h('div', { class: 'grow refbox' }, h('strong', {}, '📎 Arquivos para o vídeo'),
          h('div', { class: 'muted' }, 'Imagens, vídeos, áudios, textos ou uma pasta inteira. Entram no prompt e na produção: imagens e vídeos podem virar cenas, um áudio vira a trilha, textos guiam o roteiro. No editor dá para dizer como usar cada um (ex.: foto de um personagem).'),
          h('div', { class: 'row' }, pickAttachFiles, pickAttachFolder, attachBox))),
      h('h3', {}, 'Formato e thumbnail'),
      h('div', { class: 'row' }, h('label', {}, 'Formato', aspect), h('label', {}, 'Duração (s)', dsec), h('label', {}, 'Idioma do vídeo', lang)),
      titleThumbCard,
      h('label', { title: 'As etapas com Antigravity deste projeto rodam na sessão desta conta (faça o login dela em Automações → 🪐 Login no Antigravity)' }, '🪐 Conta do Antigravity', agySel),
      h('label', { title: 'Etapas do Google Flow deste projeto usam esta conta (vence a conta escolhida na etapa da rota)' }, '🌊 Conta do Flow', flowSel),
      h('label', { title: 'Canal de destino (aba Canais). Ao publicar, o vídeo vai para ele — a conta e a marca vêm do canal.' }, '📺 Canal de destino', chSel),
      h('label', { class: 'inline chk', title: 'Acrescenta à rota a etapa "Enviar ao YouTube": ao terminar, o vídeo vai como NÃO LISTADO com título, descrição e thumbnail do SEO (conta Google das Automações)' }, autoUp, '⬆ Enviar ao YouTube ao terminar (não listado)'),
      pub.el, prod.el, mus.el, serieBox, clipBox, avatarBox, cfgBox,
      h('h3', {}, 'Produção'),
      h('div', { class: 'row' },
        h('label', { title: 'Uma execução é interrompida ao atingir este tempo (o que já foi gerado fica em cache).' }, 'Tempo máximo (min)', h('span', { class: 'row' }, maxMin, noLimit.parentElement!)),
        h('label', { title: 'Quantas cenas avançam ao mesmo tempo pelas etapas. GPU local continua uma cena por vez por etapa.' }, 'Cenas simultâneas', conc),
        h('label', { title: 'Legendas do que se fala. Dá para mudar depois no editor (cartão "Legendas") e renderizar de novo, sem refazer as cenas.' }, 'Legendas', subsSel),
        /* estes dois são movidos para a gaveta "Áudio e trilha" junto do seletor de legendas */
        h('label', { title: 'Fonte da legenda — a mesma família no .ass gravado no vídeo e na prévia' }, 'Fonte da legenda', subsFont),
        h('label', { title: 'Estilo (tarja, karaokê, palavra por palavra, neon…) — vazio usa o do canal/skill' }, 'Estilo da legenda', subsKind),
        h('label', { title: 'Posição da legenda (📱 Instagram: altura das legendas dos dramas curtos)' }, 'Posição da legenda', subsPos),
        h('label', { class: 'inline chk', title: 'Gera a narração e a transcrição de TODAS as cenas primeiro (rápido, em paralelo) e depois os clipes. A duração total sai logo e a GPU local não alterna entre o modelo de voz e o de vídeo a cada cena.' }, audioFirstCb, '🎙 Narrar todas as cenas primeiro'),
        h('label', { class: 'inline chk', title: 'Trilha sintetizada por código, sem IA e offline, com a duração exata do vídeo e o clima da skill. Vale para qualquer rota; a trilha da rota fica de reserva.' }, codeMusicCb, '🎼 Trilha por código'),
        h('label', { class: 'inline chk', title: 'Desmarcado: o vídeo sai sem trilha sonora (a etapa de música da rota não roda). Útil no remix normal.' }, musicOnCb, '🎵 Trilha sonora'),
        h('label', { class: 'inline chk', title: 'Dramas e remix (não quadrinho): o nome do personagem aparece na tela na primeira cena em que ele fala, como nos microdramas.' }, nameCardsCb, '🏷️ Nome do personagem ao aparecer'),
        h('label', { class: 'inline chk', title: 'Lutas: as cenas de ação vão para o pi-H3 DWD 4 passos (parte de um 1º quadro gerado com o elenco) no lugar do Singularity V3 × 10Eros. Cerca de 2× mais rápido e com efeitos mais nítidos, mas o rosto pode variar em close. Diálogo continua no UltraFrame.' }, fightPiCb, '⚡ Ação no pi-H3 (mais rápido)'),
        h('label', { class: 'inline chk', title: 'Efeitos sonoros por código só nos momentos dramáticos: impacto na revelação, baque no tapa, batimento na ameaça, subida no gancho final (no máximo 1 cena em 4).' }, dramaSfxCb, '💥 Efeitos nos momentos dramáticos'),
        h('label', { class: 'inline chk', title: 'Folha de personagem para o MiniMax H3 em 2 imagens: close grande do ROSTO (o mesmo com todas as roupas) + corpo 3/4 de frente e 3/4 de costas com o rosto borrado. O H3 tira o rosto só do close (mais consistência, sem clone). Vale a partir da etapa de referências do elenco.' }, faceSheetsCb, '🧑 Rosto em close + corpo 3/4 (folha do H3)'),
        h('label', { class: 'inline chk', title: 'Depois do plano de cenas, monta o storyboard (um quadro por cena: tempo, ato, visual, câmera, narração e efeitos) em out/storyboard.html.' }, storyCb, '🎞 Criar storyboard'),
        h('label', { class: 'inline chk', title: 'A execução pausa depois do storyboard até você aprovar (a aprovação vale enquanto o plano não mudar). Desmarcado: só cria o storyboard e segue.' }, storyApproveCb, '⏸ Pedir minha aprovação antes de seguir'),
        h('label', { title: 'Com aprovação: esboços em traço e/ou quadros iniciais por cena para você escolher no storyboard; o quadro escolhido vira a imagem da cena' }, '🎨 Opções no storyboard', h('span', { class: 'row' }, sketchMode, sketchCount)),
        h('label', { class: 'inline chk', title: 'Com MiniMax H3 na etapa de vídeo da rota: a fala (com a emoção marcada no plano) é gerada junto com o vídeo — voz, entonação e lábios sincronizados; com voz clonada no elenco, ela vira a referência de timbre. Se o vídeo vier sem fala, a narração por TTS entra de reserva.' }, h3SpeechCb, '🗣 Fala com MiniMax H3 no vídeo'), h3ModeSel,
        h('label', { title: 'standard: normal · depth/polished: +1 tentativa · verified: + revisão com nota · ultra: revisão + refaz cenas fracas automaticamente' }, 'Qualidade', quality),
        h('label', { title: FREE_ENGINE_TIP }, '🎞 Vídeo livre', npFreeEngine),
        h('div', { class: 'grow', title: 'Se o provedor de uma etapa falhar (ex.: Ollama), estes assumem, na ordem dos cliques. Começa com as reservas padrão das Configurações → Provedores.' },
          h('div', { class: 'muted small' }, '🛟 Reservas se o provedor falhar'), npFallbackBox),
        h('label', { title: 'Reordena as reservas de cada tarefa (os provedores principais são escolhidos em "Provedores")' }, 'Ordem das reservas', profile)),
      h('h3', {}, 'Equipe de agentes (opcional)'),
      h('div', { class: 'row' }, h('label', {}, 'Orquestrador', orch), h('div', { class: 'grow' }, h('div', { class: 'muted' }, '🛠️ Obreiros e 🔎 revisores (marque quantos quiser)'), h('div', { class: 'np-agents' }, ...workerBoxes.map((x) => x.el)))),
      teamInfo,
      pluginList.length
        ? h('div', {}, h('h3', {}, 'Plugins (opcional)'),
          h('div', { class: 'muted' }, 'Plugins no formato do Claude (instruções/skills/comandos/agentes). O conteúdo deles entra no prompt de todas as etapas — é isso que muda o resultado final. Instale e veja os estilos na aba Plugins.'),
          h('div', { class: 'row', id: 'np-plugins' }, ...pluginBoxes.map((x) => x.el)))
        : h('div', {}, h('h3', {}, 'Plugins (opcional)'),
          h('div', { class: 'muted' }, 'Nenhum plugin instalado. Na aba Plugins você instala de uma pasta ou de uma URL do GitHub (formato Claude ou coleção de prompts de estilo).')),
      /* ── salvar prompt/template e importar template (todas as configurações, sem conteúdo) ── */
  h('div', { class: 'row actions' }, create, createQ, createRun,
    h('button', { class: 'small', id: 'np-save-prompt', title: 'Salva a ideia e todas as configurações em um arquivo Markdown', onclick: savePrompt }, '💾 Prompt'),
    h('button', { class: 'small', id: 'np-save-template', title: 'Salva todas as configurações deste projeto em um template JSON', onclick: saveTemplate }, '💾 Template'),
    h('button', { class: 'small', id: 'np-import-template', title: 'Aplica um template salvo anteriormente', onclick: importTemplate }, '📥 Template'))));
  /* ── redesenho: 5 campos sempre visíveis + 5 gavetas com resumo, revisão e guiado ── */
  const sums: Array<() => void> = [];
  const drawer = (id: string, title: string, summary: () => string, ...dkids: Array<HTMLElement | null>) => {
    const s = h('span', { class: 'np-gsum' });
    sums.push(() => { s.textContent = summary(); });
    return h('details', { class: 'np-group', id }, h('summary', {}, h('span', { class: 'np-gtitle' }, title), s), h('div', { class: 'np-gbody' }, ...dkids));
  };
  const castSum = () => `${pickedChars.size ? `${pickedChars.size} da Biblioteca` : 'sem elenco fixo'} · voz: ${npVoice.apiVoice || npVoice.refAudio ? 'escolhida' : 'a da skill'}`;
  const styleSum = () => `${VISUAL_STYLES.find((v) => v.id === visualSel.value)?.label ?? 'estilo da skill'} · ${palOn.checked ? 'paleta fixa' : 'paleta automática'} · ${styleRef ? 'estilo de imagem' : 'sem referência'} · ${mixRows.length ? `1+${mixRows.length} skill(s)` : '1 skill'}`;
  const audioSum = () => `trilha: ${codeMusicCb.checked ? 'por código' : 'da rota'} · legendas: ${subsSel.value === 'off' ? 'não' : `${subsSel.value === 'srt' ? 'arquivo .srt' : 'no vídeo'}${subsKind.value || subsFont.value ? ` (${[subsKind.value, subsFont.value].filter(Boolean).join(' · ')})` : ''}`}`;
  const prodSum = () => `${conc.value} cena(s) em paralelo · ${quality.value} · storyboard: ${storyCb.checked ? 'sim' : 'não'}`;
  const plugSum = () => {
    const n = pluginBoxes.filter((x) => x.cb.checked).length;
    const styles = Object.keys(pluginStyles).filter((id) => pluginBoxes.some((x) => x.k.id === id && x.cb.checked)).length;
    return n ? `${n} plugin(s)${styles ? ` · ${styles} estilo(s)` : ''}` : 'nenhum';
  };
  const review = h('div', { class: 'card np-review', id: 'np-review' });
  const paintReview = () => {
    const sk = skills.find((x) => x.id === skill.value);
    const r = meta.routes.find((x) => x.id === route.value);
    const dur = Math.max(5, Number(dsec.value) || 60);
    const sceneSec = Math.max(2, Math.min(15, (sk as { sceneSec?: number } | undefined)?.sceneSec ?? 4));
    const scenes = Math.max(1, Math.round(dur / sceneSec));
    const steps = (r?.steps ?? []).filter((st) => st.enabled);
    const sceneSteps = steps.filter((st) => st.scope === 'scene');
    const calls = scenes * sceneSteps.length + steps.filter((st) => st.scope === 'project').length;
    const per: Record<string, number> = { video: 2.5, image: 0.6, narration: 0.4, music: 2, thumbnail: 0.6, script: 0.6, scene_plan: 0.6, asset_design: 0.5, metadata: 0.4, edit: 0.4, review: 0.3, code_scene: 0.8, motion_graphics: 0.8 };
    const concN = Math.max(1, Number(conc.value) || 1);
    const mins = Math.max(1, Math.round(steps.reduce((a, st) => a + (st.scope === 'scene' ? scenes / concN : 1) * (per[st.kind] ?? 0.3), 0)));
    const legendas = subsSel.value === 'off' ? 'não' : subsSel.value === 'srt' ? 'arquivo .srt' : 'no vídeo';
    review.replaceChildren(
      h('div', { class: 'row' }, h('strong', { class: 'grow' }, `Vai gerar: ${scenes} cena(s) · ~${dur}s · ${aspect.value}`), h('span', { class: `tag ${r ? 'done' : 'failed'}` }, r ? r.name : 'sem rota')),
      h('div', { class: 'muted small' }, `voz: ${npVoice.apiVoice || npVoice.refAudio ? 'escolhida' : 'a da skill'} · trilha: ${codeMusicCb.checked ? 'por código' : 'da rota'} · legendas: ${legendas} · storyboard: ${storyCb.checked ? 'sim' : 'não'}`),
      h('div', { class: 'muted small' }, `estimativa: ~${mins} min · ${calls} chamada(s)${sk ? ` · skill: ${sk.name}` : ''}${pluginBoxes.some((x) => x.cb.checked) ? ` · ${pluginBoxes.filter((x) => x.cb.checked).length} plugin(s)` : ''}`));
  };
  sums.push(paintReview);

  const modeKey = 'filmforge.newMode';
  const projectCount = ((await guard(() => forge.listProjects())) as unknown[] | undefined)?.length ?? 0;
  let mode = (localStorage.getItem(modeKey) as 'guided' | 'expert' | null) ?? (projectCount >= 3 ? 'expert' : 'guided');
  const modeLbl = h('span', { class: 'muted small', id: 'np-mode-lbl' });
  const paintMode = () => { modeLbl.textContent = mode === 'guided' ? 'modo guiado' : 'modo especialista'; };
  paintMode();

  let guided: HTMLElement | null = null;
  let voiceHome: HTMLElement | null = null;
  /* cartão de provedores e reservas: moram na gaveta Produção; o passo "Rota e provedores" do guiado os pega emprestado */
  const provMark = document.createComment('np-providers'), fbMark = document.createComment('np-fallback'), ttMark = document.createComment('np-title-thumb');
  function openGuided() {
    guided?.remove();
    let step = 0;
    const body = h('div', { class: 'np-guided-body' });
    const prev = h('aside', { class: 'np-guided-prev' });
    const dots = h('div', { class: 'np-dots' });
    const next = h('button', { class: 'primary', id: 'np-g-next' }, 'Avançar') as HTMLButtonElement;
    const back = h('button', { id: 'np-g-back' }, 'Voltar') as HTMLButtonElement;
    const def = h('button', { class: 'small', id: 'np-g-default' }, 'Usar o padrão') as HTMLButtonElement;
    let previewSeq = 0;
    const paintPrev = async () => {
      const seq = ++previewSeq;
      const k = skills.find((x) => x.id === skill.value);
      const r = meta.routes.find((x) => x.id === route.value);
      let src = k?.previewMedia ?? (k ? previews[k.id] : undefined);
      /* 1) vídeo já criado neste workspace (o último projeto com final.mp4) */
      if (!src) {
        const list = ((await guard(() => forge.listProjects())) as Array<{ id: string }> | undefined) ?? [];
        for (const pr of list.slice(0, 8)) {
          const m = (await guard(() => forge.projectMedia(pr.id))) as { final?: string | null } | undefined;
          if (m?.final) { src = m.final; break; }
          if (seq !== previewSeq) return;
        }
      }
      if (seq !== previewSeq) return;
      /* 2) nenhum vídeo: um clipe de 10 s do cartão/quadro da skill (ffmpeg local, cache) */
      if (!src) {
        const img = k?.previewMedia && !/\.(mp4|webm|mov)$/i.test(k.previewMedia) ? k.previewMedia : undefined;
        src = (await guard(() => forge.previewClip({ image: img, text: k?.name ?? 'FilmForge', aspect: aspect.value }))) as string | undefined;
      }
      if (seq !== previewSeq) return;
      let el: HTMLElement;
      if (src && /\.(mp4|webm|mov)$/i.test(src)) {
        const v = h('video', { class: 'skillmedia', src: forge.mediaUrl(src), autoplay: true, loop: true, playsinline: true });
        v.muted = true; v.volume = 0; v.style.aspectRatio = aspect.value.replace(':', '/');
        el = v;
      } else if (src) el = h('img', { class: 'skillmedia', src: forge.mediaUrl(src), alt: k?.name ?? '' });
      else el = h('div', { class: `skillmedia anim a-${k?.appearance ?? 'custom'}` }, h('span', {}, k?.name ?? 'sem skill'));
      const dur = Number(dsec.value) || 60;
      const scenes = Math.max(1, Math.round(dur / Math.max(2, Math.min(15, (k as { sceneSec?: number } | undefined)?.sceneSec ?? 4))));
      prev.replaceChildren(el,
        h('span', { class: 'np-prev-note' }, src ? 'prévia em loop' : 'sem prévia'),
        h('strong', {}, `${scenes} cenas · ~${dur}s · ${aspect.value}`),
        h('div', { class: 'muted small' }, r ? `rota: ${r.name}` : 'sem rota'),
        h('div', { class: 'muted small' }, `voz: ${npVoice.apiVoice || npVoice.refAudio ? 'escolhida' : 'a da skill'} · trilha: ${codeMusicCb.checked ? 'código' : 'da rota'}`),
        h('div', { class: 'muted small' }, `legendas: ${subsSel.value === 'off' ? 'não' : subsSel.value === 'srt' ? 'arquivo' : 'no vídeo'} · formato: ${aspect.value}`));
    };
    const gcard = (on: boolean, gkids: Array<HTMLElement | null>, onclick: () => void) => h('button', { class: `np-gcard${on ? ' on' : ''}`, onclick }, ...gkids);
    const skillCard = (k: (typeof skills)[number]) => {
      const media = k.previewMedia ?? previews[k.id];
      const visual = media && !/\.(mp4|webm|mov)$/i.test(media) ? h('img', { src: forge.mediaUrl(media), alt: '' }) : h('div', { class: `skillmedia anim a-${k.appearance ?? 'custom'}` }, h('span', {}, k.name));
      /* ⭐ favorita: aparece antes das demais (aqui e em todas as listas de skills) */
      const star = h('span', { class: `np-star${k.favorite ? ' on' : ''}`, role: 'button', title: k.favorite ? 'Tirar das favoritas' : 'Marcar como favorita (aparece primeiro)', onclick: (e: Event) => {
        e.stopPropagation();
        void guard(async () => { const list = await (forge as unknown as Record<string, (...a: unknown[]) => Promise<typeof skills>>)['skillFavorite']!(k.id, !k.favorite); skills.splice(0, skills.length, ...list); paint(); });
      } }, k.favorite ? '⭐' : '☆');
      /* 📌 skill padrão: o Novo projeto (e o Telegram) já vêm com ela */
      const pin = h('span', { class: `np-pin${defaultSkillId === k.id ? ' on' : ''}`, role: 'button', title: defaultSkillId === k.id ? 'Skill padrão dos projetos novos' : 'Tornar a skill padrão dos projetos novos', onclick: (e: Event) => {
        e.stopPropagation(); void guard(async () => { defaultSkillId = await forge.setDefaultSkill(k.id); toast(`Skill padrão: ${k.name}`); paint(); });
      } }, defaultSkillId === k.id ? '📌' : '📍');
      return gcard(skill.value === k.id, [star, pin, visual, h('strong', {}, k.name), h('span', { class: 'muted small' }, (k.description ?? '').slice(0, 80))], () => { skill.value = k.id; skill.dispatchEvent(new Event('change', { bubbles: true })); paint(); });
    };
    const fmtCard = (a: string) => {
      const box = h('div', { class: 'np-fmt' }); box.style.aspectRatio = a.replace(':', '/');
      return gcard(aspect.value === a, [box, h('strong', {}, a)], () => { aspect.value = a; paint(); });
    };
    const audioCard = (label: string, hint: string, on: () => boolean, set: () => void) => gcard(on(), [h('strong', {}, label), h('span', { class: 'muted small' }, hint)], () => { set(); paint(); });
    /* seletor do guiado que espelha o controle real da gaveta (o valor escolhido é o que cria o projeto) */
    const mirrorSelect = (real: HTMLSelectElement, opts: Array<[string, string]>) => {
      const s = h('select', {}, ...opts.map(([v, l]) => h('option', { value: v }, l))) as HTMLSelectElement;
      s.value = real.value;
      s.addEventListener('change', () => { real.value = s.value; });
      return s;
    };
    const paint = () => {
      paintReview();
      void paintPrev();
      if (voiceHome && step !== 3 && voiceBox.parentElement !== voiceHome) voiceHome.append(voiceBox);
      if (step !== 2) restoreProv();
      next.replaceChildren(step >= 5 ? 'Criar projeto' : 'Avançar');
      next.disabled = step === 0 ? (!name.value.trim() || !idea.value.trim() || !skill.value) : step === 2 ? !route.value : false;
      def.style.display = step === 2 || step === 3 ? '' : 'none';
      dots.replaceChildren(...[0, 1, 2, 3, 4, 5].map((i) => h('span', { class: `np-dot${i === step ? ' on' : ''}` })));
      const k = skills.find((x) => x.id === skill.value);
      if (step === 0) {
        const n2 = h('input', { placeholder: 'Nome do vídeo' }) as HTMLInputElement; n2.value = name.value;
        n2.addEventListener('input', () => { name.value = n2.value; next.disabled = !name.value.trim() || !idea.value.trim() || !skill.value; paintPrev(); });
        const i2 = h('textarea', { rows: '3', placeholder: 'Ideia, roteiro ou tema' }) as HTMLTextAreaElement; i2.value = idea.value;
        i2.addEventListener('input', () => { idea.value = i2.value; next.disabled = !name.value.trim() || !idea.value.trim() || !skill.value; paintPrev(); });
        body.replaceChildren(...([
          h('h3', {}, '01 · Ideia'), h('p', { class: 'muted' }, 'Nome e tema. É a única tela sem padrão possível.'),
          h('label', {}, 'Nome', n2), h('label', {}, 'Ideia / tema', i2),
          h('div', { class: 'muted small' }, 'Skill — o tipo de vídeo decide voz, trilha, prompts e a rota sugerida'),
          h('div', { class: 'np-gcards' }, ...skills.map(skillCard)),
          k ? h('div', { class: 'muted small' }, `rota sugerida: ${meta.routes.find((r) => r.id === k.routeId)?.name ?? k.routeId ?? 'a da skill'}`) : null,
        ] as Array<HTMLElement | null>).filter((x): x is HTMLElement => !!x));
      } else if (step === 1) {
        const d2 = h('input', { type: 'number', min: '5', value: dsec.value, class: 'num' }) as HTMLInputElement; d2.addEventListener('input', () => { dsec.value = d2.value; paintPrev(); });
        const l2 = h('select', {}, ...LANGUAGES.map(([v, l]) => h('option', { value: v, ...(v === lang.value ? { selected: true } : {}) }, l))) as HTMLSelectElement; l2.addEventListener('change', () => { lang.value = l2.value; });
        body.replaceChildren(
          h('h3', {}, '02 · Formato'), h('p', { class: 'muted' }, 'Formato, duração e idioma. O custo aparece aqui.'),
          h('div', { class: 'np-gcards' }, ...['9:16', '16:9', '1:1', '4:5'].map(fmtCard)),
          h('div', { class: 'row' }, h('label', {}, 'Duração (s)', d2), h('label', { class: 'grow' }, 'Idioma', l2)),
          h('div', { class: 'muted small' }, review.textContent ?? ''));
      } else if (step === 2) {
        /* 03 · Rota e provedores: a rota (sugerida pela skill), quem executa cada parte, perfis, reservas e o aviso
           de provedor que não pode rodar agora (sem chave, não instalado) — antes de criar o projeto */
        const k2 = skills.find((x) => x.id === skill.value);
        const rSel = h('select', { id: 'np-g-route' }, h('option', { value: '' }, '— escolha uma rota —'),
          ...meta.routes.map((r) => h('option', { value: r.id, title: r.description ?? '' }, withIcon(routeIcon(r), `${r.favorite ? '⭐ ' : ''}${r.name}${k2?.routeId === r.id ? '  (sugerida pela skill)' : ''}`)))) as HTMLSelectElement;
        rSel.value = route.value;
        rSel.addEventListener('change', () => { route.value = rSel.value; route.dispatchEvent(new Event('change', { bubbles: true })); paint(); });
        const rCur = meta.routes.find((x) => x.id === route.value);
        if (!provMark.parentNode && provBox.parentNode) provBox.before(provMark);
        if (!fbMark.parentNode && npFallbackBox.parentNode) npFallbackBox.before(fbMark);
        body.replaceChildren(
          h('h3', {}, '03 · Rota e provedores'), h('p', { class: 'muted' }, 'Quem executa cada parte do vídeo. A skill já sugere a rota; troque os provedores por um perfil ou parte por parte.'),
          h('label', {}, 'Rota', rSel),
          rCur?.description ? h('div', { class: 'muted small' }, rCur.description) : h('span', {}),
          provBox,
          usaBox,
          h('div', { class: 'card' }, h('div', { class: 'muted small' }, '🛟 Reservas se o provedor falhar (e "sem reserva")'), npFallbackBox));
        paintUsability();
      } else if (step === 3) {
        body.replaceChildren(
          h('h3', {}, '04 · Elenco e voz'), h('p', { class: 'muted' }, 'Quem aparece e com que voz. Pode usar o padrão da skill.'),
          h('div', { class: 'muted small' }, 'Personagens da Biblioteca (opcional)'),
          charRows.length ? h('div', { class: 'np-gcards' }, ...charRows.slice(0, 12).map((ch) => {
            const img = charImage(forge as never, ch);
            return gcard(pickedChars.has(ch.id), [
              img ? h('img', { src: img, alt: '' }) : h('div', { class: 'np-fmt' }, h('span', {}, ch.name.slice(0, 1))),
              h('strong', {}, ch.name), h('span', { class: 'muted small' }, (ch.look ?? '').slice(0, 60)),
            ], () => { if (pickedChars.has(ch.id)) pickedChars.delete(ch.id); else pickedChars.add(ch.id); repaintChars(); paint(); });
          })) : h('div', { class: 'muted' }, 'Biblioteca vazia — a voz da skill vale.'),
          h('div', { class: 'card' }, h('strong', {}, 'Voz'), h('div', { class: 'muted small' }, `em uso: ${npVoice.apiVoice || npVoice.refAudio ? 'a escolhida abaixo' : 'a voz da skill (OmniVoice/Wan2GP/API da rota)'}`)),
          h('p', { class: 'muted small' }, '“Usar o padrão” limpa o elenco fixo e volta à voz da skill.'));
        /* o seletor real de vozes (arquivos da pasta voices + vozes de API) entra aqui, o mesmo da gaveta */
        body.append(h('div', { class: 'muted small' }, 'Voz da narração'), voiceBox);
      } else if (step === 4) {
        body.replaceChildren(
          h('h3', {}, '05 · Áudio e estilo'), h('p', { class: 'muted' }, 'Trilha, efeitos e legendas. Tudo com padrão.'),
          h('div', { class: 'muted small' }, 'Trilha'),
          h('div', { class: 'np-gcards' },
            audioCard('Da rota', 'a trilha que a skill/rota já define', () => !codeMusicCb.checked, () => { codeMusicCb.checked = false; }),
            audioCard('Por código', 'offline, duração exata, sem IA', () => codeMusicCb.checked, () => { codeMusicCb.checked = true; })),
          h('div', { class: 'muted small' }, 'Legendas'),
          h('div', { class: 'np-gcards' },
            audioCard('Não', 'sem legendas', () => subsSel.value === 'off', () => { subsSel.value = 'off'; }),
            audioCard('Arquivo .srt', 'para YouTube/player', () => subsSel.value === 'srt', () => { subsSel.value = 'srt'; }),
            audioCard('No vídeo', 'gravadas na imagem', () => subsSel.value === 'burn', () => { subsSel.value = 'burn'; })),
          h('div', { class: 'row' },
            h('label', { title: 'Fonte da legenda (a mesma no .ass do vídeo final)' }, 'Fonte', mirrorSelect(subsFont, SUBTITLE_FONTS.map((f) => [f.id, f.label] as [string, string]))),
            h('label', { title: 'Estilo da legenda (vazio usa o do canal/skill)' }, 'Estilo', mirrorSelect(subsKind, [['', 'estilo do canal/skill'], ...SUB_KINDS as Array<[string, string]>])),
            h('label', { title: 'Posição da legenda (📱 Instagram: altura das legendas dos dramas curtos)' }, 'Posição', mirrorSelect(subsPos, [['', 'embaixo (padrão)'], ['instagram', '📱 Instagram (altura dos dramas curtos)'], ['middle', 'no meio'], ['top', 'em cima']] as Array<[string, string]>))),
          h('div', { class: 'muted small' }, `paleta: ${palOn.checked ? 'fixa' : 'automática'} · estilo de imagem: ${styleRef ? 'com referência' : 'sem referência'} (muda na gaveta Estilo e imagem)`));
      } else {
        if (!ttMark.parentNode && titleThumbCard.parentNode) titleThumbCard.before(ttMark);
        body.replaceChildren(h('h3', {}, '06 · Revisão'), h('p', { class: 'muted' }, 'O que vai ser gerado, o custo e o botão de criar. Capriche no título e na thumbnail: são eles que decidem o clique.'), review.cloneNode(true) as HTMLElement,
          titleThumbCard,
          h('div', { class: 'muted small' }, `🎛 Provedores: ${providers?.label ?? 'como a rota define'}`), usaBox);
        paintUsability();
      }
    };
    const goStep = (d: number) => { step = Math.max(0, Math.min(5, step + d)); paint(); };
    /* quem vai rodar de fato: o 1º provedor utilizável de cada etapa; avisa os pulados (sem chave, não instalado) */
    const usaBox = h('div', { class: 'card np-usability', id: 'np-g-usability' });
    let usaSeq = 0;
    const paintUsability = async () => {
      const seq = ++usaSeq;
      const r = effectiveRoute();
      if (!r) { usaBox.replaceChildren(h('span', { class: 'muted small' }, 'Escolha uma rota.')); return; }
      usaBox.replaceChildren(h('span', { class: 'muted small' }, 'Conferindo os provedores…'));
      const steps = r.steps.filter((st) => st.enabled && st.bindings.length).map((st) => ({ id: st.id, label: st.label, bindings: st.bindings }));
      const res = (await guard(() => (forge as unknown as Record<string, (x: unknown) => Promise<unknown>>)['routeUsability']!(steps))) as Array<{ id: string; label: string; use?: string; skipped: Array<{ label: string; reason: string }> }> | undefined;
      if (seq !== usaSeq || !res) return;
      const bad = res.filter((x) => !x.use), warn = res.filter((x) => x.use && x.skipped.length);
      usaBox.replaceChildren(
        h('strong', {}, bad.length ? '✗ Há etapa sem provedor que possa rodar' : warn.length ? '⚠ Alguns provedores serão pulados' : '✓ Todos os provedores podem rodar'),
        ...bad.map((x) => h('div', { class: 'np-usa bad' }, `✗ ${x.label}: ${x.skipped.map((s) => `${s.label} (${s.reason})`).join(' · ')} — escolha outro em "Escolher provedores…"`)),
        ...warn.map((x) => h('div', { class: 'np-usa warn' }, `⚠ ${x.label}: pula ${x.skipped.map((s) => `${s.label} (${s.reason})`).join(', ')} → usa ${x.use}`)),
        ...(!bad.length && !warn.length ? [h('div', { class: 'muted small' }, `${res.length} etapa(s) conferidas: o primeiro provedor de cada uma pode rodar.`)] : []));
    };
    onProvidersChanged = () => { if (guided && step === 2) void paintUsability(); };
    const restoreProv = () => {
      if (ttMark.parentNode) { ttMark.after(titleThumbCard); ttMark.remove(); }
      if (provMark.parentNode) { provMark.after(provBox); provMark.remove(); }
      if (fbMark.parentNode) { fbMark.after(npFallbackBox); fbMark.remove(); }
    };
    let bg: HTMLElement | undefined;
    const close = () => { voiceHome?.append(voiceBox); restoreProv(); onProvidersChanged = () => {}; bg?.remove(); guided = null; };
    next.addEventListener('click', () => void guard(async () => {
      if (step < 5) { goStep(1); return; }
      const p = await make();
      close();
      current = p; selected = []; go('editor');
    }));
    back.addEventListener('click', () => goStep(-1));
    def.addEventListener('click', () => {
      if (step === 2) { providers = undefined; const kk = skills.find((x) => x.id === skill.value); if (kk?.routeId) { route.value = kk.routeId; route.dispatchEvent(new Event('change', { bubbles: true })); } paintRoutePlan(); }
      else if (step === 3) { pickedChars.clear(); repaintChars(); voiceBox.reset?.(); paintVoice(); }
      else if (step === 4) { codeMusicCb.checked = false; subsSel.value = cfg?.defaults?.subtitles ?? 'off'; audioFirstCb.checked = cfg?.defaults?.audioFirst ?? true; }
      for (const p of sums) p(); paint();
    });
    bg = h('div', { class: 'modal-bg', id: 'np-guided', onclick: (e) => { if (e.target === bg) close(); } },
      h('div', { class: 'modal np-guided-modal' },
        h('div', { class: 'row' }, h('h3', { class: 'grow' }, 'Novo projeto — guiado'), dots, h('button', { onclick: () => close() }, '✕')),
        h('div', { class: 'np-guided' }, body, prev),
        h('div', { class: 'row actions' }, back, h('span', { class: 'sp' }), def, h('button', { onclick: () => close() }, 'Fechar'), next)));
    guided = bg;
    document.body.append(bg);
    paint();
  }

  const outer = main.querySelector(':scope > .card') as HTMLElement | null;
  if (outer) {
    const kids = Array.from(outer.children) as HTMLElement[];
    const rowOf = (el: Element | null) => (el?.closest('.row') as HTMLElement | null);
    const labelOf = (el: Element | null) => (el?.closest('label') as HTMLElement | null);
    /* só reorganiza se TODOS os controles esperados existem (nada é movido pela metade) */
    const prodRow = (maxMin.closest('label')?.parentElement as HTMLElement | null);
    const ready = !!(rowOf(name) && idea.closest('label') && rowOf(skill) && info && rowOf(aspect) && prodRow && labelOf(agySel) && labelOf(autoUp) && rowOf(orch) && create.closest('.row'));
    if (ready) {
      const iTeam = kids.indexOf(teamInfo);
      const form = h('div', { class: 'np-form', id: 'np-form' },
      h('div', { class: 'card np-essential' },
        rowOf(name)!, titleBox, idea.closest('label') as HTMLElement, rowOf(skill)!, info, episodeBox, rowOf(aspect)!, titleThumbCard),
      drawer('np-g-cast', 'Elenco e voz', castSum, charsBox, labelOf(faceSheetsCb), castBox, voiceBox, foldBox),
      drawer('np-g-style', 'Estilo e imagem', styleSum, labelOf(fightPiCb), rowOf(visualSel), visualCard, styleBox, paletteCard, mixBox, rowOf(scriptStyle)!, rowOf(periodSel), labelOf(promptList)),
      drawer('np-g-audio', 'Áudio e trilha', audioSum, musicBox, labelOf(subsSel), labelOf(subsFont), labelOf(subsKind), labelOf(subsPos), labelOf(audioFirstCb), labelOf(codeMusicCb), labelOf(musicOnCb), labelOf(nameCardsCb), labelOf(dramaSfxCb), wmRow),
      drawer('np-g-catalog', 'Diretrizes 11/2026 · disclosure · gerador', () => `${discLabel.value.trim() || 'sem disclosure'}${genOn.checked ? ` · ${genFamily.value}/${genModel.value.trim() || 'sem ID'}` : ''}`, catalogBox),
      drawer('np-g-prod', 'Produção', prodSum, routePlan, prodRow!, h('div', { class: 'row' }, labelOf(agySel), labelOf(flowSel)), labelOf(autoUp), pub.el, prod.el, mus.el, serieBox, clipBox, avatarBox, cfgBox,
        pickScript.closest('.refbox')?.parentElement as HTMLElement | null, pickAttachFiles.closest('.refbox')?.parentElement as HTMLElement | null,
        rowOf(orch)!, teamInfo),
      drawer('np-g-plugins', 'Plugins e estilos', plugSum, iTeam >= 0 ? kids[iTeam + 1] ?? null : null),
      review,
      create.closest('.row') as HTMLElement);
    voiceHome = voiceBox.parentElement as HTMLElement | null;
    { const chl = labelOf(chSel); if (chl) chSlot.replaceChildren(chl); }
    refreshSums = () => { for (const p of sums) p(); };
    form.addEventListener('input', () => { for (const p of sums) p(); });
    form.addEventListener('change', () => { for (const p of sums) p(); });
    main.replaceChildren(
      h('div', { class: 'row np-head' }, h('h2', { class: 'grow' }, 'Novo projeto'), modeLbl,
        h('button', { class: 'small', id: 'np-guided-open', onclick: () => { mode = 'guided'; localStorage.setItem(modeKey, mode); paintMode(); openGuided(); } }, '🧭 Guiado'),
        h('button', { class: 'small', id: 'np-expert', onclick: () => { mode = 'expert'; localStorage.setItem(modeKey, mode); paintMode(); guided?.remove(); guided = null; } }, '🗂 Especialista')),
      form);
    for (const p of sums) p();
    if (mode === 'guided') setTimeout(() => { if (!guided) openGuided(); }, 80);
    }
  }

  paintMusic();
  if (pendingSkill && Array.from(skill.options).some((o) => o.value === pendingSkill)) { skill.value = pendingSkill; skill.dispatchEvent(new Event('change')); }
  /* sem skill escolhida: a skill PADRÃO (📌) já vem marcada */
  else if (!skill.value && defaultSkillId && Array.from(skill.options).some((o) => o.value === defaultSkillId)) { skill.value = defaultSkillId; skill.dispatchEvent(new Event('change')); }
  pendingSkill = undefined;
  if (pendingFold) {
    const wanted = pendingFold;
    pendingFold = undefined;
    void guard(() => forge.listFolds()).then((list) => {
      const f = (list as Array<{ id: string; name: string; angle?: string; skillId?: string }>).find((x) => x.id === wanted);
      if (!f) return;
      formFold = { id: f.id, name: f.name, angle: f.angle };
      if (f.skillId && Array.from(skill.options).some((o) => o.value === f.skillId)) { skill.value = f.skillId!; skill.dispatchEvent(new Event('change')); }
      paintFold();
    }).catch(() => {});
  }
}

/* ───────── aba Lote ───────── */
function refreshQueue() { const el = $('#queue'); if (el) el.replaceWith(queueCard()); }
function queueCard(): HTMLElement {
  queue = queue.filter((id) => lastList.some((p) => p.id === id));
  saveQueue();
  const busyNow = batchRunning();
  const byId = (id: string) => lastList.find((p) => p.id === id)!;
  const move = (i: number, to: number) => { const j = Math.max(0, Math.min(queue.length - 1, to)); if (j === i) return; const [it] = queue.splice(i, 1); queue.splice(j, 0, it!); saveQueue(); refreshQueue(); };
  const conc = h('input', { type: 'number', value: String(queueConc), min: '1', max: '4', id: 'b-conc' });
  conc.addEventListener('input', () => { queueConc = Math.max(1, Math.min(4, Number(conc.value) || 1)); });
  const trs = queue.map((id, i) => {
    const p = byId(id); const st = queueStatus.get(id);
    return h('tr', { 'data-q': id },
      h('td', { class: 'muted' }, String(i + 1)),
      h('td', {}, frameCell(p)),
      h('td', {}, h('strong', {}, p.name), h('div', { class: 'muted' }, [p.skillName ?? p.videoType, p.routeName].filter(Boolean).join(' · '))),
      h('td', {}, st?.s === 'run' ? h('span', { class: 'tag running' }, 'executando') : st?.s === 'ok' ? h('span', { class: 'tag done' }, 'concluído')
        : st?.s === 'fail' ? h('span', { class: 'tag failed', title: st.err ?? '' }, 'erro' + (st.err ? ': ' + st.err.slice(0, 80) : '')) : h('span', { class: 'tag' }, 'na fila')),
      h('td', { class: 'muted' }, p.totalMs ? fmtMs(p.totalMs) : '—'),
      h('td', {}, h('div', { class: 'acts' },
        h('button', { class: 'q-top', title: 'Prioridade máxima (topo)', disabled: busyNow || i === 0, onclick: () => move(i, 0) }, '⤒'),
        h('button', { class: 'q-up', title: 'Aumentar prioridade', disabled: busyNow || i === 0, onclick: () => move(i, i - 1) }, '▲'),
        h('button', { class: 'q-down', title: 'Diminuir prioridade', disabled: busyNow || i === queue.length - 1, onclick: () => move(i, i + 1) }, '▼'),
        h('button', { class: 'q-bottom', title: 'Prioridade mínima (fim)', disabled: busyNow || i === queue.length - 1, onclick: () => move(i, queue.length - 1) }, '⤓'),
        h('button', { class: 'q-run', title: 'Executar só este agora', disabled: busyNow || p.running, onclick: () => runProject(id, p.name) }, '▶'),
        h('button', { class: 'danger q-del', title: 'Tirar do lote', disabled: busyNow && st?.s === 'run', onclick: () => { queue = queue.filter((x) => x !== id); queueStatus.delete(id); saveQueue(); refreshQueue(); } }, '✕'))));
  });
  const pending = () => queue.filter((id) => queueStatus.get(id)?.s !== 'ok');
  const addable = lastList.filter((p) => !queue.includes(p.id));
  const addSel = h('select', { id: 'b-add-sel' }, h('option', { value: '' }, addable.length ? '— projeto para adicionar —' : '(todos já estão no lote)'), ...addable.map((p) => h('option', { value: p.id }, p.name))) as HTMLSelectElement;
  return h('div', { id: 'queue' },
    h('div', { class: 'row' },
      h('button', { class: 'primary', id: 'b-run', disabled: busyNow, onclick: () => void guard(async () => {
        const ids = pending(); if (!ids.length) throw new Error('Nada pendente no lote.');
        ids.forEach((id) => queueStatus.delete(id));
        toast(`Lote iniciado (${ids.length})`);
        void forge.runBatch(ids, queueConc).then((jobs) => {
          for (const j of jobs) { if (j.ok === undefined) queueStatus.delete(j.id); else queueStatus.set(j.id, j.ok ? { s: 'ok' } : { s: 'fail', err: j.error }); }
          if (tab === 'batch') void render();
        }).catch((e) => toast((e as Error).message, true));
        refreshQueue();
      }) }, '▶ Executar lote'),
      h('label', {}, 'Simultâneos', conc),
      h('button', { class: 'danger', id: 'b-cancel', onclick: () => void forge.cancelBatch() }, 'Cancelar lote'),
      h('button', { id: 'b-retry', onclick: () => { [...queueStatus].forEach(([id, v]) => { if (v.s === 'fail') queueStatus.delete(id); }); refreshQueue(); } }, 'Reenfileirar com erro'),
      h('button', { id: 'b-clear-done', disabled: busyNow, onclick: () => { queue = queue.filter((id) => queueStatus.get(id)?.s !== 'ok'); [...queueStatus].forEach(([id, v]) => { if (v.s === 'ok') queueStatus.delete(id); }); saveQueue(); refreshQueue(); } }, 'Limpar concluídos'),
      h('button', { id: 'b-clear-all', disabled: busyNow, onclick: () => { queue = []; queueStatus.clear(); saveQueue(); refreshQueue(); } }, 'Esvaziar lote')),
    h('div', { class: 'row' }, addSel, h('button', { id: 'b-add', onclick: () => { if (addSel.value) { enqueue([addSel.value]); void render(); } } }, '＋ Adicionar ao lote'),
      busyNow ? h('span', { class: 'muted' }, 'Lote em execução: a ordem e a lista ficam travadas (use "Cancelar lote" para parar).') : h('span', { class: 'muted' }, 'A ordem da lista é a prioridade: o item 1 roda primeiro.')),
    queue.length ? h('table', { id: 'qtable' }, h('thead', {}, h('tr', {}, h('th', {}, '#'), h('th', {}, 'Frame'), h('th', {}, 'Projeto'), h('th', {}, 'Status'), h('th', {}, 'Tempo de geração'), h('th', {}, 'Prioridade / ações'))), h('tbody', {}, ...trs))
      : h('p', { class: 'muted' }, 'Lote vazio — adicione projetos acima, pelo botão "＋ Lote" na aba Projetos ou por "Criar e pôr no lote" em Novo projeto.'));
}
async function renderBatch() {
  lastList = (await guard(() => forge.listProjects())) ?? [];
  main.replaceChildren(h('h2', {}, 'Lote'), h('p', { class: 'muted' }, 'Fila de projetos executados em sequência (ou em paralelo, conforme "Simultâneos"). Aumente ou diminua a prioridade, remova itens e execute tudo com um botão.'),
    queueCard(), h('div', { id: 'batchbar', class: 'muted' }));
  updateBatchBar();
}

/* ───────── aba Editor (estilo CapCut) ───────── */
let preview: { v?: HTMLVideoElement; i?: HTMLImageElement; a?: HTMLAudioElement; x?: HTMLAudioElement; label?: HTMLElement } = {};
let playing = false;
/** Legendas sobrepostas na prévia: desligadas por padrão (botão CC liga). */
let showSubs = false;
const FX_FILTERS: Array<[string, string]> = [['none', 'Nenhum'], ['technicolor', 'Technicolor (anos 50)'], ['technicolor_faded', 'Technicolor desbotado'], ['cinematic', 'Cinematográfico'], ['teal_orange', 'Teal & orange'], ['vintage', 'Vintage'], ['matte', 'Matte'], ['dramatic', 'Dramático'],
  ['vivid', 'Vívido'], ['warm', 'Quente'], ['cool', 'Frio'], ['noir', 'Noir'], ['bw', 'Preto e branco'], ['sepia', 'Sépia'], ['blur', 'Desfoque']];
const FX_ZOOM: Array<[string, string, string]> = [['none', 'Sem movimento', '⏸️'], ['in', 'Zoom in (Ken Burns)', '🔍'], ['out', 'Zoom out', '🔭'], ['pan_left', 'Pan para a esquerda', '⬅️'], ['pan_right', 'Pan para a direita', '➡️'],
  ['pan_up', 'Pan para cima', '⬆️'], ['pan_down', 'Pan para baixo', '⬇️'], ['in_left', 'Zoom in + esquerda', '↖️'], ['in_right', 'Zoom in + direita', '↗️'],
  ['shake', 'Câmera na mão (tremor)', '📳'], ['pulse', 'Pulso (zoom na batida)', '💓'], ['drift', 'Deriva lenta', '🍃']];
/** Texturas por cena (iguais às do ffmpeg na montagem). */
const FX_TEX: Array<[string, string, string]> = [['none', 'Sem textura', '⬜'], ['static', 'Chuviscado (TV)', '📺'], ['vhs', 'VHS', '📼'], ['dust', 'Poeira + cintilação', '🌫️'],
  ['old_film', 'Filme antigo', '🎞️'], ['crt', 'Tela CRT (linhas)', '🖥️'], ['glitch', 'Glitch', '👾'], ['paper', 'Papel / granulado', '📜'], ['film_scratches', 'Arranhões de filme antigo', '🎬']];
/** Aba aberta no painel lateral do editor (lembrada entre sessões). */
let inspTab = (() => { try { return localStorage.getItem('ff.inspTab') || 'scene'; } catch { return 'scene'; } })();
const sceneStart = (p: Project, idx: number) => p.scenes.slice(0, idx).reduce((a, s) => a + dur(s), 0);
const fmtTc = (t: number) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const subStyle = (p: Project): NonNullable<Project['subtitleStyle']> => p.subtitleStyle ?? { burn: false, position: 'bottom' as const, size: 46, color: '#ffffff', box: true };
/** Tipos de legenda (iguais aos do .ass gerado na montagem). */
const SUB_KINDS: Array<[string, string]> = [['classic', 'Clássica (contorno)'], ['box', 'Tarja (fundo escuro)'], ['bold', 'Shorts (caixa alta, palavra em destaque)'],
  ['karaoke', 'Karaokê (preenche no tempo da fala)'], ['word', 'Palavra por palavra (pop)'], ['neon', 'Neon (brilho colorido)'], ['minimal', 'Minimalista (pequena, sombra)'],
  ['highlight', 'Marca-texto (palavra falada com fundo colorido)'], ['reveal', 'Revelação (palavras surgem ao serem faladas)'], ['typewriter', 'Máquina de escrever (letra por letra)'],
  ['comic', 'Cartoon (contorno grosso + sombra colorida)'], ['slide', 'Deslizando (cada frase sobe e aparece)']];
/** Palavras por bloco de legenda — o mesmo da montagem (.ass). */
const subMax = (kind: string, tall: boolean) => (kind === 'word' ? 1 : kind === 'bold' || kind === 'comic' ? 3 : kind === 'highlight' ? 4 : tall ? 4 : 6);
const SUB_UPPER = new Set(['bold', 'word', 'highlight', 'comic']);
/** Tipos em que a palavra falada se destaca (a prévia acompanha a palavra da vez). */
const SUB_WORDWISE = new Set(['bold', 'karaoke', 'highlight', 'reveal', 'typewriter']);

/** Aplica efeitos e legenda da cena na prévia (CSS), espelhando o que a montagem faz no ffmpeg. */
function decorate(el: HTMLElement, sc: Scene) {
  const e = sc.effects;
  el.classList.add('fxm');
  if (e?.filter && e.filter !== 'none') el.classList.add(`fx-${e.filter}`);
  /* tremor e pulso são cíclicos (duração própria no CSS); os outros percorrem a cena inteira */
  if (e?.zoom && e.zoom !== 'none') { el.classList.add(`kb-${e.zoom}`); if (e.zoom !== 'shake' && e.zoom !== 'pulse') el.style.animationDuration = `${dur(sc)}s`; }
  if (e?.fadeIn) el.classList.add('fade-in');
}

/**
 * Legenda na prévia, no tempo da fala: divide o texto da cena em blocos (como o .ass da montagem) e, a cada
 * instante, mostra o bloco e a palavra da vez (tempo proporcional à duração da narração).
 */
function captionPainter(cap: HTMLElement, text: string, kind: string, tall: boolean): (frac: number) => void {
  const words = text.split(/\s+/).filter(Boolean), max = subMax(kind, tall), up = SUB_UPPER.has(kind);
  const blocks: string[][] = [];
  for (let i = 0; i < words.length; i += max) blocks.push(words.slice(i, i + max));
  let last = '';
  return (frac: number) => {
    const wi = Math.min(words.length - 1, Math.max(0, Math.floor(frac * words.length)));
    const bi = Math.floor(wi / max), within = wi - bi * max, block = blocks[bi] ?? [];
    const key = `${bi}:${SUB_WORDWISE.has(kind) ? within : ''}`;
    if (key === last) return;
    last = key;
    cap.replaceChildren(...block.map((w, i) => {
      const cls = SUB_WORDWISE.has(kind) ? (i === within ? 'hl' : i > within && (kind === 'reveal' || kind === 'typewriter') ? 'hid' : i < within && kind === 'karaoke' ? 'hl' : '') : '';
      return h('span', { class: cls }, (up ? w.toUpperCase() : w) + ' ');
    }));
    if (kind === 'word' || kind === 'comic' || kind === 'slide') { cap.classList.remove('anim'); void cap.offsetWidth; cap.classList.add('anim'); }
  };
}

/** Marca d'água na prévia (mesma posição/opacidade/tamanho da montagem). */
function watermarkNode(p: Project): HTMLElement | null {
  const w = p.watermark;
  if (!w?.enabled || (!w.text && !w.image)) return null;
  const el = h('div', { class: `wm-prev wm-${w.position}` },
    w.image ? h('img', { src: forge.mediaUrl(w.image), alt: '' }) : null, w.text ? h('span', {}, w.text) : null);
  el.style.opacity = String(w.opacity);
  el.style.setProperty('--wm-size', String(w.size));
  return el;
}

/* 🎬 "Ver final": o vídeo final no palco. Enquanto ele está aberto, as teclas controlam ELE (espaço, ←/→ ±5 s,
   Shift ±1 s, Esc volta às cenas) e os atalhos de cena (trocar cena, R/M/H, S/Q/W, Delete) ficam desligados —
   antes, a seta trocava de cena e destruía o player, e o espaço tocava a cena por trás. */
let finalVideo: HTMLVideoElement | undefined;
function showFinal(file: string, episodes: Array<{ label: string; file: string }> = []) {
  stopPlay();
  const box = $('#pv-stage'); if (!box) return;
  const v = h('video', { id: 'pv-final-video', src: `${forge.mediaUrl(file)}?v=${Date.now()}`, controls: true, autoplay: true, playsinline: true, preload: 'auto' }) as HTMLVideoElement;
  v.addEventListener('error', () => toast('Não foi possível abrir o vídeo final (o arquivo mudou ou está sendo gravado). Tente de novo.', true));
  finalVideo = v;
  box.replaceChildren(v, h('div', { class: 'pv-final-bar' },
    h('button', { class: 'small', id: 'pv-final-close', onclick: () => closeFinal() }, '← Voltar às cenas'),
    ...episodes.map((e) => h('button', { class: `small pv-ep${e.file === file ? ' on' : ''}`, onclick: () => showFinal(e.file, episodes) }, e.label)),
    episodes.length ? h('button', { class: 'small', id: 'pv-ep-folder', title: 'Abrir a pasta com este vídeo selecionado', onclick: () => void guard(() => forge.autoShowFile(file)) }, '📂 Pasta') : null));
}
function closeFinal() {
  if (!finalVideo) return;
  finalVideo.pause(); finalVideo = undefined;
  showScene(current?.scenes[selIndex()] ?? current?.scenes[0]);
}

function showScene(sc: Scene | undefined, autoplay = false, enter?: { kind: string; sec: number }, offset?: number) {
  const box = $('#pv-stage'); if (!box || !current) return;
  finalVideo?.pause(); finalVideo = undefined;
  box.replaceChildren();
  preview = {};
  if (!sc) { box.append(h('div', { class: 'muted pad' }, current.scenes.length ? 'Selecione uma cena na timeline.' : 'Projeto sem cenas.')); return; }
  const vis = pickVisual(sc);
  /* camada da cena: recebe a transição de entrada (prévia aproximada do xfade) */
  const layer = h('div', { class: `pv-layer${enter ? ' tr-' + enter.kind : ''}` });
  if (enter) layer.style.animationDuration = `${enter.sec}s`;
  box.append(layer);
  if (vis?.video) { const v = h('video', { src: forge.mediaUrl(vis.path), loop: true, playsinline: true }); v.muted = true; v.volume = 0; decorate(v, sc); preview.v = v; layer.append(v); if (autoplay) void v.play().catch(() => {}); }
  else if (vis) { const i = h('img', { src: forge.mediaUrl(vis.path), alt: sc.title }); decorate(i, sc); preview.i = i; layer.append(i); }
  else layer.append(h('div', { class: 'muted pad' }, 'Sem mídia gerada para esta cena ainda. Use ▶ Executar rota ou ↻ Regenerar etapa.'));
  const fe = current.finalEffects;
  /* filtro e vinheta = trechos da timeline ativos no início desta cena */
  const at = sceneStart(current, current.scenes.indexOf(sc)) + 0.01, tot = totalOf(current);
  for (const v of segsAt(current.fxSegments, 'vignette', at, tot)) layer.append(h('div', { class: `vig vig-${v}` }));
  const flts = segsAt(current.fxSegments, 'filter', at, tot).map((v) => FILTER_CSS[v]).filter(Boolean);
  if (flts.length) layer.style.filter = flts.join(' ');
  if (fe?.grain) layer.append(h('div', { class: 'grain' }));
  if (fe?.letterbox) layer.append(h('div', { class: 'lbox' }));
  const au = pickAudio(sc);
  if (au) { const a = h('audio', { src: forge.mediaUrl(au) }); preview.a = a; box.append(a); if (autoplay) void a.play().catch(() => {}); }
  /* sem narração separada (MiniMax H3: a fala está DENTRO do clipe; arquivo do usuário): toca o áudio do próprio vídeo */
  else if (preview.v && !current.tracks?.narration?.muted && !sc.audio?.muted) { preview.v.muted = false; preview.v.volume = 1; preview.v.loop = false; }
  /* posição: o cursor dentro da cena (clicar no clipe não volta ao início) */
  { const idx = current.scenes.indexOf(sc); const off = offset ?? (cursorT - sceneStart(current, idx));
    if (off > 0.05 && off < dur(sc)) for (const m of [preview.v, preview.a, preview.x]) if (m) { const go = () => { try { m.currentTime = Math.min(off, (m.duration || off + 1) - 0.05); } catch { /* sem mídia */ } }; if (m.readyState >= 1) go(); else m.addEventListener('loadedmetadata', go, { once: true }); } }
  /* efeitos sonoros da cena tocam junto com a narração */
  const fxa = byName(sc, 'sfx.wav');
  if (fxa) { const x = h('audio', { src: forge.mediaUrl(fxa) + '?v=' + Date.now() }); x.volume = Math.min(1, current.sfxVolume ?? 0.05); preview.x = x; box.append(x); if (autoplay) void x.play().catch(() => {}); }
  const st = subStyle(current);
  const text = sc.subtitle?.trim() || sc.narration;
  /* textura da cena (aproximação em CSS do filtro do ffmpeg) */
  const tex = sc.effects?.texture;
  if (tex && tex !== 'none') { layer.classList.add(`tx-${tex}`); layer.append(h('div', { class: `txo txo-${tex}` })); }
  if (showSubs && text) {
    /* legenda em blocos como na montagem, acompanhando a fala; tamanho proporcional à altura da prévia (px de 1080 linhas) */
    const kind = st.kind ?? (st.box ? 'box' : 'classic');
    const cap = h('div', { class: `cap pos-${st.position} k-${kind}${kind === 'box' ? ' box' : ''}` });
    cap.style.color = st.color; cap.style.setProperty('--accent', st.accent ?? (kind === 'neon' ? '#00e5ff' : '#ffe14d'));
    if (subtitleFontCss(st.font)) cap.style.fontFamily = subtitleFontCss(st.font);
    const stageH = box.clientHeight || 360, tall = current.aspect === '9:16' || current.aspect === '4:5';
    const mult = kind === 'word' ? 1.6 : kind === 'bold' || kind === 'highlight' || kind === 'comic' ? (tall ? 1.05 : 1.25) : kind === 'minimal' ? 0.8 : 1;
    cap.style.fontSize = `${Math.max(9, Math.round(st.size * (stageH / 1080) * mult))}px`;
    const paint = captionPainter(cap, text, kind, tall);
    paint(0);
    if (preview.a) {
      const a = preview.a;
      a.addEventListener('timeupdate', () => { if (a.duration > 0) paint(a.currentTime / a.duration); });
    }
    box.append(cap);
  }
  const wmEl = watermarkNode(current);
  if (wmEl) box.append(wmEl);
  box.append(h('div', { class: 'scnum' }, `${sc.index}/${current.scenes.length}`));
}

function setPlayhead(t: number) {
  cursorT = Math.max(0, t);
  const ph = $('#playhead'); if (ph) ph.style.left = `${t * pxPerSec}px`;
  const tc = $('#tc'); if (tc && current) tc.textContent = `${fmtTc(t)} / ${fmtTc(current.scenes.reduce((a, s) => a + dur(s), 0))}`;
}

async function playAll(from: number, offset = 0) {
  if (!current) return;
  const token = ++playToken;
  playing = true; paintTransport();
  const p = current;
  for (let i = Math.max(0, from); i < p.scenes.length; i++) {
    if (token !== playToken) return;
    const sc = p.scenes[i]!;
    selected = [sc.id]; anchor = sc.id;
    document.querySelectorAll('.clip').forEach((c) => c.classList.toggle('sel', (c as HTMLElement).dataset['id'] === sc.id));
    // transição de entrada = a transição escolhida na cena anterior
    const prevFx = i > from ? p.scenes[i - 1]?.effects : undefined;
    const off = i === from ? Math.max(0, Math.min(dur(sc) - 0.05, offset)) : 0;
    showScene(sc, true, prevFx?.transition && prevFx.transition !== 'none' && !off ? { kind: prevFx.transition, sec: prevFx.transitionSec ?? 0.6 } : undefined, off);
    const t0 = performance.now() - off * 1000, base = sceneStart(p, i);
    let raf = 0;
    const tick = () => { if (token !== playToken) return; const a = preview.a ?? (preview.v && !preview.v.muted ? preview.v : undefined); setPlayhead(base + Math.min(dur(sc), a && !a.paused ? a.currentTime : (performance.now() - t0) / 1000)); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    await new Promise<void>((res) => {
      const a = preview.a;
      const t = window.setTimeout(res, (dur(sc) - off) * 1000 + 100);
      if (a) a.addEventListener('ended', () => { window.clearTimeout(t); res(); }, { once: true });
    });
    cancelAnimationFrame(raf);
  }
  if (token === playToken) { playing = false; paintTransport(); setPlayhead(p.scenes.reduce((a, s) => a + dur(s), 0)); }
}
function stopPlay() { playToken++; playing = false; preview.a?.pause(); preview.x?.pause(); preview.v?.pause(); paintTransport(); }

/** Reproduz SOMENTE a cena indicada (vídeo + narração), parando no fim dela. */
async function playScene(idx: number) {
  if (!current || !current.scenes[idx]) return;
  const token = ++playToken;
  playing = true; paintTransport();
  const p = current;
  const sc = p.scenes[idx]!;
  selected = [sc.id]; anchor = sc.id;
  document.querySelectorAll('.clip').forEach((c) => c.classList.toggle('sel', (c as HTMLElement).dataset['id'] === sc.id));
  showScene(sc, true);
  const t0 = performance.now(), base = sceneStart(p, idx);
  let raf = 0;
  const tick = () => {
    if (token !== playToken) return;
    const a = preview.a;
    setPlayhead(base + Math.min(dur(sc), a && !a.paused ? a.currentTime : (performance.now() - t0) / 1000));
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  await new Promise<void>((res) => {
    const a = preview.a;
    const t = window.setTimeout(res, dur(sc) * 1000 + 150);
    if (a) a.addEventListener('ended', () => { window.clearTimeout(t); res(); }, { once: true });
  });
  cancelAnimationFrame(raf);
  if (token === playToken) { playing = false; paintTransport(); }
}
const selIndex = () => current ? Math.max(0, current.scenes.findIndex((s) => s.id === selected[0])) : 0;
function jump(d: number) {
  if (!current || !current.scenes.length) return;
  const i = Math.max(0, Math.min(current.scenes.length - 1, selIndex() + d));
  if (playing) void playScene(i); else { selected = [current.scenes[i]!.id]; anchor = selected[0]; renderEditor(true); }
}
function paintTransport() {
  const b = $('#pv-play'); if (!b) return;
  b.replaceChildren(icon(playing ? 'pause' : 'play', true));
  b.classList.toggle('on', playing);
}

/** Seletor de efeitos sonoros da biblioteca (gerados por código): chips com prévia ▶ e campo avançado. */
function sfxPicker(initial: string[]): { el: HTMLElement; value: () => string[]; sync: () => boolean } {
  let list = [...initial];
  const sync = h('input', { type: 'checkbox', 'data-field': 'sfx-sync' }) as HTMLInputElement; sync.checked = true;
  const adv = h('input', { class: 'wide', 'data-field': 'sfx-adv', placeholder: 'Avançado: nome, nome@segundos ou nome:palavra — separados por vírgula' }) as HTMLInputElement;
  const grid = h('div', { class: 'sfxgrid' });
  let audio: HTMLAudioElement | undefined;
  const paint = () => {
    adv.value = list.join(', ');
    grid.replaceChildren(...sfxLib.map((d) => {
      const on = list.some((x) => x.split(/[@:]/)[0] === d.id);
      return h('div', { class: `sfxchip${on ? ' on' : ''}`, 'data-sfx': d.id, title: d.tags },
        h('button', { class: 'sfxplay', title: 'ouvir', onclick: () => void guard(async () => { audio?.pause(); audio = new Audio(forge.mediaUrl(await forge.sfxPreview(d.id))); await audio.play(); }) }, '▶'),
        h('button', { class: 'sfxtoggle', onclick: () => { list = on ? list.filter((x) => x.split(/[@:]/)[0] !== d.id) : [...list, d.id]; paint(); } }, `${d.icon} ${d.label}`));
    }));
  };
  adv.addEventListener('change', () => { list = adv.value.split(',').map((x) => x.trim()).filter(Boolean); paint(); });
  void loadSfxLib().then(paint);
  paint();
  return { el: h('div', { class: 'sfxpicker' },
    h('label', { class: 'inline chk tgl sfxsync' }, sync, '🎯 Sincronizar com o que acontece na cena (a IA lê o visual, o movimento, a animação e a fala e põe cada som no instante do evento). Sem sons marcados, a IA escolhe.'),
    h('p', { class: 'muted' }, 'Sons sintetizados pelo app (sem download nem API). Sem sincronizar: sem instante tocam no início da cena; "crunch:mastigar" toca quando a palavra é dita; "impact@2.5" aos 2,5 s.'), grid, adv),
    value: () => list, sync: () => sync.checked };
}

/** Aplica efeitos às cenas e regera a faixa de som delas: sincronizados pela IA com o visual, ou exatamente como escritos. */
async function applySceneSfx(p: Project, ids: string[], list: string[], sync: boolean) {
  if (sync) { const r = await forge.sfxFit(p.id, ids, { names: list }); current = r.project; return r.result; }
  for (const id of ids) current = (await forge.updateScene(p.id, id, { sfx: list }, false)).project;
  const r = await forge.sfxApply(p.id, ids); current = r.project; return r.result;
}

/** Editar os efeitos sonoros de uma ou várias cenas e gerar a faixa na hora. */
function openSfxDialog(p: Project, ids: string[]) {
  const scs = p.scenes.filter((s) => ids.includes(s.id)); if (!scs.length) return;
  const picker = sfxPicker(scs.length === 1 ? sceneSfx(scs[0]!) : []);
  const close = () => bg.remove();
  const bg = h('div', { class: 'modal-bg', id: 'sfx-modal', onclick: (e) => { if (e.target === bg) close(); } },
    h('div', { class: 'modal regenbox' },
      h('div', { class: 'row' }, h('h3', {}, `🔊 Efeitos sonoros — ${scs.length > 1 ? `${scs.length} cenas` : `cena ${scs[0]!.index}`}`), h('span', { class: 'sp' }), h('button', { onclick: close }, '✕')),
      picker.el,
      h('div', { class: 'row actions' }, h('span', { class: 'sp' }), h('button', { onclick: close }, 'Cancelar'),
        h('button', { class: 'primary', id: 'sfx-save', onclick: () => void guard(async () => {
          close(); busy = picker.sync() ? 'Sincronizando efeitos com o visual e regerando a(s) cena(s)…' : 'Gerando efeitos sonoros…'; renderEditor(true);
          try { const r = await applySceneSfx(p, scs.map((s) => s.id), picker.value(), picker.sync()); toast(`Cena(s) regerada(s) com efeitos: ${Object.values(r).join(' · ')}. ▶ para ouvir; renderize o final para gravar no vídeo.`); }
          finally { busy = ''; renderEditor(true); }
        }) }, 'Salvar e gerar'))));
  document.body.append(bg);
}

/**
 * Slider de volume das faixas (narração, efeitos, música): trilho preenchido até o valor, % grande e dB, marca do
 * padrão, mudo, voltar ao padrão (↺ ou duplo clique), roda do mouse (±5%) e setas. A prévia muda na hora; o vídeo
 * muda na próxima renderização.
 */
function volSlider(o: { key: 'narr' | 'sfx' | 'music'; label: string; icon: string; value: number | undefined; def: number; max: number;
  onPreview?: (v: number) => void; onSave: (v: number | null) => Promise<void> | void; extra?: HTMLElement | null }): HTMLElement {
  const muted = o.value === 0, pct = Math.round((o.value ?? o.def) * 100), maxPct = Math.round(o.max * 100), defPct = Math.round(o.def * 100);
  const range = h('input', { type: 'range', min: '0', max: String(maxPct), step: '1', value: String(muted ? 0 : pct), 'data-field': `${o.key}-vol`, title: `${o.label}: arraste, use a roda do mouse ou as setas · duplo clique volta a ${defPct}%` }) as HTMLInputElement;
  const num = h('span', { class: 'vnum' }), db = h('span', { class: 'vdb' });
  const paint = () => {
    const v = Number(range.value);
    range.style.setProperty('--pct', `${(v / maxPct) * 100}%`);
    range.style.setProperty('--def', `${(defPct / maxPct) * 100}%`);
    range.classList.toggle('hot', v > 100);
    num.textContent = v === 0 ? 'mudo' : `${v}%`;
    db.textContent = v === 0 ? '−∞ dB' : `${(20 * Math.log10(v / 100)).toFixed(1).replace('.', ',')} dB`;
  };
  paint();
  let saveT = 0;
  const commit = () => { window.clearTimeout(saveT); saveT = window.setTimeout(() => void guard(async () => { await o.onSave(Number(range.value) / 100); }), 350); };
  range.addEventListener('input', () => { paint(); o.onPreview?.(Number(range.value) / 100); });
  range.addEventListener('change', commit);
  range.addEventListener('dblclick', () => { range.value = String(defPct); paint(); o.onPreview?.(o.def); void guard(async () => { await o.onSave(null); }); });
  range.addEventListener('wheel', (e) => { e.preventDefault(); range.value = String(Math.max(0, Math.min(maxPct, Number(range.value) + (e.deltaY < 0 ? 5 : -5)))); paint(); o.onPreview?.(Number(range.value) / 100); commit(); }, { passive: false });
  return h('div', { class: `tname mhead vol-${o.key}` },
    h('span', { class: 'vlabel' }, `${o.icon} ${o.label}`),
    h('button', { class: `small mute${muted ? ' on' : ''}`, 'data-act': `${o.key}-mute`, title: muted ? 'Tirar do mudo' : 'Mutar', onclick: () => void guard(async () => { await o.onSave(muted ? o.def : 0); }) }, muted ? '🔇' : '🔊'),
    h('span', { class: 'vwrap' }, range), num, db,
    o.value !== undefined && o.value !== o.def ? h('button', { class: 'small', title: `Voltar a ${defPct}%`, onclick: () => void guard(async () => { await o.onSave(null); }) }, '↺') : null,
    o.extra ?? null);
}
const volSave = (p: Project, field: 'narrationVolume' | 'sfxVolume' | 'musicVolume', what: string) => async (v: number | null) => {
  current = await forge.updateProject(p.id, { [field]: v });
  toast(v === 0 ? `${what} no mudo. Renderize o final para aplicar.` : `Volume ${what === 'Música' ? 'da música' : what === 'Narração' ? 'da narração' : 'dos efeitos'} salvo${v === null ? ' (padrão)' : `: ${Math.round(v * 100)}%`}. Renderize o final para aplicar.`);
  renderEditor(true);
};
/** Faixa da narração: volume 0–150% (padrão 100%). */
const narrHead = (p: Project) => volSlider({ key: 'narr', label: 'Narração', icon: '🎙️', value: p.narrationVolume, def: 1, max: 1.5,
  onPreview: (v) => { if (preview.a) preview.a.volume = Math.min(1, v); }, onSave: volSave(p, 'narrationVolume', 'Narração') });
/** Faixa de efeitos: volume 0–150% (padrão 5%). */
const sfxHead = (p: Project) => volSlider({ key: 'sfx', label: 'Efeitos sonoros', icon: '💥', value: p.sfxVolume, def: 0.05, max: 1.5,
  onPreview: (v) => { if (preview.x) preview.x.volume = Math.min(1, v); }, onSave: volSave(p, 'sfxVolume', 'Efeitos sonoros') });
/** Faixa de música: volume 0–150% (padrão 5%). */
const musicHead = (p: Project) => volSlider({ key: 'music', label: 'Música', icon: '🎵', value: p.musicVolume, def: 0.05, max: 1.5,
  onSave: volSave(p, 'musicVolume', 'Música'),
  extra: h('button', { class: 'small', 'data-act': 'music-edit', title: 'Adicionar, trocar, gerar ou remover a trilha sonora', onclick: () => void openMusicDialog(p) }, 'trocar trilha') });

/** Ferramentas da timeline: dividir e cortar no cursor, inserir clipe (empurra o resto), duplicar e excluir. */
function tlTools(p: Project): HTMLElement {
  const i = selIndex(), sc = p.scenes[i], a = sc ? sceneStart(p, i) : 0, rel = cursorT - a, len = sc ? dur(sc) : 0;
  const inside = !!sc && rel > 0.2 && rel < len - 0.2 && selected.length === 1;
  const act = (msg: string, fn: () => Promise<Project>) => () => void guard(async () => { stopPlay(); current = await fn(); media = await forge.projectMedia(p.id); toast(msg); renderEditor(true); });
  const split = act('Clipe dividido no cursor.', async () => { const r = await forge.splitScene(p.id, sc!.id, rel); selected = [r.scene.id]; anchor = r.scene.id; return r.project; });
  const cutIn = act('Início do clipe cortado — o resto da timeline foi puxado.', () => forge.trimScene(p.id, sc!.id, { cutStart: rel }));
  const cutOut = act('Fim do clipe cortado — o resto da timeline foi puxado.', () => forge.trimScene(p.id, sc!.id, { cutEnd: len - rel }));
  const insert = (where: Parameters<typeof forge.insertClip>[1]) => void guard(async () => {
    menu.classList.remove('open'); stopPlay();
    const r = await forge.insertClip(p.id, where); if (!r) return;
    current = r.project; selected = [r.scene.id]; anchor = r.scene.id; cursorT = sceneStart(current, current.scenes.findIndex((x) => x.id === r.scene.id));
    media = await forge.projectMedia(p.id);
    toast(`Clipe "${r.scene.title}" inserido (${dur(r.scene).toFixed(1)} s) — o que vinha depois foi empurrado. Renderize o final para gravar.`); renderEditor(true);
  });
  const menu = h('div', { class: 'tl-menu' },
    h('button', { 'data-act': 'ins-start', onclick: () => insert({ at: 'start' }) }, '⏮ No início do vídeo'),
    h('button', { 'data-act': 'ins-cursor', onclick: () => insert({ at: 'time', time: cursorT }) }, `⌖ No cursor (${cursorT.toFixed(1).replace('.', ',')} s${inside ? ' — divide o clipe' : ''})`),
    sc ? h('button', { 'data-act': 'ins-before', onclick: () => insert({ at: 'before', sceneId: sc.id }) }, `↤ Antes da cena ${sc.index}`) : null,
    sc ? h('button', { 'data-act': 'ins-after', onclick: () => insert({ at: 'after', sceneId: sc.id }) }, `↦ Depois da cena ${sc.index}`) : null,
    h('button', { 'data-act': 'ins-end', onclick: () => insert({ at: 'end' }) }, '⏭ No fim do vídeo'));
  const insBtn = h('button', { class: 'tool', 'data-act': 'tl-insert', title: 'Inserir um vídeo ou imagem do computador: tudo o que vem depois é empurrado (ripple)', onclick: (e) => { e.stopPropagation(); menu.classList.toggle('open'); } }, '＋ Inserir clipe ▾');
  document.addEventListener('click', () => menu.classList.remove('open'), { once: true });
  const why = !sc ? 'Selecione um clipe' : selected.length > 1 ? 'Selecione um clipe só' : 'Clique dentro do clipe (longe das bordas) para pôr o cursor';
  return h('div', { class: 'tl-tools', id: 'tl-tools' },
    h('button', { class: 'tool', 'data-act': 'tl-split', disabled: !inside, title: inside ? `Dividir a cena ${sc!.index} em ${rel.toFixed(2).replace('.', ',')} s (S)` : why, onclick: split }, '✂ Dividir'),
    h('button', { class: 'tool', 'data-act': 'tl-cut-in', disabled: !inside, title: inside ? `Cortar o início até o cursor — tira ${rel.toFixed(2).replace('.', ',')} s (Q)` : why, onclick: cutIn }, '⇤ Cortar início'),
    h('button', { class: 'tool', 'data-act': 'tl-cut-out', disabled: !inside, title: inside ? `Cortar do cursor até o fim — tira ${(len - rel).toFixed(2).replace('.', ',')} s (W)` : why, onclick: cutOut }, 'Cortar fim ⇥'),
    h('span', { class: 'tl-ins' }, insBtn, menu),
    h('button', { class: 'tool', 'data-act': 'tl-dup', disabled: !sc || selected.length !== 1, title: 'Duplicar o clipe (a cópia entra logo depois e empurra o resto)', onclick: act('Clipe duplicado.', () => forge.duplicateScene(p.id, sc!.id)) }, '⧉ Duplicar'),
    h('button', { class: 'tool danger', 'data-act': 'tl-del', disabled: !selected.length, title: 'Excluir os clipes selecionados e puxar o resto da timeline (Delete)', onclick: () => $<HTMLButtonElement>('.del-scene')?.click() }, '🗑 Excluir'),
    h('span', { class: 'tl-cursor muted' }, `cursor ${fmtTc(cursorT)}.${String(Math.floor((cursorT % 1) * 10))}`),
    h('span', { class: 'sp' }),
    h('button', { class: 'tool', 'data-act': 'exp-davinci', title: 'Exporta a timeline (XML) com os clipes, a narração, os efeitos, a música e as legendas para o DaVinci Resolve', onclick: () => void exportTo(p, 'davinci') }, '⇪ DaVinci Resolve'),
    h('button', { class: 'tool', 'data-act': 'exp-premiere', title: 'Exporta a sequência (XML) com os clipes, as faixas de áudio e as legendas para o Adobe Premiere Pro', onclick: () => void exportTo(p, 'premiere') }, '⇪ Premiere'),
    h('button', { class: 'tool', 'data-act': 'exp-capcut', title: 'Exporta uma pasta pronta para o CapCut: clipes numerados, faixas de áudio e legendas .srt', onclick: () => void exportTo(p, 'capcut') }, '⇪ CapCut'));
}
async function exportTo(p: Project, target: 'davinci' | 'capcut' | 'premiere') {
  await guard(async () => {
    busy = `Exportando para ${target === 'davinci' ? 'o DaVinci Resolve' : target === 'premiere' ? 'o Premiere Pro' : 'o CapCut'}…`; renderEditor(true);
    try { const r = await forge.exportEditor(p.id, target); toast(`Exportado: ${r.dir}${r.notes.length ? ` (${r.notes.join('; ')})` : ''} — veja COMO-IMPORTAR.txt`); }
    finally { busy = ''; renderEditor(true); }
  });
}
/** Rótulo da barra da trilha: o filme do kit traz a trilha do próprio motor (não fica em out/music.*). */
const musicBarLabel = (p: Project) => media.music ? `♪ ${basename(media.music)}`
  : media.final && (p.route?.steps ?? []).some((s) => s.bindings.some((b) => b.type === 'builtin' && b.tool === 'kit-film'))
    ? '♪ trilha do motor — clique para trocar' : '+ trilha sonora';

/** Trilha sonora: ouvir a atual, escolher um arquivo, gerar por código (ou outra variação) — e aplicar no vídeo final. */
async function openMusicDialog(p: Project) {
  const moods = (await guard(() => forge.musicMoods())) ?? [];
  const mood = h('select', { id: 'mus-mood' }, ...moods.map((m) => h('option', { value: m.id }, m.label))) as HTMLSelectElement;
  const label = () => (media.music ? `Trilha atual: ♪ ${basename(media.music)}` : 'Sem trilha sonora ainda — escolha um arquivo ou gere por código.');
  const cur = h('p', { class: 'muted', id: 'mus-cur' }, label());
  const player = h('audio', { id: 'mus-player', controls: true, preload: 'metadata', class: 'mus-player' }) as HTMLAudioElement;
  const clear = h('button', { id: 'mus-clear', class: 'danger', onclick: () => void guard(async () => { player.pause(); await forge.musicClear(p.id); await refresh('Trilha removida'); }) }, '✕ Remover trilha');
  const close = () => { player.pause(); bg.remove(); };
  const paint = () => {
    cur.textContent = label();
    if (media.music) { player.style.display = ''; player.src = `${forge.mediaUrl(media.music)}?v=${Date.now()}`; }
    else { player.pause(); player.style.display = 'none'; player.removeAttribute('src'); }
    clear.style.display = media.music ? '' : 'none';
  };
  const refresh = async (msg: string) => { media = await forge.projectMedia(p.id); paint(); toast(msg); renderEditor(true); };
  const gen = (variant: number) => void guard(async () => {
    busy = variant ? 'Gerando outra trilha…' : 'Gerando trilha por código…'; renderEditor(true);
    try {
      const f = await forge.musicCode(p.id, mood.value, variant);
      await refresh(variant ? `Outra trilha (${mood.value}): ${basename(f)} — ouça antes de aplicar` : `Trilha gerada: ${basename(f)} — ouça antes de aplicar`);
      player.play().catch(() => undefined);
    } finally { busy = ''; renderEditor(true); }
  });
  const apply = () => void guard(async () => {
    close(); busy = 'Aplicando a trilha no vídeo final…'; renderEditor(true);
    try { const r = await forge.applyMusic(p.id); if (!r.ok) toast(r.error ?? 'falhou', true); else toast(r.message ? `Vídeo final atualizado: ${r.message}` : 'Vídeo final renderizado com a trilha'); }
    finally { busy = ''; current = await forge.getProject(p.id); media = await forge.projectMedia(p.id); renderEditor(true); }
  });
  const applyNote = !p.scenes.length && (p.route?.steps ?? []).some((s) => s.bindings.some((b) => b.type === 'builtin' && b.tool === 'kit-film'))
    ? 'Aplicar regera o filme com a trilha escolhida a partir do storyboard já escrito: o storyboard e os efeitos sonoros das cenas não mudam (pode levar alguns minutos, o tempo do render).'
    : p.scenes.length ? 'Aplicar remonta o vídeo final com a trilha (as cenas não são refeitas).'
      : 'Aplicar remixa o vídeo final na hora: a animação fica como está (se o vídeo não tem narração, o áudio antigo do motor sai e entra só esta trilha).';
  const bg = h('div', { class: 'modal-bg', id: 'music-modal', onclick: (e) => { if (e.target === bg) close(); } },
    h('div', { class: 'modal regenbox' },
      h('div', { class: 'row' }, h('h3', {}, '🎵 Trilha sonora'), h('span', { class: 'sp' }), h('button', { onclick: close }, '✕')),
      cur, player,
      h('div', { class: 'row' },
        h('button', { id: 'mus-pick', title: 'mp3, wav, m4a, ogg, flac ou aac — a cópia fica na pasta do projeto', onclick: () => void guard(async () => { const f = await forge.musicPick(p.id); if (f) await refresh(`Trilha trocada: ${basename(f)} — ouça antes de aplicar`); }) }, '📁 Escolher arquivo…'),
        clear),
      h('div', { class: 'row' }, h('label', { class: 'grow' }, 'Gerar por código (sem internet, duração do vídeo)', mood),
        h('button', { id: 'mus-gen', onclick: () => gen(0) }, '🎼 Gerar'),
        h('button', { id: 'mus-gen2', title: 'Outra trilha do mesmo clima (progressão e andamento diferentes)', onclick: () => gen(1 + Math.floor(Math.random() * 24)) }, '🎲 Gerar outra')),
      h('label', { class: 'inline chk', title: 'Ao produzir (ou refazer a etapa de trilha), a trilha sai por código em vez da IA/biblioteca da rota' },
        h('input', { type: 'checkbox', id: 'mus-code-auto', checked: !!p.codeMusic, onchange: (e: Event) => void guard(async () => {
          current = await forge.updateProject(p.id, { codeMusic: (e.target as HTMLInputElement).checked });
          toast((e.target as HTMLInputElement).checked ? 'A produção vai gerar a trilha por código' : 'A produção volta a usar a trilha da rota');
        }) }), '🎼 Sempre gerar a trilha por código neste projeto'),
      h('p', { class: 'muted' }, applyNote),
      h('div', { class: 'row actions' }, h('span', { class: 'sp' }), h('button', { onclick: close }, 'Fechar'),
        h('button', { class: 'primary', id: 'mus-apply', disabled: !media.final && !p.scenes.length, onclick: apply }, '✔ Aplicar no vídeo final'))));
  document.body.append(bg);
  paint();
}

/** Variação: novo projeto a partir deste, trocando skill/estilo, rota, formato, idioma ou duração. */
async function openDeriveDialog(row: ProjectRow) {
  const [meta, src] = await Promise.all([forge.meta(), forge.getProject(row.id)]);
  const skill = h('select', { id: 'drv-skill' }, ...meta.skills.map((k) => h('option', { value: k.id }, `${k.builtin ? '' : '★ '}${k.name}`))) as HTMLSelectElement;
  skill.value = src.skillId ?? meta.skills[0]?.id ?? '';
  const route = h('select', { id: 'drv-route' }, ...meta.routes.map((r) => h('option', { value: r.id }, r.name))) as HTMLSelectElement;
  route.value = src.routeId;
  const name = h('input', { id: 'drv-name', class: 'wide', value: `${src.name} — variação` }) as HTMLInputElement;
  const aspect = h('select', { id: 'drv-aspect' }, ...['16:9', '9:16', '1:1', '4:5'].map((a) => h('option', { value: a }, a))) as HTMLSelectElement; aspect.value = src.aspect;
  const lang = h('select', { id: 'drv-lang' }, ...LANGUAGES.map(([v, l]) => h('option', { value: v }, l))) as HTMLSelectElement; lang.value = src.language;
  const dur = h('input', { id: 'drv-dur', type: 'number', min: '5', class: 'num', value: String(src.targetDurationSec) }) as HTMLInputElement;
  const style = h('textarea', { id: 'drv-style', rows: '2', placeholder: 'Opcional: estilo de vídeo extra (ex.: "traço preto grosso, fundo branco, sem cores")' }) as HTMLTextAreaElement;
  const keepScript = h('input', { type: 'radio', name: 'drv-keep', id: 'drv-keep-script' }) as HTMLInputElement;
  const keepIdea = h('input', { type: 'radio', name: 'drv-keep', id: 'drv-keep-idea' }) as HTMLInputElement; keepIdea.checked = true;
  const card = h('div', { class: 'drv-skill muted' });
  const paintSkill = () => {
    const k = meta.skills.find((x) => x.id === skill.value);
    if (k?.routeId && meta.routes.some((r) => r.id === k.routeId)) route.value = k.routeId;
    card.replaceChildren(k ? h('span', {}, `🧠 ${k.description ?? ''}`) : '');
    name.value = `${src.name} — ${k?.name ?? 'variação'}`;
  };
  skill.addEventListener('change', paintSkill);
  const close = () => bg.remove();
  const go2 = (mode: 'open' | 'run' | 'list') => void guard(async () => {
    const p = await forge.deriveProject(src.id, { name: name.value.trim(), skillId: skill.value, routeId: route.value, aspect: aspect.value, language: lang.value,
      targetDurationSec: Number(dur.value) || undefined, videoStyle: style.value.trim() || undefined, keep: keepScript.checked ? 'script' : 'idea' });
    close(); toast(`Criado "${p.name}" (${meta.skills.find((x) => x.id === p.skillId)?.name ?? ''}).`);
    if (mode === 'open') { current = p; selected = []; go('editor'); }
    else if (mode === 'run') { runProject(p.id, p.name); void renderProjects(); }
    else void renderProjects();
  });
  const bg = h('div', { class: 'modal-bg', id: 'derive-modal', onclick: (e) => { if (e.target === bg) close(); } },
    h('div', { class: 'modal regenbox' },
      h('div', { class: 'row' }, h('h3', {}, `🔀 Nova variação de "${src.name}"`), h('span', { class: 'sp' }), h('button', { onclick: close }, '✕')),
      h('p', { class: 'muted' }, 'Cria um NOVO projeto com a mesma ideia, trocando o que você escolher aqui. O original continua igual.'),
      h('div', { class: 'row' }, h('label', { class: 'grow' }, 'Skill / estilo', skill), h('label', { class: 'grow' }, 'Rota', route)), card,
      h('div', { class: 'row' }, h('label', {}, 'Formato', aspect), h('label', {}, 'Idioma', lang), h('label', {}, 'Duração (s)', dur)),
      h('label', {}, 'Nome do novo projeto', name),
      h('label', {}, 'Estilo de vídeo (opcional)', style),
      h('div', { class: 'row' }, h('label', { class: 'inline chk' }, keepIdea, 'Recomeçar da ideia (roteiro, cenas e mídias novos no novo estilo)'),
        h('label', { class: 'inline chk' }, keepScript, 'Reaproveitar o roteiro já escrito (refaz só cenas, narração e mídias)')),
      h('div', { class: 'row actions' }, h('span', { class: 'sp' }), h('button', { onclick: close }, 'Cancelar'),
        h('button', { id: 'drv-create', onclick: () => go2('list') }, 'Criar'),
        h('button', { id: 'drv-open', onclick: () => go2('open') }, 'Criar e abrir no editor'),
        h('button', { class: 'primary', id: 'drv-run', onclick: () => go2('run') }, '▶ Criar e produzir'))));
  card.replaceChildren(h('span', {}, `🧠 ${meta.skills.find((x) => x.id === skill.value)?.description ?? ''}`));
  document.body.append(bg);
}

/** Confirma e envia o vídeo final ao YouTube (não listado por padrão). */
async function openUploadDialog(p: Project) {
  const auto = (await forge.getSettings()).automations;
  const accs = auto?.accounts ?? [];
  if (!accs.length) { toast('Adicione uma conta Google em Automações e faça o login no navegador dela.', true); return; }
  const acc = h('select', { id: 'yt-acc' }, ...accs.map((a) => h('option', { value: a.id }, `${a.label}${a.email ? ` (${a.email})` : ''}`))) as HTMLSelectElement;
  acc.value = auto?.youtubeAccount && accs.some((a) => a.id === auto.youtubeAccount) ? auto.youtubeAccount : accs[0]!.id;
  const vis = h('select', { id: 'yt-vis' }, h('option', { value: 'UNLISTED' }, '🔗 Não listado (só quem tem o link)'), h('option', { value: 'PRIVATE' }, '🔒 Privado'), h('option', { value: 'PUBLIC' }, '🌍 Público')) as HTMLSelectElement;
  const close = () => bg.remove();
  const bg = h('div', { class: 'modal-bg', id: 'yt-modal', onclick: (e) => { if (e.target === bg) close(); } },
    h('div', { class: 'modal regenbox' },
      h('div', { class: 'row' }, h('h3', {}, '⬆ Enviar ao YouTube'), h('span', { class: 'sp' }), h('button', { onclick: close }, '✕')),
      h('p', { class: 'muted' }, 'O app abre o YouTube Studio no navegador da conta (o mesmo do Flow), envia out/final.mp4, preenche título e descrição do SEO (metadata.json), envia a thumbnail, marca "não é para crianças" e salva com a visibilidade escolhida. O login é seu: se pedir, entre na conta pelo navegador das Automações e tente de novo.'),
      h('div', { class: 'row' }, h('label', { class: 'grow' }, 'Conta Google', acc), h('label', {}, 'Visibilidade', vis)),
      h('div', { class: 'row actions' }, h('span', { class: 'sp' }), h('button', { onclick: close }, 'Cancelar'),
        h('button', { class: 'primary', id: 'yt-send', onclick: () => void guard(async () => {
          close(); busy = 'Enviando ao YouTube…'; renderEditor(true);
          try { const r = (await forge.youtubeUpload(p.id, { account: acc.value, visibility: vis.value })) as { url?: string }; toast(r.url ? `Vídeo enviado: ${r.url}` : 'Vídeo enviado ao YouTube (veja no Studio).'); }
          finally { busy = ''; renderEditor(true); }
        }) }, 'Enviar'))));
  document.body.append(bg);
}

/** Migrar para outro idioma: cria uma cópia traduzida e refaz o que depende do idioma. */
/** Configuração completa do projeto: salvar (biblioteca e/ou arquivo, chaves com senha) ou aplicar uma salva. */
async function openProjectConfigDialog(p: ProjectRow) {
  const name = h('input', { id: 'pcfg-name', class: 'grow', value: `Configuração de ${p.name}` }) as HTMLInputElement;
  const pw = h('input', { id: 'pcfg-pw', type: 'password', placeholder: 'Senha (opcional): inclui as chaves de API cifradas', autocomplete: 'new-password', class: 'grow' }) as HTMLInputElement;
  const toFile = h('input', { type: 'checkbox', id: 'pcfg-file' }) as HTMLInputElement;
  const withInput = h('input', { type: 'checkbox', id: 'pcfg-input' }) as HTMLInputElement; withInput.checked = true;
  const applyInput = h('input', { type: 'checkbox', id: 'pcfg-apply-input' }) as HTMLInputElement;
  const out = h('div', { id: 'pcfg-out' });
  const list = ((await guard(() => forge.projectConfigList() as Promise<Array<{ id: string; name: string; createdAt: string; fromProject?: string; secrets: string; route?: string; skill?: string }>>)) ?? []);
  const pick = h('select', { id: 'pcfg-pick' }, h('option', { value: '' }, list.length ? '— escolha uma configuração salva —' : '— nenhuma salva ainda —'),
    ...list.map((c) => h('option', { value: c.id }, `${c.name}${c.route ? ` · ${c.route}` : ''}${c.secrets === 'encrypted' ? ' · 🔐' : ''}`))) as HTMLSelectElement;
  const pw2 = h('input', { id: 'pcfg-pw2', type: 'password', placeholder: 'Senha (se a configuração tem chaves cifradas)', autocomplete: 'off', class: 'grow' }) as HTMLInputElement;
  const close = () => bg.remove();
  const bg = h('div', { class: 'modal-bg', id: 'project-config-modal', onclick: (e) => { if (e.target === bg) close(); } },
    h('div', { class: 'modal regenbox' },
      h('div', { class: 'row' }, h('h3', {}, `💾 Configuração de "${p.name}"`), h('span', { class: 'sp' }), h('button', { onclick: close }, '✕')),
      h('p', { class: 'muted' }, 'Salva TUDO o que é configuração: rota com o provedor e o modelo de cada etapa, skill, formato, duração, idioma, vozes e elenco, legenda, efeitos e acabamento, música e volumes, publicação, marca d\'água — e os provedores que a rota usa (APIs, servidores ComfyUI, Wan2GP, harnesses, contas do Flow, bancos de mídia). Cenas e anexos ficam de fora; o título e o prompt de entrada vão junto se marcado abaixo.'),
      h('h4', {}, 'Salvar'),
      h('div', { class: 'row' }, h('label', { class: 'grow' }, 'Nome', name)),
      h('div', { class: 'row' }, pw),
      h('label', { class: 'inline chk' }, withInput, 'Incluir o título e o prompt de entrada'),
      h('label', { class: 'inline chk' }, toFile, 'Também exportar para um arquivo (.ffproject.json)'),
      h('div', { class: 'row actions' }, h('span', { class: 'sp' }), h('button', { class: 'primary', id: 'pcfg-save', onclick: () => void guard(async () => {
        const r = (await forge.projectConfigSave(p.id, { name: name.value, password: pw.value || undefined, toFile: toFile.checked, withInput: withInput.checked })) as { id: string; name: string; file?: string; providers: number };
        out.replaceChildren(h('div', { class: 'tag done' }, `✓ "${r.name}" salva com ${r.providers} provedor(es)${pw.value ? ' e chaves cifradas' : ' (sem chaves)'}${r.file ? ` · arquivo: ${r.file}` : ''}`));
        toast('Configuração do projeto salva');
      }) }, '💾 Salvar configuração')),
      h('h4', {}, 'Aplicar uma configuração salva neste projeto'),
      h('div', { class: 'row' }, pick, h('button', { id: 'pcfg-import', title: 'Importar um arquivo .ffproject.json para a biblioteca', onclick: () => void guard(async () => {
        const id = (await forge.projectConfigImportFile()) as string | null; if (id) { close(); toast('Configuração importada'); void openProjectConfigDialog(p); }
      }) }, '📂 Importar arquivo…')),
      h('div', { class: 'row' }, pw2),
      h('label', { class: 'inline chk' }, applyInput, 'Também trocar o título e o prompt deste projeto pelos da configuração'),
      h('div', { class: 'row actions' }, h('span', { class: 'sp' }), h('button', { id: 'pcfg-apply', onclick: () => void guard(async () => {
        if (!pick.value) { toast('Escolha uma configuração.', true); return; }
        if (!await askConfirm('Aplicar a configuração neste projeto? Rota, vozes, legenda, efeitos e demais ajustes passam a ser os dela (cenas e anexos ficam' + (applyInput.checked ? '; título e prompt passam a ser os dela).' : ', assim como título e prompt).'), { danger: false, ok: 'Aplicar' })) return;
        const r = (await forge.projectConfigApply(p.id, pick.value, pw2.value || undefined, applyInput.checked)) as { added: string[]; missing: string[] };
        out.replaceChildren(h('div', { class: 'tag done' }, '✓ Configuração aplicada'), ...(r.added.length ? [h('div', { class: 'muted' }, `Provedores adicionados: ${r.added.join(', ')}`)] : []), ...r.missing.map((m) => h('div', { class: 'tag running' }, `⚠ Falta: ${m}`)));
        toast('Configuração aplicada'); void renderProjects();
      }) }, '✅ Aplicar neste projeto'),
      h('button', { class: 'danger', id: 'pcfg-del', onclick: () => void guard(async () => { if (!pick.value || !await askConfirm('Excluir esta configuração salva?')) return; await forge.projectConfigDelete(pick.value); close(); void openProjectConfigDialog(p); }) }, 'Excluir')),
      out));
  document.body.append(bg);
}

function openMigrateDialog(p: ProjectRow) {
  const lang = h('select', { id: 'mig-lang' }, ...LANGUAGES.filter(([v]) => v !== p.language).map(([v, l]) => h('option', { value: v }, l))) as HTMLSelectElement;
  const vis = h('input', { type: 'checkbox', id: 'mig-visuals' }) as HTMLInputElement;
  const run = h('input', { type: 'checkbox', id: 'mig-run' }) as HTMLInputElement; run.checked = true;
  const close = () => bg.remove();
  const bg = h('div', { class: 'modal-bg', id: 'migrate-modal', onclick: (e) => { if (e.target === bg) close(); } },
    h('div', { class: 'modal regenbox' },
      h('div', { class: 'row' }, h('h3', {}, `🌐 Migrar "${p.name}" para outro idioma`), h('span', { class: 'sp' }), h('button', { onclick: close }, '✕')),
      h('p', { class: 'muted' }, 'O original fica intacto: é criada uma CÓPIA. O roteiro, os títulos, a narração e as legendas são traduzidos pela IA de texto da rota; depois são refeitas a narração (voz da rota), a transcrição, os efeitos sonoros, as cenas por código/texto, as legendas, a montagem, o SEO e a capa — no novo idioma.'),
      h('label', {}, 'Idioma de destino', lang),
      h('label', { class: 'inline chk' }, vis, 'Regerar também imagens e vídeos (gasta mais créditos/tempo)'),
      h('label', { class: 'inline chk' }, run, 'Executar a regeneração agora'),
      h('div', { class: 'row actions' }, h('span', { class: 'sp' }), h('button', { onclick: close }, 'Cancelar'),
        h('button', { class: 'primary', id: 'mig-yes', onclick: () => void guard(async () => {
          close(); toast('Traduzindo… a cópia aparece na lista em instantes.');
          const r = await forge.migrateLanguage(p.id, { language: lang.value, visuals: vis.checked, run: run.checked });
          toast(`Criado "${r.project.name}".${run.checked ? ' A regeneração foi iniciada.' : ''}`); void renderProjects();
        }) }, 'Migrar'))));
  document.body.append(bg);
}

/** "Regerar cena": pergunta antes, mostrando o que será refeito (visual marcado; narração opcional). */
function openRegenDialog(p: Project, ids: string[]) {
  const scs = p.scenes.filter((s) => ids.includes(s.id));
  if (!scs.length) return;
  const VISUAL = ['image', 'video', 'code_scene', 'motion_graphics', 'stock_media'];
  const steps = sceneSteps(p);
  const boxes = steps.map((s) => { const cb = h('input', { type: 'checkbox', 'data-regen-step': s.id }) as HTMLInputElement; cb.checked = VISUAL.includes(s.kind); return { s, cb }; });
  const reroll = h('input', { type: 'checkbox', id: 'regen-reroll' }) as HTMLInputElement; reroll.checked = true;
  /* executor desta vez (etapas de texto/código): ex.: a cena saiu fraca no Ollama → refaz só ela no Antigravity */
  const ovNow = [...new Set(scs.flatMap((sc) => Object.entries(sc.overrides ?? {}).filter(([, b]) => b.length).map(([sid, b]) => `${steps.find((x) => x.id === sid)?.label ?? sid} → ${bindingArt(b[0]!).title}`)))];
  const exSel = h('select', { id: 'regen-executor' }, h('option', { value: '' }, '(o mesmo de agora)'), ovNow.length ? h('option', { value: 'reset' }, '(voltar ao da rota)') : null,
    ...['auto', 'claude', 'antigravity', 'codex', 'opencode', 'openclaw', 'ollama', 'lmstudio', 'llamacpp', 'deepseek'].map((x) => h('option', { value: x }, x === 'auto' ? 'auto (o melhor instalado)' : x))) as HTMLSelectElement;
  const exModel = h('input', { id: 'regen-model', class: 'num', placeholder: 'modelo (opcional)', list: 'regen-models' }) as HTMLInputElement;
  const exList = h('datalist', { id: 'regen-models' });
  exSel.addEventListener('change', () => void guard(async () => {
    exModel.value = '';
    const cat = await (forge as unknown as { catalog: () => Promise<{ harnesses: Array<{ id: string; models: string[] }> }> }).catalog();
    exList.replaceChildren(...(cat.harnesses.find((x) => x.id === exSel.value)?.models ?? []).map((m) => h('option', { value: m })));
  }));
  /* skill e plugins desta vez: a cena é refeita com o estilo/procedimento de outra skill ou de outros plugins (só ela) */
  const skNow = [...new Set(scs.map((sc) => sc.skillOverride?.name).filter(Boolean))] as string[];
  const skSel = h('select', { id: 'regen-skill' }, h('option', { value: '' }, '(a mesma de agora)'), skNow.length ? h('option', { value: 'reset' }, `(voltar à do projeto: ${p.skill?.name ?? '—'})`) : null) as HTMLSelectElement;
  void guard(async () => { const m = await forge.meta(); for (const k of m.skills ?? []) if (k.id !== p.skill?.id) skSel.append(h('option', { value: k.id }, k.name)); });
  const plNow = scs[0]?.pluginsOverride ?? p.plugins ?? [];
  const plMode = h('select', { id: 'regen-plugins-mode' }, h('option', { value: '' }, '(os mesmos de agora)'), h('option', { value: 'set' }, 'escolher abaixo'), scs.some((sc) => sc.pluginsOverride) ? h('option', { value: 'reset' }, '(voltar aos do projeto)') : null) as HTMLSelectElement;
  const plBoxes = pluginCache.map((k) => { const cb = h('input', { type: 'checkbox', 'data-regen-plugin': k.id }) as HTMLInputElement; cb.checked = plNow.includes(k.id); cb.addEventListener('change', () => { plMode.value = 'set'; }); return { k, cb }; });
  const note = h('textarea', { id: 'regen-note', rows: '2', placeholder: 'Opcional: o que mudar (ex.: "câmera mais aberta, céu ao entardecer"). Entra no prompt da cena.' }) as HTMLTextAreaElement;
  const before = scs.length === 1 ? sceneSfx(scs[0]!) : [];
  const picker = sfxPicker(before);
  const close = () => bg.remove();
  const bg = h('div', { class: 'modal-bg', id: 'regen-modal', onclick: (e) => { if (e.target === bg) close(); } },
    h('div', { class: 'modal regenbox' },
      h('div', { class: 'row' }, h('h3', {}, `↻ Regerar ${scs.length > 1 ? `${scs.length} cenas` : `a cena ${scs[0]!.index}`}?`), h('span', { class: 'sp' }), h('button', { onclick: close }, '✕')),
      h('p', {}, scs.length > 1 ? `Cenas: ${scs.map((s) => `${s.index}. ${s.title}`).join(' · ')}` : `"${scs[0]!.title}"`),
      h('p', { class: 'muted' }, 'É isso que você deseja? As etapas marcadas serão refeitas e o resultado atual será substituído. O vídeo final só muda quando você renderizar de novo.'),
      h('div', { class: 'regensteps' }, ...boxes.map(({ s, cb }) => h('label', { class: 'inline chk tgl' }, cb, `${s.label}`))),
      h('label', { class: 'inline chk' }, reroll, 'Nova variação (outro resultado, novo seed)'),
      h('div', { class: 'row', title: 'Vale para as etapas de texto/código marcadas (cena por código, motion graphics…). Fica gravado nesta(s) cena(s); o executor da rota vira reserva.' },
        h('span', {}, '🎛 Executor desta vez'), exSel, exModel, exList, ovNow.length ? h('span', { class: 'muted small' }, `agora: ${ovNow.join(' · ')}`) : null),
      h('div', { class: 'row', title: 'A cena é refeita seguindo outra skill (roteiro visual, estilo, biblioteca de código) — só esta(s) cena(s); o resto do projeto continua com a skill dele.' },
        h('span', {}, '🧩 Skill desta vez'), skSel, skNow.length ? h('span', { class: 'muted small' }, `agora: ${skNow.join(' · ')}`) : null),
      pluginCache.length ? h('div', { class: 'regen-plugins', title: 'Plugins usados só nesta(s) cena(s): as instruções, a biblioteca e os exemplos deles entram no pedido da cena.' },
        h('div', { class: 'row' }, h('span', {}, '🔌 Plugins desta vez'), plMode),
        h('div', { class: 'row wrap' }, ...plBoxes.map(({ k, cb }) => h('label', { class: 'inline chk' }, cb, k.name)))) : null,
      h('label', {}, 'Ajuste para a nova versão', note),
      h('details', { class: 'sfxbox', open: before.length > 0 }, h('summary', {}, `🔊 Efeitos sonoros (gerados por código)${scs.length > 1 ? ' — vale para todas as cenas escolhidas' : ''}`), picker.el),
      h('div', { class: 'row actions' }, h('span', { class: 'sp' }), h('button', { onclick: close }, 'Cancelar'),
        h('button', { class: 'primary', id: 'regen-yes', onclick: () => void guard(async () => {
          const stepIds = boxes.filter((x) => x.cb.checked).map((x) => x.s.id);
          const sfxChanged = JSON.stringify(picker.value()) !== JSON.stringify(before);
          if (!stepIds.length && !sfxChanged) throw new Error('Marque ao menos uma etapa para refazer (ou mude os efeitos sonoros).');
          close(); stopPlay();
          /* efeitos pedidos: sem outras etapas, só regera o som; com visual novo, sincroniza DEPOIS dele */
          const wantSfx = sfxChanged || (picker.sync() && picker.value().length > 0 && stepIds.length > 0);
          if (wantSfx && !stepIds.length) {
            busy = 'Sincronizando efeitos com o visual…'; renderEditor(true);
            try { await applySceneSfx(p, scs.map((s) => s.id), picker.value(), picker.sync()); toast('Cena(s) regerada(s) com os efeitos sonoros. Renderize o final para gravar no vídeo.'); }
            finally { busy = ''; renderEditor(true); }
            return;
          }
          if (note.value.trim()) for (const sc of scs) current = (await forge.updateScene(p.id, sc.id, { notes: [sc.notes, note.value.trim()].filter(Boolean).join(' | ') }, false)).project;
          busy = `Regerando ${scs.length > 1 ? `${scs.length} cenas` : `cena ${scs[0]!.index}`}…`; renderEditor(true);
          try {
            const executor = exSel.value === 'reset' ? 'reset' : exSel.value ? { type: 'harness', harness: exSel.value, ...(exModel.value.trim() ? { model: exModel.value.trim() } : {}) } : undefined;
            const skillId = skSel.value === 'reset' ? '' : skSel.value || undefined;
            const plugins = plMode.value === 'reset' ? 'reset' : plMode.value === 'set' ? plBoxes.filter((x) => x.cb.checked).map((x) => x.k.id) : undefined;
            current = (await forge.regenerate(p.id, { sceneIds: scs.map((s) => s.id), stepIds, reroll: reroll.checked, finalize: false, executor, skillId, plugins })).project;
            if (wantSfx) { busy = 'Sincronizando efeitos com o novo visual…'; renderEditor(true); await applySceneSfx(current ?? p, scs.map((s) => s.id), picker.value(), picker.sync()); }
            toast(`Cena(s) regerada(s)${wantSfx ? ' com efeitos sonoros sincronizados' : ''}. Renderize o final para gravar no vídeo.`);
          }
          finally { busy = ''; current = await forge.getProject(p.id); media = await forge.projectMedia(p.id); renderEditor(true); }
        }) }, 'Sim, regerar'))));
  document.body.append(bg);
}

function selectScene(id: string, ev?: { ctrl?: boolean; shift?: boolean }) {
  if (!current) return;
  const ids = current.scenes.map((s) => s.id);
  if (ev?.shift && anchor) {
    const a = ids.indexOf(anchor), b = ids.indexOf(id);
    selected = ids.slice(Math.min(a, b), Math.max(a, b) + 1);
  } else if (ev?.ctrl) {
    selected = selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]; anchor = id;
  } else { selected = [id]; anchor = id; }
  stopPlay();
  renderEditor(true);
}

function stepDots(p: Project, sc: Scene): HTMLElement {
  return h('span', { class: 'dots' }, ...sceneSteps(p).map((s) => {
    const st = sc.status[s.id] ?? 'pending';
    return h('i', { class: `dot ${st}`, title: `${s.label}: ${st}` });
  }));
}

function timelineLegacy(p: Project): HTMLElement {
  const total = p.scenes.reduce((a, s) => a + dur(s), 0);
  const width = Math.max(600, total * pxPerSec + 40);
  const ruler = h('div', { class: 'ruler', title: 'Clique para ir a este ponto' });
  const stepSec = pxPerSec >= 60 ? 1 : pxPerSec >= 30 ? 2 : pxPerSec >= 15 ? 5 : 10;
  for (let t = 0; t <= total + stepSec; t += stepSec) { const tk = h('span', { class: 'tick' }, `${t}s`); tk.style.left = `${t * pxPerSec}px`; ruler.append(tk); }
  ruler.addEventListener('click', (e) => {
    const t = (e as MouseEvent).offsetX / pxPerSec; let acc = 0;
    const i = p.scenes.findIndex((s) => { acc += dur(s); return t < acc; });
    const idx = i < 0 ? p.scenes.length - 1 : i; if (idx < 0) return;
    cursorT = Math.min(t, total);
    if (playing) void playScene(idx); else { selected = [p.scenes[idx]!.id]; anchor = selected[0]; renderEditor(true); }
  });

  const vTrack = h('div', { class: 'track', 'data-track': 'video' });
  const aTrack = h('div', { class: 'track', 'data-track': 'audio' });
  const sTrack = h('div', { class: 'track', 'data-track': 'subs' });
  const mTrack = h('div', { class: 'track', 'data-track': 'music' });
  const xTrack = h('div', { class: 'track', 'data-track': 'sfx' });
  let x = 0;
  if (!p.scenes.length && media.final) {
    // vídeo livre (ou projeto sem cenas): o vídeo final é o único clipe
    const c = h('div', { class: 'clip sel final', 'data-id': 'final' }, h('video', { src: forge.mediaUrl(media.final) + '#t=0.1', preload: 'metadata', muted: true }), h('div', { class: 'lbl' }, 'Vídeo final'));
    c.style.left = '0px'; c.style.width = '480px'; vTrack.append(c);
  }
  p.scenes.forEach((sc, idx) => {
    const w = dur(sc) * pxPerSec;
    const vis = pickVisual(sc);
    const hasFx = !!sc.effects && ((sc.effects.filter ?? 'none') !== 'none' || (sc.effects.zoom ?? 'none') !== 'none' || sc.effects.fadeIn || sc.effects.fadeOut || (sc.effects.vignette ?? 'none') !== 'none');
    const tr = sc.effects?.transition && sc.effects.transition !== 'none' && idx < p.scenes.length - 1 ? FX_TRANS.find((x) => x[0] === sc.effects!.transition) : undefined;
    if (tr) {   // marcador da transição na junção com a próxima cena
      const mk = h('div', { class: 'trmark', title: `Transição: ${tr[1]} (${sc.effects?.transitionSec ?? 0.6}s) — clique para abrir o exibidor de efeitos`, onclick: (e) => { e.stopPropagation(); openFxViewer(p, [sc.id], 'transition'); } }, tr[2]);
      mk.style.left = `${x + w - 13}px`; vTrack.append(mk);
    }
    const clip = h('div', { class: `clip${selected.includes(sc.id) ? ' sel' : ''}`, draggable: 'true', 'data-id': sc.id },
      vis ? (vis.video ? h('video', { src: forge.mediaUrl(vis.path) + '#t=0.1', preload: 'metadata', muted: true }) : h('img', { src: forge.mediaUrl(vis.path), alt: '' })) : null,
      h('div', { class: 'lbl', title: [sc.skillOverride ? `skill desta cena: ${sc.skillOverride.name}` : '', sc.pluginsOverride ? `plugins desta cena: ${sc.pluginsOverride.join(', ') || 'nenhum'}` : ''].filter(Boolean).join(' · ') },
        `${sc.skillOverride || sc.pluginsOverride ? '🧩 ' : ''}${sc.index}. ${sc.title}`), stepDots(p, sc),
      hasFx ? h('span', { class: 'fxbadge', title: 'Esta cena tem efeitos — clique para abrir o exibidor', onclick: (e) => { e.stopPropagation(); openFxViewer(p, [sc.id], 'filter'); } }, icon('fx')) : null,
      h('div', { class: 'rz', title: 'Arraste para ajustar a duração' }));
    clip.style.left = `${x}px`; clip.style.width = `${w - 2}px`;
    clip.addEventListener('click', (e) => {
      /* o clique também posiciona o cursor no ponto exato do clipe (para dividir/cortar ali) */
      const r = clip.getBoundingClientRect(); cursorT = sceneStart(p, idx) + Math.max(0, Math.min(dur(sc), (e.clientX - r.left) / pxPerSec));
      selectScene(sc.id, { ctrl: e.ctrlKey || e.metaKey, shift: e.shiftKey });
    });
    clip.addEventListener('dblclick', () => { void playScene(idx); });
    clip.addEventListener('dragstart', (e) => { e.dataTransfer?.setData('text/plain', sc.id); });
    clip.addEventListener('dragover', (e) => { e.preventDefault(); clip.classList.add('over'); });
    clip.addEventListener('dragleave', () => clip.classList.remove('over'));
    clip.addEventListener('drop', (e) => {
      e.preventDefault(); clip.classList.remove('over');
      const from = e.dataTransfer?.getData('text/plain'); if (!from || from === sc.id) return;
      void guard(async () => { current = await forge.moveScene(p.id, from, idx); renderEditor(true); });
    });
    const rz = clip.querySelector<HTMLElement>('.rz')!;
    rz.addEventListener('mousedown', (e) => {
      e.preventDefault(); e.stopPropagation();
      const startX = e.clientX, startW = w; clip.draggable = false;
      const move = (m: MouseEvent) => { clip.style.width = `${Math.max(24, startW + m.clientX - startX) - 2}px`; };
      const up = (m: MouseEvent) => {
        window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); clip.draggable = true;
        const nd = Math.max(0.5, Math.round(((startW + m.clientX - startX) / pxPerSec) * 10) / 10);
        void guard(async () => { current = (await forge.updateScene(p.id, sc.id, { durationSec: nd })).project; renderEditor(true); });
      };
      window.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
    });
    vTrack.append(clip);

    const a = h('div', { class: `bar a ${sc.status['narration'] ?? (pickAudio(sc) ? 'done' : 'pending')}`, title: sc.narration }, sc.narration.slice(0, 40) || '—');
    a.style.left = `${x}px`; a.style.width = `${w - 2}px`; aTrack.append(a);
    const subText = sc.subtitle?.trim() || sc.narration;
    const s = h('div', { class: `bar s${sc.subtitle?.trim() ? ' custom' : ''}`, title: subText }, subText.slice(0, 60));
    s.addEventListener('click', () => selectScene(sc.id));
    s.style.left = `${x}px`; s.style.width = `${w - 2}px`; sTrack.append(s);
    const fx = sceneSfx(sc);
    const xb = h('div', { class: `bar x${fx.length ? '' : ' empty'}`, 'data-sfx-scene': sc.id, title: fx.length ? `Efeitos sonoros: ${fx.join(', ')} — clique para editar` : 'Sem efeitos sonoros — clique para adicionar', onclick: () => openSfxDialog(p, selected.includes(sc.id) && selected.length > 1 ? selected : [sc.id]) },
      fx.length ? fx.map((n) => sfxLib.find((d) => d.id === n.split(/[@:]/)[0])?.icon ?? '🔊').join(' ') : '+');
    xb.style.left = `${x}px`; xb.style.width = `${w - 2}px`; xTrack.append(xb);
    x += w;
  });
  {
    const span = (p.scenes.length ? total : p.targetDurationSec || 10) * pxPerSec;
    const m = h('div', { class: `bar m${media.music ? '' : ' empty'}`, 'data-act': 'music-bar', title: 'Clique para ouvir, adicionar, trocar ou gerar a trilha sonora', onclick: () => void openMusicDialog(p) }, musicBarLabel(p));
    m.style.left = '0px'; m.style.width = `${Math.max(160, span)}px`; mTrack.append(m);
  }
  const ph = h('div', { id: 'playhead', class: 'playhead' }, h('span', { class: 'ph-knob' }));
  /* cursor: fica onde foi clicado se estiver dentro da cena selecionada; senão vai para o início dela */
  { const a = sceneStart(p, selIndex()), b = a + (p.scenes[selIndex()] ? dur(p.scenes[selIndex()]!) : 0); if (!(cursorT >= a && cursorT <= b)) cursorT = a; }
  ph.style.left = `${cursorT * pxPerSec}px`;
  const inner = h('div', { class: 'tl-inner' }, ruler, ...fxTracks(p),
    h('div', { class: 'tname' }, 'Vídeo'), vTrack, narrHead(p), aTrack, h('div', { class: 'tname' }, 'Legendas'), sTrack, sfxHead(p), xTrack, musicHead(p), mTrack, ph);
  inner.style.width = `${width}px`;
  return h('div', { class: 'tl', id: 'tl' }, inner);
}

let tlKeyHandler: ((e: KeyboardEvent) => void) | undefined;

/**
 * TIMELINE v2 — cabeçalho fixo, altura por tipo de faixa, onda no áudio e controles
 * (M / olho / trava). O cabeçalho não rola com o clipe: só a área da direita rola.
 */
function timeline(p: Project): HTMLElement {
  const total = p.scenes.reduce((a, s) => a + dur(s), 0);
  const width = Math.max(600, total * pxPerSec + 40);
  const tracksOf = (p.tracks ?? {}) as NonNullable<Project['tracks']>;
  const trk = (k: keyof NonNullable<Project['tracks']>) => tracksOf[k] ?? {};
  const saveTrack = (k: keyof NonNullable<Project['tracks']>, patch: Partial<TrackState>) => void guard(async () => {
    current = await forge.updateProject(p.id, { tracks: { ...tracksOf, [k]: { ...trk(k), ...patch } } } as never);
    renderEditor(true);
  });
  const saveVol = (field: 'narrationVolume' | 'sfxVolume' | 'musicVolume', v: number) => void guard(async () => {
    /* salva sem redesenhar o editor: o slider não perde o foco no meio do arraste */
    p[field] = v;
    current = await forge.updateProject(p.id, { [field]: v } as never);
  });

  const ruler = h('div', { class: 'ruler', title: 'Clique para ir a este ponto' });
  const stepSec = pxPerSec >= 60 ? 1 : pxPerSec >= 30 ? 2 : pxPerSec >= 15 ? 5 : 10;
  for (let t = 0; t <= total + stepSec; t += stepSec) { const tk = h('span', { class: 'tick' }, `${t}s`); tk.style.left = `${t * pxPerSec}px`; ruler.append(tk); }
  ruler.addEventListener('click', (e) => {
    const t = (e as MouseEvent).offsetX / pxPerSec; let acc = 0;
    const i = p.scenes.findIndex((s) => { acc += dur(s); return t < acc; });
    const idx = i < 0 ? p.scenes.length - 1 : i; if (idx < 0) return;
    cursorT = Math.min(t, total);
    if (playing) void playScene(idx); else { selected = [p.scenes[idx]!.id]; anchor = selected[0]; renderEditor(true); }
  });

  const lane = (id: string, track: string) => h('div', { class: 'track', 'data-track': track, 'data-lane': id });
  const vTrack = lane('video', 'video');
  const aTrack = lane('narration', 'audio');
  const mTrack = lane('music', 'music');
  const xTrack = lane('sfx', 'sfx');
  const sTrack = lane('subs', 'subs');
  const fx = fxTracks(p);
  const fTrack = fx.find((t) => t.dataset.track === 'filter') ?? lane('filters', 'filter');
  const gTrack = fx.find((t) => t.dataset.track === 'vignette') ?? lane('vignette', 'vignette');
  fTrack.dataset.lane = 'filters'; gTrack.dataset.lane = 'vignette';

  /* FORMA DE ONDA: desenha do cache de picos (40/s), nunca decodifica no zoom */
  const drawWave = (track: HTMLElement, file: string | null, color: string) => {
    if (!file) return;
    const low = trk(track.dataset.lane === 'music' ? 'music' : 'narration');
    const c = h('canvas', { class: 'tl-wave' }) as HTMLCanvasElement;
    const dpr = window.devicePixelRatio || 1;
    const hgt = track.dataset.lane === 'music' ? 34 : 34;
    const cw = Math.min(14000, Math.round(width * dpr));
    c.width = Math.max(1, cw); c.height = Math.round(hgt * dpr);
    c.style.width = `${Math.round(cw / dpr)}px`; c.style.height = `${hgt}px`;
    track.append(c);
    void guard(() => forge.audioPeaks(file)).then((pk) => {
      if (!pk?.peaks?.length) return;
      const ctx = c.getContext('2d'); if (!ctx) return;
      const scale = cw / width;
      ctx.clearRect(0, 0, cw, c.height);
      ctx.fillStyle = low.hidden ? 'rgba(120,120,130,.3)' : color;
      const mid = c.height / 2;
      const stepPx = Math.max(1, Math.round(pxPerSec * scale / pk.rate * 40) / 40);
      for (let x = 0; x < width; x += Math.max(1, 1 / scale)) {
        const i = Math.floor((x / pxPerSec) * pk.rate);
        const b = pk.peaks[i]; if (!b) continue;
        const y1 = mid - b[1] * (mid - 2), y2 = mid - b[0] * (mid - 2);
        ctx.fillRect(x * scale, y1, Math.max(1, stepPx), Math.max(1, y2 - y1));
      }
    });
  };
  drawWave(aTrack, media.narration, 'rgba(62,207,142,.6)');
  drawWave(mTrack, media.music, 'rgba(160,120,255,.55)');

  const clipMenu = (ev: MouseEvent, sc: Scene) => {
    ev.preventDefault(); ev.stopPropagation();
    document.querySelectorAll('.tl-menu.clipmenu').forEach((x) => x.remove());
    const run = (patch: Partial<Scene>) => void guard(async () => {
      m.remove();
      current = (await forge.updateScene(p.id, sc.id, patch)).project;
      renderEditor(true);
    });
    const m = h('div', { class: 'tl-menu clipmenu open' },
      h('button', { onclick: () => run({ transform: { ...(sc.transform ?? {}), reverse: !sc.transform?.reverse } }) }, `${sc.transform?.reverse ? '↺ Voltar ao normal' : '⇄ Inverter cena'}`),
      h('button', { onclick: () => run({ transform: { ...(sc.transform ?? {}), mirror: !sc.transform?.mirror } }) }, `${sc.transform?.mirror ? '↔ Tirar o espelho' : '⇋ Espelhar cena'}`),
      h('button', { onclick: () => run({ audio: { ...(sc.audio ?? {}), muted: !sc.audio?.muted } }) }, `${sc.audio?.muted ? '🔊 Ouvir o áudio da cena' : '🔇 Mutar o áudio da cena'}`),
      h('label', { class: 'tl-audio-contract' }, '🎚 Áudio: ',
        h('select', { title: 'audioOverride por cena — permite misturar documentário e clipe no mesmo vídeo', onchange: (ev: Event) => run({ audioOverride: { contract: (ev.target as HTMLSelectElement).value as NonNullable<Scene['audioOverride']>['contract'] } }) },
          h('option', { value: 'principal', selected: (sc.audioOverride?.contract ?? 'principal') === 'principal' }, 'Da skill principal'),
          h('option', { value: 'narracao', selected: sc.audioOverride?.contract === 'narracao' }, 'Narração'),
          h('option', { value: 'elenco', selected: sc.audioOverride?.contract === 'elenco' }, 'Elenco (voz do personagem)'),
          h('option', { value: 'musica', selected: sc.audioOverride?.contract === 'musica' }, 'Só música (sem voz)'),
          h('option', { value: 'silencio', selected: sc.audioOverride?.contract === 'silencio' }, 'Silenciar voz')
        )),
      h('button', { onclick: () => void guard(async () => { m.remove(); selected = [sc.id]; anchor = sc.id; inspTab = 'scene';
        const r = await forge.sceneUseFile(p.id, sc.id) as { file: string; kind: string } | null; if (!r) { renderEditor(true); return; }
        const steps = sceneSteps(p); const st = (r.kind === 'image' ? steps.find((s) => s.kind === 'image') : undefined) ?? steps.find((s) => s.kind === 'video') ?? steps.find((s) => s.kind === 'image');
        busy = `Colocando ${r.file} na cena…`; renderEditor(true);
        try { current = st ? (await forge.regenerate(p.id, { sceneIds: [sc.id], stepIds: [st.id], reroll: false, finalize: false, keepUserMedia: true })).project : await forge.getProject(p.id); media = await forge.projectMedia(p.id); }
        finally { busy = ''; renderEditor(true); } }) }, pickVisual(sc) ? '📁 Trocar por um arquivo…' : '📁 Usar um arquivo nesta cena…'),
      h('button', { onclick: () => void guard(async () => { m.remove(); selected = [sc.id]; anchor = sc.id;
        const ids = sceneSteps(p).filter((s) => ['image', 'video', 'narration', 'tts', 'sfx'].includes(s.kind)).map((s) => s.id);
        busy = `Gerando a cena ${sc.index}…`; renderEditor(true);
        try { current = (await forge.regenerate(p.id, { sceneIds: [sc.id], stepIds: ids, reroll: !!pickVisual(sc), finalize: false })).project; media = await forge.projectMedia(p.id); }
        finally { busy = ''; renderEditor(true); } }) }, pickVisual(sc) ? '↻ Gerar de novo esta cena' : '▶ Gerar esta cena'),
      h('button', { onclick: () => { m.remove(); saveTrack('video', { hidden: true }); } }, '◉ Ocultar a faixa de vídeo'));
    m.style.position = 'fixed'; m.style.left = `${ev.clientX}px`; m.style.top = `${ev.clientY}px`; m.style.zIndex = '9999';
    document.body.append(m);
    setTimeout(() => document.addEventListener('click', () => m.remove(), { once: true }), 0);
  };

  let x = 0;
  if (!p.scenes.length && media.final) {
    const c = h('div', { class: 'clip sel final', 'data-id': 'final' }, h('video', { src: forge.mediaUrl(media.final) + '#t=0.1', preload: 'metadata', muted: true }), h('div', { class: 'lbl' }, 'Vídeo final'));
    c.style.left = '0px'; c.style.width = '480px'; vTrack.append(c);
  }
  p.scenes.forEach((sc, idx) => {
    const w = dur(sc) * pxPerSec;
    const vis = pickVisual(sc);
    const hasFx = !!sc.effects && ((sc.effects.filter ?? 'none') !== 'none' || (sc.effects.zoom ?? 'none') !== 'none' || sc.effects.fadeIn || sc.effects.fadeOut || (sc.effects.vignette ?? 'none') !== 'none');
    const tr = sc.effects?.transition && sc.effects.transition !== 'none' && idx < p.scenes.length - 1 ? FX_TRANS.find((x) => x[0] === sc.effects!.transition) : undefined;
    if (tr) {
      const mk = h('div', { class: 'trmark', title: `Transição: ${tr[1]} (${sc.effects?.transitionSec ?? 0.6}s) — clique para abrir o exibidor de efeitos`, onclick: (e) => { e.stopPropagation(); openFxViewer(p, [sc.id], 'transition'); } }, tr[2]);
      mk.style.left = `${x + w - 13}px`; vTrack.append(mk);
    }
    const clip = h('div', { class: `clip${selected.includes(sc.id) ? ' sel' : ''}${sc.audio?.muted ? ' mutedclip' : ''}`, draggable: 'true', 'data-id': sc.id },
      vis ? (vis.video ? h('video', { src: forge.mediaUrl(vis.path) + '#t=0.1', preload: 'metadata', muted: true }) : h('img', { src: forge.mediaUrl(vis.path), alt: '' })) : null,
      h('div', { class: 'lbl', title: [sc.skillOverride ? `skill desta cena: ${sc.skillOverride.name}` : '', sc.pluginsOverride ? `plugins desta cena: ${sc.pluginsOverride.join(', ') || 'nenhum'}` : ''].filter(Boolean).join(' · ') },
        `${sc.skillOverride || sc.pluginsOverride ? '🧩 ' : ''}${sc.index}. ${sc.title}`), stepDots(p, sc),
      hasFx ? h('span', { class: 'fxbadge', title: 'Esta cena tem efeitos — clique para abrir o exibidor', onclick: (e) => { e.stopPropagation(); openFxViewer(p, [sc.id], 'filter'); } }, icon('fx')) : null,
      sc.transform?.reverse ? h('span', { class: 'revbadge', title: 'Cena invertida (o render toca de trás para frente)' }, '⏪') : null,
      sc.transform?.mirror ? h('span', { class: 'mibadge', title: 'Cena espelhada (hflip no render)' }, '⇋') : null,
      h('div', { class: 'rz', title: 'Arraste para ajustar a duração' }));
    clip.style.left = `${x}px`; clip.style.width = `${w - 2}px`;
    const mediaEl = clip.querySelector<HTMLElement>('img,video');
    if (mediaEl && sc.transform?.mirror) mediaEl.style.transform = 'scaleX(-1)';
    clip.addEventListener('click', (e) => {
      const r = clip.getBoundingClientRect(); cursorT = sceneStart(p, idx) + Math.max(0, Math.min(dur(sc), (e.clientX - r.left) / pxPerSec));
      selectScene(sc.id, { ctrl: e.ctrlKey || e.metaKey, shift: e.shiftKey });
    });
    clip.addEventListener('dblclick', () => { void playScene(idx); });
    clip.addEventListener('contextmenu', (e) => clipMenu(e, sc));
    clip.addEventListener('dragstart', (e) => { if (trk('video').locked) { e.preventDefault(); return; } e.dataTransfer?.setData('text/plain', sc.id); });
    clip.addEventListener('dragover', (e) => { e.preventDefault(); clip.classList.add('over'); });
    clip.addEventListener('dragleave', () => clip.classList.remove('over'));
    clip.addEventListener('drop', (e) => {
      e.preventDefault(); clip.classList.remove('over');
      const from = e.dataTransfer?.getData('text/plain'); if (!from || from === sc.id) return;
      void guard(async () => { current = await forge.moveScene(p.id, from, idx); renderEditor(true); });
    });
    const rz = clip.querySelector<HTMLElement>('.rz')!;
    rz.addEventListener('mousedown', (e) => {
      if (trk('video').locked) return;
      e.preventDefault(); e.stopPropagation();
      const startX = e.clientX, startW = w; clip.draggable = false;
      const move = (m: MouseEvent) => { clip.style.width = `${Math.max(24, startW + m.clientX - startX) - 2}px`; };
      const up = (m: MouseEvent) => {
        window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); clip.draggable = true;
        const nd = Math.max(0.5, Math.round(((startW + m.clientX - startX) / pxPerSec) * 10) / 10);
        void guard(async () => { current = (await forge.updateScene(p.id, sc.id, { durationSec: nd })).project; renderEditor(true); });
      };
      window.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
    });
    vTrack.append(clip);

    const a = h('div', { class: `bar a ${sc.status['narration'] ?? (pickAudio(sc) ? 'done' : 'pending')}`, title: sc.audio?.muted ? `${sc.narration} (mudo nesta cena)` : sc.narration }, sc.audio?.muted ? `🔇 ${sc.narration.slice(0, 36)}` : sc.narration.slice(0, 40) || '—');
    a.style.left = `${x}px`; a.style.width = `${w - 2}px`; aTrack.append(a);
    const subText = sc.subtitle?.trim() || sc.narration;
    const s = h('div', { class: `bar s${sc.subtitle?.trim() ? ' custom' : ''}`, title: subText }, subText.slice(0, 60));
    s.addEventListener('click', () => selectScene(sc.id));
    s.style.left = `${x}px`; s.style.width = `${w - 2}px`; sTrack.append(s);
    const sfxList = sceneSfx(sc);
    const xb = h('div', { class: `bar x${sfxList.length ? '' : ' empty'}`, 'data-sfx-scene': sc.id, title: sfxList.length ? `Efeitos sonoros: ${sfxList.join(', ')} — clique para editar` : 'Sem efeitos sonoros — clique para adicionar', onclick: () => openSfxDialog(p, selected.includes(sc.id) && selected.length > 1 ? selected : [sc.id]) },
      sfxList.length ? sfxList.map((n) => sfxLib.find((d) => d.id === n.split(/[@:]/)[0])?.icon ?? '🔊').join(' ') : '+');
    xb.style.left = `${x}px`; xb.style.width = `${w - 2}px`; xTrack.append(xb);
    x += w;
  });
  {
    const span = (p.scenes.length ? total : p.targetDurationSec || 10) * pxPerSec;
    const m = h('div', { class: `bar m${media.music ? '' : ' empty'}`, 'data-act': 'music-bar', title: 'Clique para ouvir, adicionar, trocar ou gerar a trilha sonora', onclick: () => void openMusicDialog(p) }, musicBarLabel(p));
    m.style.left = '0px'; m.style.width = `${Math.max(160, span)}px`; mTrack.append(m);
  }
  const ph = h('div', { id: 'playhead', class: 'playhead' }, h('span', { class: 'ph-knob' }));
  { const a = sceneStart(p, selIndex()), b = a + (p.scenes[selIndex()] ? dur(p.scenes[selIndex()]!) : 0); if (!(cursorT >= a && cursorT <= b)) cursorT = a; }
  ph.style.left = `${cursorT * pxPerSec}px`;

  const head = (id: string, label: string, o: { audio?: boolean; vol?: HTMLElement; state?: keyof NonNullable<Project['tracks']> } = {}) => {
    const key = o.state ?? (id as keyof NonNullable<Project['tracks']>);
    const st = trk(key);
    return h('div', { class: `tl-head${st.muted ? ' muted' : ''}${st.locked ? ' locked' : ''}`, 'data-lane': id },
      h('span', { class: 'tl-hname', title: label }, label),
      h('span', { class: 'tl-htools' },
        o.audio ? h('button', { class: `tl-hbtn${st.muted ? ' on' : ''}`, title: st.muted ? 'Ouvir esta faixa (volta ao volume)' : 'Mutar esta faixa — vale no render', onclick: () => saveTrack(key, { muted: !st.muted }) }, 'M') : null,
        h('button', { class: `tl-hbtn${st.hidden ? ' on' : ''}`, title: st.hidden ? 'Mostrar a faixa (só visualização)' : 'Ocultar a faixa (só visualização — não muda o render)', onclick: () => saveTrack(key, { hidden: !st.hidden }) }, st.hidden ? '◌' : '◉'),
        h('button', { class: `tl-hbtn${st.locked ? ' on' : ''}`, title: st.locked ? 'Destravar' : 'Travar: não arrasta nem apara', onclick: () => saveTrack(key, { locked: !st.locked }) }, '🔒'),
        o.vol ?? null));
  };
  const volCtl = (field: 'narrationVolume' | 'sfxVolume' | 'musicVolume', label: string, value: number, max: number, def: number) => {
    const inp = h('input', { class: 'tl-vol', type: 'range', min: '0', max: String(max), step: '0.01', value: String(value), 'data-field': field, title: `${label}: ${Math.round(value * 100)}%` }) as HTMLInputElement;
    const num = h('span', { class: 'tl-hvol' }, `${Math.round(value * 100)}%`);
    const paint = () => {
      const v = Number(inp.value);
      inp.style.setProperty('--pct', `${(v / max) * 100}%`);
      inp.title = `${label}: ${Math.round(v * 100)}% (arraste, roda do mouse ou setas · duplo clique volta a ${Math.round(def * 100)}%)`;
      num.textContent = v === 0 ? 'mudo' : `${Math.round(v * 100)}%`;
      inp.classList.toggle('muted', v === 0);
    };
    paint();
    let saveT = 0;
    const commit = () => {
      window.clearTimeout(saveT);
      saveT = window.setTimeout(() => {
        const v = Number(inp.value);
        saveVol(field, v);
        toast(`${label}: ${v === 0 ? 'no mudo' : `${Math.round(v * 100)}%`} — "Renderizar final" aplica no vídeo.`);
      }, 300);
    };
    inp.addEventListener('input', paint);
    inp.addEventListener('change', commit);
    inp.addEventListener('dblclick', () => { inp.value = String(def); paint(); commit(); });
    inp.addEventListener('wheel', (e) => { e.preventDefault(); const d = e.deltaY < 0 ? 0.05 : -0.05; inp.value = String(Math.max(0, Math.min(max, Math.round((Number(inp.value) + d) * 100) / 100))); paint(); commit(); }, { passive: false });
    return h('span', { class: 'tl-volwrap' }, inp, num);
  };
  const heads = h('div', { class: 'tl-heads' },
    h('div', { class: 'tl-head tl-rulerh' }, h('span', { class: 'tl-hname' }, 'tempo')),
    head('filters', 'FX filtros', { state: 'fx' }), head('vignette', 'Vinheta', { state: 'fx' }),
    head('video', 'V1 vídeo'),
    head('narration', 'A1 narração', { audio: true, vol: volCtl('narrationVolume', 'Narração', p.narrationVolume ?? 1, 1.5, 1) }),
    head('music', 'A2 música', { audio: true, vol: volCtl('musicVolume', 'Música', p.musicVolume ?? 0.05, 1.5, 0.05) }),
    head('sfx', 'Efeitos', { audio: true, vol: volCtl('sfxVolume', 'Efeitos', p.sfxVolume ?? 0.05, 1.5, 0.05) }),
    head('subs', 'S1 legendas'));
  const inner = h('div', { class: 'tl-inner' }, ruler, fTrack, gTrack, vTrack, aTrack, mTrack, xTrack, sTrack, ph);
  inner.style.width = `${width}px`;
  const scroll = h('div', { class: 'tl-scroll' }, inner);
  scroll.addEventListener('scroll', () => { heads.scrollTop = scroll.scrollTop; });
  const root = h('div', { class: 'tl', id: 'tl' }, heads, scroll);
  const hiddenLanes = (['video', 'narration', 'music', 'sfx', 'subs', 'fx'] as const).filter((k) => trk(k).hidden);
  for (const k of hiddenLanes) root.classList.add(`tl-hide-${k}`);
  if (hiddenLanes.length) {
    const names: Record<string, string> = { video: 'vídeo', narration: 'narração', music: 'música', sfx: 'efeitos', subs: 'legendas', fx: 'FX' };
    /* o olho da faixa oculta some junto; esta barra devolve o controle (H também alterna o vídeo) */
    root.prepend(h('div', { class: 'tl-restore' },
      h('span', { class: 'grow' }, `Faixa(s) oculta(s): ${hiddenLanes.map((k) => names[k]).join(', ')} — só na visualização, o render não muda`),
      h('button', { class: 'small', onclick: () => { for (const k of hiddenLanes) saveTrack(k, { hidden: false }); } }, '👁 Mostrar')));
  }

  /* atalhos: R inverte, M espelha, Shift+M muta a narração, H oculta a faixa de vídeo */
  const onKey = (ev: KeyboardEvent) => {
    const t = ev.target as HTMLElement | null;
    if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
    if (finalVideo?.isConnected) return;   // vídeo final aberto: R/M/H não mexem nas cenas por trás
    if (!current || current.id !== p.id || !p.scenes.length) return;
    const sc = p.scenes.find((s) => s.id === anchor) ?? p.scenes[0]!;
    const k = ev.key.toLowerCase();
    if (k === 'r') { ev.preventDefault(); void guard(async () => { current = (await forge.updateScene(p.id, sc.id, { transform: { ...(sc.transform ?? {}), reverse: !sc.transform?.reverse } })).project; renderEditor(true); }); }
    else if (k === 'm' && !ev.shiftKey) { ev.preventDefault(); void guard(async () => { current = (await forge.updateScene(p.id, sc.id, { transform: { ...(sc.transform ?? {}), mirror: !sc.transform?.mirror } })).project; renderEditor(true); }); }
    else if (k === 'm' && ev.shiftKey) { ev.preventDefault(); saveTrack('narration', { muted: !trk('narration').muted }); }
    else if (k === 'h') { ev.preventDefault(); saveTrack('video', { hidden: !trk('video').hidden }); }
  };
  if (tlKeyHandler) document.removeEventListener('keydown', tlKeyHandler);
  tlKeyHandler = onKey; document.addEventListener('keydown', onKey);
  return root;
}

/* ── efeitos: filtros, vinhetas e transições (cartões visuais) ── */
const FX_VIGNETTE: Array<[string, string]> = [['none', 'Sem vinheta'], ['soft', 'Suave'], ['strong', 'Forte']];
const FX_TRANS: Array<[string, string, string]> = [
  ['none', 'Corte seco', '✂️'], ['fade', 'Fade cruzado', '🌫️'], ['fadeblack', 'Fade p/ preto', '⬛'], ['fadewhite', 'Fade p/ branco', '⬜'], ['dissolve', 'Dissolver', '✨'],
  ['wipeleft', 'Cortina ←', '⬅️'], ['wiperight', 'Cortina →', '➡️'], ['slideleft', 'Deslizar ←', '⏪'], ['slideup', 'Deslizar ↑', '⏫'],
  ['circleopen', 'Círculo abre', '⭕'], ['circleclose', 'Círculo fecha', '🔘'], ['radial', 'Radial', '🌀'], ['pixelize', 'Pixelizar', '👾'], ['zoomin', 'Zoom', '🔍'], ['hblur', 'Desfoque', '💨'],
];
/** Grade de cartões com amostra visual; `onPick` recebe o valor. */
function fxTiles(kind: 'filter' | 'vignette' | 'transition', value: string, onPick: (v: string) => void): HTMLElement {
  const list: Array<[string, string, string?]> = kind === 'filter' ? FX_FILTERS : kind === 'vignette' ? FX_VIGNETTE : FX_TRANS;
  return h('div', { class: `fxtiles fx-${kind}s`, 'data-fx': kind }, ...list.map(([v, l, ico]) => {
    const sample = kind === 'transition'
      ? h('span', { class: 'fxsample tr' }, ico ?? '')
      : h('span', { class: `fxsample${kind === 'filter' ? ` fx-${v}` : ''}` }, kind === 'vignette' && v !== 'none' ? h('span', { class: `vig vig-${v}` }) : null);
    return h('button', { class: `fxtile${v === value ? ' sel' : ''}`, 'data-v': v, title: l, onclick: () => onPick(v) }, sample, h('span', {}, l));
  }));
}

type Fx = NonNullable<Scene['effects']>;
const FX_DEFAULT: Fx = { filter: 'none', zoom: 'none', fadeIn: false, fadeOut: false, vignette: 'none', transition: 'none', transitionSec: 0.6 };
const fxLabel = (kind: 'filter' | 'vignette' | 'transition', v?: string) =>
  (kind === 'filter' ? FX_FILTERS : kind === 'vignette' ? FX_VIGNETTE : FX_TRANS).find((x) => x[0] === (v ?? 'none'))?.[1] ?? v ?? '';

/** Aplica um patch de efeitos a várias cenas (cada cena mantém o resto dos seus efeitos). */
async function applyFx(p: Project, ids: string[], patch: (sc: Scene, i: number) => Partial<Fx>, msg: string) {
  const list = p.scenes.filter((s) => ids.includes(s.id));
  for (const [i, sc] of list.entries()) current = (await forge.updateScene(p.id, sc.id, { effects: { ...FX_DEFAULT, ...(sc.effects ?? {}), ...patch(sc, i) } }, false)).project;
  toast(`${msg} Use "Renderizar final" para gravar no vídeo.`); renderEditor(true);
}
/** Mesma transição em todas as junções do vídeo (a última cena não tem próxima). */
const transitionAll = (p: Project, kind: string, sec: number) =>
  applyFx(p, p.scenes.map((s) => s.id), (sc) => ({ transition: (sc.index === p.scenes.length ? 'none' : kind) as Fx['transition'], transitionSec: sec }), `Transição "${fxLabel('transition', kind)}" em todo o vídeo.`);
/** Transições aleatórias em todo o vídeo: variadas, sem repetir a anterior, duração 0,4–0,9 s. */
function randomTransitions(p: Project) {
  const pool = FX_TRANS.map((x) => x[0]).filter((v) => v !== 'none');
  let prev = '';
  const picks = p.scenes.map((sc) => {
    if (sc.index === p.scenes.length) return { t: 'none', s: 0.6 };
    let t = pool[Math.floor(Math.random() * pool.length)]!;
    while (t === prev && pool.length > 1) t = pool[Math.floor(Math.random() * pool.length)]!;
    prev = t;
    return { t, s: Math.round((0.4 + Math.random() * 0.5) * 10) / 10 };
  });
  return applyFx(p, p.scenes.map((s) => s.id), (_sc, i) => ({ transition: picks[i]!.t as Fx['transition'], transitionSec: picks[i]!.s }), 'Transições aleatórias aplicadas em todo o vídeo.');
}

/* ── trechos de filtro/vinheta (timeline estilo CapCut) ── */
const segsOf = (p: Project) => p.fxSegments ?? [];
const rangeOf = (p: Project, ids: string[]) => {
  const idx = p.scenes.map((s, i) => (ids.includes(s.id) ? i : -1)).filter((i) => i >= 0);
  if (!idx.length) return { a: 0, b: totalOf(p) };
  return { a: sceneStart(p, Math.min(...idx)), b: sceneStart(p, Math.max(...idx)) + dur(p.scenes[Math.max(...idx)]!) };
};
async function saveSegs(p: Project, segs: FxSegment[], msg?: string) {
  current = await forge.updateProject(p.id, { fxSegments: segs });
  if (msg) toast(`${msg} Use "Renderizar final" para gravar no vídeo.`);
  renderEditor(true);
}
/**
 * Aplica filtro/vinheta. mode 'replace' troca o efeito da camada de base no intervalo;
 * mode 'add' coloca POR CIMA, numa camada livre (vários efeitos no mesmo vídeo, como no CapCut).
 */
function applySeg(p: Project, kind: FxSegment['kind'], value: string, scope: { ids?: string[]; all?: boolean; seg?: FxSegment }, mode: 'replace' | 'add' = 'replace') {
  const total = totalOf(p);
  let segs = segsOf(p);
  const r = scope.all ? { a: 0, b: total } : rangeOf(p, scope.ids ?? []);
  if (scope.seg) segs = value === 'none' ? segs.filter((s) => s.id !== scope.seg!.id) : segs.map((s) => (s.id === scope.seg!.id ? { ...s, value } : s));
  else if (mode === 'add' && value !== 'none') segs = addSegLayer(segs, kind, value, r.a, r.b, total, !!scope.all);
  else segs = placeSeg(segs, kind, value, r.a, r.b, total, !!scope.all, 0);
  const what = `${kind === 'filter' ? 'Filtro' : 'Vinheta'} "${fxLabel(kind, value)}"`;
  return saveSegs(p, segs, value === 'none' ? `${kind === 'filter' ? 'Filtro' : 'Vinheta'} removido(a).` : `${what} ${mode === 'add' && !scope.seg ? 'adicionado(a) por cima' : 'aplicado(a)'}${scope.all ? ' em todo o vídeo' : scope.seg ? ' no trecho' : ' nas cenas escolhidas'}.`);
}

/** Valor CSS de cada filtro (prévia): vários filtros empilham na mesma cena. */
const FILTER_CSS: Record<string, string> = {
  bw: 'grayscale(1)', sepia: 'sepia(.9)', vivid: 'saturate(1.5) contrast(1.06)', warm: 'sepia(.25) saturate(1.25) hue-rotate(-8deg)', cool: 'saturate(1.1) hue-rotate(14deg)', blur: 'blur(3px)',
  cinematic: 'contrast(1.1) saturate(.9) hue-rotate(-4deg)', teal_orange: 'saturate(1.15) hue-rotate(-10deg) contrast(1.05)', vintage: 'sepia(.35) contrast(.92) saturate(.85) brightness(1.04)',
  noir: 'grayscale(1) contrast(1.35) brightness(.97)', matte: 'contrast(.86) saturate(.85) brightness(1.05)', dramatic: 'contrast(1.25) saturate(1.15) brightness(.95)',
};

/**
 * Faixas de efeitos acima dos clipes (estilo CapCut): uma LINHA por camada. Cada trecho
 * se arrasta (mover), estica pelas bordas e sobe/desce de camada arrastando na vertical.
 * Ímã nas divisas das cenas, no começo e no fim. Clique sem arrastar abre o exibidor.
 */
function fxTracks(p: Project): HTMLElement[] {
  const total = totalOf(p);
  const cuts = [0, ...p.scenes.map((_, i) => sceneStart(p, i + 1))];
  const snap = (t: number) => { const near = cuts.reduce((b, c) => (Math.abs(c - t) < Math.abs(b - t) ? c : b), cuts[0]!); return Math.abs(near - t) * pxPerSec < 8 ? near : Math.round(t * 10) / 10; };
  const ROW = 30;
  const rows = (kind: FxSegment['kind']) => {
    const n = layersOf(p.fxSegments, kind);
    const out: HTMLElement[] = [];
    for (let layer = n - 1; layer >= 0; layer--) {   // camadas de cima aparecem em cima
      const tr = h('div', { class: 'track fxtrack', 'data-track': kind, 'data-layer': String(layer) });
      for (const sg of segsOf(p).filter((s) => s.kind === kind && (s.layer ?? 0) === layer)) {
        const end = segEnd(sg, total);
        const bar = h('div', { class: `bar fx ${kind}${sg.toEnd ? ' toend' : ''}`, 'data-seg': sg.id, title: `${fxLabel(kind, sg.value)} · camada ${layer + 1} · ${sg.start.toFixed(1)}s → ${sg.toEnd ? 'fim' : end.toFixed(1) + 's'} — arraste (também para cima/baixo), puxe as bordas, clique para trocar` },
          h('span', { class: 'hd l', title: 'Puxe para mudar o início' }),
          kind === 'filter' ? h('span', { class: `fxdot fx-${sg.value}` }) : h('span', { class: 'fxdot vigdot' }),
          h('span', { class: 'lbl' }, fxLabel(kind, sg.value)),
          h('span', { class: 'x', title: 'Remover este trecho', onclick: (e) => { e.stopPropagation(); void saveSegs(p, segsOf(p).filter((s) => s.id !== sg.id), 'Trecho removido.'); } }, '×'),
          h('span', { class: 'hd r', title: 'Puxe para mudar o fim' }));
        bar.style.left = `${sg.start * pxPerSec}px`; bar.style.width = `${Math.max(6, (end - sg.start) * pxPerSec - 2)}px`;
        bar.addEventListener('mousedown', (e) => {
          if ((e.target as HTMLElement).classList.contains('x')) return;
          e.preventDefault(); e.stopPropagation();
          const mode = (e.target as HTMLElement).classList.contains('l') ? 'l' : (e.target as HTMLElement).classList.contains('r') ? 'r' : 'move';
          const x0 = e.clientX, y0 = e.clientY; let s = sg.start, en = end, moved = false, dl = 0;
          const move = (m: MouseEvent) => {
            const dt = (m.clientX - x0) / pxPerSec; if (Math.abs(m.clientX - x0) > 3 || Math.abs(m.clientY - y0) > 6) moved = true;
            if (mode === 'move') {
              const len = end - sg.start; s = Math.max(0, Math.min(total - len, snap(sg.start + dt))); en = s + len;
              dl = Math.max(-layer, Math.min(9 - layer, -Math.round((m.clientY - y0) / ROW)));   // para cima = camada maior
              bar.style.transform = `translateY(${-dl * ROW}px)`;
            } else if (mode === 'l') s = Math.max(0, Math.min(en - 0.2, snap(sg.start + dt)));
            else en = Math.min(total, Math.max(s + 0.2, snap(end + dt)));
            bar.style.left = `${s * pxPerSec}px`; bar.style.width = `${Math.max(6, (en - s) * pxPerSec - 2)}px`;
          };
          const up = () => {
            window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up);
            if (!moved) { openFxViewer(p, [], kind, sg); return; }
            const others = segsOf(p).filter((x) => x.id !== sg.id);
            void saveSegs(p, placeSeg(others, kind, sg.value, s, en, total, en >= total - 0.01, layer + dl));
          };
          window.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
        });
        tr.append(bar);
      }
      out.push(h('div', { class: 'tname' }, `${kind === 'filter' ? '🎨 Filtros' : '🔲 Vinhetas'}${n > 1 ? ` · camada ${layer + 1}` : ''} `, layer === n - 1 ? add(kind) : null), tr);
    }
    return out;
  };
  const add = (kind: FxSegment['kind']) => h('button', { class: 'tadd', title: `Adicionar ${kind === 'filter' ? 'filtro' : 'vinheta'} por cima (nova camada nas cenas selecionadas)`, onclick: () => openFxViewer(p, selected.length ? selected : p.scenes.map((s) => s.id), kind, undefined, 'add') }, '＋');
  return [...rows('filter'), ...rows('vignette')];
}

/**
 * Exibidor de efeitos (janela): prévia com o efeito ao vivo, cartões de filtro/vinheta/transição
 * e o alcance (cenas escolhidas, todo o vídeo ou o trecho clicado na timeline).
 */
function openFxViewer(p: Project, ids: string[], focus: 'filter' | 'vignette' | 'transition' = 'filter', seg?: FxSegment, mode0: 'replace' | 'add' = 'replace') {
  let mode = mode0;
  let scope: 'sel' | 'all' | 'seg' = seg ? 'seg' : ids.length === p.scenes.length && p.scenes.length > 1 ? 'all' : 'sel';
  let tab: 'filter' | 'vignette' | 'transition' = seg ? seg.kind : focus;
  if (!ids.length) ids = selected.length ? [...selected] : p.scenes.slice(0, 1).map((s) => s.id);
  const box = h('div', { class: 'modal pmodal fxviewer', id: 'fx-viewer' });
  const close = () => { bg.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
  const bg = h('div', { class: 'modal-bg', onclick: (e) => { if (e.target === bg) close(); } }, box);
  const sceneForPreview = () => {
    if (scope === 'seg' && seg) { const t = seg.start + 0.01; return p.scenes.find((_, i) => sceneStart(p, i) <= t && t < sceneStart(p, i) + dur(p.scenes[i]!)) ?? p.scenes[0]; }
    return p.scenes.find((s) => s.id === ids[0]) ?? p.scenes[0];
  };
  const valueNow = (kind: FxSegment['kind']) => {
    if (scope === 'seg' && seg) { const sg = seg; return (segsOf(p).find((s) => s.id === sg.id)?.value) ?? (sg.kind === kind ? sg.value : 'none'); }
    const sc = sceneForPreview(); if (!sc) return 'none';
    const vals = segsAt(segsOf(p), kind, sceneStart(p, p.scenes.indexOf(sc)) + 0.01, totalOf(p));
    return vals[vals.length - 1] ?? 'none';
  };
  const stagePreview = (enter?: string) => {
    const sc = sceneForPreview();
    const st = h('div', { class: 'stage fxstage' });
    if (!sc) return st;
    const vis = pickVisual(sc);
    const filter = valueNow('filter'), vig = valueNow('vignette');
    const layer = h('div', { class: `pv-layer${filter !== 'none' ? ' fx-' + filter : ''}${enter ? ' tr-' + enter : ''}` });
    if (enter) layer.style.animationDuration = `${Math.max(0.5, sc.effects?.transitionSec ?? 0.6)}s`;
    layer.append(vis ? (vis.video ? (() => { const v = h('video', { src: forge.mediaUrl(vis.path), autoplay: true, loop: true, playsinline: true }); v.muted = true; return v; })() : h('img', { src: forge.mediaUrl(vis.path) }))
      : h('div', { class: 'fxsample big' }));
    if (vig !== 'none') layer.append(h('div', { class: `vig vig-${vig}` }));
    st.append(layer, h('div', { class: 'scnum' }, scope === 'seg' && seg ? `trecho ${seg.start.toFixed(1)}s → ${seg.toEnd ? 'fim' : seg.end.toFixed(1) + 's'}` : `cena ${sc.index}`));
    return st;
  };
  const after = (enter?: string) => { p = current!; if (seg) seg = segsOf(p).find((s) => s.id === seg!.id) ?? seg; paint(enter); };
  const paint = (enter?: string) => {
    const sc = sceneForPreview();
    const tabs = h('div', { class: 'seg' }, ...([['filter', '🎨 Filtros'], ['vignette', '🔲 Vinhetas'], ...(scope === 'seg' ? [] : [['transition', '🔀 Transições']])] as Array<[typeof tab, string]>).map(([v, l]) =>
      h('button', { class: tab === v ? 'on' : '', onclick: () => { tab = v; paint(); } }, l)));
    const scopes = h('div', { class: 'seg' }, ...([...(seg ? [['seg', `Este trecho (${fxLabel(seg.kind, seg.value)})`]] : []), ['sel', `Cena(s) escolhida(s) · ${ids.length}`], ['all', `Todo o vídeo · ${p.scenes.length} cenas`]] as Array<[typeof scope, string]>).map(([v, l]) =>
      h('button', { class: scope === v ? 'on' : '', 'data-scope': v, onclick: () => { scope = v; if (v === 'seg' && seg) tab = seg.kind; paint(); } }, l)));
    const sec = h('input', { type: 'number', min: '0.2', max: '2', step: '0.1', value: String(sc?.effects?.transitionSec ?? 0.6), class: 'num', id: 'fxv-sec' }) as HTMLInputElement;
    const trTarget = () => scope === 'all' ? p.scenes.map((s) => s.id) : ids;
    box.replaceChildren(
      h('div', { class: 'row' }, h('h3', {}, '✨ Exibidor de efeitos'), h('span', { class: 'sp' }), h('button', { onclick: close, title: 'Fechar (Esc)' }, '✕')),
      h('div', { class: 'row' }, h('span', { class: 'muted' }, 'Aplicar em:'), scopes,
        scope === 'seg' || tab === 'transition' ? '' : h('div', { class: 'seg', id: 'fxv-mode' }, ...([['replace', '↔ Substituir'], ['add', '➕ Adicionar por cima (nova camada)']] as Array<[typeof mode, string]>).map(([v, l]) =>
          h('button', { class: mode === v ? 'on' : '', 'data-mode': v, onclick: () => { mode = v; paint(); } }, l)))),
      h('div', { class: 'fxv-grid' },
        h('div', {}, stagePreview(enter), h('div', { class: 'muted' }, `Aqui: filtro ${fxLabel('filter', valueNow('filter')).toLowerCase()} · vinheta ${fxLabel('vignette', valueNow('vignette')).toLowerCase()}${sc ? ` · transição ${fxLabel('transition', sc.effects?.transition).toLowerCase()}` : ''}`),
          h('div', { class: 'muted' }, 'Filtros e vinhetas viram trechos na timeline: arraste para mover e puxe as bordas para ajustar.')),
        h('div', {}, tabs,
          tab === 'transition'
            ? h('div', {}, fxTiles('transition', sc?.effects?.transition ?? 'none', (v) => void applyFx(p, trTarget(), (s) => ({ transition: (s.index === p.scenes.length ? 'none' : v) as Fx['transition'], transitionSec: Number(sec.value) || 0.6 }), scope === 'all' ? 'Transição em todo o vídeo.' : 'Transição aplicada.').then(() => after(v))),
              h('div', { class: 'row' }, h('label', {}, 'Duração (s)', sec),
                h('button', { id: 'fxv-random', onclick: () => void randomTransitions(p).then(() => { scope = 'all'; after(); }) }, '🎲 Transições aleatórias em todo o vídeo'),
                h('button', { onclick: () => void transitionAll(p, 'none', 0.6).then(() => after()) }, '✂️ Remover todas')))
            : h('div', {}, fxTiles(tab, valueNow(tab), (v) => void applySeg(p, tab as FxSegment['kind'], v, scope === 'seg' ? { seg } : scope === 'all' ? { all: true } : { ids }, mode).then(() => after())),
              scope === 'seg' && seg ? h('div', { class: 'row' }, h('button', { class: 'danger', onclick: () => void saveSegs(p, segsOf(p).filter((s) => s.id !== seg!.id), 'Trecho removido.').then(close) }, '🗑 Remover este trecho')) : ''))));
  };
  document.addEventListener('keydown', onKey);
  document.body.append(bg); paint();
}

/** Efeitos das cenas selecionadas: filtro/vinheta viram trechos da timeline; transição e movimento são da cena. */
function effectsCard(p: Project, sel: Scene[]): HTMLElement {
  if (!sel.length) return h('div', { class: 'card muted' }, 'Selecione cenas para aplicar efeitos.');
  const base: Fx = { ...FX_DEFAULT, ...(sel[0]!.effects ?? {}) };
  const ids = sel.map((s) => s.id);
  const t0 = sceneStart(p, p.scenes.indexOf(sel[0]!)) + 0.01;
  const apply = (patch: Partial<Fx>) => void applyFx(p, ids, () => patch, `Efeito aplicado a ${sel.length} cena(s).`);
  const tsec = h('input', { type: 'number', min: '0.2', max: '2', step: '0.1', value: String(base.transitionSec ?? 0.6), class: 'num', id: 'fx-trsec' }) as HTMLInputElement;
  tsec.addEventListener('change', () => apply({ transitionSec: Math.min(2, Math.max(0.2, Number(tsec.value) || 0.6)) }));
  const isLast = sel.length === 1 && sel[0]!.index === p.scenes.length;
  return h('div', { class: 'card', id: 'fx-card' },
    h('div', { class: 'row' }, h('span', { class: 'ico' }, icon('fx')), h('strong', {}, `Efeitos ${sel.length > 1 ? `(${sel.length} cenas)` : `da cena ${sel[0]!.index}`}`), h('span', { class: 'sp' }),
      h('button', { class: 'small primary', id: 'fx-open-viewer', onclick: () => openFxViewer(p, ids) }, '✨ Abrir exibidor de efeitos')),
    h('h4', {}, '🎨 Filtro de cor ', h('span', { class: 'muted' }, '— vira um trecho na faixa "Filtros"')), fxTiles('filter', segAt(p.fxSegments, 'filter', t0, totalOf(p)), (v) => void applySeg(p, 'filter', v, { ids })),
    h('h4', {}, '🔲 Vinheta'), fxTiles('vignette', segAt(p.fxSegments, 'vignette', t0, totalOf(p)), (v) => void applySeg(p, 'vignette', v, { ids })),
    h('h4', {}, '🔀 Transição para a próxima cena', isLast ? h('span', { class: 'muted' }, ' — última cena: sem próxima') : null),
    fxTiles('transition', base.transition ?? 'none', (v) => apply({ transition: v as Fx['transition'] })),
    h('div', { class: 'row' },
      h('button', { class: 'small', id: 'fx-tr-all', title: 'Usa a transição desta cena em todas as junções do vídeo', onclick: () => void transitionAll(p, base.transition && base.transition !== 'none' ? base.transition : 'fade', base.transitionSec ?? 0.6) }, '🔁 Esta transição em todo o vídeo'),
      h('button', { class: 'small', id: 'fx-tr-random', onclick: () => void randomTransitions(p) }, '🎲 Transições aleatórias em todo o vídeo')),
    h('div', { class: 'row' }, h('label', {}, 'Duração da transição (s)', tsec),
      h('button', { class: 'small', onclick: () => apply({ transition: 'none' }) }, 'Tirar transição')));
}

/** Sorteia valores para N cenas sem repetir o vizinho. */
function randomPicks(pool: string[], n: number): string[] {
  let prev = '';
  return Array.from({ length: n }, () => {
    let v = pool[Math.floor(Math.random() * pool.length)]!;
    while (v === prev && pool.length > 1) v = pool[Math.floor(Math.random() * pool.length)]!;
    prev = v; return v;
  });
}
/** Cartões com ícone (animação, textura). */
function iconTiles(list: Array<[string, string, string]>, value: string, attr: string, onPick: (v: string) => void): HTMLElement {
  return h('div', { class: 'fxtiles icon-tiles', 'data-fx': attr }, ...list.map(([v, l, ico]) =>
    h('button', { class: `fxtile${v === value ? ' sel' : ''}`, 'data-v': v, title: l, onclick: () => onPick(v) }, h('span', { class: `fxsample tr ${attr}-${v}` }, ico), h('span', {}, l))));
}
/**
 * Aplicar um efeito de cena (animação ou textura) em lote: nas selecionadas, em todas, variado em todas
 * (cada cena sorteia um tipo) ou em cenas sorteadas (~1/3, com o tipo escolhido).
 */
function batchRow(p: Project, field: 'zoom' | 'texture', label: string, list: Array<[string, string, string]>, current0: () => string): HTMLElement {
  const all = p.scenes.map((s) => s.id), pool = list.map((x) => x[0]).filter((v) => v !== 'none');
  const nameOf = (v: string) => list.find((x) => x[0] === v)?.[1] ?? v;
  return h('div', { class: 'row batch-row' },
    h('button', { class: 'small', 'data-batch': `${field}-all`, title: `Usa ${label.toLowerCase()} escolhida em todas as cenas`, onclick: () => {
      const v = current0(); void applyFx(p, all, () => ({ [field]: v }) as Partial<Fx>, `${label} "${nameOf(v)}" em todas as cenas.`);
    } }, '🔁 Em todas as cenas'),
    h('button', { class: 'small', 'data-batch': `${field}-vary`, title: 'Cada cena ganha um tipo sorteado (sem repetir o da cena anterior)', onclick: () => {
      const picks = randomPicks(pool, p.scenes.length);
      void applyFx(p, all, (_sc, i) => ({ [field]: picks[i] }) as Partial<Fx>, `${label}: tipos variados em todas as cenas.`);
    } }, '🎲 Variado em todas'),
    h('button', { class: 'small', 'data-batch': `${field}-some`, title: `Sorteia ~1/3 das cenas para receber ${label.toLowerCase()} escolhida; as outras ficam sem`, onclick: () => {
      const v = current0() !== 'none' ? current0() : pool[Math.floor(Math.random() * pool.length)]!;
      const n = Math.max(1, Math.round(p.scenes.length / 3)), chosen = new Set([...all].sort(() => Math.random() - 0.5).slice(0, n));
      void applyFx(p, all, (sc) => ({ [field]: chosen.has(sc.id) ? v : 'none' }) as Partial<Fx>, `${label} "${nameOf(v)}" em ${n} cena(s) sorteada(s).`);
    } }, '🎯 Em cenas sorteadas'),
    h('button', { class: 'small', 'data-batch': `${field}-clear`, onclick: () => void applyFx(p, all, () => ({ [field]: 'none' }) as Partial<Fx>, `${label}: removida de todas as cenas.`) }, 'Limpar todas'));
}

/** Aba Animação: movimento de câmera por cena (zoom, pans, tremor, pulso, deriva) + fades. */
function animCard(p: Project, sel: Scene[]): HTMLElement {
  const ids = sel.map((s) => s.id), base: Fx = { ...FX_DEFAULT, ...(sel[0]?.effects ?? {}) };
  let pick: string = base.zoom ?? 'none';
  const apply = (patch: Partial<Fx>) => ids.length ? void applyFx(p, ids, () => patch, `Animação aplicada a ${ids.length} cena(s).`) : toast('Selecione cenas na timeline (ou use "Em todas as cenas").', true);
  const fi = h('input', { type: 'checkbox', id: 'fx-fadein' }) as HTMLInputElement; fi.checked = !!base.fadeIn; fi.addEventListener('change', () => apply({ fadeIn: fi.checked }));
  const fo = h('input', { type: 'checkbox', id: 'fx-fadeout' }) as HTMLInputElement; fo.checked = !!base.fadeOut; fo.addEventListener('change', () => apply({ fadeOut: fo.checked }));
  return h('div', { class: 'card', id: 'anim-card' },
    h('div', { class: 'row' }, h('span', { class: 'ico' }, '🎥'), h('strong', {}, `Animação ${sel.length > 1 ? `(${sel.length} cenas)` : sel.length ? `da cena ${sel[0]!.index}` : ''}`),
      h('span', { class: 'muted' }, 'movimento de câmera sobre a imagem/vídeo da cena')),
    iconTiles(FX_ZOOM, pick, 'anim', (v) => { pick = v; apply({ zoom: v as Fx['zoom'] }); }),
    batchRow(p, 'zoom', 'Animação', FX_ZOOM, () => pick),
    h('h4', {}, 'Entrada e saída'),
    h('div', { class: 'row' }, h('label', { class: 'inline chk' }, fi, 'Fade in (aparece do preto)'), h('label', { class: 'inline chk' }, fo, 'Fade out (some no preto)')));
}

/** Aba Texturas: textura por cena (chuviscado, VHS, poeira…) + grão de filme e faixas de cinema no vídeo inteiro. */
function textureCard(p: Project, sel: Scene[]): HTMLElement {
  const ids = sel.map((s) => s.id);
  let pick: string = sel[0]?.effects?.texture ?? 'none';
  const fe = { grain: false, letterbox: false, ...(p.finalEffects ?? {}) };
  const save = (patch: Partial<NonNullable<Project['finalEffects']>>) => void guard(async () => {
    current = await forge.updateProject(p.id, { finalEffects: { ...fe, ...patch } }); toast('Acabamento do vídeo final atualizado. Use "Renderizar final" para gravar.'); renderEditor(true);
  });
  const gr = h('input', { type: 'checkbox', id: 'ffx-grain' }) as HTMLInputElement; gr.checked = !!fe.grain; gr.addEventListener('change', () => save({ grain: gr.checked }));
  const lb = h('input', { type: 'checkbox', id: 'ffx-letterbox' }) as HTMLInputElement; lb.checked = !!fe.letterbox; lb.addEventListener('change', () => save({ letterbox: lb.checked }));
  return h('div', { class: 'card', id: 'tex-card' },
    h('div', { class: 'row' }, h('span', { class: 'ico' }, '📺'), h('strong', {}, `Textura ${sel.length > 1 ? `(${sel.length} cenas)` : sel.length ? `da cena ${sel[0]!.index}` : ''}`),
      h('span', { class: 'muted' }, 'por cima da imagem — gravada na montagem')),
    iconTiles(FX_TEX, pick, 'tex', (v) => {
      pick = v;
      if (!ids.length) { toast('Selecione cenas na timeline (ou use "Em todas as cenas").', true); return; }
      void applyFx(p, ids, () => ({ texture: v as Fx['texture'] }), `Textura aplicada a ${ids.length} cena(s).`);
    }),
    batchRow(p, 'texture', 'Textura', FX_TEX, () => pick),
    h('h4', {}, 'Vídeo inteiro'),
    h('div', { class: 'row' }, h('label', { class: 'inline chk' }, gr, '🎬 Grão de filme'), h('label', { class: 'inline chk' }, lb, '▬ Faixas de cinema (letterbox)')));
}

/** Aba Marca d'água: texto e/ou imagem, posição na tela, opacidade e tamanho (opcional). */
function watermarkCard(p: Project): HTMLElement {
  const w = { enabled: false, position: 'br' as const, opacity: 0.6, size: 6, ...(p.watermark ?? {}) };
  const on = h('input', { type: 'checkbox', id: 'wm-on' }) as HTMLInputElement; on.checked = !!p.watermark?.enabled;
  const text = h('input', { id: 'wm-text', value: w.text ?? '', placeholder: 'Ex.: @meucanal', maxlength: '120' }) as HTMLInputElement;
  let image = w.image ?? '';
  let position: NonNullable<Project['watermark']>['position'] = w.position;
  const op = h('input', { type: 'range', min: '5', max: '100', value: String(Math.round(w.opacity * 100)), id: 'wm-op' }) as HTMLInputElement;
  const size = h('input', { type: 'range', min: '2', max: '30', step: '0.5', value: String(w.size), id: 'wm-size' }) as HTMLInputElement;
  const opL = h('span', { class: 'muted' }, `${op.value}%`), sizeL = h('span', { class: 'muted' }, `${size.value}%`);
  const save = (msg?: string) => void guard(async () => {
    const patch = text.value.trim() || image ? { enabled: on.checked, text: text.value.trim(), image, position, opacity: Number(op.value) / 100, size: Number(size.value) } : null;
    current = await forge.updateProject(p.id, { watermark: patch });
    showScene(current.scenes.find((s) => s.id === selected[0]));
    if (msg) toast(msg);
  });
  on.addEventListener('change', () => save(on.checked ? 'Marca d\'água ligada — "Renderizar final" grava no vídeo' : 'Marca d\'água desligada'));
  text.addEventListener('change', () => { if (text.value.trim() && !on.checked) on.checked = true; save(); });
  op.addEventListener('input', () => { opL.textContent = `${op.value}%`; }); op.addEventListener('change', () => save());
  size.addEventListener('input', () => { sizeL.textContent = `${size.value}%`; }); size.addEventListener('change', () => save());
  /* posição: grade 3×3 com os 5 lugares possíveis */
  const POS: Array<[NonNullable<Project['watermark']>['position'] | '', string]> = [['tl', '↖'], ['', ''], ['tr', '↗'], ['', ''], ['center', '⏺'], ['', ''], ['bl', '↙'], ['', ''], ['br', '↘']];
  const grid = h('div', { class: 'wm-grid', id: 'wm-pos' }, ...POS.map(([v, ic]) => v
    ? h('button', { class: `small${position === v ? ' on' : ''}`, 'data-wm-pos': v, title: { tl: 'Canto superior esquerdo', tr: 'Canto superior direito', bl: 'Canto inferior esquerdo', br: 'Canto inferior direito', center: 'Centro' }[v],
      onclick: (e: Event) => { position = v; grid.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.currentTarget)); save(); } }, ic)
    : h('span', {})));
  const imgLbl = h('span', { class: 'muted', id: 'wm-img-name' }, image ? basename(image) : 'nenhuma imagem');
  return h('div', { class: 'card', id: 'wm-card' },
    h('div', { class: 'row' }, h('span', { class: 'ico' }, '💧'), h('strong', {}, "Marca d'água"), h('label', { class: 'inline chk' }, on, 'gravar no vídeo final'), h('span', { class: 'muted' }, '(opcional)')),
    h('label', {}, 'Texto', text),
    h('div', { class: 'row' }, h('strong', {}, 'Imagem/logo'), imgLbl,
      h('button', { class: 'small', id: 'wm-img', onclick: () => void guard(async () => { const f = await forge.watermarkPick(p.id); if (!f) return; image = f; imgLbl.textContent = basename(f); on.checked = true; save('Logo da marca d\'água definido'); }) }, '📁 Escolher…'),
      image ? h('button', { class: 'small', onclick: () => { image = ''; imgLbl.textContent = 'nenhuma imagem'; save(); } }, 'Tirar imagem') : null),
    h('div', { class: 'row wm-row' }, h('div', {}, h('div', { class: 'muted' }, 'Posição na tela'), grid),
      h('div', { class: 'grow' }, h('label', {}, 'Opacidade ', opL, op), h('label', {}, 'Tamanho ', sizeL, size))),
    h('div', { class: 'muted' }, 'Aparece na prévia. Texto: altura em % do vídeo; imagem: largura em % do vídeo. Entra por cima das legendas ao "Renderizar final".'));
}

/** Aba Exportar: a timeline para DaVinci Resolve, Premiere Pro ou CapCut. */
function exportCard(p: Project): HTMLElement {
  const item = (target: 'davinci' | 'premiere' | 'capcut', ico: string, name: string, desc: string) =>
    h('button', { class: 'export-item', 'data-exp': target, onclick: () => void exportTo(p, target) }, h('span', { class: 'exp-ico' }, ico), h('span', { class: 'exp-txt' }, h('strong', {}, name), h('span', { class: 'muted' }, desc)));
  return h('div', { class: 'card', id: 'export-card' },
    h('div', { class: 'row' }, h('span', { class: 'ico' }, '⇪'), h('strong', {}, 'Exportar como projeto de outro editor')),
    item('davinci', '🎚️', 'DaVinci Resolve', 'Timeline XML + mídia: 1 clipe por cena, narração, efeitos e música em faixas, legendas .srt'),
    item('premiere', '🅿️', 'Adobe Premiere Pro', 'Sequência XML (Arquivo → Importar) + mídia e legendas .srt'),
    item('capcut', '✂️', 'CapCut', 'Pasta pronta: clipes numerados na ordem, faixas de áudio do tamanho do vídeo e legendas .srt'),
    h('div', { class: 'muted' }, 'A pasta abre no fim, com o arquivo COMO-IMPORTAR.txt. Os clipes saem sem filtros/transições do FilmForge, para editar à vontade.'),
    wan2gpPostCard(p));
}

/** Pós-processamento do vídeo final pelo Wan2GP (upscale e fluidez), aplicado no fim da montagem. */
function wan2gpPostCard(p: Project): HTMLElement {
  const cur = p.wan2gpPost ?? {};
  const save = (patch: Partial<NonNullable<Project['wan2gpPost']>>) => void guard(async () => {
    current = await forge.updateProject(p.id, { wan2gpPost: { ...cur, ...patch } });
    toast('Pós-processamento do Wan2GP atualizado. Use "Renderizar final" para aplicar.'); renderEditor(true);
  });
  const select = (field: 'spatial' | 'temporal', opts: Array<[string, string]>) => {
    const s = h('select', { 'data-field': `wan2gp-${field}` }, ...opts.map(([v, l]) => h('option', { value: v }, l))) as HTMLSelectElement;
    s.value = cur[field] ?? ''; s.addEventListener('change', () => save({ [field]: s.value }));
    return s;
  };
  return h('div', { class: 'wan2gp-post' },
    h('div', { class: 'row' }, h('span', { class: 'ico' }, '✨'), h('strong', {}, 'Melhorar o vídeo final (Wan2GP)')),
    h('div', { class: 'row' }, h('label', {}, 'Resolução', select('spatial', WAN2GP_UPSCALE)), h('label', {}, 'Fluidez', select('temporal', WAN2GP_SMOOTH))),
    h('div', { class: 'muted' }, 'Roda no fim da montagem, com o Wan2GP local (feche o Wan2GP antes). Upscale por IA em vídeo longo demora: teste num vídeo curto primeiro.'));
}

/** Vídeo final: filtro/vinheta em todo o vídeo (trecho até o fim) + grão de filme e faixas de cinema. */
function finalFxCard(p: Project): HTMLElement {
  const fe = { grain: false, letterbox: false, ...(p.finalEffects ?? {}) };
  const total = totalOf(p);
  const save = (patch: Partial<NonNullable<Project['finalEffects']>>) => void guard(async () => {
    current = await forge.updateProject(p.id, { finalEffects: { ...fe, ...patch } }); toast('Acabamento do vídeo final atualizado. Use "Renderizar final" para gravar.'); renderEditor(true);
  });
  const whole = (kind: FxSegment['kind']) => segsOf(p).find((s) => s.kind === kind && s.start <= 0.01 && segEnd(s, total) >= total - 0.01)?.value ?? 'none';
  void save; void fe;   // grão e letterbox ficam na aba Texturas
  return h('div', { class: 'card', id: 'final-fx-card' },
    h('div', { class: 'row' }, h('span', { class: 'ico' }, '🎞️'), h('strong', {}, 'Vídeo inteiro'), h('span', { class: 'muted' }, 'filtro e vinheta do começo ao fim (viram trechos na timeline)')),
    h('h4', {}, '🎨 Filtro de cor'), fxTiles('filter', whole('filter'), (v) => void applySeg(p, 'filter', v, { all: true })),
    h('h4', {}, '🔲 Vinheta'), fxTiles('vignette', whole('vignette'), (v) => void applySeg(p, 'vignette', v, { all: true })));
}

/** Estilo das legendas do projeto (prévia + opção de gravar no vídeo). */
/** Opções de drama do projeto (editor): trilha, nome do personagem e efeitos dramáticos. Valem na próxima execução/"Renderizar final". */
function dramaOptionsRow(p: Project): HTMLElement {
  const mk = (id: string, on: boolean) => { const cb = h('input', { type: 'checkbox', id }) as HTMLInputElement; cb.checked = on; return cb; };
  const music = mk('dr-music', !p.musicOff), names = mk('dr-names', !!p.nameCards), fx = mk('dr-sfx', !!p.dramaSfx), faces = mk('dr-faces', !!p.faceSheets);
  const save = () => void guard(async () => {
    current = await forge.updateProject(p.id, { musicOff: !music.checked, nameCards: names.checked, dramaSfx: fx.checked, faceSheets: faces.checked } as never);
    toast('Opções salvas — rode o projeto de novo (só trilha/efeitos/montagem são refeitos)');
  });
  [music, names, fx, faces].forEach((el) => el.addEventListener('change', save));
  return h('div', { class: 'row', id: 'drama-opts' },
    h('label', { class: 'inline chk', title: 'Desmarcado: sem trilha sonora' }, music, '🎵 Trilha sonora'),
    h('label', { class: 'inline chk', title: 'Nome do personagem na tela na primeira cena em que ele fala (dramas, não quadrinho)' }, names, '🏷️ Nome do personagem'),
    h('label', { class: 'inline chk', title: 'Efeitos sonoros por código nos momentos dramáticos' }, fx, '💥 Efeitos dramáticos'),
    h('label', { class: 'inline chk', title: 'Cada personagem vai ao vídeo em 2 imagens: close do rosto (o mesmo com todas as roupas) + corpo 3/4 de frente e 3/4 de costas com o rosto borrado' }, faces, '🧑 Rosto em close + corpo 3/4'));
}

function subtitlesCard(p: Project): HTMLElement {
  const st = { ...subStyle(p) };
  const burn = h('input', { type: 'checkbox', id: 'sub-burn' }) as HTMLInputElement; burn.checked = st.burn;
  /* posição: 3 botões (embaixo / meio / em cima) */
  let position: 'bottom' | 'middle' | 'top' | 'instagram' = st.position;
  const posBtns = ([['top', '⬆ Em cima'], ['middle', '⏺ Meio'], ['instagram', '📱 Instagram'], ['bottom', '⬇ Embaixo']] as const).map(([v, label]) =>
    h('button', { class: `small${position === v ? ' on' : ''}`, 'data-sub-pos': v, onclick: () => { position = v; posBtns.forEach((b) => b.classList.toggle('on', b.dataset['subPos'] === v)); save(); } }, label) as HTMLButtonElement);
  const kind = h('select', { id: 'sub-kind' }, ...SUB_KINDS.map(([v, label]) => h('option', { value: v }, label))) as HTMLSelectElement;
  kind.value = st.kind ?? (st.box ? 'box' : 'classic');
  /* fonte da legenda: a mesma família vai para o .ass (libass) e para a prévia */
  const font = h('select', { id: 'sub-font', title: 'Fonte da legenda (vale na prévia e no .ass gravado no vídeo)' }, ...SUBTITLE_FONTS.map((f) => h('option', { value: f.id }, f.label))) as HTMLSelectElement;
  font.value = st.font ?? '';
  const size = h('input', { type: 'number', min: '16', max: '120', value: String(st.size), id: 'sub-size', class: 'num' }) as HTMLInputElement;
  const color = h('input', { type: 'color', value: st.color, id: 'sub-color' }) as HTMLInputElement;
  const accent = h('input', { type: 'color', value: st.accent ?? (kind.value === 'neon' ? '#00e5ff' : '#ffe14d'), id: 'sub-accent', title: 'Cor de destaque (palavra falada, preenchimento do karaokê, brilho do neon)' }) as HTMLInputElement;
  const show = h('input', { type: 'checkbox', id: 'sub-show' }) as HTMLInputElement; show.checked = showSubs;
  show.addEventListener('change', () => { showSubs = show.checked; showScene(p.scenes.find((s) => s.id === selected[0])); });
  /* modo das legendas (projetos antigos sem modo: .srt sempre + "gravar" pelo estilo) */
  const mode = subtitlesSelect('sub-mode', p.subtitles ?? (st.burn ? 'burn' : 'srt'));
  const paintMode = () => { burn.checked = mode.value === 'burn'; for (const el of [kind, font, size, color, accent, ...posBtns]) el.disabled = mode.value === 'off'; };
  paintMode();
  const style = () => ({ burn: mode.value === 'burn', position, size: Math.min(120, Math.max(16, Number(size.value) || 46)), color: color.value, box: kind.value === 'box', kind: kind.value, accent: accent.value, ...(font.value ? { font: font.value } : {}) });
  const save = () => void guard(async () => {
    current = await forge.updateProject(p.id, { subtitles: mode.value, subtitleStyle: style() } as never);
    showScene(current.scenes.find((s) => s.id === selected[0]));
  });
  mode.addEventListener('change', () => { paintMode(); save(); toast(mode.value === 'off' ? 'Legendas desligadas — use "Renderizar final" para tirar do vídeo' : 'Legendas ligadas — use "Renderizar final" para aplicar (as cenas não são refeitas)'); });
  burn.addEventListener('change', () => { mode.value = burn.checked ? 'burn' : 'srt'; paintMode(); save(); });
  /* neon brilha em ciano por padrão; os outros destacam em amarelo — troca a cor só se ainda era a padrão do tipo anterior */
  kind.addEventListener('change', () => { if (kind.value === 'neon' && accent.value.toLowerCase() === '#ffe14d') accent.value = '#00e5ff'; else if (kind.value !== 'neon' && accent.value.toLowerCase() === '#00e5ff') accent.value = '#ffe14d'; });
  [kind, font, size, color, accent].forEach((el) => el.addEventListener('change', save));
  /* criar agora: liga "gravar no vídeo" se estiver desligado, salva o estilo e refaz só legendas + montagem */
  const create = h('button', { class: 'primary small', id: 'sub-create', title: 'Gera as legendas (tempos da fala) no tipo e posição escolhidos e grava no vídeo final — as cenas não são refeitas', onclick: () => void guard(async () => {
    if (mode.value !== 'burn') { mode.value = 'burn'; paintMode(); }
    showSubs = true; show.checked = true;
    current = await forge.updateProject(p.id, { subtitles: 'burn', subtitleStyle: style() } as never);
    (document.getElementById('btn-final') as HTMLButtonElement | null)?.click();
  }) }, '🔤 Criar legendas no vídeo');
  return h('div', { class: 'card', id: 'sub-card' },
    h('div', { class: 'row' }, h('span', { class: 'ico' }, icon('text')), h('strong', {}, 'Legendas'), h('label', {}, 'Gerar', mode), h('label', { class: 'inline chk' }, show, 'mostrar na prévia'), create),
    h('div', { class: 'row' }, h('span', { class: 'muted' }, 'Posição'), h('div', { class: 'seg', id: 'sub-pos' }, ...posBtns)),
    h('div', { class: 'row' }, h('label', {}, 'Fonte', font), h('label', {}, 'Tipo', kind), h('label', { class: 'inline chk' }, burn, 'gravar no vídeo final')),
    h('div', { class: 'row' }, h('label', {}, 'Tamanho (px)', size), h('label', {}, 'Cor', color), h('label', {}, 'Destaque', accent)),
    dramaOptionsRow(p),
    h('div', { class: 'muted' }, 'O texto de cada cena é editado no campo "Legenda" da cena (vazio = usa a narração, nos tempos reais das palavras). Depois de mudar, "Renderizar final" (ou "Criar legendas") refaz só legendas e montagem.'));
}

/** Conta do Antigravity (Automações): vazio = a conta padrão. Preenchido de forma assíncrona. */
function agyAccountSelect(id: string, value = '', onChange?: (v: string) => void, kind: 'agy' | 'flow' = 'agy'): HTMLSelectElement {
  const sel = h('select', { id }, h('option', { value: '' }, 'padrão de Automações')) as HTMLSelectElement;
  void (forge as unknown as { autoGet: () => Promise<unknown> }).autoGet().then((raw) => { const st = raw as { config?: { agyAccount?: string }; accounts?: Array<{ id: string; label: string; email?: string; hasAgy?: boolean; hasProfile?: boolean; credits?: { value?: number } }> };
    const def = st.accounts?.find((a) => a.id === st.config?.agyAccount);
    sel.replaceChildren(h('option', { value: '' }, kind === 'flow' ? 'a da etapa da rota (ou a primeira com login)' : def ? `padrão de Automações (${def.label})` : 'padrão (sessão normal do Windows)'),
      ...(st.accounts ?? []).map((a) => h('option', { value: a.id }, `${a.label}${a.email ? ` · ${a.email}` : ''}${kind === 'flow' ? (a.credits?.value !== undefined ? ` · 💳 ${a.credits.value}` : '') + (a.hasProfile ? '' : ' (sem login)') : a.hasAgy ? '' : ' (sem login no Antigravity)'}`)));
    sel.value = value;
  }).catch(() => {});
  if (onChange) sel.addEventListener('change', () => onChange(sel.value));
  return sel;
}

/** Canal de destino (aba Canais): vazio = pergunta na hora de publicar. Preenchido de forma assíncrona. */
/** "Música do projeto": ARQUIVO de áudio (a trilha) ou PASTA (coletânea — as faixas em ordem, com transições suaves). */
function musicSourceBox(id: string): { el: HTMLElement; value: () => string | undefined; segment: () => { start?: string; end?: string } | undefined } {
  let src = '', isDir = false;
  const lbl = h('span', { class: 'muted', id: `${id}-lbl` }, 'nenhuma — a rota gera ou escolhe a trilha');
  /* trecho (só arquivo): início → fim; o vídeo herda a duração e os cortes caem no beat */
  const segStart = h('input', { id: `${id}-start`, class: 'num', placeholder: 'início 0:32', title: 'Início do trecho (m:ss ou segundos). Vazio = do começo.' }) as HTMLInputElement;
  const segEnd = h('input', { id: `${id}-end`, class: 'num', placeholder: 'fim 1:04', title: 'Fim do trecho (m:ss ou segundos). Vazio = até o fim.' }) as HTMLInputElement;
  const segRow = h('div', { class: 'row', title: 'Trecho da música: a duração do vídeo vira a do trecho e os cortes entre as cenas caem na batida (BPM detectado).' }, h('span', { class: 'muted' }, '✂ Trecho'), segStart, h('span', { class: 'muted' }, '→'), segEnd);
  const paint = () => { lbl.textContent = src ? `${isDir ? '📁 coletânea: ' : '🎵 '}${basename(src)}` : 'nenhuma — a rota gera ou escolhe a trilha'; clr.style.display = src ? '' : 'none'; segRow.style.display = src && !isDir ? '' : 'none'; };
  const clr = h('button', { class: 'small', title: 'Tirar', onclick: () => { src = ''; paint(); } }, '✕') as HTMLButtonElement;
  const el = h('div', { class: 'refbox', id }, h('strong', { title: 'Arquivo: a música vira a trilha do vídeo. Pasta: as faixas da pasta (em ordem de nome) viram uma COLETÂNEA com transições suaves; a lista de faixas com os tempos vai para a descrição como capítulos.' }, '🎵 Música do projeto'),
    h('div', { class: 'row' },
      h('button', { id: `${id}-file`, onclick: () => void guard(async () => { const f = await forge.openFile({ title: 'Música do projeto', filters: [{ name: 'Áudio', extensions: ['mp3', 'wav', 'm4a', 'flac', 'ogg', 'aac', 'opus'] }] }); if (f) { src = f; isDir = false; paint(); } }) }, '🎵 Arquivo…'),
      h('button', { id: `${id}-dir`, onclick: () => void guard(async () => { const d = (await (forge as unknown as { openDir: (o: unknown) => Promise<string | null> }).openDir({ title: 'Pasta de músicas (coletânea)' })); if (d) { src = d; isDir = true; paint(); } }) }, '📁 Pasta (coletânea)…'),
      lbl, clr), segRow);
  paint();
  return { el, value: () => src || undefined, segment: () => (src && !isDir && (segStart.value.trim() || segEnd.value.trim()) ? { start: segStart.value.trim() || undefined, end: segEnd.value.trim() || undefined } : undefined) };
}

/** "Clip de venda de produto": vídeo (arquivo ou o final de um projeto pronto), posição e link/chamada do produto. */
function productClipBox(id: string): { el: HTMLElement; value: () => { file: string; position: 'start' | 'middle' | 'end' | number; name?: string; link?: string; cta?: string } | undefined; set: (c?: { file?: string; position?: unknown; name?: string; link?: string; cta?: string }) => void } {
  let file = '';
  const src = h('select', { id: `${id}-src` }, h('option', { value: '' }, '— sem clip de venda —'), h('option', { value: '@file' }, '📁 Arquivo de vídeo…')) as HTMLSelectElement;
  const fileLbl = h('span', { class: 'muted', id: `${id}-file` }, '');
  const pickBtn = h('button', { onclick: () => void guard(async () => {
    const f = await forge.openFile({ title: 'Clip de venda do produto', filters: [{ name: 'Vídeos', extensions: ['mp4', 'mov', 'mkv', 'webm', 'm4v', 'avi'] }] });
    if (f) { file = f; src.value = '@file'; fileLbl.textContent = basename(f); paint(); }
  }) }, 'Escolher…');
  /* vídeos prontos de outros projetos (ex.: um UGC de produto feito no app) */
  void guard(() => forge.listProjects()).then((rows) => {
    for (const r of (rows ?? []).filter((x) => x.hasFinal && x.dir)) src.append(h('option', { value: `${r.dir}/out/final.mp4` }, `🎬 ${r.name}`));
  });
  const pos = h('select', { id: `${id}-pos` }, h('option', { value: 'end' }, 'no fim'), h('option', { value: 'middle' }, 'no meio'), h('option', { value: 'start' }, 'no início'), h('option', { value: 'at' }, 'no segundo…')) as HTMLSelectElement;
  const at = h('input', { type: 'number', min: '0', step: '1', placeholder: 's', id: `${id}-at`, class: 'num' }) as HTMLInputElement;
  const name = h('input', { placeholder: 'Nome do produto (opcional)', id: `${id}-name` }) as HTMLInputElement;
  const link = h('input', { placeholder: 'Link do produto (vai no topo da descrição)', id: `${id}-link`, class: 'grow' }) as HTMLInputElement;
  const cta = h('input', { placeholder: 'Chamada (ex.: 🛍 Compre aqui:)', id: `${id}-cta` }) as HTMLInputElement;
  const extra = h('div', {}, h('div', { class: 'row' }, h('label', { class: 'inline' }, 'Posição', pos), at), h('div', { class: 'row' }, name, cta), h('div', { class: 'row' }, link));
  const paint = () => { extra.style.display = src.value ? '' : 'none'; at.style.display = pos.value === 'at' ? '' : 'none'; pickBtn.style.display = src.value === '@file' || !src.value ? '' : 'none'; fileLbl.style.display = src.value === '@file' ? '' : 'none'; };
  src.addEventListener('change', () => { if (src.value === '@file' && !file) pickBtn.click(); paint(); });
  pos.addEventListener('change', paint);
  paint();
  const el = h('div', { class: 'refbox', id }, h('strong', { title: 'Um vídeo curto do produto entra no vídeo final, sempre numa troca de cena (não corta fala). O áudio é masterizado junto, as legendas andam o tempo do clip e o link vai no topo da descrição.' }, '🛍 Clip de venda de produto'),
    h('div', { class: 'row' }, src, pickBtn, fileLbl), extra);
  return {
    el,
    value: () => {
      const f = src.value === '@file' ? file : src.value;
      if (!f) return undefined;
      const p = pos.value === 'at' ? Math.max(0, Number(at.value) || 0) : (pos.value as 'start' | 'middle' | 'end');
      return { file: f, position: p, name: name.value.trim() || undefined, link: link.value.trim() || undefined, cta: cta.value.trim() || undefined };
    },
    set: (c) => {
      if (!c?.file) { src.value = ''; paint(); return; }
      file = c.file; src.value = '@file'; fileLbl.textContent = basename(c.file);
      if (typeof c.position === 'number') { pos.value = 'at'; at.value = String(c.position); } else if (typeof c.position === 'string') pos.value = c.position;
      name.value = c.name ?? ''; link.value = c.link ?? ''; cta.value = c.cta ?? ''; paint();
    },
  };
}

/** "Publicar em": um checkbox por canal/perfil (YouTube, TikTok, Instagram, Facebook, Kwai) + visibilidade.
 *  Ao escolher o canal de destino, marca ele e os perfis ligados a ele (aba Canais → Perfis ligados). */
function publishTargetsBox(id: string): { el: HTMLElement; targets: () => string[]; visibility: () => string; selectChannel: (cid: string) => void; set: (ids: string[], vis?: string) => void } {
  const list = h('div', { class: 'pchips', id: `${id}-list` }, h('span', { class: 'muted' }, 'carregando canais…'));
  const vis = h('select', { id: `${id}-vis` }, h('option', { value: 'UNLISTED' }, 'não listado'), h('option', { value: 'PRIVATE' }, 'privado'), h('option', { value: 'PUBLIC' }, 'público')) as HTMLSelectElement;
  let channels: Array<{ id: string; name: string; platform: string; linked?: string[] }> = [];
  let wanted: string[] = [];
  const boxes = () => Array.from(list.querySelectorAll<HTMLInputElement>('input[type=checkbox]'));
  const apply = () => { for (const b of boxes()) b.checked = wanted.includes(b.value); };
  void (forge as unknown as { channelsGet: () => Promise<unknown> }).channelsGet().then((raw) => {
    const st = raw as { list?: typeof channels; platforms?: Record<string, { label: string; icon: string }> };
    channels = st.list ?? [];
    list.replaceChildren(...(channels.length ? channels.map((c) => {
      const cb = h('input', { type: 'checkbox', value: c.id, 'data-publish': c.id }) as HTMLInputElement;
      cb.addEventListener('change', () => { wanted = boxes().filter((b) => b.checked).map((b) => b.value); });
      return h('label', { class: 'chip' }, cb, ` ${st.platforms?.[c.platform]?.icon ?? '📺'} ${c.name}`);
    }) : [h('span', { class: 'muted' }, 'nenhum canal criado (aba Canais)')]));
    apply();
  }).catch(() => {});
  const el = h('div', { class: 'refbox', id }, h('strong', { title: 'Ao terminar, o vídeo é publicado em cada rede marcada (uma depois da outra; se uma falhar as outras continuam). Cada perfil usa o login dele no navegador da conta.' }, '🌐 Publicar em'),
    list, h('label', { class: 'inline' }, 'Visibilidade', vis));
  return {
    el, targets: () => [...wanted], visibility: () => vis.value,
    selectChannel: (cid) => {
      const c = channels.find((x) => x.id === cid);
      wanted = c ? [c.id, ...(c.linked ?? []).filter((l) => channels.some((x) => x.id === l))] : [];
      apply();
    },
    set: (ids, v) => { wanted = [...ids]; if (v) vis.value = v; apply(); },
  };
}

function channelSelect(id: string, value = '', onChange?: (v: string) => void): HTMLSelectElement {
  const sel = h('select', { id }, h('option', { value: '' }, '— nenhum (escolher ao publicar) —')) as HTMLSelectElement;
  void (forge as unknown as { channelsGet: () => Promise<unknown> }).channelsGet().then((raw) => {
    const st = raw as { list?: Array<{ id: string; name: string; platform: string; handle?: string }>; platforms?: Record<string, { label: string; icon: string }> };
    const list = st.list ?? [];
    sel.replaceChildren(
      h('option', { value: '' }, list.length ? '— nenhum (escolher ao publicar) —' : '— nenhum canal criado ainda —'),
      ...list.map((c) => h('option', { value: c.id }, `${st.platforms?.[c.platform]?.icon ?? '📺'} ${c.name}${c.handle ? ` · ${c.handle}` : ''}`)),
    );
    sel.value = value;
  }).catch(() => {});
  if (onChange) sel.addEventListener('change', () => onChange(sel.value));
  return sel;
}

/** Legendas da fala: não gerar / só o arquivo .srt / gravadas no vídeo. */
function subtitlesSelect(id: string, value: string): HTMLSelectElement {
  const s = h('select', { id }, h('option', { value: 'off' }, '🚫 Não gerar'), h('option', { value: 'srt' }, '📄 Só o arquivo .srt'), h('option', { value: 'burn' }, '🔤 Gravar no vídeo')) as HTMLSelectElement;
  s.value = ['off', 'srt', 'burn'].includes(value) ? value : 'off';
  return s;
}

/** Caixa "Sem limite de tempo": marcada, desabilita o campo de minutos (o valor salvo vira 0 = sem limite). */
function timeLimitToggle(id: string, minutes: HTMLInputElement, on: boolean): HTMLInputElement {
  const cb = h('input', { type: 'checkbox', id }) as HTMLInputElement;
  cb.checked = on; minutes.disabled = on;
  cb.addEventListener('change', () => { minutes.disabled = cb.checked; });
  h('label', { class: 'inline chk', title: 'A produção roda até terminar, sem interrupção por tempo' }, cb, '♾ Sem limite');
  return cb;
}

const FREE_ENGINE_TIP = 'Vídeo livre (prompt → harness): 2D desenha em Canvas e usa as bibliotecas dos plugins; 3D monta uma cena em Three.js (vem com o app, sem internet — bom para modelos de cenas 3D como o qwen3.5-3d-coder). Automático = 2D, ou 3D se a ideia pedir "3D"/"Three.js".';
function freeEngineSelect(id: string, value: string): HTMLSelectElement {
  const sel = h('select', { id },
    h('option', { value: '' }, 'Automático'), h('option', { value: '2d' }, '2D (Canvas + plugins)'), h('option', { value: '3d' }, '3D (Three.js)')) as HTMLSelectElement;
  sel.value = value;
  return sel;
}

/** Estilo de época (texto + LoRAs de imagem e vídeo) e figurinos do roteiro. */
function periodCard(p: Project): HTMLElement {
  const sel = h('select', { id: 'pj-period' },
    h('option', { value: '' }, 'Automático (pela história)'), h('option', { value: 'none' }, 'Nenhum'),
    ...PERIOD_STYLES.map((x) => h('option', { value: x.id }, x.label))) as HTMLSelectElement;
  sel.value = p.period && p.period !== 'auto' ? p.period : '';
  sel.addEventListener('change', () => void guard(async () => { current = await forge.updateProject(p.id, { period: sel.value || 'auto' } as never); toast('Estilo de época salvo — vale para os próximos retratos e clipes'); renderEditor(true); }));
  const now = projectPeriod(p);
  const loras = now ? [now.imageLora ? `imagem: ${now.imageLora.file} (${now.imageLora.strength})` : '', now.videoLora ? `vídeo: ${now.videoLora.file} (${now.videoLora.strength})` : ''].filter(Boolean).join(' · ') : '';
  const outfits = new Map<string, Set<string>>();
  for (const s of p.scenes) for (const [n, o] of Object.entries(s.wardrobe ?? {})) { const k = n.trim(); if (!outfits.has(k)) outfits.set(k, new Set()); outfits.get(k)!.add(o.trim().toLowerCase()); }
  return h('div', { class: 'card', id: 'pj-period-card' },
    h('div', { class: 'row' }, h('strong', {}, '🎞 Época e figurino'),
      h('label', { title: 'Estilo de época: texto de estilo + LoRA no Z-Image (retratos) e no MiniMax H3 (vídeo)' }, 'Estilo de época', sel)),
    h('div', { class: 'muted' }, now ? `${now.label}${(!p.period || p.period === 'auto') ? ' (detectado)' : ''} — ${loras || 'só texto'}` : 'Sem estilo de época'),
    h('div', { class: 'muted' }, outfits.size ? `Figurinos no roteiro: ${[...outfits].map(([n, s]) => `${n} ${s.size}`).join(' · ')} — um retrato por figurino na etapa de referências` : 'Figurinos: o plano de cenas marca a roupa de cada personagem por cena (projetos novos ou replanejados)'));
}

/** Produção do projeto: tempo máximo e cenas simultâneas. */function productionCard(p: Project): HTMLElement {
  const flowAcc = agyAccountSelect('pj-flow', p.flowAccount ?? '', (v) => void guard(async () => { current = await forge.updateProject(p.id, { flowAccount: v }); toast(v ? 'Este projeto usa outra conta do Flow' : 'Flow: conta da etapa da rota'); }), 'flow');
  const agy = agyAccountSelect('pj-agy', p.agyAccount ?? '', (v) => void guard(async () => { current = await forge.updateProject(p.id, { agyAccount: v }); toast(v ? 'Este projeto usa outra conta do Antigravity' : 'Antigravity: conta padrão de Automações'); }));
  const max = h('input', { type: 'number', min: '5', step: '5', value: String(p.maxProductionMin || 60), id: 'pj-max', class: 'num' }) as HTMLInputElement;
  const noLimit = timeLimitToggle('pj-nolimit', max, !p.maxProductionMin);
  const conc = h('input', { type: 'number', min: '0', max: '8', value: String(p.sceneConcurrency ?? 0), id: 'pj-conc', class: 'num' }) as HTMLInputElement;
  const audioFirst = h('input', { type: 'checkbox', id: 'pj-audio-first' }) as HTMLInputElement; audioFirst.checked = p.audioFirst ?? true;
  const save = () => void guard(async () => { current = await forge.updateProject(p.id, { maxProductionMin: noLimit.checked ? 0 : Number(max.value) || 0, sceneConcurrency: Number(conc.value) || 0, audioFirst: audioFirst.checked } as never); toast(noLimit.checked ? 'Produção atualizada: sem limite de tempo' : 'Produção atualizada'); });
  [max, conc, noLimit, audioFirst].forEach((el) => el.addEventListener('change', save));
  const team = p.agents ? [p.agents.orchestrator ? `orquestrador: ${p.agents.orchestrator.name}` : '', p.agents.workers.length ? `obreiros: ${p.agents.workers.map((w) => w.name).join(', ')}` : ''].filter(Boolean).join(' · ') : '';
  /* vídeo livre: 2D (Canvas + plugins) ou 3D (Three.js) — só nas rotas com a etapa "free" */
  const engine = (p.route?.steps ?? []).some((st) => st.kind === 'free') ? freeEngineSelect('pj-free-engine', p.freeEngine ?? '') : null;
  engine?.addEventListener('change', () => void guard(async () => { current = await forge.updateProject(p.id, { freeEngine: engine.value || null } as never); toast(engine.value === '3d' ? 'Vídeo livre em 3D (Three.js) — vale na próxima execução' : engine.value === '2d' ? 'Vídeo livre em 2D (Canvas + plugins)' : 'Vídeo livre: 2D, ou 3D se a ideia pedir'); }));
  return h('div', { class: 'card', id: 'pj-card' },
    h('div', { class: 'row' }, h('span', { class: 'ico' }, icon('clock')), h('strong', {}, 'Produção'),
      h('label', { title: 'Ao atingir o tempo, a execução para (o que já foi gerado fica em cache)' }, 'Tempo máximo (min)', h('span', { class: 'row' }, max, noLimit.parentElement!)), h('label', { title: '0 = usa o padrão das Configurações · etapas de GPU local rodam uma por vez' }, 'Cenas simultâneas', conc),
      h('label', { class: 'inline chk', title: 'Narração e transcrição de todas as cenas antes dos clipes' }, audioFirst, '🎙 Narrar todas primeiro'),
      h('label', { title: 'Sessão do Antigravity usada pelas etapas deste projeto' }, '🪐 Conta do Antigravity', agy),
      h('label', { title: 'Conta do Google Flow usada pelas etapas de imagem/vídeo deste projeto' }, '🌊 Conta do Flow', flowAcc),
      engine ? h('label', { title: FREE_ENGINE_TIP }, '🎞 Vídeo livre', engine) : null),
    h('div', { class: 'muted' }, [p.skill?.name, p.route?.name, p.fold ? `🧬 dobra: ${p.fold.name}` : '', team, p.refScript ? 'roteiro de referência' : '', p.refVideo ? 'vídeo de referência' : ''].filter(Boolean).join(' · ')),
    h('div', { class: 'row', id: 'pj-tools' },
      h('button', { id: 'pj-replan', title: 'Refaz o plano de cenas deste projeto (quantidade e duração das cenas), com backup e mantendo o roteiro', onclick: () => void openReplanModal(p) }, '🎬 Ajustar cenas…'),
      h('span', { class: 'muted small' }, `${p.scenes.length} cena(s)${p.scenes.length ? ` · ≈ ${(p.scenes.reduce((a, s) => a + (s.durationSec ?? 0), 0) / p.scenes.length).toFixed(1)} s cada` : ''}${p.sceneSec ? ` · alvo ${p.sceneSec} s` : ''}`)),
    bypassBox(p));
}

/** Leva ao cartão "Produção" do editor (tempo, concorrência, contas, vídeo livre) e o destaca. Salva ao mudar. */
function openProjectParams(_p: Project): void {
  const card = document.getElementById('pj-card') as HTMLElement | null;
  if (!card) { toast('O cartão de produção não está nesta tela.', true); return; }
  card.scrollIntoView({ behavior: 'smooth', block: 'center' });
  card.classList.add('pj-flash');
  setTimeout(() => card.classList.remove('pj-flash'), 1500);
}

/* ───────── bypass de executor do projeto (força um harness/modelo, sem mexer na rota) ───────── */
const BYPASS_SCOPE: Array<[string, string]> = [['ai', 'texto + código (roteiro, cenas, metadados, cenas por código)'], ['code', 'só cenas por código e motion'], ['text', 'só texto (roteiro, plano, metadados…)']];
/* ───────── bypass de executor do projeto (força um harness/modelo, sem mexer na rota) ───────── */
function bypassBox(p: Project): HTMLElement {
  const box = h('div', { class: `pj-bypass${p.executorBypass?.enabled ? ' on' : ''}`, id: 'pj-bypass' });
  void (async () => {
    const cat = ((await guard(() => xapi()['catalog']!())) ?? { harnesses: [] }) as { harnesses: Array<{ id: string; models?: string[] }> };
    const bp = p.executorBypass;
    const harness = h('select', { id: 'pj-bp-harness' }, h('option', { value: '' }, '— escolha o harness —'), h('option', { value: 'auto' }, 'auto (o melhor instalado)'), ...cat.harnesses.map((x) => h('option', { value: x.id }, x.id))) as HTMLSelectElement;
    harness.value = bp?.binding.harness ?? '';
    const model = h('select', { id: 'pj-bp-model' }) as HTMLSelectElement;
    const paintModels = () => { const ms = cat.harnesses.find((x) => x.id === harness.value)?.models ?? []; model.replaceChildren(h('option', { value: '' }, 'modelo padrão do harness'), ...ms.map((m) => h('option', { value: m }, m))); model.value = bp?.binding.harness === harness.value ? bp?.binding.model ?? '' : ''; };
    paintModels();
    const scope = h('select', { id: 'pj-bp-scope' }, ...BYPASS_SCOPE.map(([v, l]) => h('option', { value: v }, l))) as HTMLSelectElement; scope.value = bp?.scope ?? 'ai';
    const excl = h('input', { type: 'checkbox', id: 'pj-bp-excl' }) as HTMLInputElement; excl.checked = !!bp?.exclusive;
    const on = h('input', { type: 'checkbox', id: 'pj-bp-on' }) as HTMLInputElement; on.checked = !!bp?.enabled;
    const targets = h('span', { class: 'muted small', id: 'pj-bp-targets' });
    const value = () => ({ binding: { type: 'harness', harness: harness.value, model: model.value || undefined }, scope: scope.value, exclusive: excl.checked, enabled: on.checked });
    const paintTargets = () => void guard(async () => {
      if (!harness.value) { targets.textContent = 'escolha um harness para ver as etapas atingidas'; return; }
      const ids = (await xapi()['bypassTargets']!(p.id, value())) as string[];
      targets.textContent = ids.length ? `etapas: ${ids.join(', ')}${excl.checked ? ' · SÓ este executor (sem reservas)' : ' · os executores da rota ficam de reserva'}` : 'nenhuma etapa deste projeto é atingida por este escopo';
    });
    const save = () => void guard(async () => {
      if (on.checked && !harness.value) { on.checked = false; toast('Escolha o harness do bypass.', true); return; }
      current = await forge.updateProject(p.id, { executorBypass: harness.value ? value() : null } as never);
      box.classList.toggle('on', on.checked);
      toast(on.checked ? `⚡ Bypass ligado: ${harness.value}${model.value ? '/' + model.value : ''} vale na próxima execução` : 'Bypass desligado: a rota volta a decidir os executores');
    });
    harness.addEventListener('change', () => { paintModels(); paintTargets(); save(); });
    [model, scope, excl, on].forEach((el) => el.addEventListener('change', () => { paintTargets(); save(); }));
    box.replaceChildren(
      h('div', { class: 'row' }, h('label', { class: 'inline chk', title: 'Força o harness/modelo escolhido nas etapas de IA deste projeto, só na execução — a rota não muda e dá para desligar' }, on, h('strong', {}, '⚡ Bypass de executor')),
        h('label', {}, 'Harness', harness), h('label', {}, 'Modelo', model), h('label', {}, 'Onde', scope),
        h('label', { class: 'inline chk', title: 'Ligado: só este executor (se falhar, a etapa falha). Desligado: ele vai à frente e os da rota ficam de reserva.' }, excl, 'exclusivo')),
      targets);
    paintTargets();
  })();
  return box;
}

/** Bypass de executor numa janela (a partir da barra de cima do editor). */
function openBypassModal(p: Project) {
  const close = () => { bg.remove(); renderEditor(true); };
  const bg = h('div', { class: 'modal-bg', id: 'bypass-modal', onclick: (e) => { if (e.target === bg) close(); } }, h('div', { class: 'modal pmodal' },
    h('div', { class: 'row' }, h('h3', {}, `⚡ Bypass de executor — ${p.name}`), h('span', { class: 'sp' }), h('button', { onclick: close }, '✕')),
    h('p', { class: 'muted' }, 'Força o harness/modelo escolhido nas etapas de IA deste projeto só na hora de executar — a rota não muda e dá para desligar a qualquer momento. Voz, legendas, montagem, trilha, bancos de mídia e GPU local não são afetados.'),
    bypassBox(current && current.id === p.id ? current : p),
    h('div', { class: 'row actions pfoot' }, h('span', { class: 'sp' }), h('button', { class: 'primary', onclick: close }, 'Concluir'))));
  document.body.append(bg);
}

/** Ajustar cenas de um projeto existente: duração por cena, skill atual e o que fazer depois. */
async function openReplanModal(p: Project) {
  const n = p.scenes.length;
  const avg = n ? p.scenes.reduce((a, s) => a + (s.durationSec ?? 0), 0) / n : 0;
  const target = p.targetDurationSec || 60;
  const sec = h('input', { type: 'number', min: '3', max: '30', step: '0.5', value: String(p.sceneSec ?? Math.max(6, Math.min(14, Math.round(avg >= 6 ? avg : 10)))), id: 'rp-sec', class: 'num' }) as HTMLInputElement;
  const preview = h('strong', { id: 'rp-count' });
  const paintPreview = () => { const v = Math.max(3, Math.min(30, Number(sec.value) || 10)); preview.textContent = `≈ ${Math.max(1, Math.round(target / v))} cenas de ${v} s`; };
  sec.addEventListener('input', paintPreview); paintPreview();
  const refresh = h('input', { type: 'checkbox', id: 'rp-skill' }) as HTMLInputElement; refresh.checked = true;
  const run = h('select', { id: 'rp-run' }, h('option', { value: 'plan' }, '🧠 refazer só o plano agora (depois eu produzo)'), h('option', { value: 'all' }, '▶ refazer o plano e produzir tudo'), h('option', { value: 'none' }, '⏸ só preparar (eu executo depois)')) as HTMLSelectElement;
  const close = () => bg.remove();
  const go = h('button', { class: 'primary', id: 'rp-go', onclick: () => void guard(async () => {
    if (!await askConfirm(`Refazer o plano de cenas de "${p.name}"?\n\nAs ${n} cena(s) atuais (narrações, clipes e cenas por código) vão para um backup em projects/_backups; o roteiro é mantido.`)) return;
    const r = (await xapi()['replanProject']!(p.id, { sceneSec: Number(sec.value) || undefined, refreshSkill: refresh.checked, run: run.value })) as { project: Project; backup: string; oldScenes: number; running: boolean };
    current = r.project; close();
    toast(`Plano refeito: ${r.oldScenes} cena(s) antigas no backup${r.running ? ' — gerando o novo plano…' : ''}`);
    void render();
  }) }, '🎬 Ajustar cenas');
  const bg = h('div', { class: 'modal-bg', id: 'replan-modal', onclick: (e) => { if (e.target === bg) close(); } }, h('div', { class: 'modal pmodal' },
    h('div', { class: 'row' }, h('h3', {}, `🎬 Ajustar cenas — ${p.name}`), h('span', { class: 'sp' }), h('button', { onclick: close }, '✕')),
    h('p', { class: 'muted' }, `Hoje: ${n} cena(s)${n ? ` de ≈ ${avg.toFixed(1)} s` : ''} para ${target} s de vídeo. Menos cenas = menos chamadas à IA (cada cena por código é uma chamada) e produção mais rápida; os cortes e mudanças de enquadramento ficam DENTRO de cada cena. O roteiro é mantido; narrações e clipes por cena são refeitos.`),
    h('div', { class: 'row' }, h('label', {}, 'Duração média de cada cena (s)', sec), preview),
    h('label', { class: 'inline chk', title: 'Usa a skill como está agora na biblioteca (com as correções mais recentes) em vez da cópia guardada no projeto' }, refresh, `🧠 usar a versão atual da skill "${p.skill?.name ?? p.skillId ?? ''}"`),
    h('label', {}, 'Depois', run),
    h('div', { class: 'muted small' }, '🗂 Backup automático em projects/_backups (fora da pasta do projeto, para nenhuma IA reler o plano antigo).'),
    h('div', { class: 'row actions pfoot' }, h('span', { class: 'sp' }), h('button', { onclick: close }, 'Cancelar'), go)));
  document.body.append(bg);
}

/** Plugins no formato Claude ativos neste projeto (opcional). */
/** Voz da narração do projeto no editor (troca a voz e marca a narração para refazer). */
let voiceCatalog: Array<{ provider: string; kind: string; voices: string[] }> | undefined;
let voiceList: Array<{ name: string; path: string }> = [];
/** Elenco e voz do projeto (uma voz por personagem): edita, salva e completa a partir do roteiro. */
function castCard(p: Project): HTMLElement {
  const box = h('div', { class: 'card', id: 'pj-cast' });
  const list: CastMember[] = (p.cast ?? []).map((m) => ({ ...m }));
  const save = () => void guard(async () => {
    current = await forge.updateProject(p.id, { cast: list } as never);
    toast('Vozes do elenco salvas — a narração das cenas será refeita em "Regenerar" ou na próxima execução.');
    renderEditor(true);
  });
  const auto = () => void guard(async () => {
    const r = (await (forge as unknown as Record<string, (id: string) => Promise<unknown>>)['projectAutoCast'](p.id)) as { added: string[]; cast: CastMember[] };
    toast(r.added.length ? `Elenco: ${r.added.join(', ')} — vozes distribuidas` : 'O elenco já tem todos os falantes do roteiro.');
    current = await forge.getProject(p.id); renderEditor(true);
  });
  let libCache: CharRow[] | undefined;
  const loadLib = async () => (libCache ??= ((await forge['charactersList']('character')) as CharRow[]));
  /** Painel simples para escolher personagens já criados na Biblioteca. */
  const importLib = () => void guard(async () => {
    const rows = await loadLib();
    if (!rows.length) { toast('A Biblioteca ainda não tem personagens — crie um lá.', true); return; }
    const pickedId = new Set<string>();
    const grid = h('div', { class: 'chr-pick chr-pick-panel' }, ...rows.map((c) => {
      const img = charImage(forge as never, c);
      const btn = h('button', { class: 'chr-chip', title: `${c.look}${c.voice?.description ? ` · voz: ${c.voice.description}` : ''}`, onclick: () => {
        if (pickedId.has(c.id)) pickedId.delete(c.id); else pickedId.add(c.id);
        btn.classList.toggle('on', pickedId.has(c.id));
      } }, img ? h('img', { src: img, alt: '' }) : h('span', { class: 'chr-ph' }, c.name.slice(0, 1)), h('span', {}, c.name));
      return btn;
    }));
    let bg: HTMLElement;
    const close = () => bg.remove();
    bg = h('div', { class: 'modal-bg', id: 'cast-lib-modal', onclick: (e) => { if (e.target === bg) close(); } },
      h('div', { class: 'modal' },
        h('div', { class: 'row' }, h('h3', { class: 'grow' }, '📚 Importar da Biblioteca'), h('button', { onclick: close }, '✕')),
        h('p', { class: 'muted small' }, 'Escolha personagens já criados (folha, aparência fixa e voz). Eles entram no elenco com os mesmos nomes do roteiro.'),
        grid,
        h('div', { class: 'row actions' }, h('span', { class: 'sp' }), h('button', { onclick: close }, 'Cancelar'),
          h('button', { class: 'primary', onclick: () => {
            for (const id of pickedId) {
              const c = rows.find((x) => x.id === id); if (!c) continue;
              if (list.some((m) => m.speaker.toLowerCase() === c.name.toLowerCase())) continue;
              list.push({ speaker: c.name, refAudio: c.voice?.refAudio, voice: c.voice?.apiVoice, description: [c.look, c.voice?.description && `voz: ${c.voice.description}`].filter(Boolean).join(' - ') });
            }
            close(); paint(); toast(`${pickedId.size} personagem(ns) adicionado(s) ao elenco — clique em "Salvar vozes"`);
          } }, 'Adicionar ao elenco'))));
    document.body.append(bg);
  });
  /** Salva no elenco da Biblioteca os personagens que só existem neste projeto (nome, aparência e voz). */
  const saveToLib = () => void guard(async () => {
    const rows = await loadLib();
    let created = 0;
    for (const m of list) {
      if (!m.speaker.trim() || rows.some((c) => c.name.toLowerCase() === m.speaker.trim().toLowerCase())) continue;
      await forge['charactersSave']({ name: m.speaker.trim(), look: m.description?.trim() || m.speaker.trim(), kind: 'pessoa', entity: 'character', voice: { refAudio: m.refAudio, apiVoice: m.voice, description: m.description } });
      created++;
    }
    libCache = undefined;
    toast(created ? `${created} personagem(ns) salvo(s) na Biblioteca` : 'Todos os personagens do elenco já estão na Biblioteca');
  });
  const paint = () => {
    const rows = list.map((m, i) => {
      const nm = h('input', { value: m.speaker, placeholder: 'Nome (o mesmo de "NOME: fala")', class: 'grow' }) as HTMLInputElement;
      nm.addEventListener('input', () => { m.speaker = nm.value; });
      const api = h('input', { value: m.voice ?? '', placeholder: 'voz da API', class: 'num', list: 'cast-api-voices' }) as HTMLInputElement;
      api.addEventListener('input', () => { m.voice = api.value.trim() || undefined; });
      const ref = h('select', { title: 'Voz de referência para clonagem (OmniVoice/Wan2GP): arquivos da pasta voices' },
        h('option', { value: '' }, '(voz de referência: padrão)'), ...voiceList.map((v) => h('option', { value: v.path }, `🗣 ${v.name}`))) as HTMLSelectElement;
      ref.value = m.refAudio ?? ''; ref.addEventListener('change', () => { m.refAudio = ref.value || undefined; });
      return h('div', { class: 'row castrow' }, h('span', { class: 'picon' }, '🎭'), nm, ref, api,
        h('button', { class: 'small danger', title: 'Remover do elenco', onclick: () => { list.splice(i, 1); paint(); } }, '✕'));
    });
    box.replaceChildren(
      h('div', { class: 'row' }, h('span', { class: 'ico' }, '🎭'), h('strong', { class: 'grow' }, 'Elenco e voz'),
        h('button', { class: 'small', id: 'pj-cast-auto', title: 'Lê todas as falas "NOME: ..." do roteiro e das cenas, cria quem falta e distribui vozes', onclick: auto }, '🧩 Criar do roteiro'),
        h('button', { class: 'primary small', id: 'pj-cast-save', onclick: save }, 'Salvar vozes')),
      h('div', { class: 'muted small' }, 'Cada fala "NOME: …" usa a voz do personagem: a de referência (clonagem) e a da API (quando a narração cai para a API). O NARRADOR é um personagem como outro. Sem tocar aqui, o app cria o elenco sozinho depois da bíblia.'),
      h('div', { class: 'row' },
        h('button', { class: 'small', id: 'pj-cast-import', title: 'Escolhe personagens da Biblioteca (folha, aparência e voz) para o elenco', onclick: importLib }, '📚 Importar da Biblioteca'),
        h('button', { class: 'small', id: 'pj-cast-to-lib', title: 'Cria na Biblioteca os personagens do elenco que ainda não existem lá', onclick: saveToLib }, '💾 Salvar na Biblioteca'),
        h('span', { class: 'muted small' }, list.length ? `${list.length} no elenco` : ''),
        h('span', { class: 'sp' })),
      ...(list.length ? rows : [h('div', { class: 'muted small' }, 'Nenhum personagem ainda. Use 🧩 Criar do roteiro (lê "NOME: fala"), ＋ Personagem, ou importe da Biblioteca.')]),
      h('button', { class: 'small', onclick: () => { list.push({ speaker: '' }); paint(); } }, '＋ Personagem'),
      h('datalist', { id: 'cast-api-voices' }, ...['nova', 'shimmer', 'coral', 'sage', 'onyx', 'echo', 'ash', 'fable', 'Kore', 'Aoede', 'Puck', 'Charon', 'Fenrir'].map((v) => h('option', { value: v }))));
  };
  paint();
  void (async () => { if (!voiceList.length) { try { voiceList = ((await forge.meta()) as { voices?: Array<{ name: string; path: string }> }).voices ?? []; paint(); } catch { /* sem catálogo */ } } })();
  return box;
}

function voiceCard(p: Project): HTMLElement {
  const holder = h('div', { id: 'pj-voice' });
  void (async () => {
    if (!voiceCatalog) { voiceCatalog = ((await guard(() => (forge as unknown as Record<string, () => Promise<unknown>>)['catalog']!())) as { apis: Array<{ provider: string; kind: string; voices: string[] }> } | undefined)?.apis ?? []; voiceList = (await forge.meta()).voices ?? []; }
    holder.replaceChildren(voicePicker({ forge: forge as unknown as Parameters<typeof voicePicker>[0]['forge'], guard, route: p.route, language: p.language, value: { ...(p.narrationVoice ?? {}) }, voices: voiceList, apis: voiceCatalog,
      onChange: (v) => void guard(async () => { current = await forge.updateProject(p.id, { narrationVoice: v }); toast('Voz do projeto salva. A narração das cenas foi marcada para refazer (▶ Executar rota ou ↻ Regenerar).'); }) }));
  })();
  return holder;
}

/** Arquivos do usuário: entram no prompt e na produção (cena, trilha, foto de personagem ou referência). */
function attachmentsCard(p: Project): HTMLElement {
  const list = p.attachments ?? [];
  const save = (pr: Promise<Project>, msg?: string) => void guard(async () => { current = await pr; if (msg) toast(msg); renderEditor(true); });
  const ICON: Record<Attachment['kind'], string> = { image: '🖼', video: '🎬', audio: '🎵', text: '📄', other: '📦' };
  const USES: Array<[Attachment['use'], string, Array<Attachment['kind']>]> = [
    ['scene', 'usar numa cena', ['image', 'video']], ['character', 'foto de personagem', ['image']], ['music', 'trilha sonora', ['audio']], ['reference', 'referência', ['image', 'video', 'audio', 'text', 'other']]];
  const rows = list.map((a) => {
    const use = h('select', { 'data-attach-use': a.file }, ...USES.filter(([, , k]) => k.includes(a.kind)).map(([v, l]) => h('option', { value: v }, l))) as HTMLSelectElement;
    use.value = a.use;
    use.addEventListener('change', () => save(forge.setAttachment(p.id, a.file, { use: use.value as Attachment['use'] })));
    const who = h('input', { placeholder: 'nome do personagem', value: a.character ?? '', class: 'grow', title: 'O mesmo nome usado no roteiro/bíblia (ex.: Ji-woo)' }) as HTMLInputElement;
    who.addEventListener('change', () => save(forge.setAttachment(p.id, a.file, { character: who.value }), 'Personagem salvo'));
    const note = h('input', { placeholder: 'o que é / como usar (vai no prompt)', value: a.note ?? '', class: 'grow' }) as HTMLInputElement;
    note.addEventListener('change', () => save(forge.setAttachment(p.id, a.file, { note: note.value }), 'Nota salva'));
    return h('div', { class: 'attach-row' },
      h('div', { class: 'row' }, h('span', { title: a.file }, `${ICON[a.kind]} ${a.file}`), h('span', { class: 'sp' }), use,
        h('button', { class: 'small danger', title: 'Remover do projeto', onclick: () => { if (confirm(`Remover "${a.file}" do projeto?`)) save(forge.detach(p.id, a.file), 'Arquivo removido'); } }, '✕')),
      h('div', { class: 'row' }, a.use === 'character' ? who : null, note));
  });
  return h('div', { class: 'card', id: 'pj-attachments' },
    h('div', { class: 'row' }, h('strong', {}, '📎 Arquivos do projeto'), h('span', { class: 'sp' }),
      h('button', { class: 'small', onclick: () => save(forge.attach(p.id, { mode: 'files' }), 'Arquivos adicionados') }, '+ Arquivos'),
      h('button', { class: 'small', onclick: () => save(forge.attach(p.id, { mode: 'folder' }), 'Pasta adicionada') }, '+ Pasta')),
    list.length ? h('div', {}, ...rows) : h('div', { class: 'muted' }, 'Imagens, vídeos, áudios ou textos seus: entram no prompt do roteiro, do plano e das cenas, e podem virar cena, trilha ou foto de personagem.'),
    list.length ? h('div', { class: 'muted small' }, 'Mudanças valem nas próximas etapas. Para refazer o plano com os arquivos, use "Planejar cenas" de novo; para uma cena, escolha o arquivo no inspetor da cena.') : null);
}

function pluginsCard(p: Project): HTMLElement {
  if (!pluginCache.length) {
    return h('div', { class: 'card', id: 'pj-plugins' },
      h('div', { class: 'row' }, h('span', { class: 'ico' }, icon('skills')), h('strong', {}, 'Plugins')),
      h('div', { class: 'muted' }, 'Nenhum plugin instalado. Instale na aba Plugins (pasta ou URL do GitHub).'));
  }
  const boxes = pluginCache.map((k) => {
    const cb = h('input', { type: 'checkbox' }) as HTMLInputElement;
    cb.checked = (p.plugins ?? []).includes(k.id);
    cb.addEventListener('change', () => void guard(async () => {
      const set = new Set(current?.plugins ?? []);
      if (cb.checked) set.add(k.id); else set.delete(k.id);
      current = await forge.updateProject(p.id, { plugins: [...set] });
      toast(cb.checked ? `Plugin "${k.name}" ativado` : `Plugin "${k.name}" desativado`);
    }));
    /* motor próprio (kit): estilo do motor; ao trocar, os planos são renderizados de novo (sem IA) */
    const kitK = (k as { kit?: { kind: string; styles: string[] } }).kit;
    if (kitK?.kind === 'player' && kitK.styles.length) {
      const ks = h('select', { 'data-kit-style': k.id }, ...kitK.styles.map((st) => h('option', { value: st }, `🎨 ${st}`))) as HTMLSelectElement;
      ks.value = p.pluginStyles?.[k.id] ?? (kitK.styles.includes('dusk') ? 'dusk' : kitK.styles[0]!);
      const rr = h('button', { class: 'small', 'data-kit-rerender': k.id, title: 'Renderiza de novo os planos já escritos com o estilo escolhido (não chama a IA). Depois use "Renderizar final".', onclick: (e) => void guard(async () => {
        const b = e.currentTarget as HTMLButtonElement; b.disabled = true; b.textContent = '⏳ renderizando os planos…';
        try { const n = (await (forge as unknown as { kitRerender: (id: string) => Promise<number> }).kitRerender(p.id)); toast(`${n} plano(s) renderizado(s) com o estilo "${ks.value}". Use "Renderizar final".`); }
        finally { b.disabled = false; b.textContent = '🎬 Renderizar planos com este estilo'; }
      }) }, '🎬 Renderizar planos com este estilo');
      ks.addEventListener('change', () => void guard(async () => {
        current = await forge.updateProject(p.id, { pluginStyles: { ...(current?.pluginStyles ?? {}), [k.id]: ks.value } });
        toast(`Estilo do motor: ${ks.value} — clique em "Renderizar planos com este estilo" para aplicar`);
      }));
      return h('span', { class: 'inline' }, h('label', { class: 'inline chk', title: k.description ?? '' }, cb, k.name), ks, rr);
    }
    /* plugin de estilos: escolher o estilo deste projeto */
    const styleSel = k.styles?.length ? h('select', { 'data-plugin-style': k.id }, h('option', { value: '' }, '(escolha o estilo)'), ...k.styles.map((st) => h('option', { value: st.id }, st.name))) as HTMLSelectElement : null;
    if (styleSel) {
      styleSel.value = p.pluginStyles?.[k.id] ?? '';
      styleSel.addEventListener('change', () => void guard(async () => {
        const ps = { ...(current?.pluginStyles ?? {}) }; if (styleSel.value) ps[k.id] = styleSel.value; else delete ps[k.id];
        current = await forge.updateProject(p.id, { pluginStyles: ps }); toast(`Estilo do plugin: ${styleSel.selectedOptions[0]?.textContent ?? ''}`);
      }));
    }
    /* coleção de skills: template deste projeto (vazio = automático) */
    const tpls = !k.styles?.length && !(k as { kit?: unknown }).kit ? ((k as { skills?: string[] }).skills ?? []) : [];
    const tplSel = tpls.length > 1 ? h('select', { 'data-plugin-template': k.id, title: 'Template do plugin: só ele entra no prompt. Vale para as próximas cenas geradas.' },
      h('option', { value: '' }, '✨ template automático'), ...tpls.map((t) => h('option', { value: t }, `🎞️ ${t}`))) as HTMLSelectElement : null;
    if (tplSel) {
      tplSel.value = p.pluginStyles?.[k.id] ?? '';
      tplSel.addEventListener('change', () => void guard(async () => {
        const ps = { ...(current?.pluginStyles ?? {}) }; if (tplSel.value) ps[k.id] = tplSel.value; else delete ps[k.id];
        current = await forge.updateProject(p.id, { pluginStyles: ps }); toast(`Template do plugin: ${tplSel.value || 'automático'}`);
      }));
    }
    return h('span', { class: 'inline' }, h('label', { class: 'inline chk', title: k.description ?? '' }, cb, k.name), styleSel, tplSel);
  });
  return h('div', { class: 'card', id: 'pj-plugins' },
    h('div', { class: 'row' }, h('span', { class: 'ico' }, icon('skills')), h('strong', {}, 'Plugins'),
      h('span', { class: 'muted' }, 'as instruções deles entram no prompt de todas as etapas')),
    h('div', { class: 'row' }, ...boxes));
}

function inspector(p: Project): HTMLElement {
  const sel = p.scenes.filter((s) => selected.includes(s.id));
  const instr = h('textarea', { id: 'ed-instr', placeholder: 'Descreva a mudança. Ex.: “deixe a narração mais curta e engraçada” ou “o boneco deve ser maior e usar chapéu vermelho”' });
  const regen = h('input', { type: 'checkbox', id: 'ed-regen' }); regen.checked = true;
  const struct = h('input', { type: 'checkbox', id: 'ed-struct' });
  const ids = sel.map((s) => s.id);

  const aiRow = h('div', { class: 'card' },
    h('div', { class: 'muted' }, ids.length ? `Prompt aplicado a ${ids.length} cena(s) selecionada(s)` : 'Selecione cenas (ou será aplicado a todas)'),
    promptComposer({ forge: xapi() as never, toast, guard }, instr as HTMLTextAreaElement, {
      mention: true, language: () => p.language,
      onFiles: async (paths) => { current = await forge.attach(p.id, { paths }) as Project; toast(`${paths.length} arquivo(s) anexado(s) ao projeto — cite no pedido o que fazer com eles`); },
    }),
    h('div', { class: 'row' },
      h('label', { class: 'inline' }, regen, 'regenerar mídia depois'), h('label', { class: 'inline' }, struct, 'permitir criar/apagar cenas')),
    h('div', { class: 'row' },
      h('button', { class: 'primary', id: 'ed-rewrite', onclick: () => void guard(async () => {
        if (!instr.value.trim()) throw new Error('Escreva a instrução.');
        busy = 'Reescrevendo cenas com IA…'; renderEditor(true);
        try {
          const r = await forge.rewriteScenes(p.id, { sceneIds: ids, instruction: instr.value, allowStructure: struct.checked, regenerate: regen.checked });
          current = r.project; toast(r.result.summary); instr.value = '';
        } finally { busy = ''; renderEditor(true); }
      }) }, '✨ Reescrever texto/estrutura (IA)'),
      h('button', { id: 'ed-visual', onclick: () => void guard(async () => {
        if (!instr.value.trim()) throw new Error('Escreva a instrução.');
        if (!ids.length) throw new Error('Selecione ao menos uma cena.');
        busy = 'Refazendo visual…'; renderEditor(true);
        try { current = (await forge.visualPrompt(p.id, { sceneIds: ids, instruction: instr.value, regenerate: regen.checked })).project; toast('Visual atualizado'); instr.value = ''; }
        finally { busy = ''; renderEditor(true); }
      }) }, '🎨 Refazer visual com esta instrução')));

  const reroll = h('input', { type: 'checkbox' }); reroll.checked = true;
  const regenButtons = h('div', { class: 'row' }, ...sceneSteps(p).map((s) => h('button', { 'data-step': s.id, onclick: () => void guard(async () => {
    if (!ids.length) throw new Error('Selecione ao menos uma cena.');
    busy = `Regenerando ${s.label}…`; renderEditor(true);
    try { current = (await forge.regenerate(p.id, { sceneIds: ids, stepIds: [s.id], reroll: reroll.checked, finalize: false })).project; toast(`${s.label}: concluído`); }
    finally { busy = ''; renderEditor(true); }
  }) }, `↻ ${s.label}`)));

  const batchOps = h('div', { class: 'row' },
    h('button', { class: 'sel-all', title: 'Selecionar todas as cenas (Ctrl+clique / Shift+clique na timeline escolhe várias)', onclick: () => { selected = p.scenes.map((s) => s.id); anchor = selected[0]; renderEditor(true); } }, '☑ Selecionar todas'),
    ids.length > 1 ? h('button', { class: 'primary regen-many', onclick: () => openRegenDialog(p, ids) }, `↻ Regerar ${ids.length} cenas`) : null,
    h('button', { class: 'sfx-edit', onclick: () => ids.length ? openSfxDialog(p, ids) : toast('Selecione ao menos uma cena.', true) }, '🔊 Efeitos sonoros'),
    h('button', { class: 'dup-scene', onclick: () => void guard(async () => { for (const id of ids) current = await forge.duplicateScene(p.id, id); renderEditor(true); }) }, 'Duplicar'),
    h('button', { class: 'danger del-scene', onclick: () => void guard(async () => {
      if (!ids.length) return; if (!await askConfirm(`Excluir ${ids.length} cena(s)?`)) return;
      current = await forge.deleteScenes(p.id, ids); selected = []; renderEditor(true);
    }) }, 'Excluir cena(s)'),
    h('button', { class: 'add-scene', onclick: () => void guard(async () => {
      const r = await forge.addScene(p.id, ids[ids.length - 1] ?? null, { title: 'Nova cena', durationSec: 4 }); current = r.project; selected = [r.scene.id]; renderEditor(true);
    }) }, '+ Nova cena'));

  let fields: HTMLElement;
  if (sel.length === 1) {
    const sc = sel[0]!;
    const title = h('input', { value: sc.title, id: 'f-title' });
    const kind = h('select', { id: 'f-kind' }, ...(['image', 'video', 'code', 'motion', 'mixed', 'stock'] as SceneKind[]).map((k) => h('option', { value: k }, k))); kind.value = sc.kind;
    const d = h('input', { type: 'number', step: '0.1', min: '0.5', value: String(sc.durationSec ?? 4), id: 'f-dur' });
    const narr = h('textarea', { id: 'f-narr' }); narr.value = sc.narration;
    const sub = h('textarea', { id: 'f-sub', rows: '2', placeholder: 'Vazio = usa a narração' }); sub.value = sc.subtitle ?? '';
    const vis = h('textarea', { id: 'f-vis' }); vis.value = sc.visualIntent;
    const cam = h('input', { value: sc.camera ?? '', id: 'f-cam' });
    const notes = h('textarea', { id: 'f-notes' }); notes.value = sc.notes ?? '';
    const media = (p.attachments ?? []).filter((a) => a.kind === 'image' || a.kind === 'video');
    const um = h('select', { id: 'f-user-media', title: 'Usa um arquivo seu como visual desta cena (imagem: quadro da cena, que o vídeo IA ainda pode animar; vídeo: o clipe da cena)' },
      h('option', { value: '' }, '— gerar normalmente —'), ...media.map((a) => h('option', { value: a.file }, `${a.kind === 'video' ? '🎬' : '🖼'} ${a.file}`))) as HTMLSelectElement;
    um.value = sc.userMedia ?? '';
    /* primeiro/último quadro e continuidade: caminhos relativos ao projeto (ou absolutos) */
    const frameMode = h('select', { id: 'f-frame-mode', title: 'Como o vídeo começa e termina' },
      ...[['still', 'Imagem da cena'], ['first_last', 'Primeiro + último quadro']].map(([v, l]) => h('option', { value: v }, l))) as HTMLSelectElement;
    frameMode.value = sc.frameMode ?? 'still';
    const firstF = h('input', { id: 'f-first-frame', value: sc.firstFrame ?? '', placeholder: 'ex.: scenes/s01/candidates/frame-1.png' }) as HTMLInputElement;
    const lastF = h('input', { id: 'f-last-frame', value: sc.lastFrame ?? '', placeholder: 'vazio = repete o primeiro (loop)' }) as HTMLInputElement;
    const cont = h('select', { id: 'f-continuity', title: 'O quadro final desta cena vira o primeiro quadro da próxima' },
      h('option', { value: '' }, '— sem continuidade —'),
      ...p.scenes.filter((x) => x.id !== sc.id).map((x) => h('option', { value: x.id }, `${x.index}. ${x.title}`))) as HTMLSelectElement;
    cont.value = sc.continuityFrom ?? '';
    const prevScene = p.scenes[p.scenes.findIndex((x) => x.id === sc.id) - 1];
    const patch = () => ({ title: title.value, kind: kind.value, durationSec: Number(d.value), narration: narr.value, subtitle: sub.value, visualIntent: vis.value, camera: cam.value, notes: notes.value,
      frameMode: frameMode.value as 'still' | 'first_last', firstFrame: firstF.value, lastFrame: lastF.value, continuityFrom: cont.value,
      ...(media.length || sc.userMedia ? { userMedia: um.value } : {}) });
    const elements = Object.entries(sc.artifacts).flatMap(([step, fs]) => fs.map((f) => h('span', { class: 'tag', title: f }, `${step}: ${basename(f)}`)));
    fields = h('div', { class: 'card' },
      h('div', { class: 'row' }, h('label', {}, 'Título', title), h('label', {}, 'Tipo', kind), h('label', {}, 'Duração (s)', d)),
      h('label', {}, 'Narração', narr), h('label', {}, 'Legenda', sub), h('label', {}, 'Visual', vis), h('div', { class: 'row' }, h('label', {}, 'Câmera', cam), media.length || sc.userMedia ? h('label', { class: 'grow' }, '📎 Arquivo seu nesta cena', um) : null),
      h('div', { class: 'row' }, h('label', {}, '🎞 Frames', frameMode), h('label', { class: 'grow' }, 'Continuidade', cont)),
      h('div', { class: 'row' }, h('label', { class: 'grow' }, 'Primeiro quadro', firstF), h('label', { class: 'grow' }, 'Último quadro', lastF)),
      h('div', { class: 'row' },
        prevScene ? h('button', { onclick: () => { cont.value = prevScene.id; toast(`Continuidade: ${prevScene.title}`); } }, `⤵ Continuar de “${prevScene.title}”`) : null,
        h('button', { onclick: () => { firstF.value = sc.firstFrame ?? ''; lastF.value = sc.firstFrame ?? ''; frameMode.value = 'first_last'; } }, '↕ Primeiro como último')),
      h('label', {}, 'Notas/ajustes (entram no prompt de geração)', notes),
      elements.length ? h('div', { class: 'elements' }, h('span', { class: 'muted' }, 'Elementos da cena: '), ...elements) : h('div', { class: 'muted' }, 'Nenhum elemento gerado ainda.'),
      h('div', { class: 'row' },
        h('button', { id: 'f-save', onclick: () => void guard(async () => { current = (await forge.updateScene(p.id, sc.id, patch(), false)).project; toast('Cena salva'); renderEditor(true); }) }, 'Salvar'),
        h('button', { class: 'primary', id: 'f-save-regen', onclick: () => void guard(async () => {
          busy = 'Salvando e regenerando…'; renderEditor(true);
          try { current = (await forge.updateScene(p.id, sc.id, patch(), true)).project; } finally { busy = ''; renderEditor(true); }
        }) }, 'Salvar e regenerar')));
  } else {
    fields = h('div', { class: 'card muted' }, sel.length === 0 ? 'Clique numa cena da timeline. Ctrl/⌘ ou Shift para selecionar várias.' : `${sel.length} cenas selecionadas — use o prompt, os efeitos, a regeneração ou as ações em lote.`);
  }
  /* PROMPTS USADOS (imagem/vídeo) da cena selecionada: lidos de scenes/<id>/prompts */
  const promptsCard = sel.length === 1 ? (() => {
    const sc = sel[0]!;
    const box = h('div', { class: 'scene-prompts' }, h('div', { class: 'muted' }, 'Carregando…'));
    void (async () => {
      const list = await forge.scenePrompts(p.id, sc.id) as Array<{ step: string; engine: string; at: string; text: string }>;
      box.replaceChildren(...(list.length ? list.map((x) => {
        const ta = h('textarea', { rows: '6', readonly: 'true', class: 'prompt-used' }) as HTMLTextAreaElement; ta.value = x.text;
        return h('div', { class: 'prompt-item' },
          h('div', { class: 'row' }, h('strong', {}, x.step === 'video' ? '🎬 Vídeo' : x.step === 'image' ? '🖼 Imagem' : x.step), h('span', { class: 'muted grow' }, `${x.engine} · ${new Date(x.at).toLocaleString()}`),
            h('button', { class: 'small', onclick: () => { void navigator.clipboard.writeText(x.text); toast('Prompt copiado'); } }, '⧉ Copiar')),
          ta);
      }) : [h('div', { class: 'muted' }, 'Nenhum prompt salvo ainda — ele é gravado quando a cena é gerada num modelo de imagem ou vídeo.')]));
    })();
    return h('div', { class: 'card', id: 'scene-prompts-card' }, h('strong', {}, '🧾 Prompts usados nesta cena'), box);
  })() : null;
  /* CLIPE NÃO GERADO (ou para trocar): pôr um arquivo seu ou gerar só esta cena */
  const clipCard = sel.length === 1 ? (() => {
    const sc = sel[0]!;
    const has = !!pickVisual(sc);
    const vstep = sceneSteps(p).find((s) => s.kind === 'video') ?? sceneSteps(p).find((s) => s.kind === 'image');
    const useFile = h('button', { id: 'scene-use-file', onclick: () => void guard(async () => {
      const r = await forge.sceneUseFile(p.id, sc.id) as { file: string; kind: string } | null; if (!r) return;
      busy = `Colocando ${r.file} na cena…`; renderEditor(true);
      try {
        const step = (r.kind === 'image' ? sceneSteps(p).find((s) => s.kind === 'image') : undefined) ?? vstep;
        current = step ? (await forge.regenerate(p.id, { sceneIds: [sc.id], stepIds: [step.id], reroll: false, finalize: false, keepUserMedia: true })).project : await forge.getProject(p.id);
        media = await forge.projectMedia(p.id); toast(`Cena ${sc.index}: ${r.file}`);
      } finally { busy = ''; renderEditor(true); }
    }) }, has ? '📁 Trocar por um arquivo…' : '📁 Usar um arquivo…');
    const gen = vstep ? h('button', { class: 'primary', id: 'scene-gen-one', onclick: () => void guard(async () => {
      busy = `Gerando a cena ${sc.index}…`; renderEditor(true);
      try { current = (await forge.regenerate(p.id, { sceneIds: [sc.id], stepIds: sceneSteps(p).filter((s) => ['image', 'video', 'narration', 'tts', 'sfx'].includes(s.kind)).map((s) => s.id), reroll: has, finalize: false })).project; media = await forge.projectMedia(p.id); toast(`Cena ${sc.index} gerada`); }
      finally { busy = ''; renderEditor(true); }
    }) }, has ? '↻ Gerar de novo esta cena' : '▶ Gerar esta cena') : null;
    const clear = has || sc.userMedia ? h('button', { class: 'danger', id: 'scene-clear-media', onclick: () => void guard(async () => {
      if (!await askConfirm(`Tirar o vídeo da cena ${sc.index}? O arquivo vai para scenes/${sc.id}/.removidos (não é apagado) e a cena fica para gerar ou receber outro arquivo.`)) return;
      current = await forge.sceneClearMedia(p.id, sc.id) as Project; media = await forge.projectMedia(p.id); toast(`Cena ${sc.index} sem vídeo`); renderEditor(true); }) }, '✕ Tirar o vídeo') : null;
    return h('div', { class: 'card', id: 'scene-clip-card' },
      h('div', { class: 'row' }, h('strong', {}, has ? '🎞 Clipe da cena' : '⚠ Clipe ainda não gerado'), sc.userMedia ? h('span', { class: 'tag' }, `arquivo: ${sc.userMedia}`) : null),
      h('div', { class: 'row' }, useFile, gen, clear));
  })() : null;
  const regenCard = h('div', { class: 'card' }, h('div', { class: 'row' }, h('strong', {}, 'Regenerar etapa'), h('label', { class: 'inline' }, reroll, 'nova variação (seed)')), regenButtons, batchOps);
  return inspectorTabs({
    scene: () => [clipCard, fields, promptsCard, regenCard],
    ai: () => [aiRow],
    fx: () => [effectsCard(p, sel), finalFxCard(p)],
    anim: () => [animCard(p, sel)],
    tex: () => [textureCard(p, sel)],
    subs: () => [subtitlesCard(p)],
    wm: () => [watermarkCard(p)],
    export: () => [exportCard(p)],
    project: () => [productionCard(p), periodCard(p), (p.skill?.multiVoice || p.cast?.length || p.scenes.some((s) => s.speaker)) ? castCard(p) : null, voiceCard(p), attachmentsCard(p), pluginsCard(p)],
  });
}

/** Abas do painel lateral do editor: cada grupo de ferramentas na sua aba (a escolhida fica lembrada). */
const INSP_TABS: Array<[string, string, string]> = [['scene', '🎬', 'Cena'], ['ai', '✨', 'IA'], ['fx', '🎨', 'Efeitos'], ['anim', '🎥', 'Animação'], ['tex', '📺', 'Texturas'],
  ['subs', '🔤', 'Legendas'], ['wm', '💧', "Marca d'água"], ['export', '⇪', 'Exportar'], ['project', '⚙️', 'Projeto']];
function inspectorTabs(content: Record<string, () => Array<HTMLElement | null>>): HTMLElement {
  if (!content[inspTab]) inspTab = 'scene';
  const body = h('div', { class: 'insp-body', id: 'insp-body', role: 'tabpanel' }, ...content[inspTab]!());
  const bar = h('div', { class: 'insp-tabs', role: 'tablist' }, ...INSP_TABS.filter(([id]) => content[id]).map(([id, ic, label]) =>
    h('button', { class: `insp-tab${inspTab === id ? ' on' : ''}`, 'data-tab': id, role: 'tab', title: label, onclick: (e: Event) => {
      inspTab = id; try { localStorage.setItem('ff.inspTab', id); } catch { /* sem armazenamento */ }
      bar.querySelectorAll('.insp-tab').forEach((b) => b.classList.toggle('on', b === e.currentTarget));
      body.replaceChildren(...content[id]!().filter((x): x is HTMLElement => !!x));
      body.scrollTop = 0;
    } }, h('span', { class: 'itab-ico' }, ic), h('span', { class: 'itab-lbl' }, label))));
  return h('div', { class: 'inspector tabbed' }, bar, body);
}

/** Sem projeto aberto: escolha um projeto para editar. */
function editorPicker() {
  const cards = lastList.map((p) => h('button', { class: 'pcard', 'data-open': p.id, onclick: () => void guard(async () => { current = await forge.getProject(p.id); selected = []; media = await forge.projectMedia(p.id); renderEditor(); }) },
    frameCell(p), h('strong', {}, p.name, ' ', costBadge(p)), h('span', { class: 'muted' }, `${p.scenes} cena(s) · ${STATUS[p.status ?? 'new']?.[0] ?? ''}`)));
  main.replaceChildren(h('h2', {}, 'Editor'), h('p', { class: 'muted' }, 'Escolha um projeto para editar.'),
    lastList.length ? h('div', { class: 'pgrid' }, ...cards) : h('p', { class: 'muted' }, 'Nenhum projeto ainda. Crie um em Novo projeto.'));
}

/* ───────── progresso da execução (barra + estimativa) ───────── */
const progPct = () => runProgress ? Math.min(100, Math.round((runProgress.done / Math.max(1, runProgress.total)) * 100)) : 0;
function progText(): string {
  const r = runProgress; if (!r) return '';
  const rest = r.etaMs > 0 ? `~${fmtMs(r.etaMs)} ${t('restantes')}` : r.done >= r.total ? t('finalizando…') : t('calculando…');
  const unit = r.mode === 'scenes' ? t('cenas') : t('entregáveis');
  return `${progPct()}% · ${Math.min(r.done, r.total)}/${r.total} ${unit} · ${rest} · ${fmtMs(r.elapsedMs)} ${t('decorridos')}${r.label ? ` · ${r.label}` : ''}`;
}
function progressNode(): HTMLElement {
  const fill = h('div', { class: 'prog-fill', id: 'prog-fill' }); fill.style.width = `${progPct()}%`;
  return h('div', { class: `prog${runProgress ? '' : ' hidden'}`, id: 'prog' },
    h('div', { class: 'prog-bar' }, fill), h('span', { class: 'prog-lbl', id: 'prog-lbl' }, progText()));
}
function paintProgress() {
  const box = $('#prog'); if (!box) return;
  box.classList.toggle('hidden', !runProgress);
  const fill = $('#prog-fill'); if (fill) fill.style.width = `${progPct()}%`;
  const lbl = $('#prog-lbl'); if (lbl) lbl.textContent = progText();
}

function renderEditor(keepScroll = false) {
  if (!current) { editorPicker(); return; }
  const p = current;
  if (p.scenes.length && !p.scenes.some((s) => selected.includes(s.id))) { selected = [p.scenes[0]!.id]; anchor = selected[0]; }
  /* quem rola é a área das faixas (.tl-scroll); #tl é só a grade — guardar a dele voltava a timeline ao início a cada clique */
  const tlScroller = () => document.querySelector<HTMLElement>('#tl .tl-scroll') ?? $('#tl');
  const oldScroll = keepScroll ? tlScroller()?.scrollLeft ?? 0 : 0;
  const zoom = h('input', { type: 'range', min: '10', max: '160', value: String(pxPerSec), id: 'zoom' });
  zoom.addEventListener('input', () => { pxPerSec = Number(zoom.value); renderEditor(true); });
  const total = p.scenes.reduce((a, s) => a + dur(s), 0);
  const first = p.scenes.find((s) => s.id === selected[0]);
  const libRoute = routeCache.find((r) => r.id === p.routeId);
  const routeStale = libRoute && p.route && JSON.stringify(libRoute.steps) !== JSON.stringify(p.route.steps) ? libRoute : undefined;
  const stage = h('div', { id: 'pv-stage', class: `stage a${p.aspect.replace(':', 'x')}` });
  const switcher = h('select', { id: 'ed-project' }, ...lastList.map((x) => h('option', { value: x.id }, x.name))) as HTMLSelectElement;
  if (!lastList.some((x) => x.id === p.id)) switcher.append(h('option', { value: p.id }, p.name));
  switcher.value = p.id;
  switcher.addEventListener('change', () => void guard(async () => { stopPlay(); current = await forge.getProject(switcher.value); selected = []; media = await forge.projectMedia(switcher.value); renderEditor(); }));
  /* barra de reprodução: fica sempre visível embaixo da prévia, em qualquer proporção */
  const ib = (id: string, ic: string, title: string, fn: () => void, cls = '') => h('button', { id, title, class: `tbtn ${cls}`, onclick: fn }, icon(ic, true));
  const transport = h('div', { class: 'transport' },
    h('div', { class: 'tgroup' },
      ib('pv-prev', 'prev', 'Cena anterior (←)', () => jump(-1)),
      h('button', { id: 'pv-play', class: 'tbtn play', title: 'Reproduzir o vídeo a partir da cena atual / pausar', onclick: () => { if (playing) stopPlay(); else { const i = selIndex(); void playAll(i, current ? cursorT - sceneStart(current, i) : 0); } } }, icon(playing ? 'pause' : 'play', true)),
      ib('pv-next', 'next', 'Próxima cena (→)', () => jump(1)),
      ib('pv-stop', 'stop', 'Parar e voltar ao início', () => { stopPlay(); if (p.scenes.length) { selected = [p.scenes[0]!.id]; renderEditor(true); } })),
    p.scenes.length ? h('button', { id: 'pv-scene', class: 'tbtn pill', title: 'Reproduzir só a cena selecionada', onclick: () => { if (playing) stopPlay(); else void playScene(selIndex()); } }, icon('play', true), ' Só a cena') : null,
    h('span', { id: 'tc', class: 'tc' }, `${fmtTc(sceneStart(p, selIndex()))} / ${fmtTc(total)}`),
    h('span', { class: 'sp' }),
    h('button', { id: 'pv-cc', class: `tbtn pill${showSubs ? ' on' : ''}`, title: showSubs ? 'Esconder legendas da prévia' : 'Mostrar legendas na prévia', onclick: () => { showSubs = !showSubs; renderEditor(true); } }, 'CC'),
    first && !runningIds.has(p.id) ? h('button', { id: 'pv-regen', class: 'tbtn pill regen', title: 'Refazer a(s) cena(s) selecionada(s)', onclick: () => openRegenDialog(p, selected) }, `↻ Regerar ${selected.length > 1 ? `${selected.length} cenas` : 'cena'}`) : null,
    media.episodes?.length ? h('button', { id: 'pv-episodes', class: 'tbtn pill', title: 'Assistir aos episódios prontos e à compilação', onclick: () => showFinal(media.episodes![0]!.file, media.episodes) }, '📱 Episódios') : null,
    media.final ? h('button', { id: 'pv-final', class: 'tbtn pill', onclick: () => showFinal(media.final!) }, '🎬 Ver final') : null);
  main.replaceChildren(
    h('div', { class: 'ed-head' },
      h('span', { class: 'ico' }, icon('editor')), switcher, h('span', { class: 'muted' }, `${p.scenes.length} cenas · ${total.toFixed(1)}s · ${p.aspect}${p.route ? ` · rota: ${p.route.name}` : ''}`),
      /^clonar-video/.test(p.skillId ?? '') ? (() => {
        const sel = h('select', { id: 'ed-clone-engine', title: 'Motor do clone (troca a skill e a rota; cenas e anexos ficam)' },
          h('option', { value: 'viggle' }, 'Motor: Viggle 2'), h('option', { value: 'h3' }, 'Motor: MiniMax H3 v2v'), h('option', { value: 'h3swap' }, 'Motor: MiniMax H3 Character Swap'), h('option', { value: 'guru' }, 'Motor: Guru Motion Control'), h('option', { value: 'h3wan' }, 'Motor: só MiniMax H3 (Wan2GP)'), h('option', { value: 'guruh3' }, 'Motor: Guru Motion + troca no H3'), h('option', { value: 'h3trechos' }, 'Motor: H3 UltraFrame em trechos de 5 s (Wan2GP)'), h('option', { value: 'h3pika' }, 'Motor: H3 + Pika H3 Flex em trechos de 5 s (Wan2GP, 6 passos)'), h('option', { value: 'h3cont' }, 'Motor: H3 troca contínua (Singularity V2 + Swap v1.5, 4 passos)')) as HTMLSelectElement;
        sel.value = p.cloneEngine ?? (p.routeId === 'clonar-video-h3-wan2gp' ? 'h3wan' : p.routeId === 'clonar-video-guru-h3' ? 'guruh3' : p.routeId === 'clonar-video-guru-motion' ? 'guru' : p.routeId === 'clonar-video-h3-swap' ? 'h3swap' : p.routeId === 'clonar-video-h3-v2v' ? 'h3' : 'viggle');
        sel.disabled = runningIds.has(p.id);
        sel.addEventListener('change', () => void guard(async () => { current = await forge.setCloneEngine(p.id, sel.value as 'viggle' | 'h3' | 'h3swap' | 'guru' | 'guruh3' | 'h3wan' | 'h3trechos' | 'h3pika' | 'h3cont'); toast(`Motor do clone: ${sel.value === 'guruh3' ? 'Guru Motion + troca no H3' : sel.value === 'guru' ? 'Guru Motion Control' : sel.value === 'h3swap' ? 'MiniMax H3 Character Swap' : sel.value === 'h3' ? 'MiniMax H3 v2v' : 'Viggle 2'}`); renderEditor(true); }));
        return sel;
      })() : null,
      busy ? h('span', { class: 'tag running', id: 'busy' }, busy) : null,
      h('span', { class: 'sp' }),
      h('button', { id: 'btn-run', disabled: runningIds.has(p.id), onclick: () => void guard(async () => {
        busy = 'Executando rota…'; renderEditor(true);
        try { const r = await forge.run(p.id); if (!r.ok) toast(r.error ?? 'falhou', true); else toast('Rota concluída'); }
        finally { busy = ''; current = await forge.getProject(p.id); media = await forge.projectMedia(p.id); renderEditor(true); }
      }) }, '▶ Executar rota'),
      p.scenes.length ? h('button', { class: 'primary', id: 'btn-final', onclick: () => void guard(async () => {
        busy = 'Renderizando vídeo final…'; renderEditor(true);
        try { const r = await forge.renderFinal(p.id); if (!r.ok) toast(r.error ?? 'falhou', true); else toast('Vídeo final renderizado'); }
        finally { busy = ''; current = await forge.getProject(p.id); media = await forge.projectMedia(p.id); renderEditor(true); }
      }) }, '🎬 Renderizar final') : null,
      media.final ? h('button', { id: 'btn-thumb-studio', title: 'Estúdio de thumbnail: layout visual, texto, cores, quadro do vídeo e foco, com prévia ao vivo', onclick: () => void openThumbStudio({ forge: xapi() as never, toast, guard }, p, () => void guard(async () => { media = await forge.projectMedia(p.id); renderEditor(true); })) }, '🎨 Thumbnail') : null,
      media.final ? h('button', { id: 'btn-publish', title: 'Abre a pasta out/publicar: o vídeo com o título sugestivo, a thumbnail, titulo.txt, descricao.txt (com capítulos), tags.txt e legendas — pronto para subir', onclick: () => void guard(async () => { const k = await forge.publishKit(p.id); toast(`Pronto para publicar: ${k.files.length} arquivos em out/publicar`); }) }, '📦 Publicar') : null,
      media.final ? h('button', { id: 'btn-community-post', title: 'Post da aba Comunidade/Posts do YouTube para divulgar o vídeo: texto na língua do projeto (gancho, pergunta, link e hashtags) + imagem quadrada 1:1. Refaz e grava em out/publicar (post-comunidade.txt e .png)', onclick: (ev) => void guard(async () => { const b = ev.currentTarget as HTMLButtonElement; b.disabled = true; b.textContent = '📣 Gerando…'; try { const r = await forge.communityPost(p.id); toast(r.post ? `Post da comunidade pronto (${r.post.language}${r.post.image ? ', com imagem' : ''}) em out/publicar` : 'Post não gerado'); } finally { b.disabled = false; b.textContent = '📣 Post'; } }) }, '📣 Post') : null,
      media.final ? h('button', { id: 'btn-youtube', title: 'Enviar o vídeo final ao YouTube como NÃO LISTADO, com título, descrição e thumbnail do SEO (conta Google das Automações)', onclick: () => void openUploadDialog(p) }, '⬆ YouTube') : null,
      runningIds.has(p.id)
        ? h('button', { class: 'danger', id: 'btn-stop', title: 'Parar agora — o que já foi gerado fica salvo e pode ser retomado', onclick: () => void guard(async () => { await forge.cancel(p.id); toast('Parando… o que já foi gerado fica salvo'); }) }, '⏹ Parar')
        : p.production?.runs?.length
          ? h('button', { id: 'btn-resume', title: 'Continuar de onde parou (usa o cache das etapas concluídas)', onclick: () => void guard(async () => {
            busy = 'Continuando de onde parou…'; renderEditor(true);
            try { const r = await forge.resume(p.id); if (!r.ok) toast(r.error ?? 'falhou', true); else toast('Concluído'); }
            finally { busy = ''; current = await forge.getProject(p.id); media = await forge.projectMedia(p.id); renderEditor(true); }
          }) }, '⏵ Continuar')
          : null,
      p.route ? h('button', { id: 'btn-executors', disabled: runningIds.has(p.id), title: 'Trocar harness, modelo e esforço das etapas deste projeto (ex.: Ollama → Antigravity) e refazer as alteradas',
        onclick: () => void openProjectExecutorsModal({ forge: forge as unknown as Record<string, (...a: unknown[]) => Promise<unknown>>, toast }, { project: p, onSave: async (r, redo) => {
          current = await forge.saveRoute(p.id, r);
          if (!redo) { toast('Executores salvos — valem para as etapas pendentes e para as próximas execuções'); renderEditor(true); return; }
          busy = 'Refazendo as etapas alteradas…'; renderEditor(true);
          try { const res = await forge.redoSteps(p.id, redo); if (!res.ok) toast(res.error ?? 'falhou', true); else toast('Etapas refeitas com os novos executores'); }
          finally { busy = ''; current = await forge.getProject(p.id); media = await forge.projectMedia(p.id); renderEditor(true); }
        } }) }, '🎛 Executores') : null,
      p.route ? h('button', { id: 'btn-params', title: 'Tempo máximo, cenas simultâneas, narração primeiro, contas e vídeo livre — salva ao mudar', onclick: () => openProjectParams(p) }, '⚙ Parâmetros') : null,
      /* ajustar cenas e bypass na barra de cima (o cartão "Produção" fica no fim do editor) */
      p.route?.steps.some((st) => st.kind === 'scene_plan' && st.enabled) ? h('button', { id: 'btn-replan', disabled: runningIds.has(p.id),
        title: `Refaz o plano de cenas com menos (ou mais) cenas, com backup e mantendo o roteiro — hoje: ${p.scenes.length} cena(s)${p.scenes.length ? ` de ≈ ${(p.scenes.reduce((a, s) => a + (s.durationSec ?? 0), 0) / p.scenes.length).toFixed(1)} s` : ''}`,
        onclick: () => void openReplanModal(p) }, `🎬 Ajustar cenas (${p.scenes.length})`) : null,
      p.route ? h('button', { id: 'btn-bypass', class: p.executorBypass?.enabled ? 'primary' : '', disabled: runningIds.has(p.id),
        title: 'Força um harness/modelo nas etapas de IA deste projeto, sem mexer na rota (liga/desliga)',
        onclick: () => openBypassModal(p) }, p.executorBypass?.enabled ? `⚡ Bypass: ${p.executorBypass.binding.harness}${p.executorBypass.binding.model ? '/' + p.executorBypass.binding.model : ''}` : '⚡ Bypass') : null,
      h('button', { id: 'btn-script', title: 'Cole um roteiro (EPISÓDIO / INT.-EXT. / NOME: fala) ou uma HQ (PÁGINA/QUADRO) e importe como cenas — análise local, sem gastar IA',
        onclick: () => void openScriptModal(p) }, '📜 Roteiro'),
      p.scenes.length ? h('button', { id: 'btn-storyboard', title: p.storyboard?.enabled ? `Storyboard do plano de cenas${p.storyboard.approval ? ' — com aprovação antes de produzir' : ''}` : 'Gera o storyboard do plano de cenas (quadro por cena) — pode ligar a aprovação antes da produção',
        onclick: () => void guard(async () => {
          if (!p.storyboard?.enabled) {
            const want = await askConfirm('Ligar o storyboard neste projeto? Nas próximas execuções, depois do plano de cenas, a produção pausa até você aprovar o storyboard.');
            await forge.projectStoryboardSet(p.id, { enabled: true, approval: want });
            current = await forge.getProject(p.id);
          }
          void openStoryboardModal(p.id);
        }) }, `🎞 Storyboard${p.storyboard?.approvedHash ? ' ✓' : ''}`) : null,
      /* série: o próximo episódio começa no último quadro deste, com o resumo e o gancho deixado */
      p.series?.formula ? h('button', { id: 'btn-next-episode', class: 'primary', disabled: runningIds.has(p.id),
        title: `Cria e gera o Ep. ${p.series.episode + 1} de "${p.series.title}": mesma rota, elenco e vozes; a cena 1 começa no último quadro deste episódio`,
        onclick: () => void guard(async () => {
          if (!(await askConfirm(`Criar e gerar o Ep. ${p.series!.episode + 1} de "${p.series!.title}" a partir do final deste episódio?`))) return;
          const r = await forge.seriesNext(p.id, { run: true });
          toast(`${r.project.name} criado — gerando`);
          await (window as unknown as { __vilaOpenEditor?: (id?: string) => Promise<void> }).__vilaOpenEditor?.(r.project.id);
        }) }, `🔁 Próximo episódio (Ep. ${p.series.episode + 1})`) : null,
      /* continuação de projeto que não é série (gibi em partes): mesmo elenco, rota e estilo; o usuário escolhe as páginas novas */
      !p.series?.formula ? h('button', { id: 'btn-next-part', disabled: runningIds.has(p.id),
        title: `Cria "${nextPartLabel(p.name)}": mesmo elenco (retratos, cenários e objetos copiados), rota, vozes, estilo e legendas; abre o Novo projeto preenchido (definições e elenco da biblioteca já marcados) para você anexar o roteiro, as páginas do gibi, o storyboard ou, no remix, o vídeo novo — personagens novos que a parte pedir entram na bíblia`,
        onclick: () => void guard(() => openNextPartInNew(p.id)) }, `➕ Parte ${nextPartNo(p.name)}`) : null,
      h('button', { onclick: () => void forge.openFolder(p.id) }, 'Abrir pasta')),
    progressNode(),
    ...(preflight && preflight.projectId === p.id && preflight.steps.some((s) => s.harness)
      ? [h('div', { class: 'muted', id: 'ed-preflight' }, `provedor/modelo da rota: ${preflight.steps.filter((s) => s.harness).map((s) => `${s.id} → ${s.harness}${s.model ? '/' + s.model : ''}${s.ok === false ? ' ⚠' : ''}`).join(' · ')}`)]
      : []),
    ...(routeStale
      ? [h('div', { class: 'muted', id: 'ed-route-stale' }, `⚠ a rota deste projeto está diferente da rota "${routeStale.name}" da biblioteca — `,
        h('button', { class: 'small', onclick: () => void guard(async () => {
          current = await forge.saveRoute(p.id, routeStale);
          toast(`Rota "${routeStale.name}" aplicada a este projeto`);
          renderEditor(true);
        }) }, 'Aplicar rota atual'))]
      : []),
    h('div', { class: 'ed-top' },
      h('div', { class: 'preview' }, stage, transport),
      p.scenes.length ? inspector(p) : h('div', { class: 'inspector' },
        h('div', { class: 'card' }, h('strong', {}, p.skill?.freeform ? 'Vídeo livre' : 'Projeto sem cenas'),
          h('p', { class: 'muted' }, p.skill?.freeform ? 'Esta skill não gera cenas: o harness executa o prompt e entrega o vídeo final, que aparece aqui.' : 'As cenas aparecem depois da etapa "Planejar cenas". Use ▶ Executar rota.'),
          h('pre', { class: 'outstyle' }, p.idea)),
        productionCard(p), voiceCard(p), attachmentsCard(p), pluginsCard(p))),
    h('div', { class: 'tl-bar' }, h('strong', {}, 'Timeline'), h('span', { class: 'muted' }, 'clique no clipe ou na régua para pôr o cursor · duplo clique reproduz · arraste para reordenar · puxe a borda para mudar a duração'), h('span', { class: 'sp' }), h('label', { class: 'inline' }, 'Zoom', zoom)),
    ...(p.scenes.length ? [tlTools(p)] : []),
    timeline(p));
  main.classList.add('ed');
  edLayout(main);
  if (p.scenes.length) showScene(first);
  else if (media.final) stage.replaceChildren(h('video', { src: forge.mediaUrl(media.final), controls: true }));
  else stage.replaceChildren(h('div', { class: 'muted pad' }, 'Ainda sem vídeo. Use ▶ Executar rota.'));
  { const sc = tlScroller(); if (sc) sc.scrollLeft = oldScroll; }
}

/* ───────── editor: painéis ajustáveis (largura da prévia × painel lateral, altura da área de cima × timeline) ───────── */
const ED_LEFT = 'ff.ed.left', ED_TOP = 'ff.ed.top';
const lsNum = (k: string) => { try { return Number(localStorage.getItem(k)) || 0; } catch { return 0; } };
const lsSet = (k: string, v: number | undefined) => { try { if (v) localStorage.setItem(k, String(Math.round(v))); else localStorage.removeItem(k); } catch { /* sem armazenamento */ } };
let edApply: (() => void) | undefined;
function edLayout(root: HTMLElement): void {
  const top = root.querySelector<HTMLElement>('.ed-top'), bar = root.querySelector<HTMLElement>('.tl-bar');
  if (!top || !bar) return;
  /* altura que a timeline precisa para mostrar TODAS as faixas sem rolagem vertical (+ barra, ferramentas, divisor, margem) */
  /* fixed = barra + ferramentas + divisor + régua + bordas; lanes = altura natural das faixas (escala 1) */
  const tlSizes = () => {
    const tl = root.querySelector<HTMLElement>('.tl'), inner = root.querySelector<HTMLElement>('.tl-inner'), sc = root.querySelector<HTMLElement>('.tl-scroll');
    const tools = root.querySelector<HTMLElement>('.tl-tools'), sh0 = root.querySelector<HTMLElement>('.ed-split-h');
    if (!tl || !inner || !sc) return undefined;
    const k = Number(root.style.getPropertyValue('--lk')) || 1;
    const lanesNow = Array.from(inner.querySelectorAll<HTMLElement>(':scope > .track')).reduce((s, t) => s + t.offsetHeight, 0);
    const hbar = Math.max(0, sc.offsetHeight - sc.clientHeight) || 12;
    const tlH = inner.offsetHeight - lanesNow + hbar + 2 + (tl.querySelector<HTMLElement>('.tl-restore')?.offsetHeight ?? 0);
    const pad = parseFloat(getComputedStyle(root).paddingBottom) || 0;
    return { fixed: Math.ceil(tlH + bar.offsetHeight + (tools?.offsetHeight ?? 0) + (sh0?.offsetHeight ?? 10) + 4 + pad + 8), lanes: lanesNow / k };
  };
  const apply = () => {
    const box = root.getBoundingClientRect();
    /* altura útil = do topo da área de cima até o fim (o aviso da rota e outras faixas acima não contam) */
    const above = Math.max(0, top.getBoundingClientRect().top - box.top);
    const H = box.height - above;
    const t = tlSizes();
    /* como nos editores profissionais: o player desce e as faixas ficam mais baixas (até 55%), sem rolagem */
    const v = clampEdLayout(lsNum(ED_LEFT), lsNum(ED_TOP), { width: top.getBoundingClientRect().width || box.width, height: H }, t ? Math.ceil(t.fixed + t.lanes * TL_K_MIN) : undefined);
    if (v.left) root.style.setProperty('--ed-left', `${v.left}px`); else root.style.removeProperty('--ed-left');
    if (v.top) { root.style.setProperty('--ed-top-h', `${v.top}px`); root.classList.add('ed-sized'); } else { root.style.removeProperty('--ed-top-h'); root.classList.remove('ed-sized'); }
    if (t && t.lanes > 0) {
      const room = H - (v.top ?? 160) - t.fixed;   // sem medida: só encolhe se nem o player mínimo couber
      const k = Math.max(TL_K_MIN, Math.min(1, room / t.lanes));
      if (k < 0.999) root.style.setProperty('--lk', k.toFixed(3)); else root.style.removeProperty('--lk');
    }
  };
  const drag = (handle: HTMLElement, move: (e: PointerEvent) => void) => {
    handle.addEventListener('pointerdown', (e) => {
      e.preventDefault(); handle.setPointerCapture(e.pointerId); handle.classList.add('on'); document.body.classList.add('ed-dragging');
      const mv = (ev: PointerEvent) => { move(ev); apply(); };
      const up = () => { handle.removeEventListener('pointermove', mv); handle.removeEventListener('pointerup', up); handle.classList.remove('on'); document.body.classList.remove('ed-dragging'); };
      handle.addEventListener('pointermove', mv); handle.addEventListener('pointerup', up);
    });
  };
  const preview = top.querySelector<HTMLElement>(':scope > .preview');
  const sv = h('div', { class: 'ed-split-v', title: 'Arraste para mudar a largura da prévia · duplo clique: padrão', 'data-act': 'ed-split-v' });
  if (preview?.nextSibling) top.insertBefore(sv, preview.nextSibling);
  const sh = h('div', { class: 'ed-split-h', title: 'Arraste para mudar a altura da prévia × timeline · duplo clique: padrão', 'data-act': 'ed-split-h' });
  root.insertBefore(sh, bar);
  drag(sv, (e) => lsSet(ED_LEFT, e.clientX - top.getBoundingClientRect().left));
  drag(sh, (e) => lsSet(ED_TOP, e.clientY - top.getBoundingClientRect().top));
  sv.addEventListener('dblclick', () => { lsSet(ED_LEFT, undefined); apply(); });
  sh.addEventListener('dblclick', () => { lsSet(ED_TOP, undefined); apply(); });
  /* atalhos: prévia grande (≈ 70% da largura e a timeline enxuta) e layout padrão */
  const big = h('button', { class: 'small', 'data-act': 'ed-big', title: 'Prévia grande: painel lateral estreito; a timeline continua com todas as faixas', onclick: () => {
    const v = bigPreview({ width: top.getBoundingClientRect().width, height: root.getBoundingClientRect().bottom - top.getBoundingClientRect().top }, (() => { const t = tlSizes(); return t ? Math.ceil(t.fixed + t.lanes) : undefined; })());
    lsSet(ED_LEFT, v.left); lsSet(ED_TOP, v.top); apply();
  } }, '⛶ Prévia grande');
  const std = h('button', { class: 'small', 'data-act': 'ed-std', title: 'Volta as larguras e alturas ao padrão', onclick: () => { lsSet(ED_LEFT, undefined); lsSet(ED_TOP, undefined); apply(); } }, '▣ Layout padrão');
  const zoomLbl = bar.querySelector('label');
  bar.insertBefore(h('span', { class: 'ed-layout-btns' }, big, std), zoomLbl ?? null);
  apply();
  /* janela redimensionada: as medidas guardadas são limitadas ao novo tamanho */
  if (!edApply) window.addEventListener('resize', () => { if (document.querySelector('main.ed')) edApply?.(); });
  edApply = apply;
}

document.addEventListener('keydown', (e) => {
  if (tab !== 'editor' || !current) return;
  const t = e.target as HTMLElement; if (/INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
  /* vídeo final aberto: as teclas são dele (capturado antes dos atalhos de cena) */
  if (finalVideo && finalVideo.isConnected) {
    const v = finalVideo;
    if (e.key === ' ') { e.preventDefault(); if (v.paused) void v.play().catch(() => {}); else v.pause(); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const d = (e.shiftKey ? 1 : 5) * (e.key === 'ArrowRight' ? 1 : -1); v.currentTime = Math.max(0, Math.min((v.duration || 0) - 0.05, v.currentTime + d)); }
    else if (e.key === 'Home') { e.preventDefault(); v.currentTime = 0; }
    else if (e.key === 'Escape') { e.preventDefault(); closeFinal(); }
    return;
  }
  if (e.key === 'ArrowRight') jump(1);
  else if (e.key === 'ArrowLeft') jump(-1);
  else if (e.key === ' ') { e.preventDefault(); if (playing) stopPlay(); else void playScene(selIndex()); }
  else if (e.key === 'Delete' && selected.length) $<HTMLButtonElement>('.del-scene')?.click();
  else if (!e.ctrlKey && !e.metaKey && !e.altKey && /^[sqw]$/i.test(e.key)) {
    /* atalhos da timeline: S divide, Q corta o início, W corta o fim (no cursor) */
    const b = $<HTMLButtonElement>(`[data-act="${({ s: 'tl-split', q: 'tl-cut-in', w: 'tl-cut-out' } as Record<string, string>)[e.key.toLowerCase()]}"]`);
    if (b && !b.disabled) { e.preventDefault(); b.click(); }
  }
});

/* ───────── aba Execução ───────── */
function renderRun() {
  let fullLeft = 40;   // só as 40 prévias mais recentes carregam mídia; as antigas viram chip
  const nodes: HTMLElement[] = [];
  for (let i = logLines.length - 1; i >= 0; i--) { const l = logLines[i]!; nodes.unshift(logNode(l, l.file ? fullLeft-- > 0 : true)); }
  const log = h('div', { id: 'log' }, ...nodes);
  const pr = current?.params;
  const paramCard = pr ? h('div', { class: 'card', id: 'run-params' },
    h('strong', {}, 'Parâmetros da última execução'),
    h('div', { class: 'muted' }, [pr.routeName, pr.skillId, pr.quality ? `qualidade ${pr.quality}` : '', pr.aspect, pr.targetDurationSec ? `${pr.targetDurationSec}s` : '',
      pr.language, pr.sceneConcurrency ? `${pr.sceneConcurrency} cenas em paralelo` : 'uma cena por vez', pr.maxProductionMin ? `máx. ${pr.maxProductionMin} min` : ''].filter(Boolean).join(' · ')),
    pr.steps?.length ? h('div', { class: 'muted' }, pr.steps.map((s) => `${s.id}: ${s.binding}`).join(' · ')) : null) : null;
  const pf = preflight;
  const pfCard = pf && pf.steps.length ? h('div', { class: 'card', id: 'run-preflight' },
    h('div', { class: 'row' }, h('strong', {}, 'Pré-checagem da execução'), h('span', { class: 'muted' }, `harness/modelo por etapa${current?.route?.name ? ` · rota "${current.route.name}"` : ''}`)),
    ...pf.steps.map((st) => h('div', { class: 'muted' }, `${st.id} (${st.kind}) → ${st.binding}${st.harness ? ` → ${st.harness}${st.model ? '/' + st.model : ''}` : ''}${st.ok === false ? ` ⚠ ${st.note ?? 'indisponível'}` : ''}`)),
    pf.plugins?.length ? h('div', { class: 'muted' }, `plugins: ${pf.plugins.join(', ')}`) : null) : null;
  main.replaceChildren(h('h2', {}, 'Execução'), h('p', { class: 'muted' }, current ? `Projeto atual: ${current.name}` : 'Nenhum projeto aberto.'),
    progressNode(), ...(pfCard ? [pfCard] : []), ...(paramCard ? [paramCard] : []),
    h('div', { class: 'row' }, h('button', { id: 'log-clear', onclick: () => { logLines.length = 0; logProject = current?.id ?? ''; renderRun(); } }, 'Limpar log')), log);
  log.scrollTop = log.scrollHeight;
}

/* ───────── abas da biblioteca e configurações (library-ui.ts) ───────── */
const ctx: Ctx = {
  h: h as unknown as Ctx['h'], main, forge: forge as unknown as Ctx['forge'], toast, guard,
  current: () => current, setCurrent: (p) => { current = p; }, go,
};

async function render() {
  main.classList.remove('ed');
  if (tab === 'projects') await renderProjects();
  else if (tab === 'new') await renderNew();
  else if (tab === 'batch') await renderBatch();
  else if (tab === 'editor') {
    if (!lastList.length) lastList = (await guard(() => forge.listProjects())) ?? [];
    if (!pluginCache.length) pluginCache = (await guard(() => forge.listPlugins())) ?? [];
    if (!routeCache.length) routeCache = ((await guard(() => forge.meta()))?.routes) ?? [];
    if (current) { current = (await guard(() => forge.getProject(current!.id))) ?? current; media = (await guard(() => forge.projectMedia(current!.id))) ?? media; hydrateLog(current); }
    renderEditor();
  }
  else if (tab === 'run') { if (current) hydrateLog(current); renderRun(); }
  else if (tab === 'routes') await renderRoutesLib(ctx);
  else if (tab === 'skills') await renderSkills(ctx);
  else if (tab === 'providers') await renderProvidersPage(main, { forge: forge as unknown as Record<string, (...a: unknown[]) => Promise<unknown>>, toast }, helpButton('providers'));
  else if (tab === 'channels') await renderChannelsPage({ forge: forge as unknown as ChannelsCtx['forge'], toast, main, guard, pickThumb: (cur, onPick) => void openThumbModal(cur, onPick) });
  else if (tab === 'characters') await renderCharactersPage({ forge: forge as unknown as CharactersCtx['forge'], toast, main, guard, openEpisode: (ep) => openEpisodeInNew(ep as never) });
  else if (tab === 'automations') await renderAutomations({ forge: forge as unknown as AutoCtx['forge'], toast, main });
  else if (tab === 'script') await renderScriptPage();
  else if (tab === 'vila') renderVilaPage();
  else if (tab === 'storyboard3d') await renderStoryboardPage({ forge: forge as unknown as StoryboardCtx['forge'], toast, main, projectId: current?.id });
  else if (tab === 'canvas') await renderCanvasPage({ forge: forge as unknown as CanvasCtx['forge'], toast, main, projectId: current?.id,
    openProject: (id) => void guard(async () => { current = await forge.getProject(id); media = await forge.projectMedia(id); selected = []; go('editor'); }) });
  else if (tab === 'telegram') await renderTelegramPage({ forge: forge as unknown as TelegramCtx['forge'], toast, main });
  else if (tab === 'videos') await renderVideosPage({ forge: forge as unknown as VideosCtx['forge'], toast, main, guard, newProject: (idea, skillId, foldId) => { pendingIdea = idea; pendingSkill = skillId; pendingFold = foldId; go('new'); },
    skillFromVideo: (url, ai) => { go('skills'); setTimeout(() => void openSkillFromVideos(ctx, () => go('skills'), [url], ai), 300); },
    openSkills: () => go('skills'), openRoutes: () => go('routes'),
    openProject: (id) => void guard(async () => { current = await forge.getProject(id); media = await forge.projectMedia(id); selected = []; go('editor'); }) });
  else if (tab === 'plugins') await renderPluginsPage({ forge: forge as unknown as PluginsCtx['forge'], toast, main, guard, useInProject: (id, style) => { pendingPlugin = { id, style }; go('new'); } });
  else if (tab === 'agents') await renderAgents(ctx);
  else await renderSettings(ctx);
}
void render();
