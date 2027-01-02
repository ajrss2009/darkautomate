import { httpFetch } from './http';
import { reframeVertical } from './reframe';
import { normalizeShots } from './h3-ref2v';
import { BUILTIN_AGENTS } from './agents-builtin';
import { detectBins, probeBins, run } from './ffmpeg';
import * as ff from './ffmpeg';
import * as canvasDir from './canvas-director';
import { NS_SKILLS, refTrimPoint } from './ns-builtin';
import * as soundtrack from './soundtrack';
import * as attachments from './attachments';
/** fetch do Chromium: certificados do Windows + proxy/PAC (ver http.ts) */
const fetch = httpFetch();

/** skill padrão dos projetos novos quando o usuário não escolheu outra */
const DEFAULT_NEW_SKILL = 'quadrinho-video-dialogos';
import { app, BrowserWindow, clipboard, dialog, ipcMain, Menu, net, protocol, safeStorage, session, shell } from 'electron';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { remapDrives } from './relpaths';
import { pathToFileURL } from 'node:url';
import type { Binding, ChannelPlatform, EngineEvent, HarnessId, Project, Route, Settings, HarnessBinding, TelegramConfig } from '../shared/types';
import * as myChannels from './channels';
import * as myChannelPub from './channel-publish';
import { TelegramBot, type AgentDeps, type StatusMsg, type TgRow } from './telegram';
import { assistantReply, assistantTurn, forgetMemory, listMemories, readHistory, saveMemory } from './assistant';
import { REMIX_SKILL, agentInstructions, editPatch, matchProject, milestoneCrossed, projectStatus, statusCaption } from './tg-agent';
import { generateBrand as generateChannelBrand, renderBrandFiles, type BrandInput } from './channel-brand';
import { CHANNEL_TYPES, THUMB_STYLES, channelType, parseChannelLink, recreateNote } from './channel-setup';
import { analyticsLine, analyzeChannel } from './channel-analytics';
import { channelProductsContext, enginesFromRoute, estimateCost, mergeChannelProducts, normalizeProducts, patchChannelProducts, productsPrompt, projectCost, type CostInput, type CostRates } from './clone-business';
import { dnaSceneSec } from './channel-dna';
import { applyPicks, planHash, readStoryboard, storyboardImageHtml, writePick, writeStoryboard } from './project-storyboard';
import { deleteStory, episodeProject, getStory, importStory, listStories, saveStory } from './story-import';
import { parseScript, scriptScenes, scriptSummary } from './script-import';
import { measurePalette, normalizeStyleRef, styleRequest } from './style-ref';
import { describeImage } from './vision';
import * as characters from './characters';
import { autoCast } from './cast';
import type { LibraryCharacter, LibraryEntity, Story } from '../shared/types';
import { SOCIAL_SITES, findSocial, isSocialPlatform, listProfile, netscapeCookies, searchSocial, type SocialPlatform } from './social-search';
import { cookieArgs, downloadVideo, ensureYtDlp, setCookieProvider } from './youtube';
import { bindingLabel } from '../shared/types';
import { runRoute } from './engine';
import { createExecutors, uploadProjectToYouTube } from './executors';
import { communityPostStale, generateCommunityPost, readCommunityPost } from './community-post';
import { Wan2gpClient, wan2gpKind } from './wan2gp';
import { ensureWanServer, setWanDirector, showrunnerUp, wanServer } from './showrunner';
import { ensureFirstFrame, recordRun } from './production';
import * as lib from './library';
import * as cloneEng from './clone-engine';
import { buildCatalog } from './catalog';
import { detectHarnessAsync, listHarnessModels, runHarness } from './harness';
import { spawn, spawnSync } from 'node:child_process';
import * as prov from './providers';
import { testSource } from './stock';
import { SCENE_SCHEME, registerSceneProtocol, renderHtml, snapHtml, kitHost, renderKitFrames } from './render';
import { ensureLinkCapture as captureLink } from './webcapture';
import { detectKit, ensureLibrary, kitPreview, previewFile, projectKit } from './kit';
import { kitRerender } from './kit-exec';
import { generateSkillFromDoc, type SkillDocInput } from './skilldoc';
import { TOOL_SPECS } from './tools';
import { exportPluginFile, exportPluginsPack, importPluginsPack, installPluginUrl, listPlugins, pluginPrompt, pluginsRoot, removePlugin, seedBundledPlugins, setAppPluginsDir, adoptPlugins } from './plugins';
import { generateSkillFromPlugin, installPluginAny, installPluginAssets, type PluginSkillInput } from './plugin-skill';
import { validateGeneratorProfile, compileGeneratorPrompt } from './generator-profile';
import { disclosureGate } from './disclosure';
import { isCodeCharacter, normalizeRig, rigPreviewHtml } from './rig';
import { drawnByCode, generateRig, makeThumb, makeMissingThumbs, type RigGenInput } from './rig-gen';
import { MCP_TOOLS, createMcpServer, mcpClientConfig, mcpSetupConfigs, runMcpHttp, runMcpStdio } from './mcp';
import { DEFAULT_HARNESSES, codexArgs } from './harness';
import { isHttpHarness, resolveHarnessCommand } from './harness';
import { ensureWhisper, whisperVenvPython, whisperLegacyVenvPython } from './whisper-install';
import { transcribe } from './whisper';
import { ComfyClient } from './comfyui';
import { ROUTES, VIDEO_TYPES } from './presets';
import { CATEGORY_OF, allProfiles, downstreamSteps, profileSkips } from '../shared/profiles';
import * as auto from './automations';
import { youtubeBrandChannel, youtubeCreateChannel } from './youtube-upload';
import { routeUsability } from './usability';
import { autoMapWorkflow, guessWorkflowKind, importComfyWorkflow, removeUserWorkflow, type WorkflowKind } from './workflow-import';
import { generateSkillFromVideos, type SkillGenInput } from './skillgen';
import { closeBrowser, flowCredits, flowDiagnose, flowGenerate } from './flow';
import { DEFAULT_FISH_PROVIDER, DEFAULT_GTTS_PROVIDER, DEFAULT_SNAPGEN_PROVIDER, assertSkillAndRoute, copyProductClip, createProject, defaultSettings, listProjects, projectDirOf, projectsDir, type NewProjectInput } from './settings';
import * as ops from './ops';
import * as sbGuides from './storyboard-guides';
import { APP_NAME } from '../shared/brand';
import * as tle from './timeline-edit';
import { exportForEditor } from './nle-export';
import { writePublishKit } from './publish-kit';
import { sceneSeconds as sceneSecondsOf } from './timeline';
import { autoFrameTime, bestFrameTime, grabFrame, projectThumbDesign, renderThumb, thumbSize, thumbText } from './thumb-render';
import type { ThumbDesign } from '../shared/thumbdesign';
import { LANGUAGE_KINDS, extractJson, fitSceneSfx, llmJson, rewriteScenes, translateProject } from './editor';
import * as sfx from './sfx';
import { STOCK_SOURCES } from '../shared/stock-sources';
import { auditLibrary } from './audit';
import { findOutliers, type FinderQuery } from './finder';
import { analyzeGaps, cachedCollection, collectFrontier, depthPlan, gapToProjectInput, listFrontiers, loadGaps, makeFrontier, researchRoot, saveCachedCollection, saveResearch, type Frontier, type Gap } from './research';
import { closeDb, getDb, listProjectsIndexed, openDb, recordQuiet, setProjectCostProvider, syncRecordsQuiet } from './db';
import { preferStyleBindings, prepareThumbRef, thumbStyleImage } from './thumb-ref';
import { fileResponse } from './media-range';
import { finishedEpisodes } from './episodes';
import { loadKitSounds } from './kit-import';
import { insightsToHtml, insightsToText, readFavoriteChannels, removeFavoriteChannels, reportBaseName, reportsDir, toggleFavoriteChannel, type FavoriteChannel, type InsightMeta } from './research-report';
import { h3Options, scanH3Loras } from './h3accel';
import { h3StyleLoras } from '../shared/h3-loras';
import { exportComfyWorkflows } from './comfy-export';
import { scanSpecialModels } from './wan2gp-special';
import { CATEGORY_LABEL, mergeWan2gpModels, scanWan2gpCatalog } from './wan2gp-catalog';
import { AUDIO_EXT, buildCompilation } from './music-compilation';
import { analyzeBeats, cutMusicSegment, parseClock } from './beat-grid';
import { importAvatarPoses } from './avatar-poses';
import { configProjectFields, deleteProjectConfig, exportAppSettings, exportProjectConfig, importAppSettings, listProjectConfigs, mergeConfigProviders, readProjectConfig, saveProjectConfig, type ProjectConfig } from './config-backup';
import { wizardAnalyze, wizardSave, type WizardAnalyzeInput } from './skill-wizard-main';
import type { SkillWizardState } from '../shared/skill-wizard';
import { cloneChannel, clonePlatform, cloneStore, listChannelClones, listPendingClones, type ChannelCloneInput, type CloneProgress } from './channel-clone';
import { accountOfAgyHome, recordAgyUsage, usageReport } from './usage';
import { setHarnessUsageSink } from './harness';
import { ensureMgAudio, findMgAudio, mgVenvPython, renderCodeMusic, MOODS, MOOD_LABEL } from './codemusic';
import { detectPythonFilm, ensurePythonDeps, pythonOf, runPythonFilm } from './python-film';
import { deriveProject, type DeriveInput } from './derive';
import { voicePreview, type VoicePreviewInput } from './voice-preview';
import { languageName } from './prompts';
import { SERIES_FORMULAS, episodeName, formulaById, nextEpisodeSeries, nextHookOf } from './microdrama-series';
import { NEXT_PART_KEEP, nextPartAssets, nextPartIdea, nextPartName, partNumber, splitNextPartFiles } from '../shared/next-part';
import { BatchRunner, batchPending, framePhaseSteps, readBatchState, writeBatchState, type BatchJob, type BatchState } from './batch';
import { prepareReferences } from './references';
import { importClaudeSkill, type SkillImportInput } from './skill-import';
import { adaptPlugin, removeAdaptation } from './plugin-adapt';
import { applyBypass, bypassTargets, replanScenes } from './replan';
import { modelThumbnail, scoreTitle, suggestTitles, type ThumbModelInput, type TitleSuggestInput } from './youtube-craft';
import type { TitleScoreInput } from './title-score';
import { champions, createAb, listAb, measureAb, patchAb, type CreateAbInput } from './title-ab';
import { buildNiche, listNiches, nicheStructure, nicheVsChannel, readNiche, type NicheBuildInput } from './niche-bench';
import { audioPeaks } from './audio-peaks';
import { createHash } from 'node:crypto';
import { titleStructure } from './youtube-rules';
import { DATA_DIR_NAME, copyProfile, expand, openPortable, relocate, resolveDataRoot, sealPortable, tokenize } from './portable';
import * as memory from './memory-integration';
import { guruQuotaResetAt } from './guru';

/** Barra superior sem menu e sem ícone: só os botões da janela, na cor do tema. */
const overlayFor = (t?: string) => (t === 'light' ? { color: '#f4f5f7', symbolColor: '#111111', height: 34 } : { color: '#000000', symbolColor: '#ffffff', height: 34 });
const bgFor = (t?: string) => (t === 'light' ? '#f4f5f7' : '#000000');
/** ícone da janela: no app empacotado vem do próprio .exe; rodando do código-fonte, do build/icon.png */
const appIcon = () => { const f = path.join(__dirname, '..', '..', 'build', 'icon.png'); return fs.existsSync(f) ? f : undefined; };

/** Reescreve caminhos absolutos dentro de um JSON (projeto movido de pasta). */
function rewritePaths(file: string, from: string, to: string) {
  if (!fs.existsSync(file)) return;
  const walk = (v: unknown): unknown => typeof v === 'string' ? (v.startsWith(from) ? to + v.slice(from.length) : v)
    : Array.isArray(v) ? v.map(walk) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v;
  try { fs.writeFileSync(file, JSON.stringify(walk(JSON.parse(fs.readFileSync(file, 'utf8'))), null, 2)); } catch { /* arquivo inválido: mantém */ }
}

protocol.registerSchemesAsPrivileged([
  { scheme: 'forge-file', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
  /* cenas por código: origem própria para que <script type="module"> e import map funcionem (file:// bloqueia módulos) */
  SCENE_SCHEME,
]);

let win: BrowserWindow | null = null;
/** janela da Vila (interface 3D separada da janela clássica) */
let vilaWin: BrowserWindow | null = null;
let settings: Settings;
const running = new Map<string, AbortController>();
let batch: BatchRunner | null = null;
/** `--run-project <id>`: roda sem janela e imprime os eventos no stdout (automação/CI). */
let headless = false;
let mcpHttp: Awaited<ReturnType<typeof runMcpHttp>> | null = null;

// diag temporário: registra qualquer erro do processo principal em arquivo
const dumpErr = (tag: string, e: unknown) => {
  try { fs.writeFileSync(path.join(process.env.APPDATA ?? '.', 'ff-error.log'), `[${new Date().toISOString()}] ${tag}: ${(e as Error)?.stack ?? String(e)}\n`); } catch { /* ignora */ }
};
process.on('uncaughtException', (e) => dumpErr('uncaught', e));
process.on('unhandledRejection', (e) => dumpErr('rejection', e));

/* nome exibido: Dark Automate. A pasta de dados continua a mesma de sempre (%APPDATA%\filmforge) — mudar o nome do
   produto não pode trocar a pasta, senão as configurações, chaves e projetos "somem". */
app.setName(APP_NAME);
app.setPath('userData', path.join(app.getPath('appData'), 'filmforge'));
/* modo portátil: decidido ANTES do app ficar pronto (userData só pode mudar aqui) */
const normalUserData = app.getPath('userData');
const dataRoot = resolveDataRoot({ packaged: app.isPackaged, execPath: process.execPath });
if (dataRoot) {
  try { fs.mkdirSync(path.join(dataRoot.root, 'appdata'), { recursive: true }); app.setPath('userData', path.join(dataRoot.root, 'appdata')); }
  catch (e) { dumpErr('portable', e); }
}
/* pasta do settings.json: a chave das API keys (.keyring) fica ao lado dele e viaja junto */
const portableAppData = () => app.getPath('userData');
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
const toolsDir = () => (app.isPackaged ? path.join(process.resourcesPath, 'tools') : path.join(app.getAppPath(), 'tools'));
const workflowsDir = () => (app.isPackaged ? path.join(process.resourcesPath, 'workflows') : path.join(app.getAppPath(), 'workflows'));
const bundledPluginsDir = () => (app.isPackaged ? path.join(process.resourcesPath, 'plugins-bundled') : path.join(app.getAppPath(), 'plugins-bundled'));
const voicesDir = () => path.join(settings.workspace, 'voices');
const listVoices = (): Array<{ name: string; path: string }> => {
  try {
    return fs.readdirSync(voicesDir()).filter((f) => /\.(mp3|wav|m4a|flac|ogg)$/i.test(f)).sort((a, b) => a.localeCompare(b))
      .map((name) => ({ name, path: path.join(voicesDir(), name) }));
  } catch { return []; }
};

/* chaves de API: sempre cifradas com a chave guardada ao lado do settings.json (.keyring), em qualquer modo.
   Copiar settings.json + .keyring (ou exportar o perfil) leva as chaves para outro PC. O formato antigo
   ("enc:", preso ao Windows deste PC) ainda é lido e é convertido na próxima gravação. */
/* chave já cifrada não é cifrada de novo: settings antigos tinham "pk1:" dentro de "pk1:" (Fish/Gemini/SnapGen
   mandavam a chave cifrada para a API → HTTP 401 "Invalid token") */
const enc = (s: string) => (!s || s.startsWith('pk1:') ? s : sealPortable(portableAppData(), s));
const dec = (s: string): string => {
  let v = s;
  for (let layer = 0; layer < 4 && v; layer++) {     // desfaz camadas repetidas de cifra (gravações antigas)
    if (v.startsWith('pk1:')) { v = openPortable(portableAppData(), v) ?? ''; continue; }
    if (v.startsWith('enc:')) { try { v = safeStorage.decryptString(Buffer.from(v.slice(4), 'base64')); } catch { return ''; } continue; }
    break;
  }
  return v;
};

/**
 * Primeira execução portátil: traz as configurações e o perfil (skills, rotas, plugins, vozes…)
 * da instalação normal deste PC, para nada se perder ao passar a usar a versão portátil.
 */
function adoptInstalledProfile(def: Settings): void {
  if (!dataRoot || fs.existsSync(settingsFile())) return;
  const oldFile = path.join(normalUserData, 'settings.json');
  if (!fs.existsSync(oldFile)) return;
  try {
    const raw = JSON.parse(fs.readFileSync(oldFile, 'utf8')) as Partial<Settings>;
    const oldWs = raw.workspace || path.join(app.getPath('documents'), 'FilmForge');
    const copied = copyProfile(oldWs, def.workspace);
    const oldPlugins = raw.pluginsDir?.trim();
    /* pasta de plugins válida continua sendo usada: copiar centenas de MB para o perfil portátil seria desperdício */
    const keepPlugins = !!oldPlugins && fs.existsSync(oldPlugins);
    relocate([path.join(def.workspace, 'library'), path.join(def.workspace, 'channels')], oldWs, def.workspace);
    /* projetos podem ser enormes: não são copiados; continuam visíveis na pasta antiga até o usuário mover */
    const oldProjects = raw.projectsDir?.trim() || path.join(oldWs, 'projects');
    const keepProjects = fs.existsSync(oldProjects) && fs.readdirSync(oldProjects).length > 0;
    const next = { ...raw, workspace: def.workspace, pluginsDir: keepPlugins ? oldPlugins : '', projectsDir: keepProjects ? oldProjects : '',
      providers: (raw.providers ?? []).map((p) => ({ ...p, apiKey: dec(p.apiKey) })),
      stock: Object.fromEntries(Object.entries(raw.stock ?? {}).map(([k, v]) => [k, { ...v, apiKey: dec(v?.apiKey ?? '') }])) } as Settings;
    saveSettings(next);
    console.log(`portátil: perfil copiado de ${oldWs} (${copied.join(', ') || 'nada'})`);
  } catch (e) { dumpErr('portable-adopt', e); }
}

/** Pasta de dados movida (outro PC, outra letra de drive): corrige os caminhos gravados em skills/rotas/projetos. */
function relocateIfMoved(s: Settings): void {
  const anchor = path.join(app.getPath('userData'), 'anchor.json');
  let prev: { workspace?: string; projectsDir?: string } = {};
  try { prev = JSON.parse(fs.readFileSync(anchor, 'utf8')); } catch { /* primeira vez */ }
  const now = { workspace: path.resolve(s.workspace), projectsDir: path.resolve(projectsDir(s)) };
  try {
    if (prev.workspace && prev.workspace !== now.workspace) relocate([path.join(now.workspace, 'library'), path.join(now.workspace, 'channels'), now.projectsDir], prev.workspace, now.workspace);
    if (prev.projectsDir && prev.projectsDir !== now.projectsDir) relocate([now.projectsDir], prev.projectsDir, now.projectsDir);
    if (prev.workspace !== now.workspace || prev.projectsDir !== now.projectsDir) fs.writeFileSync(anchor, JSON.stringify(now, null, 2));
  } catch (e) { dumpErr('relocate', e); }
}

/** Caminho em uma unidade que não existe neste PC (perfil copiado de outra máquina). */
const driveMissing = (p: string): boolean => {
  const m = /^([A-Za-z]):[\\/]/.exec(path.resolve(p));
  return !!m && !fs.existsSync(`${m[1]}:\\`);
};

/**
 * Perfil copiado de outro PC (ou pasta apagada): corrige caminhos impossíveis aqui, que
 * deixariam a lista de projetos vazia e os plugins invisíveis sem nenhum aviso.
 */
function repairStalePaths(s: Settings, def: Settings): boolean {
  let changed = false;
  if (driveMissing(s.workspace)) { s.workspace = def.workspace; changed = true; }
  if (driveMissing(projectsDir(s))) {
    let fixed = '';
    try {
      const old = JSON.parse(fs.readFileSync(path.join(normalUserData, 'settings.json'), 'utf8')) as Partial<Settings>;
      const p = old.projectsDir?.trim();
      if (p && !driveMissing(p) && fs.existsSync(p)) fixed = path.resolve(p);
    } catch { /* sem perfil anterior */ }
    if (!fixed) {
      const p = path.join(def.workspace, 'projects');
      if (!driveMissing(p) && fs.existsSync(p)) fixed = p;
    }
    if (!fixed) {
      const p = path.join(app.getPath('documents'), 'FilmForge', 'projects');
      if (fs.existsSync(p)) fixed = p;
    }
    if (fixed) { s.projectsDir = fixed; changed = true; }
  }
  /* disco do app trocou de letra (G: → H:): ffmpeg, python e afins que existem no disco novo passam a apontar para ele */
  try {
    const r = remapDrives(s, [process.execPath, projectsDir(s), s.workspace], (f) => { try { return fs.existsSync(f); } catch { return false; } });
    if (r.changed) { Object.assign(s, r.data); changed = true; console.log(`configurações: ${r.changed} caminho(s) trocados para o disco atual`); }
  } catch (e) { dumpErr('remap-drives', e); }
  if (s.pluginsDir?.trim() && driveMissing(s.pluginsDir.trim())) { s.pluginsDir = ''; changed = true; }
  return changed;
}

function loadSettings(): Settings {
  const def = defaultSettings(dataRoot ? path.join(dataRoot.root, 'workspace') : path.join(app.getPath('documents'), 'FilmForge'));
  adoptInstalledProfile(def);
  try {
    const rawFile = JSON.parse(fs.readFileSync(settingsFile(), 'utf8')) as Partial<Settings>;
    const raw = dataRoot ? expand(rawFile, dataRoot.root) : rawFile;
    /* portátil: a pasta de trabalho é sempre a da pasta de dados (a menos que o usuário tenha escolhido outra que exista) */
    if (dataRoot && (!raw.workspace || !fs.existsSync(raw.workspace))) raw.workspace = def.workspace;
    const merged: Settings = {
      ...def, ...raw,
      harnesses: { ...def.harnesses, ...(raw.harnesses ?? {}) },
      wan2gp: { ...def.wan2gp!, ...(raw.wan2gp ?? {}) },
      whisper: { ...def.whisper!, ...(raw.whisper ?? {}) },
      defaults: { ...def.defaults, ...(raw.defaults ?? {}) },
      thumbnails: raw.thumbnails?.length ? raw.thumbnails : def.thumbnails,
      stock: Object.fromEntries(STOCK_SOURCES.map((x) => x.id).map((k) => [k, { ...(def.stock?.[k] ?? {}), ...(raw.stock?.[k] ?? {}), apiKey: dec(raw.stock?.[k]?.apiKey ?? '') }])),
      providers: (raw.providers ?? def.providers).map((p) => ({ ...p, apiKey: dec(p.apiKey) })),
      channelApis: mapChannelApis(raw.channelApis, dec),
      telegram: raw.telegram ? { ...raw.telegram, token: dec(raw.telegram.token ?? ''), allowChats: (raw.telegram.allowChats ?? []).map(Number).filter(Number.isFinite) } : undefined,
    };
    /* chaves antigas (cifradas pelo Windows, presas a este PC) passam a usar a chave portátil */
    const legacyKeys = JSON.stringify(rawFile).includes('"enc:');
    const repaired = repairStalePaths(merged, def);
    if (migrateSettings(merged) || legacyKeys || repaired) saveSettings(merged);
    relocateIfMoved(merged);
    /* biblioteca portátil: vozes de personagens que apontam para fora da pasta passam a viver dentro dela */
    try { const n = characters.portabilizeLibrary(merged); if (n) console.log(`biblioteca: ${n} voz(es) trazida(s) para dentro da pasta de dados`); } catch (e) { dumpErr('portabilize', e); }
    /* venv do Whisper criado pelo botão "Baixar/instalar": usa sozinho se o Python configurado não existe */
    try {
      const vp = whisperVenvPython(merged);
      const cfg = merged.whisper?.python;
      /* também troca quando o configurado é o venv do local antigo (workspace/tools, no OneDrive) e o novo já existe */
      const legacy = !!cfg && path.resolve(cfg).toLowerCase() === path.resolve(whisperLegacyVenvPython(merged)).toLowerCase() && path.resolve(cfg).toLowerCase() !== path.resolve(vp).toLowerCase();
      if (fs.existsSync(vp) && (!cfg || !fs.existsSync(cfg) || legacy)) {
        merged.whisper = { ...merged.whisper!, python: vp };
        try { saveSettings(merged); } catch { /* ignora */ }
      }
    } catch { /* ignora */ }
    return merged;
  } catch { return def; }
}

/**
 * Atualiza configurações antigas que mudaram de significado, sem tocar no que o
 * usuário personalizou. Devolve true se algo mudou (para regravar).
 */
function migrateSettings(s: Settings): boolean {
  let changed = false;
  // Gemini: também é fonte de narração (Gemini TTS, vozes multilíngues)
  for (const g of s.providers?.filter((x) => x.kind === 'gemini') ?? []) {
    const cats = new Set(g.categories ?? ['text', 'image']);
    if (!cats.has('voice')) { cats.add('voice'); g.categories = [...cats] as typeof g.categories; changed = true; }
    for (const m of prov.GEMINI_TTS_MODELS) if (!g.models.includes(m)) { g.models = [...g.models, m]; g.modelCategories = { ...(g.modelCategories ?? {}), [m]: 'voice' }; changed = true; }
    if (!g.voices?.length) { g.voices = [...prov.GEMINI_TTS_VOICES]; changed = true; }
  }
  // opencode: o padrão antigo não tinha --auto (a execução não interativa travava
  // esperando aprovação de permissões).
  const legacyOpencode = JSON.stringify(['run', '--model', '{model}', '{prompt}']);
  const oc = s.harnesses?.opencode;
  if (oc && JSON.stringify(oc.args) === legacyOpencode) {
    oc.args = [...DEFAULT_HARNESSES.opencode.args];
    oc.note = DEFAULT_HARNESSES.opencode.note;
    changed = true;
  }
  /* opencode com prompt na linha de comando: com plugin ativo o pedido passa de 10k caracteres e
     antivírus corporativos (Apex One/Trend Micro, regra FLS.LDX) matam o processo do FilmForge.
     O CLI aceita o prompt por stdin — migra o padrão antigo (args com {prompt} + promptVia 'arg') */
  if (oc && /opencode/i.test(oc.command ?? '') && oc.promptVia === 'arg' && oc.args?.some((a) => a.includes('{prompt}'))) {
    oc.args = [...DEFAULT_HARNESSES.opencode.args];
    oc.promptVia = DEFAULT_HARNESSES.opencode.promptVia;
    oc.note = DEFAULT_HARNESSES.opencode.note;
    changed = true;
  }
  /* Codex 0.16x: --full-auto não existe mais ("unexpected argument '--full-auto'") → -s workspace-write;
     e a nota salva com acentos corrompidos (padrÃ£o) volta à original */
  const cx = s.harnesses?.codex;
  if (cx && cx.args?.includes('--full-auto')) { cx.args = codexArgs(cx); changed = true; }
  if (cx && /Ã/.test(cx.note ?? '')) { cx.note = DEFAULT_HARNESSES.codex.note; changed = true; }
  // harnesses HTTP novos (llama.cpp/LM Studio) e protocolo/ferramentas nos antigos
  for (const id of ['llamacpp', 'lmstudio'] as const) {
    const cfg = s.harnesses?.[id];
    if (cfg && !cfg.protocol) { cfg.protocol = 'openai'; changed = true; }
  }
  // Antigravity: o CLI é o `agy` (o antigo exigia --print/--model; o placeholder não funcionava)
  const ag = s.harnesses?.antigravity;
  const agCmd = ag?.command.trim().toLowerCase() ?? '';
  const agIsCli = /(^|[\\/])agy(\.exe|\.cmd|\.bat)?$/.test(agCmd) || /antigravity/i.test(agCmd);
  if (ag && agIsCli && JSON.stringify(ag.args) === JSON.stringify(['{prompt}'])) {
    ag.args = [...DEFAULT_HARNESSES.antigravity.args];
    ag.note = DEFAULT_HARNESSES.antigravity.note;
    changed = true;
  }
  // o `agy` lê o prompt de --print: precisa ir como argumento (stdin deixa o prompt vazio)
  if (ag && agIsCli && ag.promptVia !== 'arg' && ag.args.some((a) => a.includes('{prompt}'))) {
    ag.promptVia = 'arg';
    changed = true;
  }
  if (ag && agIsCli && !ag.models?.length) { ag.models = [...DEFAULT_HARNESSES.antigravity.models]; changed = true; }
  if (s.harnesses?.ollama && !s.harnesses.ollama.protocol) { s.harnesses.ollama.protocol = 'ollama'; changed = true; }
  /* o llama-server só fala /v1/chat/completions: com "ollama" (/api/chat) o provedor llama.cpp nunca funcionava */
  if (s.harnesses?.llamacpp?.protocol === 'ollama') { s.harnesses.llamacpp.protocol = 'openai'; changed = true; }
  for (const id of ['ollama', 'llamacpp', 'lmstudio'] as const) {
    const cfg = s.harnesses?.[id];
    if (cfg && cfg.tools === undefined) { cfg.tools = true; changed = true; }
  }
  // DeepSeek Harness (CLI `dsh`) adicionado nesta versão; um build de teste o tinha como API HTTP sem chave
  const dsk = s.harnesses?.deepseek;
  if (s.harnesses && (!dsk || (/api\.deepseek\.com/i.test(dsk.command) && !dsk.apiKey))) {
    s.harnesses.deepseek = JSON.parse(JSON.stringify(DEFAULT_HARNESSES.deepseek));
    changed = true;
  }
  // Snapgen.AI: fonte de imagem/vídeo adicionada nesta versão (chave vazia;
  // o usuário cola a chave em Configurações → APIs).
  if (!s.providers.some((p) => p.kind === 'snapgen')) {
    s.providers.push({ ...DEFAULT_SNAPGEN_PROVIDER, apiKey: '' });
    changed = true;
  }
  // Fish Audio: fonte de VOZ (TTS) adicionada nesta versão. A chave é colada em
  // Configurações → APIs → Voz; as vozes (reference_id) são carregadas no botão Testar.
  if (!s.providers.some((p) => p.kind === 'fish')) {
    s.providers.push({ ...DEFAULT_FISH_PROVIDER, apiKey: '' });
    changed = true;
  }
  // Google sem chave (voz do Google Tradutor): entra pronto para usar.
  if (!s.providers.some((p) => p.kind === 'gtts')) {
    s.providers.push(JSON.parse(JSON.stringify(DEFAULT_GTTS_PROVIDER)));
    changed = true;
  }
  // Fish: todos os modelos são de voz (o header `model` escolhe o modelo de TTS).
  for (const p of s.providers) {
    if (p.kind !== 'fish') continue;
    const cats = p.modelCategories ?? {};
    let touched = false;
    for (const m of p.models) if (!cats[m]) { cats[m] = 'voice'; touched = true; }
    if (touched) { p.modelCategories = cats; changed = true; }
    if (!p.categories?.includes('voice')) { p.categories = [...new Set([...(p.categories ?? []), 'voice'])] as typeof p.categories; changed = true; }
  }
  // Snapgen: separa os modelos por categoria (imagem/vídeo) para as abas e rotas.
  for (const p of s.providers) {
    if (p.kind !== 'snapgen') continue;
    const inferred: Record<string, 'image' | 'video'> = {};
    for (const m of p.models) {
      if (/^(nano-banana|imagen|gpt-image|grok-image|meta-ai-image|vela-ai-image)/i.test(m)) inferred[m] = 'image';
      else if (/^(veo|omni|sora|seedance|kling|minimax|flux|vela-ai-video|meta-ai|muse)/i.test(m)) inferred[m] = 'video';
    }
    if (!Object.keys(inferred).length) continue;
    p.modelCategories = p.modelCategories ?? {};
    let touched = false;
    for (const [m, cat] of Object.entries(inferred)) {
      if (!p.modelCategories[m]) { p.modelCategories[m] = cat; touched = true; }
    }
    if (touched) changed = true;
  }
  return changed;
}
/** Tokens das APIs das plataformas (Canais): passam pela mesma cifra das chaves de API. */
function mapChannelApis(c: Settings['channelApis'], f: (v: string) => string): Settings['channelApis'] {
  if (!c) return c;
  return Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v ? { ...v, ...(typeof v.token === 'string' ? { token: f(v.token) } : {}) } : v])) as Settings['channelApis'];
}
function saveSettings(s: Settings) {
  fs.mkdirSync(path.dirname(settingsFile()), { recursive: true });
  const out = { ...s, providers: s.providers.map((p) => ({ ...p, apiKey: enc(p.apiKey) })), stock: Object.fromEntries(Object.entries(s.stock ?? {}).map(([k, v]) => [k, { ...v, apiKey: enc(v?.apiKey ?? '') }])),
    channelApis: mapChannelApis(s.channelApis, enc),
    /* token do bot do Telegram: cifrado como as chaves de API */
    telegram: s.telegram ? { ...s.telegram, token: enc(s.telegram.token ?? '') } : undefined };
  /* gravação atômica (arquivo temporário + troca): uma queda no meio não apaga as configurações */
  const tmp = settingsFile() + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(dataRoot ? tokenize(out, dataRoot.root) : out, null, 2));
  try { if (fs.existsSync(settingsFile())) fs.copyFileSync(settingsFile(), settingsFile() + '.bak'); } catch { /* ignora */ }
  try { fs.renameSync(tmp, settingsFile()); } catch { fs.copyFileSync(tmp, settingsFile()); fs.rmSync(tmp, { force: true }); }
}

/**
 * Exporta o perfil inteiro (configurações + chaves + skills, rotas, plugins, vozes…) para
 * `<pasta>/FilmForgeData`. Coloque o FilmForge portátil ao lado dessa pasta e tudo abre igual.
 */
function exportPortableProfile(destParent: string, o: { keepProjects?: boolean } = {}): { root: string; copied: string[] } {
  const root = path.basename(destParent) === DATA_DIR_NAME ? destParent : path.join(destParent, DATA_DIR_NAME);
  const appData = path.join(root, 'appdata'), ws = path.join(root, 'workspace');
  fs.mkdirSync(appData, { recursive: true }); fs.mkdirSync(ws, { recursive: true });
  const copied = copyProfile(settings.workspace, ws);
  const pr = pluginsRoot(settings);
  if (path.resolve(pr) !== path.resolve(settings.workspace, 'plugins') && fs.existsSync(pr)) { fs.cpSync(pr, path.join(ws, 'plugins'), { recursive: true, force: true }); copied.push('plugins'); }
  relocate([path.join(ws, 'library'), path.join(ws, 'channels')], settings.workspace, ws);
  /* banco (índice, registros: skills, rotas, agentes, canais, favoritos…) e as cópias de segurança vão junto */
  try {
    const dbSrc = getDb()?.file;
    if (dbSrc && fs.existsSync(dbSrc)) { getDb()?.flushNow(); fs.copyFileSync(dbSrc, path.join(root, 'filmforge.db')); copied.push('filmforge.db'); }
  } catch { /* sem banco: ele é recriado pelo índice */ }
  /* projetos: ficam onde estão (caminho absoluto) quando pedido; senão vão para workspace/projects */
  const keepProjects = o.keepProjects ? projectsDir(settings) : '';
  const out: Settings = { ...settings, workspace: ws, pluginsDir: '', projectsDir: keepProjects,
    providers: settings.providers.map((p) => ({ ...p, apiKey: sealPortable(appData, p.apiKey) })),
    stock: Object.fromEntries(Object.entries(settings.stock ?? {}).map(([k, v]) => [k, { ...v, apiKey: sealPortable(appData, v?.apiKey ?? '') }])),
    channelApis: mapChannelApis(settings.channelApis, (v) => sealPortable(appData, v)) };
  fs.writeFileSync(path.join(appData, 'settings.json'), JSON.stringify(tokenize(out, root), null, 2));
  fs.writeFileSync(path.join(appData, 'anchor.json'), JSON.stringify({ workspace: ws, projectsDir: keepProjects || path.join(ws, 'projects') }, null, 2));
  /* workflows do ComfyUI que o app usa (os do app + os importados) e a lista de modelos e nós que o ComfyUI do outro PC precisa */
  try { const ce = exportComfyWorkflows([workflowsDir(), path.join(settings.workspace, 'workflows')], path.join(root, 'comfyui-workflows')); copied.push(`comfyui-workflows (${ce.workflows.length})`); }
  catch (e) { dumpErr('portable-comfy', e); }
  return { root, copied };
}

/** Importa um FilmForgeData (de outro PC ou de um backup) para a instalação atual. */
function importPortableProfile(src: string): { from: string; copied: string[] } {
  const root = fs.existsSync(path.join(src, 'appdata', 'settings.json')) ? src : path.join(src, DATA_DIR_NAME);
  const appData = path.join(root, 'appdata');
  const file = path.join(appData, 'settings.json');
  if (!fs.existsSync(file)) throw new Error(`não encontrei ${DATA_DIR_NAME}/appdata/settings.json nessa pasta`);
  const raw = expand(JSON.parse(fs.readFileSync(file, 'utf8')) as Settings, root);
  const theirWs = raw.workspace && fs.existsSync(raw.workspace) ? raw.workspace : path.join(root, 'workspace');
  const copied = copyProfile(theirWs, settings.workspace, true);
  relocate([path.join(settings.workspace, 'library'), path.join(settings.workspace, 'channels')], theirWs, settings.workspace);
  const open = (k: string) => {
    let v = k ?? '';
    for (let i = 0; i < 4 && v.startsWith('pk1:'); i++) v = openPortable(appData, v) ?? '';   // camadas repetidas (gravações antigas)
    return v.startsWith('enc:') ? dec(v) : v;
  };
  settings = { ...settings, ...raw, workspace: settings.workspace, projectsDir: settings.projectsDir, pluginsDir: settings.pluginsDir,
    providers: (raw.providers ?? settings.providers).map((p) => ({ ...p, apiKey: open(p.apiKey) })),
    stock: Object.fromEntries(Object.entries(raw.stock ?? {}).map(([k, v]) => [k, { ...v, apiKey: open(v?.apiKey ?? '') }])),
    channelApis: mapChannelApis(raw.channelApis, open),
    telegram: raw.telegram ? { ...raw.telegram, token: open(raw.telegram.token ?? '') } : settings.telegram } as Settings;
  saveSettings(settings);
  return { from: root, copied };
}

/* ───────── splash de abertura: janela sem moldura com a barra de progresso da inicialização ───────── */
let splash: BrowserWindow | undefined;
let splashShownAt = 0;
function openSplash() {
  try {
    splash = new BrowserWindow({
      width: 460, height: 296, frame: false, resizable: false, maximizable: false, minimizable: false, fullscreenable: false,
      show: false, alwaysOnTop: true, center: true, backgroundColor: '#0a0e15', title: APP_NAME, skipTaskbar: false,
      webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
    });
    splash.once('ready-to-show', () => { if (splash && !splash.isDestroyed()) { splash.show(); splashShownAt = Date.now(); } });
    splash.webContents.on('did-finish-load', () => { try { void splash?.webContents.executeJavaScript(`window.setVersion && window.setVersion(${JSON.stringify(app.getVersion())})`); } catch { /* opcional */ } });
    void splash.loadFile(path.join(__dirname, '..', 'renderer', 'splash.html'));
  } catch (e) { dumpErr('splash', e); splash = undefined; }
}
/** Progresso do splash (0–100) + o passo atual; ignora quando o splash já saiu. */
function splashProgress(pct: number, note?: string) {
  try {
    if (!splash || splash.isDestroyed()) return;
    void splash.webContents.executeJavaScript(`window.setProgress && window.setProgress(${Math.round(pct)}, ${JSON.stringify(note ?? '')})`);
  } catch { /* janela fechando */ }
}
/** Fecha o splash depois de completar a barra (mínimo de ~0,9 s para não piscar). */
function closeSplash() {
  if (!splash || splash.isDestroyed()) return;
  splashProgress(100, 'pronto');
  const wait = Math.max(0, 900 - (Date.now() - splashShownAt));
  setTimeout(() => { try { splash?.destroy(); } catch { /* já fechou */ } splash = undefined; }, wait + 380);
}

function createWindow() {
  win = new BrowserWindow({
    width: 1400, height: 880, title: APP_NAME, icon: appIcon(), backgroundColor: bgFor(settings.theme), show: false,
    titleBarStyle: 'hidden', ...(process.platform !== 'darwin' ? { titleBarOverlay: overlayFor(settings.theme) } : {}),
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
    },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  void win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  /* a janela só aparece quando a interface está desenhada: o splash cobre esse intervalo */
  const splashGuard = setTimeout(() => { if (splash && !splash.isDestroyed()) { win?.show(); closeSplash(); } }, 20_000);
  win.once('ready-to-show', () => { clearTimeout(splashGuard); win?.show(); win?.focus(); closeSplash(); if (settings.uiMode === 'vila') setTimeout(() => { void openVilaWindow(); }, 350); });
  win.webContents.on('did-fail-load', () => { clearTimeout(splashGuard); win?.show(); closeSplash(); });
  /* rede de segurança: ao voltar para a janela, o teclado volta para a página (no Windows, diálogos nativos
     deixavam inputs/textareas sem aceitar digitação até a janela perder e ganhar o foco) */
  win.on('focus', () => { if (win && !win.isDestroyed()) win.webContents.focus(); });
}

/* ───────── interface VILA (janela separada) + Storyboard 3D + IPC da Vila ─────────
 * A Vila é uma janela própria (vila.html) que usa o mesmo preload do app. O menu clássico
 * continua inteiro; o seletor de interface (interface.js) só alterna entre as duas janelas. */
async function openVilaWindow(): Promise<boolean> {
  if (vilaWin && !vilaWin.isDestroyed()) { vilaWin.show(); vilaWin.focus(); return true; }
  vilaWin = new BrowserWindow({
    width: 1600, height: 900, backgroundColor: '#0b1220', title: 'VILA DARKAUTOMATE',
    webPreferences: { preload: path.join(__dirname, '..', 'preload', 'preload.js'), contextIsolation: true, nodeIntegration: false },
  });
  vilaWin.on('closed', () => {
    vilaWin = null;
    try { if (win && !win.isDestroyed()) { win.show(); win.focus(); } } catch { /* sem janela clássica */ }
  });
  await vilaWin.loadFile(path.join(__dirname, '..', 'vila.html'));
  try { if (win && !win.isDestroyed()) win.hide(); } catch { /* sem janela clássica */ }
  return true;
}

/** Projetos no formato que a Vila espera (cards, progresso, status, thumbnail). */
function vilaProjectsSnapshot() {
  const root = projectsDir(settings);
  const rows = listProjects(settings);
  const projects = rows.map((row) => {
    const dir = path.join(root, row.id);
    let p: Partial<Project> = {};
    try { p = JSON.parse(fs.readFileSync(path.join(dir, 'project.json'), 'utf8')) as Partial<Project>; } catch { /* projeto antigo */ }
    const final = path.join(dir, 'out', 'final.mp4');
    const finalOk = fs.existsSync(final);
    const scenes = p.scenes ?? [];
    const clips = scenes.filter((s) => !!(s.artifacts?.['video']?.length || s.artifacts?.['image']?.length)).length;
    const totalClips = scenes.length;
    const running = fs.existsSync(path.join(dir, 'run-status.json'));
    const status = running ? 'em produção' : finalOk ? 'finalizado' : (p as { status?: string }).status === 'failed' ? 'falhou' : 'novo';
    const updated = Date.parse(p.updatedAt ?? p.createdAt ?? '') || 0;
    let modified = updated; try { modified = fs.statSync(dir).mtimeMs; } catch { /* sem pasta */ }
    return {
      id: row.id, nome: p.name ?? row.name, canal: (p as { channelName?: string }).channelName ?? p.channelId ?? 'Sem canal',
      canalId: p.channelId ?? '', canalColor: '#60a5fa', status, statusLabel: status.toUpperCase(),
      progress: totalClips ? Math.round((clips / totalClips) * 100) : finalOk ? 100 : 0, clips, totalClips, etapa: '',
      updated, modified, final: finalOk, finalPath: finalOk ? final : '', projectPath: dir,
      language: p.language ?? 'pt-BR', tipo: p.videoType ?? row.videoType, publishTargets: p.publishTargets,
      vilaPlan: (p as { vilaPlan?: unknown }).vilaPlan, thumb: '', thumbFile: '',
    };
  });
  const totals = { total: projects.length, producao: projects.filter((p) => p.status === 'em produção').length,
    finalizados: projects.filter((p) => p.status === 'finalizado').length, falhas: projects.filter((p) => p.status === 'falhou').length };
  return { root, totals, projects: projects.slice(0, 80), generatedAt: new Date().toISOString() };
}

function registerVilaIpc(): void {
  const hv = (ch: string, fn: (...a: unknown[]) => unknown | Promise<unknown>) => ipcMain.handle(ch, async (_e, ...a: unknown[]) => {
    try { return { ok: true, data: await fn(...a) }; } catch (e) { return { ok: false, error: (e as Error).message }; }
  });

  hv('vila:open', () => openVilaWindow());
  hv('vila:close', () => {
    settings.uiMode = 'classic'; try { saveSettings(settings); } catch { /* sem permissão */ }
    if (vilaWin && !vilaWin.isDestroyed()) vilaWin.close();
    if (win && !win.isDestroyed()) { win.show(); win.focus(); }
    return true;
  });
  hv('vila:open-editor', async (id) => {
    if (!win || win.isDestroyed()) throw new Error('janela clássica indisponível');
    win.show(); win.focus();
    await win.webContents.executeJavaScript(`window.__vilaOpenEditor && window.__vilaOpenEditor(${JSON.stringify(String(id ?? ''))})`);
    return true;
  });
  hv('vila:open-storyboard', async (id) => {
    const w = new BrowserWindow({ width: 1600, height: 900, backgroundColor: '#2b2b2b', title: 'Storyboard 3D',
      webPreferences: { preload: path.join(__dirname, '..', 'preload', 'preload.js'), contextIsolation: true, nodeIntegration: false } });
    await w.loadFile(path.join(__dirname, '..', 'storyboard-studio.html'), { query: { project: String(id ?? '') } });
    w.webContents.once('did-finish-load', () => { void w.webContents.executeJavaScript(`window.__VILA_PROJECT_ID=${JSON.stringify(String(id ?? ''))}`).catch(() => {}); });
    return true;
  });
  hv('ui:get', () => settings.uiMode === 'vila' ? 'vila' : 'classic');
  hv('ui:set', async (mode) => {
    settings.uiMode = mode === 'vila' ? 'vila' : 'classic';
    saveSettings(settings);
    if (settings.uiMode === 'vila') await openVilaWindow();
    else {
      if (vilaWin && !vilaWin.isDestroyed()) vilaWin.close();
      if (win && !win.isDestroyed()) { win.show(); win.focus(); }
    }
    return settings.uiMode;
  });
  /* estúdio 3D: solto, ou ligado a um projeto/cena (diretor 3D do editor de storyboard) */
  hv('sb3d:open', async (o) => {
    const x = (o && typeof o === 'object' ? o : {}) as { projectId?: string; sceneId?: string };
    const w = new BrowserWindow({ width: 1720, height: 1020, backgroundColor: '#0e1116', title: 'Editor de Storyboard 3D',
      webPreferences: { preload: path.join(__dirname, '..', 'preload', 'preload.js'), contextIsolation: true, nodeIntegration: false } });
    const query: Record<string, string> = {};
    if (x.projectId) query['project'] = String(x.projectId);
    if (x.sceneId) query['scene'] = String(x.sceneId);
    await w.loadFile(path.join(__dirname, '..', 'storyboard-studio.html'), Object.keys(query).length ? { query } : undefined);
    return true;
  });
  /* EDITOR DE STORYBOARD: guias 3D por plano, planos editados e as imagens de cada cena */
  hv('sb3d:save-guides', (o) => {
    const x = (o && typeof o === 'object' ? o : {}) as { projectId?: string; items?: sbGuides.GuideItem[] };
    if (!x.projectId) throw new Error('sem projeto');
    const files = sbGuides.saveGuides(projectDirOf(settings, String(x.projectId)), x.items ?? []);
    win?.webContents.send('run:event', { t: 'storyboard.guides', projectId: x.projectId, files });
    return { saved: files.length };
  });
  /* TABELA DE PLANOS do estúdio 3D: grava out/tabela-de-planos.html (com o quadro de cada plano) e .csv no projeto */
  hv('sb3d:shot-table', (o) => {
    const x = (o && typeof o === 'object' ? o : {}) as { projectId?: string; html?: string; csv?: string };
    if (!x.projectId) throw new Error('sem projeto');
    const out = path.join(projectDirOf(settings, String(x.projectId)), 'out');
    fs.mkdirSync(out, { recursive: true });
    const html = path.join(out, 'tabela-de-planos.html'), csv = path.join(out, 'tabela-de-planos.csv');
    fs.writeFileSync(html, String(x.html ?? ''));
    fs.writeFileSync(csv, '\ufeff' + String(x.csv ?? ''));
    void shell.openPath(html);
    return { html, csv };
  });
  /* GLB do estúdio 3D (objetos e cenários) guardados no projeto: assets/3d/<nome>.glb */
  const glbDir = (id: unknown) => path.join(projectDirOf(settings, String(id)), 'assets', '3d');
  const glbName = (n: unknown) => path.basename(String(n ?? '')).replace(/\.(glb|gltf)$/i, '').replace(/[^\p{L}\p{N} _.-]+/gu, '_').slice(0, 80) || 'modelo';
  hv('sb3d:glb-save', (id, name, b64) => {
    const d = glbDir(id); fs.mkdirSync(d, { recursive: true });
    const n = glbName(name); fs.writeFileSync(path.join(d, n + '.glb'), Buffer.from(String(b64 ?? ''), 'base64'));
    return n;
  });
  hv('sb3d:glb-load', (id, name) => fs.readFileSync(path.join(glbDir(id), glbName(name) + '.glb')).toString('base64'));
  hv('sb3d:glb-list', (id) => { try { return fs.readdirSync(glbDir(id)).filter((f) => /\.glb$/i.test(f)).map((f) => f.replace(/\.glb$/i, '')); } catch { return []; } });
  hv('storyboard:remove-guide', (id, sceneId, shot) => sbGuides.removeGuide(projectDirOf(settings, String(id)), String(sceneId), Number(shot) || 1));
  hv('storyboard:save-shots', (id, sceneId, shots) => {
    const p = ops.readProject(settings, String(id));
    const sc = p.scenes.find((z) => z.id === sceneId);
    if (!sc) throw new Error(`cena ${String(sceneId)} não existe`);
    sc.shots = sbGuides.cleanShots(shots, sc.durationSec) as typeof sc.shots;
    const first = sc.shots?.find((z) => z.line);
    if (first?.speaker && !sc.speaker) sc.speaker = first.speaker;
    ops.saveProjectFile(settings, p);
    return sc;
  });
  hv('storyboard:scene-files', (id) => {
    const dir = projectDirOf(settings, String(id));
    const p = ops.readProject(settings, String(id));
    const ex = (f: string) => (fs.existsSync(f) ? f : null);
    return Object.fromEntries(p.scenes.map((sc) => {
      const sd = path.join(dir, 'scenes', sc.id);
      const guides = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => ex(sbGuides.guide3dFile(dir, sc.id, k)));
      const frame = ex(path.join(sd, 'frames', 'frame.png')) ?? ex(path.join(sd, 'storyboard', 'flow-inicio.png')) ?? ex(path.join(sd, 'images', 'image.png'));
      return [sc.id, { guides, frame, clip: ex(path.join(sd, 'clips', 'clip.mp4')) }];
    }));
  });
  hv('sb3d:asset', (name) => fs.readFileSync(path.join(__dirname, '..', path.basename(String(name ?? '')))).toString('base64'));
  hv('sb3d:pick-folder', async () => {
    const r = win ? await dialog.showOpenDialog(win, { title: 'Pasta do storyboard', properties: ['openDirectory', 'createDirectory'] })
      : await dialog.showOpenDialog({ title: 'Pasta do storyboard', properties: ['openDirectory', 'createDirectory'] });
    return r.canceled ? '' : r.filePaths[0];
  });
  hv('sb3d:save', (o) => {
    const x = (o && typeof o === 'object' ? o : {}) as Record<string, unknown>;
    const baseDir = path.join(app.getPath('documents'), 'DarkAutomate Storyboards');
    const raw = String(x['dir'] ?? 'storyboard');
    const dir = /^[a-zA-Z]:[\\/]/.test(raw) ? raw : path.join(baseDir, raw);
    fs.mkdirSync(dir, { recursive: true });
    const files = Array.isArray(x['files']) ? x['files'] as Array<Record<string, unknown>> : [];
    for (const f of files) {
      const dest = path.join(dir, path.basename(String(f['name'] ?? 'arquivo')));
      if (f['dataUrl']) fs.writeFileSync(dest, Buffer.from(String(f['dataUrl']).split(',')[1] ?? '', 'base64'));
      else fs.writeFileSync(dest, String(f['text'] ?? ''), 'utf8');
    }
    return { dir };
  });
  hv('vila:save', (o) => {
    const x = (o && typeof o === 'object' ? o : {}) as Record<string, unknown>;
    const safe = (v: unknown) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-').replace(/\.+$/g, '').trim().slice(0, 80) || 'sem-nome';
    const dir = path.join(app.getPath('documents'), 'VilaDarkAutomate', safe(x['canal']), safe(x['ordemId']));
    fs.mkdirSync(dir, { recursive: true });
    const storyboard = x['storyboard'] && typeof x['storyboard'] === 'object' ? JSON.stringify(x['storyboard'], null, 2) : String(x['storyboard'] ?? '{}');
    const rawFiles = Array.isArray(x['files']) ? x['files'] as Array<Record<string, unknown>> : [];
    const files = rawFiles.length
      ? rawFiles.map((f) => ({ name: safe(f['name'] ?? 'arquivo.txt'), body: String(f['text'] ?? '') }))
      : [{ name: 'roteiro.md', body: String(x['roteiro'] ?? '') }, { name: 'storyboard.json', body: storyboard }, { name: 'log.txt', body: String(x['log'] ?? '') }];
    for (const f of files) fs.writeFileSync(path.join(dir, f.name), f.body, 'utf8');
    return { dir, files: files.map((f) => f.name), harness: null };
  });
  hv('vila:projects', () => vilaProjectsSnapshot());
  hv('vila:create-project', (o) => {
    const x = (o && typeof o === 'object' ? o : {}) as Record<string, unknown>;
    const name = String(x['name'] ?? 'Projeto VILA').slice(0, 90);
    const duration = Math.max(1, Number(x['duration']) || 6);
    const aspectValue = String(x['aspect'] ?? '16:9');
    const aspect = (['16:9', '9:16', '1:1', '4:5'].includes(aspectValue) ? aspectValue : '16:9') as Project['aspect'];
    const p = (() => {
      try {
        return createProject(settings, {
          name, idea: String(x['idea'] ?? name), videoType: 'custom', aspect, targetDurationSec: duration,
          routeId: typeof x['routeId'] === 'string' && x['routeId'] ? x['routeId'] : undefined,
          skillId: typeof x['skillId'] === 'string' && x['skillId'] ? x['skillId'] : undefined,
        });
      } catch {
        /* rota/skill da Vila pode não existir neste perfil: cria com a rota padrão */
        return createProject(settings, { name, idea: String(x['idea'] ?? name), videoType: 'custom', aspect, targetDurationSec: duration });
      }
    })();
    if (typeof x['channelId'] === 'string' && x['channelId']) p.channelId = x['channelId'];
    const files = Array.isArray(x['attachFiles']) ? (x['attachFiles'] as unknown[]).map(String).filter(Boolean).slice(0, 24) : [];
    if (files.length) { try { attachments.addAttachments(p, projectDirOf(settings, p.id), files); } catch { /* anexo inválido */ } }
    ops.saveProjectFile(settings, p);
    return p;
  });
  hv('vila:run-project', async (id) => {
    const r = await startRun(String(id ?? ''));
    if (!r.ok) throw new Error(r.error ?? 'falha ao executar');
    return { ok: true, mode: 'app' };
  });
  hv('vila:telegram', async (o) => {
    const x = (o && typeof o === 'object' ? o : {}) as Record<string, unknown>;
    const text = String(x['texto'] ?? '').trim();
    if (!text) throw new Error('mensagem vazia');
    if (!tgBot) throw new Error('Telegram não está ligado (aba Telegram)');
    const chatId = Number(String(x['destino'] ?? '').trim());
    if (!Number.isFinite(chatId)) throw new Error('destino deve ser o id numérico do chat');
    await tgBot.send(chatId, text);
    return { ok: true };
  });
  hv('vila:open-mcp', async () => {
    const w = new BrowserWindow({ width: 1200, height: 800, title: 'MCP',
      webPreferences: { preload: path.join(__dirname, '..', 'preload', 'preload.js'), contextIsolation: true, nodeIntegration: false } });
    await w.loadFile(path.join(__dirname, '..', 'mcp-chat.html'));
    return true;
  });
}

/* ───────── execuções ativas: indicador visual (faixa no topo, barra de tarefas, título) ─────────
 * Cada execução grava <projeto>/run-status.json (pid, etapa, progresso). A janela mostra as suas e também as de outros
 * processos do FilmForge (linha de comando --run-project, outra janela), lendo esses arquivos. */
interface LiveRun { id: string; name: string; pid: number; step?: string; done?: number; total?: number; etaMs?: number; elapsedMs?: number; startedAt: string; updatedAt: string; headless?: boolean; external?: boolean }
const liveRuns = new Map<string, LiveRun>();
const runStatusFile = (id: string) => { try { return path.join(projectDirOf(settings, id), 'run-status.json'); } catch { return ''; } };
function trackRun(e: EngineEvent & { projectId?: string }) {
  const id = e.projectId; if (!id) return;
  const ev = e as unknown as { t: string; stepId?: string; sceneId?: string; done?: number; total?: number; etaMs?: number; elapsedMs?: number; label?: string };
  if (ev.t === 'run.done') { liveRuns.delete(id); try { fs.rmSync(runStatusFile(id), { force: true }); } catch { /* ok */ } return; }
  if (!['run.start', 'step.start', 'run.progress', 'run.preflight'].includes(ev.t)) return;
  const now = new Date().toISOString();
  let r = liveRuns.get(id);
  if (!r) {
    let name = id; try { name = (JSON.parse(fs.readFileSync(path.join(projectDirOf(settings, id), 'project.json'), 'utf8')) as { name?: string }).name || id; } catch { /* sem nome */ }
    r = { id, name, pid: process.pid, startedAt: now, updatedAt: now, headless };
    liveRuns.set(id, r);
  }
  if (ev.t === 'step.start') r.step = `${ev.stepId ?? ''}${ev.sceneId ? ' · ' + ev.sceneId : ''}`;
  if (ev.t === 'run.progress') Object.assign(r, { done: ev.done, total: ev.total, etaMs: ev.etaMs, elapsedMs: ev.elapsedMs, ...(ev.label ? { step: ev.label } : {}) });
  r.updatedAt = now;
  try { const f = runStatusFile(id); if (f) fs.writeFileSync(f, JSON.stringify(r)); } catch { /* só indicador */ }
}
const pidAlive = (pid: number) => { try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === 'EPERM'; } };
/** execuções deste processo + de outros processos do FilmForge (arquivo run-status.json com pid vivo) */
function activeRuns(): LiveRun[] {
  const out = [...liveRuns.values()];
  try {
    const root = projectsDir(settings);
    for (const d of fs.readdirSync(root)) {
      if (liveRuns.has(d)) continue;
      const f = path.join(root, d, 'run-status.json');
      if (!fs.existsSync(f)) continue;
      try {
        const r = JSON.parse(fs.readFileSync(f, 'utf8')) as LiveRun;
        if (r.pid === process.pid || !pidAlive(r.pid)) { if (!pidAlive(r.pid)) fs.rmSync(f, { force: true }); continue; }
        out.push({ ...r, external: true });
      } catch { /* arquivo em escrita */ }
    }
  } catch { /* pasta de projetos indisponível */ }
  return out;
}
let lastRunsSig = '';
function pushActiveRuns() {
  if (!win || win.isDestroyed() || !settings) return;
  const runs = activeRuns();
  /* barra de tarefas do Windows: progresso real quando há total, senão "indeterminado"; título com o andamento */
  const withTotal = runs.filter((r) => r.total);
  const frac = withTotal.length ? withTotal.reduce((a, r) => a + Math.min(1, (r.done ?? 0) / (r.total || 1)), 0) / withTotal.length : -1;
  try { win.setProgressBar(runs.length ? (frac >= 0 ? Math.max(0.02, frac) : 2) : -1, { mode: runs.length ? (frac >= 0 ? 'normal' : 'indeterminate') : 'none' }); } catch { /* sem barra de tarefas */ }
  const title = runs.length ? `▶ ${frac >= 0 ? Math.round(frac * 100) + '% · ' : ''}${runs.length > 1 ? `${runs.length} vídeos` : runs[0]!.name} — ${APP_NAME}` : APP_NAME;
  if (win.getTitle() !== title) win.setTitle(title);
  const sig = JSON.stringify(runs.map((r) => [r.id, r.step, r.done, r.total, r.etaMs]));
  if (sig !== lastRunsSig) { lastRunsSig = sig; win.webContents.send('run:event', { t: 'runs.active', runs }); }
}
setInterval(pushActiveRuns, 2500).unref?.();

const send = (e: EngineEvent & { projectId?: string }) => {
  trackRun(e);
  if (win && !win.isDestroyed()) { win.webContents.send('run:event', e); if (e.t === 'run.start' || e.t === 'run.done' || e.t === 'step.start' || e.t === 'run.progress') pushActiveRuns(); }
  else if (headless) {
    /* sem console (exe de janela no Windows) o stdout quebra com EPIPE — o log não pode derrubar a etapa que está logando */
    const line = JSON.stringify(e);
    try { console.log(line); } catch { /* stdout fechado */ }
    if (headlessLog) try { fs.appendFileSync(headlessLog, line + '\n'); } catch { /* só registro */ }
  }
};
/** modo headless: os eventos também vão para <projeto>/headless.log */
let headlessLog = '';
process.stdout?.on?.('error', () => { /* EPIPE: sem console */ });
process.stderr?.on?.('error', () => { /* EPIPE: sem console */ });

type Only = { stepIds?: string[]; sceneIds?: string[] };

/** Dependências do servidor MCP (modo `--mcp` e autoteste). */
function mcpDeps() {
  return {
    getSettings: () => settings,
    version: app.getVersion(),
    listRows: () => Promise.all(listProjects(settings).map((p) => projectRow(p.id))),
    runProject: (id: string, only?: Only, _resume?: boolean, noCache?: boolean) => startRun(id, only, !!noCache),
    cancelProject: (id: string) => { const ac = running.get(id); if (!ac) return false; ac.abort(); return true; },
    renderFinal: (id: string) => { const p = ops.readProject(settings, id); return startRun(id, { stepIds: finalizeSteps(p, [], true) }, true); },
    reframeVertical: (id: string) => { void reframeVertical({ settings, projectDir: projectDirOf(settings, id), toolsDir: toolsDir(), signal: AbortSignal.timeout(3 * 3600_000), log: (l) => console.log(`[9:16] ${id}: ${l}`) }).catch((e) => console.error(`[9:16] ${id}: falhou — ${(e as Error).message}`)); },
    running: () => [...running.keys()],
    progressOf: (id: string) => progressByProject.get(id) ?? null,
    runBatch: async (ids: string[], concurrency = 1) => {
      if (batch) return { ok: false, error: 'já existe um lote em andamento' };
      void runBatchPersisted(ids, concurrency).catch((e) => console.error('[lote] ' + (e as Error).message));
      return { ok: true };
    },
    continuePart: (prevId: string, id: string) => {
      const prev = ops.readProject(settings, prevId), p = ops.readProject(settings, id);
      const dur = p.targetDurationSec, refDur = p.refVideo?.durationSec;
      const copied = applyNextPart(prev, p, false);
      /* remix: a duração é a do vídeo original DESTA parte */
      if (/remix/i.test(p.skillId ?? '') && refDur) p.targetDurationSec = Math.round(refDur); else if (dur) p.targetDurationSec = dur;
      ops.saveProjectFile(settings, p);
      return { characters: (p.characters ?? []).length, copied, part: p.continuationOf?.part ?? 2 };
    },
    downloadVideo: (url: string) => downloadVideo(settings, url, path.join(app.getPath('userData'), 'downloads'), undefined, (l) => send({ t: 'log', projectId: '', line: l } as EngineEvent)),
    prepareReferenceVideo: async (id: string, videoFile: string, explicitDuration = false) => {
      const p = ops.readProject(settings, id);
      await prepareReferences(settings, p, projectDirOf(settings, id), { videoFile }, toolsDir(), AbortSignal.timeout(20 * 60_000));
      /* remix sem duração pedida: a duração é a do vídeo original (o novela de 2:46 virava 40 s) */
      if (!explicitDuration && /remix/i.test(p.skillId ?? '') && p.refVideo?.durationSec) p.targetDurationSec = Math.round(p.refVideo.durationSec);
      ops.saveProjectFile(settings, p);
    },
  };
}
const progressByProject = new Map<string, unknown>();

/** Uma linha da aba Projetos (usada pela lista, pelo botão "Atualizar" e pelo MCP). */
async function projectRow(id: string) {
  const dir = projectDirOf(settings, id);
  let pr: Project | undefined;
  try { pr = ops.readProject(settings, id); } catch { /* projeto ilegível: lista só o básico */ }
  const base = { id, name: pr?.name ?? id, videoType: pr?.videoType ?? 'custom', createdAt: pr?.createdAt ?? '' };
  const scenes = (pr?.scenes ?? []).length;
  const scenesWithMedia = (pr?.scenes ?? []).filter((sc) => Object.values(sc.artifacts ?? {}).some((a) => a.length > 0)).length;
  const lastRun = pr?.production?.runs?.[pr.production.runs.length - 1];
  const hasFinal = fs.existsSync(path.join(dir, 'out', 'final.mp4'));
  const isRunning = running.has(id);
  const status = isRunning ? 'running' : hasFinal ? 'done' : lastRun && !lastRun.ok ? 'failed' : scenes > 0 || lastRun ? 'partial' : 'new';
  const firstFrame = isRunning ? null : await ensureFirstFrame(settings, id);
  let updatedAt = base.createdAt; try { updatedAt = fs.statSync(path.join(dir, 'project.json')).mtime.toISOString(); } catch { /* ignore */ }
  return { ...base, scenes, scenesWithMedia, hasFinal, running: isRunning, totalMs: pr?.production?.totalMs ?? 0, firstFrame, frameFromFinal: hasFinal && !!firstFrame,
    typeId: pr?.typeId, language: pr?.language, status, runs: pr?.production?.runs?.length ?? 0, lastRunAt: lastRun?.endedAt, lastRunOk: lastRun?.ok, updatedAt,
    skillId: pr?.skillId ?? pr?.skill?.id, skillName: pr?.skill?.name, routeName: pr?.route?.name, aspect: pr?.aspect, targetDurationSec: pr?.targetDurationSec, dir,
    plugins: pr?.plugins ?? [], cost: pr ? costOfProject(pr) : undefined };
}

/** Música do projeto: ARQUIVO → anexo "trilha sonora"; PASTA → coletânea (assets/user/music/coletanea.mp3) como trilha. */
async function applyMusicSource(p: Project, src: string, segment?: { start?: number | string; end?: number | string }): Promise<void> {
  if (!fs.existsSync(src)) throw new Error(`música não encontrada: ${src}`);
  const dir = projectDirOf(settings, p.id);
  for (const a of p.attachments ?? []) if (a.use === 'music') a.use = 'reference';   // só uma trilha
  if (fs.statSync(src).isDirectory()) {
    const c = await buildCompilation({ ffmpeg: settings.ffmpeg, ffprobe: settings.ffprobe, dir: src, outDir: path.join(attachments.userDir(dir), 'music'), log: (l) => console.log(`[FilmForge] ${l}`) });
    const rel = 'music/coletanea.mp3';
    p.attachments = [...(p.attachments ?? []).filter((a) => a.file !== rel), { file: rel, kind: 'audio', use: 'music', note: `Coletânea de ${c.tracks.length} faixa(s) da pasta "${path.basename(src)}": ${c.tracks.map((t) => t.title).join(' · ').slice(0, 400)}` }];
    p.musicCompilation = { dir: src, total: Math.round(c.total * 100) / 100, tracks: c.tracks };
  } else {
    if (!AUDIO_EXT.test(src)) throw new Error('música: use um arquivo de áudio (mp3, wav, m4a, flac, ogg, aac, opus) ou uma pasta');
    const [a] = attachments.addAttachments(p, dir, [src]);
    if (a) attachments.updateAttachment(p, a.file, { use: 'music' });
    delete p.musicCompilation;
    /* trecho (início → fim): vira a trilha e define a duração do projeto — o roteiro se adapta à música */
    const s0 = parseClock(segment?.start), s1 = parseClock(segment?.end);
    if (a && (s0 !== undefined || s1 !== undefined)) {
      const full = attachments.attachmentPath(dir, a);
      const total = await probeAudioSeconds(full);
      const start = s0 ?? 0, end = Math.min(s1 ?? total, total || Infinity);
      const seg = cutMusicSegment(settings.ffmpeg, full, path.join(attachments.userDir(dir), 'music'), start, end);
      const rel = path.relative(attachments.userDir(dir), seg.file).replace(/\\/g, '/');
      attachments.updateAttachment(p, a.file, { use: 'reference' });
      p.attachments = [...(p.attachments ?? []).filter((x) => x.file !== rel), { file: rel, kind: 'audio', use: 'music', note: `Trecho ${fmtClock(start)} → ${fmtClock(end)} (${seg.seconds} s) de "${path.basename(src)}"` }];
      let bpm: number | undefined;
      try { bpm = analyzeBeats(settings.ffmpeg, seg.file).bpm; } catch { /* sem beat */ }
      p.musicSegment = { start, end, bpm };
      p.targetDurationSec = Math.round(seg.seconds);
    } else delete p.musicSegment;
  }
}

async function probeAudioSeconds(f: string): Promise<number> {
  try { return await ff.duration(settings.ffprobe, f); } catch { return 0; }
}
const fmtClock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}${s % 1 ? (s % 1).toFixed(1).slice(1) : ''}`;

/** Junta o catálogo do Wan2GP em settings.wan2gpModels; devolve quantos modelos entraram. */
function syncWan2gpCatalog(): number {
  const root = settings.wan2gp?.root;
  if (!root || !fs.existsSync(root)) return 0;
  const cat = scanWan2gpCatalog(root);
  const before = settings.wan2gpModels?.length ?? 0;
  const merged = mergeWan2gpModels(settings.wan2gpModels ?? [], cat);
  if (merged.length === before) return 0;
  settings.wan2gpModels = merged;
  saveSettings(settings);
  console.log(`[FilmForge] Wan2GP: ${merged.length - before} modelo(s) do catálogo adicionados (${merged.length} no total)`);
  return merged.length - before;
}

/* ───────── Telegram + assistente com memória (menu lateral "Telegram") ───────── */

let tgBot: TelegramBot | undefined;
const TG_DEFAULT: TelegramConfig = { enabled: false, token: '', allowChats: [], notify: true, approveStoryboards: true };

/** Projetos em texto para o assistente e o /projetos: nome, status e progresso (os 25 mais recentes). */
async function projectsDigest(): Promise<{ rows: TgRow[]; text: string }> {
  /* leve: sem projectRow (que extrai o 1º quadro de cada vídeo) */
  const all = listProjects(settings).map((p) => {
    const dir = projectDirOf(settings, p.id);
    let pr: Project | undefined; try { pr = ops.readProject(settings, p.id); } catch { /* ilegível */ }
    const lastRun = pr?.production?.runs?.[pr.production.runs.length - 1];
    const hasFinal = fs.existsSync(path.join(dir, 'out', 'final.mp4'));
    const isRunning = running.has(p.id);
    let at = pr?.createdAt ?? ''; try { at = fs.statSync(path.join(dir, 'project.json')).mtime.toISOString(); } catch { /* ignora */ }
    const status = isRunning ? 'rodando' : hasFinal ? 'pronto' : lastRun && !lastRun.ok ? 'falhou' : lastRun ? 'parcial' : 'novo';
    const pg = progressByProject.get(p.id) as { done?: number; total?: number; label?: string } | undefined;
    const progress = isRunning && pg?.total ? `${pg.done ?? 0}/${pg.total}${pg.label ? ` · ${pg.label}` : ''}` : undefined;
    return { id: p.id, name: pr?.name ?? p.id, status, progress, at };
  }).sort((x, y) => y.at.localeCompare(x.at)).slice(0, 25);
  const rows: TgRow[] = all.map((r) => ({ id: r.id, name: r.name, status: r.status, progress: r.progress }));
  return { rows, text: rows.map((r) => `- ${r.name} (${r.id}): ${r.status}${r.progress ? ` — ${r.progress}` : ''}`).join('\n') };
}

/** Cria um projeto a partir de uma ideia (Telegram /novo e /lote): skill padrão do Telegram ou "vídeo livre". */
function quickProject(o: { name: string; idea: string; skillId?: string }): { id: string; name: string } {
  const has = (x?: string) => !!x && (() => { try { return !!lib.getSkill(settings, x); } catch { return false; } })();
  const skillId = [o.skillId, settings.telegram?.defaultSkill, settings.defaults?.newProjectSkill, DEFAULT_NEW_SKILL].find((x) => has(x)) ?? 'video-livre';
  const skill = lib.getSkill(settings, skillId)!;
  const p = createProject(settings, { name: o.name, idea: o.idea, videoType: (skill.appearance ?? 'custom') as Project['videoType'], skillId, routeId: skill.routeId ?? 'video-livre' });
  return { id: p.id, name: p.name };
}

/* ── ações do assistente pela conversa (Telegram) ── */

/** Primeiro quadro de um clipe em JPG (cena sem imagem própria, ex.: MiniMax H3 direto em vídeo). */
function frameOfClip(video: string, out: string): string | undefined {
  try {
    if (fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(video).mtimeMs) return out;
    spawnSync(settings.ffmpeg, ['-y', '-v', 'error', '-ss', '0.5', '-i', video, '-frames:v', '1', '-vf', 'scale=720:-2', out], { timeout: 30_000, windowsHide: true });
    return fs.existsSync(out) ? out : undefined;
  } catch { return undefined; }
}

/** Situação de um projeto: percentual, cenas, etapa e a última cena criada (imagem + vídeo). */
function tgStatusOf(id: string): StatusMsg {
  const p = ops.readProject(settings, id);
  const dir = projectDirOf(settings, id);
  const lastRun = p.production?.runs?.[p.production.runs.length - 1];
  const st = projectStatus(p, { running: running.has(id), progress: progressByProject.get(id) as { done?: number; total?: number; label?: string; etaMs?: number } | undefined,
    finalFile: path.join(dir, 'out', 'final.mp4'), failed: !!lastRun && !lastRun.ok });
  const image = st.last?.image ?? (st.last?.video ? frameOfClip(st.last.video, path.join(dir, 'scenes', st.last.id, 'telegram-ultima.jpg')) : undefined);
  return { caption: statusCaption(p.name, id, st), image, video: st.last?.video };
}

async function tgFind(ref?: string): Promise<TgRow | undefined> { return matchProject((await projectsDigest()).rows, ref); }
const notFound = (ref?: string) => (ref ? `Não achei o projeto "${ref}". Mande /projetos para ver a lista.` : 'Nenhum projeto ainda.');

const tgAgent: AgentDeps = {
  status: async (ref) => { const r = await tgFind(ref); return r ? tgStatusOf(r.id) : notFound(ref); },
  create: async (a) => {
    const has = (x?: string) => !!x && !!lib.getSkill(settings, x);
    /* /send: a configuração salva manda na skill e na rota (e o resto dela entra em createProjectFull) — sem senha:
       chaves cifradas ficam de fora e os provedores que já existem aqui continuam valendo */
    const cfgProj = a.configId ? readProjectConfig(settings, a.configId).project : undefined;
    const skillId = cfgProj?.skillId && has(cfgProj.skillId) ? cfgProj.skillId
      : a.remixUrl ? REMIX_SKILL : [a.skillId, settings.telegram?.defaultSkill, settings.defaults?.newProjectSkill, DEFAULT_NEW_SKILL].find((x) => has(x)) ?? 'video-livre';
    const skill = lib.getSkill(settings, skillId);
    if (!skill) throw new Error(`skill "${skillId}" não encontrada`);
    const routeId = cfgProj?.route?.id && lib.getAnyRoute(settings, cfgProj.route.id) ? cfgProj.route.id : skill.routeId ?? 'video-livre';
    const p = await createProjectFull({
      configId: a.configId,
      name: a.name ?? a.idea.slice(0, 60), idea: a.idea, videoType: (cfgProj?.videoType ?? skill.appearance ?? 'custom') as Project['videoType'], skillId, routeId,
      targetDurationSec: a.durationSec ? Math.round(a.durationSec) : undefined, aspect: a.aspect as Project['aspect'] | undefined,
      maxProductionMin: a.maxMin ?? settings.defaults?.maxProductionMin ?? 0, refVideoUrl: a.remixUrl, remixSimilarity: a.similarity,
    });
    send({ t: 'telegram.changed' } as never);
    void startRun(p.id).catch((e) => console.error(`[Telegram] ${p.id}: ${(e as Error).message}`));
    return { id: p.id, name: p.name };
  },
  stop: async (ref) => {
    const r = await tgFind(ref); if (!r) return notFound(ref);
    const ac = running.get(r.id);
    if (!ac) return `${r.name} não está rodando.`;
    ac.abort(new Error('parado pelo Telegram'));
    return `⏹ Parando ${r.name}. O que já foi gerado fica no cache: diga "continua o ${r.name}" para retomar.`;
  },
  nextEpisode: async (ref) => {
    const r = await tgFind(ref); if (!r) return notFound(ref);
    try { const x = await createNextEpisode(r.id, { run: true }); return `🔁 ${x.project.name} criado e gerando (começa no último quadro de ${r.name}). Pergunte "/status ${x.project.name}".`; }
    catch (e) { return `⚠️ ${(e as Error).message}`; }
  },
  resume: async (ref) => {
    const r = await tgFind(ref); if (!r) return notFound(ref);
    if (running.has(r.id)) return `${r.name} já está rodando. Pergunte "como está?" para ver o progresso.`;
    void startRun(r.id).then((x) => { if (!x.ok && x.error) void tgBot?.broadcast(`⚠️ ${r.name}: ${x.error.slice(0, 300)}`); }).catch(() => {});
    return `▶ Retomando ${r.name} (cenas prontas vêm do cache).`;
  },
  edit: async (ref, set) => {
    const r = await tgFind(ref); if (!r) return notFound(ref);
    const e = editPatch(set);
    if (!e.changes.length) return `Nada para mudar${e.ignored.length ? ` (não sei editar: ${e.ignored.join(', ')})` : ''}.`;
    if (running.has(r.id)) {
      const others = Object.keys(e.patch).filter((k) => k !== 'maxProductionMin').length + (e.remixSimilarity !== undefined ? 1 : 0);
      const live = 'maxProductionMin' in e.patch && liveLimits.get(r.id)?.(Number(e.patch.maxProductionMin));
      if (live && !others) return `✏️ ${r.name}: ${e.changes.join(' · ')} (vale já nesta execução).`;
      return `${r.name} está rodando${live ? ' (o tempo máximo já mudou)' : ''}. Para mudar o resto, diga "para o ${r.name}", peça a mudança e depois "continua".`;
    }
    if (Object.keys(e.patch).length) ops.updateProject(settings, r.id, e.patch as Parameters<typeof ops.updateProject>[2]);
    if (e.remixSimilarity !== undefined) { const p = ops.readProject(settings, r.id); p.remixSimilarity = e.remixSimilarity; ops.saveProjectFile(settings, p); }
    send({ t: 'telegram.changed' } as never);
    return `✏️ ${r.name}: ${e.changes.join(' · ')}${e.ignored.length ? `\n(ignorado: ${e.ignored.join(', ')})` : ''}`;
  },
  skillName: (id) => (id ? lib.getSkill(settings, id)?.name : undefined),
  configs: () => listProjectConfigs(settings).map((c) => {
    let remix = false; try { remix = /remix/i.test(readProjectConfig(settings, c.id).project.skillId ?? ''); } catch { /* ilegível */ }
    return { id: c.id, name: c.name, detail: c.skill ?? c.route, remix };
  }),
};

/** Aviso de progresso no Telegram ao cruzar 25/50/75% das cenas. */
function tgProgress(id: string, ev: { mode?: string; done: number; total: number }) {
  if (!tgBot?.running || ev.mode !== 'scenes' || !ev.total) return;
  const pct = Math.round((ev.done / ev.total) * 100);
  const m = milestoneCrossed(tgMilestones.get(id) ?? 0, pct);
  if (!m) return;
  tgMilestones.set(id, m);
  try { void tgBot.notifyProgress(tgStatusOf(id)).catch(() => {}); } catch { /* projeto ilegível */ }
}

function startTelegram(): void {
  if (!tgBot) {
    tgBot = new TelegramBot({
      config: () => settings.telegram,
      saveConfig: (c) => { settings.telegram = c; saveSettings(settings); send({ t: 'telegram.changed' } as never); },
      rows: async () => (await projectsDigest()).rows,
      createProject: quickProject,
      runProject: (id) => { void startRun(id).catch((e) => console.error(`[Telegram] ${id}: ${(e as Error).message}`)); },
      runBatch: (ids) => {
        /* já há um lote: estes rodam em fila (um por vez), não todos juntos disputando a GPU */
        if (batch) { void (async () => { for (const id of ids) await startRun(id).catch(() => undefined); })(); return; }
        void runBatchPersisted(ids, 1).catch(() => undefined);
      },
      approve: (id, ok) => { const w = approvals.get(id); if (!w) return false; approvals.delete(id); w(ok); send({ t: 'telegram.approved', projectId: id, ok } as never); return true; },
      storyboardPng: (id) => storyboardPng(id),
      assistant: async (conv, text) => assistantTurn(settings, conv, text, {
        projects: (await projectsDigest()).text,
        actions: agentInstructions(lib.listSkills(settings).map((k) => `${k.id}: ${k.name}`)),
      }),
      agent: tgAgent,
      log: (l) => { console.log(`[FilmForge] ${l}`); send({ t: 'telegram.log', line: l } as never); },
    });
  }
  if (settings.telegram?.enabled && settings.telegram.token) tgBot.start();
}

/** custo estimado por vídeo (selo $): preços do clone associado ao canal do projeto, se houver; senão os padrões */
function costOfProject(pr: Project): { perVideo: number; currency: string; lines: Array<{ item: string; qty: string; cost: number }>; assumptions: string[] } | undefined {
  try {
    let rates: Partial<CostRates> | undefined;
    const ch = pr.channelId ? (settings.channels ?? []).find((x) => x.id === pr.channelId) : undefined;
    if (ch?.cloneIds?.length) { const store = cloneStore(settings, app.getVersion()); for (const cid of ch.cloneIds) { const r = store.get(cid)?.business?.costInput?.rates; if (r) { rates = r; break; } } }
    const e = projectCost(pr, rates);
    return { perVideo: e.perVideo, currency: e.currency, lines: e.lines, assumptions: e.assumptions };
  } catch { return undefined; }
}

/** folga após o tempo máximo de produção: cenas em andamento terminam (e entram no cache) antes do corte */
const DEADLINE_GRACE_MIN = 10;

/** execuções pausadas esperando o usuário (storyboard): projeto → resposta */
const approvals = new Map<string, (ok: boolean) => void>();
/** execução em andamento → muda o tempo máximo na hora (false = o prazo já passou) */
const liveLimits = new Map<string, (min: number) => boolean>();
/** último marco de progresso (25/50/75) avisado no Telegram por projeto */
const tgMilestones = new Map<string, number>();

/** Storyboard em imagem: out/storyboard.png (página de largura fixa fotografada sem janela). */
async function storyboardPng(id: string): Promise<string> {
  const dir = projectDirOf(settings, id);
  const p = ops.readProject(settings, id);
  const board = readStoryboard(dir) ?? writeStoryboard(p, dir).board;
  const { html, w, h } = storyboardImageHtml(board, p.aspect ?? '16:9', dir);
  const page = path.join(dir, 'out', 'storyboard-print.html');
  fs.mkdirSync(path.dirname(page), { recursive: true });
  fs.writeFileSync(page, html);
  const out = path.join(dir, 'out', 'storyboard.png');
  await snapHtml(page, out, { w, h });
  return out;
}

/* ───────── lote que sobrevive a reinício ─────────
 * O andamento do lote fica em <userData>/batch-state.json. Fechar o app ou reiniciar o PC no meio: ao abrir de novo,
 * o lote continua com os projetos que faltam (cada um retoma do cache, do ponto onde parou). Cancelar apaga o arquivo. */
const batchStateFile = () => path.join(app.getPath('userData'), 'batch-state.json');
async function runBatchPersisted(ids: string[], concurrency = 1, only?: Only, resumed?: BatchState): Promise<BatchJob[]> {
  if (batch) throw new Error('já existe um lote em andamento');
  const st: BatchState = resumed ?? { ids: [...ids], done: {}, concurrency, only, retries: Math.max(0, Math.min(3, settings.batchRetries ?? 1)), startedAt: new Date().toISOString() };
  /* IMAGENS PRIMEIRO: com rotas que separam os quadros (params.batchPhase = 'frames'), a 1ª passada faz só os quadros de
     TODOS os projetos e a 2ª os vídeos — o modelo de imagem (Qwen no Wan2GP) e o de vídeo (H3) carregam uma vez cada */
  const frameSteps = (id: string): string[] => { try { return framePhaseSteps(ops.readProject(settings, id).route); } catch { return []; } };
  if (!st.only && settings.batchFramesFirst !== false && (st.phase ?? 'frames') === 'frames') {
    const withFrames = st.ids.filter((id) => frameSteps(id).length);
    if (withFrames.length) {
      st.phase = 'frames';
      writeBatchState(batchStateFile(), st);
      send({ t: 'log', line: `▶ lote: 1ª passada — quadros de ${withFrames.length} projeto(s); os vídeos vêm depois` } as EngineEvent);
      const r1 = new BatchRunner((id) => startRun(id, { stepIds: frameSteps(id) }), (e) => send(e), (id) => running.get(id)?.abort(),
        (job) => { st.done[job.id] = !!job.ok; writeBatchState(batchStateFile(), st); }, () => guruQuotaResetAt());
      batch = r1;
      try { await r1.run(withFrames.filter((id) => st.done[id] !== true), concurrency, st.retries); } finally { batch = null; }
      if (r1.isCancelled) { writeBatchState(batchStateFile(), undefined); return []; }
      send({ t: 'log', line: '▶ lote: 2ª passada — vídeos' } as EngineEvent);
    }
    st.phase = 'all'; st.done = {};
    resumed = undefined;
  }
  writeBatchState(batchStateFile(), st);
  const runner = new BatchRunner((id) => startRun(id, only), (e) => send(e), (id) => running.get(id)?.abort(),
    (job) => { st.done[job.id] = !!job.ok; writeBatchState(batchStateFile(), st); }, () => guruQuotaResetAt());
  batch = runner;
  try {
    const jobs = await runner.run(resumed ? batchPending(st) : ids, concurrency, st.retries);
    /* terminou (ou foi cancelado): nada a retomar. Fechar o app no meio NÃO chega aqui — o arquivo fica */
    writeBatchState(batchStateFile(), undefined);
    return jobs;
  } finally { batch = null; }
}
/** Na abertura: lote interrompido por reinício/fechamento continua sozinho (depois de dar tempo ao ComfyUI/Wan2GP subirem). */
function resumeInterruptedBatch(delayMs = 45_000): void {
  const st = readBatchState(batchStateFile());
  if (!st) return;
  const pending = batchPending(st).filter((id) => { try { return fs.existsSync(path.join(projectDirOf(settings, id), 'project.json')); } catch { return false; } });
  if (!pending.length) { writeBatchState(batchStateFile(), undefined); return; }
  if ((st.resumes ?? 0) >= 5) { writeBatchState(batchStateFile(), undefined); console.warn('[lote] retomado 5 vezes sem terminar: descartado'); return; }
  st.resumes = (st.resumes ?? 0) + 1;
  /* cenas já geradas ficam no cache do projeto (gravado a cada cena): a retomada só gera as que faltam */
  const ready = pending.map((id) => {
    try {
      const p = ops.readProject(settings, id);
      const done = p.scenes.filter((sc) => (sc.artifacts?.['video'] ?? sc.artifacts?.['image'] ?? []).some((x) => fs.existsSync(x))).length;
      return `${p.name}: ${done}/${p.scenes.length} cenas prontas`;
    } catch { return id; }
  });
  const msg = `lote interrompido (reinício/fechamento): continua em ${Math.round(delayMs / 1000)} s com ${pending.length} de ${st.ids.length} projeto(s), aproveitando as cenas já geradas — ${ready.join(' · ')}`;
  console.log('[lote] ' + msg);
  setTimeout(() => {
    send({ t: 'log', line: '▶ ' + msg } as EngineEvent);
    void tgBot?.broadcast(`▶ ${msg}`).catch(() => {});
    if (batch) return;
    void runBatchPersisted(st.ids, st.concurrency || 1, st.only as Only | undefined, st).catch((e) => console.error('[lote] ' + (e as Error).message));
  }, delayMs).unref?.();
}

async function startRun(id: string, only?: Only, noCache = false): Promise<{ ok: boolean; error?: string }> {
  if (running.has(id)) return { ok: false, error: 'projeto já em execução' };
  const project: Project = ops.readProject(settings, id);
  if (!project.route) return { ok: false, error: 'projeto sem rota' };
  /* bypass de executor do projeto: vale só nesta execução (a rota gravada não muda) */
  /* thumbnail com modelo de imagem (referência/modelo do projeto ou do canal): Flow AI com a imagem do modelo → Z-Image local */
  const runRouteEff = applyBypass(thumbStyleImage(settings, project) ? preferStyleBindings(project.route) : project.route, project.executorBypass);

  /* ── parâmetros efetivos + log ficam gravados no projeto ─────────── */
  const conc = Math.max(0, Math.min(8, Math.round(project.sceneConcurrency ?? settings.defaults?.sceneConcurrency ?? 0)));
  project.params = {
    routeId: project.route.id, routeName: project.route.name, skillId: project.skillId,
    quality: project.quality, aspect: project.aspect, targetDurationSec: project.targetDurationSec,
    language: project.language, sceneConcurrency: conc, maxProductionMin: project.maxProductionMin,
    plugins: project.plugins,
    executorBypass: project.executorBypass?.enabled ? project.executorBypass : undefined,
    steps: runRouteEff.steps.map((s) => ({ id: s.id, kind: s.kind, scope: s.scope, binding: s.bindings.map(bindingLabel).join(' | ') })),
  };
  project.log = [...(project.log ?? []).slice(-600), `── execução ${new Date().toLocaleString('pt-BR')} ──`];
  const bp = project.executorBypass;
  if (bp?.enabled) project.log.push(`⚡ bypass de executor: ${bp.binding.harness}${bp.binding.model ? '/' + bp.binding.model : ''} ${bp.exclusive ? 'SOZINHO' : 'à frente'} em ${bypassTargets(project.route, bp).join(', ') || 'nenhuma etapa'}`);
  const stamp = () => new Date().toISOString().slice(11, 19);
  const tag = (ev: { sceneId?: string; stepId?: string }) => `${ev.sceneId ? ev.sceneId + ' · ' : ''}${ev.stepId ?? ''}`.trim();
  const persistLog = () => {
    if (project.log && project.log.length > 900) project.log = project.log.slice(-800);
    /* sem tocar no scenes.json: durante a execução quem carrega as cenas é o motor (gravar a lista da memória,
       ainda vazia, no instante em que o plano termina apagava o plano recém-escrito) */
    try { ops.saveProjectFile(settings, project, { scenes: false }); } catch { /* o motor também grava */ }
  };
  const emitEvent = (ev: EngineEvent) => {
    switch (ev.t) {
      case 'run.start': project.log!.push(`${stamp()} ▶ execução iniciada`); break;
      case 'log': project.log!.push(`${stamp()} ${ev.line}`); break;
      case 'step.done': project.log!.push(`${stamp()} ✓ ${tag(ev)} → ${ev.binding}`); break;
      case 'step.cache_hit': project.log!.push(`${stamp()} ✓ cache ${tag(ev)}`); break;
      case 'step.failed': project.log!.push(`${stamp()} ✗ ${tag(ev)}: ${ev.reason}`); break;
      case 'step.skipped': project.log!.push(`${stamp()} pulado ${tag(ev)}: ${ev.reason}`); break;
      case 'step.fallback': project.log!.push(`${stamp()} ⤵ ${tag(ev)}: ${ev.from} → ${ev.to} (${ev.reason})`); break;
      case 'run.preflight':
        project.log!.push(`${stamp()} ▸ pré-checagem: ${ev.steps.map((s) => `${s.id}=${s.binding}${s.harness ? ` (${s.harness}${s.model ? '/' + s.model : ''})` : ''}${s.ok === false ? ' ⚠' : ''}`).join(' · ')}`);
        break;
      case 'run.done': project.log!.push(`${stamp()} ${ev.ok ? '■ concluído' : `■ falhou: ${ev.error}`}`); persistLog();
        void tgBot?.notifyRun({ id, name: project.name, ok: ev.ok, error: ev.ok ? undefined : ev.error, thumbnail: path.join(projectDirOf(settings, id), 'out', 'thumbnail.png') }).catch(() => {});
        break;
      case 'run.progress':
        progressByProject.set(id, { done: ev.done, total: ev.total, mode: ev.mode, etaMs: ev.etaMs, elapsedMs: ev.elapsedMs, label: ev.label, at: new Date().toISOString() });
        tgProgress(id, ev);
        if (ev.done >= ev.total) persistLog();
        break;
    }
    send({ ...ev, projectId: id } as EngineEvent & { projectId: string });
  };

  const ac = new AbortController();
  const drain = new AbortController();
  running.set(id, ac);
  /* indicador imediato: o `run.start` do motor só sai quando a rota começa e, antes disso (captura de links,
     transcrição dos anexos, pré-checagem), a execução podia passar minutos sem nenhum sinal na tela */
  emitEvent({ t: 'run.start', projectId: id });
  let limitMin = project.maxProductionMin ?? 0;
  let timedOut = false;
  const limitMsg = () => `tempo máximo de produção (${limitMin} min) atingido. O que já foi gerado fica em cache: execute de novo para continuar ou aumente o limite.`;
  /* prazo: primeiro para de começar cenas novas; as que estão rodando têm uma folga para terminar e entrar no cache */
  let hardStop: ReturnType<typeof setTimeout> | undefined;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  const t0 = Date.now();
  /* (re)arma o prazo; mudar o limite DURANTE a execução (editor ou Telegram) vale na hora, contando do início */
  const armDeadline = (min: number) => {
    if (deadline) clearTimeout(deadline);
    deadline = undefined;
    limitMin = Math.max(0, Math.round(min));
    if (timedOut || limitMin <= 0) return;
    deadline = setTimeout(() => {
      timedOut = true;
      emitEvent({ t: 'log', line: `tempo máximo (${limitMin} min) atingido: nenhuma cena nova começa; as em andamento têm até ${DEADLINE_GRACE_MIN} min para terminar` });
      drain.abort(new Error(limitMsg()));
      hardStop = setTimeout(() => ac.abort(new Error(limitMsg())), DEADLINE_GRACE_MIN * 60_000);
    }, Math.max(1000, limitMin * 60_000 - (Date.now() - t0)));
  };
  armDeadline(limitMin);
  liveLimits.set(id, (min) => {
    if (timedOut) return false;
    project.maxProductionMin = min > 0 ? Math.round(min) : 0;
    armDeadline(min);
    emitEvent({ t: 'log', line: min > 0 ? `tempo máximo desta execução mudou para ${Math.round(min)} min` : 'tempo máximo desta execução: sem limite' });
    return true;
  });
  if (limitMin > 0) emitEvent({ t: 'log', line: `tempo máximo desta execução: ${limitMin} min` });
  let res: { ok: boolean; error?: string } = { ok: false };
  try {
    /* aprovação na tela (storyboard): a execução espera a resposta; cancelar a execução conta como "não" */
    const approve = (stepId: string) => new Promise<boolean>((resolve) => {
      approvals.get(id)?.(false);
      const done = (ok: boolean) => { ac.signal.removeEventListener('abort', onAbort); approvals.delete(id); resolve(ok); };
      const onAbort = () => done(false);
      ac.signal.addEventListener('abort', onAbort, { once: true });
      approvals.set(id, done);
      emitEvent({ t: 'log', line: `⏸ aguardando sua aprovação (${stepId}) — abra o storyboard e aprove para continuar` });
      /* storyboard também em IMAGEM (out/storyboard.png) para ver/compartilhar enquanto espera */
      void storyboardPng(id).then((f) => { emitEvent({ t: 'log', line: `🖼 storyboard em imagem: ${f}` }); return f; })
        .catch((e) => { emitEvent({ t: 'log', line: `storyboard em imagem indisponível (${(e as Error).message.slice(0, 120)})` }); return undefined; })
        /* Telegram: o storyboard vai com ✅/❌ — a resposta chega em approvals (mesma promessa da tela) */
        .then((png) => tgBot?.askApproval({ id, name: project.name, stepId, png }).catch(() => {}));
      /* sem janela (--run-project): a resposta vem por arquivo — out/approve.json com {"ok": true|false} */
      if (headless) {
        const f = path.join(projectDirOf(settings, id), 'out', 'approve.json');
        emitEvent({ t: 'log', line: `sem janela: grave ${f} com {"ok": true} para aprovar (ou false para reprovar)` });
        const tick = setInterval(() => {
          if (!approvals.has(id)) { clearInterval(tick); return; }
          try { const j = JSON.parse(fs.readFileSync(f, 'utf8')) as { ok?: boolean }; fs.rmSync(f, { force: true }); clearInterval(tick); done(!!j.ok); } catch { /* ainda não respondeu */ }
        }, 2000);
      }
    });
    /* PRÉ-VÔO (catálogo): perfil do gerador válido (um guia de família, nunca quatro) + disclosure contínuo
       para quem publica. Erro aqui = job não agendado, antes de gastar crédito. */
    try {
      if (project.generator_profile) {
        const check = validateGeneratorProfile(project.generator_profile);
        for (const w of check.warnings) emitEvent({ t: 'log', line: `⚠ pré-vôo gerador: ${w}` } as EngineEvent);
        if (!check.ok) {
          const msg = `pré-vôo do gerador falhou: ${check.errors.join('; ')}`;
          emitEvent({ t: 'log', line: msg } as EngineEvent);
          res = { ok: false, error: msg };
          return res;
        }
      }
      const publishes = (project.route?.steps ?? []).some((s) => s.enabled && s.kind === 'publish');
      const gate = disclosureGate({ disclosure: project.disclosure, publishes });
      for (const w of gate.warnings) emitEvent({ t: 'log', line: `⚠ ${w}` } as EngineEvent);
      if (!gate.ok) {
        const msg = gate.errors.join('; ');
        emitEvent({ t: 'log', line: msg } as EngineEvent);
        res = { ok: false, error: msg };
        return res;
      }
    } catch (e) { emitEvent({ t: 'log', line: `pré-vôo indisponível (${(e as Error).message.slice(0, 140)})` } as EngineEvent); }
    const deps = { settings, emit: emitEvent, approve, executors: createExecutors({ workflowsDir: workflowsDir(), toolsDir: toolsDir(), renderHtml, snapHtml, kitRender: { host: kitHost, frames: renderKitFrames } }) };
    /* skill de link: abre a página da ideia no navegador invisível, lê o conteúdo e grava a rolagem (anexos web/) */
    if (project.skill?.linkCapture) {
      try {
        if (await captureLink({ project, projectDir: projectDirOf(settings, id), ffmpeg: settings.ffmpeg, signal: ac.signal, log: (line) => emitEvent({ t: 'log', line }) }))
          ops.saveProjectFile(settings, project, { scenes: false });
      } catch (e) { emitEvent({ t: 'log', line: `⚠ não foi possível capturar o link (${(e as Error).message.slice(0, 200)}) — o vídeo segue só com a ideia` }); }
    }
    /* vídeos/áudios anexados: transcreve uma vez para a narração saber o que eles mostram e o plano escolher os trechos */
    if ((project.attachments ?? []).some((a) => (a.kind === 'video' || a.kind === 'audio') && !a.file.startsWith('web/'))) {
      try {
        await attachments.ensureAttachmentTranscripts({ settings, project, projectDir: projectDirOf(settings, id), toolsDir: toolsDir(), signal: ac.signal, log: (line) => emitEvent({ t: 'log', line }) });
      } catch (e) { emitEvent({ t: 'log', line: `aviso: não foi possível transcrever os anexos (${(e as Error).message.slice(0, 160)})` }); }
    }
    res = await runRoute({ project, route: runRouteEff, projectDir: projectDirOf(settings, id), signal: ac.signal, drain: drain.signal, only, noCache, deps });
    /* qualidade "ultra": a revisão aponta cenas com problema → refaz só essas cenas + montagem (rodadas limitadas) */
    for (let guardN = 0; res.ok && !ac.signal.aborted && !drain.signal.aborted && guardN < 3; guardN++) {
      const fix = autoFixPlan(project, projectDirOf(settings, id));
      if (!fix) break;
      project.autoFixRounds = (project.autoFixRounds ?? 0) + 1;
      emitEvent({ t: 'log', line: `correção automática (rodada ${project.autoFixRounds}): nota ${fix.score} < ${fix.minScore} → refazendo ${fix.sceneIds.join(', ')}` });
      res = await runRoute({ project, route: runRouteEff, projectDir: projectDirOf(settings, id), signal: ac.signal, drain: drain.signal, only: { stepIds: fix.stepIds, sceneIds: fix.sceneIds }, noCache: false, deps });
      if (res.ok) {   // depois de refazer as cenas, monta e revisa o vídeo inteiro de novo
        res = await runRoute({ project, route: runRouteEff, projectDir: projectDirOf(settings, id), signal: ac.signal, drain: drain.signal, only: { stepIds: fix.finalSteps }, noCache: false, deps });
      }
    }
    if (timedOut) res = { ok: false, error: limitMsg() };
    /* STORYBOARD EM PNG na pasta do projeto: skill com storyboard (ou projeto com storyboard ligado) sempre deixa
       out/storyboard.png — o plano inteiro numa imagem, com tempos, descrição e a imagem de cada quadro. */
    try {
      const fresh = ops.readProject(settings, id);
      /* skill da BIBLIOTECA (a definição atual) também vale: o projeto guarda uma cópia da skill da época */
      const libSkill = fresh.skillId ? lib.getSkill(settings, fresh.skillId) : undefined;
      if (fresh.skill?.storyboard || libSkill?.storyboard || fresh.storyboard?.enabled) {
        const png = await storyboardPng(id);
        emitEvent({ t: 'log', line: `🎞 storyboard em PNG: ${path.relative(projectDirOf(settings, id), png)}` });
      }
    } catch (e) { emitEvent({ t: 'log', line: `storyboard em PNG não gerado (${(e as Error).message.slice(0, 140)})` }); }
    return res;
  } finally {
    if (deadline) clearTimeout(deadline);
    if (hardStop) clearTimeout(hardStop);
    running.delete(id);
    liveLimits.delete(id);
    tgMilestones.delete(id);
    persistLog();
    try { recordRun(settings, id, t0, Date.now(), res.ok); await ensureFirstFrame(settings, id); } catch { /* não bloqueia */ }
    /* pasta "publicar": vídeo com título sugestivo, thumbnail, título, descrição, tags e capítulos */
    if (res.ok) try { await publishKit(id); } catch (e) { emitEvent({ t: 'log', projectId: id, line: `aviso: pasta de publicação não gerada (${(e as Error).message.slice(0, 160)})` } as EngineEvent); }
    if (res.ok && (!only?.stepIds?.length || only.stepIds.includes('review'))) void autoFixAfterReview(id).catch((e) => emitEvent({ t: 'log', projectId: id, line: `revisor: correção automática interrompida (${(e as Error).message.slice(0, 160)})` } as EngineEvent));
  }
}

/* REVISOR (agente da skill): rodadas de correção já feitas por projeto */
const fixRounds = new Map<string, number>();
/**
 * Depois da revisão: se a nota ficou abaixo do mínimo e o revisor marcou cenas para refazer, o app refaz SÓ essas cenas
 * (vídeo sem cache, com o plano corrigido pelo revisor em scenes.json), remonta e revisa de novo — até 2 rodadas.
 */
async function autoFixAfterReview(id: string): Promise<void> {
  const p = ops.readProject(settings, id);
  const rv = p.route?.steps.find((s) => s.enabled && s.kind === 'review');
  const params = (rv?.params ?? {}) as Record<string, unknown>;
  const agentOn = BUILTIN_AGENTS.some((a) => p.skillId && (a.autoSkills ?? []).includes(p.skillId) && (a.handles ?? []).includes('review'));
  if (!rv || (!agentOn && !params['autoFix']) || params['autoFix'] === false) return;
  const maxRounds = Number(params['maxFixRounds'] ?? 2), minScore = Number(params['minScore'] ?? 8);
  const dir = projectDirOf(settings, id);
  let review: { score?: number; scenes?: Array<{ id?: string; redo?: boolean; issue?: string }> } = {};
  try { review = JSON.parse(fs.readFileSync(path.join(dir, 'review.json'), 'utf8')); } catch { try { review = JSON.parse(fs.readFileSync(path.join(dir, 'out', 'review.json'), 'utf8')); } catch { return; } }
  const round = fixRounds.get(id) ?? 0;
  const ids = new Set(p.scenes.map((s) => s.id));
  const redo = [...new Set((review.scenes ?? []).filter((s) => s.redo !== false && s.id && ids.has(s.id)).map((s) => s.id!))];
  if ((Number(review.score) || 0) >= minScore || !redo.length || round >= maxRounds) {
    fixRounds.delete(id);
    send({ t: 'log', projectId: id, line: `🧐 revisor: nota ${review.score ?? '?'}${redo.length && round >= maxRounds ? ` — limite de ${maxRounds} rodada(s) de correção atingido; cenas ainda marcadas: ${redo.join(', ')}` : ' — sem cenas a refazer'}` } as EngineEvent);
    return;
  }
  fixRounds.set(id, round + 1);
  send({ t: 'log', projectId: id, line: `🧐 revisor: nota ${review.score ?? '?'} (< ${minScore}) — rodada ${round + 1}/${maxRounds}: refazendo ${redo.join(', ')}` } as EngineEvent);
  /* o revisor corrige o plano dessas cenas em scenes.json: aplica no projeto antes de gerar */
  try {
    const plan = JSON.parse(fs.readFileSync(path.join(dir, 'scenes.json'), 'utf8')) as Array<Record<string, unknown>>;
    for (const s of p.scenes) {
      if (!redo.includes(s.id)) continue;
      const np = plan.find((x) => x['id'] === s.id); if (!np) continue;
      const shots = normalizeShots(np['shots']); if (shots?.length) s.shots = shots;
      for (const k of ['setting', 'soundscape'] as const) if (typeof np[k] === 'string' && (np[k] as string).trim()) s[k] = (np[k] as string).trim();
      if (Array.isArray(np['props'])) s.props = (np['props'] as unknown[]).map(String).slice(0, 4);
      if (np['wardrobe'] && typeof np['wardrobe'] === 'object' && !Array.isArray(np['wardrobe'])) s.wardrobe = Object.fromEntries(Object.entries(np['wardrobe'] as Record<string, unknown>).filter(([, v]) => typeof v === 'string' && v.trim()).map(([k, v]) => [k, String(v).trim()]));
      s.status = {}; s.artifacts = {};
    }
    ops.saveProjectFile(settings, p);
  } catch (e) { send({ t: 'log', projectId: id, line: `revisor: plano corrigido não lido (${(e as Error).message.slice(0, 120)}) — refazendo com o plano atual` } as EngineEvent); }
  const r1 = await startRun(id, { stepIds: ['video'], sceneIds: redo }, true);
  if (!r1.ok) { fixRounds.delete(id); return; }
  const fin = (p.route?.steps ?? []).filter((s) => s.enabled && ['subtitles', 'edit', 'review', 'metadata', 'thumbnail'].includes(s.kind)).map((s) => s.id);
  await startRun(id, { stepIds: fin }, true);
}

/* post da comunidade do YouTube (texto na língua do projeto + imagem 1:1): uma geração por projeto de cada vez */
const postRuns = new Map<string, Promise<unknown>>();
async function makeCommunityPost(id: string, force = false): Promise<void> {
  const dir = projectDirOf(settings, id);
  if (!fs.existsSync(path.join(dir, 'out', 'final.mp4'))) throw new Error('ainda não há vídeo final (out/final.mp4): renderize o final primeiro');
  if (!force && !communityPostStale(dir)) return;
  const busy = postRuns.get(id);
  if (busy) { await busy; return; }
  const job = (async () => {
    const p = ops.readProject(settings, id), final = path.join(dir, 'out', 'final.mp4');
    const secs = await ff.duration(settings.ffprobe, final).catch(() => 0);
    const executors = createExecutors({ workflowsDir: workflowsDir(), toolsDir: toolsDir(), renderHtml, snapHtml, kitRender: { host: kitHost, frames: renderKitFrames } });
    await generateCommunityPost({ settings, executors, projectDir: dir, project: p, durationSec: secs || undefined, log: (line) => send({ t: 'log', projectId: id, line } as EngineEvent) });
  })();
  postRuns.set(id, job);
  try { await job; } finally { postRuns.delete(id); }
}

async function publishKit(id: string, withPost = true) {
  const dir = projectDirOf(settings, id), final = path.join(dir, 'out', 'final.mp4');
  const secs = fs.existsSync(final) ? await ff.duration(settings.ffprobe, final).catch(() => 0) : 0;
  if (withPost && fs.existsSync(final) && communityPostStale(dir)) {
    try { await makeCommunityPost(id); } catch (e) { send({ t: 'log', projectId: id, line: `aviso: post da comunidade não gerado (${(e as Error).message.slice(0, 160)})` } as EngineEvent); }
  }
  const r = writePublishKit(dir, ops.readProject(settings, id), secs || undefined);
  if (r) send({ t: 'log', projectId: id, line: `📦 pronto para publicar: ${path.relative(dir, r.video)} + thumbnail, título, descrição e tags (out/publicar)` } as EngineEvent);
  return r;
}

/** Faixa de efeitos da cena como artefato (a prévia do editor toca junto com a narração). */
function setSfxArtifact(p: Project, sc: Project['scenes'][number], dir: string) {
  const f = path.join(dir, 'scenes', sc.id, 'audio', 'sfx.wav');
  const key = p.route?.steps.find((st) => st.kind === 'sfx')?.id ?? 'sfx';
  if (sfx.validWav(f)) { sc.artifacts[key] = [f]; sc.status[key] = 'done'; } else delete sc.artifacts[key];
}
const idle = (id: string) => { if (running.has(id)) throw new Error('o projeto está em execução; aguarde ou cancele'); };

/**
 * Plano da correção automática (qualidade "ultra"): lê review.json; se a nota ficou abaixo
 * do mínimo e ainda há rodadas, grava a correção em scene.notes, muda a variação (novo
 * seed/cache) e devolve as etapas a refazer.
 */
function autoFixPlan(p: Project, dir: string): { score: number; minScore: number; sceneIds: string[]; stepIds: string[]; finalSteps: string[] } | undefined {
  const rv = p.route?.steps.find((s) => s.kind === 'review' && s.scope === 'project' && s.enabled && (s.params as Record<string, unknown>)?.['autoFix'] === true);
  if (!rv) return undefined;
  const prm = rv.params as Record<string, unknown>;
  const minScore = Number(prm['minScore'] ?? 7), maxRounds = Number(prm['maxRounds'] ?? 1);
  if ((p.autoFixRounds ?? 0) >= maxRounds) return undefined;
  let j: { score?: number; scenes?: Array<{ id?: string; fix?: string; issue?: string }> };
  try { j = JSON.parse(fs.readFileSync(path.join(dir, 'review.json'), 'utf8')); } catch { return undefined; }
  const score = Number(j.score);
  if (!Number.isFinite(score) || score >= minScore) return undefined;
  const sceneIds: string[] = [];
  for (const it of (j.scenes ?? []).slice(0, 3)) {
    const sc = p.scenes.find((x) => x.id === it.id);
    if (!sc || !(it.fix || it.issue)) continue;
    sc.notes = [sc.notes, `Revisão: ${it.fix || it.issue}`].filter(Boolean).join(' | ').slice(0, 800);
    sc.variation = (sc.variation ?? 0) + 1;
    sceneIds.push(sc.id);
  }
  if (!sceneIds.length) return undefined;
  const steps = p.route!.steps.filter((s) => s.enabled);
  /* refaz o visual da cena (a narração só muda se o texto mudar; o cache cuida disso) */
  const stepIds = steps.filter((s) => s.scope === 'scene').map((s) => s.id);
  const finalSteps = steps.filter((s) => s.scope === 'project' && ['subtitles', 'edit', 'review', 'thumbnail'].includes(s.kind)).map((s) => s.id);
  return { score, minScore, sceneIds, stepIds, finalSteps };
}

/** Etapas de cena afetadas + montagem final. */
function finalizeSteps(p: Project, stepIds: string[], finalize: boolean): string[] {
  const out = new Set(stepIds);
  if (finalize) for (const s of p.route?.steps ?? []) if (s.kind === 'subtitles' || s.kind === 'edit') out.add(s.id);
  /* mudou o estilo/modo/humor da música (e a trilha não foi escolhida à mão): o regerar final refaz a trilha também */
  if (finalize) { try { if (soundtrack.musicStale(path.join(projectDirOf(settings, p.id), 'out'), p)) for (const s of p.route?.steps ?? []) if (s.kind === 'music' && s.enabled && !s.scope?.startsWith('scene')) out.add(s.id); } catch { /* sem pasta */ } }
  return [...out];
}

/** Configuração completa salva de projeto (rota, vozes, legenda…) + os provedores que faltarem. */
function applyProjectConfig(p: Project, cfg: ProjectConfig, password?: string) {
  const m = mergeConfigProviders(settings, cfg, password);
  if (m.added.length) { settings = m.settings; saveSettings(settings); }
  Object.assign(p, configProjectFields(cfg));
  return { added: m.added, missing: m.missing };
}

/** Cria um projeto completo (tela Novo projeto e Telegram): link do vídeo é baixado, remix exige o original, anexos, música, referências. */
type CreateInput = NewProjectInput & { seriesFormula?: string; seriesEpisodes?: number; remixMode?: Project['remixMode']; remixSimilarity?: number; remixDurationSec?: number;cloneEngine?: Project['cloneEngine']; refScriptFile?: string; refVideoFile?: string; refVideoUrl?: string; refScriptUse?: boolean; attachFiles?: string[]; thumbRef?: { file?: string; url?: string; note?: string } };
/**
 * PRÓXIMO EPISÓDIO de uma série: novo projeto com a mesma skill, rota, elenco e vozes; a série avança (+1) com o resumo
 * e o gancho deixado; o ÚLTIMO QUADRO do episódio anterior (do clipe da última cena, sem legenda queimada; na falta,
 * do final.mp4) vai para assets/user e abre a cena 1 do novo episódio.
 */
async function createNextEpisode(prevId: string, o: { run?: boolean } = {}): Promise<{ project: Project; run?: boolean }> {
  const prev = ops.readProject(settings, prevId);
  if (!prev.series) throw new Error('este projeto não é episódio de uma série');
  const dir = projectDirOf(settings, prevId);
  const final = path.join(dir, 'out', 'final.mp4');
  const lastClip = [...prev.scenes].reverse().map((sc) => (sc.artifacts?.['video'] ?? []).find((x) => /\.(mp4|mov|webm|mkv)$/i.test(x) && fs.existsSync(x))).find(Boolean);
  const src = lastClip ?? (fs.existsSync(final) ? final : undefined);
  if (!src) throw new Error(`gere o Ep. ${prev.series.episode} até o fim antes do próximo (não há vídeo para tirar o último quadro)`);
  let script = '';
  for (const f of ['script.md', path.join('out', 'script.md')]) { try { script = fs.readFileSync(path.join(dir, f), 'utf8'); break; } catch { /* próximo */ } }
  const n = prev.series.episode + 1;
  const series = nextEpisodeSeries(prev, script);
  const hook = nextHookOf(script) ?? prev.series.cliffhanger;
  const p = await createProjectFull({
    name: episodeName(prev.series.title, n), videoType: prev.videoType, skillId: prev.skillId, aspect: prev.aspect, targetDurationSec: prev.targetDurationSec,
    language: prev.language, quality: prev.quality, channelId: prev.channelId, maxProductionMin: prev.maxProductionMin, sceneConcurrency: prev.sceneConcurrency,
    idea: [`Episódio ${n} da série "${prev.series.title}".`, hook ? `Comece respondendo (só em parte) ao gancho: ${hook}` : '', `Premissa da série: ${prev.idea.replace(/^Episódio \d+ da série[^\n]*\n?/i, '').slice(0, 800)}`].filter(Boolean).join('\n'),
  } as CreateInput);
  /* mesma produção: rota (com os executores escolhidos), elenco congelado, vozes, paleta, estilo e legendas */
  const keep = ['route', 'characters', 'cast', 'narrationVoice', 'palette', 'styleRef', 'subtitles', 'executorBypass', 'h3Speech', 'h3SpeechMode', 'variants', 'thumbnailTemplate', 'plugins', 'memories'] as const;
  for (const k of keep) if ((prev as unknown as Record<string, unknown>)[k] !== undefined) (p as unknown as Record<string, unknown>)[k] = JSON.parse(JSON.stringify((prev as unknown as Record<string, unknown>)[k]));
  /* último quadro → abertura do novo episódio */
  const rel = path.join('assets', 'user', `abertura-ep${n}.png`);
  const out = path.join(projectDirOf(settings, p.id), rel);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  try { await ff.run(settings.ffmpeg, ['-y', '-sseof', '-0.15', '-i', src, '-frames:v', '1', '-update', '1', out]); } catch { /* clipe curto: tenta do fim exato */ }
  if (!fs.existsSync(out)) await ff.run(settings.ffmpeg, ['-y', '-i', src, '-vf', 'reverse', '-frames:v', '1', out]).catch(() => undefined);
  p.series = { ...series, openingFrame: fs.existsSync(out) ? rel.split(path.sep).join('/') : undefined };
  ops.saveProjectFile(settings, p);
  send({ t: 'log', projectId: p.id, line: `🔁 ${p.name}: continua do último quadro do Ep. ${n - 1}${hook ? ` — gancho: ${hook.slice(0, 140)}` : ''}` } as EngineEvent);
  if (o.run !== false) void startRun(p.id).catch((e) => console.error(`[série] ${p.id}: ${(e as Error).message}`));
  return { project: p, run: o.run !== false };
}

/**
 * ➕ PARTE N de um projeto que não é série (ex.: gibi em várias partes): o usuário escolhe as páginas/arquivos novos e o
 * projeto nasce com o mesmo elenco congelado (personagens, cenários, objetos), rota, vozes, estilo e legendas. Não começa a
 * gerar sozinho — o usuário confere a ideia e as páginas antes de executar.
 */
async function createNextPart(prevId: string): Promise<{ project?: Project; canceled?: boolean }> {
  const prev = ops.readProject(settings, prevId);
  const name = nextPartName(prev.name);
  const remix = /remix/i.test(prev.skillId ?? '');
  const opts = { title: remix ? `${name}: vídeo original da nova parte (e anexos)` : `${name}: roteiro, páginas do gibi ou storyboard da nova parte`, properties: ['openFile', 'multiSelections'] as Array<'openFile' | 'multiSelections'>,
    filters: [{ name: 'Roteiro, imagens, PDF e vídeos', extensions: ['txt', 'md', 'srt', 'jpg', 'jpeg', 'png', 'webp', 'pdf', 'mp4', 'mov', 'mkv', 'webm', 'm4v'] }, { name: 'Todos', extensions: ['*'] }] };
  const r = win ? await dialog.showOpenDialog(win, opts) : await dialog.showOpenDialog(opts);
  if (r.canceled || !r.filePaths.length) return { canceled: true };
  const pick = splitNextPartFiles(r.filePaths, remix);
  if (remix && !pick.refVideoFile) throw new Error(`${name}: o remix precisa do vídeo original da parte nova — escolha o vídeo (mp4, mov, mkv ou webm) junto com os anexos.`);
  const p = await createProjectFull({
    name, videoType: prev.videoType, skillId: prev.skillId, aspect: prev.aspect, targetDurationSec: prev.targetDurationSec,
    language: prev.language, quality: prev.quality, channelId: prev.channelId, maxProductionMin: prev.maxProductionMin, sceneConcurrency: prev.sceneConcurrency,
    idea: nextPartIdea(prev), attachFiles: pick.attachFiles.length ? pick.attachFiles : undefined, refVideoFile: pick.refVideoFile,
    remixMode: prev.remixMode, remixSimilarity: prev.remixSimilarity,
  } as CreateInput);
  const src = prev as unknown as Record<string, unknown>, dst = p as unknown as Record<string, unknown>;
  const copied = applyNextPart(prev, p, false);
  ops.saveProjectFile(settings, p);
  send({ t: 'log', projectId: p.id, line: `➕ ${p.name}: continuação de "${prev.name}" — mesmo elenco (${(p.characters ?? []).length} item(ns)), ${copied} retrato(s)/cenário(s)/objeto(s) copiados, rota e estilo; ${r.filePaths.length} arquivo(s) da parte nova. Personagens novos que o roteiro, o gibi ou o storyboard pedirem entram na bíblia.` } as EngineEvent);
  return { project: p };
}

/**
 * Herança da parte nova: todas as definições do projeto anterior (NEXT_PART_KEEP), de qual projeto continua e a cópia dos
 * retratos, cenários, objetos e estilo. fromForm (Novo projeto): o elenco é o que o usuário deixou marcado na biblioteca —
 * personagens desmarcados não voltam (nem o retrato nem a voz). Devolve quantos anexos foram copiados.
 */
function applyNextPart(prev: Project, p: Project, fromForm: boolean): number {
  const src = prev as unknown as Record<string, unknown>, dst = p as unknown as Record<string, unknown>;
  /* a parte nova escolheu OUTRA skill (ep2 do Knockout no Remix de microdrama, ep1 no Remix de vídeo): fica a rota e a skill dela;
     do anterior vêm o elenco, o estilo e o resto (antes a rota do ep1 sobrescrevia a do microdrama, 27/12) */
  const ownSkill = !!p.skillId && !!prev.skillId && p.skillId !== prev.skillId;
  const SKILL_KEYS = new Set(['route', 'routeId', 'typeId', 'skill', 'skillMix', 'skillMixSkills', 'params', 'agents', 'nameCards', 'dramaSfx', 'faceSheets']);
  for (const k of NEXT_PART_KEEP) {
    if (src[k] === undefined || (fromForm && k === 'characters') || (ownSkill && SKILL_KEYS.has(k))) continue;
    dst[k] = JSON.parse(JSON.stringify(src[k]));
  }
  const chosen = fromForm ? new Set((p.characters ?? []).map((c) => c.name.trim().toLowerCase())) : undefined;
  if (chosen && p.cast) p.cast = p.cast.filter((c) => chosen.has(String(c.speaker).trim().toLowerCase()) || !(prev.characters ?? []).some((x) => x.name.trim().toLowerCase() === String(c.speaker).trim().toLowerCase()));
  p.continuationOf = { id: prev.id, name: prev.name, part: partNumber(p.name) };
  return copyPartAssets(prev, p, chosen);
}

/** Rascunho do Novo projeto para a ➕ Parte N: nome, ideia, formato e o elenco (ids da biblioteca) do projeto anterior. */
function nextPartDraft(prevId: string) {
  const prev = ops.readProject(settings, prevId);
  const lib = new Map(characters.listCharacters(settings).map((c) => [c.id, c]));
  const libByName = (n: string) => [...lib.values()].find((c) => c.name.trim().toLowerCase() === n.trim().toLowerCase());
  const ids: string[] = [], missing: string[] = [], variants: Record<string, string> = {};
  for (const c of prev.characters ?? []) {
    const hit = lib.get(c.id) ?? libByName(c.name);
    if (!hit) { missing.push(c.name); continue; }
    if (!ids.includes(hit.id)) ids.push(hit.id);
    if (c.variant) variants[hit.id] = c.variant;
  }
  const name = nextPartName(prev.name);
  return { prevId: prev.id, prevName: prev.name, part: partNumber(name), name, idea: nextPartIdea(prev), skillId: prev.skillId, aspect: prev.aspect,
    language: prev.language, targetDurationSec: prev.targetDurationSec, visualStyle: prev.visualStyle, remixMode: prev.remixMode, remixSimilarity: prev.remixSimilarity,
    remix: /remix/i.test(prev.skillId ?? ''), characterIds: ids, variants, missing };
}

/**
 * Copia para a parte nova os arquivos do elenco da parte anterior: retratos, cenários, objetos e a imagem de estilo (anexos)
 * e os retratos gerados (assets/characters). Cada projeto fica com as próprias cópias (portátil). Devolve quantos anexos.
 */
function copyPartAssets(prev: Project, p: Project, chosen?: Set<string>): number {
  const from = projectDirOf(settings, prev.id), to = projectDirOf(settings, p.id);
  const have = new Set((p.attachments ?? []).map((a) => a.file.toLowerCase()));
  let n = 0;
  for (const a of nextPartAssets(prev.attachments)) {
    const src = path.join(from, 'assets', 'user', a.file);
    if (!fs.existsSync(src) || have.has(a.file.toLowerCase())) continue;
    if (chosen && a.use === 'character' && a.character && !chosen.has(a.character.trim().toLowerCase())) continue;
    const dst = path.join(to, 'assets', 'user', a.file);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
    p.attachments = [...(p.attachments ?? []), { ...a }];
    have.add(a.file.toLowerCase());
    n++;
  }
  const pc = path.join(from, 'assets', 'characters');
  if (fs.existsSync(pc)) {
    fs.mkdirSync(path.join(to, 'assets', 'characters'), { recursive: true });
    for (const f of fs.readdirSync(pc)) if (/\.(png|jpe?g|webp)$/i.test(f) && !fs.existsSync(path.join(to, 'assets', 'characters', f))) fs.copyFileSync(path.join(pc, f), path.join(to, 'assets', 'characters', f));
  }
  /* imagem de estilo: aponta para a cópia da parte nova, não para a pasta da anterior */
  const st = (p.attachments ?? []).find((a) => /^style-reference\./i.test(a.file));
  if (p.styleRef && st) p.styleRef = { ...p.styleRef, file: path.join(to, 'assets', 'user', st.file) };
  return n;
}

async function createProjectFull(input0: CreateInput): Promise<Project> {
  /* clonar vídeo: o motor escolhido (Viggle 2 / MiniMax H3) decide a skill e a rota */
  const input = cloneEng.withCloneEngine(input0);
  assertSkillAndRoute(input);
  /* link colado no campo do vídeo de referência sem clicar em "Baixar": baixa agora (antes o link era ignorado e o
     remix rodava sem o original — o modelo inventava outra história, "limpa") */
  /* shorts de vídeo longo: o link pode vir na ideia; sem link nem arquivo anexado não há o que cortar */
  const isShorts = input.skillId === 'shorts-de-video-longo';
  if (isShorts && !input.refVideoFile && !input.refVideoUrl?.trim()) {
    const m = /https?:\/\/\S+/i.exec(input.idea ?? '');
    if (m) input.refVideoUrl = m[0];
    else if (!(input.attachFiles ?? []).some((f) => /\.(mp4|mov|mkv|webm|m4v|avi)$/i.test(f)))
      throw new Error('Shorts de vídeo longo: cole o link do vídeo (na ideia ou em "Vídeo de referência") ou anexe o arquivo do vídeo.');
  }
  if (!input.refVideoFile && input.refVideoUrl?.trim()) {
    const u = input.refVideoUrl.trim();
    if (!/^https?:\/\/\S+$/i.test(u)) throw new Error(`link do vídeo de referência inválido: ${u}`);
    input.refVideoFile = await downloadVideo(settings, u, path.join(app.getPath('userData'), 'downloads'), undefined, (l) => send({ t: 'log', projectId: '', line: l } as EngineEvent));
  }
  /* remix SEM vídeo original não tem o que seguir: recusa já na criação */
  if (/remix/i.test(input.skillId ?? '') && !input.refVideoFile)
    throw new Error('Remix precisa do vídeo original: escolha o arquivo em "Vídeo de referência" ou cole o link do vídeo (YouTube, TikTok, Instagram…).');
  for (const f of [input.refScriptFile, input.refVideoFile]) if (f && !fs.existsSync(f)) throw new Error(`arquivo de referência não encontrado: ${f}`);
  /* skill que corta a referência na duração do projeto (série cinematográfica): o remix segue a duração do ORIGINAL —
     um original de 2 min virava episódio de 2 min. Corta no corte de cena mais perto da duração pedida. */
  {
    let sk: { trimRefToDuration?: boolean; durationSec?: number } | undefined;
    try { sk = input.skillId ? lib.getSkill(settings, input.skillId) : undefined; } catch { /* skill sem cópia na biblioteca */ }
    sk ??= NS_SKILLS.find((x) => x.id === input.skillId);
    const want = Number(input.targetDurationSec) || Number(sk?.durationSec) || 0;
    if (sk?.trimRefToDuration && input.refVideoFile && want > 0) {
      try {
        const total = await ff.duration(settings.ffprobe, input.refVideoFile);
        if (total > want + 3) {
          const { sceneCuts } = await import('./youtube');
          const at = refTrimPoint(await sceneCuts(settings.ffmpeg, input.refVideoFile), want, total);
          const dir = path.join(app.getPath('userData'), 'downloads');
          fs.mkdirSync(dir, { recursive: true });
          const out = path.join(dir, `${path.basename(input.refVideoFile).replace(/\.[^.]+$/, '')}-${Math.round(at)}s.mp4`);
          await run(settings.ffmpeg, ['-y', '-v', 'error', '-i', input.refVideoFile, '-t', at.toFixed(2), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-c:a', 'aac', '-b:a', '192k', out]);
          send({ t: 'log', projectId: '', line: `referência cortada em ${at.toFixed(1)} s (corte de cena mais perto de ${want} s; o original tem ${total.toFixed(1)} s)` } as EngineEvent);
          input.refVideoFile = out;
        }
      } catch (e) { send({ t: 'log', projectId: '', line: `aviso: não consegui cortar a referência (${(e as Error).message.slice(0, 120)}) — segue o vídeo inteiro` } as EngineEvent); }
    }
  }
  /* configuração salva com título e prompt de entrada: preenche o que veio vazio */
  if (input.configId) {
    const ci = readProjectConfig(settings, input.configId).input;
    if (ci && !input.idea?.trim() && ci.idea.trim()) input.idea = ci.idea;
    if (ci && !input.name?.trim() && ci.title.trim()) input.name = ci.title;
  }
  const p = createProject(settings, input);
  /* série de microdrama: o projeto nasce como Ep. 1 da série (fórmula escolhida no Novo projeto) */
  if (p.skillId === 'microdrama-serie' && !p.series) {
    p.series = { storyId: 'serie-' + p.id, title: p.name.replace(/\s*[—-]\s*Ep\.?\s*\d+\s*$/i, '').trim() || p.name, episode: 1,
      total: Math.max(1, Math.min(200, Math.round(Number(input.seriesEpisodes) || 10))), formula: formulaById(input.seriesFormula)?.id ?? 'vinganca' };
    ops.saveProjectFile(settings, p);
  }
  if (input.attachFiles?.length) { attachments.addAttachments(p, projectDirOf(settings, p.id), input.attachFiles); ops.saveProjectFile(settings, p); }
  /* CLONE pelo app (usuário, 02/01: "permita que eu use o link e ele baixe automaticamente"): o vídeo do link (ou o arquivo
     escolhido em Vídeo de referência) vira o anexo de vídeo do clone — antes só o MCP fazia isso e a troca não achava o vídeo */
  if (/^clonar-video/.test(p.skillId ?? '') && input.refVideoFile && !(p.attachments ?? []).some((a) => a.kind === 'video')) {
    const [a] = attachments.addAttachments(p, projectDirOf(settings, p.id), [input.refVideoFile]);
    if (a) attachments.updateAttachment(p, a.file, { use: 'reference', note: 'vídeo original do clone' });
    ops.saveProjectFile(settings, p);
  }
  /* remix: modo escolhido + o vídeo de referência também vira anexo (as falas são transcritas com tempos) */
  if (/remix/i.test(p.skillId ?? '')) {
    if (input.remixMode) p.remixMode = input.remixMode; else if (p.skill?.remixMode) p.remixMode = p.skill.remixMode;
    if (!Number.isFinite(Number(input.remixSimilarity)) && Number.isFinite(Number(p.skill?.remixSimilarity))) p.remixSimilarity = Number(p.skill!.remixSimilarity);
    if (Number(input.remixDurationSec) > 0) p.remixDurationSec = Math.round(Number(input.remixDurationSec));
    if (Number.isFinite(Number(input.remixSimilarity))) p.remixSimilarity = Math.max(0, Math.min(100, Math.round(Number(input.remixSimilarity))));
    if (input.refVideoFile && !(p.attachments ?? []).some((a) => a.kind === 'video')) {
      const [a] = attachments.addAttachments(p, projectDirOf(settings, p.id), [input.refVideoFile]);
      if (a) attachments.updateAttachment(p, a.file, { use: 'reference', note: 'vídeo original do remix (falas e ritmo)' });
    }
    ops.saveProjectFile(settings, p);
  }
  /* música do projeto: arquivo = trilha; pasta = coletânea montada aqui (faixas em ordem, transições suaves) */
  if (input.musicSource) { await applyMusicSource(p, input.musicSource, input.musicSegment); ops.saveProjectFile(settings, p); }
  /* avatar reativo: pasta de poses (avatar_neutro.png, avatar_surpreso.png…) → assets/user/avatar */
  /* configuração salva de projeto: rota (com provedores por etapa), vozes, legenda, efeitos… + provedores que faltarem */
  if (input.configId) {
    const r = applyProjectConfig(p, readProjectConfig(settings, input.configId), input.configPassword);
    ops.saveProjectFile(settings, p);
    if (r.missing.length) (p as Project & { warnings?: string[] }).warnings = [...((p as Project & { warnings?: string[] }).warnings ?? []), `configuração: falta ${r.missing.join('; ')}`];
  }
  if (input.avatarDir) { p.avatarPoses = importAvatarPoses(attachments.userDir(projectDirOf(settings, p.id)), input.avatarDir); ops.saveProjectFile(settings, p); }
  /* REMIX por link: a thumbnail do vídeo original vira o TEMPLATE da thumbnail (composição, texto, paleta), salvo se
     o usuário já deu uma referência ou escolheu um modelo de thumbnail no projeto */
  if (!input.thumbRef?.file && !input.thumbRef?.url && !input.thumbnailTemplate && /remix/i.test(p.skillId ?? '') && /^https?:\/\//i.test(input.refVideoUrl?.trim() ?? ''))
    input.thumbRef = { url: input.refVideoUrl!.trim(), note: 'template: thumbnail do vídeo original do remix' };
  /* thumbnail de referência (imagem ou link de vídeo): baixa, mede a paleta e anexa; o prompt da thumbnail segue ela */
  if (input.thumbRef?.file || input.thumbRef?.url) {
    try { await prepareThumbRef(settings, p, projectDirOf(settings, p.id), input.thumbRef, AbortSignal.timeout(90_000)); ops.saveProjectFile(settings, p); }
    catch (e) { send({ t: 'log', line: `⚠ thumbnail de referência: ${(e as Error).message}` } as EngineEvent); (p as Project & { warnings?: string[] }).warnings = [`thumbnail de referência: ${(e as Error).message}`]; }
  }
  /* thumbnail com modelo de imagem: geradores que recebem a imagem do modelo vão primeiro na etapa de thumbnail */
  if (p.route && thumbStyleImage(settings, p)) { p.route = preferStyleBindings(p.route); ops.saveProjectFile(settings, p); }
  /* shorts: o vídeo longo vira anexo (transcrito com tempos antes da rota); sem a análise de quadros do remix */
  if (isShorts && input.refVideoFile) {
    if (!(p.attachments ?? []).some((a) => a.kind === 'video')) {
      const [a] = attachments.addAttachments(p, projectDirOf(settings, p.id), [input.refVideoFile]);
      if (a) attachments.updateAttachment(p, a.file, { use: 'reference', note: 'vídeo longo de origem dos shorts' });
    }
    ops.saveProjectFile(settings, p);
    return p;
  }
  if (input.refScriptFile || input.refVideoFile) {
    await prepareReferences(settings, p, projectDirOf(settings, p.id), { scriptFile: input.refScriptFile, videoFile: input.refVideoFile }, toolsDir(), AbortSignal.timeout(20 * 60_000));
    /* roteiro importado = O roteiro do vídeo (não só modelo de estilo) */
    if (p.refScript && input.refScriptUse) p.refScript.useAsScript = true;
    ops.saveProjectFile(settings, p);
  }
  return p;
}

function registerIpc() {
  /* toda alteração da biblioteca (skills, rotas, tipos, agentes, personagens/cenários/objetos, plugins, kits) espelha no banco */
  const LIB_CHANGE = /^(skill|route|vtype|agent|characters?|fold|plugins?|workflows|channel):(save|delete|remove|import|import-claude|favorite|install|install-url|install-folder|install-file|choose|apply|add|update|from-videos|from-doc)/;
  const h = (ch: string, fn: (...a: any[]) => unknown) =>
    ipcMain.handle(ch, async (_e: unknown, ...a: any[]) => {
      try { const data = await fn(...a); if (LIB_CHANGE.test(ch)) scheduleLibraryDb(); return { ok: true, data }; } catch (e) { return { ok: false, error: (e as Error).message }; }
    });

  h('meta:get', () => ({ videoTypes: VIDEO_TYPES, routes: lib.listRoutes(settings), skills: lib.listSkills(settings), types: lib.listTypes(settings), agents: lib.listAgents(settings),
    harnessIds: Object.keys(DEFAULT_HARNESSES), stepKinds: lib.ALL_STEP_KINDS, thumbnails: settings.thumbnails ?? [], voices: listVoices(),
    sfxLibrary: sfx.SFX_LIBRARY.map(({ id, label, icon, tags, dur }) => ({ id, label, icon, tags, dur })),
    profiles: allProfiles(settings.executorProfiles) }));
  h('catalog:get', () => buildCatalog(settings, workflowsDir()));
  /* quem vai rodar de fato em cada etapa (o 1º provedor utilizável) e quem será pulado — Novo projeto guiado */
  h('route:usability', (steps: Parameters<typeof routeUsability>[1]) => routeUsability(settings, steps));
  /* workflows do ComfyUI importados (formato API): escolher o arquivo → tipo provável → importar com nome e tipo */
  h('workflows:pick', async () => {
    const r = await dialog.showOpenDialog(win!, { title: 'Workflow do ComfyUI (formato API)', properties: ['openFile'], filters: [{ name: 'Workflow (JSON, formato API)', extensions: ['json'] }] });
    const f = r.filePaths[0];
    if (r.canceled || !f) return undefined;
    let json: unknown;
    try { json = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { throw new Error('o arquivo não é um JSON válido'); }
    const probe = autoMapWorkflow(json, guessWorkflowKind(json)); /* valida já (formato de interface é recusado aqui) */
    return { fileName: path.basename(f), json, kind: guessWorkflowKind(json), nodes: Object.keys(probe.workflow).length };
  });
  h('workflows:import', (o: { json: unknown; label: string; kind: WorkflowKind; fileName?: string }) => {
    const r = importComfyWorkflow(settings, o);
    return { file: r.file, mapped: r.mapped, warnings: r.warnings, outputNode: r.outputNode, catalog: buildCatalog(settings, workflowsDir()) };
  });
  h('workflows:remove', (file: string) => { removeUserWorkflow(settings, file); return buildCatalog(settings, workflowsDir()); });

  // biblioteca: rotas, skills, tipos de vídeo
  h('route:list', () => lib.listRoutes(settings));
  h('route:save', (r: Route) => lib.saveRoute(settings, r));
  h('route:delete', (id: string) => { lib.deleteRoute(settings, id); return true; });
  h('route:validate', (r: Route) => lib.validateRoute(r));
  h('skill:list', () => lib.listSkills(settings));
  h('skill:favorite', (id: string, on: boolean) => { const f = lib.setFavoriteSkill(settings, id, on); saveSettings(settings); syncRecordsQuiet('favorite_skill', f.map((x, i) => ({ id: x, data: { order: i } }))); return lib.listSkills(settings); });
  h('route:favorite', (id: string, on: boolean) => { const f = lib.setFavoriteRoute(settings, id, on); saveSettings(settings); syncRecordsQuiet('favorite_route', f.map((x, i) => ({ id: x, data: { order: i } }))); return lib.listRoutes(settings); });
  h('skill:save', (k: Parameters<typeof lib.saveSkill>[1]) => lib.saveSkill(settings, k));
  /* assistente de skill (13 telas): mede referências e grava skill + rota + banco de uma vez */
  h('wizard:analyze', (input: WizardAnalyzeInput) => wizardAnalyze(settings, input, AbortSignal.timeout(5 * 60_000)));
  h('wizard:save', (state: SkillWizardState) => wizardSave(settings, state, saveSettings));
  h('skill:delete', (id: string) => { lib.deleteSkill(settings, id); return true; });
  h('vtype:list', () => lib.listTypes(settings));
  h('vtype:save', (t: Parameters<typeof lib.saveType>[1]) => lib.saveType(settings, t));
  h('vtype:delete', (id: string) => { lib.deleteType(settings, id); return true; });
  /* agentes do usuário espelhados no banco (record 'agent'): nome, nome próprio, tipo, etapas, provedor */
  const syncAgentsDb = () => syncRecordsQuiet('agent', lib.listAgents(settings).filter((a) => !a.builtin).map((a) => ({ id: a.id, title: a.persona ? `${a.persona} · ${a.name}` : a.name, data: a })));
  h('agent:list', () => lib.listAgents(settings));
  h('agent:save', (a: Parameters<typeof lib.saveAgent>[1]) => { const r = lib.saveAgent(settings, a); syncAgentsDb(); return r; });
  h('agent:delete', (id: string) => { lib.deleteAgent(settings, id); syncAgentsDb(); return true; });

  // dobras de nicho (persistentes): listar/salvar/escolher/aplicar na skill
  h('fold:list', () => {
    const projects = listProjects(settings);
    return lib.foldsWithMetrics(lib.listFolds(settings), projects);
  });
  h('fold:save', (f: Parameters<typeof lib.saveFold>[1]) => lib.saveFold(settings, f));
  h('fold:delete', (id: string) => { lib.deleteFold(settings, id); return true; });
  h('fold:choose', (id: string) => lib.chooseFold(settings, id));
  h('fold:apply', (id: string) => lib.applyFoldToSkill(settings, id));
  h('fold:ensure', (o: Parameters<typeof lib.ensureFolds>[1]) => lib.ensureFolds(settings, o));

  // importar / exportar rotas (JSON) e skills (Markdown)
  h('route:export', async (id: string) => {
    const r = await dialog.showSaveDialog(win!, { title: 'Exportar rota', defaultPath: path.join(app.getPath('documents'), `${id}.json`), filters: [{ name: 'Rota (JSON)', extensions: ['json'] }] });
    if (r.canceled || !r.filePath) return null;
    return lib.exportRouteFile(settings, id, r.filePath);
  });
  h('route:import', async () => {
    const r = await dialog.showOpenDialog(win!, { title: 'Importar rota(s)', properties: ['openFile', 'multiSelections'], filters: [{ name: 'Rota (JSON)', extensions: ['json'] }] });
    if (r.canceled) return [];
    return r.filePaths.map((f) => lib.importRouteFile(settings, f));
  });
  h('skill:export', async (id: string) => {
    const r = await dialog.showSaveDialog(win!, { title: 'Exportar skill', defaultPath: path.join(app.getPath('documents'), `${id}.md`), filters: [{ name: 'Skill (Markdown)', extensions: ['md'] }] });
    if (r.canceled || !r.filePath) return null;
    return lib.exportSkillFile(settings, id, r.filePath);
  });
  h('skill:import', async () => {
    const r = await dialog.showOpenDialog(win!, { title: 'Importar skill(s)', properties: ['openFile', 'multiSelections'], filters: [{ name: 'Skill (Markdown ou JSON)', extensions: ['md', 'markdown', 'json'] }] });
    if (r.canceled) return [];
    return r.filePaths.map((f) => lib.importSkillFile(settings, f));
  });
  h('library:export-all', async (kind: 'routes' | 'skills') => {
    const r = await dialog.showOpenDialog(win!, { title: kind === 'routes' ? 'Pasta para exportar as rotas' : 'Pasta para exportar as skills', properties: ['openDirectory', 'createDirectory'] });
    if (r.canceled || !r.filePaths[0]) return null;
    return lib.exportLibrary(settings, kind, r.filePaths[0]);
  });

  // plugins (formato Claude): pasta ou URL do GitHub
  h('plugins:list', () => listPlugins(settings));
  h('plugins:install-folder', async (src?: string) => {
    let dir = src?.trim();
    if (!dir) {
      const r = await dialog.showOpenDialog(win!, { title: 'Pasta do plugin (formato Claude) — ou de uma skill solta', properties: ['openDirectory'] });
      if (r.canceled || !r.filePaths[0]) return null;
      dir = r.filePaths[0];
    }
    return withPreview(installPluginAny(settings, dir));
  });
  h('plugins:install-url', async (url: string) => withPreview(await installPluginUrl(settings, url)));
  /** prévia de 2–3 s do plugin, renderizada pelo motor dele (kit) — sem IA */
  const previewing = new Map<string, Promise<string>>();
  const makePreview = (id: string, force = false, styleId?: string): Promise<string> => {
    const dir = path.join(pluginsRoot(settings), id);
    const k = detectKit(dir);
    if (!k) return Promise.reject(new Error('este plugin não traz motor de animação próprio (kit)'));
    const file = styleId ? path.join(dir, '_gallery', `preview-${styleId}.mp4`) : previewFile(dir);
    if (!force && fs.existsSync(file)) return Promise.resolve(file);
    const key = `${id}::${styleId ?? ''}`;
    const running = previewing.get(key);
    if (running) return running;
    const job = kitPreview(settings, k, { host: kitHost, frames: renderKitFrames }, (line) => send({ t: 'log', line: `prévia do plugin: ${line}` } as EngineEvent), 3, styleId)
      .finally(() => previewing.delete(key));
    previewing.set(key, job);
    return job;
  };
  /** biblioteca de estilos do plugin (pages): baixa do repositório que o plugin indica */
  h('plugin:library', async (id: string) => {
    const k = detectKit(path.join(pluginsRoot(settings), id));
    if (!k || k.kind !== 'pages') throw new Error('este plugin não usa uma biblioteca de estilos');
    await ensureLibrary(k, (line) => send({ t: 'log', line: `biblioteca do plugin: ${line}` } as EngineEvent));
    return true;
  });
  /* depois de instalar, a prévia é gerada em segundo plano (o cartão mostra "gerando…") */
  const withPreview = <T extends { id: string }>(p: T): T => {
    /* assets do zip (imagens, modelos 3D, sons) vão para a Biblioteca — o plugin instalado fica sem eles */
    try {
      const a = installPluginAssets(settings, p.id);
      if (a.total) send({ t: 'log', line: `🧩 assets de "${p.id}" na Biblioteca: ${a.images} imagem(ns), ${a.models} modelo(s), ${a.sounds} som(ns) → ${a.dir}` } as EngineEvent);
      makePreviewAssets(p.id, a);
    } catch (e) { send({ t: 'log', line: `assets de "${p.id}": ${(e as Error).message.slice(0, 160)}` } as EngineEvent); }
    void makePreview(p.id).then(() => send({ t: 'plugins.changed' } as unknown as EngineEvent)).catch(() => {});
    return p;
  };
  /** galeria do cartão do plugin: as imagens que foram para a Biblioteca (vêm antes das do repositório) */
  const previewAssets = new Map<string, string[]>();
  const makePreviewAssets = (id: string, a: { dir: string; images: number }) => {
    if (!a.images) return;
    const dir = path.join(a.dir);
    const list: string[] = [];
    const walk = (d: string, depth: number) => {
      if (depth > 4 || list.length >= 12) return;
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        if (list.length >= 12) break;
        const full = path.join(d, e.name);
        if (e.isDirectory()) walk(full, depth + 1);
        else if (/\.(png|jpe?g|webp|gif)$/i.test(e.name) && fs.statSync(full).size < 6_000_000) list.push(full);
      }
    };
    try { walk(dir, 0); } catch { /* pasta vazia */ }
    if (list.length) previewAssets.set(id, list);
  };
  h('plugin:assets', (id: string) => ({ files: previewAssets.get(id) ?? [], folder: path.join(settings.workspace, 'library', 'plugins', id) }));
  h('plugin:assets-open', async (id: string) => shell.openPath(path.join(settings.workspace, 'library', 'plugins', id)));
  h('plugin:preview', (id: string, force?: boolean, styleId?: string) => makePreview(id, !!force, styleId));
  h('plugin:previewing', () => [...previewing.keys()]);
  /** troca de estilo do motor do plugin: renderiza de novo os planos já escritos (sem IA); depois é só "Renderizar final" */
  h('kit:rerender', async (id: string) => {
    idle(id);
    const p = ops.readProject(settings, id);
    const kit = projectKit(pluginsRoot(settings), p);
    if (!kit) throw new Error('o projeto não usa um plugin com motor próprio');
    const ac = new AbortController(); running.set(id, ac);
    try { return await kitRerender(settings, p, projectDirOf(settings, id), kit, { host: kitHost, frames: renderKitFrames }, (line) => send({ t: 'log', line, projectId: id } as EngineEvent & { projectId: string }), ac.signal); }
    finally { running.delete(id); }
  });
  h('plugins:remove', (id: string) => { removePlugin(settings, id); saveSettings(settings); return true; });
  /* adaptar o plugin ao FilmForge: o que entra em cada etapa (com IA ou sem IA) */
  h('plugins:adapt', async (id: string, o: { harness?: string; model?: string } = {}) => {
    const a = await adaptPlugin(settings, id, { harness: (o.harness ?? '') as HarnessBinding['harness'] | '', model: o.model, log: (line) => send({ t: 'log', stepId: 'craft', line } as EngineEvent) });
    send({ t: 'plugins.changed' } as unknown as EngineEvent);
    return a;
  });
  h('plugins:adapt-remove', (id: string) => { const r = removeAdaptation(settings, id); send({ t: 'plugins.changed' } as unknown as EngineEvent); return r; });
  /** o que o plugin injeta numa etapa específica (prévia da adaptação) */
  h('plugins:prompt-step', (id: string, stepKind: string) => pluginPrompt(settings, [id], {}, { stepKind }));
  /** Exporta o plugin como arquivo .plugin (zip no formato do Claude). */
  h('plugins:export-file', async (id: string) => {
    const r = await dialog.showSaveDialog(win!, { title: 'Exportar plugin', defaultPath: path.join(app.getPath('documents'), `${id}.plugin`), filters: [{ name: 'Plugin do Claude', extensions: ['plugin'] }] });
    if (r.canceled || !r.filePath) return null;
    return exportPluginFile(settings, id, r.filePath);
  });
  /** Instala de um arquivo .plugin/.zip escolhido pelo usuário (ou de uma skill solta, .skill). */
  h('plugins:install-file', async () => {
    const r = await dialog.showOpenDialog(win!, { title: 'Instalar plugin (.plugin, .zip) ou skill (.skill)', properties: ['openFile'], filters: [{ name: 'Plugin ou skill (.plugin, .zip, .skill)', extensions: ['plugin', 'zip', 'skill'] }] });
    if (r.canceled || !r.filePaths[0]) return null;
    return withPreview(installPluginAny(settings, r.filePaths[0]));
  });
  h('plugins:open-folder', () => { const d = pluginsRoot(settings); fs.mkdirSync(d, { recursive: true }); return shell.openPath(d); });
  /* pacote portátil com TODOS os plugins + dependências (.ffplugins): leva os plugins para outro computador */
  h('plugins:export-pack', async () => {
    const r = await dialog.showSaveDialog(win!, { title: 'Exportar todos os plugins (portátil)', defaultPath: path.join(app.getPath('documents'), `plugins-${new Date().toISOString().slice(0, 10)}.ffplugins`), filters: [{ name: 'Pacote de plugins', extensions: ['ffplugins'] }] });
    if (r.canceled || !r.filePath) return null;
    const out = exportPluginsPack(settings, r.filePath); shell.showItemInFolder(out.file); return out;
  });
  h('plugins:import-pack', async () => {
    const r = await dialog.showOpenDialog(win!, { title: 'Importar pacote de plugins', properties: ['openFile'], filters: [{ name: 'Pacote de plugins', extensions: ['ffplugins', 'zip'] }] });
    if (r.canceled || !r.filePaths[0]) return null;
    const ids = importPluginsPack(settings, r.filePaths[0]);
    /* os assets de cada plugin do pacote também vão para a Biblioteca */
    for (const id of ids) { try { const a = installPluginAssets(settings, id); makePreviewAssets(id, a); } catch { /* sem assets */ } }
    return ids;
  });
  /** Auditoria: incoerências entre skills, rotas, workflows, provedores, vozes e contas. */
  h('library:audit', (includeBuiltin = true) => auditLibrary(settings, workflowsDir(), { includeBuiltin }));
  /** Botão "⬆ YouTube" do editor: envia out/final.mp4 (padrão: não listado) pela conta Google das Automações. */
  h('youtube:upload', async (id: string, o: { account?: string; visibility?: 'UNLISTED' | 'PRIVATE' | 'PUBLIC' } = {}) => {
    idle(id);
    const p = ops.readProject(settings, id);
    const ac = new AbortController(); running.set(id, ac);
    try {
      return await uploadProjectToYouTube(settings, p, projectDirOf(settings, id), { ...o, signal: ac.signal, log: (line) => send({ t: 'log', line, projectId: id } as EngineEvent & { projectId: string }) });
    } finally { running.delete(id); }
  });
  /* ── Obter vídeos → YouTube: vídeos que arrebentam ── */
  /* favoritos do Obter vídeos (workspace/finder/favorites.json) */
  const favFile = () => path.join(settings.workspace, 'finder', 'favorites.json');
  const readFavs = (): Array<{ id: string; savedAt?: string }> => { try { return JSON.parse(fs.readFileSync(favFile(), 'utf8')); } catch { return []; } };
  h('finder:favorites', () => readFavs());
  h('finder:favorites-remove', (ids: string[]) => {
    const next = readFavs().filter((x) => !ids.includes(x.id));
    fs.mkdirSync(path.dirname(favFile()), { recursive: true });
    fs.writeFileSync(favFile(), JSON.stringify(next, null, 1));
    syncRecordsQuiet('favorite_video', next.map((x) => ({ id: x.id, title: String((x as { title?: string }).title ?? x.id), data: x })));
    return next;
  });
  /** IA da pesquisa: lê os resultados (títulos, números, motivos) e aponta tendências, padrões e oportunidades. */
  h('finder:insights', async (input: { query: string; videoType?: string; platform?: string; videos: Array<{ title: string; channel: string; views: number; subs?: number; ageDays?: number; durationSec?: number; score: number; searchLang: string }> }, ai?: { harness?: string; model?: string }) => {
    const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 300_000);
    try {
      const list = input.videos.slice(0, 40).map((v, i) => `${i + 1}. [${v.score}] "${v.title}" — ${v.channel} · ${v.views} views · ${v.subs ?? '?'} inscritos · ${v.ageDays ?? '?'} dias · ${v.durationSec ?? '?'} s · ${v.searchLang}`).join('\n');
      const lang = settings.uiLanguage === 'en' ? 'English' : settings.uiLanguage === 'es' ? 'español' : 'português do Brasil';
      const { json, binding } = await llmJson([{ type: 'harness', harness: (ai?.harness || 'auto') as HarnessBinding['harness'], model: ai?.model || undefined }], settings, path.join(settings.workspace, 'tools', 'finder'),
        `Você é analista de ${input.platform || 'YouTube'}. Pesquisa: "${input.query || '(sem termo)'}"${input.videoType ? ` · tipo de vídeo: ${input.videoType}` : ''}. Resultados (nota 0–100 = quanto o vídeo superou o tamanho do canal):\n${list}\n\n` +
        `Analise o que os vídeos de nota alta têm em comum e responda em ${lang}, SOMENTE com JSON: {"summary":"2–3 frases","trends":["tema/assunto em alta", "..."],"titlePatterns":["fórmula de título que funciona", "..."],"formats":["duração/formato/estilo que funciona", "..."],"opportunities":["lacuna ou nicho pouco explorado", "..."],"ideas":["5 ideias de vídeo originais (título)"]}`, ac.signal, () => {});
      return { ...(json as Record<string, unknown>), binding };
    } finally { clearTimeout(t); }
  });
  h('finder:favorite', (v: { id: string }) => {
    const list = readFavs();
    const next = list.some((x) => x.id === v.id) ? list.filter((x) => x.id !== v.id) : [{ ...v, savedAt: new Date().toISOString() }, ...list];
    fs.mkdirSync(path.dirname(favFile()), { recursive: true });
    fs.writeFileSync(favFile(), JSON.stringify(next, null, 1));
    syncRecordsQuiet('favorite_video', next.map((x) => ({ id: x.id, title: String((x as { title?: string }).title ?? x.id), data: x })));
    return next;
  });
  /* ⭐ canais favoritos da pesquisa (YouTube e redes): arquivo no workspace + banco (record 'favorite_channel') */
  const syncFavChannels = (list: FavoriteChannel[]) => { syncRecordsQuiet('favorite_channel', list.map((x) => ({ id: x.id, title: x.channel, data: x }))); return list; };
  h('finder:channel-favorites', () => readFavoriteChannels(settings.workspace));
  h('finder:channel-favorite', (c: FavoriteChannel) => syncFavChannels(toggleFavoriteChannel(settings.workspace, c)));
  h('finder:channel-favorites-remove', (ids: string[]) => syncFavChannels(removeFavoriteChannels(settings.workspace, Array.isArray(ids) ? ids.map(String) : [])));
  /* 🧠 análise da IA → TXT ou PDF (pergunta onde salvar; padrão workspace/finder/analyses) + registro no banco */
  h('finder:insights-save', async (ins: Record<string, unknown>, meta: InsightMeta, format: 'txt' | 'pdf') => {
    const fmt = format === 'pdf' ? 'pdf' : 'txt';
    const m: InsightMeta = { ...meta, at: meta?.at ?? new Date().toISOString() };
    const dir = reportsDir(settings.workspace); fs.mkdirSync(dir, { recursive: true });
    const r = await dialog.showSaveDialog(win!, { title: fmt === 'pdf' ? 'Salvar a análise em PDF' : 'Salvar a análise em TXT', defaultPath: path.join(dir, `${reportBaseName(m)}.${fmt}`),
      filters: [fmt === 'pdf' ? { name: 'PDF', extensions: ['pdf'] } : { name: 'Texto', extensions: ['txt'] }] });
    if (r.canceled || !r.filePath) return null;
    if (fmt === 'txt') fs.writeFileSync(r.filePath, '﻿' + insightsToText(ins, m), 'utf8');
    else {
      const w = new BrowserWindow({ show: false, webPreferences: { offscreen: true, javascript: false } });
      try {
        await w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(insightsToHtml(ins, m)));
        fs.writeFileSync(r.filePath, await w.webContents.printToPDF({ pageSize: 'A4', printBackground: true, margins: { marginType: 'default' } }));
      } finally { w.destroy(); }
    }
    const id = path.basename(r.filePath).replace(/.(txt|pdf)$/i, '');
    recordQuiet('research_report', id, { title: [m.query, m.platform].filter(Boolean).join(' · ') || 'Análise da IA', data: { meta: m, insights: ins, format: fmt }, file: r.filePath });
    shell.showItemInFolder(r.filePath);
    return r.filePath;
  });
  /* clonar canal: skill + rota + template de thumbnail + banner/thumb/vídeo de 10 s */
  let cloneAbort: AbortController | undefined;
  let brandAbort: AbortController | undefined;
  let cloneState: (CloneProgress & { running: boolean; startedAt: string; url: string; error?: string }) | undefined;
  h('channel:clone', async (input: ChannelCloneInput) => {
    cloneAbort?.abort(); cloneAbort = new AbortController();
    /* estado da clonagem visível em qualquer tela (indicador global) e recuperável se a janela recarregar */
    cloneState = { running: true, name: input.channelName ?? input.channelUrl, stage: 'list', pct: 0, label: 'iniciando', startedAt: new Date().toISOString(), url: input.channelUrl };
    send({ t: 'clone.progress', ...cloneState } as unknown as EngineEvent);
    try {
      const r = await cloneChannel(settings, input, { toolsDir: toolsDir(), renderHtml, appVersion: app.getVersion(), signal: cloneAbort.signal,
        /* perfis de TikTok/Instagram/Facebook/Kwai: grade do perfil no navegador da pesquisa + yt-dlp */
        listProfile: async (url) => { const p = clonePlatform(url).id; if (p === 'youtube') throw new Error('perfil inválido'); return listProfile(p, url, socialDeps(), Math.max(12, (input.deep ?? 4) * 6)); },
        log: (line) => send({ t: 'log', stepId: 'channel', line } as EngineEvent),
        progress: (p) => { cloneState = { ...cloneState!, ...p, name: p.name || cloneState!.name, running: p.stage !== 'done' }; send({ t: 'clone.progress', ...cloneState } as unknown as EngineEvent); } });
      if (r.thumbnailTemplate) { settings.thumbnails = [...(settings.thumbnails ?? []).filter((x) => x.id !== r.thumbnailTemplate!.id), r.thumbnailTemplate]; saveSettings(settings); }
      return r;
    } catch (e) {
      cloneState = { ...cloneState!, running: false, stage: 'done', error: (e as Error).message };
      send({ t: 'clone.progress', ...cloneState } as unknown as EngineEvent);
      throw e;
    } finally { if (cloneState) cloneState.running = false; }
  });
  h('channel:clone-cancel', () => { cloneAbort?.abort(); return true; });
  h('channel:status', () => cloneState);
  /* clones: pacote portátil (.ffclone), importação (recria skill, rota, dobras e template) e exclusão */
  h('channel:export', async (id: string) => {
    const r = await dialog.showSaveDialog(win!, { title: 'Exportar canal clonado', defaultPath: path.join(app.getPath('documents'), `${id}.ffclone`), filters: [{ name: `Canal clonado do ${APP_NAME}`, extensions: ['ffclone'] }] });
    if (r.canceled || !r.filePath) return null;
    return cloneStore(settings, app.getVersion()).exportPackage(id, r.filePath);
  });
  h('channel:import', async () => {
    const r = await dialog.showOpenDialog(win!, { title: 'Importar canal clonado', properties: ['openFile'], filters: [{ name: `Canal clonado do ${APP_NAME}`, extensions: ['ffclone', 'zip'] }] });
    if (r.canceled || !r.filePaths[0]) return null;
    const c = cloneStore(settings, app.getVersion()).importPackage(r.filePaths[0]);
    /* a skill e a rota viajam dentro do clone: recria na biblioteca deste PC se não existirem */
    if (c.skill && !lib.getSkill(settings, c.skill.id)) {
      /* a mídia de exemplo da skill fica na biblioteca do PC de origem: usa a demo de 10 s que viaja dentro do clone */
      const sk = { ...c.skill, builtin: undefined } as typeof c.skill;
      if (sk.previewMedia && !fs.existsSync(sk.previewMedia)) {
        const demo = c.files?.demo && fs.existsSync(c.files.demo) ? c.files.demo : undefined;
        if (demo) { const dest = path.join(settings.workspace, 'library', 'skill-media', `${sk.id}.mp4`); fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.copyFileSync(demo, dest); sk.previewMedia = dest; }
        else delete sk.previewMedia;
      }
      lib.saveSkill(settings, sk as never);
    }
    if (c.route && !lib.getAnyRoute(settings, c.route.id)) lib.saveRoute(settings, c.route);
    if (c.thumbnailTemplate && !(settings.thumbnails ?? []).some((t) => t.id === c.thumbnailTemplate!.id)) { settings.thumbnails = [...(settings.thumbnails ?? []), c.thumbnailTemplate]; saveSettings(settings); }
    if (c.bends?.length) lib.ensureFolds(settings, { channel: c.channelKey ?? c.id, channelName: c.brand?.names?.[0] ?? c.skill?.name, sourceChannel: c.source.name, sourceUrl: c.source.url,
      skillId: c.skill?.id, routeId: c.route?.id, language: c.language?.code, aspect: c.skill?.aspect, bends: c.bends, chosen: c.chosenBend });
    return c;
  });
  h('channel:delete', (id: string) => { cloneStore(settings).remove(id); return true; });
  /* pauta de vídeos (ideias da clonagem) no banco: listar e mudar o status (ideia → produzindo → publicado) */
  h('pauta:list', (f?: { channelKey?: string; sourceId?: string; status?: string }) => getDb()?.listPauta(f ?? {}) ?? []);
  h('pauta:status', (id: string, status: 'ideia' | 'produzindo' | 'publicado' | 'descartado', projectId?: string) => { getDb()?.setPautaStatus(id, status, projectId); return true; });
  /* clones + o canal criado a partir de cada um (youtube-channel.json / Canais e perfis); espelha no banco (record 'clone') */
  h('channel:list', () => {
    const list = listChannelClones(settings).map((r) => ({ ...r, created: myChannels.createdFromClone(settings, r) }));
    syncRecordsQuiet('clone', list.map((r) => ({ id: r.id, title: r.brand?.names?.[0] ?? r.skill?.name ?? r.id,
      data: { source: r.source, skillId: r.skill?.id, routeId: r.route?.id, thumbnailTemplate: r.thumbnailTemplate?.id, chosenBend: r.bends?.[r.chosenBend]?.title, bends: (r.bends ?? []).map((b) => b.title), created: r.created, createdAt: r.createdAt } })));
    return list;
  });
  /** uso dos harnesses: Claude (sessão/semana), Codex, OpenCode e Antigravity por conta */
  h('usage:report', () => usageReport(settings));
  h('channel:pending', () => listPendingClones(settings));

  /* ── Canais (os SEUS: identidade de publicação) — namespace 'channels:' para não colidir com os clones ── */
  /* cada leitura do estado dos canais espelha a lista no banco (record 'channel'): nome, plataforma, handle, modelo de thumbnail, clone */
  const syncChannelsDb = <T extends { list: Array<{ id: string; name: string }> }>(st: T): T => { syncRecordsQuiet('channel', st.list.map((c) => { const { setup: _s, hasAssets: _a, dir: _d, ...rest } = c as typeof c & { setup?: unknown; hasAssets?: unknown; dir?: unknown }; return { id: c.id, title: c.name, data: rest }; })); return st; };
  const channelsState = () => syncChannelsDb({ list: myChannels.listChannels(settings), platforms: myChannels.PLATFORM_INFO, ready: myChannelPub.readyPlatforms(),
    max: myChannels.MAX_CHANNELS, accounts: auto.listAccounts(settings).map((a) => ({ id: a.id, label: a.label, email: a.email, hasProfile: a.hasProfile })) });
  h('channels:get', () => {
    /* canais criados pelo app (pasta do clone) entram na lista na primeira vez que ela abre */
    try { if (myChannels.adoptCreatedChannels(settings, auto.listAccounts(settings).map((a) => a.id)).length) saveSettings(settings); } catch { /* ignora */ }
    /* canais de versões anteriores ganham o modelo de thumbnail (o do clone ou o do estilo) */
    try {
      const n = myChannels.ensureChannelThumbTemplates(settings);
      const miss = myChannels.missingCloneThumbTemplates(settings);
      if (miss.length) settings.thumbnails = [...(settings.thumbnails ?? []), ...miss];
      if (n || miss.length) saveSettings(settings);
    } catch { /* ignora */ }
    return channelsGetState();
  });
  /* Cria um canal NOVO no YouTube (sessão da conta), cadastra em Canais e perfis e envia banner/foto da marca do clone */
  h('channels:create-youtube', async (input: { accountId: string; name: string; handle?: string; cloneId?: string }) => {
    if (!input?.accountId) throw new Error('escolha a conta do navegador que vai criar o canal');
    if (!input.name?.trim()) throw new Error('o canal precisa de um nome');
    const log = (line: string) => send({ t: 'log', line } as EngineEvent);
    const clone = input.cloneId ? listChannelClones(settings).find((x) => x.id === input.cloneId) : undefined;
    const cloneDir = clone ? path.join(settings.workspace, 'channels', clone.id) : undefined;
    const port = await auto.ensureFlowBrowser(settings, input.accountId, log);
    const made = await youtubeCreateChannel({ port, name: input.name.trim(), handle: input.handle?.trim() || input.name, log });
    const info = { ...made, name: input.name.trim(), accountId: input.accountId, at: new Date().toISOString() };
    const ch = myChannels.registerCreatedChannel(settings, { name: info.name, handle: made.handle, channelId: made.channelId, accountId: input.accountId,
      cloneId: clone?.id, cloneDir, brand: clone?.brand as never, language: typeof clone?.language === 'string' ? clone.language : undefined, thumbnailTemplate: clone?.thumbnailTemplate?.id });
    if (cloneDir) fs.writeFileSync(path.join(cloneDir, myChannels.CREATED_FILE), JSON.stringify({ ...info, registeredAs: ch.id }, null, 1));
    saveSettings(settings);
    /* marca no YouTube: banner e foto (falha aqui não desfaz o canal — dá para refazer pelo Studio) */
    let brand: unknown;
    if (ch.assets?.banner || ch.assets?.avatar) {
      const dir = myChannels.channelDir(settings, ch.id);
      try { brand = await youtubeBrandChannel({ port, channelId: made.channelId, name: info.name, banner: ch.assets.banner ? path.join(dir, ch.assets.banner) : undefined, avatar: ch.assets.avatar ? path.join(dir, ch.assets.avatar) : undefined, description: ch.brand?.description, log }); }
      catch (e) { brand = { error: (e as Error).message }; }
    }
    return { channel: ch, brand, state: channelsState() };
  });
  const channelsGetState = () => ({ ...channelsState(), types: CHANNEL_TYPES, thumbStyles: THUMB_STYLES,
    apis: { youtube: !!settings.stock?.youtube?.apiKey?.trim(), tiktok: !!settings.channelApis?.tiktok?.token, facebook: !!settings.channelApis?.facebook?.token,
      instagram: !!settings.channelApis?.instagram?.token, kwai: !!settings.channelApis?.kwai?.token } });
  h('channels:add', (input: { name?: string; platform?: ChannelPlatform; accountId?: string; link?: string; type?: string; language?: string }) => {
    const c = myChannels.addChannel(settings, input); saveSettings(settings); return { channel: c, state: channelsState() };
  });
  /** confere o link antes de cadastrar (plataforma, @handle, URL normalizada) */
  h('channels:parse-link', (link: string) => parseChannelLink(link));
  /** tokens das APIs de análise (TikTok, Facebook, Instagram, Kwai); a chave do YouTube fica nos bancos de mídia */
  h('channels:apis-set', (patch: Settings['channelApis'] & { youtube?: { apiKey?: string } }) => {
    const cur = settings.channelApis ?? {};
    const next: NonNullable<Settings['channelApis']> = { ...cur };
    for (const k of ['tiktok', 'facebook', 'instagram', 'kwai'] as const) {
      const v = patch?.[k] as { token?: string; userId?: string } | undefined;
      if (!v) continue;
      next[k] = { ...(cur[k] ?? {}), ...(typeof v.token === 'string' ? { token: v.token.trim() } : {}), ...(k === 'instagram' && typeof v.userId === 'string' ? { userId: v.userId.trim() } : {}) } as never;
    }
    settings.channelApis = next;
    if (typeof patch?.youtube?.apiKey === 'string') settings.stock = { ...(settings.stock ?? {}), youtube: { ...(settings.stock?.youtube ?? {}), apiKey: patch.youtube.apiKey.trim() } } as Settings['stock'];
    saveSettings(settings);
    return { ok: true };
  });
  let analyzeAbort: AbortController | undefined;
  h('channels:analyze', async (id: string, o?: { ai?: boolean; harness?: string; model?: string }) => {
    analyzeAbort?.abort(); const ac = new AbortController(); analyzeAbort = ac;
    const ch = myChannels.getChannel(settings, id);
    const log = (line: string) => send({ t: 'log', stepId: 'channel', line } as EngineEvent);
    const a = await analyzeChannel(settings, ch, { log, signal: ac.signal });
    /* recomendações por IA (opcional): em cima das métricas, para o tipo e a marca do canal */
    if (o?.ai) {
      try {
        const t = setTimeout(() => ac.abort(), 180_000);
        const { json } = await llmJson([{ type: 'harness', harness: (o.harness || 'auto') as HarnessBinding['harness'], model: o.model || undefined }], settings, path.join(settings.workspace, 'tools', 'finder'),
          `Você é analista de canais. Canal "${ch.name}" (${myChannels.PLATFORM_INFO[ch.platform].label}${ch.type ? `, tipo ${channelType(ch.type)?.label ?? ch.type}` : ''}). Métricas: ${analyticsLine(a)}.\n` +
          `Mais vistos: ${(a.top ?? []).map((x) => `"${x.title}" (${x.views ?? '?'} views)`).join('; ')}.\nResponda SOMENTE com JSON: {"insights":["5 recomendações práticas e específicas, em português do Brasil"]}`, ac.signal, () => {});
        clearTimeout(t);
        const extra = Array.isArray((json as { insights?: unknown })?.insights) ? ((json as { insights: unknown[] }).insights).map(String).slice(0, 6) : [];
        if (extra.length) a.insights = [...extra.map((x) => `🤖 ${x}`), ...(a.insights ?? [])];
      } catch (e) { a.warnings = [...(a.warnings ?? []), `recomendações por IA indisponíveis (${(e as Error).message.slice(0, 120)})`]; }
    }
    myChannels.saveAnalytics(settings, id, a); saveSettings(settings);
    return { analytics: a, state: channelsState() };
  });
  h('channels:analyze-cancel', () => { analyzeAbort?.abort(); return true; });
  /* ── produtos para vender no canal (aba Canais) e CTA no roteiro dos projetos do canal ── */
  h('channels:products', async (id: string, ai?: { harness?: string; model?: string }) => {
    const ch = myChannels.getChannel(settings, id);
    const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 600_000);
    try {
      const { json, binding } = await llmJson([{ type: 'harness', harness: (ai?.harness || 'auto') as HarnessBinding['harness'], model: ai?.model || undefined }], settings, path.join(settings.workspace, 'tools', 'finder'),
        productsPrompt(channelProductsContext(ch, ch.type ? channelType(ch.type)?.label : undefined)), ac.signal, (line) => send({ t: 'log', stepId: 'channel', line } as EngineEvent));
      const plan = normalizeProducts(json, (binding as { harness?: string } | undefined)?.harness);
      if (!plan.info.length && !plan.physical.length) throw new Error('a IA não devolveu produtos');
      ch.products = mergeChannelProducts(ch.products, plan, 'ai');
      saveSettings(settings);
      return { channel: ch, state: channelsState() };
    } finally { clearTimeout(t); }
  });
  h('channels:products-set', (id: string, patch: Parameters<typeof patchChannelProducts>[1]) => {
    const ch = myChannels.getChannel(settings, id);
    if (!ch.products) throw new Error('o canal ainda não tem produtos');
    ch.products = patchChannelProducts(ch.products, patch ?? {});
    saveSettings(settings);
    return { channel: ch, state: channelsState() };
  });
  /** traz os produtos pesquisados nos clones associados a este canal */
  h('channels:products-import', (id: string) => {
    const ch = myChannels.getChannel(settings, id);
    const store = cloneStore(settings, app.getVersion());
    const plans = (ch.cloneIds ?? []).map((cid) => { try { return store.get(cid)?.business?.products; } catch { return undefined; } }).filter((x): x is NonNullable<typeof x> => !!x);
    if (!plans.length) throw new Error('nenhum clone associado a este canal tem produtos pesquisados');
    for (const pl of plans) ch.products = mergeChannelProducts(ch.products, pl, 'clone');
    saveSettings(settings);
    return { channel: ch, state: channelsState() };
  });
  h('channels:brand-restore', (id: string, index: number) => {
    const c = myChannels.restoreChannelBrand(settings, id, index); saveSettings(settings); return { channel: c, state: channelsState() };
  });
  /** redesenha banner, avatar e thumbnail modelo com a marca e a identidade atuais (sem chamar a IA) */
  h('channels:render-assets', async (id: string) => {
    const c = myChannels.getChannel(settings, id);
    if (!c.brand) throw new Error('o canal ainda não tem marca');
    const files = await renderBrandFiles(settings, id, { ...c.brand, identity: c.identity ?? c.brand.identity }, { renderHtml, log: (line) => send({ t: 'log', stepId: 'channel', line } as EngineEvent) });
    if (files.banner) myChannels.setAsset(settings, id, 'banner', files.banner);
    if (files.avatar) myChannels.setAsset(settings, id, 'avatar', files.avatar);
    if (files.thumb) myChannels.setAsset(settings, id, 'thumb', files.thumb);
    saveSettings(settings);
    return { files, state: channelsState() };
  });
  h('channels:update', (id: string, patch: Parameters<typeof myChannels.updateChannel>[2]) => {
    const c = myChannels.updateChannel(settings, id, patch); saveSettings(settings); return { channel: c, state: channelsState() };
  });
  h('channels:remove', (id: string) => { const dir = myChannels.removeChannel(settings, id); saveSettings(settings); return { dir, state: channelsState() }; });
  h('channels:open-login', async (id: string) => {
    const c = myChannels.getChannel(settings, id);
    const acc = c.accountId || settings.automations?.youtubeAccount || auto.listAccounts(settings)[0]?.id;
    if (!acc) throw new Error('adicione uma conta em Automações primeiro (é ela que guarda o login)');
    const info = myChannels.PLATFORM_INFO[c.platform];
    /* abre o PRÓPRIO canal quando há link (o usuário confere que a conta logada é a dona do canal) */
    const target = c.url && c.platform !== 'youtube' ? c.url : info.loginUrl;
    if (!c.accountId) myChannels.updateChannel(settings, id, { accountId: acc });
    auto.openBrowser(settings, acc, 'url', target);
    myChannels.markAuthOpened(settings, id);
    saveSettings(settings);
    return { account: acc, url: target };
  });
  h('channels:approve-account', (id: string, accountId: string) => {
    myChannels.updateChannel(settings, id, { accountId }); saveSettings(settings);
    return { accountHasSession: auto.listAccounts(settings).find((a) => a.id === accountId)?.hasProfile ?? false };
  });
  h('channels:brand', async (id: string, input: Omit<BrandInput, 'harness' | 'recreate'> & { harness?: HarnessId; recreate?: boolean }) => {
    const ac = new AbortController(); brandAbort = ac;
    const ch = myChannels.getChannel(settings, id);
    const hadIdentity = !!ch.identity;
    /* tipo, link e métricas do canal entram no pedido; "recriar" evita repetir nomes/conceitos anteriores */
    const full: BrandInput = { ...input, harness: input.harness ?? 'auto', type: input.type ?? ch.type, link: ch.url, language: input.language ?? ch.language,
      analytics: ch.analytics ? analyticsLine(ch.analytics) : undefined, recreate: input.recreate ? recreateNote(ch) : undefined };
    if (input.type && input.type !== ch.type) myChannels.updateChannel(settings, id, { type: input.type });
    try {
      const r = await generateChannelBrand(settings, id, full, {
        renderHtml, signal: ac.signal,
        log: (line) => send({ t: 'log', stepId: 'channel', line } as EngineEvent),
        progress: (p) => send({ t: 'channel.brand-progress', id, ...p } as unknown as EngineEvent),
      });
      const saved = myChannels.saveBrand(settings, id, r.brand);
      /* o canal já tinha identidade (do usuário): banner e thumb seguem a paleta dele, não a sugerida agora */
      if (hadIdentity && saved.identity) {
        const again = await renderBrandFiles(settings, id, { ...r.brand, identity: saved.identity }, { renderHtml, log: (line) => send({ t: 'log', stepId: 'channel', line } as EngineEvent) });
        Object.assign(r.files, Object.fromEntries(Object.entries(again).filter(([, v]) => v)));
      }
      if (r.files.banner) myChannels.setAsset(settings, id, 'banner', r.files.banner);
      if (r.files.avatar) myChannels.setAsset(settings, id, 'avatar', r.files.avatar);
      if (r.files.thumb) myChannels.setAsset(settings, id, 'thumb', r.files.thumb);
      saveSettings(settings);
      /* CANAL NOVO JÁ COM PRODUTOS PARA VENDER: sem produtos ainda, a IA sugere infoprodutos e produtos físicos do nicho
         (os mesmos do botão "Sugerir produtos"); viram a chamada (CTA) no roteiro dos projetos do canal */
      const chNow = myChannels.getChannel(settings, id);
      if (!chNow.products && !ac.signal.aborted) {
        try {
          send({ t: 'log', stepId: 'channel', line: '🛍 sugerindo produtos para vender no canal…' } as EngineEvent);
          const { json, binding } = await llmJson([{ type: 'harness', harness: (input.harness ?? 'auto') as HarnessBinding['harness'] }], settings, path.join(settings.workspace, 'tools', 'finder'),
            productsPrompt(channelProductsContext(chNow, chNow.type ? channelType(chNow.type)?.label : undefined)), ac.signal, (line) => send({ t: 'log', stepId: 'channel', line } as EngineEvent));
          const plan = normalizeProducts(json, (binding as { harness?: string } | undefined)?.harness);
          if (plan.info.length || plan.physical.length) {
            chNow.products = mergeChannelProducts(chNow.products, plan, 'ai');
            saveSettings(settings);
            send({ t: 'log', stepId: 'channel', line: `🛍 ${plan.info.length} infoproduto(s) e ${plan.physical.length} produto(s) físico(s) sugeridos — veja em Produtos` } as EngineEvent);
          }
        } catch (e) { if (!ac.signal.aborted) send({ t: 'log', stepId: 'channel', line: `produtos não sugeridos agora (${(e as Error).message.slice(0, 120)}) — use "Sugerir produtos"` } as EngineEvent); }
      }
      return { ...r, state: channelsState() };
    } finally { brandAbort = undefined; }
  });
  h('channels:brand-cancel', () => { brandAbort?.abort(); return true; });
  h('channels:projects', (id: string) => myChannels.listChannelProjects(settings, id));
  h('channels:publish', async (id: string, projectId: string, visibility?: 'UNLISTED' | 'PRIVATE' | 'PUBLIC') => {
    const p = ops.readProject(settings, projectId);
    const ac = new AbortController(); running.set(projectId, ac);
    try {
      const rec = await myChannelPub.publishToChannel(settings, {
        channelId: id, projectId, projectDir: projectDirOf(settings, projectId), projectName: p.name, language: p.language, visibility, signal: ac.signal,
        log: (line) => send({ t: 'log', line, projectId } as EngineEvent & { projectId: string }),
      });
      saveSettings(settings);
      return { record: rec, state: channelsState() };
    } finally { running.delete(projectId); }
  });

  /* ── clone ↔ canal do usuário, produtos para vender e custo de produção ── */
  h('channel:link', (cloneId: string, channelId: string | null) => {
    const store = cloneStore(settings, app.getVersion());
    const c = store.get(cloneId);
    if (!c) throw new Error('clone não encontrado');
    if (c.linked?.channelId && c.linked.channelId !== channelId) { try { myChannels.linkClone(settings, c.linked.channelId, cloneId, false); } catch { /* canal removido */ } }
    if (channelId) {
      const ch = myChannels.linkClone(settings, channelId, cloneId, true);
      c.linked = { channelId, platform: ch.platform, name: ch.name, at: new Date().toISOString() };
      if (c.business?.products && !ch.products?.items.length) ch.products = mergeChannelProducts(undefined, c.business.products, 'clone');
      /* projetos novos com a skill do clone já saem para este canal: a identidade dele vence a do formato */
    } else delete c.linked;
    saveSettings(settings);
    return store.save(c);
  });
  h('channel:products', async (cloneId: string, ai?: { harness?: string; model?: string }) => {
    const store = cloneStore(settings, app.getVersion());
    const c = store.get(cloneId);
    if (!c) throw new Error('clone não encontrado');
    const bend = c.bends[c.chosenBend];
    const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 600_000);
    try {
      const { json, binding } = await llmJson([{ type: 'harness', harness: (ai?.harness || 'auto') as HarnessBinding['harness'], model: ai?.model || undefined }], settings, path.join(settings.workspace, 'tools', 'finder'),
        productsPrompt({ niche: `${c.brand.names?.[0] ?? c.skill.name} — ${bend ? `${bend.title}: ${bend.angle}` : String(c.analysis['format'] ?? '')}`, audience: bend?.audience ?? String(c.analysis['audience'] ?? ''),
          format: String(c.analysis['videoType'] ?? c.analysis['format'] ?? ''), language: c.language?.code, titles: bend?.exampleTitles,
          linkedPlatform: c.linked ? myChannels.PLATFORM_INFO[c.linked.platform]?.label : undefined }),
        ac.signal, (line) => send({ t: 'log', stepId: 'channel', line } as EngineEvent));
      const products = normalizeProducts(json, (binding as { harness?: string } | undefined)?.harness);
      if (!products.info.length && !products.physical.length) throw new Error('a IA não devolveu produtos');
      c.business = { ...(c.business ?? {}), products };
      return store.save(c);
    } finally { clearTimeout(t); }
  });
  h('channel:cost', (cloneId: string, input?: Partial<CostInput>) => {
    const store = cloneStore(settings, app.getVersion());
    const c = store.get(cloneId);
    if (!c) throw new Error('clone não encontrado');
    const route = lib.getAnyRoute(settings, c.route.id) ?? c.route;
    const fromRoute = enginesFromRoute(route);
    const f = c.skill.formatDna;
    const base: CostInput = {
      durationSec: c.metrics.avgDurationSec || c.skill.durationSec || 60,
      wpm: f?.wpm ?? c.measured?.wpm, sceneSec: dnaSceneSec(f),
      videosPerMonth: Math.max(1, Math.round((c.metrics.uploadsPerWeek ?? 2) * 4.3)), months: 3,
      mix: fromRoute.mix, engines: fromRoute.engines,
    };
    const costInput: CostInput = { ...base, ...(input ?? {}), rates: { ...(c.business?.costInput?.rates ?? {}), ...(input?.rates ?? {}) } };
    const cost = estimateCost(costInput);
    c.business = { ...(c.business ?? {}), cost, costInput };
    return store.save(c);
  });

  /* ── Telegram + assistente com memória ── */
  h('telegram:get', () => {
    const t = { ...TG_DEFAULT, ...(settings.telegram ?? {}) };
    return { ...t, token: t.token ? `${t.token.slice(0, 6)}…${t.token.slice(-4)}` : '', hasToken: !!t.token, running: !!tgBot?.running };
  });
  h('telegram:set', async (patch: Partial<TelegramConfig> & { token?: string }) => {
    const cur = { ...TG_DEFAULT, ...(settings.telegram ?? {}) };
    const next: TelegramConfig = { ...cur,
      ...(typeof patch.enabled === 'boolean' ? { enabled: patch.enabled } : {}),
      ...(typeof patch.notify === 'boolean' ? { notify: patch.notify } : {}),
      ...(typeof patch.approveStoryboards === 'boolean' ? { approveStoryboards: patch.approveStoryboards } : {}),
      ...(typeof patch.defaultSkill === 'string' ? { defaultSkill: patch.defaultSkill.trim() || undefined } : {}),
      ...(patch.assistant ? { assistant: { harness: patch.assistant.harness || undefined, model: patch.assistant.model || undefined } } : {}),
      /* token: só troca quando vem um token novo (a tela mostra o atual mascarado) */
      ...(typeof patch.token === 'string' && patch.token.trim() && !patch.token.includes('…') ? { token: patch.token.trim() } : {}),
    };
    settings.telegram = next; saveSettings(settings);
    if (tgBot?.running) await tgBot.stop();
    startTelegram();
    return { ok: true, running: !!tgBot?.running };
  });
  /* chat pendente → autorizado (ou recusado) */
  h('telegram:allow', (chatId: number, allow: boolean) => {
    const t = { ...TG_DEFAULT, ...(settings.telegram ?? {}) };
    const pending = (t.pending ?? []).filter((p) => p.chatId !== chatId);
    const allowChats = allow ? [...new Set([...t.allowChats, Number(chatId)])] : t.allowChats.filter((x) => x !== Number(chatId));
    settings.telegram = { ...t, pending, allowChats }; saveSettings(settings);
    if (allow) void tgBot?.send(Number(chatId), '✅ Chat autorizado. Mande /ajuda para ver o que posso fazer.').catch(() => {});
    return settings.telegram;
  });
  h('telegram:test', async () => {
    if (!tgBot?.running) throw new Error('ligue o bot primeiro (token + "Ligado")');
    await tgBot.broadcast('🔔 Teste do Dark Automate: o bot está falando com este chat.');
    return { sent: settings.telegram?.allowChats.length ?? 0 };
  });
  /* conversa com o assistente pela própria tela (mesma memória do Telegram) */
  h('assistant:chat', async (text: string) => assistantReply(settings, 'app', String(text ?? ''), { projects: (await projectsDigest()).text }));
  h('assistant:history', () => readHistory(settings, 'app', 60));
  h('assistant:memories', () => listMemories(settings));
  h('assistant:remember', (content: string, type?: 'user' | 'feedback' | 'project' | 'reference') => saveMemory(settings, { content, type }));
  h('assistant:forget', (name: string) => forgetMemory(settings, name));

  /* ── publicar o projeto em VÁRIAS redes (escolhidas no projeto + perfis ligados) ── */
  h('project:publish-all', async (id: string, targets?: string[], visibility?: 'UNLISTED' | 'PRIVATE' | 'PUBLIC') => {
    const p = ops.readProject(settings, id);
    const t = targets?.length ? targets : (p.publishTargets?.length ? p.publishTargets : p.channelId ? [p.channelId] : []);
    return myChannelPub.publishEverywhere(settings, { targets: t, projectId: id, projectDir: projectDirOf(settings, id), projectName: p.name, language: p.language, visibility: visibility ?? 'UNLISTED',
      log: (line) => send({ t: 'log', line, projectId: id } as EngineEvent & { projectId: string }) });
  });

  /* ── aprovação do storyboard (pausa da execução) ── */
  h('project:approve', (id: string, ok: boolean) => {
    const w = approvals.get(id);
    if (w) { approvals.delete(id); w(!!ok); return { live: true }; }
    /* sem execução esperando: grava a aprovação do plano atual (vale na próxima execução) */
    if (!ok) return { live: false };
    const p = ops.readProject(settings, id);
    if (!p.storyboard?.enabled) throw new Error('o projeto não usa storyboard');
    p.storyboard = { ...p.storyboard, approvedHash: planHash(p.scenes), approvedAt: new Date().toISOString() };
    ops.saveProjectFile(settings, p, { scenes: false });
    return { live: false, approvedHash: p.storyboard.approvedHash };
  });
  h('project:storyboard-png', async (id: string) => { const f = await storyboardPng(id); return f; });
  h('project:storyboard', (id: string, regenerate?: boolean) => {
    const dir = projectDirOf(settings, id);
    const p = ops.readProject(settings, id);
    const sb = regenerate || !readStoryboard(dir) ? writeStoryboard(p, dir).board : readStoryboard(dir)!;
    return { board: sb, dir, html: path.join(dir, 'out', 'storyboard.html'), approved: !!p.storyboard?.approvedHash && p.storyboard.approvedHash === planHash(p.scenes), waiting: approvals.has(id), options: p.storyboard };
  });
  h('project:storyboard-set', (id: string, o: { enabled?: boolean; approval?: boolean }) => {
    const p = ops.readProject(settings, id);
    p.storyboard = o.enabled ? { ...(p.storyboard ?? {}), enabled: true, approval: !!o.approval } : undefined;
    ops.saveProjectFile(settings, p, { scenes: false });
    return p.storyboard ?? null;
  });
  h('shell:open-path', (file: string) => {
    const f = path.resolve(String(file));
    const ws = path.resolve(settings.workspace), pd = path.resolve(projectsDir(settings));
    if (!(f.startsWith(ws) || f.startsWith(pd)) || !fs.existsSync(f)) throw new Error('arquivo fora da pasta de trabalho');
    return shell.openPath(f);
  });

  /* ── Pesquisar em TikTok, Instagram, Facebook e Kwai sem API: página de busca num navegador invisível ── */
  const SOCIAL_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
  const socialPartition = (p: SocialPlatform) => `persist:social-${p}`;
  const socialBrowse = async (p: SocialPlatform, url: string, script: string) => {
    const w = new BrowserWindow({ show: false, width: 1280, height: 1600, webPreferences: { partition: socialPartition(p), sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
    try {
      w.webContents.setUserAgent(SOCIAL_UA);
      w.webContents.setAudioMuted(true);
      await Promise.race([w.loadURL(url).catch(() => {}), new Promise((r) => setTimeout(r, 45_000))]);
      await new Promise((r) => setTimeout(r, 3500));   // a busca carrega depois do HTML (SPA)
      const res = await Promise.race([w.webContents.executeJavaScript(script, true), new Promise((_, rej) => setTimeout(() => rej(new Error('a página de busca não respondeu')), 90_000))]);
      return res as { url: string; text: string; cards: Array<{ href: string; text?: string; img?: string; label?: string }> };
    } finally { if (!w.isDestroyed()) w.destroy(); }
  };
  const socialYtdlp = async (urls: string[]): Promise<unknown[]> => {
    const exe = await ensureYtDlp(settings, (line) => send({ t: 'log', line: `pesquisa: ${line}` } as EngineEvent));
    const cookies = urls[0] ? await cookieArgs(urls[0]) : [];
    const out = await new Promise<string>((resolve) => {
      const c = spawn(exe, [...cookies, '--dump-json', '--skip-download', '--no-warnings', '--ignore-errors', '--', ...urls], { windowsHide: true });
      let s = ''; c.stdout.on('data', (d: Buffer) => { s += d.toString(); });
      const t = setTimeout(() => c.kill(), 180_000);
      c.on('error', () => { clearTimeout(t); resolve(s); }); c.on('close', () => { clearTimeout(t); resolve(s); });
    });
    return out.split(/\r?\n/).flatMap((l) => { try { return [JSON.parse(l) as unknown]; } catch { return []; } });
  };
  h('social:sites', () => Object.fromEntries(Object.entries(SOCIAL_SITES).map(([k, v]) => [k, { label: v.label, icon: v.icon, needsLogin: v.needsLogin, note: v.note }])));
  /* sessão de login da pesquisa → cookies.txt (formato Netscape) para o yt-dlp ler Instagram/Facebook/TikTok/Kwai */
  setCookieProvider(async (url) => {
    const p = (['tiktok', 'instagram', 'facebook', 'kwai'] as const).find((x) => url.toLowerCase().includes(`${x}.com`));
    if (!p) return undefined;
    const list = await session.fromPartition(socialPartition(p)).cookies.get({});
    if (!list.length) return undefined;
    const dir = path.join(app.getPath('userData'), 'social-cookies');
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `${p}.txt`);
    fs.writeFileSync(file, netscapeCookies(list), { mode: 0o600 });
    return file;
  });
  const socialDeps = () => ({ browse: socialBrowse, ytdlp: socialYtdlp, log: (line: string) => send({ t: 'log', line: `pesquisa: ${line}` } as EngineEvent) });
  /** mesma pesquisa da aba YouTube (idiomas, período, formato, até 100 por idioma, views mín., máx. de seguidores) */
  h('social:search', (platform: string, q: FinderQuery | string, o?: { max?: number }) => {
    if (!isSocialPlatform(platform)) throw new Error(`rede desconhecida: ${platform}`);
    if (platform === 'kwai') throw new Error('a pesquisa no Kwai foi retirada: as páginas públicas dele não devolvem vídeos');
    if (typeof q === 'string') return searchSocial(platform, q, socialDeps(), o);
    return findSocial(platform, q, socialDeps(), settings.uiLanguage === 'en' || settings.uiLanguage === 'es' ? settings.uiLanguage : 'pt-BR');
  });
  /** login na rede: janela VISÍVEL com a mesma sessão da pesquisa (o usuário digita; o app nunca vê a senha) */
  h('social:login', (platform: string) => {
    if (!isSocialPlatform(platform)) throw new Error(`rede desconhecida: ${platform}`);
    const site = SOCIAL_SITES[platform];
    const w = new BrowserWindow({ width: 1100, height: 820, title: `Entrar no ${site.label} (sessão da pesquisa)`, autoHideMenuBar: true, webPreferences: { partition: socialPartition(platform), sandbox: true, contextIsolation: true } });
    w.webContents.setUserAgent(SOCIAL_UA);
    void w.loadURL(site.login);
    return true;
  });
  h('social:watch', (url: string) => {
    if (!/^https:\/\/(www\.)?(tiktok|instagram|facebook|kwai)\.com\//i.test(String(url))) throw new Error('link inválido');
    const host = /tiktok/.test(url) ? 'tiktok' : /instagram/.test(url) ? 'instagram' : /facebook/.test(url) ? 'facebook' : 'kwai';
    const w = new BrowserWindow({ width: 1100, height: 820, title: '▶', autoHideMenuBar: true, webPreferences: { partition: socialPartition(host as SocialPlatform), sandbox: true, contextIsolation: true } });
    w.webContents.setUserAgent(SOCIAL_UA);
    void w.loadURL(url);
    return true;
  });

  h('finder:search', (q: FinderQuery) => findOutliers(settings, q, { log: (line) => send({ t: 'log', line: `vídeos: ${line}` } as EngineEvent) }));
  /* ───────── Lacunas: a fronteira ocupa o lugar do termo; a tabela responde "quantos estão servindo isso?" ───────── */
  const frontierOf = (input: { market?: unknown; category?: unknown; windowDays?: unknown; maxSubs?: unknown; languages?: unknown }): Frontier => {
    const days = Math.round(Number(input.windowDays));
    return makeFrontier({
      market: String(input.market ?? 'pt-BR').slice(0, 16),
      category: String(input.category ?? '').trim().slice(0, 64) || 'curiosidades',
      windowDays: Number.isFinite(days) ? Math.max(7, Math.min(365, days)) : 90,
      maxSubs: Math.max(0, Math.min(10_000_000, Number(input.maxSubs) || 100_000)),
      languages: Array.isArray(input.languages) ? input.languages.filter((x): x is string => typeof x === 'string').slice(0, 6) : ['pt', 'en', 'es'],
    });
  };
  h('research:frontiers', () => listFrontiers(settings.workspace));
  h('research:gaps', (id: string) => loadGaps(settings.workspace, String(id ?? '')));
  /** Colhe a amostra da fronteira (Finder por baixo: API ou yt-dlp) e devolve os formatos ranqueados. */
  h('research:collect', async (input: { market?: unknown; category?: unknown; windowDays?: unknown; maxSubs?: unknown; languages?: unknown; refresh?: boolean; depth?: string }) => {
    const frontier = frontierOf(input);
    const depth = input.depth === 'rapida' || input.depth === 'profunda' ? input.depth : 'padrao' as const;
    const plan = depthPlan(depth);
    /* cache de 24 h: repetir a mesma fronteira/profundidade no mesmo dia não gasta outra coleta */
    const cached = input.refresh ? undefined : cachedCollection(settings.workspace, frontier, depth);
    const collection = cached ?? await collectFrontier(frontier, async (q) => {
      const r = await findOutliers(settings, { query: q.query, languages: q.languages, period: q.period, perLanguage: q.perLanguage, maxSubs: q.maxSubs, format: 'any' }, { log: (line) => send({ t: 'log', line: `lacunas: ${line}` } as EngineEvent) });
      return { videos: r.videos.map((v) => ({ id: v.id, title: v.title, channel: v.channel, views: v.views, subs: v.subs, publishedAt: v.publishedAt, ageDays: v.ageDays, durationSec: v.durationSec, language: v.searchLang, url: v.url })), warnings: r.warnings };
    }, { maxSeeds: plan.seeds, perLanguage: plan.perLanguage, log: (line) => send({ t: 'log', line: `lacunas: ${line}` } as EngineEvent) });
    const gaps = analyzeGaps(frontier, collection.videos);
    saveCachedCollection(settings.workspace, frontier, collection, depth);
    saveResearch(settings.workspace, frontier, collection, gaps);
    return { frontier, gaps, sample: collection.videos.length, cached: !!cached, depth, warnings: [...new Set(collection.warnings)].slice(0, 6) };
  });
  /** Projeto a partir da lacuna: a ideia é o formato, a skill/rota vêm da sugestão e os números viram memória. */
  h('research:create-project', (input: { frontier: Frontier; gap: Gap }) => {
    const g = input.gap, f = input.frontier;
    if (!g?.format || !f?.market) throw new Error('lacuna inválida');
    const seed = gapToProjectInput(f, g);
    let p;
    try { p = createProject(settings, { ...seed, videoType: 'custom' }); }
    catch {
      /* sugestão sem par skill/rota instalado: cai no formato vertical padrão em vez de falhar */
      p = createProject(settings, { ...seed, skillId: 'shorts-viral', routeId: 'shorts-autopilot', aspect: '9:16', targetDurationSec: Math.min(60, seed.targetDurationSec), videoType: 'custom' });
    }
    p.memories = [...p.memories, ...seed.memories];
    ops.saveProjectFile(settings, p);
    return p;
  });
  h('research:remove', (id: string) => { const dir = path.join(researchRoot(settings.workspace), String(id ?? '').replace(/[^\w-]/g, '')); if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true }); return listFrontiers(settings.workspace); });
  /** Traduz a pesquisa para cada idioma com a IA de texto (harness automático); sem IA, devolve a mesma. */
  h('finder:translate', async (query: string, langs: string[], ai?: { harness?: string; model?: string }) => {
    const out: Record<string, string> = Object.fromEntries(langs.map((l) => [l, query]));
    try {
      const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 120_000);
      const { json } = await llmJson([{ type: 'harness', harness: (ai?.harness || 'auto') as HarnessBinding['harness'], model: ai?.model || undefined }], settings, path.join(settings.workspace, 'tools', 'finder'),
        `Traduza a pesquisa de YouTube "${query}" para estes idiomas (códigos ISO): ${langs.join(', ')}. Use os termos que as pessoas realmente pesquisam em cada idioma (não tradução literal). Responda SOMENTE com JSON: {"pt":"...","en":"..."}.`, ac.signal, () => {});
      clearTimeout(t);
      for (const [k, v] of Object.entries((json ?? {}) as Record<string, unknown>)) if (langs.includes(k) && typeof v === 'string' && v.trim()) out[k] = v.trim();
    } catch { /* sem IA: mesma pesquisa em todos */ }
    return out;
  });
  /** Assistir um vídeo do YouTube numa janela do próprio app. */
  h('finder:watch', (id: string, title?: string) => {
    if (!/^[\w-]{11}$/.test(String(id))) throw new Error('vídeo inválido');
    const w = new BrowserWindow({ width: 1180, height: 720, title: title ? `▶ ${title}` : 'YouTube', autoHideMenuBar: true, webPreferences: { partition: 'persist:yt-watch', sandbox: true, contextIsolation: true } });
    void w.loadURL(`https://www.youtube.com/watch?v=${id}`);
    return true;
  });
  /** Abre um link externo no navegador (só http/https: páginas de chave de API, sites dos bancos). */
  h('shell:open-url', (url: string) => { if (!/^https?:\/\//i.test(String(url))) throw new Error('link inválido'); return shell.openExternal(String(url)); });
  h('plugins:prompt', (ids: string[], styles?: Record<string, string>) => pluginPrompt(settings, ids, styles));
  /** Vídeo de exemplo de um estilo: baixa sob demanda do site do próprio plugin para a pasta dele. */
  h('plugin:style-video', async (pluginId: string, styleId: string) => {
    const p = listPlugins(settings).find((x) => x.id === pluginId);
    const st = p?.styles?.find((x) => x.id === styleId);
    if (!p || !st) throw new Error('estilo não encontrado');
    if (st.video) return st.video;
    if (!st.videoUrl || !p.homepage || !st.videoUrl.startsWith(p.homepage)) throw new Error('este estilo não tem vídeo de exemplo');
    const dest = path.join(p.dir, 'videos', `${st.id.replace(/[^\w-]/g, '')}.mp4`);
    const r = await fetch(st.videoUrl, { signal: AbortSignal.timeout(300_000), headers: { 'User-Agent': 'FilmForge/0.1' } });
    if (!r.ok) throw new Error(`download do vídeo falhou (HTTP ${r.status})`);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, Buffer.from(await r.arrayBuffer()));
    return dest;
  });
  /** Áudio por código (mgaudio): onde está, se o Python está pronto; instalar; ouvir a trilha de um estilo. */
  h('plugin:audio-status', async () => {
    const lib = findMgAudio(settings);
    const vp = mgVenvPython(settings);
    return { lib: lib ?? null, python: fs.existsSync(vp) ? vp : null };
  });
  h('plugin:audio-install', () => ensureMgAudio(settings, { log: (line) => send({ t: 'log', line: `áudio: ${line}` } as EngineEvent) }));
  h('plugin:audio-demo', async (recipe: string, seconds = 15) => {
    const out = path.join(settings.workspace, 'library', 'music-preview', `${String(recipe).replace(/[^\w-]/g, '')}-${Math.round(seconds)}.mp3`);
    const wav = out.replace(/\.mp3$/, '.wav');
    if (fs.existsSync(wav)) return { file: wav, engine: 'cache' };
    const r = await renderCodeMusic(settings, { mood: recipe, duration: seconds, out, log: (line) => send({ t: 'log', line: `trilha: ${line}` } as EngineEvent) });
    return { file: r.file, engine: r.engine };
  });
  h('tools:list', () => TOOL_SPECS.map((t) => ({ name: t.function.name, description: t.function.description })));

  // o app como servidor MCP (Model Context Protocol) para agentes externos
  const httpUrl = () => mcpHttp?.url ?? 'http://127.0.0.1:3333/mcp';
  h('mcp:info', () => ({
    command: process.execPath,
    args: ['--mcp'],
    version: app.getVersion(),
    config: mcpClientConfig(process.execPath),
    httpUrl: httpUrl(),
    httpRunning: !!mcpHttp,
    httpConfig: JSON.stringify(mcpSetupConfigs(process.execPath, httpUrl()).http, null, 2),
    configs: mcpSetupConfigs(process.execPath, httpUrl()),
    tools: MCP_TOOLS.map((t) => ({ name: t.name, description: t.description })),
  }));
  h('mcp:http:start', async (opts?: { port?: number; host?: string; token?: string }) => {
    if (mcpHttp) return { ok: true, url: mcpHttp.url, already: true };
    try {
      mcpHttp = await runMcpHttp(mcpDeps(), {
        host: opts?.host || process.env.FILMFORGE_MCP_HOST || '127.0.0.1',
        port: Number(opts?.port ?? process.env.FILMFORGE_MCP_PORT ?? 3333),
        token: opts?.token || process.env.FILMFORGE_MCP_TOKEN,
        path: '/mcp',
      });
      return { ok: true, url: mcpHttp.url };
    } catch (e) {
      return { ok: false, error: (e as Error).message };
    }
  });
  h('mcp:http:stop', async () => {
    if (!mcpHttp) return { ok: true, stopped: false };
    try { await mcpHttp.close(); } catch { /* ignore */ }
    mcpHttp = null;
    return { ok: true, stopped: true };
  });
  h('mcp:http:status', () => ({ running: !!mcpHttp, url: httpUrl(), host: mcpHttp?.host, port: mcpHttp?.port }));
  h('clipboard:write', (text: string) => { clipboard.writeText(String(text ?? '')); return true; });

  /* ───────── Automações: contas Google, Flow, Antigravity por conta, SRT ───────── */
  const autoState = () => ({ config: auto.config(settings), accounts: auto.listAccounts(settings), browser: auto.detectBrowser(settings), max: auto.MAX_ACCOUNTS, flowUrl: auto.config(settings).flowUrl || auto.DEFAULT_FLOW_URL });
  const autoSave = () => { saveSettings(settings); return autoState(); };
  h('auto:get', () => autoState());
  h('auto:set-config', (patch: { browserPath?: string; extensionDir?: string; flowUrl?: string; showGuruBrowser?: boolean }) => {
    const cfg = auto.config(settings);
    for (const k of ['browserPath', 'extensionDir', 'flowUrl'] as const) if (k in patch) cfg[k] = String(patch[k] ?? '').trim() || undefined;
    if ('showGuruBrowser' in patch) cfg.showGuruBrowser = patch.showGuruBrowser === true || undefined;
    return autoSave();
  });
  h('auto:account-add', (label: string, email?: string) => { auto.addAccount(settings, label, email); return autoSave(); });
  h('auto:account-update', (id: string, patch: { label?: string; email?: string }) => { auto.updateAccount(settings, id, patch); return autoSave(); });
  h('auto:account-remove', (id: string) => { const dir = auto.removeAccount(settings, id); return { ...autoSave(), keptDir: dir }; });
  h('auto:open', (id: string, target: 'login' | 'flow' | 'guru' | 'social') => { const r = auto.openBrowser(settings, id, target); saveSettings(settings); return r; });
  h('auto:open-folder', (id: string) => shell.openPath(auto.accountDir(settings, id)));
  h('auto:agy-login', (id: string) => {
    const cmd = resolveHarnessCommand(settings.harnesses.antigravity);
    if (!cmd.found) throw new Error('Antigravity CLI (agy) não encontrado — confira em Configurações → Harnesses');
    auto.openAgyLogin(settings, id, cmd.command); return true;
  });
  h('auto:agy-use', (id: string) => { auto.config(settings).agyAccount = id || undefined; return autoSave(); });
  h('auto:youtube-use', (id: string) => { auto.config(settings).youtubeAccount = id || undefined; return autoSave(); });
  h('auto:prompts-get', (id: string) => auto.readPrompts(settings, id));
  h('auto:prompts-save', (id: string, text: string) => { const r = auto.savePrompts(settings, id, text); clipboard.writeText(text.split(/\r?\n/).map((x) => x.trim()).filter(Boolean).join('\n')); return r; });
  h('auto:downloads', (id: string) => auto.listDownloads(settings, id));
  h('auto:import', async (accountId: string, file: string, projectId: string, sceneId: string) => {
    idle(projectId);
    const p = ops.readProject(settings, projectId);
    const dest = await auto.importToScene(settings, p, projectDirOf(settings, projectId), accountId, file, sceneId);
    ops.saveProjectFile(settings, p);
    return dest;
  });
  let srtAbort: AbortController | undefined;
  h('auto:srt', async (file: string, o: auto.SrtOptions) => {
    srtAbort?.abort(); srtAbort = new AbortController();
    return auto.srtFromAudio(settings, file, toolsDir(), o ?? {}, srtAbort.signal, (line) => send({ t: 'log', line } as EngineEvent));
  });
  h('auto:srt-cancel', () => { srtAbort?.abort(); return true; });
  h('auto:show-file', (file: string) => { shell.showItemInFolder(file); return true; });
  /* Testar Flow: "diagnose" só lê a página (não gasta créditos); "image"/"video" gera uma mídia de teste */
  /* créditos de cada conta: só leitura da página do Flow; o navegador aberto só para isso é fechado depois */
  h('auto:flow-credits', async (id?: string) => {
    const log = (line: string) => send({ t: 'log', line } as EngineEvent);
    const flowUrl = auto.config(settings).flowUrl?.trim() || auto.DEFAULT_FLOW_URL;
    const accs = id ? auto.config(settings).accounts.filter((a) => a.id === id) : auto.config(settings).accounts;
    const out: Array<{ id: string; label: string; value?: number; text: string; error?: string }> = [];
    for (const a of accs) {
      const wasUp = await auto.isBrowserUp(a.id);
      try {
        const port = await auto.ensureFlowBrowser(settings, a.id, log);
        const r = await flowCredits(port, flowUrl);
        a.credits = { value: r.value, text: r.text, at: new Date().toISOString() };
        out.push({ id: a.id, label: a.label, value: r.value, text: r.text });
        if (!wasUp) await closeBrowser(port);
      } catch (e) { out.push({ id: a.id, label: a.label, text: '', error: (e as Error).message }); }
    }
    saveSettings(settings);
    return out;
  });
  /* nova skill a partir de vídeos de referência (provedor com visão) */
  let skillGenAbort: AbortController | undefined;
  h('skill:from-videos', async (input: SkillGenInput) => {
    skillGenAbort?.abort(); skillGenAbort = new AbortController();
    return generateSkillFromVideos(settings, input, toolsDir(), (line) => send({ t: 'log', stepId: 'skillgen', line } as EngineEvent), skillGenAbort.signal);
  });
  h('skill:from-videos-cancel', () => { skillGenAbort?.abort(); return true; });
  /** Skill a partir de um documento de prompts/diretrizes (.docx/.md/.txt), com o harness escolhido. */
  h('skill:from-doc', async (input: SkillDocInput) => {
    skillGenAbort?.abort(); skillGenAbort = new AbortController();
    return generateSkillFromDoc(settings, input, (line) => send({ t: 'log', stepId: 'skillgen', line } as EngineEvent), skillGenAbort.signal);
  });
  /** Skill de ESTILO a partir de um plugin (o plugin é o harness): lê tudo e escreve a skill do FilmForge. */
  h('skill:from-plugin', async (input: PluginSkillInput) => {
    skillGenAbort?.abort(); skillGenAbort = new AbortController();
    return generateSkillFromPlugin(settings, input, (line) => send({ t: 'log', stepId: 'skillgen', line } as EngineEvent), skillGenAbort.signal);
  });
  h('skill:from-plugin-cancel', () => { skillGenAbort?.abort(); return true; });
  /* títulos no padrão de um canal clonado, canal ou vídeo */
  h('titles:suggest', (input: TitleSuggestInput) => suggestTitles(settings, input, (line) => send({ t: 'log', stepId: 'craft', line } as EngineEvent)));
  /* nota de um título antes de publicar: as seis checagens, sem IA (mede, não opina) */
  h('titles:score', (input: TitleScoreInput) => scoreTitle(input));
  /* A/B: registra o teste, mede views ÷ mediana do canal e devolve os campeões ao banco */
  h('ab:list', () => ({ tests: listAb(settings), champions: champions(settings) }));
  h('ab:create', (input: CreateAbInput) => createAb(settings, input));
  h('ab:measure', (id: string) => measureAb(settings, id, (line) => send({ t: 'log', stepId: 'craft', line } as EngineEvent)));
  h('ab:patch', (id: string, patch: Record<string, unknown>) => patchAb(settings, id, patch as never));
  h('ab:champions', () => champions(settings));
  /* benchmark de nicho: corpus de centenas/milhares de títulos + comparação canal × mercado */
  h('niche:list', () => listNiches(settings));
  h('niche:get', (id: string) => readNiche(settings, id));
  /* PICOS DE ÁUDIO (forma de onda da timeline): um passe de ffmpeg + cache ao lado do arquivo */
  h('peaks:get', async (file: string) => {
    const abs = path.resolve(String(file));
    const roots = [path.resolve(projectsDir(settings)), path.resolve(settings.workspace)];
    if (!roots.some((r) => abs === r || abs.startsWith(r + path.sep))) throw new Error('arquivo fora da pasta de trabalho');
    return audioPeaks(settings.ffmpeg, abs);
  });
  /* PRÉVIA DO GUIADO: um clipe de 10 s (loop) do cartão da skill ou de um quadro */
  h('preview:clip', async (o: { image?: string; text?: string; aspect?: string }) => {
    const dir = path.join(settings.workspace, 'cache', 'previews');
    fs.mkdirSync(dir, { recursive: true });
    const key = createHash('sha1').update(`${o.image ?? ''}|${o.text ?? ''}|${o.aspect ?? ''}`).digest('hex').slice(0, 16);
    const out = path.join(dir, `${key}.mp4`);
    if (fs.existsSync(out) && fs.statSync(out).size > 1000) return out;
    const { w, h } = ff.resolution((o.aspect as never) ?? '9:16');
    if (o.image && fs.existsSync(o.image)) {
      await ff.run(settings.ffmpeg, ['-y', '-loop', '1', '-i', o.image, '-t', '10',
        '-vf', `scale=${Math.round(w * 1.12)}:-2,zoompan=z='min(zoom+0.0007,1.18)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=300:s=${w}x${h}:fps=30,format=yuv420p`,
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-an', out]);
    } else {
      const txt = path.join(dir, `${key}.txt`);
      fs.writeFileSync(txt, (o.text ?? 'FilmForge').replace(/[\r\n]+/g, ' ').slice(0, 40), 'utf8');
      const font = process.platform === 'win32' ? `fontfile='C\\:/Windows/Fonts/arialbd.ttf':` : '';
      const tf = txt.replace(/\\/g, '/').replace(/:/g, '\\:');
      await ff.run(settings.ffmpeg, ['-y', '-f', 'lavfi', '-i', `gradients=s=${w}x${h}:c0=#151a2e:c1=#7c5cff:x0=0:y0=0:x1=${w}:y1=${h}:d=10:r=30`,
        '-vf', `drawtext=${font}textfile='${tf}':fontcolor=white:fontsize=${Math.round(Math.min(w, h) / 14)}:x=(w-text_w)/2:y=(h-text_h)/2,format=yuv420p`,
        '-t', '10', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-an', out]);
    }
    return out;
  });
  h('niche:build', async (input: NicheBuildInput) => {
    const corpus = await buildNiche(settings, input, (line) => send({ t: 'log', stepId: 'craft', line } as EngineEvent));
    const niche = nicheStructure(corpus);
    const comparison = corpus.seedTitles?.length ? nicheVsChannel(titleStructure(corpus.seedTitles), niche) : undefined;
    return { corpus, structure: niche, comparison };
  });
  /* thumbnail modelada de um canal clonado, canal, vídeo ou link → novo template em Configurações */
  h('thumb:model', async (input: ThumbModelInput) => {
    const r = await modelThumbnail(settings, input, (line) => send({ t: 'log', stepId: 'craft', line } as EngineEvent));
    settings.thumbnails = [...(settings.thumbnails ?? []).filter((t) => t.id !== r.template.id), r.template];
    saveSettings(settings);
    return r;
  });
  /* SKILL.md do Claude (arquivo, pasta, .zip ou GitHub) → plugin + skill + rota */
  h('skill:import-claude', async (input: SkillImportInput) => {
    skillGenAbort?.abort(); skillGenAbort = new AbortController();
    const log = (line: string) => send({ t: 'log', stepId: 'skillgen', line } as EngineEvent);
    const r = await importClaudeSkill(settings, input, log, skillGenAbort.signal);
    /* o plugin já sai adaptado: cada sub-skill entra só na etapa dela (com a IA escolhida para refinar, ou pelos nomes) */
    try { await adaptPlugin(settings, r.plugin.id, { harness: input.harness ?? '', model: input.model, log, signal: skillGenAbort.signal }); }
    catch (e) {
      try { await adaptPlugin(settings, r.plugin.id, { harness: '', log }); } catch { /* sem adaptação: entra inteiro, como antes */ }
      r.warnings.push(`adaptação com IA falhou; usada a adaptação pelos nomes dos arquivos (${(e as Error).message.slice(0, 160)})`);
    }
    send({ t: 'plugins.changed' } as unknown as EngineEvent);
    return r;
  });
  h('auto:flow-test', async (id: string, mode: 'diagnose' | 'image' | 'video', prompt?: string, target?: { projectId?: string; sceneId?: string }) => {
    const log = (line: string) => send({ t: 'log', line } as EngineEvent);
    const acc = auto.flowAccount(settings, id);
    const port = await auto.ensureFlowBrowser(settings, acc.id, log);
    const debugDir = auto.flowDebugDir(settings, acc.id);
    const flowUrl = auto.config(settings).flowUrl?.trim() || auto.DEFAULT_FLOW_URL;
    if (mode === 'diagnose') return { mode, debugDir, ...(await flowDiagnose(port, flowUrl, debugDir)) };
    /* com projeto + cena: gera no formato do projeto e MOVE o resultado para dentro da cena */
    const proj = target?.projectId ? ops.readProject(settings, target.projectId) : undefined;
    const scene = proj?.scenes.find((x) => x.id === target?.sceneId);
    if (target?.projectId && !scene) throw new Error('escolha a cena do projeto');
    if (proj) idle(proj.id);
    const dest = path.join(auto.accountDir(settings, acc.id), 'downloads', `flow-teste-${Date.now()}.${mode === 'video' ? 'mp4' : 'png'}`);
    const file = await flowGenerate({ port, flowUrl, prompt: prompt?.trim() || scene?.videoPrompt || scene?.visualIntent || (mode === 'video' ? 'A slow cinematic drone shot over a misty mountain lake at sunrise' : 'A cozy pixel art coffee shop on a rainy night, warm lights, detailed'),
      media: mode, dest, timeoutSec: mode === 'video' ? 600 : 240, log, debugDir, aspect: proj?.aspect ?? '16:9', seconds: scene?.durationSec ?? 8,
      projectUrl: auto.flowProjectOf(settings, acc.id), onProject: (u) => auto.setFlowProject(settings, acc.id, u) });
    if (proj && scene) {
      const p = ops.readProject(settings, proj.id);
      const moved = await auto.importToScene(settings, p, projectDirOf(settings, p.id), acc.id, file, scene.id, true);
      ops.saveProjectFile(settings, p);
      log(`Flow: resultado movido para o projeto "${p.name}", cena ${scene.index}`);
      return { mode, debugDir, file: moved, project: p.name, scene: scene.index };
    }
    return { mode, debugDir, file };
  });
  /** Testa o servidor MCP de verdade: sobe `FilmForge.exe --mcp` e faz o handshake. */
  h('mcp:selftest', async () => {
    /* Testa o protocolo e as ferramentas de verdade, no próprio processo: sem
       depender de subir um segundo Electron (que disputaria o perfil). */
    const server = createMcpServer(mcpDeps());
    const rpc = (id: number, method: string, params?: unknown) => server.handle({ jsonrpc: '2.0', id, method, params })
      .then((r) => r as { result?: { protocolVersion?: string; serverInfo?: { name?: string }; tools?: unknown[]; content?: Array<{ text?: string }>; isError?: boolean } | undefined; error?: { message?: string } } | null)
      .catch(() => null);
    const init = await rpc(1, 'initialize', { protocolVersion: '2024-11-05', clientInfo: { name: 'filmforge-selftest', version: app.getVersion() } });
    const list = await rpc(2, 'tools/list');
    const call = await rpc(3, 'tools/call', { name: 'filmforge_projects', arguments: {} });
    const resources = await rpc(4, 'resources/list');
    const tools = list?.result?.tools ?? [];
    let projects = -1;
    try { projects = (JSON.parse(call?.result?.content?.[0]?.text ?? '[]') as unknown[]).length; } catch { /* erro */ }
    const res = (resources?.result as { resources?: unknown[] } | undefined)?.resources ?? [];
    const ok = !!init?.result?.serverInfo && tools.length > 0 && projects >= 0 && res.length > 0;
    return { ok, protocolVersion: init?.result?.protocolVersion, server: init?.result?.serverInfo?.name, tools: tools.length, projects, resources: res.length, error: ok ? undefined : 'o servidor não respondeu ao handshake/ferramentas' };
  });

  // diálogos do sistema e mídia de exemplo (copiada para o workspace, onde a interface pode exibi-la)
  /** Vídeo de referência por LINK (remix/clone): baixa com o yt-dlp para a pasta de downloads do app e devolve o caminho. */
  h('refvideo:download', async (url: string) => {
    const u = String(url ?? '').trim();
    if (!/^https?:\/\/\S+$/i.test(u)) throw new Error('cole um link de vídeo (http/https)');
    const dir = path.join(app.getPath('userData'), 'downloads');
    return downloadVideo(settings, u, dir, undefined, (l) => send({ t: 'log', projectId: '', line: l } as EngineEvent));
  });
  h('dialog:open-file', async (o?: { title?: string; filters?: Array<{ name: string; extensions: string[] }> }) => {
    const r = await dialog.showOpenDialog(win!, { title: o?.title, properties: ['openFile'], filters: o?.filters });
    return r.canceled ? null : r.filePaths[0] ?? null;
  });
  h('dialog:open-dir', async (o?: { title?: string; defaultPath?: string }) => {
    const r = await dialog.showOpenDialog(win!, { title: o?.title, defaultPath: o?.defaultPath, properties: ['openDirectory', 'createDirectory'] });
    return r.canceled ? null : r.filePaths[0] ?? null;
  });
  /** Importa um arquivo de áudio como VOZ (pasta voices): vira referência de timbre para OmniVoice/Wan2GP. */
  h('voices:import', async (src?: string, wanted?: string) => {
    let file = src?.trim();
    if (!file) {
      const r = await dialog.showOpenDialog(win!, { title: 'Arquivo de áudio da voz (10–30 s de fala limpa funcionam melhor)', properties: ['openFile'], filters: [{ name: 'Áudio', extensions: ['mp3', 'wav', 'm4a', 'flac', 'ogg', 'aac', 'opus', 'mp4', 'webm'] }] });
      if (r.canceled || !r.filePaths[0]) return null;
      file = r.filePaths[0];
    }
    if (!fs.existsSync(file)) throw new Error('arquivo não encontrado');
    fs.mkdirSync(voicesDir(), { recursive: true });
    /* amostra tocada pelo ▶ (prévia em library/voice-preview): o nome vem do rótulo da voz, não de "narration" */
    const base = (wanted?.trim() || path.basename(file).replace(/\.[^.]+$/, '')).replace(/[^\p{L}\p{N} _-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'voz';
    let name = base, k = 2;
    const ext = /\.(mp3|wav|m4a|flac|ogg)$/i.test(file) ? path.extname(file).toLowerCase() : '.wav';
    while (fs.existsSync(path.join(voicesDir(), name + ext))) name = `${base} (${k++})`;
    const dest = path.join(voicesDir(), name + ext);
    /* formatos que o OmniVoice não lê (aac, opus, vídeo): converte para wav mono 24 kHz */
    if (ext === '.wav' && !/\.wav$/i.test(file)) await run(settings.ffmpeg, ['-y', '-i', file, '-vn', '-ac', '1', '-ar', '24000', dest]);
    else fs.copyFileSync(file, dest);
    recordQuiet('voice', name + ext, { title: name, data: { from: wanted ? 'amostra' : 'arquivo', source: path.basename(file) }, file: dest });
    return { name: name + ext, path: dest };
  });
  h('media:import', (src: string, kind: 'skill' | 'thumb') => {
    if (!fs.existsSync(src)) throw new Error('arquivo não encontrado');
    if (!/\.(png|jpe?g|webp|gif|mp4|webm|mov)$/i.test(src)) throw new Error('use imagem (png/jpg/webp/gif) ou vídeo (mp4/webm/mov)');
    const dir = path.join(settings.workspace, 'library', kind === 'skill' ? 'skill-media' : 'thumb-media');
    fs.mkdirSync(dir, { recursive: true });
    const dest = path.join(dir, `${Date.now()}-${path.basename(src).replace(/[^\w.-]+/g, '_')}`);
    fs.copyFileSync(src, dest);
    return dest;
  });
  /** Prévia automática de cada skill: o vídeo final mais recente feito com ela. */
  h('skill:previews', () => {
    const out: Record<string, string> = {};
    for (const p of listProjects(settings)) {
      try {
        const pr = ops.readProject(settings, p.id); const k = pr.skillId ?? pr.skill?.id; if (!k || out[k]) continue;
        const f = path.join(projectDirOf(settings, p.id), 'out', 'final.mp4'); if (fs.existsSync(f)) out[k] = f;
      } catch { /* ignora */ }
    }
    return out;
  });
  h('theme:set', (t: 'dark' | 'light') => {
    settings.theme = t === 'light' ? 'light' : 'dark'; saveSettings(settings);
    try { win?.setTitleBarOverlay?.(overlayFor(settings.theme)); } catch { /* macOS */ }
    win?.setBackgroundColor(bgFor(settings.theme));
    return settings.theme;
  });
  h('projects:set-dir', (dir: string, move: boolean) => {
    if (running.size || batch) throw new Error('aguarde as execuções terminarem antes de mudar a pasta');
    if (!dir?.trim()) throw new Error('escolha uma pasta');
    const target = path.resolve(dir.trim()); const from = path.resolve(projectsDir(settings));
    if (target === from) return { dir: target, moved: 0 };
    if ((target + path.sep).startsWith(from + path.sep)) throw new Error('a nova pasta não pode ficar dentro da pasta atual');
    fs.mkdirSync(target, { recursive: true });
    let moved = 0;
    if (move && fs.existsSync(from)) {
      for (const id of fs.readdirSync(from)) {
        const src = path.join(from, id); const dst = path.join(target, id);
        if (!fs.existsSync(path.join(src, 'project.json')) || fs.existsSync(dst)) continue;
        try { fs.renameSync(src, dst); } catch { fs.cpSync(src, dst, { recursive: true }); fs.rmSync(src, { recursive: true, force: true }); }
        rewritePaths(path.join(dst, 'project.json'), src, dst);
        rewritePaths(path.join(dst, 'cache', 'index.json'), src, dst);
        moved++;
      }
    }
    settings.projectsDir = target === path.resolve(path.join(settings.workspace, 'projects')) ? undefined : target;
    saveSettings(settings);
    return { dir: target, moved };
  });

  // testes de configuração
  h('harness:test', async (id: string, override?: Settings['harnesses'][string & keyof Settings['harnesses']]) => {
    const cfg = override ?? settings.harnesses[id as keyof Settings['harnesses']];
    if (!cfg) throw new Error('harness não configurado');
    return detectHarnessAsync(cfg);
  });
  h('harness:models', async (id: string, override?: Settings['harnesses'][keyof Settings['harnesses']]) => {
    const cfg = override ?? settings.harnesses[id as keyof Settings['harnesses']];
    if (!cfg) throw new Error('harness não configurado');
    return listHarnessModels(cfg);
  });
  h('harness:test-prompt', async (id: string, model?: string, override?: Settings['harnesses'][keyof Settings['harnesses']]) => {
    const cfg = override ?? settings.harnesses[id as keyof Settings['harnesses']];
    if (!cfg) throw new Error('harness não configurado');
    const cwd = path.join(app.getPath('temp'), 'filmforge-test'); fs.mkdirSync(cwd, { recursive: true });
    const t0 = Date.now();
    const r = await runHarness(cfg, { cwd, prompt: 'Responda somente com a palavra: OK', model: model || undefined, signal: AbortSignal.timeout(90000) });
    return { ok: r.ok, ms: Date.now() - t0, output: (r.stdout || r.stderr).trim().slice(0, 400) };
  });
  h('api:test', (p: Settings['providers'][number], opts?: { language?: string }) => prov.testProvider(p, opts ?? {}));
  /* procura ffmpeg/ffprobe no PATH e nas pastas comuns (Downloads, WinGet, pasta do app) */
  h('ffmpeg:detect', () => detectBins());
  /* executa -version de verdade: mostra erro de antivírus/DLL faltando antes de renderizar */
  h('ffmpeg:test', () => probeBins());
  h('stock:test', (src: 'pexels' | 'pixabay' | 'wikipedia', override?: Settings['stock']) => testSource({ ...settings, stock: override ?? settings.stock }, src));
  h('whisper:test', async (cfg: Settings['whisper']) => {
    const c = cfg ?? settings.whisper!;
    const r = spawnSync(c.python || 'python', ['-c', 'import faster_whisper,sys;print(faster_whisper.__version__)'], { encoding: 'utf8', timeout: 20000 });
    return r.status === 0 ? { ok: true, message: `faster-whisper ${r.stdout.trim()}` } : { ok: false, message: (r.stderr || r.error?.message || 'faster-whisper não encontrado').trim().split('\n').pop() };
  });
  h('whisper:install', async () => {
    const r = await ensureWhisper(settings, { log: (l) => send({ t: 'log', line: `whisper: ${l}` }) });
    saveSettings(settings);
    return { ok: true, python: r.python, version: r.version, created: r.created };
  });
  h('wan2gp:test', async () => { const m = await Wan2gpClient.get(settings.wan2gp!, path.join(toolsDir(), 'wan2gp_bridge.py')).models(); return { ok: true, models: m }; });
  h('settings:get', () => settings);
  h('settings:set', (s: Settings) => { settings = s; saveSettings(s); return true; });
  /** skill padrão dos projetos novos (📌 no card de skill do Novo projeto) */
  h('settings:default-skill', (id: string) => { settings.defaults = { ...(settings.defaults ?? {}), newProjectSkill: id || undefined } as Settings['defaults']; saveSettings(settings); return settings.defaults?.newProjectSkill ?? DEFAULT_NEW_SKILL; });
  /* perfil portátil: onde ficam os dados e como levar tudo para outro PC */
  h('portable:info', () => ({ portable: !!dataRoot, root: dataRoot?.root, reason: dataRoot?.reason, settingsFile: settingsFile(), workspace: settings.workspace,
    plugins: pluginsRoot(settings), projects: projectsDir(settings) }));
  /* ── salvar/restaurar as configurações do app (arquivo único; chaves cifradas com senha ou fora) ── */
  h('settings:backup-export', async (o: { password?: string } = {}) => {
    const r = await dialog.showSaveDialog(win!, { title: 'Salvar configurações do app', defaultPath: path.join(app.getPath('documents'), `filmforge-config-${new Date().toISOString().slice(0, 10)}.ffsettings.json`), filters: [{ name: 'Configurações do FilmForge', extensions: ['json'] }] });
    if (r.canceled || !r.filePath) return null;
    const b = exportAppSettings(settings, { password: o.password || undefined });
    fs.writeFileSync(r.filePath, JSON.stringify(b, null, 2));
    return { file: r.filePath, secrets: b.secrets, providers: settings.providers.length };
  });
  h('settings:backup-import', async (o: { password?: string } = {}) => {
    const r = await dialog.showOpenDialog(win!, { title: 'Restaurar configurações do app', properties: ['openFile'], filters: [{ name: 'Configurações do FilmForge', extensions: ['json'] }] });
    if (r.canceled || !r.filePaths[0]) return null;
    const b = JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8'));
    settings = importAppSettings(settings, b, { password: o.password || undefined });
    saveSettings(settings);
    return { file: r.filePaths[0], secrets: b.secrets, providers: settings.providers.length };
  });
  /* ── configuração COMPLETA do projeto (rota com provedores por etapa, vozes, legenda, efeitos…) + os provedores que usa ── */
  h('projcfg:save', async (id: string, o: { name?: string; password?: string; toFile?: boolean; withInput?: boolean } = {}) => {
    const p = ops.readProject(settings, id);
    const cfg = saveProjectConfig(settings, exportProjectConfig(settings, p, { name: o.name, password: o.password || undefined, withInput: o.withInput }));
    let file: string | undefined;
    if (o.toFile) {
      const r = await dialog.showSaveDialog(win!, { title: 'Exportar configuração do projeto', defaultPath: path.join(app.getPath('documents'), `${cfg.id}.ffproject.json`), filters: [{ name: 'Configuração de projeto', extensions: ['json'] }] });
      if (!r.canceled && r.filePath) { fs.writeFileSync(r.filePath, JSON.stringify(cfg, null, 2)); file = r.filePath; }
    }
    return { id: cfg.id, name: cfg.name, file, providers: cfg.providers.api.length + cfg.providers.comfyServers.length + Object.keys(cfg.providers.harnesses).length + cfg.providers.mediaBanks.length + (cfg.providers.wan2gp ? 1 : 0) };
  });
  h('projcfg:list', () => listProjectConfigs(settings));
  h('projcfg:delete', (id: string) => { deleteProjectConfig(settings, id); return true; });
  h('projcfg:import-file', async () => {
    const r = await dialog.showOpenDialog(win!, { title: 'Importar configuração de projeto', properties: ['openFile'], filters: [{ name: 'Configuração de projeto', extensions: ['json'] }] });
    if (r.canceled || !r.filePaths[0]) return null;
    const c = readProjectConfig(settings, r.filePaths[0]);
    return saveProjectConfig(settings, { ...c, id: '' }).id;
  });
  h('projcfg:apply', (id: string, cfgId: string, password?: string, withInput?: boolean) => {
    const p = ops.readProject(settings, id);
    const cfg = readProjectConfig(settings, cfgId);
    const r = applyProjectConfig(p, cfg, password || undefined);
    /* título e prompt de entrada só quando pedido (por padrão o projeto mantém os seus) */
    if (withInput && cfg.input) { if (cfg.input.title.trim()) p.name = cfg.input.title; if (cfg.input.idea.trim()) p.idea = cfg.input.idea; }
    ops.saveProjectFile(settings, p);
    return r;
  });
  h('portable:export', async () => {
    const r = await dialog.showOpenDialog(win!, { title: `Pasta onde criar ${DATA_DIR_NAME} (perfil portátil)`, properties: ['openDirectory', 'createDirectory'] });
    if (r.canceled || !r.filePaths[0]) return null;
    return exportPortableProfile(r.filePaths[0]);
  });
  h('portable:import', async () => {
    const r = await dialog.showOpenDialog(win!, { title: `Pasta ${DATA_DIR_NAME} (ou a pasta que a contém)`, properties: ['openDirectory'] });
    if (r.canceled || !r.filePaths[0]) return null;
    const out = importPortableProfile(r.filePaths[0]);
    send({ t: 'plugins.changed' } as unknown as EngineEvent);
    return out;
  });
  h('portable:open', () => shell.openPath(dataRoot?.root ?? app.getPath('userData')));
  h('harness:detect', async () => Object.fromEntries(await Promise.all(Object.entries(settings.harnesses).map(async ([id, cfg]) => [id, await detectHarnessAsync(cfg)]))));
  h('comfy:ping', async (id: string, url?: string) => {
    const srv = url ? { id: 'tmp', url } : settings.comfyServers.find((s) => s.id === id);
    return srv ? new ComfyClient(srv).ping() : { ok: false, error: 'servidor não encontrado' };
  });

  /* LoRAs de estilo do MiniMax H3 no servidor (seletor de executor): realismo/cinema primeiro; sem as de velocidade */
  h('comfy:loras', async (id: string) => {
    const srv = settings.comfyServers.find((s) => s.id === id) ?? settings.comfyServers[0];
    if (!srv) return { real: [], other: [], error: 'servidor ComfyUI não configurado' };
    try {
      const info = await new ComfyClient(srv).objectInfo() as Record<string, { input?: { required?: { lora_name?: unknown[] } } }>;
      const l = info['LoraLoaderModelOnly']?.input?.required?.lora_name?.[0];
      return h3StyleLoras(Array.isArray(l) ? l as string[] : []);
    } catch (e) { return { real: [], other: [], error: `ComfyUI fora do ar (${(e as Error).message})` }; }
  });

  const wan = () => {
    if (!settings.wan2gp?.root) throw new Error('configure a pasta do Wan2GP em Provedores');
    return Wan2gpClient.get(settings.wan2gp, path.join(toolsDir(), 'wan2gp_bridge.py'));
  };
  h('wan2gp:models', () => wan().models());
  /* catálogo completo das definições do Wan2GP (baixados ou não), por categoria; add=true junta todos nos modelos do app */
  h('wan2gp:catalog', (add?: boolean) => {
    const models = settings.wan2gp?.root ? scanWan2gpCatalog(settings.wan2gp.root) : [];
    const added = add ? syncWan2gpCatalog() : 0;
    return { models, labels: CATEGORY_LABEL, added, loaded: settings.wan2gpModels ?? [] };
  });
  /* modelos com pesos no disco, já com a modalidade do app (imagem/vídeo/voz/música) */
  h('wan2gp:availability', async () => (await wan().availability()).map((m) => ({ ...m, kind: wan2gpKind(m) })));
  /* Showrunner: abre o servidor do Wan2GP se estiver fechado (soltando a ponte local da GPU) e mostra a página no navegador */
  h('wan2gp:showrunner-open', async () => {
    if (!settings.wan2gp?.root) throw new Error('configure a pasta do Wan2GP');
    const base = wanServer(settings.wan2gp);
    if (!(await showrunnerUp(base))) { Wan2gpClient.shutdownAll(); setWanDirector(settings.wan2gp.root, settings.wan2gp.director); await ensureWanServer(settings.wan2gp, () => undefined); }
    await shell.openExternal(`${base}/showrunner/`);
    return { ok: true, url: `${base}/showrunner/` };
  });
  h('wan2gp:showrunner-status', async () => { const base = wanServer(settings.wan2gp ?? { root: '', python: '', cliArgs: [] }); return { up: await showrunnerUp(base), url: `${base}/showrunner/` }; });
  h('wan2gp:defaults', (modelType: string) => wan().defaults(modelType));
  /* MiniMax H3: modelos instalados × LoRAs de aceleração (2/3/4/8 passos) da pasta loras/minimax_h3 */
  /* modelos especiais do Wan2GP: troca de personagem/objeto e 2D → 3D (instalados ou para baixar no 1º uso) */
  h('wan2gp:special-models', async () => { let av: Array<{ model_type: string; status: string }> = []; try { av = await wan().availability(); } catch { /* sem ponte: só as definições */ } return { models: scanSpecialModels(settings.wan2gp?.root ?? '', av), current: settings.wan2gp?.special ?? {} }; });
  h('wan2gp:h3-options', async () => { const loras = scanH3Loras(settings.wan2gp?.root ?? ''); const av = await wan().availability(); return { loras, options: h3Options(av, loras), current: settings.wan2gp?.h3 ?? {} }; });

  // sistema de memória do FilmForge
  h('memory:stats', () => memory.getMemoryStats());
  h('memory:list', () => memory.readMemories());
  h('memory:get', (name: string) => memory.getMemory(name));
  h('memory:search-tag', (tag: string) => memory.searchMemoriesByTag(tag));
  h('memory:search-type', (type: 'user' | 'feedback' | 'project' | 'reference') => memory.searchMemoriesByType(type));
  h('memory:save', (mem: Parameters<typeof memory.saveMemory>[0]) => memory.saveMemory(mem));
  h('memory:delete', (name: string) => memory.deleteMemory(name));
  h('memory:initialized', () => memory.isInitialized());

  // projetos (CRUD)
  /* uma linha problemática não pode derrubar a lista inteira: cada projeto falha sozinho */
  h('project:list', async () => {
    const base = () => Promise.all(listProjects(settings).map((p) => projectRow(p.id).catch(() => ({
      id: p.id, name: p.name ?? p.id, videoType: p.videoType ?? 'custom', createdAt: p.createdAt ?? '', scenes: 0, scenesWithMedia: 0,
      hasFinal: false, running: false, totalMs: 0, firstFrame: null, frameFromFinal: false, status: 'new', runs: 0, updatedAt: p.createdAt ?? '',
      plugins: [], dir: projectDirOf(settings, p.id),
    }))));
    const db = getDb();
    if (!db) return base();
    let rows;
    try { db.syncIndex(settings); rows = db.listRows(new Set(running.keys())); }
    catch (e) { dumpErr('db-list', e); return base(); }
    return Promise.all(rows.map(async (r) => {
      const firstFrame = r.running ? null : await ensureFirstFrame(settings, r.id).catch(() => null);
      return { ...r, firstFrame, frameFromFinal: !!r.hasFinal && !!firstFrame };
    }));
  });
  h('project:refresh', (id: string) => projectRow(id));
  h('project:create', async (input0: CreateInput) => {
    const p = await createProjectFull(input0);
    /* ➕ Parte N pelo Novo projeto: herda as definições do anterior e copia retratos, cenários e objetos */
    if (input0.nextPartOf) {
      const prev = ops.readProject(settings, String(input0.nextPartOf));
      const n = applyNextPart(prev, p, true);
      ops.saveProjectFile(settings, p);
      send({ t: 'log', projectId: p.id, line: `➕ ${p.name}: continuação de "${prev.name}" — definições herdadas, ${(p.characters ?? []).length} item(ns) do elenco, ${n} retrato(s)/cenário(s)/objeto(s) copiados. Personagens novos que o roteiro, o gibi ou o storyboard pedirem entram na bíblia.` } as EngineEvent);
    }
    return p;
  });
  h('project:next-part-draft', (id: string) => nextPartDraft(String(id)));
  h('series:formulas', () => SERIES_FORMULAS.map((f) => ({ id: f.id, name: f.name, premise: f.premise })));
  h('series:next', (id: string, o?: { run?: boolean }) => createNextEpisode(String(id), o ?? {}));
  h('project:next-part', (id: string) => createNextPart(String(id)));
  h('projects:root', () => { fs.mkdirSync(projectsDir(settings), { recursive: true }); return projectsDir(settings); });
  h('projects:open-root', () => { fs.mkdirSync(projectsDir(settings), { recursive: true }); return shell.openPath(projectsDir(settings)); });
  h('project:get', (id: string) => ops.readProject(settings, id));
  /* música de um projeto existente: arquivo ou pasta (coletânea); null tira a trilha do usuário */
  h('project:music-source', async (id: string, src: string | null, segment?: { start?: number | string; end?: number | string }) => {
    const p = ops.readProject(settings, id);
    if (src) await applyMusicSource(p, src, segment);
    else { for (const a of p.attachments ?? []) if (a.use === 'music') a.use = 'reference'; delete p.musicCompilation; delete p.musicSegment; }
    ops.saveProjectFile(settings, p);
    return { attachments: p.attachments ?? [], compilation: p.musicCompilation ?? null };
  });
  /* clip de venda de produto num projeto existente (null = tira); vale na próxima montagem */
  h('project:product-clip', (id: string, clip: import('../shared/types').ProductClip | null) => {
    const p = ops.readProject(settings, id);
    p.productClip = clip?.file ? copyProductClip(projectDirOf(settings, id), clip) : undefined;
    ops.saveProjectFile(settings, p);
    return p.productClip ?? null;
  });
  h('project:update', (id: string, patch: Parameters<typeof ops.updateProject>[2]) => {
    /* em execução: o TEMPO MÁXIMO muda na hora (a execução regrava o projeto com ele); o resto espera terminar */
    if (running.has(id) && patch && 'maxProductionMin' in patch && liveLimits.get(id)?.(Number(patch.maxProductionMin) || 0))
      return { ...ops.readProject(settings, id), maxProductionMin: Number(patch.maxProductionMin) || 0 };
    idle(id);
    /* mudou estilo/modo/trilha por código: a trilha da ROTA fica desatualizada (a escolhida à mão não) — o próximo "regerar final" refaz a música */
    if (patch && ('musicStyle' in patch || 'musicMode' in patch || 'codeMusic' in patch)) {
      const out = path.join(projectDirOf(settings, id), 'out');
      if (soundtrack.readMusicSource(out)?.by !== 'user') soundtrack.writeMusicSource(out, { by: 'route', key: 'config-changed' });
    }
    return ops.updateProject(settings, id, patch);
  });
  /** Completa o elenco com todos os falantes do roteiro ("NOME: fala") e distribui vozes (editor → Elenco e voz). */
  h('project:auto-cast', (id: string) => {
    const p = ops.readProject(settings, id);
    const dir = projectDirOf(settings, id);
    let files: string[] = [];
    try { files = fs.readdirSync(path.join(settings.workspace, 'voices')).filter((f) => /\.(mp3|wav|m4a|flac|ogg)$/i.test(f)).sort().map((f) => path.join(settings.workspace, 'voices', f)); } catch { /* sem vozes locais */ }
    const added = autoCast(p, dir, files);
    if (added.length) ops.saveProjectFile(settings, p);
    return { added, cast: p.cast ?? [] };
  });
  /**
   * Ajustar cenas de um projeto existente: backup, roteiro mantido, plano antigo fora e duração por cena nova.
   * run: 'plan' refaz só o plano agora · 'all' executa a rota inteira · 'none' só prepara.
   */
  h('project:replan', (id: string, o: { sceneSec?: number; refreshSkill?: boolean; run?: 'plan' | 'all' | 'none' } = {}) => {
    idle(id);
    const r = replanScenes(settings, id, { sceneSec: o.sceneSec, refreshSkill: o.refreshSkill });
    if (o.run === 'all') void startRun(id);
    else if (o.run !== 'none' && r.scenePlanStep) void startRun(id, { stepIds: [r.scenePlanStep] }, true);
    return { project: r.project, backup: r.backup, oldScenes: r.oldScenes, keptCache: r.keptCache, running: o.run !== 'none' };
  });
  /** etapas que o bypass atingiria (prévia na interface) */
  h('project:bypass-targets', (id: string, bp: Parameters<typeof applyBypass>[1]) => {
    const p = ops.readProject(settings, id);
    const b = ops.cleanBypass(bp);
    return p.route && b ? bypassTargets(p.route, b) : [];
  });
  h('project:delete', (ids: string[]) => { for (const id of ids) { idle(id); ops.deleteProject(settings, id); getDb()?.softDeleteProject(id); } return true; });
  /* banco portátil: status, integridade, backup e fila de mudanças (para a sincronia futura) */
  h('db:status', () => getDb()?.status() ?? null);
  h('db:integrity', () => getDb()?.integrityCheck() ?? 'sem banco');
  h('db:backup', () => { const db = getDb(); if (!db) return null; const file = db.backup('manual'); return { file, status: db.status() }; });
  h('db:changes', (seq?: number) => getDb()?.changesSince(Number(seq) || 0) ?? []);
  h('db:reveal', () => { const db = getDb(); if (db) shell.showItemInFolder(db.file); return db?.file; });
  h('project:duplicate', (id: string, name?: string) => ops.duplicateProject(settings, id, name));
  /** Novo projeto a partir de outro com atributos trocados (skill/estilo, rota, formato, idioma, duração). */
  h('project:derive', (id: string, i: DeriveInput) => deriveProject(settings, id, i));
  /**
   * Migrar para outro idioma: cria uma CÓPIA do projeto, traduz roteiro/cenas e refaz só o que
   * depende do idioma (narração, sincronia, efeitos, cenas de código/texto, legendas, montagem,
   * SEO e capa). Imagens e vídeos são mantidos, a menos que `visuals` peça para regerar também.
   */
  h('project:migrate-language', async (id: string, o: { language: string; visuals?: boolean; run?: boolean }) => {
    idle(id);
    const src = ops.readProject(settings, id);
    if (!src.route) throw new Error('projeto sem rota');
    if (!o.language || o.language === src.language) throw new Error('escolha um idioma diferente do atual');
    const copy = ops.duplicateProject(settings, id, `${src.name} [${o.language}]`);
    const ac = new AbortController(); running.set(copy.id, ac);
    const log = (line: string) => send({ t: 'log', line, projectId: copy.id } as EngineEvent & { projectId: string });
    try {
      const res = await translateProject({ settings, project: copy, projectDir: projectDirOf(settings, copy.id), route: copy.route!, language: o.language, languageName: languageName(o.language), signal: ac.signal, log });
      copy.name = `${copy.name} [${o.language}]`;
      if (o.visuals) for (const sc of copy.scenes) for (const st of copy.route!.steps) if (['image', 'video', 'stock_media'].includes(st.kind) && sc.status[st.id]) sc.status[st.id] = 'stale';
      ops.saveProjectFile(settings, copy);
      log(`projeto migrado para ${languageName(o.language)}: ${res.translated} cenas traduzidas (${res.usedBinding})`);
    } catch (e) { running.delete(copy.id); throw new Error(`tradução falhou (a cópia "${copy.name}" foi criada sem traduzir): ${(e as Error).message}`); }
    running.delete(copy.id);
    const kinds = new Set([...LANGUAGE_KINDS, ...(o.visuals ? ['image', 'video', 'stock_media'] : [])]);
    const stepIds = copy.route!.steps.filter((st) => st.enabled && kinds.has(st.kind)).map((st) => st.id);
    const run = o.run === false ? undefined : await startRun(copy.id, { stepIds }, true);
    return { project: ops.readProject(settings, copy.id), run };
  });
  /* efeitos sonoros gerados por código: prévia de um efeito e aplicação direta nas cenas (editor) */
  h('sfx:preview', async (name: string) => {
    const out = path.join(settings.workspace, 'library', 'sfx-preview', `${String(name).replace(/[^\w-]/g, '')}.wav`);
    if (!fs.existsSync(out)) await sfx.renderSfx(settings.ffmpeg, name, out);
    return out;
  });
  /** Ouvir a voz da narração no idioma do projeto (mesmo executor da etapa; resultado em cache). */
  /* ── biblioteca de personagens (folha de personagem, aparência fixa, voz, desenho por código) ── */
  h('characters:list', (entity?: LibraryEntity) => characters.listCharacters(settings, entity).map((c) => ({ ...c, dir: characters.charDir(settings, c.id), byCode: isCodeCharacter(c) || undefined })));
  /** salva o teste de voz (prévia) numa pasta: padrão workspace/voices/testes; pick = o usuário escolhe a pasta */
  h('voice:save-test', async (file: string, label?: string, pick?: boolean) => {
    const src = path.resolve(String(file));
    const ws = path.resolve(settings.workspace);
    if (!src.startsWith(ws) || !fs.existsSync(src) || !/\.(mp3|wav|flac|ogg|m4a)$/i.test(src)) throw new Error('teste de voz não encontrado');
    let dir = path.join(settings.workspace, 'voices', 'testes');
    if (pick) {
      const r = await dialog.showOpenDialog(win!, { title: 'Pasta para salvar o teste de voz', defaultPath: dir, properties: ['openDirectory', 'createDirectory'] });
      if (r.canceled || !r.filePaths[0]) return null;
      dir = r.filePaths[0];
    }
    fs.mkdirSync(dir, { recursive: true });
    const base = String(label ?? 'voz').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'voz';
    const stamp = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19);
    const out = path.join(dir, `${base}-${stamp}${path.extname(src).toLowerCase()}`);
    fs.copyFileSync(src, out);
    return out;
  });
  h('voice:open-tests', () => { const dir = path.join(settings.workspace, 'voices', 'testes'); fs.mkdirSync(dir, { recursive: true }); return shell.openPath(dir); });
  h('characters:add-model', async (id: string) => {
    const r = await dialog.showOpenDialog(win!, { title: 'Modelo 3D (GLB, GLTF, OBJ ou FBX)', properties: ['openFile'], filters: [{ name: 'Modelos 3D', extensions: ['glb', 'gltf', 'obj', 'fbx'] }] });
    if (r.canceled || !r.filePaths[0]) return null;
    const c = characters.addCharacterModel(settings, id, r.filePaths[0]);
    if (!characters.hasPicture(settings, c)) await makeThumb(settings, id).catch(() => false);
    return characters.getCharacter(settings, id);
  });
  h('characters:remove-model', (id: string, name: string) => characters.removeCharacterModel(settings, id, name));
  /* ── histórias: importar romance/texto longo, série em episódios e episódio → projeto ── */
  let storyAbort: AbortController | undefined;
  h('story:import', async (o: { text?: string; pickFile?: boolean; title?: string; episodes?: number; episodeSec?: number; language?: string; kind?: LibraryCharacter['kind']; harness?: string; model?: string }) => {
    let text = String(o?.text ?? '');
    if (o?.pickFile) {
      const r = await dialog.showOpenDialog(win!, { title: 'Romance ou texto longo', properties: ['openFile'], filters: [{ name: 'Texto', extensions: ['txt', 'md', 'markdown', 'html', 'htm'] }] });
      if (r.canceled || !r.filePaths[0]) return null;
      text = fs.readFileSync(r.filePaths[0], 'utf8');
      if (/\.html?$/i.test(r.filePaths[0])) text = text.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<br\s*\/?>|<\/p>/gi, '\n\n').replace(/<[^>]+>/g, ' ');
    }
    storyAbort?.abort(); const ac = new AbortController(); storyAbort = ac;
    const log = (line: string) => send({ t: 'log', stepId: 'story', line } as EngineEvent);
    const cwd = path.join(settings.workspace, 'tools', 'story');
    return importStory(settings, text, { title: o?.title, episodes: o?.episodes, episodeSec: o?.episodeSec, language: o?.language, kind: o?.kind }, {
      llm: async (prompt) => (await llmJson([{ type: 'harness', harness: (o?.harness || 'auto') as HarnessBinding['harness'], model: o?.model || undefined }], settings, cwd, prompt, ac.signal, log)).json,
      log, signal: ac.signal,
    });
  });
  h('story:cancel', () => { storyAbort?.abort(); return true; });
  h('story:list', () => listStories(settings));
  h('story:get', (id: string) => getStory(settings, id));
  h('story:delete', (id: string) => { deleteStory(settings, id); return true; });
  h('story:save', (st: Story) => { const cur = getStory(settings, st.id); return saveStory(settings, { ...cur, title: String(st.title ?? cur.title).slice(0, 120), episodes: Array.isArray(st.episodes) ? st.episodes : cur.episodes, updatedAt: new Date().toISOString() }); });
  /** dados do Novo projeto para um episódio (o renderer abre o Novo projeto já preenchido) */
  h('story:episode-input', (id: string, n: number) => episodeProject(getStory(settings, id), Number(n), characters.listCharacters(settings)));
  h('story:episode-link', (id: string, n: number, projectId: string) => {
    const st = getStory(settings, id); const ep = st.episodes.find((e) => e.n === Number(n));
    if (ep) { ep.projectId = projectId; saveStory(settings, st); }
    return st;
  });
  /* ── estilo a partir de uma imagem (Novo projeto) ── */
  h('style:extract', async (o?: { harness?: string; model?: string }) => {
    const r = await dialog.showOpenDialog(win!, { title: 'Imagem de referência do estilo', properties: ['openFile'], filters: [{ name: 'Imagens', extensions: ['png', 'jpg', 'jpeg', 'webp'] }] });
    if (r.canceled || !r.filePaths[0]) return null;
    const file = r.filePaths[0];
    const log = (line: string) => send({ t: 'log', stepId: 'style', line } as EngineEvent);
    const measured = await measurePalette(settings.ffmpeg, file);
    const cwd = path.join(settings.workspace, 'tools', 'style', String(Date.now()));
    fs.mkdirSync(cwd, { recursive: true });
    const local = path.join(cwd, `ref${path.extname(file).toLowerCase()}`);
    fs.copyFileSync(file, local);
    const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 300_000);
    try {
      let raw: unknown; let by: string | undefined;
      /* 1º harness (abre a imagem da pasta); sem harness, modelo de visão local (Ollama) */
      try { const got = await llmJson([{ type: 'harness', harness: (o?.harness || 'auto') as HarnessBinding['harness'], model: o?.model || undefined }], settings, cwd, styleRequest(path.basename(local), measured), ac.signal, log); raw = got.json; by = got.binding; }
      catch (e) {
        log(`harness indisponível (${(e as Error).message.slice(0, 120)}) — tentando o modelo de visão local`);
        const txt = await describeImage(local, styleRequest('imagem anexada', measured), settings.providers.find((p) => /ollama/i.test(p.id))?.baseUrl?.replace(/\/v1\/?$/, ''), log);
        if (!txt) throw new Error('nenhuma IA de visão disponível (harness ou modelo de visão no Ollama) — a paleta foi medida, descreva o estilo à mão');
        raw = extractJson(txt); by = 'visão local (Ollama)';
      }
      return { ...normalizeStyleRef(raw, measured, file, by), measured };
    } finally { clearTimeout(t); }
  });
  /* ── storyboard: escolher o esboço / quadro inicial de uma cena ── */
  h('project:storyboard-pick', (id: string, sceneId: string, kind: 'frame' | 'sketch', rel: string | null) => {
    const dir = projectDirOf(settings, id);
    const p = ops.readProject(settings, id);
    const sc = p.scenes.find((x) => x.id === sceneId);
    if (!sc) throw new Error('cena não encontrada');
    const picks = writePick(dir, sc, kind, rel);
    /* sem execução esperando: grava direto no projeto (com execução pausada, o motor aplica ao aprovar) */
    if (!running.has(id)) { applyPicks(p.scenes, picks); ops.saveProjectFile(settings, p, { scenes: false }); writeStoryboard(p, dir); }
    return { picks };
  });
  h('characters:save', (c: Partial<LibraryCharacter>) => characters.saveCharacter(settings, c));
  h('characters:delete', (id: string) => { characters.deleteCharacter(settings, id); return true; });
  h('characters:add-image', async (id: string, role: 'sheet' | 'portrait' | 'extra' | `variant:${string}`) => {
    const r = await dialog.showOpenDialog(win!, { title: 'Imagem do personagem', properties: ['openFile'], filters: [{ name: 'Imagens', extensions: ['png', 'jpg', 'jpeg', 'webp'] }] });
    if (r.canceled || !r.filePaths[0]) return null;
    return characters.addCharacterImage(settings, id, r.filePaths[0], role);
  });
  h('characters:sheet-prompt', (id: string, variantId?: string) => { const ch = characters.getCharacter(settings, id); return characters.sheetPrompt(ch, '', variantId ? ch.variants?.find((v) => v.id === variantId) : undefined); });
  /** Importa várias imagens (ou modelos) de uma vez para o item da biblioteca. */
  h('characters:add-files', async (id: string) => {
    const r = await dialog.showOpenDialog(win!, { title: 'Imagens ou modelos 3D do item', properties: ['openFile', 'multiSelections'], filters: [{ name: 'Imagens e modelos', extensions: ['png', 'jpg', 'jpeg', 'webp', 'glb', 'gltf', 'obj', 'fbx'] }] });
    if (r.canceled || !r.filePaths.length) return null;
    let c: unknown;
    for (const f of r.filePaths.slice(0, 24)) c = characters.addCharacterFile(settings, id, f);
    if (!characters.hasPicture(settings, characters.getCharacter(settings, id))) { await makeThumb(settings, id).catch(() => false); c = characters.getCharacter(settings, id); }
    return c ?? characters.getCharacter(settings, id);
  });
  /** Importa uma pasta (recursivo): imagens viram referências e modelos 3D vão para o item. */
  h('characters:add-folder', async (id: string) => {
    const r = await dialog.showOpenDialog(win!, { title: 'Pasta com imagens/Modelos do item', properties: ['openDirectory'] });
    if (r.canceled || !r.filePaths[0]) return null;
    const n = characters.addCharacterFolder(settings, id, r.filePaths[0]);
    return { ...n, character: characters.getCharacter(settings, id) };
  });
  /** Assistente de código: gera a DESCRIÇÃO e uma PÁGINA que desenha o item; renderiza uma prévia PNG para aceitar/gerar outra. */
  h('characters:preview-code', async (input: { name?: string; look?: string; entity?: string; kind?: string; style?: string; previous?: string; refImage?: string; fromCode?: string }) => {
    const ac = new AbortController(); const timer = setTimeout(() => ac.abort(), 600_000);
    try {
      const what = input.entity === 'location' ? 'cenário' : input.entity === 'prop' ? 'objeto' : 'personagem';
      const refImage = input.refImage && fs.existsSync(String(input.refImage)) ? String(input.refImage) : '';
      /* modelo de TEXTO do primeiro provedor com chave (evita modelos de imagem/TTS) */
      const textish = (m: string) => !/(image|tts|audio|embed|vision|imagen|banana|live|realtime)/i.test(m) && /(gpt-4|gpt-4o|gpt-5|gemini|deepseek|claude|qwen|llama|mistral|command|sonnet|opus|haiku|chat|flash|pro|mini)/i.test(m);
      const apiText = settings.providers.find((p) => p.apiKey && Array.isArray(p.models) && p.models.some(textish));
      const apiModel = apiText ? (apiText.models.find(textish) ?? apiText.models[0]) : undefined;
      const chain: Binding[] = apiText ? [{ type: 'api', provider: apiText.id, model: apiModel ?? '' }, { type: 'harness', harness: 'auto' }] : [{ type: 'harness', harness: 'auto' }];
      const { json, binding } = await llmJson(chain, settings, path.join(settings.workspace, 'tools', 'library'),
        `Você é diretor de arte de animação por código. Crie o ${what} "${input.name ?? ''}" para reutilizar na Biblioteca.\n` +
        `Aparência/base: ${input.look ?? ''}\nEstilo: ${input.style ?? 'flat 2D, contorno limpo, cores sólidas'}\n` +
        (refImage ? `Há uma IMAGEM DE REFERÊNCIA anexada. Recrie em código um ${what} SEMELHANTE a ela: mesma silhueta, proporções, roupa/materiais, paleta (extraia as cores em hex) e ângulo; não tente copiar pixels nem escrever o texto da imagem.\n` : '') +
        (input.fromCode
          ? `DESENHE EXATAMENTE o ${what} descrito no CÓDIGO abaixo — não invente outro desenho, não troque roupa/cores; apenas execute bem esse código, centralizado e legível:\n"""\n${String(input.fromCode).slice(0, 4000)}\n"""\n`
          : '') +
        (input.previous ? `O usuário pediu OUTRA versão — mude pose/ângulo/paleta, mantendo a mesma identidade.\n` : '') +
        `Responda SOMENTE com JSON com DOIS campos:\n` +
        `1) "code": descrição curta do desenho em código (até 90 palavras, português) para o prompt das cenas: formas/proporções, cores em hex e um detalhe inconfundível; para cenário use camadas fundo/meio/frente; para objeto, uma vista clara.\n` +
        `2) "html": uma página HTML AUTOCONTIDA (uma única string; sem rede, sem bibliotecas, sem imports, sem imagens externas) que desenhe o ${what} num canvas 720x720, fundo neutro claro (#f4f6f8), centralizado e ocupando ~80% do quadro, sem texto. Use <script> comum (NÃO type="module") e defina window.__forge = { duration: 1, fps: 30, seek(t) { ...desenhe aqui... }, pause(){} } ANTES do fim do script; a página precisa funcionar chamando seek(0). Cores em hex.`,
        ac.signal, () => {}, refImage ? [refImage] : []);
      const code = input.fromCode ? String(input.fromCode).trim() : String((json as { code?: string } | undefined)?.code ?? '').trim();
      const html = String((json as { html?: string } | undefined)?.html ?? '').trim();
      if (!html || !/__forge/.test(html)) return { error: 'a IA não devolveu uma página válida para a prévia', code };
      const dir = path.join(settings.workspace, 'cache', 'library-previews');
      fs.mkdirSync(dir, { recursive: true });
      const base = `preview-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const htmlFile = path.join(dir, `${base}.html`);
      const png = path.join(dir, `${base}.png`);
      fs.writeFileSync(htmlFile, html, 'utf8');
      try { await snapHtml(htmlFile, png, { w: 720, h: 720 }); }
      catch (e) { return { error: `a página não renderizou: ${(e as Error).message.slice(0, 180)}`, code, html: htmlFile }; }
      return { code, png, html: htmlFile, binding };
    } finally { clearTimeout(timer); }
  });
  /**
   * RIG ARTICULADO (personagem por código em camadas): a IA desenha as peças em SVG com os pivôs; o motor ForgeRig anima.
   * Referência de estilo opcional: imagens, um vídeo (o app tira 4 quadros) ou o modelo 3D do item (o app renderiza 3 vistas).
   * Devolve o rig validado e uma prévia PNG com 4 poses — nada é gravado até "characters:save-rig".
   */
  h('characters:generate-rig', (input: RigGenInput) => generateRig(settings, input));
  h('characters:save-rig', async (id: string, rig: unknown) => {
    const c = characters.setCharacterRig(settings, String(id), rig ? normalizeRig(rig) : null);
    /* miniatura: o rig novo vira a imagem do item quando ele não tem folha/retrato */
    if (rig && !characters.hasPicture(settings, { ...c, thumb: undefined })) await makeThumb(settings, c.id, true).catch(() => false);
    return characters.getCharacter(settings, c.id);
  });
  /** Miniaturas locais (rig/modelo 3D) dos itens que estão sem imagem. */
  h('characters:make-thumbs', () => makeMissingThumbs(settings));
  /**
   * Gera em LOTE a imagem (folha) dos itens sem imagem, com o executor escolhido; um por vez, com progresso no log.
   * Devolve quantos deram certo e os erros.
   */
  let missingAbort: AbortController | undefined;
  h('characters:generate-missing', async (binding: Binding, ids?: string[]) => {
    missingAbort?.abort(); const ac = new AbortController(); missingAbort = ac;
    const execs = createExecutors({ workflowsDir: workflowsDir(), toolsDir: toolsDir(), renderHtml, snapHtml, kitRender: { host: kitHost, frames: renderKitFrames } });
    const todo = characters.listCharacters(settings).filter((c) => (!ids?.length || ids.includes(c.id)) && !characters.hasPicture(settings, c));
    const errors: string[] = []; let ok = 0;
    for (const [i, c] of todo.entries()) {
      if (ac.signal.aborted) break;
      send({ t: 'log', line: `biblioteca: imagem ${i + 1}/${todo.length} — ${c.name}` } as EngineEvent);
      send({ t: 'library.progress', done: i, total: todo.length, name: c.name } as never);
      try {
        /* personagem por código: a miniatura é desenhada em código (cartoon3d/rig/3D), não por um gerador de imagem */
        if (drawnByCode(c)) { if (await makeThumb(settings, c.id, true)) { ok++; continue; } }
        await characters.generateCharacterSheet(settings, execs, c.id, binding, (line) => send({ t: 'log', line: `biblioteca: ${line}` } as EngineEvent)); ok++;
      }
      catch (e) { errors.push(`${c.name}: ${(e as Error).message.slice(0, 160)}`); }
    }
    send({ t: 'library.progress', done: todo.length, total: todo.length } as never);
    return { ok, total: todo.length, errors };
  });
  h('characters:generate-missing-cancel', () => { missingAbort?.abort(); return true; });
  h('characters:rig-preview', async (id: string) => {
    const ch = characters.getCharacter(settings, String(id));
    const rig = characters.readCharacterRig(settings, ch);
    if (!rig) return null;
    const dir = path.join(settings.workspace, 'cache', 'library-previews'); fs.mkdirSync(dir, { recursive: true });
    const htmlFile = path.join(dir, `rig-${ch.id}.html`), png = path.join(dir, `rig-${ch.id}-${Date.now()}.png`);
    fs.writeFileSync(htmlFile, rigPreviewHtml(rig), 'utf8');
    await snapHtml(htmlFile, png, { w: 1200, h: 600 });
    return { png, rig };
  });
  /** Escolher imagens ou vídeos de referência (só caminhos). */
  h('file:pick-media', async (input?: { title?: string }) => {
    const r = await dialog.showOpenDialog(win!, { title: input?.title ?? 'Imagem ou vídeo de referência', properties: ['openFile', 'multiSelections'], filters: [{ name: 'Imagens e vídeos', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'mp4', 'mov', 'webm', 'mkv'] }] });
    return r.canceled ? [] : r.filePaths.slice(0, 4);
  });
  /** Copia para o item uma imagem já gerada (prévia aceita), sem abrir diálogo. */
  h('characters:add-generated-image', (id: string, file: string, role: 'sheet' | 'portrait' | 'extra') => {
    if (!fs.existsSync(String(file))) throw new Error('imagem da prévia não encontrada');
    return characters.addCharacterImage(settings, id, String(file), role);
  });
  h('characters:generate-code', async (input: { name?: string; look?: string; entity?: string; kind?: string; style?: string }) => {
    const ac = new AbortController(); const timer = setTimeout(() => ac.abort(), 180_000);
    try {
      const what = input.entity === 'location' ? 'cenário' : input.entity === 'prop' ? 'objeto' : 'personagem';
      const { json } = await llmJson([{ type: 'harness', harness: 'auto' }], settings, path.join(settings.workspace, 'tools', 'library'),
        `Você é diretor de arte de animação por código (Canvas/SVG/Three.js). Escreva o DESENHO EM CÓDIGO do ${what} "${input.name ?? ''}", em português, curto e objetivo (até 90 palavras):\n` +
        `- formas e proporções (cabeça, corpo, membros; para cenário: camadas fundo/meio/frente; para objeto: vistas);\n` +
        `- cores em hexadecimal (pele, cabelo, roupa, materiais);\n- um traço/ detalhe inconfundível que mantenha o ${what} igual em todas as cenas.\n` +
        `Aparência/base: ${input.look ?? ''}\nEstilo: ${input.style ?? 'flat 2D, contorno limpo'}\nResponda SOMENTE com JSON: {"code":"..."}`, ac.signal, () => {});
      return String((json as { code?: string } | undefined)?.code ?? '').trim();
    } finally { clearTimeout(timer); }
  });
  /** Escolher uma imagem de referência (só devolve o caminho; nada é copiado). */
  h('file:pick-image', async (input?: { title?: string }) => {
    const r = await dialog.showOpenDialog(win!, { title: input?.title ?? 'Escolher imagem de referência', properties: ['openFile'], filters: [{ name: 'Imagens', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif'] }] });
    if (r.canceled || !r.filePaths[0]) return null;
    return r.filePaths[0];
  });
  /** Salvar texto (prompt/template) e abrir texto: diálogos nativos do app. */
  h('file:save-text', async (input: { defaultName?: string; content?: string; ext?: string; title?: string }) => {
    const ext = (input.ext ?? 'txt').replace(/^\./, '');
    const r = await dialog.showSaveDialog(win!, { title: input.title ?? 'Salvar', defaultPath: path.join(app.getPath('documents'), input.defaultName ?? `filmforge.${ext}`), filters: [{ name: ext.toUpperCase(), extensions: [ext] }] });
    if (r.canceled || !r.filePath) return null;
    fs.writeFileSync(r.filePath, String(input.content ?? ''), 'utf8');
    return r.filePath;
  });
  h('file:open-text', async (input?: { title?: string; ext?: string }) => {
    const ext = (input?.ext ?? 'json').replace(/^\./, '');
    const r = await dialog.showOpenDialog(win!, { title: input?.title ?? 'Abrir', properties: ['openFile'], filters: [{ name: ext.toUpperCase(), extensions: [ext] }] });
    if (r.canceled || !r.filePaths[0]) return null;
    return { file: r.filePaths[0], content: fs.readFileSync(r.filePaths[0], 'utf8') };
  });
  h('characters:generate-sheet', (id: string, binding: Binding, variantId?: string) => characters.generateCharacterSheet(settings,
    createExecutors({ workflowsDir: workflowsDir(), toolsDir: toolsDir(), renderHtml, snapHtml, kitRender: { host: kitHost, frames: renderKitFrames } }), id, binding,
    (line) => send({ t: 'log', line: `biblioteca: ${line}` } as EngineEvent), variantId));
  h('voice:preview', (i: VoicePreviewInput) => voicePreview(settings, createExecutors({ workflowsDir: workflowsDir(), toolsDir: toolsDir(), renderHtml, snapHtml, kitRender: { host: kitHost, frames: renderKitFrames } }), i,
    (line) => send({ t: 'log', line: `prévia de voz: ${line}` } as EngineEvent)));
  /** Efeitos pedidos (ou escolhidos pela IA) sincronizados com o que acontece no visual; regera a faixa das cenas. */
  h('sfx:fit', async (id: string, sceneIds: string[], o: { names?: string[] } = {}) => {
    idle(id); const p = ops.readProject(settings, id); const dir = projectDirOf(settings, id);
    if (!p.route) throw new Error('projeto sem rota');
    const ac = new AbortController(); running.set(id, ac);
    const log = (line: string) => send({ t: 'log', line, projectId: id } as EngineEvent & { projectId: string });
    const result: Record<string, string> = {};
    try {
      const fit = await fitSceneSfx({ settings, project: p, projectDir: dir, route: p.route, sceneIds, names: o.names, signal: ac.signal, log });
      for (const sc of p.scenes.filter((x) => sceneIds.includes(x.id))) {
        ops.updateScene(p, sc.id, { sfx: fit[sc.id] ?? [] });
        result[sc.id] = await sfx.applySceneSfx(settings.ffmpeg, settings.ffprobe, path.join(dir, 'scenes', sc.id), sc);
        setSfxArtifact(p, sc, dir);
      }
      ops.saveProjectFile(settings, p);
    } finally { running.delete(id); }
    return { project: p, result };
  });
  h('sfx:apply', async (id: string, sceneIds: string[]) => {
    idle(id); const p = ops.readProject(settings, id); const dir = projectDirOf(settings, id);
    const out: Record<string, string> = {};
    for (const sc of p.scenes.filter((x) => sceneIds.includes(x.id))) {
      out[sc.id] = await sfx.applySceneSfx(settings.ffmpeg, settings.ffprobe, path.join(dir, 'scenes', sc.id), sc);
      setSfxArtifact(p, sc, dir);
    }
    ops.saveProjectFile(settings, p);
    return { project: p, result: out };
  });
  h('project:batch-create', (ideas: string[], base: Omit<NewProjectInput, 'name' | 'idea'>) =>
    ideas.map((x) => x.trim()).filter(Boolean).map((idea, i) =>
      createProject(settings, { ...base, name: idea.slice(0, 48) || `Vídeo ${i + 1}`, idea })));
  /** Clonar vídeo: troca o motor do projeto (Viggle 2 ↔ MiniMax H3) — skill e rota do motor; cenas e anexos ficam. */
  h('project:set-clone-engine', (id: string, engine: Project['cloneEngine']) => {
    idle(id);
    const p = ops.readProject(settings, id);
    if (!engine || !cloneEng.CLONE_ENGINES[engine]) throw new Error('motor inválido (viggle | h3 | h3swap | guru | guruh3 | h3wan | h3trechos | h3pika | h3cont)');
    cloneEng.setCloneEngine(settings, p, engine);
    ops.saveProjectFile(settings, p);
    return p;
  });
  /* ── CANVAS DE NÓS + AGENTE DIRETOR: rota do projeto como blocos; o agente propõe uma rota (não grava nem roda) ── */
  h('canvas:catalog', () => canvasDir.stepCatalog(lib.listRoutes(settings)));
  h('canvas:outputs', (id: string) => {
    const p = ops.readProject(settings, id);
    const dir = projectDirOf(settings, id);
    const res: Record<string, { files: string[]; progress: string }> = {};
    for (const st of p.route?.steps ?? []) res[st.id] = { files: canvasDir.stepOutputs(dir, st), progress: canvasDir.stepProgress(dir, st, p.scenes?.length ?? 0) };
    return res;
  });
  h('canvas:director', async (id: string, text: string, draft?: Route) => {
    const p = ops.readProject(settings, id);
    return canvasDir.directorPlan(settings, lib.listRoutes(settings), p, draft, String(text ?? ''), projectDirOf(settings, id));
  });
  h('project:save-route', (id: string, route: Route) => {
    idle(id);
    const p = ops.readProject(settings, id);
    p.route = route;
    ops.saveProjectFile(settings, p);
    return p;
  });
  /** Refaz etapas (sem cache) e tudo o que depende delas — ex.: depois de trocar o harness de uma etapa no editor. */
  h('project:redo-steps', (id: string, stepIds: string[]) => {
    idle(id);
    const p = ops.readProject(settings, id);
    if (!p.route) throw new Error('projeto sem rota');
    return startRun(id, { stepIds: finalizeSteps(p, downstreamSteps(p.route, stepIds), true) }, true);
  });
  h('project:media', (id: string) => {
    const out = path.join(projectDirOf(settings, id), 'out');
    const f = (n: string) => { const x = path.join(out, n); return fs.existsSync(x) ? x : null; };
    return { final: f('final.mp4'), subtitles: f('subtitles.srt'), music: soundtrack.musicFile(out) ?? null, narration: f('narration.stem.wav'), episodes: finishedEpisodes(out) };
  });
  /* trilha sonora no editor: escolher arquivo, gerar por código, remover e aplicar no vídeo final */
  h('project:music-pick', async (id: string) => {
    idle(id);
    const r = await dialog.showOpenDialog(win!, { title: 'Trilha sonora do vídeo', properties: ['openFile'], filters: [{ name: 'Áudio', extensions: ['mp3', 'wav', 'm4a', 'ogg', 'flac', 'aac'] }] });
    if (r.canceled || !r.filePaths[0]) return null;
    return soundtrack.setMusic(path.join(projectDirOf(settings, id), 'out'), r.filePaths[0]);
  });
  /* arquivos do usuário (imagens, vídeos, áudios, textos ou pastas) para o prompt e a produção */
  const pickAttach = async (mode: 'files' | 'folder') => {
    const r = await dialog.showOpenDialog(win!, mode === 'folder' ? { title: 'Pasta com arquivos para o vídeo', properties: ['openDirectory'] }
      : { title: 'Arquivos para o vídeo (imagens, vídeos, áudios, textos)', properties: ['openFile', 'multiSelections'] });
    return r.canceled ? [] : r.filePaths;
  };
  h('attach:pick', (mode: 'files' | 'folder') => pickAttach(mode));
  /** Prompts enviados aos modelos de imagem/vídeo desta cena (o mais novo primeiro). */
  h('scene:prompts', (id: string, sceneId: string) => {
    const sd = path.join(projectDirOf(settings, id), 'scenes', sceneId);
    const out: Array<{ step: string; engine: string; at: string; text: string }> = [];
    const d = path.join(sd, 'prompts');
    if (fs.existsSync(d)) for (const f of fs.readdirSync(d).filter((x) => x.endsWith('.txt'))) {
      const raw = fs.readFileSync(path.join(d, f), 'utf8'); const m = /^# (\S+) · (.*?) · (\S+)\n/.exec(raw);
      out.push({ step: f.replace(/\.txt$/, ''), engine: m?.[2] ?? '', at: m?.[3] ?? fs.statSync(path.join(d, f)).mtime.toISOString(), text: m ? raw.slice(m[0].length).trim() : raw.trim() });
    }
    const h3 = path.join(sd, 'clips', 'h3-prompt.txt');
    if (fs.existsSync(h3) && !out.some((x) => x.text === fs.readFileSync(h3, 'utf8').trim())) out.push({ step: 'video', engine: 'MiniMax H3 (clips/h3-prompt.txt)', at: fs.statSync(h3).mtime.toISOString(), text: fs.readFileSync(h3, 'utf8').trim() });
    return out.sort((a, b) => b.at.localeCompare(a.at));
  });
  /** Tira o visual da cena (arquivo do usuário e clipe/quadro gerado): os arquivos vão para scenes/<id>/.removidos (nada é apagado). */
  h('scene:clear-media', (id: string, sceneId: string) => {
    const dir = projectDirOf(settings, id);
    return withProject(id, (p) => {
      const sc = p.scenes.find((s) => s.id === sceneId); if (!sc) throw new Error('cena não encontrada');
      delete sc.userMedia;
      const keep = path.join(dir, 'scenes', sceneId, '.removidos'); const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      for (const st of p.route?.steps ?? []) {
        if (!['image', 'video', 'stock_media'].includes(st.kind)) continue;
        for (const f of sc.artifacts?.[st.id] ?? []) {
          try { if (fs.existsSync(f)) { fs.mkdirSync(keep, { recursive: true }); fs.renameSync(f, path.join(keep, `${stamp}-${path.basename(f)}`)); } } catch { /* arquivo em uso: fica */ }
        }
        if (sc.artifacts) delete sc.artifacts[st.id];
        if (sc.status) delete sc.status[st.id];
      }
    });
  });
  /** Põe um arquivo do usuário (vídeo ou imagem) como visual da cena: anexa ao projeto e marca a cena (userMedia). */
  h('scene:use-file', async (id: string, sceneId: string, file?: string) => {
    let src = file?.trim();
    if (!src) {
      const r = await dialog.showOpenDialog(win!, { title: 'Vídeo ou imagem para esta cena', properties: ['openFile'], filters: [{ name: 'Vídeo ou imagem', extensions: ['mp4', 'mov', 'webm', 'mkv', 'm4v', 'png', 'jpg', 'jpeg', 'webp'] }] });
      if (r.canceled || !r.filePaths[0]) return null;
      src = r.filePaths[0];
    }
    const dir = projectDirOf(settings, id);
    let used = '';
    withProject(id, (p) => {
      const added = attachments.addAttachments(p, dir, [src!]);
      used = added[0]?.file ?? path.basename(src!);
      const sc = p.scenes.find((s) => s.id === sceneId); if (!sc) throw new Error('cena não encontrada');
      sc.userMedia = used;
    });
    return { file: used, kind: /\.(png|jpe?g|webp)$/i.test(used) ? 'image' : 'video' };
  });
  const withProject = (id: string, fn: (p: Project) => void) => { idle(id); const p = ops.readProject(settings, id); fn(p); ops.saveProjectFile(settings, p, { scenes: p.scenes.length > 0 }); return p; };
  h('project:attach', async (id: string, o: { mode?: 'files' | 'folder'; paths?: string[] }) => {
    const paths = o.paths?.length ? o.paths : o.mode ? await pickAttach(o.mode) : [];
    return paths.length ? withProject(id, (p) => attachments.addAttachments(p, projectDirOf(settings, id), paths)) : ops.readProject(settings, id);
  });
  h('project:detach', (id: string, file: string) => withProject(id, (p) => attachments.removeAttachment(p, projectDirOf(settings, id), file)));
  h('project:attachment', (id: string, file: string, patch: Parameters<typeof attachments.updateAttachment>[2]) => withProject(id, (p) => { attachments.updateAttachment(p, file, patch); }));
  h('project:music-clear',(id: string) => { idle(id); soundtrack.setMusic(path.join(projectDirOf(settings, id), 'out'), null); return true; });
  h('project:music-moods', () => MOODS.map((m) => ({ id: m, label: MOOD_LABEL[m] })));
  /* `variant` (1, 2, 3…) = outra trilha do mesmo clima: "Gerar outra" no editor não devolve a mesma música */
  h('project:music-code', async (id: string, mood: string, variant = 0) => {
    idle(id);
    const p = ops.readProject(settings, id), out = path.join(projectDirOf(settings, id), 'out');
    const final = path.join(out, 'final.mp4');
    const secs = fs.existsSync(final) ? await ff.duration(settings.ffprobe, final).catch(() => 0) : 0;
    return soundtrack.generateMusic(settings, out, mood, secs > 0 ? secs : p.targetDurationSec || 60, (l) => console.log(l), undefined, Math.max(0, Math.trunc(Number(variant) || 0)));
  });
  /** Vídeo livre (sem cenas): remixa final.base.mp4 + trilha na hora. Com cenas: a montagem refaz o final.
   *  Filme de kit com motor Python (ex.: kaz-short-films): o motor regera o MP4 com a trilha escolhida a partir do
   *  storyboard já escrito — o storyboard NÃO muda, os efeitos sonoros das cenas continuam e a trilha antiga sai. */
  h('project:apply-music', async (id: string) => {
    idle(id);
    const p = ops.readProject(settings, id);
    const out = path.join(projectDirOf(settings, id), 'out');
    const music = soundtrack.musicFile(out);
    const film = (p.route?.steps ?? []).find((s) => s.bindings.some((b) => b.type === 'builtin' && b.tool === 'kit-film'));
    const kitId = p.skill?.kitId ?? p.skill?.plugins?.[0];
    const story = path.join(out, 'story.json');
    if (film && kitId && fs.existsSync(story)) {
      const k = detectPythonFilm(path.join(pluginsRoot(settings), kitId));
      if (k) {
        if (!music) return { ok: false, error: 'este filme é renderizado pelo motor do kit: escolha um arquivo ou gere uma trilha antes de aplicar' };
        const py = pythonOf(settings);
        const tmpOut = path.join(out, 'final.music.mp4');
        try {
          ensurePythonDeps(py, (l) => console.log(l));
          await runPythonFilm(py, k, story, tmpOut, { ffmpeg: settings.ffmpeg, res: p.aspect === '16:9' ? 1080 : 720, music, log: (l) => console.log(`[trilha] ${l}`) });
          /* só troca o final quando o render terminou (um erro no meio não pode destruir o vídeo atual) */
          const finalFile = path.join(out, 'final.mp4');
          try { fs.renameSync(tmpOut, finalFile); } catch { fs.copyFileSync(tmpOut, finalFile); fs.rmSync(tmpOut, { force: true }); }
        } catch (e) { fs.rmSync(tmpOut, { force: true }); return { ok: false, error: (e as Error).message }; }
        return { ok: true, message: music ? `filme regerado com a trilha ${path.basename(music)}` : 'filme regerado com a trilha do motor' };
      }
    }
    if (p.scenes.length) return startRun(id, { stepIds: finalizeSteps(p, [], true) }, true);
    /* sem narração, o áudio que está no vídeo é só trilha/efeitos do motor: a trilha nova SUBSTITUI (senão ficaria
       misturada com a antiga e o vídeo pareceria não mudar) */
    const hasNarration = p.scenes.some((s) => !!s.narration?.trim()) || fs.existsSync(path.join(out, 'narration.stem.wav'));
    const msg = await soundtrack.applyFreeSoundtrack(settings, p, out, undefined, { replaceAudio: !hasNarration });
    return { ok: true, message: msg };
  });
  h('project:open-folder', (id: string) => shell.openPath(projectDirOf(settings, id)));

  /* ───────── roteiro/HQ: analisar e importar como cenas (determinístico, sem IA) ───────── */
  h('script:analyze', (text: string) => {
    const parsed = parseScript(String(text ?? ''));
    return { parsed, summary: scriptSummary(parsed) };
  });
  h('script:import', (id: string, text: string, o?: { replace?: boolean }) => {
    idle(id);
    const p = ops.readProject(settings, id);
    const parsed = parseScript(String(text ?? ''));
    if (!parsed.scenes.length) throw new Error('nenhuma cena reconhecida no texto (use EPISÓDIO/INT.-EXT. ou PÁGINA/QUADRO)');
    const specs = scriptScenes(parsed);
    if (o?.replace) for (const sc of [...p.scenes]) ops.deleteScene(settings, p, sc.id);
    let after = p.scenes[p.scenes.length - 1]?.id ?? null;
    for (const spec of specs) { const sc = ops.addScene(settings, p, after, spec); after = sc.id; }
    ops.saveProjectFile(settings, p);
    writeStoryboard(p, projectDirOf(settings, id));
    return { project: ops.readProject(settings, id), imported: specs.length, warnings: parsed.warnings, summary: scriptSummary(parsed) };
  });

  // cenas
  h('scene:add', (id: string, afterId: string | null, partial: ops.ScenePatch) => {
    idle(id); const p = ops.readProject(settings, id);
    const sc = ops.addScene(settings, p, afterId, partial); ops.saveProjectFile(settings, p); return { project: p, scene: sc };
  });
  h('scene:update', async (id: string, sceneId: string, patch: ops.ScenePatch, regenerate = false) => {
    idle(id); const p = ops.readProject(settings, id);
    const flags = ops.updateScene(p, sceneId, patch); ops.saveProjectFile(settings, p);
    if (regenerate && (flags.visual || flags.audio)) {
      const r = await startRun(id, { sceneIds: [sceneId], stepIds: finalizeSteps(p, ops.stepsFor(p.route, flags), true) });
      return { project: ops.readProject(settings, id), run: r };
    }
    return { project: p };
  });
  h('scene:delete', (id: string, sceneIds: string[]) => {
    idle(id); const p = ops.readProject(settings, id);
    tle.rippleDeleteSegments(p, sceneIds);              // trechos de efeito da timeline puxados junto
    for (const s of sceneIds) ops.deleteScene(settings, p, s);
    ops.saveProjectFile(settings, p); return p;
  });
  /* ferramentas da timeline: cortar, dividir e inserir clipe (com ripple) */
  const realLen = async (p: Project, sceneId: string) => {
    const sc = p.scenes.find((x) => x.id === sceneId);
    if (!sc || sc.manualDuration) return;
    /* mesma regra de duração da montagem, da legenda e dos capítulos */
    const d = await sceneSecondsOf(settings.ffprobe, sc, path.join(projectDirOf(settings, p.id), 'scenes', sc.id));
    if (d > 0.2) sc.durationSec = Math.round(d * 1000) / 1000;
  };
  h('scene:trim', async (id: string, sceneId: string, o: { cutStart?: number; cutEnd?: number }) => {
    idle(id); const p = ops.readProject(settings, id);
    await realLen(p, sceneId); tle.trimScene(settings, p, sceneId, o); ops.saveProjectFile(settings, p); return p;
  });
  h('scene:split', async (id: string, sceneId: string, at: number) => {
    idle(id); const p = ops.readProject(settings, id);
    await realLen(p, sceneId); const b = tle.splitScene(settings, p, sceneId, at); ops.saveProjectFile(settings, p); return { project: p, scene: b };
  });
  h('scene:insert-clip', async (id: string, where: tle.InsertWhere, file?: string) => {
    idle(id);
    if (!file) {
      const r = await dialog.showOpenDialog(win!, { title: 'Inserir clipe na timeline', properties: ['openFile'], filters: [{ name: 'Vídeo ou imagem', extensions: ['mp4', 'mov', 'mkv', 'webm', 'm4v', 'avi', 'gif', 'png', 'jpg', 'jpeg', 'webp', 'bmp'] }] });
      if (r.canceled || !r.filePaths[0]) return null;
      file = r.filePaths[0];
    }
    const p = ops.readProject(settings, id);
    if (where.at === 'time') for (const sc of p.scenes) await realLen(p, sc.id);
    const isVideo = /\.(mp4|mov|mkv|webm|m4v|avi|gif)$/i.test(file);
    const secs = isVideo ? await ff.duration(settings.ffprobe, file).catch(() => 0) : 4;
    const r = tle.insertClip(settings, p, { file, seconds: secs > 0 ? secs : 4, where });
    /* o som do próprio clipe entra como a "narração" da cena (vídeo sem áudio fica mudo) */
    if (isVideo) {
      const out = path.join(r.dir, 'audio', 'narration.wav'); fs.mkdirSync(path.dirname(out), { recursive: true });
      await ff.run(settings.ffmpeg, ['-y', '-i', file, '-vn', '-ac', '2', '-ar', '44100', out]).catch(() => fs.rmSync(out, { force: true }));
    }
    ops.saveProjectFile(settings, p); return { project: p, scene: r.scene };
  });
  /* área de prompt: voz gravada → texto (Whisper, no PC) e imagem colada → arquivo temporário para anexar */
  h('prompt:transcribe', async (bytes: Uint8Array, ext: string, language?: string) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'forge-voice-'));
    try {
      const src = path.join(dir, `voz.${/^(webm|ogg|wav|mp3|m4a)$/.test(ext) ? ext : 'webm'}`), wav = path.join(dir, 'voz.wav'), out = path.join(dir, 'voz.words.json');
      fs.writeFileSync(src, Buffer.from(bytes));
      await ff.run(settings.ffmpeg, ['-y', '-i', src, '-ac', '1', '-ar', '16000', wav]);
      const script = path.join(toolsDir(), 'whisper_words.py'), lang = language?.trim().slice(0, 2).toLowerCase() || undefined;
      let cfg = settings.whisper ?? { python: 'python', model: 'small', device: 'auto' };
      let w;
      try { w = await transcribe(cfg, script, wav, out, lang, AbortSignal.timeout(600_000)); }
      catch (e) {
        if (cfg.autoInstall === false || !/faster-whisper|No module|ModuleNotFound|não foi possível executar|ENOENT|python/i.test((e as Error).message)) throw e;
        const inst = await ensureWhisper(settings, { log: (l) => send({ t: 'log', line: `whisper: ${l}` }) });
        cfg = { ...cfg, python: inst.python, device: 'cpu' };
        w = await transcribe(cfg, script, wav, out, lang, AbortSignal.timeout(600_000));
      }
      return { text: (w.text?.trim() || w.words.map((x) => x.w).join(' ')).replace(/\s+/g, ' ').trim() };
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
  h('prompt:save-blob', (bytes: Uint8Array, name: string) => {
    const dir = path.join(os.tmpdir(), 'forge-paste'); fs.mkdirSync(dir, { recursive: true });
    const f = path.join(dir, path.basename(name).replace(/[^\w.\-]/g, '_') || `colado-${Date.now()}.png`);
    fs.writeFileSync(f, Buffer.from(bytes)); return f;
  });
  /* estúdio de thumbnail: quadros do vídeo, texto do SEO e o desenho atual; aplica o layout e grava out/thumbnail.png */
  h('thumb:info', async (id: string) => {
    const p = ops.readProject(settings, id), dir = projectDirOf(settings, id), final = path.join(dir, 'out', 'final.mp4');
    const duration = fs.existsSync(final) ? await ff.duration(settings.ffprobe, final).catch(() => 0) : 0;
    const design = projectThumbDesign(settings, p);
    const autoTime = duration ? await bestFrameTime(settings.ffmpeg, final, p, duration, path.join(dir, 'out', 'thumb-work')).catch(() => autoFrameTime(p, duration)) : 0;
    return { duration, autoTime, text: thumbText(dir, p, design?.text ? undefined : design), design, size: thumbSize(p.aspect),
      current: ['thumbnail.png', 'thumbnail.jpg'].map((f) => path.join(dir, 'out', f)).find((f) => fs.existsSync(f)) };
  });
  h('thumb:frame', async (id: string, t: number) => {
    const dir = projectDirOf(settings, id), final = path.join(dir, 'out', 'final.mp4');
    if (!fs.existsSync(final)) throw new Error('ainda não há vídeo final para tirar o quadro');
    return grabFrame(settings.ffmpeg, final, t, path.join(dir, 'out', 'thumb-work', `f-${Math.round(Math.max(0, t) * 10)}.jpg`));
  });
  h('thumb:render', async (id: string, design: ThumbDesign) => {
    idle(id);
    const p = ops.readProject(settings, id), dir = projectDirOf(settings, id);
    p.thumbDesign = design; ops.saveProjectFile(settings, p, { scenes: false });
    const out = path.join(dir, 'out', 'thumbnail.png');
    const r = await renderThumb({ settings, snap: snapHtml, projectDir: dir, project: p, design, out });
    if (fs.existsSync(path.join(dir, 'out', 'publicar'))) await publishKit(id).catch(() => undefined);   // a pasta de publicação leva a capa nova
    return r;
  });
  /** Post da comunidade do YouTube: refaz texto e imagem e atualiza out/publicar */
  h('project:community-post', async (id: string) => {
    await makeCommunityPost(id, true);
    const r = await publishKit(id, false);
    const dir = projectDirOf(settings, id);
    return { post: readCommunityPost(dir), dir: r?.dir };
  });
  h('project:publish-kit', async (id: string) => {
    const r = await publishKit(id);
    if (!r) throw new Error('ainda não há vídeo final (out/final.mp4): renderize o final primeiro');
    shell.showItemInFolder(r.video); return r;
  });
  /** Imagem da marca d'água: escolhe e copia para a pasta do projeto (fica portátil e a prévia consegue mostrar). */
  h('project:watermark-pick', async (id: string) => {
    const r = await dialog.showOpenDialog(win!, { title: "Imagem da marca d'água (PNG com transparência fica melhor)", properties: ['openFile'], filters: [{ name: 'Imagem', extensions: ['png', 'jpg', 'jpeg', 'webp'] }] });
    const src = r.canceled ? undefined : r.filePaths[0];
    if (!src) return null;
    const dir = path.join(projectDirOf(settings, id), 'assets');
    fs.mkdirSync(dir, { recursive: true });
    const dest = path.join(dir, `watermark${path.extname(src).toLowerCase()}`);
    for (const f of fs.readdirSync(dir).filter((x) => /^watermark\./i.test(x))) fs.rmSync(path.join(dir, f), { force: true });
    fs.copyFileSync(src, dest);
    return dest;
  });
  h('project:export-editor', async (id: string, target: 'davinci' | 'capcut' | 'premiere') => {
    const p = ops.readProject(settings, id);
    const r = await exportForEditor(settings, p, target);
    shell.showItemInFolder(r.main); return r;
  });
  h('scene:move', (id: string, sceneId: string, toIndex: number) => {
    idle(id); const p = ops.readProject(settings, id);
    ops.moveScene(p, sceneId, toIndex); ops.saveProjectFile(settings, p); return p;
  });
  h('scene:duplicate', (id: string, sceneId: string) => {
    idle(id); const p = ops.readProject(settings, id);
    ops.duplicateScene(settings, p, sceneId); ops.saveProjectFile(settings, p); return p;
  });
  h('scene:rewrite', async (id: string, o: { sceneIds: string[]; instruction: string; allowStructure?: boolean; regenerate?: boolean }) => {
    idle(id);
    const p = ops.readProject(settings, id);
    if (!p.route) throw new Error('projeto sem rota');
    const ac = new AbortController(); running.set(id, ac);
    let result;
    try {
      result = await rewriteScenes({
        settings, project: p, projectDir: projectDirOf(settings, id), route: p.route, signal: ac.signal,
        sceneIds: o.sceneIds, instruction: o.instruction, allowStructure: o.allowStructure,
        log: (line) => send({ t: 'log', line, projectId: id } as EngineEvent & { projectId: string }),
      });
      ops.saveProjectFile(settings, p);
    } finally { running.delete(id); }
    let run;
    if (o.regenerate && result.changed.length) {
      run = await startRun(id, { sceneIds: result.changed, stepIds: finalizeSteps(p, ops.stepsFor(p.route, result.flags), true) });
    }
    return { project: ops.readProject(settings, id), result, run };
  });
  /** "Refazer visual com instrução": anexa a instrução às notas da cena e regenera as etapas visuais. */
  h('scene:visual-prompt', async (id: string, o: { sceneIds: string[]; instruction: string; regenerate?: boolean }) => {
    idle(id); const p = ops.readProject(settings, id);
    for (const sid of o.sceneIds) {
      const sc = p.scenes.find((x) => x.id === sid); if (!sc) continue;
      ops.updateScene(p, sid, { notes: [sc.notes, o.instruction].filter(Boolean).join(' | ') });
    }
    ops.saveProjectFile(settings, p);
    const steps = ops.stepsFor(p.route, { visual: true, audio: false });
    const run = o.regenerate === false ? undefined : await startRun(id, { sceneIds: o.sceneIds, stepIds: finalizeSteps(p, steps, true) });
    return { project: ops.readProject(settings, id), run };
  });
  h('scene:regenerate', async (id: string, o: { sceneIds: string[]; stepIds: string[]; reroll?: boolean; finalize?: boolean; executor?: Binding | 'reset'; skillId?: string; plugins?: string[] | 'reset'; keepUserMedia?: boolean }) => {
    idle(id); const p = ops.readProject(settings, id);
    /* REGERAR = gerar de novo no modelo: o arquivo do usuário posto na cena sai (senão a etapa só copiava o arquivo de volta) */
    if (!o.keepUserMedia && o.stepIds.some((sid) => ['image', 'video', 'stock_media'].includes(p.route?.steps.find((x) => x.id === sid)?.kind ?? ''))) {
      let n = 0; for (const sc of p.scenes) if (o.sceneIds.includes(sc.id) && sc.userMedia) { delete sc.userMedia; n++; }
      if (n) { ops.saveProjectFile(settings, p); send({ t: 'log', projectId: id, line: `regerar: ${n} cena(s) deixaram de usar o arquivo do usuário e voltam a ser geradas` } as EngineEvent); }
    }
    /* skill e/ou plugins só destas cenas (o resto do projeto continua com os dele); "" / 'reset' = voltar ao do projeto */
    if (o.skillId !== undefined || o.plugins !== undefined) {
      const sk = o.skillId ? lib.getSkill(settings, o.skillId) : undefined;
      if (o.skillId && !sk) throw new Error(`skill "${o.skillId}" não encontrada`);
      for (const sc of p.scenes) {
        if (!o.sceneIds.includes(sc.id)) continue;
        if (o.skillId !== undefined) { if (sk && sk.id !== p.skill?.id) sc.skillOverride = JSON.parse(JSON.stringify(sk)); else delete sc.skillOverride; }
        if (o.plugins !== undefined) { if (o.plugins === 'reset') delete sc.pluginsOverride; else sc.pluginsOverride = [...new Set(o.plugins)]; }
      }
      ops.saveProjectFile(settings, p);
    }
    /* executor só destas cenas (texto/código): grava overrides na cena; o da rota fica como reserva */
    if (o.executor) {
      for (const sc of p.scenes) {
        if (!o.sceneIds.includes(sc.id)) continue;
        for (const sid of o.stepIds) {
          const st = p.route?.steps.find((x) => x.id === sid);
          const cat = st ? CATEGORY_OF[st.kind] : undefined;
          if (!st || profileSkips(st) || (cat !== 'text' && cat !== 'code')) continue;
          if (o.executor === 'reset') { if (sc.overrides) delete sc.overrides[sid]; continue; }
          const ex = o.executor;
          sc.overrides = { ...(sc.overrides ?? {}), [sid]: [ex, ...st.bindings.filter((b) => !(b.type === 'harness' && ex.type === 'harness' && b.harness === ex.harness))] };
        }
        if (sc.overrides && !Object.keys(sc.overrides).length) delete sc.overrides;
      }
      ops.saveProjectFile(settings, p);
    }
    if (o.reroll) { for (const sc of p.scenes) if (o.sceneIds.includes(sc.id)) sc.variation = (sc.variation ?? 0) + 1; ops.saveProjectFile(settings, p); }
    const run = await startRun(id, { sceneIds: o.sceneIds, stepIds: finalizeSteps(p, o.stepIds, o.finalize !== false) }, true);
    return { project: ops.readProject(settings, id), run };
  });
  h('render:final', (id: string) => {
    const p = ops.readProject(settings, id);
    return startRun(id, { stepIds: finalizeSteps(p, [], true) }, true);
  });

  // execução e lote
  h('run:start', (id: string, only?: Only) => startRun(id, only));
  /** Continuar de onde parou: usa o cache das etapas já concluídas. */
  h('run:resume', (id: string, only?: Only) => startRun(id, only, false));
  h('run:cancel', (id: string) => { running.get(id)?.abort(); return true; });
  h('batch:run', async (ids: string[], concurrency = 1, only?: Only) => {
    if (batch) throw new Error('já existe um lote em andamento');
    return runBatchPersisted(ids, concurrency, only);
  });
  h('batch:cancel', () => { batch?.cancel(); writeBatchState(batchStateFile(), undefined); return true; });
}

/**
 * Plugins na pasta do app (`plugins` ao lado do FilmForge.exe): copiar a pasta do app leva os plugins junto.
 * Portátil (FilmForgeData) já fica dentro da pasta do app; pasta escolhida em Configurações continua valendo.
 * Pasta sem permissão de escrita (ex.: Arquivos de Programas): segue na pasta de trabalho.
 */
function useAppPluginsDir(): void {
  if (!app.isPackaged || dataRoot || settings.pluginsDir?.trim()) return;
  /* executável PORTÁTIL: o app roda de uma pasta temporária (apagada ao fechar) — a pasta real é PORTABLE_EXECUTABLE_DIR.
     Sem isso os plugins instalados iam para a pasta temporária e sumiam ao reiniciar. */
  const exeDir = process.env['PORTABLE_EXECUTABLE_DIR']?.trim() || path.dirname(process.execPath);
  /* instalado pelo Setup: atualizar/desinstalar apaga a pasta do app inteira — os plugins ficam na pasta de trabalho */
  if (fs.readdirSync(exeDir).some((n) => /^Uninstall .*\.exe$/i.test(n))) return;
  const dir = path.join(exeDir, 'plugins');
  try {
    fs.mkdirSync(dir, { recursive: true });
    const probe = path.join(dir, '.write-test');
    fs.writeFileSync(probe, ''); fs.rmSync(probe, { force: true });
  } catch { return; }
  const old = pluginsRoot(settings);
  setAppPluginsDir(dir);
  /* cada pacote novo (outra pasta) começa vazio: traz os plugins da pasta de trabalho e das pastas de plugins de
     versões anteriores (instalados nelas), menos os que o usuário removeu */
  const sources = [old, ...(settings.pluginDirsSeen ?? [])].filter((d, i, a) => a.indexOf(d) === i && path.resolve(d) !== path.resolve(dir));
  for (const src of sources) {
    try {
      const copied = adoptPlugins(src, dir, settings.removedPlugins ?? []);
      if (copied.length) console.log(`plugins copiados para a pasta do app (${dir}): ${copied.join(', ')} — vindos de ${src}`);
    } catch (e) { dumpErr('plugins-adopt', e); }
  }
  /* e o contrário: a pasta de trabalho recebe os plugins desta pasta (sobrevive a apagar a pasta do pacote) */
  try { adoptPlugins(dir, path.join(settings.workspace, 'plugins'), settings.removedPlugins ?? []); } catch (e) { dumpErr('plugins-mirror', e); }
  const seen = [dir, ...(settings.pluginDirsSeen ?? []).filter((d) => path.resolve(d) !== path.resolve(dir) && fs.existsSync(d))].slice(0, 30);
  if (JSON.stringify(seen) !== JSON.stringify(settings.pluginDirsSeen ?? [])) { settings.pluginDirsSeen = seen; saveSettings(settings); }
}

app.whenReady().then(async () => {
  settings = loadSettings();
  /* `--export-portable <pasta> [--keep-projects]`: monta <pasta>/FilmForgeData com o perfil inteiro (configurações com as
     chaves resseladas, biblioteca, skills, rotas, agentes, personagens, plugins, kits, canais e o banco) e sai */
  const expAt = process.argv.indexOf('--export-portable');
  if (expAt >= 0) {
    try {
      try { await openDb({ root: dataRoot?.root ?? app.getPath('userData'), workspace: settings.workspace }); } catch { /* sem banco */ }
      const r = exportPortableProfile(path.resolve(process.argv[expAt + 1] ?? '.'), { keepProjects: process.argv.includes('--keep-projects') });
      console.log(`EXPORT ${JSON.stringify(r)}`);
      app.exit(0);
    } catch (e) { console.error(`EXPORT-ERR ${(e as Error).stack ?? e}`); app.exit(1); }
    return;
  }
  useAppPluginsDir();
  /* TODOS os modelos do Wan2GP instalado (imagem, vídeo, música, voz, efeitos, 3D, mundos) entram nos modelos do app;
     os pesos que faltam o Wan2GP baixa no 1º uso */
  try { syncWan2gpCatalog(); } catch (e) { dumpErr('wan2gp-catalog', e); }
  /* sons dos kits importados voltam para a biblioteca de efeitos */
  try { loadKitSounds(settings); } catch (e) { dumpErr('kit-sounds', e); }
  /* `FilmForge.exe --mcp`: roda como servidor MCP por stdio, sem janela.
     O protocolo usa stdout; qualquer diagnóstico vai para stderr. */
  /* `--validate`: valida TODAS as skills/rotas/tipos da biblioteca e as mídias que elas exigem. */
  if (process.argv.includes('--validate')) {
    const report: Array<{ kind: string; id: string; route?: string; ok: boolean; errors: string[] }> = [];
    const routes = lib.listRoutes(settings);
    const skills = lib.listSkills(settings);
    let workflowFiles: Set<string> | undefined;
    try { workflowFiles = new Set(fs.readdirSync(workflowsDir()).filter((f) => f.endsWith('.json'))); } catch { workflowFiles = undefined; }
    for (const r of routes) {
      const errs = lib.validateRoute(r);
      for (const st of r.steps ?? []) for (const b of st.bindings ?? []) {
        if (b.type === 'comfyui') {
          if (workflowFiles && !workflowFiles.has(b.workflow)) errs.push(`etapa ${st.id}: workflow "${b.workflow}" não existe`);
          if (!settings.comfyServers.some((srv) => srv.id === b.server)) errs.push(`etapa ${st.id}: servidor ComfyUI "${b.server}" não configurado`);
        }
        if (b.type === 'harness' && b.harness !== 'auto') {
          const cfg = settings.harnesses[b.harness];
          if (!cfg) errs.push(`etapa ${st.id}: harness "${b.harness}" não configurado`);
          else if (!isHttpHarness(cfg) && !resolveHarnessCommand(cfg).found) errs.push(`etapa ${st.id}: comando do harness "${b.harness}" não encontrado`);
        }
        if (b.type === 'api' && !settings.providers.some((p) => p.id === b.provider)) errs.push(`etapa ${st.id}: provedor de API "${b.provider}" não configurado`);
      }
      report.push({ kind: 'route', id: r.id, ok: errs.length === 0, errors: errs });
    }
    for (const k of skills) {
      const errs: string[] = [];
      const r = k.routeId ? lib.getAnyRoute(settings, k.routeId) : undefined;
      if (k.routeId && !r) errs.push(`rota "${k.routeId}" não existe`);
      if (r && !k.freeform && !r.steps.some((st) => st.kind === 'scene_plan')) errs.push('a skill pede cenas, mas a rota não tem a etapa scene_plan');
      if (r && k.freeform && !r.steps.some((st) => st.kind === 'free')) errs.push('skill de vídeo livre, mas a rota não tem a etapa free');
      if (r) {
        try {
          const p = createProject(settings, { name: 'Validação', idea: 'teste', videoType: (k.appearance ?? 'custom') as Project['videoType'], skillId: k.id, routeId: r.id });
          /* createProject persiste; a validação não deve deixar projeto para trás */
          try { fs.rmSync(projectDirOf(settings, p.id), { recursive: true, force: true }); } catch { /* ignora */ }
        } catch (e) { errs.push((e as Error).message); }
      }
      report.push({ kind: 'skill', id: k.id, route: k.routeId, ok: errs.length === 0, errors: errs });
    }
    console.log(JSON.stringify(report, null, 2));
    try { fs.writeFileSync(path.join(settings.workspace, 'validation.json'), JSON.stringify(report, null, 2)); } catch { /* ignora */ }
    const bad = report.filter((x) => !x.ok);
    console.log(`VALIDAÇÃO: ${report.length} itens, ${bad.length} com erro`);
    app.exit(bad.length ? 1 : 0);
    return;
  }
  /* `FilmForge.exe --mcp-http [porta]`: servidor MCP por HTTP/SSE para ChatGPT,
     Claude remoto, Cursor, VS Code e qualquer cliente que aceite URL. */
  const httpArg = process.argv.find((a) => a === '--mcp-http' || a.startsWith('--mcp-http='));
  if (httpArg) {
    headless = true;
    void openDbHeadless();
    /* o MCP também executa projetos: sem os protocolos, o thumbnail e as páginas falhavam com ERR_FAILED (-2) */
    registerProtocols();
    const eq =httpArg.includes('=') ? httpArg.split('=')[1] : '';
    const next = process.argv[process.argv.indexOf(httpArg) + 1];
    const port = Math.max(0, Math.min(65535, Math.round(Number(eq || (next && /^\d+$/.test(next) ? next : process.env.FILMFORGE_MCP_PORT || 3333)) || 3333)));
    const hostAt = process.argv.indexOf('--mcp-host');
    const tokenAt = process.argv.indexOf('--mcp-token');
    const host = hostAt >= 0 ? process.argv[hostAt + 1] : (process.env.FILMFORGE_MCP_HOST || '127.0.0.1');
    const token = tokenAt >= 0 ? process.argv[tokenAt + 1] : process.env.FILMFORGE_MCP_TOKEN;
    void runMcpHttp(mcpDeps(), { host, port, token, path: '/mcp' })
      .then((h) => { mcpHttp = h; console.log(`MCP HTTP pronto: ${h.url}`); })
      .catch((e) => { console.error(`MCP HTTP falhou: ${(e as Error).message}`); app.exit(1); });
    return;
  }
  if (process.argv.includes('--mcp') || process.argv.includes('--mcp-server')) {
    headless = true;
    void openDbHeadless();
    /* o MCP também executa projetos: sem os protocolos, o thumbnail e as páginas falhavam com ERR_FAILED (-2) */
    registerProtocols();
    runMcpStdio(mcpDeps());
    return;
  }
  /* `electron . --install-whisper`: baixa/instala o faster-whisper num venv isolado. */
  if (process.argv.includes('--install-whisper')) {
    void ensureWhisper(settings, { log: (l) => console.log(l) })
      .then((r) => { saveSettings(settings); console.log(`WHISPER OK ${r.python}${r.version ? ' (' + r.version + ')' : ''}`); app.exit(0); })
      .catch((e) => { console.error(`WHISPER FALHOU: ${(e as Error).message}`); app.exit(1); });
    return;
  }
  /* `electron . --run-project <id>`: executa a rota do projeto e sai (sem janela).
     Útil para testes de fumaça, lote no CI e para o usuário rodar pela linha de comando. */
  const runAt = process.argv.indexOf('--run-project');
  /* forge-file:// e forge-scene://: também no modo sem janela — sem eles o render das páginas falhava com ERR_FAILED (-2) */
  function registerProtocols() {
    // forge-file://media/<caminho codificado> — somente arquivos do workspace, dos projetos e dos plugins
    // (os plugins podem estar fora do workspace: pasta ao lado do .exe ou escolhida nas Configurações — capas e galerias)
    protocol.handle('forge-file', (req) => {
      try {
        const u = new URL(req.url);
        const file = path.resolve(decodeURIComponent(u.pathname.replace(/^\//, '')));
        const roots = [settings.workspace, projectsDir(settings), pluginsRoot(settings)].map((r) => path.resolve(r) + path.sep);
        if (!roots.some((root) => file.startsWith(root))) return new Response('forbidden', { status: 403 });
        /* com Range (206): sem isso o <video> não deixa escolher o ponto (seek volta a 0) */
        return fileResponse(file, req.headers.get('range'));
      } catch { return new Response('bad request', { status: 400 }); }
    });
    /* forge-scene://: cenas por código e bibliotecas de plugins copiadas no projeto (módulos ES funcionam) */
    registerSceneProtocol(() => [settings.workspace, projectsDir(settings), pluginsRoot(settings), os.tmpdir()]);
  }
  if (runAt >= 0) {
    headless = true;
    void openDbHeadless();
    registerProtocols();
    const id = process.argv[runAt + 1];
    if (!id) { console.error('uso: --run-project <id>'); app.exit(2); return; }
    fs.mkdirSync(settings.workspace, { recursive: true });
    try { headlessLog = path.join(projectDirOf(settings, id), 'headless.log'); fs.writeFileSync(headlessLog, `# ${new Date().toISOString()} --run-project ${id}\n`); } catch { headlessLog = ''; }
    const stepsAt = process.argv.indexOf('--steps');
    const stepIds = stepsAt >= 0 ? (process.argv[stepsAt + 1] ?? '').split(',').map((x) => x.trim()).filter(Boolean) : [];
    /* --scenes s01,s02: só essas cenas (o engine já filtra por sceneIds) */
    const scAt = process.argv.indexOf('--scenes');
    const sceneIds = scAt >= 0 ? (process.argv[scAt + 1] ?? '').split(',').map((x) => x.trim()).filter(Boolean) : [];
    const only = stepIds.length || sceneIds.length ? { ...(stepIds.length ? { stepIds } : {}), ...(sceneIds.length ? { sceneIds } : {}) } : undefined;
    const done = (line: string, code: number) => { try { console.log(line); } catch { /* sem console */ } try { if (headlessLog) fs.appendFileSync(headlessLog, line + '\n'); } catch { /* só registro */ } app.exit(code); };
    void startRun(id, only, process.argv.includes('--no-cache')).then((res) => done(`RESULT ${JSON.stringify(res)}`, res.ok ? 0 : 1))
      .catch((e) => done(`RESULT ${JSON.stringify({ ok: false, error: (e as Error)?.stack ?? String(e) })}`, 1));
    return;
  }
  fs.mkdirSync(settings.workspace, { recursive: true });
  /* processo único: dois apps no MESMO filmforge.db é corrupção com hora marcada (o banco é um arquivo, não um servidor) */
  if (!app.requestSingleInstanceLock()) { app.quit(); return; }
  app.on('second-instance', () => {
    const w = BrowserWindow.getAllWindows().find((x) => !x.isDestroyed());
    if (!w) return;
    if (w.isMinimized()) w.restore();
    w.show(); w.focus();
  });
  /* splash de abertura: cobre a inicialização (memória, plugins, IPC) até a interface estar pronta */
  openSplash();
  splashProgress(12, 'preparando o workspace');
  /* banco portátil: um arquivo (filmforge.db) com o índice de projetos, cenas, arquivos e mudanças */
  try {
    const db = await openDb({ root: dataRoot?.root ?? app.getPath('userData'), workspace: settings.workspace });
    setProjectCostProvider((pr) => costOfProject(pr));
    splashProgress(20, 'abrindo o banco');
    /* espelho da biblioteca PRIMEIRO e à parte: uma falha no índice de projetos não pode deixá-lo de fora */
    try { syncLibraryDb(); } catch (e) { dumpErr('library-db', e); }
    const idx = db.syncIndex(settings, { log: (l) => console.log(`[FilmForge] ${l}`) });
    console.log(`[FilmForge] banco: ${db.file} · ${idx.total} projeto(s) no índice (${idx.added} novos, ${idx.updated} alterados, ${idx.removed} removidos)`);
    if (db.restoredBackup) console.log(`[FilmForge] banco restaurado do backup ${db.restoredBackup}`);
  } catch (e) { dumpErr('db', e); }
  splashProgress(30, 'indexando projetos');
  /* inicializa o sistema de memória do FilmForge */
  try {
    const memResult = memory.initializeMemorySystem(String(process.resourcesPath ?? ''));
    if (memResult.success) {
      console.log(`[FilmForge] Sistema de memória inicializado: ${memResult.path}`);
      const stats = memory.getMemoryStats();
      console.log(`[FilmForge] Memórias carregadas: ${stats.total} (${JSON.stringify(stats.byType)})`);
    } else {
      console.warn(`[FilmForge] Aviso: ${memResult.error}`);
    }
  } catch (e) { dumpErr('memory-system', e); }
  splashProgress(34, 'carregando memórias');
  /* plugins que vêm com o app (ex.: Interface Cinemática): instalados uma vez na pasta de plugins do usuário */
  splashProgress(44, 'instalando plugins');
  try {
    const seeded = seedBundledPlugins(settings, bundledPluginsDir());
    if (seeded.length) saveSettings(settings);
    /* claude-youtube (MIT): na primeira vez vira também uma skill + rota prontas (pelo importador de SKILL.md) */
    if (seeded.includes('youtube')) void importClaudeSkill(settings, { source: path.join(bundledPluginsDir(), 'youtube'), name: 'YouTube Creator', language: 'pt-BR' }, () => {})
      .then((r) => adaptPlugin(settings, r.plugin.id, { harness: '', log: () => {} }))
      .catch((e) => dumpErr('seed-youtube-skill', e));
  } catch (e) { dumpErr('seed-plugins', e); }
  splashProgress(52, 'plugins prontos');
  registerProtocols();
  splashProgress(64, 'registrando protocolos');
  /* uso real do Antigravity em cada chamada, por conta (Automações → uso) */
  setHarnessUsageSink((u) => recordAgyUsage(settings, { at: new Date().toISOString(), account: accountOfAgyHome(settings, u.home), model: u.model, input: u.input, output: u.output, thinking: u.thinking, total: u.total, ok: u.ok }));
  Menu.setApplicationMenu(null);
  registerIpc();
  registerVilaIpc();
  splashProgress(80, 'conectando a interface');
  createWindow();
  /* bot do Telegram só no app com janela (os modos sem janela não fazem long polling em dobro) */
  try { startTelegram(); } catch (e) { dumpErr('telegram', e); }
  if (!headless) try { resumeInterruptedBatch(); } catch (e) { dumpErr('lote', e); }
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('before-quit', () => { try { closeDb(); } catch { /* já fechou */ } Wan2gpClient.shutdownAll(); });
/* No modo headless (--run-project) não há janela: fechar a janela temporária do
   renderizador de cenas NÃO pode encerrar o app no meio da execução. */
app.on('window-all-closed', () => { if (headless) return; if (process.platform !== 'darwin') app.quit(); });

/**
 * Biblioteca no BANCO: skills, rotas, tipos de vídeo, agentes (do usuário), personagens/cenários/objetos e kits viram
 * registros (record) com o JSON completo — o banco do perfil (portátil ou instalado) guarda tudo o que o usuário criou.
 * Os arquivos continuam sendo a fonte (Markdown/JSON legíveis); o banco é o espelho consultável e sincronizável.
 */
function syncLibraryDb(): void {
  if (!getDb()) return;
  const mine = <T extends { builtin?: boolean }>(xs: T[]) => xs.filter((x) => !x.builtin);
  syncRecordsQuiet('skill', mine(lib.listSkills(settings)).map((k) => ({ id: k.id, title: k.name, data: k })));
  syncRecordsQuiet('route', mine(lib.listRoutes(settings)).map((r) => ({ id: r.id, title: r.name, data: r })));
  syncRecordsQuiet('video_type', mine(lib.listTypes(settings) as Array<{ id: string; name: string; builtin?: boolean }>).map((t) => ({ id: t.id, title: t.name, data: t })));
  syncRecordsQuiet('agent', mine(lib.listAgents(settings)).map((a) => ({ id: a.id, title: a.persona ? `${a.persona} · ${a.name}` : a.name, data: a })));
  syncRecordsQuiet('library_item', characters.listCharacters(settings).map((c) => ({ id: c.id, title: `${c.entity ?? 'character'}: ${c.name}`, data: c })));
  try {
    const kroot = path.join(settings.workspace, 'library', 'kits');
    const kits = fs.existsSync(kroot) ? fs.readdirSync(kroot).flatMap((d) => { try { return [JSON.parse(fs.readFileSync(path.join(kroot, d, 'kit.json'), 'utf8')) as { id: string; name: string }]; } catch { return []; } }) : [];
    syncRecordsQuiet('kit', kits.map((k) => ({ id: k.id, title: k.name, data: k })));
  } catch { /* sem kits */ }
  /* mídia da biblioteca por sha256 (folhas, vozes, imagens e sons dos kits, prévias) */
  try {
    const r = getDb()?.syncLibraryAssets(path.join(settings.workspace, 'library'));
    if (r && (r.hashed || r.removed)) console.error(`[FilmForge] biblioteca no banco: ${r.hashed} mídia(s) com hash novo, ${r.kept} sem mudança, ${r.removed} removida(s)`);
  } catch (e) { dumpErr('library-assets', e); }
}
/**
 * Modos sem janela (--run-project, --mcp, --mcp-http) saíam antes de abrir o banco: o espelho da biblioteca (skills,
 * rotas, personagens, kits) nunca era gravado — na pasta portátil da dark55 havia 0 skills no banco. Log no stderr:
 * no MCP stdio o stdout é o canal do protocolo.
 */
async function openDbHeadless(): Promise<void> {
  try {
    const db = await openDb({ root: dataRoot?.root ?? app.getPath('userData'), workspace: settings.workspace });
    setProjectCostProvider((pr) => costOfProject(pr));
    /* índice de projetos e espelho da biblioteca são independentes: um projeto ilegível não pode deixar a biblioteca de fora */
    try { db.syncIndex(settings, { log: (l) => console.error(`[FilmForge] ${l}`) }); } catch (e) { dumpErr('index-headless', e); }
    try { syncLibraryDb(); } catch (e) { dumpErr('library-db-headless', e); }
    /* sem janela o processo pode ser encerrado logo após a resposta: grava já, não em 350 ms */
    db.flushNow();
  } catch (e) { dumpErr('db-headless', e); }
}
let libraryDbTimer: NodeJS.Timeout | undefined;
function scheduleLibraryDb(): void { if (libraryDbTimer) clearTimeout(libraryDbTimer); libraryDbTimer = setTimeout(() => { try { syncLibraryDb(); } catch (e) { dumpErr('library-db', e); } }, 800); }
