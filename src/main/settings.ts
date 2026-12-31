import { composeVideoStyle, visualStyleById } from '../shared/visual-styles';
import * as fs from 'node:fs';
import { FISH_MODELS, GEMINI_TTS_MODELS, GEMINI_TTS_VOICES, GTTS_MODELS, GTTS_VOICES } from './providers';
import * as path from 'node:path';
import { toAbs, toRel } from './relpaths';
import * as crypto from 'node:crypto';
import type { Agent, Aspect, CastMember, ExecutorProfile, Project, Route, RouteStep, Settings, Skill, StockSource, SubtitleStyle, VideoTypeId, Watermark, Binding, HarnessId } from '../shared/types';
import { getAgent, getAnyRoute, getFold, getSkill, getType } from './library';
import { DEFAULT_HARNESSES } from './harness';
import { applyProfile, applyQuality, getVideoType, type Profile } from './presets';
import { allProfiles, applyExecutorProfile, applyStepBindings, profileSkips } from '../shared/profiles';
import { pluginRecommendations } from './plugins';
import { dnaSceneSec, dnaSubtitleStyle } from './channel-dna';
import { subtitleFontName } from '../shared/subtitle-fonts';
import { normalizePalette } from './channel-setup';
import { applyCharacters } from './characters';
import { userStyleRef } from './style-ref';
import { copyKitIntoProject } from './kit-import';
import { normalizeMix } from './skill-mix';
import { routeSceneKinds } from './prompts';
import { DEFAULT_DISCLOSURE } from './disclosure';

export const DEFAULT_SNAPGEN_PROVIDER: Settings['providers'][number] = {
  id: 'snapgen', kind: 'snapgen', baseUrl: 'https://api.snapgen.ai', apiKey: '',
  models: ['nano-banana-pro', 'nano-banana-2.1', 'nano-banana-2', 'nano-banana-2-lite', 'veo-3.1-fast', 'veo-3.1', 'veo-2', 'omni-flash'],
  modelCategories: {
    'nano-banana-pro': 'image', 'nano-banana-2.1': 'image', 'nano-banana-2': 'image', 'nano-banana-2-lite': 'image',
    'veo-3.1-fast': 'video', 'veo-3.1': 'video', 'veo-2': 'video', 'omni-flash': 'video',
  },
  categories: ['image', 'video'],
};

/** Voz do Google sem chave (a do Google Tradutor): vem pronta, uma voz por idioma/sotaque. */
export const DEFAULT_GTTS_PROVIDER: Settings['providers'][number] = {
  id: 'google-gratis', kind: 'gtts', baseUrl: 'https://translate.google.com', apiKey: '',
  models: [...GTTS_MODELS],
  modelCategories: Object.fromEntries(GTTS_MODELS.map((m) => [m, 'voice' as const])),
  categories: ['voice'],
  voices: Object.keys(GTTS_VOICES),
  voiceLabels: Object.fromEntries(Object.entries(GTTS_VOICES).map(([k, v]) => [k, v.label])),
};

export const DEFAULT_FISH_PROVIDER: Settings['providers'][number] = {
  id: 'fish', kind: 'fish', baseUrl: 'https://api.fish.audio', apiKey: '',
  models: [...FISH_MODELS],
  modelCategories: Object.fromEntries(FISH_MODELS.map((m) => [m, 'voice' as const])),
  categories: ['voice'],
  voices: [],
};

export const DEFAULT_THUMBNAILS = [
  { id: 'impacto', name: 'Impacto (assunto grande + texto curto)', prompt: 'YouTube thumbnail, 16:9, one large clear subject on the left, dramatic rim light, saturated contrasting colors, bold 3-word title text "{{thumb_text}}" in thick sans-serif, high contrast, topic: {{title}}' },
  { id: 'explicativo', name: 'Explicativo (ilustração limpa)', prompt: 'YouTube thumbnail, 16:9, clean {{style}} illustration explaining {{title}}, big readable text "{{thumb_text}}", simple background, three-color palette' },
  { id: 'documentario', name: 'Documentário (cinematográfico)', prompt: 'YouTube thumbnail, 16:9, cinematic documentary still about {{title}}, moody lighting, shallow depth of field, small elegant title "{{thumb_text}}"' },
];

export function defaultSettings(workspace: string): Settings {
  return {
    workspace,
    ffmpeg: 'ffmpeg',
    ffprobe: 'ffprobe',
    harnesses: JSON.parse(JSON.stringify(DEFAULT_HARNESSES)),
    comfyServers: [{ id: 'local', url: 'http://127.0.0.1:8188', freeAfter: false }],
    wan2gp: { root: '', python: 'python', cliArgs: [] },
    wan2gpModels: [],
    defaults: { imageWorkflow: 'krea2-turbo-t2i.json', videoWorkflow: 'minimax-h3-ref2v.json', sceneConcurrency: 3 },
    stock: { pexels: {}, pixabay: {}, wikipedia: {}, youtube: {} },
    whisper: { python: 'python', model: 'small', device: 'auto' },
    thumbnails: DEFAULT_THUMBNAILS,
    providers: [
      { id: 'openai', kind: 'openai', baseUrl: 'https://api.openai.com/v1', apiKey: '', models: ['gpt-4.1', 'gpt-image-1', 'gpt-4o-mini-tts'], categories: ['text', 'image', 'voice'], voices: ['alloy', 'nova', 'onyx'] },
      { id: 'gemini', kind: 'gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta', apiKey: '', models: ['gemini-2.5-flash-image', ...GEMINI_TTS_MODELS], modelCategories: Object.fromEntries(GEMINI_TTS_MODELS.map((m) => [m, 'voice' as const])), categories: ['text', 'image', 'voice'], voices: [...GEMINI_TTS_VOICES] },
      { id: 'seedance', kind: 'seedance', baseUrl: 'https://ark.ap-southeast.bytepluses.com/api/v3', apiKey: '', models: ['seedance-1-0-pro-250528'], categories: ['video'] },
      { ...DEFAULT_SNAPGEN_PROVIDER, apiKey: '' },
      { ...DEFAULT_FISH_PROVIDER, apiKey: '' },
      { ...DEFAULT_GTTS_PROVIDER },
    ],
    memories: [],
    uiLanguage: 'pt-BR',
  };
}

/** Pasta dos projetos: a escolhida pelo usuário ou <workspace>/projects. */
export const projectsDir = (s: Settings) => (s.projectsDir?.trim() ? path.resolve(s.projectsDir.trim()) : path.join(s.workspace, 'projects'));

export const DEFAULT_SUBTITLES: SubtitleStyle = { burn: false, position: 'bottom', size: 46, color: '#ffffff', box: true };

/** Etapa inicial em que o orquestrador escreve brief.md (todas as raízes da rota passam a depender dela). */
export function withOrchestrator(steps: RouteStep[], orch: Agent): RouteStep[] {
  if (steps.some((s) => s.id === 'brief')) return steps;
  const brief: RouteStep = { id: 'brief', kind: 'brief', label: `Brief do orquestrador (${orch.name})`, scope: 'project', dependsOn: [], enabled: true, params: {},
    retry: { max: 2, backoffMs: 1500 }, timeoutSec: 900, bindings: [{ type: 'harness', harness: orch.harness ?? 'auto', model: orch.model || undefined }] };
  return [brief, ...steps.map((s) => (s.dependsOn.length === 0 ? { ...s, dependsOn: ['brief'] } : s))];
}
export const projectDirOf = (s: Settings, id: string) => path.join(projectsDir(s), id);

export function listProjects(s: Settings): Array<Pick<Project, 'id' | 'name' | 'videoType' | 'createdAt' | 'foldId' | 'channelId'>> {
  const dir = projectsDir(s);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).flatMap((id) => {
    try {
      const p = JSON.parse(fs.readFileSync(path.join(dir, id, 'project.json'), 'utf8')) as Partial<Project>;
      /* pastas de outro programa (ou project.json de outro esquema) não são projetos do FilmForge:
         sem id/nome, a linha não serve para nada e só polui a lista */
      if (!p?.id && !p?.name) return [];
      return [{ id: p.id || id, name: p.name || id, videoType: p.videoType as Project['videoType'], createdAt: p.createdAt ?? '', foldId: p.foldId, channelId: p.channelId }];
    } catch { return []; }
  }).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export function loadProject(s: Settings, id: string): Project {
  return toAbs(JSON.parse(fs.readFileSync(path.join(projectDirOf(s, id), 'project.json'), 'utf8')) as Project, projectDirOf(s, id));
}

export interface NewProjectInput {
  /** ➕ Parte N: id do projeto anterior — o projeto novo herda as definições dele e copia retratos, cenários e objetos */
  nextPartOf?: string;
  name: string; idea: string; videoType: VideoTypeId; aspect?: Aspect; targetDurationSec?: number;
  language?: string; routeId?: string; quality?: Project['quality']; profile?: Profile | 'default';
  typeId?: string; skillId?: string; presentation?: 'generated' | 'mixed'; mediaSources?: StockSource[]; thumbnailTemplate?: string;
  scriptStyle?: string; videoStyle?: string; visualStyle?: string;
  musicStyle?: string;
  musicMode?: 'instrumental' | 'song';
  waveform?: import('../shared/types').WaveformStyle;
  waveformColor?: string;
  /** coletânea: um loop diferente para cada música (uma cena por faixa) em vez do mesmo loop para todas */
  perTrackLoop?: boolean;
  musicMinMin?: number; musicMaxMin?: number; musicTrackSec?: number;
  maxProductionMin?: number; sceneConcurrency?: number;
  orchestratorId?: string; workerIds?: string[];
  /** plugins (formato Claude) aplicados ao projeto */
  plugins?: string[];
  /** estilo escolhido nos plugins de estilos (pluginId → styleId) */
  pluginStyles?: Record<string, string>;
  /** voz da narração deste projeto (vence a da rota) */
  narrationVoice?: { refAudio?: string; apiVoice?: string };
  /** enviar ao YouTube ao terminar (etapa de publicação acrescentada à rota) */
  autoUpload?: { account?: string; visibility?: 'UNLISTED' | 'PRIVATE' | 'PUBLIC' };
  /** publicar em VARIAS redes ao terminar (canais/perfis da aba Canais; os perfis ligados entram junto) */
  publishTargets?: string[];
  publishVisibility?: 'UNLISTED' | 'PRIVATE' | 'PUBLIC';
  /** música do projeto: um ARQUIVO de áudio (trilha) ou uma PASTA (coletânea) */
  musicSource?: string;
  /** trecho da música (arquivo): início/fim em s ou "m:ss" — o vídeo herda a duração */
  musicSegment?: { start?: number | string; end?: number | string };
  /** clip de venda de produto (o arquivo é copiado para assets/product do projeto) */
  productClip?: import('../shared/types').ProductClip;
  /** configuração de projeto salva (biblioteca): aplicada ao criar; senha abre as chaves cifradas */
  configId?: string; configPassword?: string;
  /** avatar reativo: pasta com avatar_<pose>.png (ou uma imagem só) */
  avatarDir?: string;
  /** cortes de live: quantidade de clipes (1–10) */
  clipCount?: number;
  /** conta (Automações) do Antigravity para este projeto */
  agyAccount?: string;
  /** conta (Automações) do Google Flow para este projeto */
  flowAccount?: string;
  /** canal (aba Canais) de destino deste vídeo; vazio = pergunta na hora de publicar */
  channelId?: string;
  /** perfil de executores (id de um perfil padrão ou do usuário) */
  executorProfile?: string;
  /** executores escolhidos só para este projeto (janela "Provedores"); vencem o perfil */
  executorChains?: ExecutorProfile['chains'];
  /** executor por etapa (id da etapa → harness/modelo): vence o perfil e as categorias */
  executorSteps?: Record<string, Binding>;
  /** reservas de harness deste projeto (vencem as da rota e as das Configurações); vazio = padrão */
  harnessFallback?: HarnessId[];
  /** vídeo livre em 2D (Canvas + plugins) ou 3D (Three.js); indefinido = 2D, ou 3D se a ideia pede */
  freeEngine?: '2d' | '3d';
  /** divulgação contínua (11/2026) + perfil exato do gerador (catálogo XLIV) + contrato de prompt */
  disclosure?: import('../shared/types').Disclosure;
  generator_profile?: import('../shared/types').GeneratorProfile;
  prompt_format?: import('../shared/types').PromptFormat;
  /** marca d'água / texto de marca já no projeto novo (o editor continua podendo mudar) */
  watermark?: Watermark;
  /** sem reserva neste projeto (true/false vence as Configurações; indefinido = padrão) */
  noFallback?: boolean;
  /** elenco: personagem → voz (skills com várias vozes) */
  cast?: CastMember[];
  /** dobra de nicho usada por este projeto (id em library/folds) */
  foldId?: string;
  /** estrutura de título da referência + título escolhido nas sugestões */
  titleModel?: Project['titleModel'];
  /** legendas da fala (ausente = padrão das Configurações, que é 'off') */
  subtitles?: Project['subtitles'];
  /** fonte da legenda escolhida no Novo projeto (ausente = a padrão do tipo) */
  subtitleFont?: string;
  /** tipo/estilo da legenda escolhido no Novo projeto (ausente = o do canal/skill) */
  subtitleKind?: SubtitleStyle['kind'];
  /** posição da legenda escolhida no Novo projeto (ausente = embaixo) */
  subtitlePosition?: SubtitleStyle['position'];
  /** narrar todas as cenas antes dos clipes (ausente = padrão das Configurações) */
  audioFirst?: boolean;
  /** trilha sonora por código (vence a da rota) */
  codeMusic?: boolean;
  musicOff?: boolean; nameCards?: boolean; dramaSfx?: boolean;
  /** cenas de ação no pi-H3 DWD 4 passos no lugar do 10Eros */
  fightPiH3?: boolean;
  /** folha de personagem em 2 imagens (close do rosto + corpo 3/4 com rosto borrado) — marcada no Novo projeto */
  faceSheets?: boolean;
  /** criar storyboard depois do plano de cenas; approval = pausar até o usuário aprovar */
  storyboard?: { enabled?: boolean; approval?: boolean; sketches?: { mode?: 'sketch' | 'frame' | 'both'; count?: number } };
  /** itens da biblioteca (personagens, cenários, objetos — ids) */
  characterIds?: string[];
  /** variação de cada personagem neste projeto (id → rótulo/id da variação) */
  characterVariants?: Record<string, string>;
  /** episódio de uma série importada (Biblioteca → Histórias) */
  series?: Project['series'];
  /** estilo extraído de uma imagem de referência */
  styleRef?: Project['styleRef'];
  /** fala gerada pelo MiniMax H3 no próprio vídeo */
  h3Speech?: boolean;
  /** dublagem (TTS + lábios no H3, padrão) ou clonagem (voz gerada pelo H3) */
  h3SpeechMode?: 'dub' | 'clone' | 'internal';
  /** várias skills com percentual (a 1ª é a principal e deve ser a skillId) */
  skillMix?: Array<{ skillId: string; pct: number }>;
  skillMixMode?: import('../shared/types').SkillMixMode;
  /** paleta do vídeo e da thumbnail escolhida no Novo projeto */
  palette?: Project['palette'];
}

/** Coletânea: mínimo/máximo em minutos (1–240) e faixa de 60–300 s; a duração alvo fica no meio. */
export function compilationFields(i: { musicMinMin?: number; musicMaxMin?: number; musicTrackSec?: number }): { musicMinMin?: number; musicMaxMin?: number; musicTrackSec?: number } {
  const n = (v: unknown) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : undefined);
  let min = n(i.musicMinMin), max = n(i.musicMaxMin);
  if (min === undefined && max === undefined) return { musicTrackSec: n(i.musicTrackSec) ? Math.round(Math.min(300, Math.max(60, n(i.musicTrackSec)!))) : undefined };
  min = Math.min(240, Math.max(1, min ?? max!)); max = Math.min(240, Math.max(min, max ?? min));
  return { musicMinMin: Math.round(min * 10) / 10, musicMaxMin: Math.round(max * 10) / 10, musicTrackSec: n(i.musicTrackSec) ? Math.round(Math.min(300, Math.max(60, n(i.musicTrackSec)!))) : undefined };
}

/** Interface/IPC: skill e rota são obrigatórias (o usuário sempre escolhe). */
export function assertSkillAndRoute(i: Pick<NewProjectInput, 'skillId' | 'routeId'>): void {
  if (!i.skillId) throw new Error('Escolha uma skill (tipo de vídeo).');
  if (!i.routeId) throw new Error('Escolha uma rota.');
}

/** Uma rota "de cenas" tem a etapa scene_plan; a rota de vídeo livre tem só a etapa free. */
const routeHasKind = (r: Route | undefined, kind: string) => !!r?.steps?.some((st) => st.enabled && st.kind === kind);

/**
 * Mantém skill e rota coerentes. Bug clássico: escolher uma skill que pede cenas
 * (ex.: "Explicativo por código") e uma rota de vídeo livre (só `free`) → o projeto
 * nasce sem scene_plan, sem scenes.json e sem cenas no editor. Aqui a rota é trocada
 * pela rota da própria skill (ou pela rota padrão da aparência).
 */
function reconcileRoute(s: Settings, skill: Skill | undefined, route: Route, appearance: VideoTypeId): Route {
  if (!skill) return route;
  if (skill.freeform) return routeHasKind(route, 'free') ? route : (getAnyRoute(s, 'video-livre') ?? route);
  if (routeHasKind(route, 'scene_plan')) return route;
  /* rota de kit com motor próprio: o filme inteiro sai do motor do kit (não há cenas para planejar) */
  /* rotas cujo vídeo sai inteiro de uma ferramenta (kit com motor próprio, clone de vídeo com o Viggle): não há cenas para planejar —
     antes o clone do Viggle era trocado pela rota padrão do tipo (shorts) e o vídeo saía genérico */
  if (route.steps.some((st) => st.enabled && st.bindings.some((b) => b.type === 'builtin' && (b.tool === 'kit-film' || b.tool === 'viggle-remake' || b.tool === 'guru-motion' || b.tool === 'h3-character-swap' || b.tool === 'guru-motion-frames')))) return route;
  const candidates = [skill.routeId, getVideoType(appearance)?.defaultRoute].filter((x): x is string => !!x);
  for (const id of candidates) {
    const candidate = getAnyRoute(s, id);
    if (candidate && routeHasKind(candidate, 'scene_plan')) return candidate;
  }
  return route;
}

/** Copia o clip de venda para <projeto>/assets/product e normaliza posição/link (usado na criação e no editor). */
export function copyProductClip(projectDir: string, c: import('../shared/types').ProductClip): import('../shared/types').ProductClip {
  if (!fs.existsSync(c.file)) throw new Error(`clip de venda não encontrado: ${c.file}`);
  if (!/\.(mp4|mov|mkv|webm|m4v|avi)$/i.test(c.file)) throw new Error('clip de venda: use um vídeo (mp4, mov, mkv, webm, m4v ou avi)');
  const d = path.join(projectDir, 'assets', 'product');
  fs.mkdirSync(d, { recursive: true });
  const dest = path.join(d, 'product-clip' + path.extname(c.file).toLowerCase());
  if (path.resolve(dest) !== path.resolve(c.file)) fs.copyFileSync(c.file, dest);
  const pos = c.position === 'start' || c.position === 'middle' || c.position === 'end' ? c.position : Math.max(0, Number(c.position) || 0);
  const link = c.link?.trim();
  return { file: dest, position: pos, name: c.name?.trim() || undefined, link: link && /^https?:\/\//i.test(link) ? link : link ? `https://${link}` : undefined,
    cta: c.cta?.trim() || undefined, volume: c.volume && c.volume > 0 ? Math.min(2, c.volume) : undefined };
}

export function createProject(s: Settings, input: NewProjectInput): Project {
  const ctype = input.typeId ? getType(s, input.typeId) : undefined;
  if (input.typeId && !ctype) throw new Error(`Tipo de vídeo "${input.typeId}" não existe`);
  const skillId = input.skillId ?? ctype?.skillId;
  const skill = skillId ? getSkill(s, skillId) : undefined;
  if (skillId && !skill) throw new Error(`Skill "${skillId}" não existe`);
  const appearance = (input.videoType && input.videoType !== 'custom' ? input.videoType : ctype?.appearance ?? skill?.appearance ?? input.videoType) as VideoTypeId;
  const vt = getVideoType(appearance) ?? getVideoType('custom')!;
  const routeId = input.routeId ?? ctype?.routeId ?? skill?.routeId ?? vt.defaultRoute;
  const routeBase = getAnyRoute(s, routeId);
  if (!routeBase) throw new Error(`Rota "${routeId}" não existe`);
  let route = reconcileRoute(s, skill, routeBase, appearance);
  const orch = input.orchestratorId ? getAgent(s, input.orchestratorId) : undefined;
  if (input.orchestratorId && (!orch || orch.role !== 'orchestrator')) throw new Error(`Orquestrador "${input.orchestratorId}" não existe`);
  const workers = (input.workerIds ?? []).map((id) => { const a = getAgent(s, id); if (!a || a.role !== 'worker') throw new Error(`Obreiro "${id}" não existe`); return a; });
  if (orch) route = { ...route, steps: withOrchestrator(route.steps, orch) };
  if (input.profile && input.profile !== 'default') route = applyProfile(route, input.profile);
  /* perfil de executores: quem executa cada categoria (a rota continua dizendo o que fazer) */
  const prof = input.executorProfile ? allProfiles(s.executorProfiles).find((x) => x.id === input.executorProfile) : undefined;
  if (input.executorProfile && !prof) throw new Error(`Perfil de executores "${input.executorProfile}" não existe`);
  if (prof) route = applyExecutorProfile(route, prof);
  if (input.executorChains && Object.values(input.executorChains).some((c) => c?.length)) route = applyExecutorProfile(route, { id: 'projeto', name: 'Só neste projeto', chains: input.executorChains }, true);
  /* LLM indicada pelos plugins do projeto (ex.: Claude Opus em cenas por código): vai à frente da cadeia
     dessas etapas; os executores da rota ficam de reserva. Escolha explícita por etapa (abaixo) vence. */
  /* plugins da skill (ex.: skill importada de um SKILL.md) + os escolhidos no formulário */
  const allPlugins = [...new Set([...(skill?.plugins ?? []), ...(input.plugins ?? [])].filter((x) => typeof x === 'string' && x.trim()))];
  const recs = pluginRecommendations(s, allPlugins);
  if (recs.size) {
    route = { ...route, steps: route.steps.map((st) => {
      const rec = recs.get(st.kind)?.filter((b) => b.type !== 'harness' || b.harness === 'auto' || !!s.harnesses[b.harness]);
      if (!rec?.length || profileSkips(st) || input.executorSteps?.[st.id]) return st;
      const key = (b: Binding) => JSON.stringify(b);
      return { ...st, bindings: [...rec.map((b) => JSON.parse(JSON.stringify(b)) as Binding), ...st.bindings.filter((b) => !rec.some((r) => key(r) === key(b)))] };
    }) };
  }
  if (input.executorSteps && Object.keys(input.executorSteps).length) route = applyStepBindings(route, input.executorSteps);
  route = applyQuality(route, input.quality ?? 'standard');
  const fb = (input.harnessFallback ?? []).filter((x, i, a) => !!s.harnesses[x] && a.indexOf(x) === i);
  if (fb.length) route = { ...route, harnessFallback: fb };
  if (typeof input.noFallback === 'boolean') route = { ...route, noFallback: input.noFallback };
  /* varias redes: uma etapa "publish" que envia para cada canal/perfil escolhido (e os ligados a eles) */
  const targets = [...new Set((input.publishTargets ?? []).map((x) => String(x).trim()).filter(Boolean))];
  if (targets.length && !route.steps.some((st) => st.kind === 'publish')) {
    const after = route.steps.filter((st) => st.enabled && ['edit', 'metadata', 'thumbnail', 'review'].includes(st.kind) && st.scope === 'project').map((st) => st.id);
    route = { ...route, steps: [...route.steps, { id: 'publish', kind: 'publish', label: `Publicar nas redes (${targets.length} destino${targets.length > 1 ? 's' : ''})`, scope: 'project', dependsOn: after, enabled: true, optional: true, onFail: 'skip',
      params: { targets, visibility: input.publishVisibility ?? 'UNLISTED' }, retry: { max: 1, backoffMs: 5000 }, timeoutSec: 3600 * Math.max(1, targets.length), bindings: [{ type: 'builtin', tool: 'social-publish' }] }] };
  }
  else if (input.autoUpload && !route.steps.some((st) => st.bindings.some((b) => b.type === 'builtin' && b.tool === 'youtube-upload'))) {
    const after = route.steps.filter((st) => st.enabled && ['edit', 'metadata', 'thumbnail', 'review'].includes(st.kind) && st.scope === 'project').map((st) => st.id);
    route = { ...route, steps: [...route.steps, { id: 'publish', kind: 'publish', label: 'Enviar ao YouTube (não listado)', scope: 'project', dependsOn: after, enabled: true, optional: true, onFail: 'skip',
      params: { account: input.autoUpload.account, visibility: input.autoUpload.visibility ?? 'UNLISTED' }, retry: { max: 1, backoffMs: 5000 }, timeoutSec: 3600, bindings: [{ type: 'builtin', tool: 'youtube-upload' }] }] };
  }
  /* campos de música só valem em rotas de música (o formulário sempre envia musicMode) */
  const musicRoute = route.steps.some((st) => st.enabled && st.bindings.some((b) => b.type === 'builtin' && (b.tool === 'clip-musical' || b.tool === 'lyric-song')));
  const clipRoute = route.steps.some((st) => st.enabled && st.bindings.some((b) => b.type === 'builtin' && b.tool === 'clip-musical'));
  if (clipRoute && input.perTrackLoop !== undefined) route = { ...route, steps: route.steps.map((st) => (st.bindings.some((b) => b.type === 'builtin' && b.tool === 'clip-musical') ? { ...st, params: { ...st.params, perTrackLoop: !!input.perTrackLoop } } : st)) };
  const cast = (input.cast ?? []).map((m) => ({ speaker: String(m.speaker ?? '').trim(), refAudio: m.refAudio?.trim() || undefined, voice: m.voice?.trim() || undefined, description: m.description?.trim() || undefined })).filter((m) => m.speaker);
  const fold = input.foldId ? getFold(s, input.foldId) : undefined;
  if (input.foldId && !fold) throw new Error(`Dobra de nicho "${input.foldId}" não existe`);
  const slug = input.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32) || 'video';
  const id = `${slug}-${crypto.randomBytes(3).toString('hex')}`;
  const project: Project = {
    id, name: input.name, idea: input.idea, videoType: vt.id,
    aspect: input.aspect ?? ctype?.aspect ?? skill?.aspect ?? vt.defaultAspect, targetDurationSec: input.targetDurationSec ?? ctype?.durationSec ?? skill?.durationSec ?? vt.defaultDurationSec,
    language: input.language ?? ctype?.language ?? skill?.language ?? 'pt-BR', routeId: route.id, route, quality: input.quality ?? 'standard',
    memories: [...s.memories], scenes: [], createdAt: new Date().toISOString(),
    typeId: ctype?.id, skill: skill ? JSON.parse(JSON.stringify(skill)) : undefined,
    presentation: input.presentation ?? ctype?.presentation ?? skill?.presentation ?? 'generated',
    mediaSources: input.mediaSources ?? ctype?.mediaSources ?? skill?.mediaSources ?? [],
    skillId: skill?.id,
    scriptStyle: input.scriptStyle?.trim() || undefined, videoStyle: composeVideoStyle(input.visualStyle, input.videoStyle),
    visualStyle: visualStyleById(input.visualStyle)?.id,
    musicStyle: musicRoute ? input.musicStyle?.trim() || undefined : undefined,
    musicMode: !musicRoute ? undefined : input.musicMode === 'song' ? 'song' : input.musicMode === 'instrumental' ? 'instrumental' : undefined,
    waveform: musicRoute ? input.waveform : undefined,
    waveformColor: musicRoute && /^#[0-9a-f]{6}$/i.test(input.waveformColor ?? '') ? input.waveformColor : undefined,
    codeMusic: input.codeMusic && !musicRoute ? true : undefined,
    ...(clipRoute ? compilationFields(input) : {}),
    cast: cast.length ? cast : undefined,
    executorProfile: prof?.id,
    channelId: input.channelId?.trim() || undefined,
    publishTargets: targets.length ? targets : undefined,
    storyboard: input.storyboard?.enabled ? { enabled: true, approval: !!input.storyboard.approval,
      ...(input.storyboard.approval && input.storyboard.sketches?.mode ? { sketches: { mode: (['sketch', 'frame', 'both'] as const).includes(input.storyboard.sketches.mode) ? input.storyboard.sketches.mode : 'both', count: Math.max(1, Math.min(4, Math.round(Number(input.storyboard.sketches.count) || 2))) } } : {}) } : undefined,
    series: input.series?.storyId ? { ...input.series, title: String(input.series.title ?? '').slice(0, 120), episode: Math.max(1, Math.round(Number(input.series.episode) || 1)), total: Math.max(1, Math.round(Number(input.series.total) || 1)) } : undefined,
    styleRef: userStyleRef(input.styleRef),
    h3Speech: input.h3Speech ? true : undefined,
    h3SpeechMode: input.h3SpeechMode === 'clone' || input.h3SpeechMode === 'internal' ? input.h3SpeechMode : undefined,
    maxProductionMin: input.maxProductionMin && input.maxProductionMin > 0 ? Math.round(input.maxProductionMin) : undefined,
    sceneConcurrency: input.sceneConcurrency && input.sceneConcurrency > 0 ? Math.min(8, Math.round(input.sceneConcurrency)) : undefined,
    agents: orch || workers.length ? JSON.parse(JSON.stringify({ orchestrator: orch, workers })) : undefined,
    plugins: allPlugins.length ? allPlugins : undefined,
    /* legendas: opção do projeto (padrão: não gerar) — "gravar no vídeo" liga o burn do estilo */
    ...(input.freeEngine === '2d' || input.freeEngine === '3d' ? { freeEngine: input.freeEngine } : {}),
    ...(input.watermark?.enabled && (input.watermark.text?.trim() || input.watermark.image)
      ? { watermark: { enabled: true, text: input.watermark.text?.trim().slice(0, 120) || undefined, image: input.watermark.image || undefined,
        position: (['tl', 'tr', 'bl', 'br', 'center'] as const).includes(input.watermark.position) ? input.watermark.position : 'br',
        opacity: Math.max(0.05, Math.min(1, Number(input.watermark.opacity) || 0.6)), size: Math.max(4, Math.min(60, Number(input.watermark.size) || 12)) } }
      : {}),
    /* divulgação contínua: padrão do app quando o projeto publica (diretrizes 11/2026) */
    disclosure: input.disclosure ? {
      label: String(input.disclosure.label || DEFAULT_DISCLOSURE.label).slice(0, 160),
      position_sec: Math.max(0, Math.min(2, Number(input.disclosure.position_sec ?? DEFAULT_DISCLOSURE.position_sec))),
      visible_whole: input.disclosure.visible_whole !== false,
      platform_tool: input.disclosure.platform_tool !== false,
      ai_label: input.disclosure.ai_label !== false,
      music_genai: input.disclosure.music_genai !== false,
    } : { ...DEFAULT_DISCLOSURE },
    generator_profile: input.generator_profile ?? undefined,
    prompt_format: input.prompt_format ?? undefined,
    subtitles: ['off', 'srt', 'burn'].includes(String(input.subtitles)) ? input.subtitles : (s.defaults?.subtitles ?? 'off'),
    subtitleStyle: { ...DEFAULT_SUBTITLES, burn: (input.subtitles ?? s.defaults?.subtitles) === 'burn',
      ...(subtitleFontName(input.subtitleFont) ? { font: subtitleFontName(input.subtitleFont) } : {}),
      ...(input.subtitleKind ? { kind: input.subtitleKind, box: input.subtitleKind === 'box' } : {}),
      ...(['bottom', 'middle', 'top', 'instagram'].includes(String(input.subtitlePosition)) ? { position: input.subtitlePosition } : {}) },
    audioFirst: typeof input.audioFirst === 'boolean' ? input.audioFirst : undefined,
    musicOff: input.musicOff ? true : undefined,
    nameCards: typeof input.nameCards === 'boolean' ? (input.nameCards || undefined) : (skill?.nameCards || undefined),
    fightPiH3: input.fightPiH3 || undefined,
    dramaSfx: typeof input.dramaSfx === 'boolean' ? (input.dramaSfx || undefined) : (skill?.dramaSfx || undefined),
    /* acabamento padrão da skill (ex.: lutas épicas a 48 fps) */
    wan2gpPost: (skill as { wan2gpPost?: Project['wan2gpPost'] } | undefined)?.wan2gpPost ? { ...(skill as unknown as { wan2gpPost: NonNullable<Project['wan2gpPost']> }).wan2gpPost } : undefined,
    /* SEMPRE rosto em close + corpo 3/4 para personagens (pedido do usuário, 29/12); só desliga se o projeto ou a skill disser false */
    faceSheets: typeof input.faceSheets === 'boolean' ? (input.faceSheets || undefined) : (skill?.faceSheets === false ? undefined : true),
    thumbnailTemplate: input.thumbnailTemplate ?? (input.channelId ? (s.channels ?? []).find((c) => c.id === input.channelId?.trim())?.thumbnailTemplate : undefined) ?? skill?.thumbnailTemplate,
    pluginStyles: input.pluginStyles && Object.keys(input.pluginStyles).length ? { ...input.pluginStyles } : undefined,
    agyAccount: input.agyAccount?.trim() || undefined,
    flowAccount: input.flowAccount?.trim() || undefined,
    narrationVoice: input.narrationVoice?.refAudio || input.narrationVoice?.apiVoice ? { refAudio: input.narrationVoice.refAudio || undefined, apiVoice: input.narrationVoice.apiVoice || undefined } : undefined,
    foldId: fold?.id,
    titleModel: input.titleModel?.pattern || input.titleModel?.chosen ? { source: String(input.titleModel.source ?? '').slice(0, 200), pattern: String(input.titleModel.pattern ?? '').slice(0, 1200),
      chosen: input.titleModel.chosen?.trim().slice(0, 140) || undefined, thumbText: input.titleModel.thumbText?.trim().slice(0, 40) || undefined } : undefined,
    fold: fold ? { id: fold.id, name: fold.name, channel: fold.channel, angle: fold.angle } : undefined,
    production: { totalMs: 0, runs: [] },
  };
  if (project.musicMinMin && project.musicMaxMin) project.targetDurationSec = Math.round(((project.musicMinMin + project.musicMaxMin) / 2) * 60);
  /* DNA do formato (skill de canal clonado) + identidade do canal de destino: legenda e duração de cena saem dos números */
  const fdna = skill?.formatDna;
  const destCh = project.channelId ? (s.channels ?? []).find((c) => c.id === project.channelId) : undefined;
  /* paleta do Novo projeto (vence a do canal): cores recalculadas (papéis, contraste) */
  const pv = normalizePalette(input.palette?.video), pt = normalizePalette(input.palette?.thumbnail);
  if (pv || pt) project.palette = { video: pv, thumbnail: pt };
  const ident = pv ? { palettes: { video: pv }, typography: destCh?.identity?.typography } : destCh?.identity;
  if (project.subtitleStyle && (fdna || ident)) project.subtitleStyle = dnaSubtitleStyle(project.subtitleStyle, fdna, ident);
  if (!project.sceneSec && dnaSceneSec(fdna)) project.sceneSec = dnaSceneSec(fdna);
  /* várias skills com percentual: a principal é a skill do projeto; as outras ficam congeladas no projeto */
  if (skill && (input.skillMix?.length ?? 0) >= 2) {
    const items = normalizeMix(input.skillMix!, skill.id);
    const others = items.slice(1).map((m) => getSkill(s, m.skillId)).filter((k): k is Skill => !!k);
    if (others.length) {
      const all = [skill, ...others];
      const kinds = routeSceneKinds(project);
      const warnings = others.map((k) => { const want = getVideoType(k.appearance ?? 'custom')?.sceneKind; return want && kinds.size && !kinds.has(want) ? `a rota "${route.name}" não produz cenas "${want}" (usadas por "${k.name}") — elas viram o tipo que a rota produz` : ''; }).filter(Boolean);
      project.skillMix = { items: items.filter((m) => all.some((k) => k.id === m.skillId)).map((m) => ({ ...m, name: all.find((k) => k.id === m.skillId)!.name })), mode: input.skillMixMode === 'interleave' || input.skillMixMode === 'best' ? input.skillMixMode : 'blocks', warnings: warnings.length ? warnings : undefined };
      project.skillMixSkills = others.map((k) => JSON.parse(JSON.stringify(k)) as Skill);
    }
  }
  const dir = projectDirOf(s, id);
  fs.mkdirSync(dir, { recursive: true });
  /* skill de KIT importado: a biblioteca do kit (imagens, exemplos) vai para <projeto>/kit/ (as cenas por código usam ../../../kit/...) */
  if (skill?.kitId) try { copyKitIntoProject(s, skill.kitId, dir); } catch { /* kit apagado: a skill segue só com as regras */ }
  /* personagens da biblioteca: folha como foto de personagem, elenco, bíblia e cópia congelada */
  if (input.characterIds?.length) applyCharacters(s, project, dir, input.characterIds, input.characterVariants ?? {});
  /* estilo de uma imagem: a imagem vai junto como referência e a paleta medida vira a do vídeo (se o usuário não escolheu outra) */
  if (project.styleRef?.file && fs.existsSync(project.styleRef.file)) {
    const ud = path.join(dir, 'assets', 'user');
    fs.mkdirSync(ud, { recursive: true });
    const rel = `style-reference${path.extname(project.styleRef.file).toLowerCase()}`;
    fs.copyFileSync(project.styleRef.file, path.join(ud, rel));
    project.styleRef = { ...project.styleRef, file: path.join(ud, rel) };
    project.attachments = [...(project.attachments ?? []), { file: rel, kind: 'image', use: 'reference', note: `Imagem de referência do ESTILO (copie só o estilo: ${project.styleRef.stylePrompt.slice(0, 200)})` }];
  }
  if (project.styleRef?.palette?.length && !project.palette?.video) {
    const pv = normalizePalette({ extra: project.styleRef.palette } as never) ?? normalizePalette(project.styleRef.palette as never);
    if (pv) project.palette = { ...(project.palette ?? {}), video: pv };
  }
  /* clip de venda: copiado para dentro do projeto (portátil) */
  if (input.productClip?.file) project.productClip = copyProductClip(dir, input.productClip);
  if (Number(input.clipCount) > 1) project.clipCount = Math.min(input.skillId === 'shorts-de-video-longo' ? 30 : 10, Math.round(Number(input.clipCount)));
  fs.writeFileSync(path.join(dir, 'project.json'), JSON.stringify(toRel(project, dir), null, 2));
  return project;
}
