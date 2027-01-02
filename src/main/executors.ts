import { watchOutputs } from './watch';
import { analyzeBeats, cutsOnBeat, type BeatGrid } from './beat-grid';
import { planMontage, type MontageClip } from './beat-montage';
import { loadIndex, metaOf, saveIndex } from './media-index';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as crypto from 'node:crypto';
import * as url from 'node:url';
import type { ApiBinding, ApiCategory, Aspect, Attachment, Binding, ComfyBinding, FlowBinding, HarnessBinding, HarnessConfig, HarnessId, ReasoningEffort, Scene, SceneEffects, StockBinding, Wan2gpBinding } from '../shared/types';
import { termsText } from '../shared/types';
import { resolveApiModel } from '../shared/api-models';
import type { ExecContext, ExecResult, Executor } from './engine';
import { isHttpHarness, resolveHarness, runHarness } from './harness';
import { ComfyClient, applyVariables, collectOutputs, isUiFormat, placeholders } from './comfyui';
import { sceneFrameFile, frameLabel } from './frames';
import { refPrompt, speechSeconds, Wan2gpClient, wan2gpLanguage, ltxDialogue } from './wan2gp';
import { alignPodcastScenes, blocksMarkdown, fullscreenScenes, fullscreenWindow, podcastBlocks, podcastOffsets, podcastPipScene } from './podcast-pip-scene';
import { downloadSection, sceneCuts, sectionFromIdea } from './youtube';
import { publishEverywhere } from './channel-publish';
import { runShowrunner, showrunnerKind } from './showrunner';
import * as prov from './providers';
import * as ff from './ffmpeg';
import { clipDefectScore, judgeClipWith } from './vision';
import { GURU_SLOTS, guruClipDefect, guruAccountError, guruProviderOutage, GURU_OUTAGE_TRIES, guruGenerate, guruLoginAt, guruHealth, guruSeconds, guruNote, guruPageModels, guruPlan, guruPrompt, guruVideoCandidates, guruWants, guruNeedsFlowFrame, GURU_AUDIO_VIDEO, GURU_IMAGE_DEFAULT, GURU_VIDEO_DEFAULT, GURU_MAX_PROMPT, GURU_MAX_REFS, GURU_MODELS, type GuruInputs, type GuruPageModel } from './guru';
import { graphFamily, injectModelLora, projectPeriod } from '../shared/period-style';
import { CINE_LORA_STRENGTH, defaultCineLora, photoRealStyle } from '../shared/h3-loras';
import { fightKind, inferFightKind, fightLoraStack, fightDirection, bunnyFightPrompt, weaponEnglish, chosenFightStack, type FightShot } from '../shared/fight-loras';
import { smoothTargetFps } from '../shared/types';
import { depthBlurClip, depthBlurSigma } from './depth-blur';
import { spawn } from 'node:child_process';
import { decodeMono, hexColor, isAppVisualizer, visualizerBox, writeVisualizer } from './visualizer';
import { applyH3Choice, isUltraFrame, applyHyperflowDefault, h3Family, classifyH3Lora } from './h3accel';
import { frameEditPrompt, prepareViggleSource, VIGGLE_MODEL, viggleInputs, viggleMode, viggleprompt, type ViggleMode } from './viggle';
import { GURU_MOTION_DEFAULT_PROJECT, guruMotionGenerate, mergeShots, motionPrompt, motionRatio, motionSubject, shotWindows, swapOnly } from './guru-motion';
import { SFX_DEFAULT_VOLUME } from './ffmpeg';
import { buildFreeBase, applyFreeSoundtrack, musicFile } from './soundtrack';
import { TEXT_KINDS, isLyricVideo, buildPrompt, buildPromptMarked, dedupeDestructuring, importBareLibNames, preferLibRigs, ensureForgeContract, ensureSfxExport, ensureCanvasShim, ensureThreeImport, extractHtmlPage, fixArrowBodies, fixLibCalls, freeThreePrompt, freeHtmlPrompt, freeHtmlProblem, freeLibProblem, freeLibMisuse, rawCanvasToLib, freeLibMissing, ensureImportMap, castFor, characterSheet, compilationPlan, narrationInstructions, primaryFile, primaryFileFor, renderedClip, thumbnailPrompt, visualPrompt, workersFor } from './prompts';
import { fetchForScene } from './stock';
import { orderStockSources } from '../shared/stock-sources';
import { cutWords, estimateWords, readWords, stampWords, transcribe, wordsFresh, wordsPath, type WordTime } from './whisper';
import { PROJECT_FPS, buildNarrationStem, clipSpeechEnd, ensureTimeline, narrationAudio, sceneSeconds as sceneSecondsOf } from './timeline';
import { checkSync, snapSceneWords, speechSegments, syncQaLine, type Segment } from './subtitle-qa';
import { avQaLine, checkAv, conformAv } from './av-qa';
import { checkThumb, thumbQaLine } from './thumb-qa';
import { getVideoType } from './presets';
import { ensureWhisper } from './whisper-install';
/** Chave do projeto do Flow: a história (referências geradas para ela levam flowKey). */
const flowKeyOf = (p: { id: string; flowKey?: string }) => p.flowKey ?? p.id;
import { accountPaths, agyEnvForProject, DEFAULT_FLOW_URL, ensureFlowBrowser, isHeadlessBrowser, withVisibleBrowser, flowAccount, flowProjectOf, setFlowProject } from './automations';
import { stepTimeoutSec } from './timeouts';
import { flowGenerate } from './flow';
import * as sfx from './sfx';
import { moodFor, renderCodeMusic } from './codemusic';
import { briefKeywords, briefLog, musicBrief, scoreEnvelope, wantsScore } from './music-brief';
import { youtubeUpload, uploadMeta } from './youtube-upload';
import { resolveWorkflowPath } from './workflow-import';
import { appendPublish } from './channels';
import { projectKit, type KitRenderer } from './kit';
import { kitAssets, kitShot, pagesAssets, pagesScene } from './kit-exec';
import { forceCartoon3dImports, framingFixPrompt, framingIssues, storyboardFor, storyboardShots, type FramingReport } from './cartoon3d';
import { freeLibImport, pluginContract, pluginPrompt, pluginsRoot, stageCartoon3d, stageThree, THREE_VERSION } from './plugins';
import { contractProblem, smallModelBudget } from './contract';
import { voiceAccepted } from '../shared/voices';
import { attachmentPath, attachmentTranscript, characterPhoto, ensureAttachmentTranscripts, musicAttachment, sceneUserMedia, writeMusicLyrics } from './attachments';
import { ceilSeconds, fillStarts, lipsyncPrompt, minSpanStarts, productLabel, productRefFiles, productSubjectLines, sceneStartSec } from './ugc-lipsync';
import { castApiVoice, charactersInScene, injectCastRefs, portraitFile, portraitPrompt, spokenText } from './cast';
import { addH3Speech, deliveryEnglish, dropRefAudio, h3AudioRef, h3DubRef, h3Language, h3Mode, h3SpokenText, refPadSec, h3SpeechScene, isH3Video, sceneSpeech, speechWindow } from './speech-emotion';
import { styleNegative } from './style-ref';
import * as pyFilm from './python-film';
import { longToShorts } from './long-shorts-run';
import * as sceneReview from './scene-review';
import * as fidelity from './remix-fidelity';
import * as reviewFacts from './review-facts';
import { thumbStyleImage } from './thumb-ref';
import { editParamsFromRef, ensureCutTimes } from './references';
import { REMIX_SINGLE_PASS_MAX, continuousJoins, linesIn, remixBlocks, remixPace, remixTargets, remixWords, targetFrames, targetsText } from './remix-long';
import { analysisMdPath, analysisPrompt, measureReference, measuresText, readAnalysis } from './remix-analysis';
import { innerShots, innerFrames, snapToShotMap, onScreenIssues, offscreenSpeakers, type InnerShot, type OnScreenRow } from './remix-long';
import { buildRef2vPrompt, distantShot, closeShotsForBody, shotAddressees, type H3Shot } from './h3-ref2v';
import { microdramaDescribes, originalShotFrame, cleanFrameClause } from './story-refs';
import { remixByDescription } from './story-refs';
import { libPortrait, libImage, faceFile, projectSceneOutfit, sheetFile, sheetView } from './story-refs';
import { sceneGuide3d, guide3dClause, guideLayout } from './storyboard-guides';
import { cinemaOf, gradeFilters, episodeTitle, titleCardAt, exposureFix } from './cinema';
import { castInShots, cloneCharacterRef, libraryRefsTool, nameTheBody, projectSeed, ref2vPictures, sceneSettingText, speechScore, storyStyle, voiceRefFile } from './story-refs';
import { singleViewOf } from './sheet-crop';
import * as libChars from './characters';
/* referências já salvas na Biblioteca nesta execução (cenas em paralelo não repetem a cópia) */
const ADOPTED = new Set<string>();
const REMIX_ONSCREEN_MAX = 120;
import { clipInsertAt, insertClipAt, insertProductClip, productClipInfoFile } from './product-clip';
import { buildSeries, partPlan } from './series-parts';
import { readComicPages } from './comic-read';
import { buildEpisodes, episodeLabels, genderOf, ctaHookPrompt, parseCtaHook, protagonistOf, voiceRefScene, splitLongParts, recapLine, recapLinePrompt, parseRecapLine, EPISODE_MAX_SEC, EPISODE_MIN_SEC } from './episodes';
import { castNames as storyCast, readRecapInfo, buildRecap, parseRecapPick, prevClips, recapInfoFile, recapPickFile, recapPickPrompt, recapPlan, RECAP_VOICE_MIN, RECAP_VOICE_MAX } from './recap';
import { IMAGE_EXT, takeMedia, bankCoverage, words as mediaWords } from './media-bank';
import { llmJson } from './editor';
import { languageName, remixReferenceMissing, usesRef2vShots, REVIEW_TOOLS_SENTENCE } from './prompts';
import { inScene } from './characters';
import { isPerson, projectThumbDesign, renderThumb, type SnapHtml , thumbText as thumbTextOf, THUMB_ASPECT, thumbSize } from './thumb-render';
import { THUMB_DESIGN_TEMPLATES } from '../shared/thumbdesign';
import { mark, stepSchema } from '../shared/strict';
import { backdropRef, fallbackPlan, mergeShotSfx, parsePlan, planPrompt, planSchema, shotDurations, shotIdea, shotsWanted, type ShotPlan } from './free-shots';
import { cartoon3dApiFrom, cartoon3dApiProblem, type Cartoon3dApi } from './cartoon3d';
import { cartoon3dBundle } from './plugins';

/** Prefixo do erro do validador da API cartoon3d (o pedido de correção é outro). */
const C3D_LINT = 'API cartoon3d: ';
const KIT_LINT = 'Kit de blocos: ';
let c3dApiCache: { file: string; mtime: number; api: Cartoon3dApi } | undefined;
/** API real da biblioteca (lida do bundle; recarrega se o arquivo mudar). */
function loadCartoon3dApi(): Cartoon3dApi | undefined {
  const f = cartoon3dBundle(); if (!f) return undefined;
  const mtime = fs.statSync(f).mtimeMs;
  if (!c3dApiCache || c3dApiCache.file !== f || c3dApiCache.mtime !== mtime) c3dApiCache = { file: f, mtime, api: cartoon3dApiFrom(fs.readFileSync(f, 'utf8')) };
  return c3dApiCache.api;
}

export type RenderHtml = (html: string, out: string, o: { w: number; h: number; ffmpeg: string; duration?: number; fps?: number; log?: (l: string) => void }) => Promise<void>;

export interface ExecutorOptions { workflowsDir: string; toolsDir?: string; renderHtml?: RenderHtml; kitRender?: KitRenderer; /** foto de página parada (thumbnails visuais) */ snapHtml?: SnapHtml }

const ensureDir = (f: string) => fs.mkdirSync(path.dirname(f), { recursive: true });

/** Palavras faladas na seção FALAS do script.md do remix (sem o nome do falante nem o tempo). Função pura. */
export function scriptSpeechWords(script: string): number {
  /* "FALAS:", "## FALAS" ou "**FALAS:**" (o Claude Code escreve como título markdown); termina no próximo título ou seção */
  const m = /^(?:#{1,4}\s*)?\**FALAS\**:?\**\s*\n([\s\S]*?)(?=^#{1,4}\s|^[A-ZÇÃÉ ]{3,}:\s*$|$(?![\s\S]))/m.exec(script);
  if (!m) return 0;
  return m[1]!.split('\n').map((l) => l.trim().replace(/^[-*]\s+/, '').replace(/\*\*/g, '')).filter((l) => /^[^:]{1,40}:\s/.test(l))
    .map((l) => l.replace(/^[^:]{1,40}:\s*/, '').replace(/\(\s*[\d.,]+\s*(?:[–-]\s*[\d.,]+\s*)?s\s*\)\s*$/, '').trim())
    .reduce((n, l) => n + (l ? l.split(/\s+/).length : 0), 0);
}
function validateText(kind: string, file: string) {
  if (kind === 'scene_plan') {
    const j = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!Array.isArray(j) || j.length === 0) throw new Error('scenes.json deve ser um array não vazio');
  } else if (kind === 'ideation' || kind === 'metadata' || kind === 'review') {
    JSON.parse(fs.readFileSync(file, 'utf8'));
  }
}

/** Storyboard visual (cartoon 3D): um quadro real do meio de cada plano do storyboard, lado a lado, em code/storyboard.jpg. */
async function storyboardSheet(c: ExecContext, clip: string, codeDir: string): Promise<void> {
  try {
    const sc = c.scene; if (!sc) return;
    let md = ''; try { md = fs.readFileSync(path.join(c.projectDir, 'assets', 'assets.md'), 'utf8'); } catch { /* sem storyboard */ }
    const dur = await ff.duration(c.settings.ffprobe, clip); if (!(dur > 0)) return;
    let shots = storyboardShots(storyboardFor(md, sc.id, sc.index)).filter((s) => s.b > s.a && s.a < dur);
    if (!shots.length) shots = [0, 1, 2, 3].map((i) => ({ a: (dur * i) / 4, b: (dur * (i + 1)) / 4, text: '' }));
    const fps = 30, picks = shots.slice(0, 6).map((s) => Math.min(Math.floor(dur * fps) - 1, Math.round(((s.a + Math.min(s.b, dur)) / 2) * fps)));
    const cols = picks.length, tall = (c.project.aspect ?? '9:16') === '9:16';
    await ff.run(c.settings.ffmpeg, ['-y', '-i', clip, '-vf', `select='${picks.map((n) => `eq(n\\,${n})`).join('+')}',scale=${tall ? 270 : 480}:-2,tile=${cols}x1:padding=8:margin=8:color=white`,
      '-frames:v', '1', '-fps_mode', 'passthrough', path.join(codeDir, 'storyboard.jpg')], c.signal);
    c.log(`storyboard visual: ${cols} plano(s) em ${path.relative(c.projectDir, path.join(codeDir, 'storyboard.jpg'))}`);
  } catch (e) { c.log(`storyboard visual não gerado: ${(e as Error).message.slice(0, 160)}`); }
}

async function finishRendered(c: ExecContext, o: ExecutorOptions, html: string): Promise<ExecResult> {
  const clip = renderedClip(c.step.kind, c);
  if (!clip) return { files: [html] };
  if (!o.renderHtml) throw new Error('renderizador de cenas por código indisponível neste ambiente');
  const { w, h } = ff.resolution(c.project.aspect);
  ensureDir(clip);
  /* a cena de código tem EXATAMENTE a duração da cena no vídeo final (narração + 0,15 s)
     e 30 fps; antes o renderizador usava a duração/fps declarados pela página. */
  const duration = Math.round(Math.max(0.2, c.scene?.durationSec ?? 4) * 100) / 100;
  const fps = 30;
  c.log(`render determinístico: ${duration}s a ${fps} fps (${Math.round(duration * fps)} quadros)`);
  await o.renderHtml(html, clip, { w, h, ffmpeg: c.settings.ffmpeg, duration, fps, log: c.log });
  return { files: [clip, html] };
}

/** Pós-processa narração: remove silêncios longos (padrão ligado). */
async function trimNarration(c: ExecContext, file: string): Promise<string> {
  if (c.step.params.trimSilence === false) return file;
  const tmp = file.replace(/(\.\w+)$/, '.trim$1');
  try {
    await ff.silenceTrim(c.settings.ffmpeg, file, tmp, c.signal);
    if (fs.existsSync(tmp) && fs.statSync(tmp).size > 0) {
      try { fs.renameSync(tmp, file); }
      catch { fs.copyFileSync(tmp, file); fs.rmSync(tmp, { force: true }); }
      /* o áudio mudou: os tempos das palavras e a timeline medidos no arquivo antigo não valem mais */
      fs.rmSync(path.join(path.dirname(file), 'words.json'), { force: true });
      fs.rmSync(path.join(c.projectDir, 'out', 'timeline.json'), { force: true });
    }
  } catch (e) { c.log(`silence-trim ignorado: ${(e as Error).message}`); fs.rmSync(tmp, { force: true }); }
  return file;
}


/**
 * Vídeo livre com modelo local: o modelo escreve out/free.html (contrato __forge) e o FilmForge
 * renderiza em final.mp4. Sem shell — o caminho antigo (o modelo gerar o MP4) falhava sempre
 * que a máquina não tinha Python/ImageMagick, e a etapa caía no "auto" (Claude).
 */
async function freeViaHtml(c: ExecContext, o: ExecutorOptions, hh: { id: string; cfg: HarnessConfig; model?: string; effort?: ReasoningEffort }, video: string): Promise<ExecResult> {
  /* modelo pequeno às vezes acerta: esgotadas as correções de uma página, começa outra do zero (até 3 rodadas
     completas) em vez de encerrar a etapa — com "sem reserva" é a única chance de o vídeo sair */
  const FRESH = 3;
  for (let fresh = 1; ; fresh++) {
    try { return await freeViaHtmlOnce(c, o, hh, video, fresh >= FRESH); }
    catch (e) {
      /* servidor fora do ar, modelo inexistente, timeout: repetir não muda nada */
      const infra = /ECONNREFUSED|ENOENT|fetch failed|HTTP \d{3}|not found|nenhum modelo|timeout|abortado|ffmpeg/i.test((e as Error).message);
      if (c.signal.aborted || infra || fresh >= FRESH) throw e;
      c.log(`✗ rodada completa ${fresh}/${FRESH} falhou: ${(e as Error).message.slice(0, 220)} — começando uma página nova do zero`);
      fs.rmSync(path.join(c.outDir, 'free.html'), { force: true });   // sem ela o pedido é de página nova, não de ajuste
    }
  }
}

async function freeViaHtmlOnce(c: ExecContext, o: ExecutorOptions, hh: { id: string; cfg: HarnessConfig; model?: string; effort?: ReasoningEffort }, video: string, lastRound = true): Promise<ExecResult> {
  const html = path.join(c.outDir, 'free.html');
  const { w, h } = ff.resolution(c.project.aspect);
  const dur = Math.round(Math.min(180, Math.max(2, c.project.targetDurationSec || 15)) * 100) / 100;
  c.log(`vídeo livre por API HTTP (${hh.id}): a IA escreve ${path.relative(c.projectDir, html)} (animação HTML) e o FilmForge renderiza o MP4`);
  /* Three.js (vem com o app): sempre disponível no import map; modo 3D quando o projeto escolhe (freeEngine)
     ou a ideia pede "3D"/"Three.js". Padrão 2D: o qwen3.5-3d-coder também faz 2D (formigas vs baratas) */
  const three = stageThree(c.projectDir, c.outDir);
  const threeMode = !!three && (c.project.freeEngine === '3d' || (c.project.freeEngine !== '2d' && /\bthree\.?js\b|\b3d\b/i.test(c.project.idea)));
  /* plugins ligados no projeto (ex.: claude-animation): a página importa a biblioteca copiada para plugins/ */
  const budget = smallModelBudget(hh.id, hh.model);
  const plugins = threeMode ? '' : pluginPrompt(c.settings, c.project.plugins, c.project.pluginStyles, { projectDir: c.projectDir, stepKind: 'free', htmlDir: c.outDir, idea: c.project.idea, budget });
  const lib = plugins ? freeLibImport(c.settings, c.project.plugins, c.projectDir, c.outDir) : undefined;
  if (threeMode) c.log(`modo 3D: cena em Three.js ${THREE_VERSION} (local, sem rede)${c.project.plugins?.length ? ` — os plugins ${c.project.plugins.join(', ')} são de Canvas 2D e ficam de fora nesta página` : ''}`);
  else if (plugins) c.log(`plugins no vídeo livre: ${(c.project.plugins ?? []).join(', ')}${lib ? ' (página importa a biblioteca do plugin)' : ''}`);
  const base = threeMode ? freeThreePrompt(c.project, html, dur, w, h, fs.existsSync(html), three!.importmap)
    : freeHtmlPrompt(c.project, html, dur, w, h, fs.existsSync(html), plugins, lib);
  /* pede a página (texto puro) e valida; uma correção se vier sem contrato, cortada ou com seek vazio */
  const ask = async (first: string): Promise<string> => {
    let prompt = first, page = '', problem: string | undefined;
    /* resposta cortada ou em laço: nova tentativa do zero (sem reenviar a página quebrada, que o modelo
       só continuava repetindo) — modelo pequeno acerta em parte das vezes, então vale tentar de novo */
    /* laço/corte custa pouco (o laço é interrompido cedo): até 5 rodadas; outros problemas, 3 */
    let rounds = 3, loops = 0;
    const retryShort = (why: string) => `${first}\n\n---\nIMPORTANTE: a tentativa anterior ${why}. Escreva uma página CURTA (no máximo ~300 linhas): ` +
      'use arrays e laços for em vez de declarar dezenas de variáveis ou objetos parecidos, não enumere quadro a quadro, e termine com o window.__forge e </html>.';
    /* anti-repetição crescente a cada laço (o Ollama respeita repeat_penalty e frequency_penalty; presence_penalty não).
       Moderada: código repete "ctx." e ";" por natureza — frequency 1.5 fazia o modelo trocar de idioma no meio. */
    const antiLoop = (): Record<string, number> | undefined => !loops ? undefined
      : loops === 1 ? { repeat_penalty: 1.1, repeat_last_n: 512 }
      : { repeat_penalty: 1.15, repeat_last_n: 1024, frequency_penalty: 0.15 };
    for (let round = 0; round < rounds; round++) {
      const last = () => round >= rounds - 1;
      const raw = round === 0 ? 'free.raw.txt' : `free.raw.${round + 1}.txt`;   // cada rodada no seu arquivo
      const sampling = antiLoop();
      if (sampling) c.log(`rodada ${round + 1}/${rounds} com anti-repetição: ${Object.entries(sampling).map(([k, v]) => `${k}=${v}`).join(' ')}`);
      const res = await runHarness(hh.cfg, {
        cwd: c.projectDir, prompt, model: hh.model, effort: hh.effort, sampling,
        /* sem ferramentas: o HTML dentro do JSON de um write_file quase dobra os tokens e, cortado, o
           Ollama rejeita a chamada ("invalid tool call arguments… unexpected end of JSON input") */
        signal: c.signal, onLine: c.log, timeoutSec: stepTimeoutSec(c.step, c.project.targetDurationSec) + 30,
      });
      if (!res.ok) {
        if (res.stdout.trim()) fs.writeFileSync(path.join(c.outDir, raw), res.stdout);   // ex.: laço interrompido — o que veio até ali
        const looped = /entrou em laço|token repeat limit/.test(res.stderr);
        if (looped) { loops++; rounds = 5; }
        if (!looped || last() || c.signal.aborted) throw new Error(`${hh.id}: ${res.stderr.slice(-400)}`);
        problem = res.stderr.slice(0, 300);
        c.log(`⚠ ${problem} — nova tentativa do zero pedindo uma página curta (resposta em out/${raw})`);
        prompt = retryShort('entrou em repetição (o mesmo trecho muitas vezes, só mudando nomes e números) e foi interrompida');
        continue;
      }
      const dup = dedupeDestructuring(extractHtmlPage(res.stdout));
      if (dup.removed.length) c.log(`nomes repetidos na desestruturação (${[...new Set(dup.removed)].slice(0, 6).join(', ')}; ${dup.removed.length}×) — removidos pelo FilmForge`);
      const arrows = fixArrowBodies(dup.page);
      if (arrows.fixes) c.log(`${arrows.fixes} arrow(s) com várias instruções sem chaves (ex.: forEach((p) => a(); b())) — corrigidas pelo FilmForge`);
      const fixed = ensureForgeContract(arrows.page, dur);
      page = ensureSfxExport(ensureCanvasShim(lib ? ensureImportMap(fixed.page, lib.importmap) : fixed.page));
      /* Three.js de CDN (o 3d-coder escreve a URL do cdnjs) → cópia local do import map */
      if (three) page = ensureThreeImport(page, three.importmap);
      if (fixed.added) c.log('o modelo apagou a linha window.__forge, mas a página tem render(t) — contrato recolocado pelo FilmForge');
      /* chamadas à biblioteca do plugin com nome/contexto errados viravam chamada vazia: o estilo do plugin sumia */
      if (lib?.names?.length) {
        const calls = fixLibCalls(page, lib.names, lib.firstParam ?? {}, lib.factories ?? {});
        page = calls.page;
        if (calls.fixes.length) c.log(`chamadas à biblioteca do plugin corrigidas pelo FilmForge: ${calls.fixes.slice(0, 8).join(' · ')}`);
        /* círculos/ovais/preenchimentos crus → as mesmas formas pela biblioteca (contrato: só funções do plugin) */
        const shapes = rawCanvasToLib(page, lib.names);
        page = shapes.page;
        if (shapes.fixes) c.log(`${shapes.fixes} primitiva(s) crua(s) de Canvas trocada(s) pelas formas da biblioteca do plugin (L.ellipse/L.fill/L.stroke) pelo FilmForge`);
        const own = preferLibRigs(page, (lib.rigs ?? []).map((r) => r.name));
        page = own.page;
        if (own.replaced.length) c.log(`a página desenhava à mão personagens que a biblioteca tem (${own.replaced.join(', ')}) — trocados pelos rigs do plugin`);
        const bare = importBareLibNames(page, lib.names, lib.line);
        page = bare.page;
        if (bare.added.length) c.log(`funções da biblioteca usadas sem import (${bare.added.slice(0, 8).join(', ')}) — trazidas de L pelo FilmForge`);
      }
      /* funções próprias com nome da biblioteca (leaf, egg…) não quebram a página (L.leaf continua em L): só aviso —
         pedir a correção gastava uma rodada e, ao reescrever, o modelo pequeno introduzia bugs novos */
      problem = freeHtmlProblem(page) ?? (lib ? freeLibProblem(page, lib.line) ?? freeLibMisuse(page, lib) : undefined);
      const own = lib && !problem ? freeLibProblem(page, lib.line, lib.names) : undefined;
      if (own) c.log(`⚠ ${own.split(' — ')[0]} — aceita assim mesmo (o visual é do modelo, não do plugin)`);
      const missing = lib ? freeLibMissing(page, lib.names ?? []) : [];
      /* CONTRATO DO PLUGIN (executado, não só pedido): sintaxe + proibição de canvas cru custam uma rodada de
         texto (barata) em vez de um render completo que ia falhar */
      if (!problem) problem = contractProblem(page, { forbidCanvas: lib?.contract?.forbidCanvas, allow: lib?.contract?.allow, pluginName: lib?.contract?.plugin, rigs: (lib?.rigs ?? []).map((r) => r.name), requireLib: lib?.contract?.requireLib, known: lib?.names });
      /* nome que não existe e não tem um parecido: essa parte do visual não aparece — uma correção, com a lista certa */
      if (!problem && missing.length && round === 0 && !last())
        problem = `a página chama ${missing.slice(0, 6).map((n) => 'L.' + n).join(', ')}, que NÃO existe(m) na biblioteca do plugin (não desenha nada). Use só estes nomes: ${(lib?.names ?? []).join(', ')}`;
      else if (!problem && missing.length) c.log(`⚠ a página chama ${missing.slice(0, 6).map((n) => 'L.' + n).join(', ')}, que não existe(m) na biblioteca do plugin — essas chamadas não desenham nada`);
      if (!problem) return page;
      /* resposta crua de cada rodada (a correção não apaga a primeira), para conferir o que o modelo mandou */
      fs.writeFileSync(path.join(c.outDir, raw), res.stdout);
      /* cortada no limite de tokens: a página nem chegou ao fim */
      const cut = !/<\/html>/i.test(res.stdout);
      /* cortada quase sempre = laço que o detector não pegou: mesmo tratamento (mais rodadas, anti-repetição) */
      if (cut) { loops++; rounds = 5; }
      c.log(`⚠ página do modelo com problema: ${problem}${cut ? ' (resposta cortada antes do </html>)' : ''}${last() ? '' : cut ? ' — nova tentativa do zero pedindo uma página curta' : ' — pedindo a correção'} (resposta em out/${raw})`);
      const thinking = cut && /^\s*<think>/i.test(res.stdout) && !/<\/think>/i.test(res.stdout);
      if (thinking) c.log('o modelo gastou a resposta inteira raciocinando (<think>) — a próxima tentativa pede a página direto');
      prompt = cut ? retryShort(thinking ? 'gastou a resposta inteira raciocinando (<think>) e não chegou a escrever a página. NÃO raciocine: comece a resposta direto por <!doctype html>' : 'ficou longa demais e foi cortada antes do fim')
        : `${first}\n\n---\nSua resposta anterior tinha um problema: ${problem}. Corrija e devolva a página INTEIRA.\nResposta anterior:\n${page.slice(0, 20_000)}`;
    }
    throw new Error(`${hh.id}: ${problem} — use um modelo menos comprimido (ex.: Q4 de 9B) ou peça uma animação mais simples`);
  };
  fs.writeFileSync(html, await ask(base));
  const render = (file: string) => o.renderHtml!(file, video, { w, h, ffmpeg: c.settings.ffmpeg, duration: dur, fps: 30, log: c.log });
  for (let fix = 0; ; fix++) {
    c.log(`render determinístico: ${dur}s a 30 fps (${Math.round(dur * 30)} quadros)`);
    let still = '';
    try {
      await render(html);
      /* modelo pequeno escreve render(t) que ignora t (estado num update() que o seek nunca chama): vídeo parado */
      const frames = Math.round(dur * 30);
      const moving = await ff.distinctFrames(c.settings.ffmpeg, video, c.signal).catch(() => frames);
      if (moving >= Math.max(8, frames * 0.04)) return { files: [video, html] };
      if (fix >= 2) {
        /* parado (ou preto: página que quebrou sem desenhar) — sobrando rodada completa, começa outra página em vez de aceitar */
        if (!lastRound) throw new Error(`o vídeo saiu parado (${moving} de ${frames} quadros mudam) e ${hh.id} não corrigiu em 2 tentativas`);
        c.log(`⚠ o vídeo quase não se move (${moving} de ${frames} quadros mudam) — ${hh.id} não corrigiu em 2 tentativas`); return { files: [video, html] };
      }
      still = `a animação está PARADA: só ${moving} de ${frames} quadros mudam. render(t) desenha quase o mesmo quadro para todo t. ` +
        'Tudo que se move (personagem, câmera, inimigos, efeitos) tem de ser CALCULADO a partir de t dentro de render(t) — ex.: x = 100 + t * 180; ' +
        'y = chão - Math.abs(Math.sin(t * 3)) * 120; câmera = t * 150. Não guarde posição num estado que só um loop/update atualiza.';
    } catch (e) {
      /* erro de JS da página (exceção no seek/carregamento): devolve o erro do console ao modelo, até 2 vezes */
      /* pilha com "free.html:315:13" em vez da URL forge-scene:// inteira: o modelo acha a linha */
      const msg = (e as Error).message.replace(/forge-scene:\/\/scene\/[^\s)]*\/([^/\s)]+)/g, '$1');
      if (c.signal.aborted || !/a cena lançou erro|window\.__forge|console:/.test(msg)) throw e;
      if (fix >= 2) {
        /* último recurso: o seek só falha em alguns quadros (ex.: o áudio que o modelo insiste em manter) —
           renderiza ignorando a exceção do quadro em vez de mandar a etapa para outro provedor */
        if (!/a cena lançou erro em seek/.test(msg)) throw e;
        c.log(`⚠ ${hh.id} não corrigiu a página em 2 tentativas — renderizando assim mesmo, ignorando os erros do seek (${msg.slice(0, 160)})`);
        const tolerant = path.join(c.outDir, 'free.tolerant.html');
        fs.writeFileSync(tolerant, tolerantSeek(fs.readFileSync(html, 'utf8')));
        await render(tolerant);
        /* se o erro está em TODO quadro, o resultado é tela preta/parada: falha honesta (vai para o próximo provedor) */
        const frames = Math.round(dur * 30);
        const moving = await ff.distinctFrames(c.settings.ffmpeg, video, c.signal).catch(() => frames);
        if (moving < Math.max(8, frames * 0.04)) {
          fs.rmSync(video, { force: true });
          throw new Error(`${hh.id}: a página quebra em todos os quadros (${msg.slice(0, 200)}) e o vídeo sairia vazio — use um modelo maior/de código (ex.: qwen3.8-9b-coder)`);
        }
        return { files: [video, html] };
      }
      c.log(`a página falhou ao renderizar — pedindo ao ${hh.id} para corrigir (${fix + 1}/2): ${msg.slice(0, 300)}`);
      const audio = /oscillator|audiocontext|createGain|\.destination|currentTime/i.test(msg) ? ' O erro vem do código de ÁUDIO: REMOVA todo o código de áudio (AudioContext, osciladores, <audio>) — som só pela lista SFX ({ t, name }), que o FilmForge sintetiza.' : '';
      /* função inventada na biblioteca do plugin (visto: L.pencil, que é método da classe Pen) */
      const bad = /\bL\.(\w+) is not a (?:function|constructor)/.exec(msg)?.[1];
      const libHint = bad && lib?.names?.length ? ` L.${bad} NÃO existe na biblioteca. Use só estes nomes: ${lib.names.join(', ')}.`
        /* erro DENTRO da biblioteca = argumentos errados na chamada (visto: L.fungus(g, x, y, …) com assinatura (ctx, w, h, grow, seed)) */
        : lib && /\.mjs:\d+/.test(msg) ? ' O erro aconteceu DENTRO da biblioteca: a chamada L.… na linha do free.html indicada na pilha passa argumentos errados. Confira a ordem e o tipo dos argumentos com a API do plugin acima (posicione com g.save(); g.translate(x, y); … g.restore() quando a função não recebe x, y).' : '';
      fs.writeFileSync(html, await ask(`${base}\n\n---\nA página abaixo FALHOU ao renderizar quadro a quadro com este erro:\n${msg}\n` +
        `Corrija o erro e devolva a página INTEIRA, com o mesmo visual.${audio}${libHint} seek(t) não pode lançar exceção para nenhum t entre 0 e a duração: ` +
        `verifique arrays/índices, variáveis não definidas e chamadas antes de inicializar.\nPágina:\n${fs.readFileSync(html, 'utf8').slice(0, 30_000)}`));
    }
    if (still) {
      c.log(`⚠ vídeo parado — pedindo ao ${hh.id} para animar em função de t (${fix + 1}/2)`);
      fs.writeFileSync(html, await ask(`${base}\n\n---\nA página abaixo renderizou, mas ${still}\nDevolva a página INTEIRA corrigida, com o mesmo visual.\n` +
        `Página:\n${fs.readFileSync(html, 'utf8').slice(0, 30_000)}`));
    }
  }
}

/**
 * Vídeo livre em planos de 3–4 s (modelos locais): o modelo planeja as ações (JSON guiado, visual fixo), cada plano
 * vira uma página curta pelo mesmo pipeline (modo estrito, validadores, correções) em out/shots/sNN, e o app junta os
 * vídeos e desloca os sons de cada plano para o tempo dele. Planos prontos são reaproveitados (falha no 6º não refaz 1–5).
 */
async function freeInShots(c: ExecContext, o: ExecutorOptions, hh: { id: string; cfg: HarnessConfig; model?: string; effort?: ReasoningEffort }, video: string, dur: number): Promise<ExecResult> {
  const dir = path.join(c.outDir, 'shots');
  fs.mkdirSync(dir, { recursive: true });
  const durs = shotDurations(dur);
  const key = crypto.createHash('sha1').update(JSON.stringify([c.project.idea, durs, c.project.aspect, c.project.plugins ?? []])).digest('hex').slice(0, 16);
  const planFile = path.join(dir, 'plan.json');
  let plan: ShotPlan | undefined;
  try { const j = JSON.parse(fs.readFileSync(planFile, 'utf8')) as { key?: string; plan?: ShotPlan }; if (j.key === key) plan = j.plan; } catch { /* plano novo */ }
  if (!plan) {
    c.log(`vídeo livre em ${durs.length} planos de 3–4 s (modelo local: uma ação simples por plano) — planejando as ações…`);
    const res = await runHarness(hh.cfg, {
      cwd: c.projectDir, model: hh.model, effort: hh.effort, signal: c.signal, onLine: c.log, timeoutSec: 600, schema: planSchema(durs.length),
      prompt: mark('skill', 'Você é o diretor de um curta de animação feito por código, em planos curtos. Cada plano tem UMA ação simples, desenhável em poucos segundos com a biblioteca do plugin; personagem e cenário iguais em todos os planos.') +
        '\n' + planPrompt(c.project.idea, durs, c.project.aspect),
    });
    plan = res.ok ? parsePlan(res.stdout, durs) : undefined;
    if (!plan) { c.log('⚠ o modelo não devolveu um plano válido — dividindo a ideia pelas setas/frases'); plan = fallbackPlan(c.project.idea, durs); }
    fs.writeFileSync(planFile, JSON.stringify({ key, plan }, null, 1));
  }
  c.log(`planos: ${plan.shots.map((s, i) => `${i + 1}) ${s.seconds}s ${s.action.slice(0, 60)}`).join(' · ')}`);
  const vids: string[] = [], sfxLists: Array<Array<{ t?: number; at?: number; name: string }>> = [];
  let ref: string | undefined;
  for (const [i, s] of plan.shots.entries()) {
    if (i === 1) { try { ref = backdropRef(fs.readFileSync(path.join(dir, 's01', 'free.html'), 'utf8')); } catch { /* sem referência */ } }
    const sd = path.join(dir, `s${String(i + 1).padStart(2, '0')}`), sv = path.join(sd, 'final.mp4'), mark0 = path.join(sd, 'done.json');
    const sig = `${key}|${i}|${s.action}|${s.seconds}`;
    let done = false;
    try { done = fs.existsSync(sv) && fs.statSync(sv).size > 1000 && (JSON.parse(fs.readFileSync(mark0, 'utf8')) as { sig?: string }).sig === sig; } catch { /* refaz */ }
    if (done) c.log(`plano ${i + 1}/${plan.shots.length}: já pronto (reaproveitado)`);
    else {
      fs.mkdirSync(sd, { recursive: true });
      c.log(`▶ plano ${i + 1}/${plan.shots.length} (${s.seconds} s): ${s.action}`);
      const c2: ExecContext = { ...c, outDir: sd, project: { ...c.project, idea: shotIdea(c.project.idea, plan, i, c.project.aspect, ref), targetDurationSec: s.seconds } };
      const tol = path.join(sd, 'free.tolerant.html');
      fs.rmSync(tol, { force: true });
      await freeViaHtml(c2, o, hh, sv);
      /* plano renderizado "ignorando erros" costuma sair vazio (só o fundo): tenta mais UMA vez do zero e fica com
         a versão sem erros — ou, se as duas tiveram erro, com a de vídeo maior (mais coisa desenhada) */
      if (fs.existsSync(tol)) {
        c.log(`⚠ plano ${i + 1} saiu com erros na página — gerando de novo uma vez`);
        const keep = `${sd}_try1`;
        fs.rmSync(keep, { recursive: true, force: true });
        fs.renameSync(sd, keep);
        fs.mkdirSync(sd, { recursive: true });
        let ok2 = false;
        try { await freeViaHtml(c2, o, hh, sv); ok2 = fs.existsSync(sv); } catch (e) { if (c.signal.aborted) throw e; c.log(`2ª tentativa do plano ${i + 1} falhou: ${(e as Error).message.slice(0, 160)}`); }
        const better = ok2 && (!fs.existsSync(tol) || fs.statSync(sv).size >= fs.statSync(path.join(keep, 'final.mp4')).size);
        if (better) fs.rmSync(keep, { recursive: true, force: true });
        else { fs.rmSync(sd, { recursive: true, force: true }); fs.renameSync(keep, sd); }
        c.log(`plano ${i + 1}: fica a ${better ? '2ª' : '1ª'} versão`);
      }
      fs.writeFileSync(mark0, JSON.stringify({ sig }));
    }
    vids.push(sv);
    try { sfxLists.push(JSON.parse(fs.readFileSync(path.join(sd, 'final.sfx.json'), 'utf8'))); } catch { sfxLists.push([]); }
  }
  /* junta os planos (mesmo renderizador → mesmo codec) e põe os sons no tempo de cada plano */
  await ff.concat(c.settings.ffmpeg, vids, video, c.signal);
  fs.writeFileSync(path.join(c.outDir, 'final.sfx.json'), JSON.stringify(mergeShotSfx(sfxLists, durs), null, 1));
  c.log(`${vids.length} planos juntados em ${path.basename(video)} (${dur} s)`);
  return { files: [video, planFile] };
}

/** Som do vídeo livre: efeitos que a página declarou (window.__forge.sfx) + trilha do projeto. Falha aqui não perde o vídeo. */
async function freeAudio(c: ExecContext): Promise<void> {
  const dur = Math.round(Math.min(180, Math.max(2, c.project.targetDurationSec || 15)) * 100) / 100;
  try {
    const fx = await buildFreeBase(c.settings, c.outDir, dur, c.project.sfxVolume, c.signal);
    c.log(`efeitos sonoros da página: ${fx}`);
    c.log(`trilha: ${await applyFreeSoundtrack(c.settings, c.project, c.outDir, c.signal)}`);
  } catch (e) {
    if (c.signal.aborted) throw e;
    c.log(`⚠ áudio do vídeo livre ignorado (o vídeo fica mudo): ${(e as Error).message.slice(0, 300)}`);
  }
}

/** Página com o seek protegido: a exceção de um quadro não derruba o render (o quadro sai como ficou). Função pura. */
export function tolerantSeek(page: string): string {
  /* <script type="module"> roda DEPOIS dos scripts comuns: o window.__forge ainda não existe aqui, então
     a proteção entra também pelo setter (vale para página em módulo, com a biblioteca de um plugin) */
  const guard = '<script>(()=>{const wrap=(f)=>{if(f&&typeof f.seek==="function"&&!f.__tolerant){const s=f.seek.bind(f);' +
    'f.seek=(t)=>{try{return s(t);}catch(e){console.warn("seek ignorado em t="+t+": "+e);}};f.__tolerant=1;}return f;};' +
    'if(window.__forge){wrap(window.__forge);return;}let v;Object.defineProperty(window,"__forge",{configurable:true,get(){return v;},set(x){v=wrap(x);}});})();</script>';
  const at = page.toLowerCase().lastIndexOf('</body>');
  return at >= 0 ? page.slice(0, at) + guard + page.slice(at) : page + guard;
}

/** Cena por código: o arquivo gravado NESTA execução vale mesmo se o harness não terminou em "success"
    (o agy às vezes conclui o trabalho e ainda assim devolve status incomplete/error). Função pura de IO. */
export function sceneFileFresh(file: string, since: number): boolean {
  try { return fs.statSync(file).mtimeMs >= since - 2000; } catch { return false; }
}

/**
 * Remix: mede o original por janelas de 15 s (folhas de quadros, áudio, luz, movimento) e pede ao harness a análise
 * escrita (reference/analysis.md: planos, enquadramento, câmera, luz, cor, ambiente, atuação, som). Com cache: só roda
 * uma vez por projeto. Sem a análise escrita o remix segue com as medições (o texto delas entra no contexto).
 */
/** a análise do original tem a seção da piada/mecanismo? (função pura) */
export function hasJokeSection(md: string): boolean { return /^#+\s*(Piada|Mecanismo)/im.test(md); }
async function ensureRemixAnalysis(c: ExecContext, h: { cfg: Parameters<typeof runHarness>[0]; model?: string; effort?: string; env?: Record<string, string> }): Promise<void> {
  const rv = c.project.refVideo!;
  ensureCutTimes(c.project);
  const a = await measureReference({ ffmpeg: c.settings.ffmpeg, ffprobe: c.settings.ffprobe }, rv.file, Number(rv.durationSec), rv.edit?.times ?? [], c.signal, c.log);
  const md = analysisMdPath(rv.file);
  /* análise antiga SEM a seção da piada: o remix dos gatos trocou a esponja ("o presente é mais trabalho") por uma espinha de
     peixe e perdeu a graça — refaz a análise (a antiga fica como analysis-v1.md) */
  if (fs.existsSync(md) && fs.statSync(md).size > 200) {
    if (hasJokeSection(fs.readFileSync(md, 'utf8'))) return;
    try { fs.renameSync(md, md.replace(/\.md$/, '-v1.md')); c.log('remix: análise antiga sem a piada — refazendo'); } catch { return; }
  }
  const { words, txt } = remixWords(c.project, c.projectDir);
  const rel = (f: string) => path.relative(c.projectDir, f).split(path.sep).join('/');
  const prompt = analysisPrompt(measuresText(a, words.length ? (s, d) => linesIn(words, s, d) : undefined, rel), rel(md), txt ? rel(txt) : undefined);
  c.log(`remix: analisando o original (${a.windows.length} janela(s) de 15 s: quadros, luz, câmera e som)…`);
  try {
    const res = await runHarness(h.cfg, { cwd: c.projectDir, prompt, model: h.model, effort: h.effort as never, signal: c.signal, onLine: c.log,
      timeoutSec: Math.max(600, a.windows.length * 120), env: h.env, tools: { roots: [c.projectDir], allowShell: true } });
    if (!fs.existsSync(md) && res.stdout.trim().length > 200) fs.writeFileSync(md, prov.stripFences(res.stdout).trim());
  } catch (e) { if (c.signal.aborted) throw e; c.log(`⚠ remix: a análise escrita do original falhou (${(e as Error).message.slice(0, 200)}) — seguindo com as medições`); }
  c.log(fs.existsSync(md) ? `remix: análise do original gravada em ${rel(md)}` : '⚠ remix: sem análise escrita — seguindo com as medições por janela');
}

/**
 * Remix: antes do roteiro, (1) o original TEM de estar transcrito — sem as falas com tempo o roteiro sai quase mudo
 * (só algumas falas inventadas) e o remix vira outro vídeo; (2) a duração alvo é a do original (o plano segue os
 * planos medidos do original, então um alvo menor fazia o roteiro ser escrito para outro tamanho).
 */
async function ensureRemixSpeechAndLength(c: ExecContext, o: ExecutorOptions): Promise<void> {
  const ref = (c.project.attachments ?? []).find((a) => a.kind === 'video' && a.use === 'reference' && fs.existsSync(attachmentPath(c.projectDir, a)));
  if (ref && !attachmentTranscript(c.projectDir, ref)) {
    c.log('remix: transcrevendo as falas do original (o roteiro precisa delas com os tempos)…');
    await ensureAttachmentTranscripts({ settings: c.settings, project: c.project, projectDir: c.projectDir, toolsDir: o.toolsDir ?? path.resolve(__dirname, '../../tools'), signal: c.signal, log: c.log });
    if (!attachmentTranscript(c.projectDir, ref)) throw new Error('remix: não foi possível transcrever as falas do vídeo original — sem elas o roteiro sairia sem diálogos. Verifique o Whisper nas configurações e rode de novo.');
  }
  const refDur = Number(c.project.refVideo?.durationSec) * remixPace(c.project);
  if (refDur > 0 && Math.abs((c.project.targetDurationSec || 0) - refDur) > Math.max(1, refDur * 0.03)) {
    c.log(`remix: duração alvo ${c.project.targetDurationSec || 0}s → ${Math.round(refDur)}s (${remixPace(c.project) === 1 ? 'a do original' : 'escolhida; planos do original na mesma proporção'})`);
    c.project.targetDurationSec = Math.round(refDur);
  }
}

/**
 * HQ → bíblia/cenários/objetos/plano FIÉIS à leitura: o Qwen3.5-4B leu certo as falas e a ordem dos quadros de "Love for
 * Grant", mas na bíblia deixou a Betty ruiva de cabelo curto loira de cabelo longo e deu ao Hal chapéu e cicatriz que não
 * existem — o H3 copiou tudo. Personagem, ambiente e objeto vêm só do que a leitura viu. Função pura.
 */
/** Falas de um plano de cenas (narration + line dos planos) ou de um roteiro (linhas "NOME: fala"). Função pura. */
export function speechLinesOf(kind: string, text: string): string[] {
  if (kind === 'scene_plan') {
    try {
      const j = JSON.parse(text) as unknown; const arr = Array.isArray(j) ? j : ((j as { scenes?: unknown[] })?.scenes ?? []);
      const out: string[] = [];
      for (const sc of arr as Array<{ narration?: string; shots?: Array<{ line?: string }> }>) {
        const shotLines = (sc.shots ?? []).map((x) => String(x.line ?? '').trim()).filter(Boolean);
        if (shotLines.length) out.push(...shotLines); else if (String(sc.narration ?? '').trim()) out.push(String(sc.narration));
      }
      return out;
    } catch { return []; }
  }
  return text.split(/\r?\n/).map((l) => /^\s*[-*]?\s*\**([A-ZÀ-Ú][\wÀ-ú .'-]{0,30})\**\s*:\s*(.+)$/.exec(l)?.[2]?.trim() ?? '').filter((l) => l.length > 3);
}

const EN_WORDS = new Set('the a an and you i is are was were to of in it that this what my your me he she we they not do don\'t i\'m it\'s have has with for on at be all but so if just can will would think want go'.split(' '));
const PT_WORDS = new Set('o a os as e você eu é são era foi de do da em que isso isto meu minha seu sua me ele ela nós eles não com para por um uma mas se só pode vai quer acho estou está tá tudo nada'.split(' '));
/** Fração das falas que parecem inglês (mais palavras comuns do inglês que do português). Função pura. */
export function englishShare(lines: string[]): number {
  if (!lines.length) return 0;
  let en = 0;
  for (const l of lines) {
    const w = l.toLowerCase().replace(/[^a-zà-ú' ]+/g, ' ').split(/\s+/).filter(Boolean);
    const e = w.filter((x) => EN_WORDS.has(x)).length, p = w.filter((x) => PT_WORDS.has(x)).length;
    if (e >= 2 && e > p * 1.5) en++;
  }
  return en / lines.length;
}

const HAIR = ['preto', 'castanho', 'ruivo', 'loiro', 'grisalho', 'branco', 'azul', 'rosa', 'verde', 'roxo', 'prateado'];
const PLACES = ['rua', 'prédio', 'casa', 'sala', 'escola', 'quarto', 'praia', 'floresta', 'cidade', 'cozinha', 'parque', 'cinema', 'loja', 'escritório', 'carro', 'ônibus', 'igreja', 'hospital', 'montanha', 'deserto', 'caverna', 'castelo', 'tribo', 'vila', 'campo', 'mar', 'rio', 'jardim', 'bar', 'restaurante', 'estação', 'trem', 'palácio', 'templo'];
const OLD_ERA = /pr[ée]-hist[óo]ri|idade da pedra|medieval|idade m[ée]dia|antig[ao] egito|tribo/i;
const MODERN_CUES = /uniforme escolar|pr[ée]dios?|carro|celular|telefone|televis|computador|[ôo]nibus|mochila|jornal|not[ií]cia/i;
const lc = (t: string) => t.toLowerCase();
/** Bíblia (assets.md) contra a leitura da HQ: cor de cabelo, lugares e época que os quadros não mostram. Função pura. */
/** Voz da seção "Vozes" contra o que a própria bíblia diz da pessoa ("X é um garoto", "X, a mãe"). Função pura. */
export function voiceGenderIssues(bible: string): string[] {
  const at = bible.search(/^#+\s*Vozes/im);
  if (at < 0) return [];
  const rest = bible.slice(at).split('\n').slice(1);
  const end = rest.findIndex((l) => /^#+\s/.test(l));
  const out: string[] = [];
  const MALE = /(?<!\p{L})(garoto|menino|rapaz|homem|pai|filho|irmão|avô|protagonista masculino|ele)(?!\p{L})/iu;
  const FEMALE = /(?<!\p{L})(garota|menina|moça|mulher|mãe|filha|irmã|avó|ela)(?!\p{L})/iu;
  for (const l of end < 0 ? rest : rest.slice(0, end)) {
    const m = /^\s*[-*]\s*\*\*([^*]+)\*\*\s*[:—–-]\s*(.+)$/.exec(l);
    if (!m) continue;
    const name = m[1]!.trim().replace(/:$/, ''), voice = m[2]!.toLowerCase();
    const vg = /\bfeminin|\bfemale/.test(voice) ? 'f' : /\bmasculin|\bmale/.test(voice) ? 'm' : '?';
    if (vg === '?') continue;
    const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    /* o que a bíblia diz da pessoa: "NOME é (o/um) …", "NOME, a/o …", "NOME (…)" — fora da seção de vozes */
    const about = [...bible.matchAll(new RegExp(`(?<!\\p{L})${esc}(?!\\p{L})\\**\\s*(?:é|era|,|\\()\\s*(?:o|a|um|uma|sua|seu)?\\s*([^.;\\n]{0,40})`, 'giu'))].map((x) => x[1]!).join(' | ');
    const g = MALE.test(about) && !FEMALE.test(about) ? 'm' : FEMALE.test(about) && !MALE.test(about) ? 'f' : '?';
    if (g !== '?' && g !== vg) out.push(`voz de ${name}: está "${vg === 'f' ? 'feminina' : 'masculina'}", mas a bíblia diz que ${name} é ${(g === 'm' ? MALE : FEMALE).exec(about)![1]} — a voz tem o gênero da pessoa (${g === 'm' ? 'masculina' : 'feminina'}), não do nome`);
  }
  return out;
}
export function hqBibleIssues(bible: string, reading: string, o: { people?: boolean; script?: string } = {}): string[] {
  const out: string[] = [];
  const rd = lc(reading);
  const readHair = new Set(HAIR.filter((h) => new RegExp(`cabelos?[^.;\\n]{0,30}\\b${h}|\\b${h}[^.;\\n]{0,12}cabel`).test(rd)));
  for (const m of bible.matchAll(/^\s*-\s*\*\*([^*]+)\*\*\s*:(.+)$/gm)) {
    const line = lc(m[2]!);
    const hm = /cabelos?\s+(?:\w+\s+){0,3}?(preto|castanho|ruivo|loiro|grisalho|branco|azul|rosa|verde|roxo|prateado)/.exec(line);
    if (hm && readHair.size && !readHair.has(hm[1]!)) out.push(`${m[1]!.trim()}: cabelo ${hm[1]} — nos quadros os cabelos são ${[...readHair].join('/')}`);
  }
  /* a correção do 4B apagou a seção de personagens inteira (só sobraram cenário e mochila): sem personagem não há retrato */
  const people = [...bible.matchAll(/^\s*-\s*\*\*([^*]+)\*\*\s*:(.+)$/gm)].filter((m) => /\b\d{1,2}\s*anos\b|cabel|olhos|pele|rosto/i.test(m[2]!));
  /* mangá: a leitura disse "menino", "menina", "criança" e o 4B fez adultos de 22–28 anos */
  const kids = [...new Set([...rd.matchAll(/\b(menin[oa]s?|garot[oa]s?|crian[çc]as?|beb[êe]s?)\b/g)].map((m) => m[1]!))];
  const ages = people.map((m) => Number(/\b(\d{1,2})\s*(?:anos|years)/i.exec(m[2]!)?.[1] ?? NaN)).filter((n) => Number.isFinite(n));
  if (kids.length && ages.length && Math.min(...ages) >= 16) out.push(`idade: os quadros mostram ${kids.join(', ')} — quem é criança na leitura tem idade de criança (até 14 anos); só adultos que a leitura chama de homem/mulher/mãe/pai são adultos`);
  /* ao contrário: tudo virou criança, até quem o roteiro chama de mãe/pai (o filho diz "Mãe..." a quem falou antes) */
  if (o.script && /\b(m[ãa]e|pai|mom|dad)\b/i.test(o.script) && ages.length && Math.max(...ages) <= 15) out.push('idade: o roteiro tem mãe/pai — quem é a mãe/pai (quem fala com o protagonista como mãe/pai, ou quem ele chama de "Mãe"/"Pai") é ADULTO (30–45 anos), mesmo que a leitura não diga a idade');
  if (o.people !== false && /personagens?\s*:/i.test(reading) && !people.length) out.push('faltou a seção "## Personagens fixos" com CADA personagem dos quadros (idade, rosto, cabelo, roupa) — não apague nenhuma seção');
  const sets = /##\s*Cen[áa]rios?[^\n]*\n([\s\S]*?)(?=\n##\s|$)/i.exec(bible)?.[1] ?? '';
  for (const m of sets.matchAll(/^\s*-\s*\*\*([^*]+)\*\*/gm)) {
    const name = lc(m[1]!);
    const bad = PLACES.filter((p) => new RegExp(`\\b${p}`).test(name) && !new RegExp(`\\b${p}`).test(rd));
    if (bad.length) out.push(`cenário "${m[1]!.trim()}" não aparece nos quadros (${bad.join(', ')})`);
  }
  /* mangá: o 4B chamou o menino de "Sakura" e o 8B, pelo nome, deu voz "feminina, 12 anos" ao garoto da HQ */
  out.push(...voiceGenderIssues(bible));
  const era = /##\s*[ÉE]poca[^\n]*\n([^\n]+(?:\n(?!##)[^\n]+)*)/i.exec(bible)?.[1] ?? '';
  if (OLD_ERA.test(era) && MODERN_CUES.test(rd)) out.push(`época "${era.trim().slice(0, 60)}" contradiz os quadros (${MODERN_CUES.exec(rd)![0]}) — é atual`);
  return out;
}
/** Quem fala no roteiro/plano contra a LEITURA: cada rótulo da leitura ("garoto", "mãe") vira um nome (o mais usado); fala
 *  dada a outro nome, ou voz de aparelho (TV/rádio) dada a alguém do elenco, é erro. O 4B deu a notícia da TV ao menino e
 *  "Você tinha razão" à mãe, com a leitura certa na mão. Função pura. */
const READING_KEY = /^(painel|enquadramento|personagens|cen[áa]rio|a[çc][ãa]o|falas|p\d+|p[áa]gina)$/i;
/** o 4B, pedido a corrigir o roteiro com a leitura junto, gravou a LEITURA no lugar do roteiro. Função pura. */
export function looksLikeReading(t: string): boolean {
  return (t.match(/^\s*(ENQUADRAMENTO|PERSONAGENS|CEN[ÁA]RIO|A[ÇC][ÃA]O)\s*:/gim) ?? []).length >= 2;
}
/** linhas "NOME: fala" do roteiro (aspas tiradas). Função pura. */
export function scriptLines(md: string): Array<{ who: string; text: string }> {
  return md.split(/\r?\n/).map((l) => /^\s*\**([A-ZÀ-Ú][\wÀ-ú .'()-]{0,30}?)\**\s*:\s*\**\s*"?(.+?)"?\s*$/.exec(l)).filter((m): m is RegExpExecArray => !!m).map((m) => ({ who: m[1]!.replace(/\(.*?\)/g, '').trim(), text: m[2]!.trim() }))
    /* linhas de LEITURA ("PERSONAGENS: garoto…") não são falas */
    .filter((l) => !READING_KEY.test(l.who));
}
export function speakerIssues(lines: Array<{ who: string; text: string }>, reading: string): string[] {
  const words = (t: string) => lc(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]+/g, ' ').split(/\s+/).filter((w) => w.length > 2);
  const rd: Array<{ label: string; device: boolean; w: string[]; text: string }> = [];
  for (const m of reading.matchAll(/(?:^|[\n;/]|FALAS:)\s*-?\s*([^\n"—–;/]{2,60}?)\s*[—–]\s*"([^"]{3,300})"/g)) {
    const raw = lc(m[1]!).replace(/^falas:\s*/, '');
    const device = /aparelho|\btv\b|televis|r[áa]dio|telefone|locutor|notici/.test(raw);
    const label = raw.replace(/\(.*?\)/g, '').trim();
    const w = words(m[2]!);
    if (w.length && !/^nenhum/.test(label)) rd.push({ label, device, w, text: m[2]!.trim() });
  }
  if (!rd.length) return [];
  const match = (t: string) => { const w = new Set(words(t)); let best: typeof rd[number] | undefined, sc = 0;
    for (const r of rd) { const s = r.w.filter((x) => w.has(x)).length / r.w.length; if (s > sc) { sc = s; best = r; } } return sc >= 0.6 ? best : undefined; };
  /* "HARUTO (Pensamento)" é o HARUTO */
  const up = (w: string) => w.replace(/\(.*?\)/g, '').trim().toUpperCase();
  const pairs = lines.map((l) => ({ ...l, r: match(l.text) })).filter((p) => p.r && p.who.trim());
  const votes = new Map<string, Map<string, number>>();
  for (const p of pairs) if (!p.r!.device && !/fora do quadro/.test(p.r!.label)) { const v = votes.get(p.r!.label) ?? new Map(); v.set(up(p.who), (v.get(up(p.who)) ?? 0) + 1); votes.set(p.r!.label, v); }
  const name = new Map([...votes].map(([k, v]) => [k, [...v].sort((a, b) => b[1] - a[1])[0]![0]] as const));
  const cast = new Set(name.values());
  const out: string[] = [];
  for (const p of pairs) {
    const who = up(p.who), r = p.r!;
    if (r.device && cast.has(who)) out.push(`"${r.text.slice(0, 50)}" é voz de aparelho (TV/rádio) fora do quadro, não de ${who} — quem fala é um LOCUTOR fora do quadro (offscreen)`);
    else if (!r.device && name.has(r.label) && name.get(r.label) !== who) out.push(`"${r.text.slice(0, 50)}" é fala de ${r.label} (= ${name.get(r.label)}) na leitura, não de ${who}`);
  }
  return [...new Set(out)].slice(0, 6);
}
/** Falas e legendas da LEITURA da HQ que o roteiro deixou de fora (o Qwen4 leu tudo certo e o roteiro cortou "Por isso você
 *  precisa fazer boas ações", o centro da página, para caber nos 40 s). Compara palavras de conteúdo (>3 letras, sem acento);
 *  fala presente = metade delas no texto. Interjeição e reticências não contam. Função pura. */
export function hqMissingLines(text: string, reading: string): string[] {
  const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]+/g, ' ').split(/\s+/).filter((w) => w.length > 3);
  const stem = (w: string) => w.slice(0, 5);
  const have = new Set(norm(text).map(stem));
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of reading.matchAll(/[—–-]\s*"([^"\n]{3,300})"/g)) {
    const line = m[1]!.trim();
    const w = [...new Set(norm(line))];
    if (w.length < 2) continue;
    const k = w.join(' ');
    if (seen.has(k)) continue;
    seen.add(k);
    if (w.filter((x) => have.has(stem(x))).length / w.length < 0.5) out.push(line);
  }
  return out;
}
/** PLANO DA LUTA conferido (Tifa × Lara, 31/12: a skill pedia 3 combinações de ~3,3 s com os dois lutadores e o plano saiu com
    cenas de 8 s, 1 ou 2 planos e muito "One person in frame" — clipes parados ou com a adversária inventada). Função pura. */
export function fightPlanIssues(plan: string, names: string[], targetSec = 0): string[] {
  let arr: Array<{ id?: string; fight?: string; finisher?: boolean; durationSec?: number; shots?: Array<{ action?: string; camera?: string; line?: string }> }> = [];
  try { const j = JSON.parse(plan) as unknown; arr = (Array.isArray(j) ? j : ((j as { scenes?: unknown[] }).scenes ?? [])) as typeof arr; } catch { return []; }
  const N = names.map((n) => n.trim().toUpperCase()).filter(Boolean);
  const out: string[] = [];
  const noKind = arr.filter((sc) => !['dialogo', 'mao-livre', 'armas', 'gun-fu', 'poderes'].includes(String(sc.fight ?? ''))).map((sc) => sc.id ?? '?');
  if (noKind.length) out.push(`cenas sem o campo fight (dialogo | mao-livre | armas | gun-fu | poderes): ${noKind.slice(0, 12).join(', ')}${noKind.length > 12 ? '…' : ''} — é OBRIGATÓRIO em todas`);
  const fights = arr.filter((sc) => sc.fight && sc.fight !== 'dialogo');
  const total = arr.reduce((t, sc) => t + Number(sc.durationSec ?? 0), 0);
  if (total > 0 && fights.reduce((t, sc) => t + Number(sc.durationSec ?? 0), 0) < total * 0.5) out.push('menos da metade da duração é luta — pelo menos 60% do filme é luta');
  /* DURAÇÃO PEDIDA (luta de anime 15 s, 02/01): o roteiro fez 5 cenas de 3 s, a correção esticou cada uma para 10 s e o filme
     saiu com 50 s. Com duração pedida, o número de cenas cabe nela: floor(alvo/10) cenas de luta (a última é o golpe final, até 15 s). */
  if (targetSec > 0 && total > targetSec * 1.2 + 2) {
    const n = Math.max(1, Math.floor(targetSec / 10));
    out.push(`o filme tem ${Math.round(total)} s mas o pedido é ${targetSec} s — faça só ${n} cena(s) no total (${n === 1 ? `uma cena de luta de ${Math.min(15, targetSec)} s, que é o golpe final` : `${n} cenas de luta de ~${Math.round(targetSec / n)} s, a última é o golpe final`}); junte as ações das cenas que sobram nos shots`);
  }
  for (const sc of arr) {
    if (!sc.fight || sc.fight === 'dialogo') continue;
    const id = sc.id ?? '?'; const shots = sc.shots ?? [];
    if (Number(sc.durationSec ?? 0) < Math.min(9.5, targetSec > 0 ? targetSec - 0.5 : 9.5)) out.push(`${id}: cena de luta com ${sc.durationSec ?? '?'} s — faça 10 s (o golpe final até 15 s)`);
    if (shots.length < 3) out.push(`${id}: cena de luta com ${shots.length} plano(s) — faça EXATAMENTE 3 shots de ~3,3 s, cada um uma combinação de 3 a 5 movimentos`);
    shots.forEach((x, i) => {
      const act = String(x.action ?? '');
      const who = N.filter((n) => act.toUpperCase().includes(n));
      if (/one person in frame/i.test(act) || (N.length >= 2 && who.length < 2)) out.push(`${id} shot ${i + 1}: só um lutador no plano — os DOIS lutadores em quadro trocando golpes (ataque → defesa → contra-ataque)`);
      else if (act.split(/\s+/).length < 18) out.push(`${id} shot ${i + 1}: ação curta demais — narre a combinação golpe a golpe (quem ataca, onde pega, como o outro responde, por que vem o próximo)`);
      if (/\b(static|slow|locked[- ]off|small amplitude)\b/i.test(String(x.camera ?? ''))) out.push(`${id} shot ${i + 1}: câmera parada ou lenta ("${x.camera}") — use câmera dinâmica`);
      if (String(x.line ?? '').split(/\s+/).filter(Boolean).length > 6) out.push(`${id} shot ${i + 1}: fala com mais de 6 palavras na luta — encurte ou leve para uma cena de diálogo`);
    });
  }
  return out;
}
/** Plano de cenas contra o roteiro: falas cobertas, planos vazios e número de cenas para a duração. Função pura. */
export function hqPlanIssues(plan: string, script: string, targetSec: number, reading = ''): string[] {
  let arr: Array<{ id?: string; narration?: string; shots?: Array<{ line?: string; action?: string; speaker?: string }> }> = [];
  try { const j = JSON.parse(plan) as unknown; arr = (Array.isArray(j) ? j : ((j as { scenes?: unknown[] }).scenes ?? [])) as typeof arr; } catch { return []; }
  const out: string[] = [];
  const minScenes = Math.max(2, Math.round(targetSec / 10));
  if (arr.length < minScenes) out.push(`só ${arr.length} cena(s) para ${targetSec} s — faça pelo menos ${minScenes}, uma por quadro/fala importante`);
  const empty = arr.flatMap((sc) => (sc.shots ?? []).filter((x) => !String(x.line ?? '').trim() && !String(x.action ?? '').trim()).map(() => sc.id));
  const mute = arr.flatMap((sc) => (sc.shots ?? []).filter((x) => String(x.line ?? '').trim() && !String(x.speaker ?? '').trim()).map(() => sc.id));
  if (mute.length) out.push(`fala sem "speaker" em ${[...new Set(mute)].join(', ')} — diga QUEM fala, com o nome da bíblia/roteiro`);
  /* o 4B pôs todas as falas em "narration" com speaker NARRATOR e deixou os planos sem fala: o H3 não sabe quem fala */
  const scriptHasCast = /^\s*\**(?!NARRADOR|NARRATOR)[A-ZÀ-Ú][\wÀ-ú .'-]{0,30}\**\s*:/m.test(script);
  const noShotLines = arr.filter((sc) => !(sc.shots ?? []).some((x) => String(x.line ?? '').trim())).length;
  if (scriptHasCast && noShotLines > arr.length / 2) out.push(`${noShotLines} de ${arr.length} cenas sem fala nos planos — cada fala do roteiro vai em shots[].line com shots[].speaker = quem fala (não em "narration"/NARRATOR)`);
  /* o 4B repetiu a mesma cena (s03 = s04, mesmas falas) */
  const sig = arr.map((sc) => (sc.shots ?? []).map((x) => String(x.line ?? '').trim().toLowerCase()).filter(Boolean).join('|'));
  const dup = sig.map((g, i) => (g && sig.indexOf(g) < i ? arr[i]!.id : undefined)).filter(Boolean);
  if (dup.length) out.push(`cena(s) repetida(s) com as mesmas falas: ${dup.join(', ')} — cada fala do roteiro aparece UMA vez`);
  if (empty.length) out.push(`plano(s) vazio(s) em ${[...new Set(empty)].join(', ')} — todo plano tem ação (e fala, se alguém fala)`);
  const norm = (t: string) => lc(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]+/g, ' ').split(/\s+/).filter((w) => w.length > 2);
  const said = norm(arr.map((sc) => [sc.narration ?? '', ...(sc.shots ?? []).map((x) => x.line ?? '')].join(' ')).join(' '));
  const saidSet = new Set(said);
  /* "MÉDIO: menino triste…" e "CLOSE: …" no roteiro são indicação de plano, não fala */
  const FRAMING = /^(m[ée]dio|close|close-up|plano|geral|detalhe|aberto|americano|pov|insert|corte|transi[çc][ãa]o|cena|p\d+|painel|quadro|nota|obs|enquadramento|personagens|cen[áa]rio|a[çc][ãa]o|falas|formato|dura[çc][ãa]o|idioma|estilo|gancho|total|ritmo|t[íi]tulo|texto|chamada|cta|visual|tela)\b/i;
  const lines = script.split(/\r?\n/).map((l) => /^\s*\**([A-ZÀ-Ú][\wÀ-ú .'-]{0,30})\**\s*:\s*(.+)$/.exec(l)).filter(Boolean).map((m) => ({ who: m![1]!.trim(), text: m![2]!.trim() })).filter((l) => !FRAMING.test(l.who) && !/^\*\*/.test(l.text));   // "**Formato:** 9:16": cabeçalho, não fala
  const missing = lines.filter((l) => { const w = norm(l.text); return w.length >= 2 && w.filter((x) => saidSet.has(x)).length / w.length < 0.5; });
  if (reading) out.push(...speakerIssues(arr.flatMap((sc) => (sc.shots ?? []).map((x) => ({ who: String(x.speaker ?? ''), text: String(x.line ?? '') }))), reading));
  if (missing.length) out.push(`falas do roteiro que não estão no plano: ${missing.slice(0, 4).map((l) => `${l.who}: "${l.text.slice(0, 50)}"`).join('; ')}`);
  return out;
}

/** Arquivos de texto do projeto citados no pedido (caminho absoluto dentro do projeto ou relativo), por extenso. Função pura (lê disco). */
/* exclude: o arquivo de SAÍDA da etapa (o review.json da rodada anterior ia junto e o 4B copiava a revisão velha, ignorando
   os quadros e os avisos novos) e o que já vai no pedido por outro caminho (a leitura da HQ) */
export function inlineProjectFiles(prompt: string, projectDir: string, max = 40_000, exclude: string[] = []): string {
  const seen = new Set<string>(exclude.map((f) => path.resolve(f).toLowerCase())); const parts: string[] = []; let total = 0;
  const root = path.resolve(projectDir).toLowerCase();
  for (const m of prompt.matchAll(/(?:[A-Za-z]:[\\/])?[\w\\/ .()~-]*?[\w-]+\.(?:md|txt|json)\b/g)) {
    const raw = m[0].trim();
    /* caminho com espaços ("CLAUDE FILMFORGE") vem inteiro; ". Use assets/assets.md" vale pelo último pedaço */
    const tail = raw.split(/\s+/).pop() ?? raw;
    for (const cand of [raw, path.join(projectDir, raw), path.join(projectDir, tail)]) {
      const abs = path.resolve(cand);
      if (!abs.toLowerCase().startsWith(root) || seen.has(abs.toLowerCase())) continue;
      try {
        if (!fs.statSync(abs).isFile()) continue;
        const body = fs.readFileSync(abs, 'utf8');
        if (total + body.length > max) continue;
        seen.add(abs.toLowerCase()); total += body.length;
        parts.push(`===== ${path.relative(projectDir, abs).split(path.sep).join('/')} =====\n${body.trim()}`);
        break;
      } catch { /* não existe */ }
    }
  }
  return parts.length ? `\n\nCONTEÚDO DOS ARQUIVOS CITADOS (você não tem ferramentas de leitura — use este texto):\n${parts.join('\n\n')}\n` : '';
}

/**
 * Correção com ferramentas: o stdout só vira o arquivo quando o modelo NÃO gravou o arquivo nesta rodada e o texto não é o
 * recado dele ("Arquivo assets.md atualizado com sucesso. Correções aplicadas: …" apagou a bíblia do mangá).
 */
export function stdoutIsContent(stdout: string, file: string, since: number): boolean {
  try { if (fs.statSync(file).mtimeMs >= since - 500) return false; } catch { /* não existe: vale o stdout */ }
  return !/^\s*\**\s*(o\s+)?(arquivo|file)\b[^\n]{0,200}(gravad|criad|salv|atualizad|written|saved|created|updated)/i.test(stdout);
}

export function hqFidelityRule(kind: string): string {
  /* o pedido do usuário no prompt do projeto (ex.: "personagens japoneses" num mangá) vale por cima da leitura: com "vence
     qualquer outra regra" o 4B tratava a origem pedida como traço inventado */
  const base = 'FIDELIDADE À HQ (vence qualquer outra regra, MENOS os pedidos explícitos da "Ideia" do projeto — origem/etnia dos personagens, estilo, época, troca de elenco —, que valem por cima da leitura; o que a Ideia não pede vem da leitura): ';
  if (kind === 'asset_design') return `\n${base}cada personagem, cenário e objeto da bíblia vem SÓ do que a LEITURA acima descreve. PERSONAGENS: cor e comprimento do cabelo, penteado, cor e tipo da roupa, idade aparente e gênero exatamente como lidos (ruiva de cabelo curto continua ruiva de cabelo curto); NÃO acrescente cicatriz, tatuagem, chapéu, óculos, joia, barba ou qualquer traço que a leitura não citou. AMBIENTES: só os lugares que aparecem nos quadros, com a luz, as cores e os elementos que as linhas CENÁRIO da leitura descrevem, nada de cômodos ou locais inventados; nome do cenário = o lugar lido (ex.: "Rua com prédios ao entardecer"), nunca "Lugar 1". OBJETOS: só os que a leitura cita. ÉPOCA: a que a roupa e os cenários lidos indicam. Quando a leitura não disser um detalhe, deixe simples e neutro (ex.: "roupa escura lisa"), nunca invente um marcante.\n`;
  if (kind === 'scene_plan' || kind === 'script') return `\n${base}personagens, roupas, lugares e objetos de cada cena são os da LEITURA e da bíblia — nada de acessórios, cenários ou objetos que os quadros não mostram. As FALAS vão no idioma do projeto: o texto dos balões é TRADUZIDO (nunca copiado em outra língua). TODA fala e legenda da LEITURA entra no vídeo, na ordem da leitura (o gancho pode adiantar uma delas): pode encurtar, juntar ou passar uma legenda de narração para a fala de um personagem, mas não corte nenhuma — para caber na duração, encurte as falas em vez de tirá-las.\n`;
  return '';
}

const harnessExec = (o: ExecutorOptions): Executor => async (c) => {
  const stepT0 = Date.now();   // orçamento de tempo das rodadas de revisão (não podem estourar o prazo da etapa)
  /* remix sem o vídeo original medido: para aqui (antes o modelo escrevia "medição ausente" e inventava uma história) */
  if (c.step.kind === 'script' || c.step.kind === 'scene_plan') { const miss = remixReferenceMissing(c.project); if (miss) throw new Error(miss); }
  /* bíblia nova: os itens que a bíblia anterior deste projeto criou não entram como referência (senão o erro se repete) */
  if (c.step.kind === 'asset_design' && /bible|biblia|bíblia/i.test(c.step.id)) {
    const n = libChars.dropBibleItems(c.settings, c.project);
    if (n) c.log(`bíblia refeita: ${n} referência(s) da bíblia anterior saíram do projeto (continuam na biblioteca)`);
  }
  const b = c.binding as HarnessBinding;
  // obreiro com harness/modelo próprios assume o executor principal da etapa
  const w = workersFor(c.project, c.step).find((x) => x.harness && x.harness !== 'auto');
  const isPrimary = JSON.stringify(c.step.bindings[0]) === JSON.stringify(b);
  const eff: HarnessBinding = w && isPrimary ? { ...b, harness: w.harness!, model: w.model || b.model, effort: w.effort ?? b.effort } : b;
  if (eff !== b) c.log(`obreiro "${w!.name}" → ${eff.harness}${eff.model ? '/' + eff.model : ''}${eff.effort ? '@' + eff.effort : ''}`);
  const { id, cfg, model } = await resolveHarness(c.settings, eff, c.project.route?.harnessFallback);
  const effort = eff.effort ?? cfg.effort;
  // deixa explícito no log qual harness/modelo da rota está sendo usado (essencial para auditar)
  c.log(`provedor da rota: ${b.harness}${b.model ? '/' + b.model : ''}${effort ? '@' + effort : ''} → ${id}${model ? '/' + model : (cfg.defaultModel ? `/${cfg.defaultModel} (padrão)` : '/(padrão do harness)')}`);
  const file = primaryFileFor(c);
  ensureDir(file);
  /* REMIX: análise do original em janelas de 15 s (quadros, luz, movimento, áudio) antes do roteiro/plano de cenas */
  if ((c.step.kind === 'script' || c.step.kind === 'scene_plan') && /remix/i.test(c.project.skillId ?? '') && c.project.refVideo?.file && Number(c.project.refVideo.durationSec) > 0) {
    await ensureRemixSpeechAndLength(c, o);
    await ensureRemixAnalysis(c, { cfg, model, effort, env: id === 'antigravity' ? agyEnvForProject(c.settings, c.project) : undefined });
  }
  if (c.step.kind === 'free' && isHttpHarness(cfg) && o.renderHtml) {
    const fdur = Math.round(Math.min(180, Math.max(2, c.project.targetDurationSec || 15)) * 100) / 100;
    /* modelo local: vídeo em planos de 3–4 s (uma ação simples por página), juntados pelo app */
    const r = shotsWanted(id, fdur) ? await freeInShots(c, o, { id, cfg, model, effort }, file, fdur) : await freeViaHtml(c, o, { id, cfg, model, effort }, file);
    await freeAudio(c);
    return r;
  }
  /* Podcast 16:9: o app monta a cena com PiP deterministicamente — o LLM era
     inconsistente (às vezes gerava HTML sem a PiP). Fundo = imagem do Flow com
     zoom lento; vídeo original em PiP no canto do projeto; TELA_CHEIA nas cenas
     marcadas. Só usa o template quando a skill é podcast-16-9. */
  if (c.step.kind === 'code_scene' && c.project.skill?.id === 'podcast-16-9' && /\.(html?)$/i.test(file)) {
    /* "TELA_CHEIA 10-25s" no plano é a DURAÇÃO desejada, não um instante dentro da cena (cenas têm 6-12 s:
       ler como início 10 s fazia a tela cheia nunca aparecer). A cena marcada inteira vai a tela cheia;
       vizinhas marcadas emendam. Sem marca, o app escolhe o momento de maior curiosidade/tensão da fala. */
    const scenes = c.project.scenes;
    const full = fullscreenScenes(scenes);
    const i = scenes.findIndex((x) => x.id === c.scene?.id);
    const dur = Number(c.scene?.durationSec) || Number(c.project.targetDurationSec) || 8;
    const isFull = !!c.scene && full.has(c.scene.id);
    const videoStart = c.scene ? podcastOffsets(scenes).get(c.scene.id) ?? 0 : 0;
    const corner = /inferior\s+esquerdo|inferior esquerda/i.test(c.project.idea) ? 'bl'
      : /inferior\s+direit/i.test(c.project.idea) ? 'br'
      : /superior\s+esquerd/i.test(c.project.idea) ? 'tl'
      : /superior\s+direit/i.test(c.project.idea) ? 'tr' : 'bl';
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, podcastPipScene({
      duration: dur, videoStart,
      fps: 30, aspect: c.project.aspect === '9:16' ? '9:16' : '16:9',
      pipCorner: corner,
      fullscreen: isFull ? fullscreenWindow(dur, i > 0 && full.has(scenes[i - 1]!.id), i >= 0 && i < scenes.length - 1 && full.has(scenes[i + 1]!.id)) : undefined,
    }));
    c.log(`podcast-16-9: cena PiP montada pelo app (trecho a partir de ${videoStart.toFixed(2)} s${isFull ? ', TELA CHEIA — momento de tensão' : ''})`);
    /* renderiza o HTML em clips/code.mp4: sem isto a montagem caía no frame.png do Flow e a PiP sumia do vídeo final */
    return finishRendered(c, o, file);
  }
  /* REMIX (curto ou longo): o app calcula os planos-alvo (cortes medidos; < 2 s juntam, > 10 s dividem), junta as falas
     e um quadro de cada plano e pede o plano de cenas — em BLOCOS de ~2,5 min quando o vídeo é longo (retomável) */
  if (c.step.kind === 'scene_plan' && /remix/i.test(c.project.skillId ?? '') && c.project.refVideo?.file && Number(c.project.refVideo.durationSec) > 0) {
    ensureCutTimes(c.project);
    const targets = remixTargets(c.project.refVideo.edit, Number(c.project.refVideo.durationSec));
    if (targets.length) {
      const { words, txt } = remixWords(c.project, c.projectDir);
      const frames = await targetFrames(c.settings.ffmpeg, c.project.refVideo.file, targets, c.signal);
      /* MAPA DE PLANOS: os cortes do original dentro de cada cena + um quadro de cada plano (reels cortam a cada 1–2 s) */
      const inner = new Map<number, { shots: InnerShot[]; frames: string[] }>();
      for (const t of targets) { const sh = innerShots(c.project.refVideo.edit, t); inner.set(t.n, { shots: sh, frames: await innerFrames(c.settings.ffmpeg, c.project.refVideo.file, t, sh, c.signal) }); }
      const nInner = [...inner.values()].reduce((n, v) => n + v.shots.length, 0);
      if (nInner > targets.length) c.log(`remix: mapa de planos — ${nInner} planos do original em ${targets.length} cenas (cortes curtos viram planos dentro da cena)`);
      const blocks = targets.length > REMIX_SINGLE_PASS_MAX ? remixBlocks(targets) : [targets];
      const pad = targets.length > 99 ? 3 : 2;
      const sid = (n: number) => `s${String(n).padStart(pad, '0')}`;
      c.log(`remix: ${targets.length} planos-alvo (${words.length ? `${words.length} palavras transcritas` : 'sem transcrição'})${blocks.length > 1 ? ` em ${blocks.length} blocos de ~2,5 min` : ''}`);
      const env2 = id === 'antigravity' ? agyEnvForProject(c.settings, c.project) : undefined;
      const base = buildPromptMarked(c);
      const all: unknown[] = [];
      const readPart = (f: string, n: number): unknown[] | undefined => { try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); return Array.isArray(j) && j.length === n ? j : undefined; } catch { return undefined; } };
      for (const [bi, blk] of blocks.entries()) {
        const part = blocks.length > 1 ? path.join(c.projectDir, 'remix-parts', `scenes.part-${String(bi + 1).padStart(2, '0')}.json`) : file;
        ensureDir(part);
        const done = blocks.length > 1 ? readPart(part, blk.length) : undefined;
        if (done) { all.push(...done); c.log(`remix: bloco ${bi + 1}/${blocks.length} já pronto (${blk.length} cenas)`); continue; }
        const from = sid(blk[0]!.n), to = sid(blk[blk.length - 1]!.n);
        const prev = blocks.length > 1 && bi > 0 ? path.join(c.projectDir, 'remix-parts', `scenes.part-${String(bi).padStart(2, '0')}.json`) : '';
        const prompt = base + `\n\nPLANOS-ALVO DO ORIGINAL${blocks.length > 1 ? ` — BLOCO ${bi + 1} de ${blocks.length}` : ''} (o app já juntou planos com menos de 2 s e dividiu os com mais de 10 s). UMA cena por linha, NA MESMA ORDEM, "durationSec" EXATAMENTE o indicado e ids ${from} a ${to}. As falas de cada linha são as do original NAQUELE trecho (use-as conforme o MODO DO REMIX); olhe o quadro de cada plano para o enquadramento e a ação. Cada linha traz também a LUZ e o MOVIMENTO medidos naquele plano e a janela (Jnn) da ANÁLISE DO ORIGINAL: siga a análise e a SEMELHANÇA pedida para enquadramento, ângulo, câmera, luz (em "setting", em inglês) e som ("soundscape"). MAPA DE PLANOS (a FORMA do original é copiada em qualquer modo de remix): quando a linha traz PLANOS DO ORIGINAL, a cena tem EXATAMENTE esse número de shots, na mesma ordem, com shots[].t = o início indicado; sem essa lista, 1 shot (2 só se houver fala e reação). Cada shot copia do SEU quadro do original o enquadramento ("framing"), o ângulo e o movimento de câmera ("camera"), a luz (direção, dureza, cor — no "action" ou no "setting") e quem está em quadro e onde; muda só o que o MODO DO REMIX manda mudar (personagens, história, falas).\n${targetsText(blk, words, frames, readAnalysis(c.project.refVideo.file), inner)}\n\n` +
          `Grave ${path.relative(c.projectDir, part).split(path.sep).join('/')} com um array JSON de EXATAMENTE ${blk.length} cenas (${from} a ${to}).` +
          (txt ? ` Transcrição completa do original: ${txt}.` : '') +
          (prev ? ` O bloco anterior está em ${path.relative(c.projectDir, prev).split(path.sep).join('/')}: mantenha o mesmo elenco, figurino, cenários e a continuidade.` : '');
        let got: unknown[] | undefined;
        for (let attempt = 1; attempt <= 2 && !got; attempt++) {
          if (c.signal.aborted) throw new Error('cancelado');
          c.log(`remix: plano de cenas — ${blocks.length > 1 ? `bloco ${bi + 1}/${blocks.length}, ` : ''}${blk.length} cenas${attempt > 1 ? ' (nova tentativa)' : ''}`);
          const res = await runHarness(cfg, { cwd: c.projectDir, prompt: prompt + (attempt > 1 ? `\nATENÇÃO: a tentativa anterior não gravou exatamente ${blk.length} cenas válidas.` : ''), model, effort, signal: c.signal, onLine: c.log,
            timeoutSec: Math.max(900, stepTimeoutSec(c.step, c.project.targetDurationSec) + 30), env: env2, tools: { roots: [c.projectDir], allowShell: true } });
          if (!readPart(part, blk.length) && res.stdout.trim()) { try { const j = JSON.parse(prov.stripFences(res.stdout).trim()); if (Array.isArray(j)) fs.writeFileSync(part, JSON.stringify(j, null, 2)); } catch { /* sem JSON no stdout */ } }
          got = readPart(part, blk.length);
        }
        if (!got) throw new Error(`remix: o plano de cenas ${blocks.length > 1 ? `do bloco ${bi + 1} ` : ''}não veio com ${blk.length} cenas`);
        all.push(...got);
      }
      if (blocks.length > 1) {
        /* ids e durações na ordem dos planos-alvo (o app garante o ritmo) */
        const scenes = all.map((s, i) => ({ ...(s as Record<string, unknown>), id: sid(targets[i]!.n), durationSec: Math.round(targets[i]!.dur * remixPace(c.project) * 100) / 100 }));
        fs.writeFileSync(file, JSON.stringify(scenes, null, 2));
        c.log(`remix: ${scenes.length} cenas em ${blocks.length} blocos juntadas em ${path.basename(file)}`);
      }
      /* confere o plano contra o MAPA DE PLANOS: durações e instantes dos cortes o app acerta sozinho; número de planos
         errado volta ao modelo (uma rodada) */
      for (let round = 0; round <= 1; round++) {
        let arr: Array<Record<string, unknown>> = [];
        try { const j = JSON.parse(fs.readFileSync(file, 'utf8')) as unknown; arr = (Array.isArray(j) ? j : ((j as { scenes?: unknown[] }).scenes ?? [])) as typeof arr; } catch { break; }
        if (arr.length !== targets.length) break;
        const m = snapToShotMap(arr, targets, c.project.refVideo.edit, remixPace(c.project));
        fs.writeFileSync(file, JSON.stringify(m.scenes, null, 2));
        if (m.snapped) c.log(`remix: mapa de planos — ${m.snapped} corte(s) ajustado(s) para o instante do original`);
        if (!m.issues.length) { c.log('remix: mapa de planos conferido ✓ (mesmos planos e cortes do original)'); break; }
        c.log(`⚠ remix: plano fora do mapa de planos: ${m.issues.join(' · ')}`);
        if (round === 1 || targets.length > REMIX_SINGLE_PASS_MAX || c.signal.aborted) break;
        const rel = path.relative(c.projectDir, file).split(path.sep).join('/');
        await runHarness(cfg, { cwd: c.projectDir, prompt: `O plano de cenas em ${rel} NÃO segue o MAPA DE PLANOS do vídeo original. Problemas:\n- ${m.issues.join('\n- ')}\n\nReescreva ${rel} INTEIRO (mesmas cenas, ids, durações, falas e elenco), corrigindo só os planos: em cada cena, um shot por plano do original listado abaixo, na ordem, shots[].t = o início, enquadramento e câmera copiados do quadro de cada plano.\n${targetsText(targets, words, frames, readAnalysis(c.project.refVideo.file), inner)}`,
          model, effort, signal: c.signal, onLine: c.log, timeoutSec: Math.max(900, stepTimeoutSec(c.step, c.project.targetDurationSec) + 30), env: env2, tools: { roots: [c.projectDir], allowShell: true } });
      }
      /* QUEM ESTÁ EM QUADRO: o plano punha em quadro QUEM FALA a fala nova, não quem o original mostra (remix do Natal:
         close do homem "Medicine?" virou close da HELENA). Uma leitura dos quadros do original diz quem do elenco ocupa
         cada plano; divergência volta ao modelo (uma rodada) e fala de quem não está em quadro vira voz em off. */
      /* até ~2 min de original (120 planos): a leitura cabe numa chamada; vídeo mais longo segue sem a conferência */
      if (targets.length <= REMIX_ONSCREEN_MAX && !c.signal.aborted) {
        const rel = (x: string) => path.relative(c.projectDir, x).split(path.sep).join('/');
        const list = targets.flatMap((t, i) => { const fr = inner.get(t.n)?.frames ?? []; const fs2 = fr.length ? fr : [frames[i]!].filter(Boolean); return fs2.map((x, k) => `${sid(t.n)} plano ${k + 1} → ${rel(x)}`); });
        const whoFile = path.join(c.projectDir, 'reference', 'quem-em-quadro.json');
        const readArr = () => { try { const j = JSON.parse(fs.readFileSync(file, 'utf8')) as unknown; return (Array.isArray(j) ? j : ((j as { scenes?: unknown[] }).scenes ?? [])) as Array<Record<string, unknown>>; } catch { return [] as Array<Record<string, unknown>>; } };
        const speakers = readArr().flatMap((sc) => [sc['speaker'], ...((sc['shots'] as Array<Record<string, unknown>> | undefined) ?? []).map((x) => x['speaker'])]).filter((x): x is string => typeof x === 'string' && !!x.trim() && !/^narra/i.test(x));
        /* só pessoas: cenário/objeto da biblioteca ("LUVA DE TRICO BEGE") contava como gente a mais em quadro */
        const people = { ...c.project, characters: (c.project.characters ?? []).filter((x) => !x.entity || x.entity === 'character') };
        const cast = [...new Set([...storyCast(people as never), ...speakers].map((x) => x.trim().toUpperCase()))];
        if (list.length && cast.length) {
          try { fs.rmSync(whoFile, { force: true }); } catch { /* */ }
          await runHarness(cfg, { cwd: c.projectDir, prompt: `Olhe cada QUADRO do vídeo ORIGINAL abaixo (um por plano) e diga quem do ELENCO DO REMIX ocupa o lugar da(s) pessoa(s) que aparece(m) nele — o MESMO PAPEL na história (quem é o segurança, a vendedora, o filho…), pela análise e pela transcrição do original. Elenco do remix: ${cast.join(', ')}. Figurantes, multidão desfocada, mãos sem rosto identificável ou objeto em close → [].\nQuadros:\n${list.join('\n')}\n\nGrave ${rel(whoFile)} com um array JSON: [{"scene":"s01","shot":1,"original":"quem aparece no original, em poucas palavras","expect":["NOME DO ELENCO"]}] — um item por quadro, na ordem. Não olhe o plano de cenas: só os quadros.`,
            model, effort, signal: c.signal, onLine: c.log, timeoutSec: 900, env: env2, tools: { roots: [c.projectDir], allowShell: true } });
          let rows: OnScreenRow[] = [];
          try { const j = JSON.parse(fs.readFileSync(whoFile, 'utf8')) as unknown; if (Array.isArray(j)) rows = j as OnScreenRow[]; } catch { /* sem leitura */ }
          if (!rows.length) c.log('⚠ remix: leitura de quem está em quadro não veio — plano mantido');
          for (let round = 0; rows.length && round <= 1; round++) {
            const issues = onScreenIssues(readArr(), rows, cast);
            if (!issues.length) { c.log(`remix: quem está em quadro conferido ✓ (${rows.length} planos iguais ao original)`); break; }
            c.log(`⚠ remix: ${issues.length} plano(s) com outra pessoa em quadro: ${issues.slice(0, 8).join(' · ')}${issues.length > 8 ? ' …' : ''}`);
            if (round === 1 || c.signal.aborted) break;
            await runHarness(cfg, { cwd: c.projectDir, prompt: `No plano de cenas ${rel(file)}, estes planos mostram OUTRA pessoa em quadro que não a do vídeo original:\n- ${issues.join('\n- ')}\n\nReescreva ${rel(file)} INTEIRO (mesmas cenas, ids, durações, t, framing, camera, falas e speaker), mudando só o "action" desses planos para mostrar quem o original mostra. A fala continua com o MESMO speaker: se quem fala não está em quadro, ponha "offscreen": true nesse shot (a voz dele soa sobre a imagem de quem escuta/reage) e escreva a reação de quem está em quadro no action. Nomeie no action, em MAIÚSCULAS, cada personagem do elenco que aparece.`,
              model, effort, signal: c.signal, onLine: c.log, timeoutSec: Math.max(900, stepTimeoutSec(c.step, c.project.targetDurationSec) + 30), env: env2, tools: { roots: [c.projectDir], allowShell: true } });
          }
          const arr = readArr();
          const off = offscreenSpeakers(arr, cast);
          if (off) { fs.writeFileSync(file, JSON.stringify(arr, null, 2)); c.log(`remix: ${off} fala(s) de quem não está em quadro viraram voz em off sobre quem escuta`); }
        }
      }
      validateText(c.step.kind, file);
      return { files: [file] };
    }
  }
  const cwd = c.sceneDir ?? c.projectDir;
  const stopWatch = watchOutputs(cwd, c.log);
  let res: Awaited<ReturnType<typeof runHarness>>;
  /* Antigravity: sessão da conta escolhida em Automações (home isolada do agy) */
  const env = id === 'antigravity' ? agyEnvForProject(c.settings, c.project) : undefined;
  /* plugin com motor próprio (kit): elenco/cenários e planos no formato do plugin, renderizados pelo player dele */
  if (o.kitRender && (c.step.kind === 'code_scene' || c.step.kind === 'asset_design')) {
    const kit = projectKit(pluginsRoot(c.settings), c.project);
    if (kit) {
      stopWatch();
      c.log(`motor do plugin ${path.basename(kit.pluginDir)} (${c.step.kind === 'asset_design' ? 'elenco e cenários' : 'plano da cena'})`);
      const hh = { id, cfg, model, effort, env };
      if (kit.kind === 'pages') return c.step.kind === 'asset_design' ? pagesAssets(c, kit, hh) : pagesScene(c, kit, hh, o.kitRender);
      return c.step.kind === 'asset_design' ? kitAssets(c, kit, hh, o.kitRender) : kitShot(c, kit, hh, o.kitRender);
    }
  }
  if (env?.['USERPROFILE']) c.log(`Antigravity com a conta "${c.project.agyAccount || c.settings.automations?.agyAccount}"${c.project.agyAccount ? ' (escolhida no projeto)' : ' (padrão de Automações)'}`);
  /* modelos locais em modo estrito: etapas que gravam JSON (plano de cenas, metadados) usam decodificação guiada —
     a resposta só pode ser JSON no esquema da etapa (sem ferramentas: o app grava o arquivo) */
  const schema = isHttpHarness(cfg) && cfg.strict !== false ? stepSchema(c.step.kind, { h3: usesRef2vShots(c.project), projectReview: c.step.scope === 'project' }) : undefined;
  /* HQ com modelo LOCAL (HTTP): o modelo não abre as páginas sozinho — o app corta cada página em faixas, o modelo de visão
     lê uma por vez (reference/leitura-hq.md) e a leitura entra no pedido. params.readModel escolhe outro modelo de leitura
     (ex.: qwen3-vl-8b quando o 4B erra quem é quem). */
  let hqReading = '';
  let hqText = '';
  const hqPages = (c.project.attachments ?? []).filter((a) => a.kind === 'image' && a.use === 'scene').map((a) => attachmentPath(c.projectDir, a)).filter((f) => fs.existsSync(f));
  if (isHttpHarness(cfg) && hqPages.length && ['script', 'asset_design', 'scene_plan', 'review'].includes(c.step.kind)) {
    /* a leitura é uma só para o projeto (assinatura com o modelo): readHarness/readModel de QUALQUER etapa valem para todas —
       senão a bíblia, sem o parâmetro, relia com o Qwen e jogava fora a leitura do Claude */
    const withRead = c.project.route?.steps?.find((st) => typeof (st.params as Record<string, unknown> | undefined)?.['readHarness'] === 'string');
    const pr = { ...((withRead?.params ?? {}) as Record<string, unknown>), ...((c.step.params ?? {}) as Record<string, unknown>) };
    /* ROTA MISTA: params.readHarness (ex.: "claude") lê as páginas num modelo grande da nuvem — o Qwen 4B/8B transcreve bem
       mas erra QUEM fala (balão com rabicho para um ombro, caixa de pensamento, lembrança); o resto segue no modelo local */
    const rhId = typeof pr['readHarness'] === 'string' && pr['readHarness'] && pr['readHarness'] !== id ? pr['readHarness'] as HarnessId : undefined;
    const rh = rhId ? await resolveHarness(c.settings, { type: 'harness', harness: rhId, model: String(pr['readModel'] ?? '') || 'auto' }) : undefined;
    const rcfg = rh?.cfg ?? cfg;
    const readModel = rh ? `${rh.id}/${rh.model ?? rh.cfg.defaultModel ?? 'padrão'}` : String(pr['readModel'] ?? '') || model || cfg.defaultModel || '';
    const text = await readComicPages(c.projectDir, hqPages, readModel, languageName(c.project.language), {
      ffmpeg: c.settings.ffmpeg, log: c.log, signal: c.signal, wholePage: !!rh && !isHttpHarness(rcfg),
      ask: async (prompt, image) => { const r = await runHarness(rcfg, { cwd: c.projectDir, prompt, model: rh ? rh.model : readModel, signal: c.signal, timeoutSec: 600, images: [image] }); if (!r.ok) throw new Error(`leitura da HQ: ${r.stderr.slice(0, 200)}`); return r.stdout; },
    });
    hqText = text;
    hqReading = `\n\nLEITURA DAS PÁGINAS DA HQ (feita painel a painel pelo modelo de visão; as falas entre aspas são o texto dos balões — use-as como base):\n${text.replace(/^<!--.*?-->\n/, String())}\n`;
    hqReading += hqFidelityRule(c.step.kind);
  }
  /* decodificação guiada tira as ferramentas do modelo local: "Leia script.md" ficava sem efeito e o plano de cenas do mangá
     saiu sem o roteiro ("a mochila perdida"). Os arquivos do projeto citados no pedido vão junto, por extenso. */
  /* revisão do vídeo final por modelo LOCAL: o Qwen 4B/8B não revisa com ferramentas (laço de ffprobe/read_file até
     estourar a janela). O app mede o vídeo e manda os fatos + quadros; o modelo só escreve o parecer. */
  let basePrompt = buildPromptMarked(c);
  let reviewImages: string[] | undefined;
  if (schema && c.step.kind === 'review' && c.step.scope === 'project') {
    const video = path.join(c.projectDir, 'out', 'final.mp4');
    if (fs.existsSync(video)) {
      const facts = await reviewFacts.measureFinal(c.settings.ffmpeg, c.settings.ffprobe, video, path.join(c.projectDir, 'out', 'revisao-quadros'), c.signal, c.project.scenes);
      const res0 = c.project.aspect === '9:16' ? '1080x1920' : c.project.aspect === '1:1' ? '1080x1080' : c.project.aspect === '4:5' ? '1080x1350' : '1920x1080';
      basePrompt = basePrompt.replace(REVIEW_TOOLS_SENTENCE, 'Os fatos medidos e os quadros do vídeo vêm abaixo (você não tem ferramentas). ');
      /* um quadro por pedido: com 6 imagens num pedido longo o 4B escrevia pelo roteiro e não pelo que via (s01 "começa com a menina" quando era o homem de costas) */
      for (const fr of facts.frames) {
        const r = await runHarness(cfg, { cwd: c.projectDir, prompt: reviewFacts.FRAME_DESC_PROMPT(languageName(c.project.language)), model, signal: c.signal, timeoutSec: 240, images: [fr.file] }).catch((e) => { if (c.signal.aborted) throw e; return undefined; });
        if (r?.ok && r.stdout.trim()) fr.desc = prov.stripFences(r.stdout).replace(/<think>[\s\S]*?<\/think>/g, '').trim().slice(0, 600);
      }
      basePrompt += '\n\n' + reviewFacts.factsText(facts, c.project, { target: c.project.targetDurationSec || 60, res: res0 });
      if (!facts.frames.some((x) => x.desc)) reviewImages = facts.frames.map((x) => x.file);
      c.log(`revisão local: o app mediu o vídeo (${facts.duration.toFixed(1)} s, ${facts.width}x${facts.height}${facts.lufs !== undefined ? `, ${facts.lufs.toFixed(1)} LUFS` : ''}) — ${facts.frames.filter((x) => x.desc).length}/${facts.frames.length} quadro(s) descritos um a um pelo modelo de visão; sem ferramentas`);
    }
  }
  const inlined = schema && isHttpHarness(cfg) ? inlineProjectFiles(basePrompt, c.projectDir, 40_000, [file, ...(hqText ? [path.join(c.projectDir, 'reference', 'leitura-hq.md')] : [])]) : '';
  if (inlined) c.log('modelo local sem ferramentas (JSON guiado): os arquivos citados no pedido vão junto, por extenso');
  try { res = await runHarness(cfg, { cwd, prompt: basePrompt + hqReading + inlined + (schema ? `\nResponda SOMENTE com o JSON de ${path.basename(file)} (o app grava o arquivo).` : ''), model, effort, signal: c.signal, onLine: c.log, timeoutSec: stepTimeoutSec(c.step, c.project.targetDurationSec) + 30, env, schema, images: reviewImages,
    tools: schema ? undefined : { roots: [c.projectDir, ...(c.sceneDir && c.sceneDir !== c.projectDir ? [c.sceneDir] : [])], allowShell: true } }); }
  finally { stopWatch(); }
  /* modelo local (llama.cpp): pedido e resposta de cada etapa ficam em prompts/ — para ver o que o modelo recebeu quando
     inventa outra história (o 4B escreveu "a mochila perdida" no plano do mangá) */
  if (isHttpHarness(cfg) && !c.sceneDir) {
    try {
      const d = path.join(c.projectDir, 'prompts'); fs.mkdirSync(d, { recursive: true });
      fs.writeFileSync(path.join(d, `${c.step.id}-pedido.txt`), basePrompt + hqReading + inlined);
      fs.writeFileSync(path.join(d, `${c.step.id}-resposta.txt`), res.stdout ?? '');
    } catch { /* só registro */ }
  }
  if (!res.ok) {
    /* O agy pode terminar com status != success DEPOIS de gravar a cena — e o arquivo é a verdade.
       Para cena por código, segue com o arquivo gravado nesta execução; nos outros casos, falha. */
    const codeScene = c.step.kind === 'code_scene' || c.step.kind === 'motion_graphics';
    const fresh = codeScene && res.code === 0 && sceneFileFresh(file, stepT0);
    if (fresh) c.log(`aviso: ${id} terminou com status "${res.status ?? 'não-success'}", mas ${path.basename(file)} foi gravado nesta execução — seguindo com o arquivo`);
    else if (res.code === null) throw new Error(`${id}: ${res.stderr.slice(-400)}`);
    else if (res.code === 0) throw new Error(`${id} não concluiu${res.status ? ` (status ${res.status})` : ''}: ${res.stderr.slice(-400)}`);
    /* sem stderr (ex.: Claude Code "Not logged in · Please run /login" sai no stdout): mostra o fim do stdout */
    else throw new Error(`${id} saiu com código ${res.code}: ${(res.stderr.trim() || String((res as { stdout?: string }).stdout ?? '').trim()).slice(-400)}`);
  }
  if (schema && res.stdout.trim()) {
    const raw = prov.stripFences(res.stdout).trim();
    try { JSON.parse(raw); ensureDir(file); fs.writeFileSync(file, raw); c.log(`JSON guiado gravado em ${path.basename(file)}`); }
    catch { /* não veio JSON (servidor sem suporte ao esquema): segue o caminho normal abaixo */ }
  }
  /* ARQUIVO VELHO: harness HTTP (llama.cpp) não grava arquivo — a resposta vem no stdout. Com o arquivo da rodada anterior no
     disco, a resposta nova era descartada e a bíblia da 1ª tentativa (com a praia inventada) voltava em todas as rodadas,
     até trocando para o 8B. Arquivo mais antigo que o início da etapa = da rodada anterior: vale o stdout. */
  const staleFile = isHttpHarness(cfg) && fs.existsSync(file) && fs.statSync(file).mtimeMs < stepT0 - 1000;
  /* com ferramentas, o stdout é só o recado ("Arquivo gravado com sucesso") — não é o conteúdo */
  if (staleFile && res.stdout.trim().length > 300 && !/^\s*(arquivo|file)\b[^\n]{0,200}(gravad|criad|salv|written|saved|created)/i.test(res.stdout) && TEXT_KINDS.includes(c.step.kind)) { fs.writeFileSync(file, prov.stripFences(res.stdout)); c.log(`${path.basename(file)} da rodada anterior substituído pela resposta nova`); }
  if (!fs.existsSync(file) && res.stdout.trim()) {
    if (TEXT_KINDS.includes(c.step.kind)) fs.writeFileSync(file, prov.stripFences(res.stdout)); // fallback: usa stdout
    else if ((c.step.kind === 'code_scene' || c.step.kind === 'motion_graphics') && res.stdout.includes('__forge')) {
      fs.writeFileSync(file, prov.stripFences(res.stdout));                                      // harness HTTP (Ollama) não grava arquivos
    }
  }
  if (!fs.existsSync(file) && (c.step.kind === 'code_scene' || c.step.kind === 'motion_graphics')) {
    /* Alguns harnesses (Ollama) gravam "scenes/s01/code/scene.html" em vez de
       "code/scene.html" dentro do diretório da cena. Recupera o HTML mais recente. */
    const stack = [cwd];
    let found: string | undefined;
    while (stack.length) {
      const dir = stack.pop()!;
      let entries: fs.Dirent[] = [];
      try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
      for (const e of entries) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) stack.push(p);
        else if (/^scene\.html?$/i.test(e.name) && p !== file) found = p;
      }
    }
    if (found) {
      ensureDir(file);
      fs.copyFileSync(found, file);
      c.log(`harness gravou ${path.relative(cwd, found)}; usando esse HTML`);
    }
  }
  if (!fs.existsSync(file)) throw new Error(`o harness não gravou ${path.relative(cwd, file)}`);
  validateText(c.step.kind, file);
  /* IDIOMA DO PROJETO: as falas saem no idioma do projeto — o plano de cenas da HQ "Love for Grant" copiou os balões em
     inglês num projeto pt-BR e os clipes falaram inglês. Falas em inglês num projeto em outra língua → pede a tradução (até 2×). */
  if ((c.step.kind === 'scene_plan' || c.step.kind === 'script') && !/^en/i.test(c.project.language ?? 'pt-BR')) {
    for (let fix = 1; fix <= 2; fix++) {
      const lines = speechLinesOf(c.step.kind, fs.readFileSync(file, 'utf8'));
      const share = englishShare(lines);
      if (lines.length < 2 || share <= 0.3) break;
      const lang = languageName(c.project.language);
      c.log(`⚠ ${Math.round(share * 100)}% das falas estão em inglês e o projeto é em ${lang} — pedindo a tradução (${fix}/2)`);
      const cur = fs.readFileSync(file, 'utf8');
      const ask = `O arquivo ${path.basename(file)} abaixo tem falas em INGLÊS, mas o vídeo é em ${lang}. Reescreva o arquivo INTEIRO igual, só com TODAS as falas (${c.step.kind === 'scene_plan' ? '"narration" e "line" dos planos' : 'os diálogos'}) traduzidas para ${lang} natural, curtas, no mesmo sentido; nomes próprios ficam. Campos em inglês para o gerador de imagem/vídeo (visualIntent, action, setting, voice, wardrobe…) continuam em inglês.${schema ? ` Responda SOMENTE com o conteúdo do arquivo.` : ` Grave o arquivo ${path.relative(cwd, file).split(path.sep).join('/')}.`}\n\n${cur.slice(0, 60000)}`;
      const t2 = Date.now();
      const r2 = await runHarness(cfg, { cwd, prompt: ask, model, effort, signal: c.signal, onLine: c.log, timeoutSec: stepTimeoutSec(c.step, c.project.targetDurationSec) + 30, env, schema,
        tools: schema ? undefined : { roots: [c.projectDir], allowShell: false } });
      if (schema || (isHttpHarness(cfg) && stdoutIsContent(r2.stdout, file, t2))) {
        const raw = prov.stripFences(r2.stdout).trim();
        if (raw && (c.step.kind !== 'scene_plan' || (() => { try { JSON.parse(raw); return true; } catch { return false; } })())) fs.writeFileSync(file, raw);
      }
      validateText(c.step.kind, file);
    }
  }
  /* HQ FIEL: o Qwen3.5-4B leu certo o mangá (menino de uniforme escolar, rua com prédios) e mesmo assim a bíblia saiu na
     Idade da Pedra, com um homem ruivo e uma "praia ao pôr do sol"; o plano de cenas saiu com 1 cena para 40 s. O app confere
     contra a LEITURA e o ROTEIRO e pede a correção ao mesmo modelo (até 2×). */
  if (hqText && (c.step.kind === 'asset_design' || c.step.kind === 'scene_plan' || c.step.kind === 'script')) {
    const scriptTxt = (() => { try { return fs.readFileSync(path.join(c.projectDir, 'script.md'), 'utf8'); } catch { return ''; } })();
    for (let fix = 1; fix <= 2; fix++) {
      const cur = fs.readFileSync(file, 'utf8');
      const issues = c.step.kind === 'asset_design' ? hqBibleIssues(cur, hqText, { people: path.basename(file) === 'assets.md', script: scriptTxt })
        : c.step.kind === 'script' ? [...speakerIssues(scriptLines(cur), hqText), ...hqMissingLines(cur, hqText).slice(0, 6).map((l) => `falta a fala/legenda da HQ "${l.slice(0, 90)}" — inclua (traduzida, pode encurtar ou dar a um personagem; não corte)`)]
        : hqPlanIssues(cur, scriptTxt, c.project.targetDurationSec || 40, hqText);
      if (!issues.length) break;
      c.log(`⚠ ${c.step.kind === 'asset_design' ? 'bíblia' : c.step.kind === 'script' ? 'roteiro' : 'plano de cenas'} fora da HQ: ${issues.join(' · ')} — pedindo a correção (${fix}/2)`);
      const ask = `${c.step.kind === 'script' ? 'O ROTEIRO (linhas "NOME: fala") abaixo' : `O arquivo ${path.basename(file)} abaixo`} NÃO está fiel à HQ. Problemas que o app encontrou:\n- ${issues.join('\n- ')}\n\nReescreva o arquivo INTEIRO corrigindo TODOS esses pontos, com base SÓ na LEITURA das páginas${c.step.kind === 'script' ? '' : ' e no ROTEIRO abaixo'}; mantenha o formato${c.step.kind === 'script' ? ' do ROTEIRO (cabeçalhos de cena e linhas "NOME: fala"; NÃO copie a leitura — PAINEL/ENQUADRAMENTO/PERSONAGENS/AÇÃO não vão no roteiro)' : ''}.${schema ? ' Responda SOMENTE com o conteúdo do arquivo.' : ` Grave o arquivo ${path.relative(cwd, file).split(path.sep).join('/')}.`}\n\nLEITURA:\n${hqText.replace(/^<!--.*?-->\n/, String()).slice(0, 20000)}${scriptTxt && c.step.kind !== 'script' ? `\n\nROTEIRO:\n${scriptTxt.slice(0, 8000)}` : ''}\n\nARQUIVO ATUAL:\n${cur.slice(0, 30000)}`;
      const t2 = Date.now();
      const r2 = await runHarness(cfg, { cwd, prompt: ask, model, effort, signal: c.signal, onLine: c.log, timeoutSec: stepTimeoutSec(c.step, c.project.targetDurationSec) + 30, env, schema,
        tools: schema ? undefined : { roots: [c.projectDir], allowShell: false } });
      if (schema || (isHttpHarness(cfg) && stdoutIsContent(r2.stdout, file, t2))) {
        const raw = prov.stripFences(r2.stdout).trim();
        const okJson = c.step.kind !== 'scene_plan' || (() => { try { JSON.parse(raw); return true; } catch { return false; } })();
        if (raw && okJson && !(c.step.kind === 'script' && looksLikeReading(raw))) fs.writeFileSync(file, raw);
        else if (raw && c.step.kind === 'script' && looksLikeReading(raw)) c.log('correção descartada: o modelo devolveu a LEITURA em vez do roteiro');
      }
      validateText(c.step.kind, file);
    }
  }
  /* LUTAS: o plano tem de seguir o formato da skill (3 combinações com os dois lutadores) — confere e pede a correção (até 2×) */
  if (c.step.kind === 'scene_plan' && /^drama-lutas-epicas/.test(c.project.routeId ?? c.project.skillId ?? '')) {
    const names = (c.project.characters ?? []).map((x) => x.name).filter(Boolean);
    for (let fix = 1; fix <= 2 && !c.signal.aborted; fix++) {
      const cur = fs.readFileSync(file, 'utf8');
      const issues = fightPlanIssues(cur, names, c.project.targetDurationSec || 0);
      if (!issues.length) { if (fix > 1) c.log('plano da luta: formato conferido ✓'); break; }
      c.log(`⚠ plano da luta fora do formato (${issues.length}): ${issues.slice(0, 8).join(' · ')} — pedindo a correção (${fix}/2)`);
      const ask = `O arquivo ${path.basename(file)} abaixo é o plano de cenas de um curta de LUTA, mas as cenas de luta não seguem o formato pedido. Problemas que o app encontrou:\n- ${issues.join('\n- ')}\n\nReescreva o arquivo INTEIRO (mesmo JSON, mesmas cenas e falas de diálogo) corrigindo TODOS esses pontos${c.project.targetDurationSec ? ` (duração total pedida: ${c.project.targetDurationSec} s — a soma de durationSec não passa disso)` : ''}: cada cena de luta com 10 s (golpe final até 15 s) e EXATAMENTE 3 shots de ~3,3 s; em cada shot os DOIS lutadores em quadro, pelo nome em MAIÚSCULAS, numa combinação de 3 a 5 movimentos encadeados (quem ataca primeiro, onde o golpe pega, como o outro responde com aparo, desvio ou abaixar assimétricos, e o contra-ataque); a iniciativa troca a cada shot; "camera" dinâmica (low fast push-in, circular tracking, whip pan, crash zoom, handheld rush), "anchor" e "cut" em cada shot; falas na luta com no máximo 6 palavras. Responda SÓ com o JSON.\n\n${cur}`;
      const t2 = Date.now();
      const r2 = await runHarness(cfg, { cwd, prompt: ask, model, effort, signal: c.signal, onLine: c.log, timeoutSec: stepTimeoutSec(c.step, c.project.targetDurationSec) + 30, env, schema,
        tools: schema ? undefined : { roots: [c.projectDir], allowShell: false } });
      { /* o JSON da resposta vale mesmo num harness que não grava o arquivo (o pedido diz: responda SÓ com o JSON) */
        const raw = prov.stripFences(r2.stdout).trim();
        if (fs.statSync(file).mtimeMs < t2 && raw && (() => { try { const j = JSON.parse(raw) as unknown; return Array.isArray(j) || Array.isArray((j as { scenes?: unknown }).scenes); } catch { return false; } })()) fs.writeFileSync(file, raw);
      }
      validateText(c.step.kind, file);
    }
  }
  /* REMIX: as falas têm de caber no ritmo do original (±20% de palavras em cada trecho). O roteiro saiu com 1762
     palavras para 335 do original (moeda 15/12) — as falas não cabiam nos planos. Fora da faixa → pede a correção (até 2×). */
  if (c.step.kind === 'script' && /remix/i.test(c.project.skillId ?? '') && c.project.remixMode !== 'new-story') {
    const orig = Math.round(remixWords(c.project, c.projectDir).words.length * remixPace(c.project));
    for (let round = 1; orig >= 20 && round <= 2 && !c.signal.aborted; round++) {
      const now = scriptSpeechWords(fs.readFileSync(file, 'utf8'));
      const lo = Math.round(orig * 0.8), hi = Math.round(orig * 1.25);
      if (now >= lo && now <= hi) { c.log(`remix: falas com ${now} palavras (original ${orig}) ✓`); break; }
      c.log(`remix: as falas têm ${now} palavras e o original ${orig} — pedindo a correção (${round}/2)`);
      await runHarness(cfg, { cwd, prompt: buildPromptMarked(c) + `\n\nCORREÇÃO OBRIGATÓRIA do ${path.basename(file)} já gravado: a seção FALAS tem ${now} palavras faladas, mas o original tem ${orig}. Reescreva SÓ as FALAS (mantenha o resto do arquivo) para somar entre ${lo} e ${hi} palavras: cada fala do remix fica no MESMO trecho de tempo da fala do original e com a mesma quantidade de palavras (±20%), sem falas extras onde o original fica em silêncio. Grave o arquivo de novo.`,
        model, effort, signal: c.signal, onLine: c.log, timeoutSec: stepTimeoutSec(c.step, c.project.targetDurationSec) + 30, env,
        tools: { roots: [c.projectDir], allowShell: true } });
    }
  }
  const repairArrows = () => {
    if (!/\.html?$/i.test(file)) return;
    const a = fixArrowBodies(fs.readFileSync(file, 'utf8'));
    if (a.fixes) { fs.writeFileSync(file, a.page); c.log(`${a.fixes} arrow(s) com várias instruções sem chaves — corrigidas pelo FilmForge`); }
  };
  repairArrows();
  /* contrato do plugin com biblioteca JS (pré-parse de sintaxe + forbidCanvas): pré-checa a página ANTES de
     gastar um render — erro que o modelo vai cometer vira uma rodada de texto em vez de render quebrado */
  const contract = (c.step.kind === 'code_scene' || c.step.kind === 'motion_graphics') ? pluginContract(c.settings, c.project.plugins, c.projectDir) : undefined;
  const libCheck = /\.html?$/i.test(file) && (contract?.lib || (contract != null && contract.allow.length > 0)) ?
    (page: string) => contractProblem(page, { forbidCanvas: contract!.forbidCanvas, allow: contract!.allow, pluginName: contract!.plugin, rigs: contract!.rigs, requireLib: contract!.lib, known: contract!.names }) : undefined;
  /* cartoon 3D: a cena só pode chamar o que EXISTE na biblioteca (lido do bundle real) — função inventada volta ao
     modelo como "Erro: … não está definida em <library_api>" antes de gastar um render */
  const c3dApi = c.step.kind === 'code_scene' && c.project.skill?.codeKit === 'cartoon3d' && /\.html?$/i.test(file) ? loadCartoon3dApi() : undefined;
  const c3dCheck = c3dApi ? (page: string) => { const e = cartoon3dApiProblem(page, c3dApi); return e ? `${C3D_LINT}${e}` : undefined; } : undefined;
  /* skill de KIT de bonecos de blocos: a página TEM de usar a blocky3d do kit (o mesmo boneco e os rostos do kit) */
  const kitBlocky = c.step.kind === 'code_scene' && !!c.project.skill?.kitId && /\.html?$/i.test(file) && fs.existsSync(path.join(c.projectDir, 'kit', 'blocky3d.js'));
  const kitCheck = kitBlocky ? (page: string) => { const e = blockyPageProblem(page); return e ? `${KIT_LINT}${e}` : undefined; } : undefined;
  const preCheck = libCheck || c3dCheck || kitCheck ? (page: string) => kitCheck?.(page) ?? libCheck?.(page) ?? c3dCheck?.(page) : undefined;
  let framingRounds = 0;
  for (let fix = 0; ; fix++) {
    if (fix > 0) repairArrows();
    const lint = preCheck ? preCheck(fs.readFileSync(file, 'utf8')) : undefined;
    if (lint) {
      if (fix >= 2 || c.signal.aborted) {
        c.log(`⚠ ${lint.slice(0, 160)} — aceita assim mesmo (o render decide o resto)`);
      } else {
        c.log(`pré-checagem do contrato: ${lint.slice(0, 240)} — pedindo correção (${fix + 1}/2) sem render`);
        const rel2 = path.relative(cwd, file).split(path.sep).join('/');
        const rigs = (contract?.rigs ?? []).filter(Boolean).slice(0, 12);
        const names = (contract?.names ?? []).filter(Boolean).slice(0, 24);
        const libRel = contract?.libFile ? path.relative(path.dirname(file), contract.libFile).split(path.sep).join('/') : '';
        const impLine = libRel ? `import L from '${/^\.\.?\//.test(libRel) ? libRel : './' + libRel}';` : `import L from "../plugins/…/lib/_all.mjs";`;
        /* cartoon 3D: correção pela API real da biblioteca (sem o texto de plugins L.*) */
        const kitRel = path.relative(path.dirname(file), path.join(c.projectDir, 'kit')).split(path.sep).join('/');
        const prompt = lint.startsWith(KIT_LINT) ? [
          `O arquivo ${rel2} é uma cena por código de uma skill de KIT de bonecos de blocos.`,
          'O VALIDADOR do app recusou a página:', lint.slice(KIT_LINT.length),
          'REESCREVA O ARQUIVO INTEIRO com a ferramenta de escrita, mantendo a duração, a fala, os tempos, a história e os efeitos sonoros, mas com TODOS os personagens vindos da biblioteca do kit (é o boneco e o rosto oficiais do kit):',
          [
            '<script type="importmap">{"imports":{"three":"../../../plugins/_three/three.module.min.js"}}</script>',
            '<script type="module">',
            "import * as THREE from 'three';",
            `import { loadFaces, avatar, studio, baseplate, imageCard, camMove } from '${kitRel}/blocky3d.js';`,
            `const presets = await (await fetch('${kitRel}/characters.json')).json();`,
            `const faces = await loadFaces('${kitRel}/faces/', [...new Set(presets.map(p => p.face))]);`,
            "const P = (n) => avatar(presets.find(p => p.name === n) ?? presets[0], faces);",
            '// cena: renderer, scene (studio(scene)), camera; personagens = P("Eddie"), P("Teacher")…; texturas do kit com imageCard(scene, "<kit>/…png", w, h, [x,y,z])',
            'const ready = Promise.resolve();',
            'window.__forge = { duration: DUR, fps: 30, sfx: [/* { t, name } */], pause() {}, async seek(t) { await ready; /* eddie.update(t, { expr, gesture, gestureAt, walk, talk }); camMove(camera, t, {...}); */ renderer.render(scene, camera); } };',
            '</script>',
          ].join('\n'),
          'REGRAS: NÃO desenhe bonecos, rostos ou cabeças com BoxGeometry/Canvas à mão — só avatar(...) da blocky3d; NÃO rode comandos; NÃO pergunte nada — grave o arquivo e termine.',
        ].join('\n\n') : lint.startsWith(C3D_LINT) ? [
          `O arquivo ${rel2} é uma cena cartoon 3D (Three.js + biblioteca local cartoon3d, window.__forge = { duration, fps, seek(t), pause(), sfx }).`,
          'O VALIDADOR do app, antes da renderização, recusou o código:', lint.slice(C3D_LINT.length),
          'CORRIJA AGORA: edite o arquivo trocando SÓ essas chamadas por funções que existem (mantenha a duração, os textos, os tempos, o elenco e os efeitos sonoros).',
          'REGRAS: NÃO invente funções, métodos nem propriedades; NÃO rode comandos nem crie arquivos de teste; NÃO pergunte nada — grave o arquivo e termine.',
        ].join('\n\n') : [
          `O arquivo ${rel2} é uma cena HTML determinística (window.__forge = { duration, fps, seek(t), pause(), sfx }).`,
          'A PRÉ-CHECAGEM antes da renderização FALHOU com este problema:', lint,
          'CORRIJA AGORA: reescreva o arquivo inteiro com a ferramenta de escrita, mantendo a duração, os textos, os tempos e os efeitos sonoros.',
          `Importe a biblioteca do plugin com exatamente esta linha (dentro do <script type="module">): ${impLine}`,
          rigs.length
            ? `Desenhe os personagens e cenários chamando os rigs prontos: ${rigs.join(', ')} — por exemplo L.${rigs[0]}(ctx, 540, 900, { t }).`
            : 'Desenhe os personagens e cenários com as funções da biblioteca do plugin, não com formas criadas à mão.',
          names.length ? `Nomes que EXISTEM na lib (use só estes como L.<nome>): ${names.join(', ')}.` : '',
          'REGRAS: (1) NÃO desenhe personagens com beginPath/arc/lineTo/moveTo/bezierCurveTo nem new Path2D; (2) NÃO invente funções L.* — só as da lista acima; (3) NÃO rode comandos nem buscas (grep, findstr, dir, Get-ChildItem, node, python), NÃO leia arquivos fora de ./; (4) NÃO pergunte nada — grave o arquivo e termine.',
        ].filter(Boolean).join('\n\n');
        const stop = watchOutputs(cwd, c.log);
        let r: Awaited<ReturnType<typeof runHarness>>;
        const beforeLint = (() => { try { return fs.statSync(file).mtimeMs; } catch { return 0; } })();
        try { r = await runHarness(cfg, { cwd, prompt, model, effort, signal: c.signal, onLine: c.log, timeoutSec: stepTimeoutSec(c.step, c.project.targetDurationSec) + 30, env,
          tools: { roots: [c.projectDir, ...(c.sceneDir && c.sceneDir !== c.projectDir ? [c.sceneDir] : [])], allowShell: true } }); }
        finally { stop(); }
        const wroteLint = (() => { try { return fs.statSync(file).mtimeMs > beforeLint; } catch { return false; } })();
        if (!r.ok && !wroteLint) throw new Error(`${id}: ${lint.slice(0, 160)}`);
        continue;
      }
    }
    /* curta cartoon 3D: Three.js + cartoon3d copiados para o projeto; import map (local) garantido na página */
    if (c.step.kind === 'code_scene' && c.project.skill?.codeKit === 'cartoon3d' && /\.html?$/i.test(file)) {
      const kit = stageCartoon3d(c.projectDir, path.dirname(file));
      if (kit) {
        const page = fs.readFileSync(file, 'utf8'), fixed = forceCartoon3dImports(page, kit.importmap);
        if (fixed !== page) fs.writeFileSync(file, fixed);
      } else c.log('⚠ biblioteca cartoon3d não encontrada no app (vendor/cartoon3d) — a cena pode falhar ao importar');
    } else if ((c.step.kind === 'code_scene' || c.step.kind === 'motion_graphics') && /\.html?$/i.test(file)) {
      /* cena Three.js (ex.: personagem da Biblioteca em 3D): "three" e "three/addons/" (GLTFLoader/OBJLoader) apontam para cópias locais */
      const page = fs.readFileSync(file, 'utf8');
      if (/\bfrom\s*["'](?:three(?:\/addons\/[^"']*)?|https?:[^"']*three[^"']*|[^"']*blocky3d\.js)["']|\bimport\s*\(\s*["'][^"']*three/i.test(page)) {
        const t3 = stageThree(c.projectDir, path.dirname(file));
        if (t3) { const fixed = ensureThreeImport(page, t3.importmap); if (fixed !== page) { fs.writeFileSync(file, fixed); c.log('Three.js e carregadores 3D locais mapeados na página'); } }
      }
    }
    try {
      const done = await finishRendered(c, o, file);
      /* agente de revisão de cena (cartoon 3D): a biblioteca mede em todo quadro onde cada personagem cai na tela e se algo
         o cobre, se os letreiros dão para ler e se alguma cor de material muda de repente; os problemas voltam ao
         harness (até 2 rodadas) e ficam registrados em code/review.json */
      if (done.files[0] && c.project.skill?.codeKit === 'cartoon3d') await storyboardSheet(c, done.files[0], path.dirname(file));
      const framingFile = done.files[0] && c.project.skill?.codeKit === 'cartoon3d' ? done.files[0].replace(/\.mp4$/i, '') + '.framing.json' : '';
      const measured = !!framingFile && fs.existsSync(framingFile);
      let issues: string[] = [];
      if (measured) { try { issues = framingIssues(JSON.parse(fs.readFileSync(framingFile, 'utf8')) as FramingReport); } catch { /* medição ilegível */ } }
      /* TODA cena 3D (Three.js, avatares de blocos, 2D em mundo 3D): agente revisor com visão — oclusão, interpenetração,
         câmera dentro de objetos, pés afundando/flutuando, enquadramento */
      const page3d = !!done.files[0] && /\.mp4$/i.test(done.files[0]) && sceneReview.is3dScene(fs.readFileSync(file, 'utf8'));
      if (page3d) {
        const res = ff.resolution(c.project.aspect);
        const v = await sceneReview.reviewScene3d(c.settings, c.binding.type === 'harness' ? [c.binding, ...pyFilm.textBindingsOf(c.project.route)] : pyFilm.textBindingsOf(c.project.route), done.files[0]!, path.dirname(file),
          [c.scene?.title, c.scene?.visualIntent].filter(Boolean).join(' — '), c.signal, c.log, { aspect: c.project.aspect, width: res.w, height: res.h }).catch(() => undefined);
        if (v) issues = [...issues, ...v];
      }
      if (!measured && !page3d) return done;
      try {
        const rf = path.join(path.dirname(file), 'review.json');
        const prev = (() => { try { return JSON.parse(fs.readFileSync(rf, 'utf8')) as { rounds?: unknown[] }; } catch { return {}; } })();
        fs.writeFileSync(rf, JSON.stringify({ ok: !issues.length, issues, rounds: [...(framingRounds ? prev.rounds ?? [] : []), { at: new Date().toISOString(), issues }] }, null, 1));
      } catch { /* só registro */ }
      if (!issues.length) { c.log(page3d ? 'agente revisor: sem oclusão, interpenetração, câmera dentro de objetos nem problemas de enquadramento ✓' : 'agente de revisão de cena: enquadramento, bloqueios, letreiros e cores ok ✓'); return done; }
      c.log(`agente de revisão de cena: ${issues.length} problema(s) — ${issues.join('; ').slice(0, 500)}`);
      if (framingRounds >= 2 || c.signal.aborted) { c.log('⚠ revisão de cena ainda com problemas depois de 2 correções — cena mantida assim'); return done; }
      /* orçamento: a correção + o render novo têm que caber no prazo da etapa; sem tempo, fica o render que já passou */
      const budget = stepTimeoutSec(c.step, c.project.targetDurationSec) * 1000, left = budget - (Date.now() - stepT0), renderMs = Math.max(120_000, budget * 0.2);
      if (left < renderMs + 180_000) { c.log(`⚠ revisão de cena: sem tempo para outra correção (${Math.round(left / 60000)} min restantes) — cena mantida com o último render`); return done; }
      framingRounds++;
      c.log(`agente de revisão de cena: pedindo ao ${id} para corrigir (${framingRounds}/2)`);
      const stop = watchOutputs(cwd, c.log);
      let r: Awaited<ReturnType<typeof runHarness>>;
      const beforeFraming = (() => { try { return fs.statSync(file).mtimeMs; } catch { return 0; } })();
      try { r = await runHarness(cfg, { cwd, prompt: (measured ? framingFixPrompt : (rel: string, list: string[]) => sceneReview.reviewFixPrompt(rel, list, { aspect: c.project.aspect }))(path.relative(cwd, file).split(path.sep).join('/'), issues), model, effort, signal: c.signal, onLine: c.log, timeoutSec: Math.max(120, Math.floor((left - renderMs) / 1000)), env,
        tools: { roots: [c.projectDir, ...(c.sceneDir && c.sceneDir !== c.projectDir ? [c.sceneDir] : [])], allowShell: true } }); }
      finally { stop(); }
      const wroteFraming = (() => { try { return fs.statSync(file).mtimeMs > beforeFraming; } catch { return false; } })();
      if (!r.ok && !wroteFraming) { c.log(`⚠ ${id} não conseguiu corrigir a cena — mantida como estava`); return done; }
      if (r.stdout.includes('__forge') && /<html|<!doctype/i.test(r.stdout) && !wroteFraming && fs.statSync(file).mtimeMs < Date.now() - 60_000) fs.writeFileSync(file, prov.stripFences(r.stdout));
      fix = Math.max(0, fix - 1);   // rodada de enquadramento não gasta as correções de erro
      continue;
    }
    catch (e) {
      const msg = (e as Error).message;
      /* só erros da própria página (exceção no seek/carregamento) valem um conserto; até 2 por tentativa */
      if (fix >= 2 || c.signal.aborted || !/a cena lançou erro|window\.__forge|console:/.test(msg)) throw e;
      c.log(`a cena falhou ao renderizar — pedindo ao ${id} para corrigir (${fix + 1}/2): ${msg.slice(0, 300)}`);
      const rel = path.relative(cwd, file).split(path.sep).join('/');
      const prompt = [
        `O arquivo ${rel} é uma cena HTML determinística (window.__forge = { duration, fps, seek(t), pause(), sfx }).`,
        'Ao renderizar quadro a quadro ela FALHOU com este erro:', msg,
        `Corrija o ${rel} no lugar (grave o arquivo inteiro). Mantenha o mesmo visual, textos, tempos e efeitos sonoros; mude só o necessário.`,
        'Regras: seek(t) não pode lançar exceção para nenhum t entre 0 e duration; nada de Date.now(), Math.random() sem semente, fetch ou recursos externos; verifique arrays/índices, variáveis não definidas e chamadas antes de inicializar.',
      ].join('\n\n');
      const stop = watchOutputs(cwd, c.log);
      let r: Awaited<ReturnType<typeof runHarness>>;
      const before = (() => { try { return fs.statSync(file).mtimeMs; } catch { return 0; } })();
      try { r = await runHarness(cfg, { cwd, prompt, model, effort, signal: c.signal, onLine: c.log, timeoutSec: stepTimeoutSec(c.step, c.project.targetDurationSec) + 30, env,
        tools: { roots: [c.projectDir, ...(c.sceneDir && c.sceneDir !== c.projectDir ? [c.sceneDir] : [])], allowShell: true } }); }
      finally { stop(); }
      /* o agy pode gravar a correção e ainda assim terminar com status != success: o arquivo é a verdade */
      const fixedNow = (() => { try { return fs.statSync(file).mtimeMs > before; } catch { return false; } })();
      if (!r.ok && !fixedNow) throw e;
      if (r.stdout.includes('__forge') && /<html|<!doctype/i.test(r.stdout) && !fixedNow && fs.statSync(file).mtimeMs < Date.now() - 60_000) fs.writeFileSync(file, prov.stripFences(r.stdout));
    }
  }
};

const apiExec = (o: ExecutorOptions): Executor => async (c) => {
  const b = c.binding as ApiBinding;
  const p = c.settings.providers.find((x) => x.id === b.provider);
  if (!p) throw new Error(`provider "${b.provider}" não configurado (Configurações → providers)`);
  if (!p.apiKey && prov.providerNeedsKey(p)) throw new Error(`provider "${p.id}" sem chave de API`);
  const file = primaryFileFor(c);
  const k = c.step.kind;
  /* modelo padrão do provedor (Configurações → APIs): usado quando a etapa não escolhe um modelo */
  const cat: ApiCategory = k === 'image' || k === 'thumbnail' ? 'image'
    : k === 'video' ? 'video'
      : k === 'narration' ? 'voice'
        : k === 'music' ? 'music' : 'text';
  const model = resolveApiModel(p, cat, b.model);
  if (!model) throw new Error(`provider "${p.id}" sem modelo para ${cat} — carregue um modelo ou defina o "Modelo padrão" em Configurações → APIs`);
  if (!b.model && model) c.log(`modelo da API: ${model} (padrão do provedor para ${cat})`);
  if (TEXT_KINDS.includes(k)) {
    const text = await prov.chat(p, model, buildPrompt(c), c.signal);
    ensureDir(file);
    fs.writeFileSync(file, k === 'script' || k === 'asset_design' ? text : prov.stripFences(text));
    validateText(k, file);
    return { files: [file] };
  }
  if (k === 'image' || k === 'thumbnail') {
    const aspect = k === 'thumbnail' ? THUMB_ASPECT : c.project.aspect;      // thumbnail sempre 16:9
    const prompt = k === 'thumbnail' ? thumbnailPrompt(c) : visualPrompt(c);
    /* thumbnail com modelo: a IMAGEM do modelo vai junto (o gerador copia o estilo, não só lê a descrição) */
    const styleImg = k === 'thumbnail' ? thumbStyleImage(c.settings, c.project) : undefined;
    if (styleImg) c.log(`thumbnail no estilo do modelo: ${path.basename(styleImg)} vai como referência para ${p.id}/${model}`);
    if (p.kind === 'snapgen') {
      /* cena: até 10 imagens de referência (elenco, anexos de referência/personagem, imagem de estilo) — mesmo rosto e estilo */
      const refs = k === 'image' ? sceneReferenceImages(c, [], 10) : [];
      if (refs.length) c.log(`Snapgen ${model}: ${refs.length} imagem(ns) de referência enviadas (máx. 10)`);
      await prov.snapgenImage(p, model, prompt, { aspect, resolution: '1K', dest: file, signal: c.signal, log: c.log, imagePath: styleImg, imagePaths: refs });
      return { files: [file] };
    }
    const { w, h } = ff.resolution(aspect);
    const size = w === h ? '1024x1024' : h > w ? '1024x1536' : '1536x1024';
    if (styleImg && p.kind !== 'gemini') c.log(`⚠ ${p.id} não recebe imagem de referência: a thumbnail segue só a descrição do modelo`);
    await prov.image(p, model, prompt, size, file, c.signal, styleImg && p.kind === 'gemini' ? [styleImg] : undefined);
    return { files: [file] };
  }
  if (k === 'video' && p.kind === 'snapgen') {
    const img = c.scene?.artifacts['image']?.find((f) => /\.(png|jpe?g|webp)$/i.test(f));
    /* Muse/Meta AI fala: a linha entra no prompt e a voz sai no próprio clipe (sem TTS) */
    /* params.videoSpeech = false: a fala fica com a narração (TTS) e o clipe sai sem voz (ex.: UGC com voz fixa do OmniVoice) */
    const museTalk = /^(meta-ai|muse)/i.test(model) && !!c.scene?.narration?.trim() && (c.step.params as Record<string, unknown> | undefined)?.['videoSpeech'] !== false;
    /* referências DA CENA com rótulo (quem/onde/o quê): a nota diz ao Muse o que cada imagem é, na ordem em que vão */
    const refSet = sceneReferenceSet(c, img ? [img] : [], img ? 9 : 10);
    const refList = [...(img ? ['the scene composition (framing and positions)'] : []), ...refSet.map((r) => r.label)].map((l, i) => `image ${i + 1} = ${l}`).join('; ');
    /* o olhar do diálogo já vem no visualPrompt (dialogueGaze), para todos os geradores de vídeo */
    const refNote = (refList ?` Reference images, in order: ${refList}. Use them: the same faces, hair, bodies and outfits in every frame, set in the location shown; only the people listed appear.` : '');
    /* sem texto em TODO vídeo de cena: no anime da bateria dark54 o Muse escrevia legendas ("Ondas Curtas Azuis", diagrama
       com rótulos) nas cenas faladas, que não tinham esta linha */
    const noText = ' No text, captions, subtitles, titles, labels or letters anywhere on screen.';
    let prompt = museTalk ? museSpeechPrompt(c) + refNote + noText : /^(meta-ai|muse)/i.test(model) ? `${visualPrompt(c)}${refNote}\n\nNo dialogue and no voice in this clip: only natural movement and ambient sound.${noText}` : visualPrompt(c) + refNote + noText;
    /* referências do elenco (biblioteca/projeto) para o Muse: até 10 imagens, mantendo o mesmo rosto em todas as cenas */
    const refFiles = refSet.map((r) => r.file);
    /* sem personagem na biblioteca: a 1ª cena é a referência da protagonista (no anime da bateria o Muse trocou a
       protagonista por outra de cabelo roxo numa cena) — mesma regra do Flow; o podcast ilustra o assunto */
    const first = c.project.scenes[0];
    if (!refFiles.length && c.scene && first && first.id !== c.scene.id && c.project.skill?.id !== 'podcast-16-9') {
      const f0 = path.join(c.projectDir, 'scenes', first.id, 'frames', 'frame.png');
      if (fs.existsSync(f0) && f0 !== img) { refFiles.push(f0); c.log(`Snapgen ${model}: 1ª cena como referência da protagonista`); }
    }
    if (refFiles.length) c.log(`Snapgen ${model}: ${refFiles.length} imagem(ns) de referência (elenco, anexos e estilo)${img ? ' + o quadro da cena' : ''}`);
    const take = () => ({ imagePath: img, imagePaths: refFiles, seconds: clamp(c.scene?.durationSec ?? 8, 2, 12), ratio: c.project.aspect, dest: file, signal: c.signal, log: c.log });
    /* MODERAÇÃO da Snapgen (Muse 2 devolve status −2 "violates content moderation policies" em cena de luta — teste do navio
       em 30/12): o harness do projeto reescreve em termos de coreografia de dublês, sem ferimento, mantendo cena, elenco e câmera */
    for (let moderated = 0; ; moderated++) {
      try { await prov.snapgenVideo(p, model, prompt, take()); break; }
      catch (e) {
        const msg = (e as Error).message;
        if (c.signal?.aborted || moderated >= 2 || !/modera/i.test(msg)) throw e;
        const ans = await askProjectHarnessJson(c, `A video-generation service rejected this prompt for content moderation. Rewrite it so it passes while showing the SAME scene: same people, clothes, place, light, camera moves, timing and order of actions. Describe any fight as professionally choreographed stunt work or sparring with blocks, dodges, pushes and falls; no blood, gore, injuries, weapons hitting bodies, killing, insults or body/age descriptions. Keep it under 1500 characters and keep every "image N" reference. Answer ONLY JSON: {"prompt": "..."}.\n\nPROMPT:\n${prompt}`, [], c.projectDir).catch(() => '');
        let np = ''; try { np = String(JSON.parse(ans.slice(ans.indexOf('{'), ans.lastIndexOf('}') + 1)).prompt ?? ''); } catch { /* sem reescrita */ }
        if (np.length < 80) throw e;
        prompt = np;
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file.replace(/\.mp4$/i, '') + `-pedido-neutro${moderated + 1}.txt`, prompt);
        c.log(`Snapgen ${model}: pedido barrado pela moderação — reescrito em termos neutros (${prompt.length} caracteres), tentando de novo`);
      }
    }
    if (museTalk) await keepVideoAudio(c, file, o.toolsDir, 'Muse AI');
    /* REVISOR DE QUADRINHO: fala unica e exata, idioma do projeto, sem narracao, movimentos do prompt. Reprovou -> refaz. */
    if (museTalk && String(c.scene?.narration ?? '').trim()) {
      let extra = '';
      for (let tent = 1; tent <= 3; tent++) {
        const fail = await comicReview(c, file, o.toolsDir).catch(() => '');
        if (!fail) { c.log(`revisor de quadrinho: cena ${c.scene!.id} aprovada`); break; }
        c.log(`revisor de quadrinho: cena ${c.scene!.id} reprovada ${tent}/3 - ${String(fail).slice(0, 220)}`);
        if (tent === 3) break;
        extra += ` CORRECTION ${tent}: ${fail}. Fix it in this new take: one single speaker only, every other character silent with the mouth closed, the exact line in ${h3Language(c.project.language)}, only the described movements, no narration.`;
        await prov.snapgenVideo(p, model, prompt + extra, take());
        if (museTalk) await keepVideoAudio(c, file, o.toolsDir, 'Muse AI');
      }
    }
    return { files: [file] };
  }
  if (k === 'video' && p.kind === 'seedance') {
    const img = c.scene?.artifacts['image']?.find((f) => /\.(png|jpe?g|webp)$/i.test(f));
    await prov.seedanceVideo(p, model, visualPrompt(c), { imagePath: img, seconds: clamp(c.scene?.durationSec ?? 5, 2, 12), ratio: c.project.aspect, dest: file, signal: c.signal, log: c.log });
    return { files: [file] };
  }
  if (k === 'narration' && c.scene) {
    const member = castFor(c.project, c.scene.speaker);
    /* voz do projeto só se o provedor a oferece (nomes de voz mudam entre OpenAI e Gemini) */
    const projVoice = c.project.narrationVoice?.apiVoice && voiceAccepted(p.kind, model, p.voices, c.project.narrationVoice.apiVoice) ? c.project.narrationVoice.apiVoice : undefined;
    const castVoice = member ? castApiVoice(p.kind, c.project.cast ?? [], member) : undefined;
    const memberVoice = castVoice && voiceAccepted(p.kind, model, p.voices, castVoice) ? castVoice : undefined;
    const voice = memberVoice || projVoice || b.voice || (p.kind === 'gemini' ? 'Kore' : p.kind === 'fish' || p.kind === 'gtts' ? '' : 'alloy');
    if (memberVoice) c.log(`voz de ${member!.speaker}: ${voice}`);
    if (p.kind === 'fish' && !voice) c.log('Fish Audio: nenhuma voz escolhida — usando a voz padrão da conta (escolha a voz na etapa de narração)');
    const written = await prov.tts(p, model, voice, spokenText(c.scene), file, c.signal, narrationInstructions(c.project, c.scene), c.project.language);
    /* Gemini grava .wav: remove narrações antigas com outra extensão para a cena não ter duas */
    if (written !== file) try { fs.rmSync(file, { force: true }); } catch { /* ok */ }
    await trimNarration(c, written);
    return { files: [written] };
  }
  throw new Error(`etapa "${k}" ainda não suportada por provider API neste esqueleto (use ComfyUI/harness como binding)`);
};

/** Mantém a proporção, limita o maior lado e arredonda para múltiplos exigidos pelo modelo. */
export function fitSize(w: number, h: number, maxSide: number, multiple: number): { width: number; height: number } {
  const k = Math.min(1, maxSide / Math.max(w, h));
  const r = (v: number) => Math.max(multiple, Math.round((v * k) / multiple) * multiple);
  return { width: r(w), height: r(h) };
}

/** Resolução por área (megapixels) mantendo a proporção. */
export function fitArea(w: number, h: number, megapixels: number, multiple: number): { width: number; height: number } {
  const k = Math.sqrt((megapixels * 1_000_000) / (w * h));
  const r = (v: number) => Math.max(multiple, Math.round((v * k) / multiple) * multiple);
  return { width: r(w), height: r(h) };
}

/**
 * Resolução com a proporção exata do formato e ambos os lados múltiplos de `multiple`.
 * MiniMax H3 exige múltiplos de 32; 832×480 (16:9 arredondado) esticava o primeiro
 * frame em ~2,5%. Aqui 16:9 vira 1024×576, 9:16 vira 576×1024 etc.
 */
export function fitExactAspect(aspect: Aspect, megapixels = 0.6, multiple = 32): { width: number; height: number } {
  const [rw, rh] = ({ '16:9': [16, 9], '9:16': [9, 16], '1:1': [1, 1], '4:5': [4, 5] } as const)[aspect];
  const k = Math.sqrt((megapixels * 1_000_000) / (rw * rh));
  const unit = Math.max(1, Math.round(k / multiple));
  return { width: rw * unit * multiple, height: rh * unit * multiple };
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Variáveis comuns a ComfyUI e Wan2GP. */
/** Texto falado sem "#" no começo das linhas (o Wan2GP ignora essas linhas como comentário). Função pura. */
export const wan2gpSafeText = (t: string) => t.replace(/^(\s*)#+\s*/gm, '$1');

function commonVars(c: ExecContext, side: { maxSide?: number; multiple?: number; megapixels?: number; exactAspect?: boolean }): Record<string, string | number> {
  const isThumb = c.step.kind === 'thumbnail';
  const aspect = isThumb ? THUMB_ASPECT : c.project.aspect;   // thumbnail sempre 16:9
  const { w, h } = ff.resolution(aspect);
  const vt = getVideoType(c.project.videoType);
  const seedBase = parseInt(crypto.createHash('md5').update(c.project.id).digest('hex').slice(0, 8), 16) % 2147483647;
  const size = side.exactAspect
    ? fitExactAspect(aspect, side.megapixels ?? 0.6, side.multiple ?? 32)
    : side.megapixels ? fitArea(w, h, side.megapixels, side.multiple ?? 8) : fitSize(w, h, side.maxSide ?? 1024, side.multiple ?? 8);
  const sceneSec = c.scene?.durationSec ?? 4;
  const total = c.project.scenes.reduce((a, x) => a + (x.durationSec ?? 4), 0) || c.project.targetDurationSec;
  return {
    prompt: isThumb ? thumbnailPrompt(c) : visualPrompt(c), negative: [vt?.negativePrompt, styleNegative(c.project)].filter(Boolean).join(', '), text: c.scene ? spokenText(c.scene) : c.project.idea,
    /* como dizer a fala (emoção do plano): templates de voz usam {{delivery}} */
    delivery: c.scene ? deliveryEnglish(c.scene) : 'natural and clear narration',
    /* efeitos sonoros por IA (Stable Audio 3): o que soa na cena e por quanto tempo */
    sfx_prompt: c.scene ? sfx.sfxAiPrompt(c.scene) : 'Sound effects and ambience only, no music, no speech.',
    sfx_seconds: clamp(Math.round(sceneSec * 10) / 10, 1, 120),
    /* seed em 32 bits: vários nós (OmniVoice, etc.) validam max=2147483647 e recusam o prompt inteiro */
    /* histórias (quadrinho, dorama, storyboard…): a MESMA semente em todas as cenas (defaults.storySeed) — semente
       aleatória por cena gerava artefatos ("pétalas") em parte das cenas do H3 Taomate */
    /* história: semente fixa do projeto (mesmo visual), mas "Refazer" (variation) precisa mudar — antes saía o MESMO clipe (cache do ComfyUI) */
    seed: (projectSeed(c.project, c.settings) ? (projectSeed(c.project, c.settings) + (c.scene?.variation ?? 0) * 7919) % 2147483647 : 0) || (seedBase + (c.scene?.index ?? 0) + (c.scene?.variation ?? 0) * 1000) % 2147483647, ...size,
    resolution: `${size.width}x${size.height}`,
    frames: Math.round(sceneSec * 24) + 1, fps: 24,
    seconds: clamp(Math.round(sceneSec * 2) / 2, 2, 15), seconds_int: clamp(Math.round(sceneSec), 2, 15), seconds_ceil: ceilSeconds(sceneSec),
    music_seconds: clamp(Math.round(total), 10, 360),
    style: `Instrumental background music for a ${vt?.label ?? 'video'} video, no vocals. ${c.project.idea}`.slice(0, 600),
    lyrics: '[Instrumental]',
    ...scoreVars(c, total),
    ...songVars(c),
  };
}

/** Trilha sonora de história/remix: estilo e estrutura do briefing musical (época, pedido do usuário, arco das cenas). */
function scoreVars(c: ExecContext, total: number): Record<string, string | number> {
  if (c.step.kind !== 'music' || c.scene || c.project.musicMode === 'song' || !wantsScore(c.project)) return {};
  const br = musicBrief(c.project, total);
  return { style: [br.style, c.project.musicStyle].filter(Boolean).join(', ').slice(0, 600), lyrics: br.lyrics };
}

/** Canção com letra (lyric video, música com lipsync): estilo e letra do script.md (TITLE/STYLE/LYRICS) em vez da trilha instrumental. */
function songVars(c: ExecContext): Record<string, string | number> {
  if (c.step.kind !== 'music' || !(c.step.params as Record<string, unknown> | undefined)?.['song']) return {};
  try {
    const parsed = parseLyricScript(fs.readFileSync(path.join(c.projectDir, 'script.md'), 'utf8'));
    if (!parsed.blocks.length) return {};
    return {
      style: [parsed.style, c.project.musicStyle, 'clear lead vocals, catchy chorus'].filter(Boolean).join('; ').slice(0, 600),
      lyrics: parsed.raw,
      music_seconds: clamp(Math.round(c.project.targetDurationSec || 60), 20, 360),
    };
  } catch { return {}; }
}

/** Retrato de referência de um personagem (assets/characters/<nome>.png), gerado uma vez com o workflow de imagem padrão. */
async function ensurePortrait(c: ExecContext, o: ExecutorOptions, client: ComfyClient, ch: { name: string; look: string }): Promise<string> {
  const file = portraitFile(c.projectDir, ch.name);
  /* foto do personagem anexada pelo usuário: é o retrato (sempre a mais recente) */
  const photo = characterPhoto(c.project, c.projectDir, ch.name);
  if (photo) {
    if (!fs.existsSync(file) || fs.statSync(file).mtimeMs < fs.statSync(photo).mtimeMs) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      await ff.run(c.settings.ffmpeg, ['-y', '-i', photo, '-frames:v', '1', file], c.signal);
      c.log(`retrato do personagem ${ch.name}: foto do usuário (${path.basename(photo)})`);
    }
    return file;
  }
  if (fs.existsSync(file)) return file;
  const wfName = c.settings.defaults?.imageWorkflow || 'krea2-turbo-t2i.json';
  const wfPath = resolveWorkflowPath(o.workflowsDir, c.settings, wfName);
  if (!fs.existsSync(wfPath)) throw new Error(`workflow de imagem não encontrado: ${wfName}`);
  const side = fs.existsSync(wfPath.replace(/\.json$/, '.map.json')) ? JSON.parse(fs.readFileSync(wfPath.replace(/\.json$/, '.map.json'), 'utf8')) : {};
  const vt = getVideoType(c.project.videoType);
  const vars: Record<string, string | number> = { ...commonVars(c, side), ...(side.vars ?? {}), prompt: portraitPrompt(ch, [vt?.stylePrompt, c.project.videoStyle].filter(Boolean).join('. ')) };
  const missing = placeholders(JSON.parse(fs.readFileSync(wfPath, 'utf8'))).filter((k) => !(k in vars));
  if (missing.length) throw new Error(`${wfName}: variável(is) sem valor: ${missing.join(', ')}`);
  c.log(`retrato do personagem ${ch.name} (${wfName})`);
  const pid = await client.submit(applyVariables(JSON.parse(fs.readFileSync(wfPath, 'utf8')), vars, side.mapping));
  const outs = collectOutputs(await client.waitFor(pid, c.signal, () => {}), side.outputNode).filter((f) => f.kind === 'images');
  if (!outs.length) throw new Error('ComfyUI não devolveu imagem');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await client.download(outs[0]!, file);
  return file;
}

const comfyExec = (o: ExecutorOptions): Executor => async (c) => {
  const b = c.binding as ComfyBinding;
  const server = c.settings.comfyServers.find((s) => s.id === b.server);
  if (!server) throw new Error(`servidor ComfyUI "${b.server}" não configurado`);
  /* música instrumental + geração local: YuE 2 com LoRA instrumental (sem voz) no lugar do texto→música */
  const instrumentalWf = c.step.kind === 'music' && b.workflow === 'yue2-text2music.json' && c.project.musicMode !== 'song' && fs.existsSync(path.join(o.workflowsDir, 'yue2-instrumental.json'));
  const wfFile = instrumentalWf ? 'yue2-instrumental.json' : b.workflow;
  if (instrumentalWf) c.log('música instrumental: usando yue2-instrumental.json (sem voz)');
  if (c.step.kind === 'music' && !c.scene && c.project.musicMode !== 'song' && wantsScore(c.project)) { const br = musicBrief(c.project); c.log(`trilha sonora: ${br.style.slice(0, 220)}… — arco: ${briefLog(br)}`); }
  const wfPath = resolveWorkflowPath(o.workflowsDir, c.settings, wfFile);
  if (!fs.existsSync(wfPath)) throw new Error(`workflow não encontrado: ${wfFile}`);
  const wf = JSON.parse(fs.readFileSync(wfPath, 'utf8'));
  if (isUiFormat(wf)) throw new Error(`${b.workflow} está no formato de interface; no ComfyUI use "Exportar (API)" / Save (API Format)`);
  const sidecar = wfPath.replace(/\.json$/, '.map.json');
  const side = fs.existsSync(sidecar) ? JSON.parse(fs.readFileSync(sidecar, 'utf8')) : {};
  const mapping = b.mapping ?? side.mapping;
  let outputNode = b.outputNode ?? side.outputNode;
  const client = new ComfyClient(server);
  const ping = await client.ping();
  if (!ping.ok) throw new Error(`ComfyUI "${server.id}" offline: ${ping.error}`);

  const vars: Record<string, string | number> = { ...commonVars(c, side), ...(side.vars ?? {}) };
  // áudio de referência (clonagem de voz): enviado ao ComfyUI e usado em {{ref_audio}}
  // diálogo: a voz do personagem da cena (elenco) vence a voz da rota
  const member = c.step.kind === 'narration' ? castFor(c.project, c.scene?.speaker) : undefined;
  if (member && !member.refAudio && c.scene?.speaker) c.log(`personagem "${member.speaker}" sem voz de referência no elenco — usando a voz da rota`);
  /* vídeo H3 com voz clonada (minimax-h3-ref2v-voice): a voz de quem fala na cena vira o <Audio 1> (ref_audios do nó);
     sem voz clonada para ela, o nó de áudio sai e a cena segue só com as imagens */
  let videoVoice: string | undefined;
  /* dublagem (padrão): a narração TTS da cena (voz clonada) é o <Audio 1> copiado na trilha; clonagem: a voz de referência */
  const dubAudio = c.step.kind === 'video' && h3Mode(c.project) === 'dub' && c.sceneDir ? sceneAudio(c.sceneDir) : undefined;
  if (c.step.kind === 'video' && placeholders(wf).includes('ref_audio')) {
    /* áudio interno: o H3 gera a voz sem referência */
    const v0 = h3Mode(c.project) === 'internal' ? undefined : dubAudio ?? (c.scene?.speaker ? castFor(c.project, c.scene.speaker)?.refAudio : c.project.narrationVoice?.refAudio);
    const v = v0 && fs.existsSync(v0) ? await h3RefAudio(c, v0) : undefined;
    if (v && h3SpeechScene(c.project, c.scene, b)) {
      videoVoice = v;
      vars['ref_audio'] = await client.upload(v);
      c.log(dubAudio ? `MiniMax H3: dublagem — a narração da cena (${path.basename(v)}) é o <Audio 1>; o H3 sincroniza os lábios` : `MiniMax H3: voz clonada ${path.basename(v)} como <Audio 1>${c.scene?.speaker ? ` (${c.scene.speaker})` : ' (narrador)'}`);
    } else {
      dropRefAudio(wf);
      c.log(`MiniMax H3: ${c.scene?.narration?.trim() ? `${c.scene?.speaker ?? 'o narrador'} sem voz clonada (elenco/voz do projeto)` : 'cena sem fala'} — vídeo só com as imagens de referência`);
    }
  }
  const refAudio: string | undefined = member?.refAudio || (c.step.kind === 'narration' ? c.project.narrationVoice?.refAudio : undefined) || (c.step.kind === 'video' ? undefined : b.refAudio || side.refAudio);
  if (refAudio) {
    if (!fs.existsSync(refAudio)) throw new Error(`áudio de referência não encontrado: ${refAudio}`);
    c.log(`voz de referência: ${path.basename(refAudio)}`);
    vars['ref_audio'] = await client.upload(refAudio);
  }
  // imagem de entrada (I2V): artefato da etapa 'image' da cena
  const prevImg = c.scene?.artifacts['image']?.find((f) => /\.(png|jpe?g|webp)$/i.test(f));
  const need = new Set(placeholders(wf));
  /* primeiro/último quadro: o storyboard/editor pode fixar o começo (firstFrame), o fim (lastFrame)
     e a continuidade (continuityFrom usa o fim da cena anterior). Sem escolha, vale a imagem gerada. */
  const firstFile = c.scene ? sceneFrameFile(c.project, c.scene, c.projectDir, 'first') : undefined;
  const firstImg = firstFile && fs.existsSync(firstFile) ? firstFile : prevImg;
  if (firstImg && (need.has('init_image') || need.has('first_frame') || need.has('last_frame'))) {
    const uploaded = await client.upload(firstImg);
    vars['init_image'] = uploaded;
    vars['first_frame'] = uploaded;
    const lastFile = c.scene ? sceneFrameFile(c.project, c.scene, c.projectDir, 'last') : undefined;
    const distinctLast = !!lastFile && fs.existsSync(lastFile) && path.resolve(lastFile) !== path.resolve(firstImg);
    vars['last_frame'] = distinctLast ? await client.upload(lastFile!) : uploaded;
    if (need.has('first_frame') && need.has('last_frame')) {
      c.log(distinctLast
        ? `frames: ${frameLabel(firstImg)} → ${frameLabel(lastFile!)}`
        : c.scene?.continuityFrom ? `continuidade: ${frameLabel(firstImg)} (fim da cena ${c.scene.continuityFrom})` : `loop: mesmo frame enviado como primeiro e último (${frameLabel(firstImg)})`);
    }
  }

  const missing = placeholders(wf).filter((k) => !(k in vars));
  if (missing.length) throw new Error(`${b.workflow}: variável(is) sem valor: ${missing.join(', ')}` +
    (missing.some((k) => k === 'init_image' || k === 'first_frame' || k === 'last_frame') ? ' (este workflow precisa da imagem da cena: etapa "image" antes)' : '') +
    (missing.includes('ref_audio') ? ' (defina refAudio no .map.json)' : ''));
  const graph = applyVariables(wf, vars, mapping);
  /* ESTILO DE ÉPOCA: LoRA de imagem no Z-Image (retratos, cenários) e de vídeo no MiniMax H3 (não no clone/troca de personagem) */
  {
    const per = projectPeriod(c.project);
    const fam = per ? graphFamily(graph as Record<string, { class_type?: string; inputs?: Record<string, unknown> }>) : undefined;
    const lora = fam === 'zimage' ? per?.imageLora : fam === 'h3' && !/clone|swap/i.test(`${c.project.skillId ?? ''} ${b.workflow ?? ''}`) ? per?.videoLora : undefined;
    if (per && lora) {
      let have = true;
      try { const info = await client.objectInfo() as Record<string, { input?: { required?: { lora_name?: unknown[] } } }>; const names = info['LoraLoaderModelOnly']?.input?.required?.lora_name?.[0]; have = !Array.isArray(names) || names.includes(lora.file); } catch { /* sem lista: tenta */ }
      if (!have) c.log(`estilo de época: LoRA ${lora.file} não está no ComfyUI (models/loras) — segue sem ela`);
      else if (injectModelLora(graph as Record<string, { class_type?: string; inputs?: Record<string, unknown> }>, lora)) c.log(`estilo de época (${per.label}): LoRA ${lora.file} ${lora.strength}`);
    }
  }
  /* NIJI REALISTA: estilo do projeto cita niji → LoRA CROWN Niji no MiniMax H3 (se estiver no ComfyUI) */
  if (libChars.SEMI_REAL.test(`${c.project.videoStyle ?? ''}`) && !/clone|swap/i.test(`${c.project.skillId ?? ''} ${b.workflow ?? ''}`)
    && graphFamily(graph as Record<string, { class_type?: string; inputs?: Record<string, unknown> }>) === 'h3') {
    let names: string[] = [];
    try { const info = await client.objectInfo() as Record<string, { input?: { required?: { lora_name?: unknown[] } } }>; const l = info['LoraLoaderModelOnly']?.input?.required?.lora_name?.[0]; if (Array.isArray(l)) names = l as string[]; } catch { /* sem lista */ }
    const file = names.find((n) => libChars.NIJI_LORA.test(n));
    if (!file) c.log('estilo Niji realista: LoRA CROWN Niji não está no ComfyUI (models/loras) — segue só com o prompt');
    else { 
      /* Niji realista = o visual da própria LoRA CROWN (foto com pele de porcelana); a cara de pintura vinha dos retratos */
      const strength = libChars.NIJI_PORES.test(`${c.project.videoStyle ?? ''}`) ? 0.45 : 0.8;   /* pele realista (poros): a CROWN alisa a pele — mais fraca */
      if (injectModelLora(graph as Record<string, { class_type?: string; inputs?: Record<string, unknown> }>, { file, strength })) c.log(`estilo ${libChars.NIJI_PHOTO.test(`${c.project.videoStyle ?? ''}`) ? 'Niji realista' : 'Niji semi-realista'}: LoRA ${file} ${strength}`);
    }
  }
  /* LoRAs DE VÍDEO ESCOLHIDAS PELO USUÁRIO (seletor de executor, ou ex.: "H3-Icy-real-v1_000004200" para realismo): parâmetro h3Lora da etapa ou do
     projeto — "arquivo" ou "arquivo:força" ou { file, strength }; várias separadas por vírgula. Só no MiniMax H3 e se existir no ComfyUI. */
  {
    const pp = (c.project as { params?: Record<string, unknown> }).params ?? {};
    const raw = ((c.step.params ?? {}) as Record<string, unknown>)['h3Lora'] ?? pp['h3Lora'];
    /* + as marcadas no seletor de executor (ComfyUI · MiniMax H3 → LoRAs adicionais de realismo/cinema) */
    const picked = ((b as { loras?: Array<{ file: string; strength: number }> }).loras ?? []);
    const list: Array<{ file: string; strength: number }> = [...picked, ...(Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(',') : raw ? [raw] : [])].flatMap((x) => {
      /* força NEGATIVA vale (ex.: MMH3-FocusSlider-V1:-4 = pouca profundidade de campo, fundo desfocado) */
      if (typeof x === 'string') { const m = /^\s*(.+?)(?::\s*(-?[\d.]+))?\s*$/.exec(x); const v = Number(m?.[2]); return m && m[1] ? [{ file: m[1], strength: m[2] !== undefined && Number.isFinite(v) && v !== 0 ? v : 0.8 }] : []; }
      const o = x as { file?: string; strength?: number }; const v = Number(o?.strength); return o?.file ? [{ file: o.file, strength: Number.isFinite(v) && v !== 0 ? v : 0.8 }] : [];
    });
    /* PADRÃO dos projetos realistas: LoRA de cinema H3电影感V2.0 a 0,85 (as marcadas pelo usuário vêm antes e valem com a força delas) */
    const cineOff = ((c.step.params ?? {}) as Record<string, unknown>)['h3CineLora'] === false || pp['h3CineLora'] === false || (b as { cineLora?: boolean }).cineLora === false;
    /* Niji realista (foto) também (pedido do usuário); o Niji semi-realista fica só com a CROWN */
    const cineWanted = !cineOff && (photoRealStyle(storyStyle(c.project, { video: true })) || (libChars.SEMI_REAL.test(String(c.project.videoStyle ?? '')) && libChars.NIJI_PHOTO.test(String(c.project.videoStyle ?? '')))) && !/clone|swap|viggle/i.test(`${c.project.skillId ?? ''} ${b.workflow ?? ''}`);
    if ((list.length || cineWanted) && graphFamily(graph as Record<string, { class_type?: string; inputs?: Record<string, unknown> }>) === 'h3') {
      let names: string[] = [];
      try { const info = await client.objectInfo() as Record<string, { input?: { required?: { lora_name?: unknown[] } } }>; const l = info['LoraLoaderModelOnly']?.input?.required?.lora_name?.[0]; if (Array.isArray(l)) names = l as string[]; } catch { /* sem lista: tenta o nome dado */ }
      const cine = cineWanted ? defaultCineLora(names) : undefined;
      if (cine) list.push({ file: cine, strength: CINE_LORA_STRENGTH });
      else if (cineWanted && names.length) c.log('LoRA de cinema padrão (H3电影感V2.0) não está no ComfyUI (models/loras) — segue sem ela');
      for (const l of list) {
        const want = l.file.replace(/\.safetensors$/i, '').toLowerCase();
        const file = names.length ? names.find((n) => n.replace(/\.safetensors$/i, '').toLowerCase() === want || n.replace(/\.safetensors$/i, '').toLowerCase().endsWith('/' + want) || n.replace(/\.safetensors$/i, '').toLowerCase().endsWith('\\' + want)) : (/\.safetensors$/i.test(l.file) ? l.file : l.file + '.safetensors');
        if (!file) c.log(`LoRA de vídeo ${l.file} não está no ComfyUI (models/loras) — segue sem ela`);
        else if (injectModelLora(graph as Record<string, { class_type?: string; inputs?: Record<string, unknown> }>, { file, strength: l.strength })) c.log(`LoRA de vídeo: ${file} ${l.strength}`);
      }
    }
  }
  /* prompt num nó separado (ex.: "Prompt"/PrimitiveStringMultiline do workflow do usuário): o texto vai para dentro do nó
     MiniMax, para a fala e as referências poderem ser inseridas — o resto do workflow fica idêntico */
  for (const n of Object.values(graph as Record<string, { class_type?: string; inputs?: Record<string, unknown> }>)) {
    if (!/^MiniMaxH3/i.test(n?.class_type ?? '') || !Array.isArray(n?.inputs?.['prompt'])) continue;
    const src = (graph as Record<string, { inputs?: Record<string, unknown> }>)[String((n.inputs!['prompt'] as unknown[])[0])];
    const v = src?.inputs?.['value'] ?? src?.inputs?.['text'] ?? src?.inputs?.['string'];
    if (typeof v === 'string') n.inputs!['prompt'] = v;
  }
  /* MiniMax H3 ref2v Full-Reference: os PLANOS da cena (escritos pelo harness) viram o prompt de uma linha e as
     referências (elenco em quadro, cenário, objetos, painel de composição) entram como <Picture N> */
  let ref2vDone = false;
  let nextSwapPass = 0;
  let sbKeyframe = ''; /* remix com storyboard do original: quadro-chave → H3 image-to-video (começa NELE) */ /* Character Swap com vários pares: a próxima passada (0 = nenhuma) */
  /* clone com vídeo de referência: sem planos escritos, a descrição da cena vira um plano único */
  if (c.step.kind === 'video' && c.scene && !c.scene.shots?.length && side.ref2vFull && (c.step.params as Record<string, unknown> | undefined)?.['refVideo']) {
    c.scene.shots = [{ t: 0, action: (c.scene.visualIntent || c.scene.title || '').trim() }];
    c.log('clone: a cena não tinha planos (shots) — a descrição da cena vira um plano único');
  }
  /* "o corpo" sem nome: vira o personagem morto das cenas vizinhas (retrato dele vai junto) */
  if (c.step.kind === 'video' && c.scene?.shots?.length && side.ref2vFull) {
    const body = nameTheBody(c.project, c.projectDir, c.scene);
    if (body) { c.scene.shots = body.shots; c.log(`o corpo da cena é ${body.name} (cenas vizinhas) — vai o retrato de ${body.name}`); }
  }
  if (c.step.kind === 'video' && c.scene?.shots?.length && side.ref2vFull) {
    const rnode = Object.entries(graph as Record<string, { class_type?: string; inputs?: Record<string, unknown> }>).find(([, n]) => n?.class_type === 'MiniMaxH3ReferenceToVideo');
    if (rnode) {
      allH3Prompts(c);
      /* clone (refVideo): cenário e objetos vêm do <Video 1> — a foto do cenário puxava a cena para outro lugar/enquadramento (gatos-sapecas-clone s01) */
      const refs = ref2vPictures(c.settings, c.project, c.projectDir, c.scene, { storyboard: (c.step.params as Record<string, unknown> | undefined)?.['storyboardI2v'] !== false && (c.step.params as Record<string, unknown> | undefined)?.['storyboard'] !== false, direct: !!(c.step.params as Record<string, unknown> | undefined)?.['refsDirect'], noSet: !!(c.step.params as Record<string, unknown> | undefined)?.['refVideo'] });
      /* CHARACTER SWAP (LoRA h3_character_swap): só o retrato do personagem novo entra, como <Picture 1> */
      /* Character Swap (LoRA) troca UMA pessoa: pedido com dois ou mais trocados (SAI 1/SAI 2) vai pelo vídeo-para-vídeo com as trocas em sequência */
      const swapPairs = (() => { try { return cloneSwapPairs(fs.readFileSync(path.join(c.projectDir, 'script.md'), 'utf8')).length; } catch { return 0; } })();
      /* Character Swap troca UMA pessoa por passada: com dois ou mais pares (SAI 1/SAI 2), uma passada por par, cada uma sobre o resultado da anterior */
      const charSwap = !!(c.step.params as Record<string, unknown> | undefined)?.['charSwap'];
      const swapPass = Math.max(1, Number((c as ExecContext & { swapPass?: number }).swapPass) || 1);
      const multiSwap = charSwap && swapPairs > 1;
      const passPairs = multiSwap ? (() => { try { return cloneSwapPairs(fs.readFileSync(path.join(c.projectDir, 'script.md'), 'utf8')); } catch { return []; } })() : [];
      if (multiSwap) { nextSwapPass = swapPass < passPairs.length ? swapPass + 1 : 0; c.log(`Character Swap: passada ${swapPass}/${passPairs.length}`); }
      if (charSwap) {
        /* quem entra: imagem enviada pelo usuário > item da biblioteca/projeto > retrato gerado */
        const pp = passPairs[swapPass - 1];
        const pname = pp?.entra?.split(/\s+[—-]\s+/)[0]?.trim().toUpperCase();
        const pi = pname ? refs.pictures.findIndex((p) => p.role === 'character' && p.name.trim().toUpperCase() === pname) : -1;
        const who = multiSwap && pi >= 0 ? { name: refs.pictures[pi]!.name, file: refs.files[pi]!, look: refs.identities.find((x) => x.name.trim().toUpperCase() === pname)?.look ?? '', from: `passada ${swapPass}/${passPairs.length}` } : cloneCharacterRef(c.settings, c.project, c.projectDir);
        if (multiSwap && pi < 0) c.log(`Character Swap: ${pname ?? 'personagem'} da passada ${swapPass} não está nas referências — usando o personagem do projeto`);
        if (who) {
          refs.pictures = [{ role: 'character', name: who.name, retention: 'fully_preserved', note: 'face, head, skin or fur, body and outfit; this single figure appears only once in the video, never duplicated' }];
          refs.files = [who.file];
          refs.identities = who.look ? [{ name: who.name, look: who.look.split(/,\s*|;\s*/).slice(0, 6).join(', ') }] : [];
          c.log(`Character Swap: personagem novo = ${who.name} — ${who.from}`);
        } else {
          const ci = refs.pictures.findIndex((p) => p.role === 'character');
          if (ci < 0) throw new Error('character swap: anexe a imagem do personagem (anexo "personagem"), escolha um item da biblioteca ou deixe a etapa de referências gerar o retrato');
          refs.pictures = [refs.pictures[ci]!]; refs.files = [refs.files[ci]!];
        }
      }
      /* VÍDEO-PARA-VÍDEO (clonar vídeo com o H3): o trecho do original desta cena vira <Video 1> e o 1º quadro dele, com o personagem
         novo (Qwen Image Swap no Wan2GP), vira o quadro de abertura */
      const v2v = !!(c.step.params as Record<string, unknown> | undefined)?.['refVideo'];
      let v2vClip = '';
      if (v2v && c.sceneDir) {
        const srcAtt = (c.project.attachments ?? []).find((a) => a.kind === 'video' && fs.existsSync(attachmentPath(c.projectDir, a)));
        if (!srcAtt) throw new Error('vídeo-para-vídeo: anexe o vídeo de origem ao projeto');
        const idx = c.project.scenes.findIndex((s) => s.id === c.scene!.id);
        const cs = Number(c.scene.clipStart);
        const start = Number.isFinite(cs) && c.scene.clipStart != null ? Math.max(0, cs) : c.project.scenes.slice(0, Math.max(0, idx)).reduce((t, s) => t + (Number(s.durationSec) || 0), 0);
        const dur = Number(vars['seconds']) || Number(c.scene.durationSec) || 5;
        const dir = path.join(c.sceneDir, 'v2v'); fs.mkdirSync(dir, { recursive: true });
        v2vClip = path.join(dir, 'source.mp4');
        const prevPass = (c as ExecContext & { swapSource?: string }).swapSource;
        if (prevPass && fs.existsSync(prevPass)) { v2vClip = prevPass; c.log(`Character Swap: passada ${swapPass} sobre o resultado da anterior`); }
        else await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-ss', start.toFixed(3), '-i', attachmentPath(c.projectDir, srcAtt), '-t', dur.toFixed(3), '-r', '24', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-c:a', 'aac', v2vClip], c.signal);
        const first = path.join(dir, 'first-frame.png');
        await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', v2vClip, '-frames:v', '1', first], c.signal);
        if (!charSwap) {
        /* VÁRIOS personagens trocados (SAI 1/ENTRA 1, SAI 2/ENTRA 2…): o quadro de abertura recebe as trocas em sequência,
           uma por personagem novo, cada uma no lugar do antigo correspondente (gatos-sapecas: os dois gatos) */
        let script = ''; try { script = fs.readFileSync(path.join(c.projectDir, 'script.md'), 'utf8'); } catch { /* sem roteiro */ }
        const pairs = cloneSwapPairs(script);
        const chars = refs.pictures.map((p, i) => ({ p, f: refs.files[i] })).filter((x) => x.p.role === 'character' && x.f).slice(0, Math.max(1, Math.min(3, pairs.length || 1)));
        /* quem do original ESTÁ no 1º quadro? (gatos-sapecas s02: só o laranja aparecia e a 2ª troca botou o laço da cinza nele)
           pergunta ao revisor = harness/LLM do projeto; sem resposta, troca todos como antes */
        let present: number[] | undefined;
        if (chars.length > 1 && pairs.length > 1) {
          const qb = (c.project.route?.steps ?? []).filter((st) => st.enabled !== false).flatMap((st) => st.bindings ?? []).find((bb) => bb.type === 'harness') as HarnessBinding | undefined;
          if (qb) {
            try {
              const hq = await resolveHarness(c.settings, qb, c.project.route?.harnessFallback);
              const prompt = `Look at the attached image. Which of these characters are VISIBLE in it (even partially)?\n${pairs.slice(0, chars.length).map((p, i) => `${i + 1}. ${swapTarget(p.sai)}`).join('\n')}\nAnswer ONLY JSON: {"present":[numbers]}`;
              const out = (await runHarness(hq.cfg, { cwd: dir, prompt, model: hq.model, effort: (qb.effort ?? hq.cfg.effort) as never, signal: c.signal, timeoutSec: 300,
                env: hq.id === 'antigravity' ? agyEnvForProject(c.settings, c.project) : undefined, images: [first], tools: isHttpHarness(hq.cfg) ? undefined : { roots: [dir], allowShell: false } })).stdout;
              present = parsePresent(out, chars.length);
              if (present) c.log(`quadro de abertura: aparecem ${present.length ? present.map((n) => chars[n - 1]!.p.name + ' (no lugar de ' + swapTarget(pairs[n - 1]!.sai) + ')').join(', ') : 'nenhum dos trocados'} — revisor ${hq.id}`);
            } catch (e) { if (c.signal.aborted) throw e; c.log(`quadro de abertura: revisor não respondeu (${(e as Error).message.slice(0, 120)}) — troca todos`); }
          }
        }
        let edited = first;
        for (const [ci, ch] of chars.entries()) {
          if (present && !present.includes(ci + 1)) continue;
          const idn = refs.identities.find((x) => x.name.trim().toUpperCase() === ch.p.name.trim().toUpperCase()) ?? refs.identities[ci];
          const sai = pairs[ci]?.sai;
          const who = `${ch.p.name}${idn?.look ? `, ${idn.look}` : ''}.${sai ? ` It replaces ${swapTarget(sai)}.` : ''}`;
          edited = await qwenSwapFrame(c, o, edited, [ch.f!], path.join(dir, chars.length > 1 ? `first-frame-edit-${ci + 1}.png` : 'first-frame-edit.png'), who);
          if (chars.length > 1) c.log(`quadro de abertura: ${ch.p.name} no lugar de ${sai ?? 'o personagem correspondente'} (${ci + 1}/${chars.length})`);
        }
        refs.pictures.unshift({ role: 'first_frame', name: 'opening frame', retention: 'fully_preserved' });
        refs.files.unshift(edited);
        }
        c.log(`vídeo-para-vídeo: trecho ${start.toFixed(1)}–${(start + dur).toFixed(1)} s do original como <Video 1>; 1º quadro editado como abertura`);
      }
      /* REMIX COM STORYBOARD DO ORIGINAL: o quadro-chave do plano do original, com o elenco novo (Qwen Image Swap), vira o quadro de ABERTURA.
         O guia desfocado era sugestão fraca e o H3 escolhia outro enquadramento (gatos-sapecas, 14/12). Desliga com storyboardKeyframes: false. */
      if (!v2v && c.sceneDir && /remix/i.test(c.project.skillId ?? '') && (c.step.params as Record<string, unknown> | undefined)?.['storyboardKeyframes'] !== false) {
        const oi = refs.pictures.findIndex((p) => p.role === 'panel' && p.note === 'original-frame');
        const orig = oi >= 0 ? (await originalOpeningFrame(c).catch(() => undefined)) ?? originalShotFrame(c.project, c.projectDir, c.scene) : undefined;
        /* STORYBOARD DO REMIX: o 1º quadro da cena no storyboard (gerado ou trocado por você) é a abertura — não refaz */
        const own = c.scene.firstFrame ? (path.isAbsolute(c.scene.firstFrame) ? c.scene.firstFrame : path.join(c.projectDir, c.scene.firstFrame)) : '';
        if ((oi >= 0 || remixByDescription(c.project)) && own && fs.existsSync(own)) {
          if (oi >= 0) { refs.pictures.splice(oi, 1); refs.files.splice(oi, 1); } refs.pictures.unshift({ role: 'first_frame', name: 'opening frame', retention: 'fully_preserved' }); refs.files.unshift(own); sbKeyframe = own;
          c.log('storyboard: o vídeo começa no 1º quadro da cena no storyboard');
        } else if (orig) {
          try {
            const kf = await storyboardKeyframe(c, o, orig, refs);
            if (kf) { refs.pictures.splice(oi, 1); refs.files.splice(oi, 1); refs.pictures.unshift({ role: 'first_frame', name: 'opening frame', retention: 'fully_preserved' }); refs.files.unshift(kf); sbKeyframe = kf; }
          } catch (e) { if (c.signal.aborted) throw e; c.log(`storyboard do original: quadro-chave falhou (${(e as Error).message.slice(0, 140)}) — segue com o guia desfocado`); }
        }
      }
      const inputs = (rnode[1].inputs ??= {});
      const used = Object.keys(inputs).filter((k) => /^ref_images\.ref_image_\d+$/.test(k)).length;
      const g = graph as Record<string, unknown>;
      let k = 0;
      for (const [fi, f0] of refs.files.slice(0, 9 - used).entries()) {
        /* personagem: de uma folha de várias vistas vai só a vista de frente (recorte, sem gerar imagem) — evita clones */
        const f = refs.pictures[fi]?.role === 'character' && !/--(?:folha(?:--frente|--costas)?|rosto)\.png$/i.test(f0) ? await singleViewOf(c.settings.ffmpeg, f0, path.join(c.projectDir, 'cache', 'ref-vista-unica'), c.log) : f0;
        /* referência direta do usuário: a imagem que vai para o H3 fica salva na Biblioteca como retrato e capa do item */
        if (refs.pictures[fi]?.role === 'character' && (c.step.params as Record<string, unknown> | undefined)?.['refsDirect']) {
          const pc = (c.project.characters ?? []).find((x) => x.name.trim().toUpperCase() === refs.pictures[fi]!.name.trim().toUpperCase());
          if (pc && !ADOPTED.has(`${pc.id}|${f}`)) {
            ADOPTED.add(`${pc.id}|${f}`);
            try { if (libChars.adoptReferencePortrait(c.settings, pc.id, f)) c.log(`biblioteca: referência de ${pc.name} salva como retrato e capa do item`); } catch (e) { c.log(`biblioteca: referência de ${pc.name} não foi salva (${(e as Error).message.slice(0, 80)})`); }
          }
        }
        const up = await client.upload(f);
        const nid = String(950 + k);
        g[nid] = { class_type: 'LoadImage', inputs: { image: up } };
        inputs[`ref_images.ref_image_${used + k + 1}`] = [nid, 0];
        k++;
      }
      /* voz de referência OPCIONAL: só falante com áudio cadastrado (elenco do projeto ou item da biblioteca);
         a etapa de vídeo pode desligar com params.voiceRefs = false */
      const voices: Array<{ name: string; audio: number }> = [];
      if ((c.step.params as Record<string, unknown> | undefined)?.['voiceRefs'] !== false) {
        const speakers = [...new Set(c.scene.shots.filter((s) => s.speaker && s.line).map((s) => s.speaker!.trim()))];
        for (const name of speakers) {
          if (voices.length >= 3) break;
          const src = voiceRefFile(c.settings, c.project, name, c.projectDir);
          if (!src) continue;
          try {
            const dir = path.join(c.projectDir, 'cache', 'ref-voz'); fs.mkdirSync(dir, { recursive: true });
            const clip = path.join(dir, `${name.replace(/[^\w-]+/g, '_')}-${crypto.createHash('sha1').update(`${src}|${fs.statSync(src).size}|${fs.statSync(src).mtimeMs}`).digest('hex').slice(0, 8)}.wav`);
            /* trecho de até 12 s (o H3 aceita áudio curto de referência) */
            if (!fs.existsSync(clip)) await ff.run(c.settings.ffmpeg, ['-y', '-i', src, '-t', '12', '-ac', '1', '-ar', '44100', clip], c.signal);
            const up = await client.upload(clip);
            const nid = String(980 + voices.length);
            g[nid] = { class_type: 'LoadAudio', inputs: { audio: up } };
            inputs[`ref_audios.ref_audio_${voices.length + 1}`] = [nid, 0];
            voices.push({ name, audio: voices.length + 1 });
            c.log(`voz de ${name}: ${src}`);
          } catch (e) { c.log(`voz de referência de ${name} indisponível (${(e as Error).message.slice(0, 100)}) — segue com a voz descrita`); }
        }
        if (voices.length) c.log(`MiniMax H3 ref2v: voz de referência — ${voices.map((v) => `${v.name} = <Audio ${v.audio}>`).join(', ')}`);
      }
      inputs['prompt'] = buildRef2vPrompt({
        /* v2v: fala e som vêm do <Video 1> — nada de fala nova no prompt */
        durationSec: Number(vars['seconds']) || c.scene.durationSec || 8, shots: v2vClip ? v2vShots(c) : talkShots(c.project, c.scene.id, c.scene.shots), style: storyStyle(c.project, { video: true }),
        setting: sceneSettingText(c.project as never, c.scene), wardrobe: refs.wardrobe, ages: refs.ages, soundscape: c.scene.soundscape, music: 'N/A',
        language: c.project.language, pictures: refs.pictures.slice(0, k), voices, identities: refs.identities, sourceVideo: !!v2vClip,
      });
      if (charSwap) {
        let sai = '';
        try { sai = /^SAI:\s*(.+)$/m.exec(fs.readFileSync(path.join(c.projectDir, 'script.md'), 'utf8'))?.[1]?.trim() ?? ''; } catch { /* sem roteiro */ }
        if (multiSwap && passPairs[swapPass - 1]) sai = swapTarget(passPairs[swapPass - 1]!.sai).replace(/^the\s+/i, '');
        const idn = refs.identities[0];
        inputs['prompt'] = [
          `Replace ${sai ? `${multiSwap ? 'the one' : 'the person'} in <Video 1> who is ${sai}` : 'the main character in <Video 1>'} with ${idn ? `${idn.name}, the character in <Picture 1>: ${idn.look}` : 'the character in <Picture 1>'}.`,
          "Keep the reference character's face, hair and clothing in every frame.",
          "Follow the source performance's pose, gaze, facial expression and movement at every moment, and the camera, cuts and timing of <Video 1>.",
          /* linha do tempo do original (escrita pelo plano de cenas olhando os quadros): o que acontece e a EXPRESSÃO em cada momento */
          /* SEM a linha do tempo do plano de cenas: ela descrevia o trecho errado (s01 = sofá; o original abre na mesa) e o H3 inventava esse plano */
          'Every shot, cut and camera framing comes from <Video 1>, from its first frame to its last.',
          'Only this one person changes: every other person in <Video 1> keeps their own face, body, clothing and actions.',
          'Preserve the scene and the sound of <Video 1>. No caption or subtitle text anywhere.',
        ].join(' ');
        c.log('MiniMax H3 Character Swap: <Video 1> = trecho do original, <Picture 1> = personagem novo (LoRA v1.5)');
      }
      if (v2vClip) {
        const gv = graph as Record<string, unknown>;
        /* trecho do original LEVE: 24 fps na resolução de saída levava o H3 local a mais de 40 min por cena (gatos-sapecas-clone, s01 interrompida 2x).
           24 fps em METADE do tamanho: ~4 min (teste s01, 15/12); params refVideoFps / refVideoScale mudam isso. */
        const vp = (c.step.params ?? {}) as Record<string, unknown>;
        const rfps = Math.max(6, Math.min(24, Number(vp['refVideoFps']) || 24)), rsc = Math.max(0.25, Math.min(1, Number(vp['refVideoScale']) || 0.5));
        const r16 = (n: number) => Math.max(16, Math.round((n * rsc) / 16) * 16);
        gv['990'] = { class_type: 'VHS_LoadVideoPath', inputs: { video: v2vClip, force_rate: rfps, custom_width: Number(vars['width']) ? r16(Number(vars['width'])) : 0, custom_height: Number(vars['height']) ? r16(Number(vars['height'])) : 0, frame_load_cap: 0, skip_first_frames: 0, select_every_nth: 1 } };
        c.log(`vídeo-para-vídeo: <Video 1> leve (${rfps} fps, ${Math.round(rsc * 100)}% do tamanho)`);
        inputs['ref_videos.ref_video_1'] = ['990', 0];
        inputs['ref_video_audios.ref_video_audio_1'] = ['990', 2];
      }
      /* cena sem fala: a fala de uma versão anterior da cena não pode ficar (tocava e esticava a cena na montagem) */
      if (c.sceneDir && !c.scene.shots.some((x) => x.line?.trim()) && !c.scene.narration?.trim()) {
        for (const f of ['narration.wav', 'words.json', '.from-video']) { try { fs.rmSync(path.join(c.sceneDir, 'audio', f), { force: true }); } catch { /* ignora */ } }
      }
      ref2vDone = true;
      c.log(`MiniMax H3 ref2v: ${c.scene.shots.length} plano(s), ${k} referência(s) (${refs.pictures.slice(0, k).map((p) => `${p.role === 'panel' ? 'painel' : p.name}`).join(', ') || 'nenhuma'}), semente ${vars['seed']}`);
      if (c.sceneDir) { fs.mkdirSync(path.join(c.sceneDir, 'clips'), { recursive: true }); fs.writeFileSync(path.join(c.sceneDir, 'clips', 'h3-prompt.txt'), String(inputs['prompt'])); }
    }
  }
  const castNames: string[] = [];
  /* dorama/história: retratos do elenco entram como referências extras do MiniMax H3 ref2video */
  if (!ref2vDone && c.step.kind === 'video' && c.scene && Number(side.castRefs) > 0) {
    const chars = charactersInScene(c.projectDir, c.scene, Number(side.castRefs));
    const uploads: string[] = [];
    for (const ch of chars) {
      try { uploads.push(await client.upload(await singleViewOf(c.settings.ffmpeg, await ensurePortrait(c, o, client, ch), path.join(c.projectDir, 'cache', 'ref-vista-unica'), c.log))); }
      catch (e) { c.log(`retrato de ${ch.name} indisponível (${(e as Error).message}) — segue sem ele`); }
    }
    if (injectCastRefs(graph as never, uploads, chars, String(vars['prompt'] ?? ''))) { castNames.push(...chars.slice(0, uploads.length).map((x) => x.name)); c.log(`elenco como referência: ${castNames.join(', ')}`); }
  }
  /* fala do MiniMax H3: a fala (com emoção) entra no próprio vídeo — "(S1) says: <d>[Idioma] …</d>" */
  /* na dublagem sem áudio para o nó (workflow sem LoadAudio ou cena sem narração), o vídeo sai sem fala e a narração TTS fica */
  const h3Talk = !ref2vDone && c.step.kind === 'video' && !!c.scene && isH3Video(b) && h3SpeechScene(c.project, c.scene, b) && (h3Mode(c.project) !== 'dub' || !!(dubAudio && videoVoice));
  if (h3Talk) {
    const node = Object.values(graph as Record<string, { class_type?: string; inputs?: Record<string, unknown> }>).find((n) => /^MiniMaxH3/i.test(n?.class_type ?? '') && typeof n?.inputs?.['prompt'] === 'string');
    const idx = c.scene!.speaker ? castNames.findIndex((n) => n.toLowerCase() === c.scene!.speaker!.toLowerCase()) + 1 : 0;
    if (node) { node.inputs!['prompt'] = addH3Speech(String(node.inputs!['prompt']), sceneSpeech(c.project, c.scene!, idx || undefined), videoVoice ? (dubAudio ? h3DubRef(idx || undefined, c.scene!.speaker) : h3AudioRef(idx || undefined, c.scene!.speaker ?? 'the narrator')) : undefined); c.log(`MiniMax H3: fala no vídeo${c.scene!.emotion ? ` (emoção: ${c.scene!.emotion})` : ''}`); }
  }
  /* REMIX COM STORYBOARD: o ref2v trata o quadro de abertura só como referência (começava em close); o H3 image-to-video
     (minimax-h3-flf, só o 1º quadro) começa EXATAMENTE nele. LoRA turbo FL2V em 4 passos (~1 min/cena). storyboardI2v: false desliga. */
  if (sbKeyframe && c.scene && (c.step.params as Record<string, unknown> | undefined)?.['storyboardI2v'] !== false) {
    const sp0 = (c.step.params ?? {}) as Record<string, unknown>;
    /* pi-H3 1.5 (Lakonik, nó ComfyUI-piFlow): destilação do FL2VA em 2/4 passos treinada para MANTER o 1º quadro (menos deriva/piscadas);
       o DWD prevê os pixels no último passo. Usado quando o nó e o adaptador existem no servidor; storyboardEngine: 'lightx2v' volta à LoRA turbo. */
    const piSteps = Number(sp0['storyboardSteps']) === 2 ? 2 : 4;
    const piAdapter = String(sp0['storyboardPiAdapter'] ?? `pi_h3_1_5_${piSteps}step_dwd_adapter_int8_convrot.safetensors`);
    const piWf = resolveWorkflowPath(o.workflowsDir, c.settings, 'minimax-h3-pih3-fl2v.json');
    /* PADRÃO: Taomate FL2VA (LoRA Taomate de 3 passos, só o 1º quadro) — bem mais leve que a LoRA turbo de 8 passos, que
       numa placa de 12 GB ficava minutos em "Model Initializing" e estourava a memória. storyboardEngine: 'pi' ou 'lightx2v' volta aos antigos. */
    /* PADRÃO 'pih3': o mesmo grafo FL2VA da Taomate com a LoRA pi-H3 1.5 de 4 passos no lugar da Taomate de 3 — a Taomate
       transformava lustres e luzes desfocadas em estrelas/flocos espalhados ('Aos 52': s008, s015–s026, s060…); o pi-H3 saiu limpo
       (mesmo quadro, pedido e semente), ~1 min a mais por cena. Sem o arquivo do pi-H3 no servidor, volta à Taomate. */
    /* motor: o da etapa (storyboardEngine), senão o das Configurações → ComfyUI (comfyH3Engine), senão pi-H3 */
    const engineReq = String(sp0['storyboardEngine'] ?? c.settings.comfyH3Engine ?? 'pih3');
    const PI_LORA = String(sp0['storyboardPiLora'] ?? 'pi_h3_1_5_4step_dwd_adapter_int8_convrot.safetensors');
    /* DWD UltraFrame (Relic Studios): 2 passos em baixa + upscale latente + 1 passo em 1080p, com áudio. Sem o nó/adaptador no servidor → pi-H3 */
    const ultraWf = resolveWorkflowPath(o.workflowsDir, c.settings, 'minimax-h3-ultraframe-fl2v.json');
    const ultraOk = engineReq === 'ultraframe' && fs.existsSync(ultraWf) && await client.hasNode('DWDUltraFrameLoader', 'adapter_name', 'DWD_Ultraframe.safetensors');
    if (engineReq === 'ultraframe' && !ultraOk) c.log('storyboard: UltraFrame pedido, mas o nó DWD UltraFrame ou o DWD_Ultraframe.safetensors não está no ComfyUI — usando o pi-H3');
    const engine0 = engineReq === 'ultraframe' && !ultraOk ? 'pih3' : engineReq;
    const engine = engine0 === 'pih3' && !(await client.hasNode('LoraLoaderModelOnly', 'lora_name', PI_LORA)) ? 'taomate' : engine0;
    const taoWf = engine === 'ultraframe' ? ultraWf : resolveWorkflowPath(o.workflowsDir, c.settings, 'minimax-h3-taomate-fl2va.json');
    const useTao = (engine === 'taomate' || engine === 'pih3' || engine === 'ultraframe') && fs.existsSync(taoWf);
    const usePi = !useTao && engine !== 'lightx2v' && fs.existsSync(piWf) && await client.hasNode('Load LakonLab Adapter', 'adapter_name', piAdapter);
    const flf = usePi ? piWf : resolveWorkflowPath(o.workflowsDir, c.settings, 'minimax-h3-flf.json');
    if (useTao) {
      const g3 = JSON.parse(fs.readFileSync(taoWf, 'utf8')) as Record<string, { class_type: string; inputs: Record<string, unknown> }>;
      if (engine === 'pih3') {
        for (const n of Object.values(g3)) {
          if (n.class_type === 'LoraLoaderModelOnly' && /taomate/i.test(String(n.inputs['lora_name']))) n.inputs['lora_name'] = PI_LORA;
          if (n.class_type === 'BasicScheduler') n.inputs['steps'] = 4;
        }
        c.log('storyboard: vídeo pelo MiniMax H3 com a LoRA pi-H3 (4 passos) — imagem limpa, sem os brilhos da Taomate');
      }
      if (engine === 'ultraframe') {
        /* cena em pé: preset 1080p retrato (1088x1920 ← 768x1344) */
        const portrait = (Number(vars['height']) || 0) > (Number(vars['width']) || 0);
        for (const n of Object.values(g3)) if (n.class_type === 'DWDUltraFrameConfig' && portrait) Object.assign(n.inputs, { resolution_preset: 'Portrait 1080p (1088x1920 <- 768x1344)', low_res_width: 768, low_res_height: 1344, high_res_width: 1088, high_res_height: 1920 });
        c.log(`storyboard: vídeo pelo MiniMax H3 DWD UltraFrame (2+1 passos, ${portrait ? '1088x1920' : '1920x1088'}, com áudio)`);
      }
      const w0 = Number(vars['width']) || 768, h0 = Number(vars['height']) || 1376;
      /* 1 MP, como o ResolutionSelector do workflow (16:9 → 1376×768) */
      const sc = Math.sqrt(1.048576e6 / (w0 * h0)), r32 = (n: number) => Math.max(256, Math.round((n * sc) / 32) * 32);
      const W = r32(w0), H = r32(h0);
      const keepLight = !c.project.visualStyle || /realis|live|foto|photo|cinem/i.test(String(c.project.visualStyle));
      const style0 = keepLight ? 'Live-action, photorealistic, natural light: the lighting, light direction, color temperature, contrast and exposure stay exactly as in the first frame for the whole video, like the original footage; no added color grading, no HDR look.' : storyStyle(c.project);
      const prompt0 = buildRef2vPrompt({ durationSec: Number(vars['seconds']) || c.scene.durationSec || 5, style: style0,
        setting: undefined, shots: scrubOldSet((originalContinuous(c) ? continuousShots(c.scene.shots ?? []) : c.scene.shots ?? []).map((x) => ({ ...x, action: stripWardrobe(x.action ?? '') }))),
        soundscape: c.scene.soundscape, music: 'N/A', language: c.project.language, pictures: [] } as never);
      const prompt = cleanFrameClause(prompt0).replace('integrated_multimodal_description:', 'integrated_multimodal_description: The video starts exactly on the given first frame: the same framing, camera angle, distance, character positions and set; every character keeps exactly the look it has in that frame. Nothing new appears on any character during the clip.');
      const fill: Record<string, unknown> = { '{{first_frame}}': await client.upload(sbKeyframe), '{{seconds}}': Number(vars['seconds']) || c.scene.durationSec || 5,
        '{{seed}}': Number(vars['seed']) || 1, '{{width}}': W, '{{height}}': H };
      for (const n of Object.values(g3)) for (const [k, v] of Object.entries(n.inputs ?? {})) {
        if (typeof v !== 'string') continue;
        if (v in fill) n.inputs[k] = fill[v];
        else if (v.includes('{{prompt}}')) n.inputs[k] = prompt;
      }
      /* CORTE NA CENA: o 1º quadro mostra só parte do elenco (close da CAMILA) e o 2º plano abre em quem não aparece nele —
         sem âncora o modelo INVENTAVA a Vera e o Henrique ("Aos 52", s004). Com corte, o vídeo também TERMINA no último quadro
         do storyboard (já com o elenco certo no lugar). storyboardLastFrame: false desliga. */
      const lastTao = c.scene.lastFrame ? (path.isAbsolute(c.scene.lastFrame) ? c.scene.lastFrame : path.join(c.projectDir, c.scene.lastFrame)) : '';
      const cutScene = (c.scene.shots ?? []).length > 1 && !originalContinuous(c);
      /* todos os nós I2V (o UltraFrame tem dois: baixa e alta resolução), cada um com o último quadro no tamanho dele */
      const i2vNodes = Object.entries(g3).filter(([, n]) => n.class_type === 'MiniMaxH3ImageToVideo');
      if (cutScene && lastTao && fs.existsSync(lastTao) && i2vNodes.length && sp0['storyboardLastFrame'] !== false) {
        g3['900'] = { class_type: 'LoadImage', inputs: { image: await client.upload(lastTao) } };
        i2vNodes.forEach(([, n], j) => {
          const id = String(901 + j);
          g3[id] = { class_type: 'ImageScale', inputs: { image: ['900', 0], upscale_method: 'lanczos', width: engine === 'ultraframe' ? n.inputs['width'] : W, height: engine === 'ultraframe' ? n.inputs['height'] : H, crop: 'center' } };
          n.inputs['last_frame'] = [id, 0];
        });
        c.log('storyboard: cena com corte — o vídeo termina no último quadro do storyboard (elenco certo no plano seguinte)');
      }
      for (const k of Object.keys(graph as object)) delete (graph as Record<string, unknown>)[k];
      Object.assign(graph as object, g3);
      outputNode = String(JSON.parse(fs.readFileSync(taoWf.replace(/\.json$/, '.map.json'), 'utf8') || '{}').outputNode ?? '5');
      if (c.sceneDir) { fs.mkdirSync(path.join(c.sceneDir, 'clips'), { recursive: true }); fs.writeFileSync(path.join(c.sceneDir, 'clips', 'h3-prompt.txt'), prompt); }
      c.log(engine === 'ultraframe' ? 'storyboard do original: H3 UltraFrame a partir do quadro-chave (1080p)' : `storyboard do original: H3 ${engine === 'pih3' ? 'pi-H3 4 passos' : 'Taomate 3 passos'} a partir do quadro-chave (${W}x${H})`);
    } else if (fs.existsSync(flf)) {
      const g2 = JSON.parse(fs.readFileSync(flf, 'utf8')) as Record<string, { class_type: string; inputs: Record<string, unknown> }>;
      /* ÚLTIMO QUADRO do storyboard: o pi-H3 FL2V termina nele (o plano chega onde o original chega); sem ele, só o 1º */
      const lastOwn = c.scene.lastFrame ? (path.isAbsolute(c.scene.lastFrame) ? c.scene.lastFrame : path.join(c.projectDir, c.scene.lastFrame)) : '';
      const useLast = !!lastOwn && fs.existsSync(lastOwn) && !!g2['8'] && !!g2['23'] && sp0['storyboardLastFrame'] !== false;
      if (!useLast) { delete g2['8']; delete g2['23']; delete g2['12']!.inputs['last_frame']; }
      const w0 = Number(vars['width']) || 768, h0 = Number(vars['height']) || 1376;
      /* ~0,9 MP (768p, a resolução da LoRA turbo): a 0,6 MP o vídeo saía borrado (lutadoras s01) */
      const mp = Math.max(0.3, Math.min(1.6, Number(((c.step.params ?? {}) as Record<string, unknown>)['storyboardMegapixels']) || 0.9));
      const sc = Math.sqrt(mp * 1e6 / (w0 * h0)), r32 = (n: number) => Math.max(256, Math.round((n * sc) / 32) * 32);
      const W = r32(w0), H = r32(h0);
      const sp = (c.step.params ?? {}) as Record<string, unknown>;
      /* ILUMINAÇÃO DO ORIGINAL: "rich color grading" do estilo padrão deixava a luz artificial (HDR, contraste alto); com o quadro-chave
         a luz, a cor e a exposição são as do 1º quadro — salvo pedido de outro estilo visual no projeto */
      const keepLight = !c.project.visualStyle || /realis|live|foto|photo|cinem/i.test(String(c.project.visualStyle));
      const style0 = keepLight ? 'Live-action, photorealistic, natural light: the lighting, light direction, color temperature, contrast and exposure stay exactly as in the first frame for the whole video, like the original footage; no added color grading, no HDR look, no glow, no oversharpening' : storyStyle(c.project, { video: true });
      const prompt0 = buildRef2vPrompt({ durationSec: Number(vars['seconds']) || c.scene.durationSec || 5, style: style0,
        /* o quadro-chave JÁ é a sala: nenhuma sala em texto (a antiga fazia voltar ao original; a nova, com detalhes que o quadro não mostra, fazia o fundo trocar no meio) */
        setting: undefined, shots: scrubOldSet((originalContinuous(c) ? continuousShots(c.scene.shots ?? []) : c.scene.shots ?? []).map((x) => ({ ...x, action: stripWardrobe(x.action ?? '') }))),
        soundscape: c.scene.soundscape, music: 'N/A', language: c.project.language, pictures: [] } as never);
      const prompt = cleanFrameClause(prompt0).replace('integrated_multimodal_description:', 'integrated_multimodal_description: The video starts exactly on the given first frame: the same framing, camera angle, distance, character positions and set; every character keeps exactly the look it has in that frame. Nothing new appears on any character during the clip: no muzzle, mask, helmet, armor piece, jewelry or object that is not already visible in the first frame (ignore such items in the descriptions below if the frame does not show them). The background, room, walls, window, furniture and decor stay exactly as in that frame for the whole video, unchanged (ignore any other set description). No captions, subtitles, watermarks, logos or written text anywhere.');
      g2['7']!.inputs['image'] = await client.upload(sbKeyframe);
      if (useLast) { g2['8']!.inputs['image'] = await client.upload(lastOwn); Object.assign(g2['23']!.inputs, { width: W, height: H }); }
      g2['10']!.inputs['value'] = Number(vars['seconds']) || c.scene.durationSec || 5;
      Object.assign(g2['12']!.inputs, { prompt, width: W, height: H }); Object.assign(g2['22']!.inputs, { width: W, height: H });
      g2['13']!.inputs['noise_seed'] = Number(vars['seed']) || 1;
      if (usePi) {
        g2['30']!.inputs['adapter_name'] = piAdapter; g2['15']!.inputs['steps'] = piSteps;
      } else {
        g2['30'] = { class_type: 'LoraLoaderModelOnly', inputs: { lora_name: String(sp['storyboardLora'] ?? ((Number(sp['storyboardSteps']) || 8) >= 6 ? 'minimax_h3_lightx2v_fl2v_turbo_8step_alpha8_v1.0_bf16.safetensors' : 'minimax_h3_lightx2v_fl2v_turbo_4step_alpha128_v1.0_768p_bf16.safetensors')), strength_model: 1, model: ['1', 0] } };
        g2['2']!.inputs['model'] = ['30', 0];
        g2['15']!.inputs['steps'] = Math.max(2, Math.min(20, Number(sp['storyboardSteps']) || 8)); g2['14']!.inputs['sampler_name'] = 'er_sde';
      }
      g2['21']!.inputs['filename_prefix'] = 'video/MiniMax_H3_storyboard';
      for (const k of Object.keys(graph as object)) delete (graph as Record<string, unknown>)[k];
      Object.assign(graph as object, g2);
      outputNode = '21';
      if (c.sceneDir) { fs.mkdirSync(path.join(c.sceneDir, 'clips'), { recursive: true }); fs.writeFileSync(path.join(c.sceneDir, 'clips', 'h3-prompt.txt'), prompt); }
      c.log(`storyboard do original: H3 image-to-video a partir do quadro-chave${useLast ? ' até o último quadro do storyboard' : ''} (${W}x${H}, ${usePi ? 'pi-H3 1.5 DWD' : 'LoRA turbo'}, ${g2['15']!.inputs['steps']} passos)`);
    }
  }
  /* workflows com VÁRIOS nós ref2v (UltraFrame: fase em baixa e em alta resolução): as referências, as vozes e o prompt do
     primeiro valem para todos; UltraFrame em projeto vertical sai em Portrait 1080p */
  {
    const gg = graph as Record<string, { class_type?: string; inputs?: Record<string, unknown> }>;
    const refNodes = Object.values(gg).filter((n) => n?.class_type === 'MiniMaxH3ReferenceToVideo');
    if (refNodes.length > 1) {
      const src = refNodes[0]!.inputs ?? {};
      for (const n of refNodes.slice(1)) {
        n.inputs ??= {};
        for (const [k, v] of Object.entries(src)) if (/^ref_(images|audios)\./.test(k) || k === 'prompt') n.inputs[k] = v;
      }
    }
    if (c.project.aspect === '9:16') for (const n of Object.values(gg)) if (n?.class_type === 'DWDUltraFrameConfig' && !/^Portrait/.test(String(n.inputs?.['resolution_preset'] ?? '')))
      Object.assign(n.inputs ??= {}, { resolution_preset: 'Portrait 1080p (1088x1920 <- 768x1344)', low_res_width: 768, low_res_height: 1344, high_res_width: 1088, high_res_height: 1920 });
  }
  saveScenePrompt(c, graphPrompts(graph as Record<string, { class_type?: string; inputs?: Record<string, unknown> }>), `ComfyUI ${b.workflow ?? ''}`);
  const pid = await client.submit(graph);
  c.log(`ComfyUI prompt_id=${pid}`);
  const entry = await client.waitFor(pid, c.signal, (pct) => c.log(`ComfyUI ${pct}%`));
  const outs = collectOutputs(entry, outputNode);
  if (outs.length === 0) throw new Error('ComfyUI não retornou arquivos de saída');
  const dest = primaryFile(c.step.kind, c);
  const audioKind = c.step.kind === 'narration' || c.step.kind === 'music' || c.step.kind === 'sfx';
  const pick = outs.find((f) => (c.step.kind === 'image' || c.step.kind === 'thumbnail' ? f.kind === 'images'
    : audioKind ? f.kind === 'audio' : f.kind !== 'audio')) ?? outs[0]!;
  const finalDest = audioKind || c.step.kind === 'video'
    ? dest.replace(/\.\w+$/, path.extname(pick.filename) || path.extname(dest)) : dest;
  await client.download(pick, finalDest);
  /* Character Swap, várias trocas: o resultado desta passada vira o <Video 1> da próxima */
  if (nextSwapPass && c.sceneDir) {
    const keep = path.join(c.sceneDir, 'v2v', `swap-pass-${nextSwapPass - 1}.mp4`);
    fs.copyFileSync(finalDest, keep);
    c.log(`Character Swap: passada ${nextSwapPass - 1} pronta — seguindo para a ${nextSwapPass}`);
    return comfyExec(o)({ ...c, swapPass: nextSwapPass, swapSource: keep } as ExecContext);
  }
  if (c.step.kind === 'narration') await trimNarration(c, finalDest);
  if (h3Talk && !dubAudio) await keepVideoSpeech(c, finalDest, o.toolsDir ?? path.resolve(__dirname, '../../tools'));
  /* ref2v com fala: confere a fala transcrita × roteiro; muda, cortada ou a mais → nova tomada com semente +1, +2 (fica a melhor) */
  /* clone (refVideo): o som é o do ORIGINAL — não há fala do roteiro a conferir (a narração do roteiro gerava tomadas à toa) */
  if (ref2vDone && c.scene?.narration?.trim() && c.sceneDir && !(c.step.params as Record<string, unknown> | undefined)?.['refVideo']) {
    const tools = o.toolsDir ?? path.resolve(__dirname, '../../tools');
    await keepVideoSpeech(c, finalDest, tools);
    const heard = () => { try { return String(JSON.parse(fs.readFileSync(wordsPath(c.sceneDir!), 'utf8')).text ?? ''); } catch { return undefined; } };
    const h0 = heard();
    let best = h0 === undefined ? { score: 1, why: '' } : speechScore(h0, c.scene.narration);
    const takeFiles = [finalDest, path.join(c.sceneDir, 'audio', 'narration.wav'), wordsPath(c.sceneDir)];
    const bak = (f: string) => path.join(c.sceneDir!, '.takes', `best-${path.basename(f)}`);
    const seedNodes = Object.values(graph as Record<string, { inputs?: Record<string, unknown> }>).filter((n) => typeof n?.inputs?.['noise_seed'] === 'number' || typeof n?.inputs?.['seed'] === 'number');
    const seed0 = Number(vars['seed']) || 1;
    /* FALA LONGA DEMAIS para o clipe (o fim sai cortado, mas a maior parte foi dita): outra semente não resolve — s004 do
       "Aos 52": 63% → 66% → 66% em 3 tomadas de 7 min cada. Só refaz quando a fala saiu errada/muda/curta de verdade. */
    const tooLong = (w: string) => /^fim da fala cortado/.test(w) && best.score >= 0.5;
    if (best.score < 0.8 && tooLong(best.why)) c.log(`MiniMax H3: cena ${c.scene.id} — ${best.why}: a fala é longa para o clipe; nova tomada não resolve — mantida`);
    for (let take = 2; take <= 3 && best.score < 0.8 && !tooLong(best.why) && !c.signal.aborted; take++) {
      c.log(`MiniMax H3: cena ${c.scene.id} — ${best.why || 'fala diferente do roteiro'} — nova tomada ${take}/3 (semente ${seed0 + take - 1})`);
      fs.mkdirSync(path.join(c.sceneDir, '.takes'), { recursive: true });
      for (const f of takeFiles) { try { if (fs.existsSync(f)) fs.copyFileSync(f, bak(f)); else fs.rmSync(bak(f), { force: true }); } catch { /* opcional */ } }
      try {
        for (const n of seedNodes) { if (typeof n.inputs!['noise_seed'] === 'number') n.inputs!['noise_seed'] = (seed0 + take - 1) % 2147483647; if (typeof n.inputs!['seed'] === 'number') n.inputs!['seed'] = (seed0 + take - 1) % 2147483647; }
        const pid2 = await client.submit(graph);
        const e2 = await client.waitFor(pid2, c.signal, (pct) => c.log(`ComfyUI ${pct}%`));
        const o2 = collectOutputs(e2, outputNode).find((f) => f.kind !== 'audio');
        if (!o2) throw new Error('sem arquivo de vídeo');
        await client.download(o2, finalDest);
        await keepVideoSpeech(c, finalDest, tools);
        const h = heard();
        const sc = h === undefined ? { score: 1, why: '' } : speechScore(h, c.scene.narration);
        if (sc.score > best.score) { c.log(`MiniMax H3: tomada ${take} melhor (${Math.round(sc.score * 100)} contra ${Math.round(best.score * 100)})`); best = sc; }
        else { for (const f of takeFiles) { try { if (fs.existsSync(bak(f))) fs.copyFileSync(bak(f), f); } catch { /* opcional */ } } c.log(`MiniMax H3: tomada ${take} não ficou melhor — mantida a anterior`); }
      } catch (e) {
        for (const f of takeFiles) { try { if (fs.existsSync(bak(f))) fs.copyFileSync(bak(f), f); } catch { /* opcional */ } }
        if (c.signal.aborted) throw e;
        c.log(`MiniMax H3: nova tomada falhou (${(e as Error).message.slice(0, 120)}) — mantida a anterior`);
      }
    }
    if (best.score < 0.8) c.log(`⚠ MiniMax H3: cena ${c.scene.id} ficou com a fala imperfeita (${best.why}) — confira na revisão`);
  }
  /* PENSAMENTO com o rosto à vista: o H3 mexe a boca sempre que há fala no pedido (teste Manara s10, plano médio lendo a carta).
     2ª passada SEM fala (boca fechada) e a voz interior da 1ª passada entra por cima: mesma voz, boca parada. */
  if (ref2vDone && c.scene && c.sceneDir && isThought(c.scene) && !(c.scene.shots ?? []).filter((x) => x.line).every((x) => distantShot(x)) && !c.signal.aborted) {
    const node = Object.values(graph as Record<string, { class_type?: string; inputs?: Record<string, unknown> }>).find((n) => /^MiniMaxH3/i.test(n?.class_type ?? '') && typeof n?.inputs?.['prompt'] === 'string');
    const silent = node ? silentThoughtPrompt(String(node.inputs!['prompt'])) : undefined;
    if (node && silent) {
      const voiced = path.join(c.sceneDir, 'clips', `pensamento-voz${path.extname(finalDest)}`);
      const mute = path.join(c.sceneDir, 'clips', `pensamento-mudo${path.extname(finalDest)}`);
      try {
        fs.copyFileSync(finalDest, voiced);
        node.inputs!['prompt'] = silent;
        fs.writeFileSync(path.join(c.sceneDir, 'clips', 'h3-prompt-pensamento.txt'), silent);
        c.log(`MiniMax H3: cena ${c.scene.id} é pensamento — 2ª passada sem fala (boca fechada); a voz interior vem da 1ª`);
        const pid3 = await client.submit(graph);
        const e3 = await client.waitFor(pid3, c.signal, (pct) => c.log(`ComfyUI ${pct}%`));
        const o3 = collectOutputs(e3, outputNode).find((f) => f.kind !== 'audio');
        if (!o3) throw new Error('sem arquivo de vídeo');
        await client.download(o3, mute);
        await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', mute, '-i', voiced, '-map', '0:v:0', '-map', '1:a:0?', '-c', 'copy', '-shortest', finalDest], c.signal);
        c.log(`MiniMax H3: cena ${c.scene.id} — imagem da passada muda + voz interior da passada falada`);
      } catch (e) {
        if (c.signal.aborted) throw e;
        try { if (fs.existsSync(voiced)) fs.copyFileSync(voiced, finalDest); } catch { /* mantém a 1ª */ }
        c.log(`aviso: 2ª passada do pensamento falhou (${(e as Error).message.slice(0, 120)}) — fica a 1ª (boca pode mexer)`);
      }
    }
  }
  /* REVISÃO VISUAL (o app revisa cada cena): flocos/pontos de luz e clones → nova tomada com outra semente (até 2), fica a melhor */
  const vqaParams = c.step.params as Record<string, unknown> | undefined;
  /* REVISOR = harness/LLM DO PROJETO (etapa de revisão da rota; senão a do plano de cenas). Ligado por padrão; desliga com visualQa: false */
  const qaStep = (c.project.route?.steps ?? []).filter((st) => st.enabled !== false && st.bindings?.some((bb) => bb.type === 'harness'));
  const qaBind = (qaStep.find((st) => st.kind === 'review') ?? qaStep.find((st) => st.kind === 'scene_plan') ?? qaStep[0])?.bindings.find((bb) => bb.type === 'harness') as HarnessBinding | undefined;
  if (ref2vDone && c.scene && c.sceneDir && !vqaParams?.['refVideo'] && c.settings.defaults?.visualQa !== false && qaBind && !c.signal.aborted) {
    const tools = o.toolsDir ?? path.resolve(__dirname, '../../tools');
    const qaDir = path.join(c.sceneDir, '.qa'); fs.mkdirSync(qaDir, { recursive: true });
    const cast = castInShots(c.projectDir, c.scene).map((x) => x.name);
    const review = async (clip: string, tag: string) => {
      const dur = await ff.duration(c.settings.ffprobe, clip).catch(() => 0);
      if (!(dur > 0)) return undefined;
      const sheet = path.join(qaDir, `${tag}-folha.jpg`);
      await ff.run(c.settings.ffmpeg, ['-y', '-i', clip, '-vf', `fps=6/${dur.toFixed(2)},scale=512:-2,tile=3x2`, '-frames:v', '1', sheet], c.signal);
      const frames: string[] = [];
      for (const [i, at] of [0.3, 0.55, 0.85].entries()) {
        const f = path.join(qaDir, `${tag}-q${i + 1}.jpg`);
        await ff.run(c.settings.ffmpeg, ['-y', '-ss', (dur * at).toFixed(2), '-i', clip, '-frames:v', '1', '-vf', 'scale=1024:-2', f], c.signal);
        frames.push(f);
      }
      const hq = await resolveHarness(c.settings, qaBind, c.project.route?.harnessFallback);
      const ask = async (prompt: string, images: string[]) => {
        const r = await runHarness(hq.cfg, { cwd: qaDir, prompt, model: hq.model, effort: (qaBind.effort ?? hq.cfg.effort) as never, signal: c.signal, timeoutSec: 600,
          env: hq.id === 'antigravity' ? agyEnvForProject(c.settings, c.project) : undefined, images, tools: isHttpHarness(hq.cfg) ? undefined : { roots: [qaDir], allowShell: false } });
        /* sem resposta: diz o MOTIVO (cota do Antigravity esgotada aparecia só como "sem JSON" e nenhuma cena era revisada) */
        if (!String(r.stdout ?? '').trim()) { const err = String((r as { stderr?: string }).stderr ?? '').split('\n').find((l) => l.trim()) ?? ''; if (err) c.log(`revisor: ${hq.id} não respondeu — ${err.slice(0, 200)}`); }
        return r.stdout;
      };
      c.log(`revisor: ${hq.id}${hq.model ? '/' + hq.model : ''} (harness do projeto)`);
      return judgeClipWith(ask, sheet, frames, cast, c.log, `${hq.id}${hq.model ? '/' + hq.model : ''}`, { extrasOk: (!!c.sceneDir && fs.existsSync(path.join(c.sceneDir, 'storyboard', 'keyframe.png'))) || crowdAsked(c.scene) });
    };
    let qa = await review(finalDest, 't1');
    if (qa) c.log(`Revisão visual ${c.scene.id}: ${qa.why}${qa.people.length ? ` (pessoas por quadro: ${qa.people.join('/')})` : ''}`);
    /* PARTÍCULAS + imagem de cenário: a imagem do cenário é a causa (teste 06/12: consultório com diplomas, cartazes e frascos → pontos de luz em
       qualquer texto e semente; sem a imagem, limpo). O cenário passa a ir só por texto (projeto inteiro) e a cena é gerada de novo. */
    if (qa?.particles && c.scene.location && ref2vPictures(c.settings, c.project, c.projectDir, c.scene).pictures.some((x) => x.role === 'location')) {
      const loc = c.scene.location;
      c.project.h3NoImageLocations = [...new Set([...(c.project.h3NoImageLocations ?? []), loc])];
      try { const pj = path.join(c.projectDir, 'project.json'); const j = JSON.parse(fs.readFileSync(pj, 'utf8')) as Record<string, unknown>; j['h3NoImageLocations'] = c.project.h3NoImageLocations; fs.writeFileSync(pj, JSON.stringify(j, null, 2)); } catch { /* fica na memória da execução */ }
      c.log(`Revisão visual: partículas na cena ${c.scene.id} — a imagem do cenário "${loc}" gera pontos de luz no MiniMax H3; daqui em diante esse cenário vai só por texto. Gerando de novo sem a imagem.`);
      return comfyExec(o)(c);
    }
    /* CORPO EM CENA + CLONE: o revisor achou duas pessoas iguais (o morto em pé ao lado do corpo) — só planos fechados e gera de novo */
    if (qa?.duplicates && !c.scene.bodyCloseUps) {
      const closed = closeShotsForBody(c.scene.shots ?? [], cast);
      if (closed) {
        c.scene.shots = closed; c.scene.bodyCloseUps = true;
        try { const pj = path.join(c.projectDir, 'project.json'); const j = JSON.parse(fs.readFileSync(pj, 'utf8')) as { scenes?: Array<Record<string, unknown>> }; const sj = j.scenes?.find((x) => x['id'] === c.scene!.id); if (sj) { sj['shots'] = closed; sj['bodyCloseUps'] = true; fs.writeFileSync(pj, JSON.stringify(j, null, 2)); } } catch { /* fica só na memória */ }
        c.log(`Revisão visual: clone na cena ${c.scene.id}, que tem um corpo — o H3 põe o morto em pé no plano aberto; a cena passa a usar só close e médio-close. Gerando de novo.`);
        return comfyExec(o)(c);
      }
    }
    const speechNow = () => { try { const t = String(JSON.parse(fs.readFileSync(wordsPath(c.sceneDir!), 'utf8')).text ?? ''); return c.scene!.narration?.trim() ? speechScore(t, c.scene!.narration).score : 1; } catch { return 1; } };
    const takeFiles = [finalDest, path.join(c.sceneDir, 'audio', 'narration.wav'), wordsPath(c.sceneDir)];
    const bak = (f: string) => path.join(qaDir, `best-${path.basename(f)}`);
    const seedNodes = Object.values(graph as Record<string, { inputs?: Record<string, unknown> }>).filter((n) => typeof n?.inputs?.['noise_seed'] === 'number' || typeof n?.inputs?.['seed'] === 'number');
    const seed0 = Number(vars['seed']) || 1;
    for (let take = 2; take <= 3 && qa && clipDefectScore(qa) > 0 && !c.signal.aborted; take++) {
      const seed = (seed0 + 100 + take) % 2147483647;
      c.log(`Revisão visual: cena ${c.scene.id} reprovada (${qa.why}) — nova tomada ${take}/3 (semente ${seed})`);
      const speech0 = speechNow();
      for (const f of takeFiles) { try { if (fs.existsSync(f)) fs.copyFileSync(f, bak(f)); else fs.rmSync(bak(f), { force: true }); } catch { /* opcional */ } }
      const restore = () => { for (const f of takeFiles) { try { if (fs.existsSync(bak(f))) fs.copyFileSync(bak(f), f); } catch { /* opcional */ } } };
      try {
        for (const n of seedNodes) { if (typeof n.inputs!['noise_seed'] === 'number') n.inputs!['noise_seed'] = seed; if (typeof n.inputs!['seed'] === 'number') n.inputs!['seed'] = seed; }
        const pid2 = await client.submit(graph);
        const e2 = await client.waitFor(pid2, c.signal, (pct) => c.log(`ComfyUI ${pct}%`));
        const o2 = collectOutputs(e2, outputNode).find((f) => f.kind !== 'audio');
        if (!o2) throw new Error('sem arquivo de vídeo');
        await client.download(o2, finalDest);
        if (c.scene.narration?.trim()) await keepVideoSpeech(c, finalDest, tools);
        const qa2 = await review(finalDest, `t${take}`);
        const better = qa2 && clipDefectScore(qa2) < clipDefectScore(qa) && speechNow() >= Math.min(0.8, speech0) - 0.05;
        if (better) { c.log(`Revisão visual: tomada ${take} melhor (${qa2!.why})`); qa = qa2; }
        else { restore(); c.log(`Revisão visual: tomada ${take} não ficou melhor (${qa2?.why ?? 'sem revisão'}) — mantida a anterior`); }
      } catch (e) {
        restore();
        if (c.signal.aborted) throw e;
        c.log(`Revisão visual: nova tomada falhou (${(e as Error).message.slice(0, 120)}) — mantida a anterior`);
      }
    }
    if (qa) fs.writeFileSync(path.join(qaDir, 'revisao-visual.json'), JSON.stringify({ ...qa, at: new Date().toISOString() }, null, 2));
    if (qa && clipDefectScore(qa) > 0) c.log(`⚠ Revisão visual: cena ${c.scene.id} continua com defeito (${qa.why}) — confira no editor`);
    else if (qa?.text) c.log(`Revisão visual: cena ${c.scene.id} tem texto/balões — confira no editor`);
  }
  if (c.step.kind === 'sfx') return { files: [await sceneSfxWav(c, finalDest)] };
  /* marca que este clipe veio de um workflow com primeiro E último frame:
     o clip-musical usa a marca para remover o frame duplicado e fechar o loop. */
  if (c.step.kind === 'video' && c.sceneDir && need.has('first_frame') && need.has('last_frame')) {
    fs.mkdirSync(path.join(c.sceneDir, 'clips'), { recursive: true });
    const first = c.scene ? sceneFrameFile(c.project, c.scene, c.projectDir, 'first') : undefined;
    const last = c.scene ? sceneFrameFile(c.project, c.scene, c.projectDir, 'last') : undefined;
    fs.writeFileSync(path.join(c.sceneDir, 'clips', 'loop.json'), JSON.stringify({
      workflow: b.workflow, firstFrame: first ? frameLabel(first) : 'scene image', lastFrame: last ? frameLabel(last) : 'scene image', at: new Date().toISOString(),
    }, null, 2));
  }
  /* OPÇÃO DESFOQUE DO FUNDO (executor ComfyUI · MiniMax H3, ou depthBlur na etapa/projeto): profundidade (Depth Anything 3) + ffmpeg */
  if (c.step.kind === 'video' && graphFamily(graph as Record<string, { class_type?: string; inputs?: Record<string, unknown> }>) === 'h3') {
    const pp = (c.project as { params?: Record<string, unknown> }).params ?? {};
    const sigma = depthBlurSigma((b as { depthBlur?: unknown }).depthBlur ?? ((c.step.params ?? {}) as Record<string, unknown>)['depthBlur'] ?? pp['depthBlur']);
    if (sigma > 0 && fs.existsSync(finalDest)) await depthBlurClip({ client, serverUrl: server.url, clip: finalDest, sigma, ffmpeg: c.settings.ffmpeg, ffprobe: c.settings.ffprobe, signal: c.signal, log: c.log });
  }
  if (server.freeAfter) await client.freeMemory();
  return { files: [finalDest] };
};

/** Ativa a clonagem de voz no Wan2GP quando a etapa tem um áudio de referência
 *  (voz do projeto, do elenco ou da rota). Sem referência, o template continua em
 *  voice design. O Wan2GP usa `audio_guide` + `audio_prompt_type` com A; deixar
 *  `alt_prompt` vazio faz o Whisper transcrever a referência. */
/** Tags de voice design aceitas pela OmniVoice (Wan2GP valida e recusa qualquer outra). */
const OMNI_TAGS = new Set(['american accent', 'australian accent', 'british accent', 'canadian accent', 'child', 'chinese accent', 'elderly', 'female', 'high pitch', 'indian accent', 'japanese accent', 'korean accent', 'low pitch', 'male', 'middle-aged', 'moderate pitch', 'portuguese accent', 'russian accent', 'teenager', 'very high pitch', 'very low pitch', 'whisper', 'young adult']);
/** Mantém só as tags válidas da OmniVoice; "sussurr…/whisper…" vira "whisper". */
export function omniVoiceTags(desc: string): string {
  const out: string[] = [];
  for (const raw of desc.split(/[,;]/)) {
    const t = raw.trim().toLowerCase();
    const tag = OMNI_TAGS.has(t) ? t : /whisper|sussurr/.test(t) ? 'whisper' : undefined;
    if (tag && !out.includes(tag)) out.push(tag);
  }
  return out.join(', ');
}
export function applyWan2gpReferenceVoice(settings: Record<string, unknown>, refAudio: string, templateAltPrompt?: string): void {
  const flags = String(settings.audio_prompt_type ?? '').toUpperCase();
  if (!flags.includes('A')) settings.audio_prompt_type = `A${flags}`;
  settings.audio_guide = refAudio;
  const alt = String(settings.alt_prompt ?? '').trim();
  /* o padrão do template é uma instrução de voice design (ex.: "male, middle-aged");
     em clonagem ele brigaria com o timbre do arquivo — limpamos só esse caso. */
  if (!alt || (templateAltPrompt !== undefined && alt === templateAltPrompt.trim())) settings.alt_prompt = '';
}

/** modelo das CENAS DE AÇÃO no Wan2GP: Singularity V3 podado (fine-tune do Ref2VA para combate; o Wan2GP baixa o peso na 1ª vez)
    + a LoRA Pika H3 Flex quando instalada. O cartão do V3 vai para finetunes/ se faltar. */
export function fightActionModel(root: string): { model: string; pika?: string; baked?: boolean } {
  /* 1ª escolha: Singularity V3 × 10Eros-Max (OliviaRossi) com a Turbo Fusion 8 passos já fundida — testes de 30/12 no GunFu,
     navio e trem: mais fiel à luz e à ação do original que o V3 + Turbo Fusion, no mesmo tempo; não leva acelerador à parte */
  const eros = 'Minimax-h3_SingularityV3_x_10ErosMaxRaw_ref2va_TurboFusion8s_pruned_int8_convrot.safetensors';
  if (fs.existsSync(path.join(root, 'ckpts', eros))) {
    const eid = 'minimax_h3_singularity_v3_10eros_tf8_pruned';
    const ecard = path.join(root, 'finetunes', eid + '.json');
    try {
      if (!fs.existsSync(ecard)) {
        fs.mkdirSync(path.dirname(ecard), { recursive: true });
        fs.writeFileSync(ecard, JSON.stringify({ model: { name: 'MiniMax H3 Singularity V3 x 10Eros-Max Ref2VA TurboFusion 8 steps Pruned 20B', architecture: 'minimax_h3_ref2va_pruned',
          description: 'OliviaRossi PRISM merge of Singularity V3 and 10Eros-Max (Ref2VA), with the LightX2V Turbo Fusion 8-step LoRA baked in. Pruned int8 ConvRot.',
          URLs: ['https://huggingface.co/OliviaRossi/Minimax-H3-SingularityV3-x-10ErosMax-Ref2VA/resolve/main/' + eros] },
          prompt: 'summary: A red fox explores a snowy forest during a five-second cinematic shot.' }, null, 4));
      }
      return { model: eid, baked: true };
    } catch { /* cai para o V3 */ }
  }
  const id = 'minimax_h3_singularity_v3_pruned';
  const card = path.join(root, 'finetunes', id + '.json');
  try {
    if (!fs.existsSync(card)) {
      fs.mkdirSync(path.dirname(card), { recursive: true });
      fs.writeFileSync(card, JSON.stringify({ model: { name: 'MiniMax H3 Singularity V3 Ref2VA Pruned 20B', architecture: 'minimax_h3_ref2va_pruned',
        description: 'Singularity V3 (DataifyResearch): Ref2VA fine-tune with FL2VA layers merged in, tuned for combat choreography. Pruned int8.',
        URLs: ['https://huggingface.co/DataifyResearch/Minimax-h3_Singularity_V3/resolve/main/Minimax-h3_Singularity_ref2va_v3_pruned_int8.safetensors'] },
        prompt: 'summary: A red fox explores a snowy forest during a five-second cinematic shot.' }, null, 4));
    }
  } catch { return { model: 'minimax_h3_ref2va', pika: fightAccel(root) }; }
  return { model: id, pika: fightAccel(root) };
}
/** acelerador das cenas de ação: Turbo Fusion 8 passos da LightX2V (distill Ref2VA + Pika Flex 0,4 + Larry Turbo 0,4 fundidos;
    teste do GunFu 30/12: a imagem mais limpa no mesmo tempo); sem ela, a Pika H3 Flex. Nunca as duas juntas. */
function fightAccel(root: string): string | undefined {
  return ['minimax_h3_ref2v_turbo_fusion_8step_v1.0_comfyui.safetensors', 'minimax_h3_ref2v_turbo_fusion_8step_v1.0.safetensors', 'pika_h3_flex_ref2va_v1_bf16.safetensors'].find((f) => !!wan2gpLoraFile(root, f));
}

const wan2gpExec = (o: ExecutorOptions): Executor => async (c) => {
  const b = c.binding as Wan2gpBinding;
  const cfg = c.settings.wan2gp;
  if (!cfg?.root) throw new Error('Wan2GP não configurado (Provedores → wan2gp.root e wan2gp.python)');
  const tplPath = path.join(o.workflowsDir, b.template);
  if (!fs.existsSync(tplPath)) throw new Error(`template Wan2GP não encontrado: ${b.template}`);
  const tpl = JSON.parse(fs.readFileSync(tplPath, 'utf8')) as { model_type: string; settings: Record<string, unknown>; maxSide?: number; multiple?: number; megapixels?: number; refAudio?: string; vars?: Record<string, string | number>; needsRefs?: boolean; needsRefAudio?: boolean;
    /** música com lipsync: o trecho da canção desta cena vira a trilha mantida do H3 (audio_guide) */
    songSlice?: boolean;
    /** loop perfeito: a mesma imagem como primeiro e último quadro (o clip-musical fecha o loop sem emenda) */
    loop?: boolean;
    /** UGC: as fotos do produto anexadas ao projeto entram em image_refs depois do elenco */
    productRefs?: boolean;
    /** LTX-2.5 MSR: cenário (1º, modo KI) + até 4 personagens; o prompt dá o papel de cada referência */
    msr?: boolean };
  const lang = wan2gpLanguage(c.project.language);
  const vars: Record<string, string | number> = { ...commonVars(c, tpl), language_name: lang.name, language_code: lang.code, language_label: lang.label, ...(tpl.vars ?? {}),
    /* quem chama pode fixar variáveis (ex.: coletânea: estilo/letra/duração/seed de cada faixa) */
    ...((((c.step.params ?? {}) as Record<string, unknown>)['varsOverride'] as Record<string, string | number> | undefined) ?? {}) };
  /* no Wan2GP linha de prompt que começa com "#" é COMENTÁRIO: "#publi: recebo comissão…" virava prompt vazio */
  if (typeof vars['text'] === 'string') vars['text'] = wan2gpSafeText(vars['text']);
  vars['speech_seconds'] = speechSeconds(String(vars['text'] ?? ''));
  /* imagem/vídeo de CENA no Wan2GP (Z-Image, Krea, H3…) também sem texto: o Z-Image escreveu "CONIDA B AO ENGAJAMENTO"
     no quadro de um misto (a intenção da cena falava em "convida ao engajamento") — o Flow e o SnapGen já tinham o aviso */
  if (c.scene && (c.step.kind === 'image' || c.step.kind === 'video') && typeof vars['prompt'] === 'string' && !/no text|sem texto/i.test(vars['prompt'])) {
    vars['prompt'] = `${vars['prompt']} No text, letters, words, captions, labels or watermark anywhere in the image.`;
  }
  const prevImg = c.scene?.artifacts['image']?.find((f) => /\.(png|jpe?g|webp)$/i.test(f));
  /* primeiro quadro: escolha do storyboard/editor, continuidade da cena anterior ou imagem gerada */
  const firstFile = c.scene ? sceneFrameFile(c.project, c.scene, c.projectDir, 'first') : undefined;
  const firstImg = firstFile && fs.existsSync(firstFile) ? firstFile : prevImg;
  if (firstImg) vars['init_image'] = firstImg;                       // caminho absoluto local
  /* 1º E ÚLTIMO QUADRO no H3 local (Remix de microdrama): o template só de início (S) vai com início+fim (SE) quando a cena tem os dois */
  const lastFile = c.scene && firstFile && fs.existsSync(firstFile) ? sceneFrameFile(c.project, c.scene, c.projectDir, 'last') : undefined;
  if (lastFile && fs.existsSync(lastFile) && path.resolve(lastFile) !== path.resolve(firstFile!) && c.step.kind === 'video' && /^minimax_h3/.test(tpl.model_type) && tpl.settings['image_prompt_type'] === 'S' && tpl.settings['image_start']) {
    tpl.settings['image_prompt_type'] = 'SE'; tpl.settings['image_end'] = '{{end_image}}'; vars['end_image'] = lastFile;
    c.log('Wan2GP: MiniMax H3 com o 1º e o último quadro da cena');
  }
  /* imagem->vídeo SEM quadro de abertura (remix: cena além do fim do original, ou a troca no quadro falhou — Knockout ep1
     s27–s29, 27/12): o 1º quadro sai do Qwen Image 2.1 Turbo no Wan2GP com o elenco da cena como referência */
  if (!vars['init_image'] && c.step.kind === 'video' && c.scene && c.sceneDir && JSON.stringify(tpl.settings ?? {}).includes('{{init_image}}')) {
    const gen = path.join(c.sceneDir, 'storyboard', 'gerado-inicio.png');
    if (fs.existsSync(gen)) vars['init_image'] = gen;
    else { const g = await qwenFirstFrame(c, o, gen, String(vars['prompt'] ?? ''), Number(vars['seed'])); if (g) vars['init_image'] = g; }
  }
  /* último quadro: só quando o template declara {{last_frame}} (primeiro/último); senão o loop repete o primeiro */
  if (c.scene && placeholders(tpl.settings).includes('last_frame')) {
    const lastFile = sceneFrameFile(c.project, c.scene, c.projectDir, 'last');
    if (lastFile && fs.existsSync(lastFile)) vars['last_frame'] = lastFile;
    else if (firstImg) vars['last_frame'] = firstImg;
  }
  /* elenco como referência (image_refs): foto do usuário ou retrato já gerado de cada personagem da cena */
  /* MiniMax H3 ref2va com PLANOS (remix/quadrinho/drama): o mesmo prompt do ComfyUI e do Guru — falas literais no idioma do
     projeto, voz descrita de cada personagem, olhar do diálogo. Antes o Wan2GP mandava só a descrição visual (sem a fala) e o
     H3 inventava falas em inglês (Knockout for Christmas, 23/12). */
  let shotsPrompt = false;
  if (c.scene && c.step.kind === 'video' && !tpl.songSlice && !tpl.productRefs && c.scene.shots?.length && h3Family(tpl.model_type) === 'ref2va'
    && (tpl.needsRefs || placeholders(tpl.settings).includes('ref_images')) && placeholders(tpl.settings).includes('ref_prompt')) {
    const body = nameTheBody(c.project, c.projectDir, c.scene);
    if (body) { c.scene.shots = body.shots; c.log(`o corpo da cena é ${body.name} (cenas vizinhas)`); }
    const sp = c.step.params as Record<string, unknown> | undefined;
    const refs = ref2vPictures(c.settings, c.project, c.projectDir, c.scene, { storyboard: sp?.['storyboardI2v'] !== false && sp?.['storyboard'] !== false, direct: !!sp?.['refsDirect'], noSet: !!sp?.['refVideo'] });
    /* LUTA DE MÃO LIVRE: a folha da lâmina não vai como referência — com ela o H3 punha a katana na mão do KAITO (s06, 30/12),
       mesmo com o pedido de "espada embainhada"; manoplas e luvas continuam */
    if (c.scene.fight && inferFightKind(c.scene) === 'mao-livre') {
      const blade = /katana|sword|blade|spear|staff|axe|espada|l[aâ]mina|lan[cç]a|machado|bast[aã]o|naginata|dagger|adaga/i;
      const keep = refs.pictures.map((p, i) => i >= refs.files.length || p.role === 'character' || p.role === 'panel' || !blade.test(String(p.name ?? '')));
      const drop = refs.pictures.filter((_, i) => !keep[i]).map((p) => p.name);
      if (drop.length) { refs.files = refs.files.filter((_, i) => keep[i] !== false); refs.pictures = refs.pictures.filter((_, i) => keep[i]); c.log(`luta de mão livre: sem a folha de ${drop.join(', ')} nas referências`); }
    }
    const n = Math.min(refs.files.length, 9);
    const files: string[] = [];
    for (const [i, f0] of refs.files.slice(0, n).entries()) {
      files.push(refs.pictures[i]?.role === 'character' && !/--(?:folha(?:--frente|--costas)?|rosto)\.png$/i.test(f0) ? await singleViewOf(c.settings.ffmpeg, f0, path.join(c.projectDir, 'cache', 'ref-vista-unica'), c.log) : f0);
    }
    if (files.length) {
      (vars as Record<string, unknown>)['ref_images'] = files;
      vars['ref_prompt'] = buildRef2vPrompt({ durationSec: Number(vars['seconds']) || c.scene.durationSec || 8, shots: talkShots(c.project, c.scene.id, c.scene.shots), style: storyStyle(c.project, { video: true }),
        setting: sceneSettingText(c.project as never, c.scene), wardrobe: refs.wardrobe, ages: refs.ages, soundscape: c.scene.soundscape, music: 'N/A',
        language: c.project.language, pictures: refs.pictures.slice(0, n), voices: [], identities: refs.identities, silent: !sceneHasLine(c.scene) });
      shotsPrompt = true;
      c.log(`Wan2GP H3: ${c.scene.shots.length} plano(s) com as falas em ${c.project.language ?? 'pt-BR'}, ${n} referência(s) (${refs.pictures.slice(0, n).map((p) => p.role === 'panel' ? 'painel' : p.name).join(', ')})`);
    }
  }
  /* H3 IMAGEM→VÍDEO com o 1º (e o último) quadro (UltraFrame FL2VA do Remix de microdrama): o prompt era só a descrição visual,
     SEM a fala — o H3 inventava falas em inglês (Knockout ep2 s21–s30, 29/12). Agora o mesmo prompt de planos dos outros H3:
     falas literais no idioma do projeto em <d>[Portuguese]</d>, sotaque brasileiro, e o vídeo começando exatamente no quadro. */
  if (!shotsPrompt && c.scene && c.step.kind === 'video' && /^minimax_h3/.test(tpl.model_type) && vars['init_image'] && c.scene.shots?.length && !tpl.songSlice && !tpl.productRefs) {
    const keepLight = !c.project.visualStyle || /realis|live|foto|photo|cinem/i.test(String(c.project.visualStyle));
    const style0 = keepLight ? 'Live-action, photorealistic, natural light: the lighting, light direction, color temperature, contrast and exposure stay exactly as in the first frame for the whole video, like the original footage; no added color grading, no HDR look.' : storyStyle(c.project, { video: true });
    const flf = tpl.settings['image_prompt_type'] === 'SE';
    const p0 = buildRef2vPrompt({ durationSec: Number(vars['seconds']) || c.scene.durationSec || 5, style: style0, setting: undefined,
      shots: talkShots(c.project, c.scene.id, c.scene.shots).map((x) => ({ ...x, action: stripWardrobe(x.action ?? '') })),
      soundscape: c.scene.soundscape, music: 'N/A', language: c.project.language, pictures: [] } as never);
    vars['prompt'] = cleanFrameClause(p0).replace('integrated_multimodal_description:', `integrated_multimodal_description: The video starts exactly on the given first frame${flf ? ' and ends exactly on the given last frame' : ''}: the same framing, camera angle, distance, character positions and set; every character keeps exactly the look it has in that frame. Nothing new appears on any character during the clip; no other person, portrait or place cuts in.`) + ' No text, letters, words, captions or subtitles anywhere in the image.';
    c.log(`Wan2GP H3: ${c.scene.shots.length} plano(s) com as falas em ${c.project.language ?? 'pt-BR'} a partir do ${flf ? '1º e do último quadro' : '1º quadro'}`);
  }
  if (!shotsPrompt && c.scene && (tpl.needsRefs || placeholders(tpl.settings).includes('ref_images'))) {
    const refs = charactersInScene(c.projectDir, c.scene, tpl.productRefs ? 2 : 3).map((ch) => ({ name: ch.name, file: characterPhoto(c.project, c.projectDir, ch.name) ?? [portraitFile(c.projectDir, ch.name)].find((x) => fs.existsSync(x)) ?? libPortrait(c.settings, ch.name, c.project) ?? libImage(c.settings, ch.name, 'character') ?? '' })).filter((r) => r.file && fs.existsSync(r.file));
    /* retrato só na biblioteca (refs do quadrinho/remix gravam lá): antes "nenhum retrato do elenco" no H3 Image/Krea com elenco */
    /* lipsync: cantor da bíblia sem retrato (nenhuma folha/foto) → o quadro da própria cena, que já mostra quem canta.
       Antes o H3 recusava ("cantor sem retrato") e o clipe inteiro parava. */
    if (tpl.songSlice && !refs.length && c.scene.speaker && prevImg && fs.existsSync(prevImg)) {
      refs.push({ name: c.scene.speaker, file: prevImg });
      c.log(`lipsync: ${c.scene.speaker} sem retrato — usando o quadro da cena como referência`);
    }
    /* UGC: fotos do produto (anexos de referência / objetos da biblioteca) depois do elenco — o produto sai igual à foto */
    const prods = tpl.productRefs ? productRefFiles(c.project.attachments).map((a) => ({ label: productLabel(a), file: attachmentPath(c.projectDir, a) })).filter((r) => fs.existsSync(r.file)) : [];
    if (tpl.songSlice && !refs.length) throw new Error(`${b.template}: ninguém canta nesta cena (intro/instrumental ou cantor sem retrato) — usando o próximo provedor`);
    if (!refs.length && !prods.length) throw new Error(`${b.template}: nenhum retrato do elenco${tpl.productRefs ? ' nem foto do produto' : ''} nesta cena (adicione fotos dos personagens ou gere os retratos antes) — usando o próximo provedor`);
    /* personagem vindo de folha de várias vistas: só a vista de frente (recorte, sem gerar imagem) — evita clones no H3 */
    for (const r of refs) r.file = await singleViewOf(c.settings.ffmpeg, r.file, path.join(c.projectDir, 'cache', 'ref-vista-unica'), c.log);
    (vars as Record<string, unknown>)['ref_images'] = [...refs.map((r) => r.file), ...prods.map((r) => r.file)];
    const body = tpl.songSlice ? lipsyncPrompt(refs[0]!.name, String(vars['prompt'] ?? '')) : String(vars['prompt'] ?? '');
    vars['ref_prompt'] = prods.length
      ? ['subject_definitions:', ...refs.map((r, i) => `<Subject ${i + 1}> is ${r.name}, the person in <Picture ${i + 1}>, preserving their face, hair and outfit.`), ...productSubjectLines(prods.map((p) => p.label), refs.length + 1), '', body].join('\n')
      : refPrompt(refs.map((r) => r.name), body);
    c.log(`Wan2GP: referências — ${[...refs.map((r) => r.name), ...prods.map((p) => `produto "${p.label}"`)].join(', ')}`);
    /* guia 3D do editor de storyboard: última imagem, só para câmera e posições */
    const g3d = !tpl.songSlice && !tpl.productRefs ? sceneGuide3d(c.projectDir, c.scene.id) : undefined;
    if (g3d) {
      const imgs = (vars as Record<string, unknown>)['ref_images'] as string[];
      imgs.push(g3d);
      vars['ref_prompt'] = `${vars['ref_prompt']}
<Picture ${imgs.length}> ${guide3dClause(guideLayout(c.projectDir, c.scene.id))}.`;
      c.log('Wan2GP: guia 3D do storyboard como referência de composição');
    }
  }
  /* LTX gera o áudio do prompt: as falas do plano entram literais, no idioma do projeto (antes: clipe mudo/inglês) */
  if (c.scene && c.step.kind === 'video' && /^ltx/i.test(tpl.model_type) && typeof vars['prompt'] === 'string') {
    const isPt = /^pt(-br)?$/i.test(c.project.language ?? 'pt-BR');
    const d = ltxDialogue(c.scene.shots, { speaker: c.scene.speaker, narration: c.scene.narration }, isPt ? 'Brazilian Portuguese (pt-BR)' : h3Language(c.project.language),
      (n: string) => (c.project.characters ?? []).find((x) => x.name?.trim().toUpperCase() === n.toUpperCase())?.voice?.description);
    if (d) { vars['prompt'] = `${vars['prompt']} ${d}`; c.log(`LTX: ${(c.scene.shots ?? []).filter((x) => x.line).length || 1} fala(s) no prompt, em ${isPt ? 'pt-BR' : c.project.language}`); }
  }
  /* LTX-2.5 MSR: as MESMAS referências do H3 ref2va (retrato/folha de cada personagem, cenário da cena), mas no formato do
     MSR — cenário primeiro (KI), uma imagem por personagem (no máximo 4), e o prompt diz quem é cada referência */
  if (tpl.msr) {
    if (!c.scene) throw new Error(`${b.template}: o LTX MSR gera cenas (precisa de uma cena)`);
    /* NÃO 'direct' (só fotos anexadas pelo usuário): os retratos gerados na etapa de referências também valem */
    const refs = ref2vPictures(c.settings, c.project, c.projectDir, c.scene, { storyboard: false });
    const loc = refs.pictures.findIndex((p) => p.role === 'location');
    const seen = new Set<string>(); const subj: Array<{ name: string; file: string }> = [];
    refs.pictures.forEach((p, i) => {
      if (p.role !== 'character' || seen.has(p.name) || subj.length >= 4) return;
      /* folha com rosto em close + corpo: o MSR quer UMA imagem por pessoa — fica a de corpo inteiro/3/4 */
      const alts = refs.pictures.map((q, j) => ({ q, j })).filter((x) => x.q.role === 'character' && x.q.name === p.name);
      const pick = alts.find((x) => !/FACE close-up/.test(x.q.note ?? '')) ?? alts[0]!;
      seen.add(p.name); subj.push({ name: p.name, file: refs.files[pick.j]! });
      void i;
    });
    if (!subj.length) throw new Error(`${b.template}: nenhum retrato do elenco nesta cena (o MSR precisa de 1 a 4 personagens) — usando o próximo provedor`);
    for (const r of subj) r.file = await singleViewOf(c.settings.ffmpeg, r.file, path.join(c.projectDir, 'cache', 'ref-vista-unica'), c.log);
    /* retrato de corpo inteiro (alto e estreito): o rosto fica pequeno e o MSR inventa um rosto genérico/animado. Vai o
       BUSTO (cabeça ao quadril, ~55% de cima) — rosto maior, ainda com a roupa e o cabelo */
    const bustDir = path.join(c.projectDir, 'cache', 'msr-busto'); fs.mkdirSync(bustDir, { recursive: true });
    for (const r of subj) {
      const out = path.join(bustDir, path.basename(r.file).replace(/\.[^.]+$/, '') + '.png');
      try {
        if (!fs.existsSync(out)) await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', r.file, '-vf', "crop=iw:'if(gt(ih/iw,1.5),ih*0.55,ih)':0:0", '-frames:v', '1', out], c.signal);
        r.file = out;
      } catch { /* fica o retrato inteiro */ }
    }
    /* no modo KI o Wan2GP tira a PROPORÇÃO do vídeo da imagem de cenário (vem antes da resolução pedida): cenário 16:9 num
       projeto 9:16 dava clipe deitado (HQ Love for Granted p1). O cenário vai recortado no centro para a proporção do projeto. */
    let bg = loc >= 0 ? refs.files[loc] : undefined;
    if (bg) {
      const { w: aw, h: ah } = ff.resolution(c.project.aspect); const r = (aw / ah).toFixed(4);
      const dir = path.join(c.projectDir, 'cache', 'msr-cenario'); fs.mkdirSync(dir, { recursive: true });
      const out = path.join(dir, `${path.basename(bg).replace(/\.[^.]+$/, '')}-${aw}x${ah}.png`);
      if (!fs.existsSync(out)) await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', bg, '-vf', `crop='if(gt(iw/ih,${r}),ih*${r},iw)':'if(gt(iw/ih,${r}),ih,iw/${r})',scale=${aw}:${ah}`, '-frames:v', '1', out], c.signal);
      bg = out;
    }
    const imgs = [...(bg ? [bg] : []), ...subj.map((r) => r.file)];
    (vars as Record<string, unknown>)['msr_images'] = imgs;
    vars['msr_vpt'] = bg ? 'KI' : 'I';
    /* o LTX MSR escorrega para animação 3D (olhos grandes, pele lisa de Pixar) mesmo com retratos fotográficos — HQ Love for
       Granted p1, 2º take da cena 1. O estilo do projeto vai na frente; em projeto realista, com a proibição explícita */
    const msrStyle = storyStyle(c.project, { video: true });
    /* SÓ palavras positivas: o LTX destilado não tem prompt negativo — "not Pixar, not cartoon" CITAVA o estilo e a cena 2
       saiu com cara de animação 3D. E o vocabulário da HQ (painel, página, paleta) puxa ilustração: sai do prompt. */
    const real = photoRealStyle(msrStyle);
    const msrLook = real
      ? 'Real live-action period film shot on 35mm Kodak film stock with a vintage cinema lens: real actors with natural human skin texture, visible pores, fine lines, freckles and slight imperfections, realistic eyes and proportions, natural film grain, practical lighting.'
      : `${msrStyle}.`;
    const dePanel = (t: string) => !real ? t : t
      .replace(/\s*\((?:[^()]*\b(?:painel|panel|p[aá]gina|page)\b[^()]*)\)/gi, '')
      .replace(/\b[\w-]*\.(?:jpe?g|png|webp)\b/gi, '')
      .replace(/(?:Paleta|Palette)\s*:[^.;]*[.;]?/gi, '')
      .replace(/\b(?:comic(?: book)?|quadrinhos?|HQ|halftone|ret[ií]cula|ink(?:ed)? lines?|cel[- ]shad\w*)\b/gi, '');
    vars['msr_prompt'] = [
      msrLook,
      ...(bg ? [`Reference image 1 is the background environment (${c.scene.location || 'the scene location'}): keep its layout, architecture, colors and lighting.`] : []),
      ...subj.map((r, i) => `Reference image ${i + 1 + (bg ? 1 : 0)} is ${r.name}: keep ${r.name}'s exact face, hair, body and clothing; ${r.name} appears only once.`),
      dePanel(String(vars['prompt'] ?? '')),
      ...(real ? ['Live-action 35mm film look, real human faces.'] : []),
    ].join(' ').replace(/\s{2,}/g, ' ');
    c.log(`LTX MSR: ${bg ? 'cenário + ' : ''}${subj.map((r) => r.name).join(', ')} como referências (${vars['msr_vpt']})`);
  }
  /* música com lipsync: o trecho da canção que cai nesta cena (início/fim da cena na linha do tempo) */
  if (tpl.songSlice && c.scene) {
    const song = fs.readdirSync(c.outDir).filter((x) => /^music\.(mp3|wav|m4a|ogg|flac)$/i.test(x)).map((x) => path.join(c.outDir, x))[0];
    if (!song) throw new Error(`${b.template}: a canção ainda não existe (out/music.*) — gere a etapa da música antes`);
    const start = sceneStartSec(c.project.scenes, c.scene.id), secs = ceilSeconds(c.scene.durationSec ?? 4);
    const slice = path.join(c.sceneDir ?? c.outDir, 'audio', 'song-slice.wav');
    fs.mkdirSync(path.dirname(slice), { recursive: true });
    /* trecho exato da cena + silêncio se a canção acabar antes (o H3 pede pelo menos 2 s de trilha) */
    await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-ss', start.toFixed(3), '-t', String(secs), '-i', song, '-af', `apad=whole_dur=${secs}`, '-ac', '2', '-ar', '44100', slice], c.signal);
    vars['song_slice'] = slice;
    c.log(`MiniMax H3 lipsync: trecho da canção ${start.toFixed(2)}–${(start + secs).toFixed(2)} s como trilha mantida (boca segue a voz)`);
  }
  const member = c.step.kind === 'narration' ? castFor(c.project, c.scene?.speaker) : undefined;
  const refAudio = member?.refAudio || (c.step.kind === 'narration' ? c.project.narrationVoice?.refAudio : undefined) || b.refAudio || tpl.refAudio;
  if (refAudio) { if (!fs.existsSync(refAudio)) throw new Error(`áudio de referência não encontrado: ${refAudio}`); vars['ref_audio'] = refAudio; }
  else if (tpl.needsRefAudio) throw new Error(`${b.template}: este modelo clona uma voz — adicione a voz do projeto ou do personagem — usando o próximo provedor`);
  const missing = placeholders(tpl.settings).filter((k) => !(k in vars));
  if (missing.length) throw new Error(`${b.template}: variável(is) sem valor: ${missing.join(', ')}`);
  const settings = applyVariables(tpl.settings, vars) as Record<string, unknown>;
  /* Narração com voz adicionada no projeto/elenco: usa clonagem no Wan2GP em vez de voice design. */
  if (refAudio && c.step.kind === 'narration') {
    applyWan2gpReferenceVoice(settings, refAudio, typeof tpl.settings.alt_prompt === 'string' ? tpl.settings.alt_prompt : undefined);
    c.log(`Wan2GP: clonando a voz de referência ${path.basename(refAudio)}`);
  }
  /* voice design (sem voz clonada): a emoção da fala entra na descrição da voz */
  if (!refAudio && c.step.kind === 'narration' && c.scene?.emotion && typeof settings['alt_prompt'] === 'string' && settings['alt_prompt'].trim()) {
    settings['alt_prompt'] = `${settings['alt_prompt']}, ${deliveryEnglish(c.scene)}`;
  }
  /* OmniVoice recusa a geração inteira se a descrição tiver algo fora da lista fixa de tags (emoção, frases livres, PT) */
  if (/omnivoice/i.test(tpl.model_type) && typeof settings['alt_prompt'] === 'string' && settings['alt_prompt'].trim()) {
    const before = settings['alt_prompt'];
    settings['alt_prompt'] = omniVoiceTags(before);
    if (settings['alt_prompt'] !== before.trim()) c.log(`Wan2GP OmniVoice: descrição de voz reduzida às tags aceitas → "${settings['alt_prompt']}"`);
  }
  /* fala do MiniMax H3 no vídeo: fala com emoção no prompt e, se o personagem tem voz clonada, ela vira o <Audio 1> (Ref2VA) */
  /* dublagem (padrão): a narração TTS da cena vira o <Audio 1> copiado 1:1 e o H3 só sincroniza os lábios (modelo Ref2VA);
     sem como passar o áudio, o vídeo sai sem fala e a narração TTS fica. Clonagem: o H3 gera a voz a partir da referência. */
  const dubAudio = c.step.kind === 'video' && h3Mode(c.project) === 'dub' && c.sceneDir && /ref2va/i.test(tpl.model_type) ? sceneAudio(c.sceneDir) : undefined;
  /* prompt pelos planos já traz as falas */
  const h3Talk = !shotsPrompt && !tpl.songSlice && c.step.kind === 'video' && !!c.scene && isH3Video(b) && h3SpeechScene(c.project, c.scene, b) && (h3Mode(c.project) !== 'dub' || !!dubAudio);
  if (h3Talk && typeof settings['prompt'] === 'string') {
    const names = String(vars['ref_prompt'] ?? '') ? charactersInScene(c.projectDir, c.scene!, 3).map((ch) => ch.name) : [];
    const idx = c.scene!.speaker ? names.findIndex((n) => n.toLowerCase() === c.scene!.speaker!.toLowerCase()) + 1 : 0;
    const voice0 = h3Mode(c.project) === 'internal' ? undefined : dubAudio ?? castFor(c.project, c.scene!.speaker)?.refAudio ?? (c.scene!.speaker ? undefined : c.project.narrationVoice?.refAudio);
    const useAudio = !!voice0 && fs.existsSync(voice0) && /ref2va/i.test(tpl.model_type);
    /* o H3 recusa referência com menos de 2 s: completa com silêncio */
    const voice = useAudio ? await h3RefAudio(c, voice0!) : voice0;
    settings['prompt'] = addH3Speech(settings['prompt'], sceneSpeech(c.project, c.scene!, idx || undefined), useAudio ? (dubAudio ? h3DubRef(idx || undefined, c.scene!.speaker) : h3AudioRef(idx || undefined, c.scene!.speaker)) : undefined);
    /* prompt exato enviado ao H3 (diagnóstico: o que o modelo pode ter falado) */
    if (c.sceneDir) try { fs.mkdirSync(path.join(c.sceneDir, 'clips'), { recursive: true }); fs.writeFileSync(path.join(c.sceneDir, 'clips', 'h3-prompt.txt'), String(settings['prompt'])); } catch { /* só diagnóstico */ }
    if (useAudio) {
      const flags = String(settings['audio_prompt_type'] ?? '').toUpperCase();
      if (!flags.includes('A')) settings['audio_prompt_type'] = `A${flags}`;
      settings['audio_guide'] = voice;
    }
    c.log(dubAudio ? `MiniMax H3: dublagem — lábios sincronizados com a narração da cena (${path.basename(dubAudio)})` : `MiniMax H3: fala no vídeo${c.scene!.emotion ? ` (emoção: ${c.scene!.emotion})` : ''}${useAudio ? ` com a voz clonada ${path.basename(voice!)}` : h3Mode(c.project) === 'internal' ? ' (áudio interno do H3, sem referência)' : ''}`);
  }
  const dest0 = primaryFile(c.step.kind, c);
  const client = Wan2gpClient.get(cfg, path.join(o.toolsDir ?? path.resolve(__dirname, '../../tools'), 'wan2gp_bridge.py'));
  /* MiniMax H3: modelo + LoRA de aceleração (2/3/4/8 passos) escolhidos em Provedores → Wan2GP */
  const fam = h3Family(tpl.model_type);
  /* escolha explícita em Provedores → Wan2GP vence; sem escolha, o padrão é o HyperFlow Flash 14B (Ref2VA com referência, FL2VA sem) */
  const h3Pick = fam ? cfg.h3?.[fam] : undefined;
  /* cartão do UltraFrame escolhido na etapa: vale ele (com os passos/fases do DWD e 1080p), não a escolha geral do Wan2GP */
  const h3 = isUltraFrame(tpl.model_type) ? applyH3Choice(tpl.model_type, settings, { model: tpl.model_type }) : h3Pick && (h3Pick.model || h3Pick.lora) ? applyH3Choice(tpl.model_type, settings, h3Pick) : (tpl as { keepModel?: boolean }).keepModel ? { modelType: tpl.model_type, settings } as ReturnType<typeof applyH3Choice> : applyHyperflowDefault(tpl.model_type, settings);
  if (h3.note) c.log(h3.note);
  /* LUTAS ÉPICAS: o tipo de luta da cena escolhe o conjunto de LoRAs (combate, interação, armas, VFX, sakuga) + gatilhos e direção no prompt */
  { const isFight = /lutas/.test(String(c.project.skillId ?? c.project.routeId ?? '')) || (c.project.scenes ?? []).some((x) => x.fight || x.finisher);
    const kindOf = (x: Scene) => (isFight ? inferFightKind(x) : fightKind(x.fight));
    const fk = c.step.kind === 'video' && c.scene ? kindOf(c.scene) : undefined;
    if (fk && cfg?.root) {
      const hs = h3.settings as Record<string, unknown>;
      const anime = /anime|sakuga|cartoon|2d/i.test(`${c.project.videoStyle ?? ''} ${storyStyle(c.project, { video: true })}`);
      const weapon = /katana|sword|blade|spear|staff|axe|espada|l[aâ]mina|lan[cç]a|machado|bast[aã]o|naginata|dagger|adaga/i.test(`${(c.scene!.props ?? []).join(' ')} ${c.scene!.videoPrompt ?? ''}`);
      /* o roteiro escolheu as LoRAs da cena (até 4, do catálogo): valem essas; sem escolha, o conjunto automático */
      const picked = fk !== 'dialogo' && c.scene!.loras?.length ? chosenFightStack(c.scene!.loras, fk, { have: (f) => !!wan2gpLoraFile(cfg.root!, f), anime, finisher: !!c.scene!.finisher }) : undefined;
      const st = picked ?? fightLoraStack(fk, { anime, weapon, finisher: !!c.scene!.finisher, have: (f) => !!wan2gpLoraFile(cfg.root!, f), variant: (c.project.scenes ?? []).filter((x) => { const k = kindOf(x); return k && k !== 'dialogo'; }).findIndex((x) => x.id === c.scene!.id) });
      const al = Array.isArray(hs['activated_loras']) ? (hs['activated_loras'] as unknown[]).map(String) : [];
      const mul = String(hs['loras_multipliers'] ?? '').split(/\s+/).filter(Boolean);
      while (mul.length < al.length) mul.push('1');
      for (const l of st.loras) { al.push(l.file); mul.push(String(l.strength)); }
      if (al.length) { hs['activated_loras'] = al; hs['loras_multipliers'] = mul.join(' '); }
      const p = String(hs['prompt'] ?? '');
      if (fk !== 'dialogo' && /integrated_multimodal_description:/.test(p)) {
        /* CENA DE LUTA no formato do autor da Weapon Combat (BUNNY): subject_definitions / summary / retention_analysis /
           detailed_description com [Shot N | tempo] e "CUT ON …" — o bloco antigo + direção genérica dava clipes parados (31/12) */
        const pre = p.slice(0, p.indexOf('integrated_multimodal_description:')).trim();
        const style = (/\[Shot 1\]\s*(.*?)\s*<Picture/s.exec(p)?.[1] ?? '').trim();
        const pics = [...p.matchAll(/<Picture (\d+)> is ([^(;,]+?) \(/g)].map((m) => ({ pic: Number(m[1]), name: m[2]!.trim() }));
        const lookOf = (n: string) => (c.project.characters ?? []).find((x) => x.name.trim().toUpperCase() === n.toUpperCase())?.look;
        /* MÃO LIVRE: lâmina não entra como arma de ninguém (a katana do KAITO aparecia na s05 sem armas, 30/12); manoplas e luvas ficam */
        const props = (c.scene!.props ?? []).filter((q) => fk !== 'mao-livre' || !/katana|sword|blade|spear|staff|axe|espada|l[aâ]mina|lan[cç]a|machado|bast[aã]o|naginata|dagger|adaga/i.test(q));
        const cast = pics.filter((x) => lookOf(x.name) !== undefined || (c.project.characters ?? []).some((y) => y.name.trim().toUpperCase() === x.name.toUpperCase()))
          .map((x) => { const pr = props.find((q) => new RegExp(`\\b${x.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(q)); const lk = pr ? lookOf(pr) : undefined; /* a arma em inglês: o objeto da bíblia vem em português ("Manoplas de RIN") */ return { ...x, look: lookOf(x.name), weapon: pr ? weaponEnglish(pr) : undefined, weaponLook: lk }; })
          /* UMA vez por personagem: o close do rosto e a folha 3/4 da mesma pessoa viravam Subject 1 e Subject 2 — duas Laras lutando (Tifa × Lara s07, 31/12) */
          .filter((x, k, a) => a.findIndex((y) => y.name.trim().toUpperCase() === x.name.trim().toUpperCase()) === k);
        const secs = Number(c.scene!.durationSec ?? 10);
        const body = bunnyFightPrompt({ kind: fk, seconds: secs, style, trigger: st.prefix, cast, setting: c.scene!.setting, shots: (c.scene!.shots ?? []) as FightShot[], soundscape: c.scene!.soundscape, music: 'None. No music at all; only diegetic sound effects', lang: h3Language(c.project.language), finisher: !!c.scene!.finisher });
        hs['prompt'] = `${pre ? pre + '\n' : ''}${body}\n\n${fightDirection(fk, { finisher: !!c.scene!.finisher, anime, loras: st.loras.map((l) => l.file), speech: sceneHasLine(c.scene!) })}`;
        if (fk === 'mao-livre' && weapon) hs['prompt'] += '\nUnarmed fight: no swords, blades or drawn weapons in anyone\'s hands; a sword, if shown, stays sheathed on its owner\'s back or belt for the whole shot.';
        /* PLANO SOLO numa cena de luta (a mão no coldre, a encarada): só ela em quadro — sem isto o modelo inventava a adversária
           copiando a mesma personagem (Tifa × Lara s07, 31/12: duas Laras trocando socos) */
        /* PLANO SOLO: o texto de LUTA (golpes contra alguém) fazia o modelo pôr uma segunda pessoa para apanhar — mesmo com "só ela".
           Fica o prompt da própria cena (planos com "One person in frame") e saem as LoRAs de combate (Tifa × Lara s01, 31/12) */
        if (cast.length === 1) {
          hs['prompt'] = `${p}\nOnly ${cast[0]!.name} appears in this shot; the opponent stays off-screen. Never show a second copy or double of ${cast[0]!.name}, no other person in frame.`;
          const drop = new Set(st.loras.map((l) => l.file)); const al1 = (hs['activated_loras'] as string[] | undefined) ?? []; const ml1 = String(hs['loras_multipliers'] ?? '').split(/\s+/).filter(Boolean);
          const kp1 = al1.map((x, k) => [x, ml1[k] ?? '1'] as const).filter(([x]) => !drop.has(x) || /BUNNY_Pure_2D|Motion_Repair/i.test(x));
          hs['activated_loras'] = kp1.map(([x]) => x); hs['loras_multipliers'] = kp1.map(([, m]) => m).join(' ');
          c.log(`luta: plano solo de ${cast[0]!.name} — prompt da cena, sem LoRAs de combate`);
        }
        /* SAKUGA: quadros em 17k+5 (158 = 6,58 s, o do treino; 243 = 10,1 s) — fora disso a LoRA deriva */
        if (st.loras.some((l) => /sakuga/i.test(l.file))) { const fr = 17 * Math.max(1, Math.round((secs * 24 - 5) / 17)) + 5; hs['video_length'] = fr; }
        /* MAIS PASSOS só nas cenas de luta (usuário, 31/12: "a imagem distorce"): 4 passos na fase baixa do UltraFrame; as outras cenas ficam nos 2 do padrão */
        /* plano solo não é troca de golpes: fica no UltraFrame, como as partes calmas (usuário, 31/12) */
        if (isUltraFrame(h3.modelType) && cast.length >= 2) {
          /* só mais passos, na resolução padrão (720p): 1080p deixava cada clipe 2–3× mais lento sem ser o que corrige a distorção (usuário, 31/12) */
          /* CENA DE AÇÃO: MiniMax H3 SINGULARITY V3 (Ref2VA com camadas do FL2VA, afinado para combate) + Turbo Fusion 8 passos (ou a Pika H3 Flex), 8 passos
             (usuário, 30/12: "ficou muito melhor que o PDD"; o PDD podado borrava GunFu e anime). Sem o V3 instalável, Ref2VA completo + Pika.
             Diálogo e cenas paradas continuam no UltraFrame. */
          const fm = fightActionModel(cfg.root!);
          h3.modelType = fm.model;
          for (const k of ['num_inference_steps2', 'guidance2_scale', 'switch_threshold', 'flow_shift']) delete hs[k];
          Object.assign(hs, { num_inference_steps: 8, guidance_scale: 1, guidance_phases: 1, sample_solver: 'euler', flow_shift: 12 });
          /* LoRAs de aceleração de outro modelo (UltraFrame/HyperFlow) saem: só as de luta + a Pika valem no V3 */
          { const al0 = Array.isArray(hs['activated_loras']) ? (hs['activated_loras'] as string[]) : []; const ml0 = String(hs['loras_multipliers'] ?? '').split(/\s+/).filter(Boolean);
            const kp = al0.map((x, i) => [x, ml0[i] ?? '1'] as const).filter(([x]) => !classifyH3Lora(path.basename(x)));
            hs['activated_loras'] = kp.map(([x]) => x); hs['loras_multipliers'] = kp.map(([, m]) => m).join(' '); }
          if (fm.pika) { (hs['activated_loras'] as string[] | undefined)?.length ? (hs['activated_loras'] as string[]).unshift(fm.pika) : (hs['activated_loras'] = [fm.pika]); const m2 = String(hs['loras_multipliers'] ?? '').split(/\s+/).filter(Boolean); hs['loras_multipliers'] = ['1', ...m2].join(' '); }
          else if (!fm.baked) c.log('luta: nem a Turbo Fusion 8 passos nem a Pika H3 Flex estão em loras/minimax_h3 — 8 passos sem acelerador');
        }
        /* OPÇÃO DO PROJETO "Ação no pi-H3" (usuário, 31/12): a cena de ação vai para o pi-H3 DWD 4 passos (FL2VA) partindo de um 1º quadro
           com o elenco (Qwen Image 2.1) — ~2× mais rápido que o 10Eros e com efeitos mais nítidos; o rosto pode variar em close.
           Sem o 1º quadro, a cena fica no 10Eros. */
        if (c.project.fightPiH3 && c.sceneDir && cast.length < 2) c.log('luta: plano solo — fica fora do pi-H3 (ele só tem o 1º quadro e inventava a adversária)');
        if (c.project.fightPiH3 && c.sceneDir && cast.length >= 2) {
          const gen = path.join(c.sceneDir, 'frames', 'pi-start.png');
          const act = (c.scene!.shots ?? []).slice(0, 1).map((x) => String((x as { action?: string; description?: string }).action ?? (x as { description?: string }).description ?? '')).join(' ') || String(c.scene!.visualIntent ?? c.scene!.title ?? '');
          const frame = fs.existsSync(gen) ? gen : await qwenFirstFrame(c, o, gen, `The START of the fight shot: ${act}`, Number(vars['seed']) || 1, anime ? '2D anime key frame' : undefined, cast.map((x) => x.name));
          if (frame) {
            h3.modelType = 'minimax_h3_fl2va_pruned_pi_dwd_4step';
            for (const k of ['image_refs', 'video_prompt_type', 'num_inference_steps2', 'guidance2_scale', 'switch_threshold', 'guidance_phases', 'image_end']) delete hs[k];
            Object.assign(hs, { image_prompt_type: 'S', image_start: [frame], num_inference_steps: 4, guidance_scale: 1, flow_shift: 12, sample_solver: 'euler' });
            /* o DWD carrega o próprio acelerador: Pika/Turbo Fusion e LoRAs de aceleração saem, ficam só as de luta */
            { const al0 = Array.isArray(hs['activated_loras']) ? (hs['activated_loras'] as string[]) : []; const ml0 = String(hs['loras_multipliers'] ?? '').split(/\s+/).filter(Boolean);
              const kp = al0.map((x, i) => [x, ml0[i] ?? '1'] as const).filter(([x]) => !classifyH3Lora(path.basename(x)) && !/pika_h3|turbo_fusion/i.test(x));
              hs['activated_loras'] = kp.map(([x]) => x); hs['loras_multipliers'] = kp.map(([, m]) => m).join(' '); }
            hs['prompt'] = 'The shot begins exactly from the start frame: the same characters with identical faces, hair and outfits, in the same setting and light.\n' + String(hs['prompt']).replace(/<Picture \d+>,?\s*/g, '');
            c.log(`luta: ação no pi-H3 DWD 4 passos (opção do projeto), partindo de ${path.relative(c.projectDir, frame)}`);
          } else c.log('luta: o 1º quadro para o pi-H3 não saiu — cena no Singularity V3 × 10Eros');
        }
      } else hs['prompt'] = `${st.prefix ? st.prefix + ', ' : ''}${p}\n${fightDirection(fk, { finisher: !!c.scene!.finisher, anime, loras: st.loras.map((l) => l.file), speech: sceneHasLine(c.scene!) })}`;
      c.log(`luta (${fk}${picked ? ', LoRAs escolhidas no roteiro' : ''}${c.scene!.finisher ? ', golpe final' : ''}${anime ? ', anime' : ''}${fk !== 'dialogo' ? `, formato BUNNY, ${h3.modelType}, ${(h3.settings as Record<string, unknown>)['num_inference_steps']} passos, ${(h3.settings as Record<string, unknown>)['resolution']}` : ''}): ${st.loras.map((l) => `${l.file.replace(/\.safetensors$/i, '')} ${l.strength}`).join(' + ') || 'nenhuma LoRA de luta instalada'}${st.notes.length ? ' · ' + st.notes.join('; ') : ''}`);
    }
  }
  saveScenePrompt(c, String((h3.settings as Record<string, unknown>)['prompt'] ?? ''), `Wan2GP ${h3.modelType}`);
  /* RefMods: identidade de cada personagem em cena injetada no H3 (os mods são feitos uma vez e reaproveitados) */
  /* com o 1º E o último quadro o rosto já vem dos quadros: o RefMod só punha retratos/lugares soltos no meio do clipe (ep2 s21/s22/s28, 29/12) */
  const flfFrames = tpl.settings['image_prompt_type'] === 'SE' && (c.step.params as Record<string, unknown> | undefined)?.['refMods'] !== true;
  if (flfFrames && c.step.kind === 'video' && isUltraFrame(h3.modelType)) c.log('MiniMax H3: 1º e último quadro — sem RefMods (o rosto vem dos quadros)');
  const rmods = c.step.kind === 'video' && c.scene && !flfFrames ? h3RefMods(c, h3.modelType, cfg as { refMods?: unknown }) : [];
  if (rmods.length) { (h3.settings as Record<string, unknown>)['_refmods'] = rmods; c.log(`MiniMax H3: RefMods de ${rmods.map((r) => r.label).join(', ')} (rosto em close + folha do figurino da cena)`); }
  /* LoRA pelo NOME no modelo do Wan2GP (estilos de imagem): procura em <Wan2GP>/loras/*; falta lá → copia de models/loras do app;
     sem o arquivo, segue sem ela (o gatilho no prompt não atrapalha) */
  { const hs = h3.settings as Record<string, unknown>; const al = hs['activated_loras'];
    if (Array.isArray(al) && al.length && cfg?.root) {
      const mults = String(hs['loras_multipliers'] ?? '').split(/\s+/).filter(Boolean); const keep: string[] = []; const mul: string[] = [];
      al.forEach((f, i) => { const abs = wan2gpLoraFile(cfg.root!, String(f)); if (abs) { keep.push(abs); mul.push(mults[i] ?? '1'); } else c.log(`Wan2GP: LoRA ${f} não encontrada (loras/ do Wan2GP nem models/loras do app) — segue sem ela`); });
      if (keep.length) { hs['activated_loras'] = keep; hs['loras_multipliers'] = mul.join(' '); c.log(`Wan2GP: LoRA ${keep.map((k) => path.basename(k)).join(', ')}`); } else { delete hs['activated_loras']; delete hs['loras_multipliers']; }
    } }
  const res = await client.generate(h3.modelType, h3.settings, c.signal, c.log);
  if (res.unknownKeys.length) c.log(`Wan2GP: chaves desconhecidas para ${tpl.model_type} (confira com "Listar modelos"): ${res.unknownKeys.join(', ')}`);
  const wantExt = c.step.kind === 'image' || c.step.kind === 'thumbnail' ? /\.(png|jpe?g|webp)$/i : c.step.kind === 'video' ? /\.(mp4|mov|webm|mkv)$/i : /\.(mp3|wav|flac|ogg|m4a)$/i;
  const pick = res.files.find((f) => wantExt.test(f) && fs.existsSync(f));
  if (!pick) throw new Error(`Wan2GP não gerou arquivo do tipo esperado (${c.step.kind}): ${res.files.join(', ')}`);
  const dest = c.step.kind === 'image' || c.step.kind === 'thumbnail' ? dest0 : dest0.replace(/\.\w+$/, path.extname(pick));
  ensureDir(dest); fs.copyFileSync(pick, dest);
  if (c.step.kind === 'narration') await trimNarration(c, dest);
  if (h3Talk && !dubAudio) await keepVideoSpeech(c, dest, o.toolsDir ?? path.resolve(__dirname, '../../tools'));
  /* H3 pelos PLANOS com fala: confere a fala transcrita × roteiro (idioma e palavras); errada → nova tomada com outra semente
     (até 3, fica a melhor) — como no ComfyUI. Sem isto o Knockout saiu com falas inventadas em inglês/italiano e ninguém viu. */
  if (shotsPrompt && c.scene?.narration?.trim() && c.sceneDir && !(c.step.params as Record<string, unknown> | undefined)?.['refVideo']) {
    const tools = o.toolsDir ?? path.resolve(__dirname, '../../tools');
    await keepVideoSpeech(c, dest, tools);
    const heard = () => { try { return String(JSON.parse(fs.readFileSync(wordsPath(c.sceneDir!), 'utf8')).text ?? ''); } catch { return undefined; } };
    const h0 = heard();
    let best = h0 === undefined ? { score: 1, why: '' } : speechScore(h0, c.scene.narration);
    const takeFiles = [dest, path.join(c.sceneDir, 'audio', 'narration.wav'), wordsPath(c.sceneDir)];
    const bak = (f: string) => path.join(c.sceneDir!, '.takes', `best-${path.basename(f)}`);
    const seed0 = Number(vars['seed']) || 1;
    const tooLong = (w: string) => /^fim da fala cortado/.test(w) && best.score >= 0.5;
    for (let take = 2; take <= 3 && best.score < 0.8 && !tooLong(best.why) && !c.signal.aborted; take++) {
      c.log(`MiniMax H3 (Wan2GP): cena ${c.scene.id} — ${best.why || 'fala diferente do roteiro'} — nova tomada ${take}/3 (semente ${seed0 + take - 1})`);
      fs.mkdirSync(path.join(c.sceneDir, '.takes'), { recursive: true });
      for (const f of takeFiles) { try { if (fs.existsSync(f)) fs.copyFileSync(f, bak(f)); else fs.rmSync(bak(f), { force: true }); } catch { /* opcional */ } }
      try {
        const st2 = { ...(h3.settings as Record<string, unknown>), seed: (seed0 + take - 1) % 2147483647 };
        const r2 = await client.generate(h3.modelType, st2, c.signal, c.log);
        const p2 = r2.files.find((f) => wantExt.test(f) && fs.existsSync(f));
        if (!p2) throw new Error('sem arquivo de vídeo');
        fs.copyFileSync(p2, dest);
        await keepVideoSpeech(c, dest, tools);
        const h = heard();
        const sc = h === undefined ? { score: 1, why: '' } : speechScore(h, c.scene.narration);
        if (sc.score > best.score) { c.log(`MiniMax H3 (Wan2GP): tomada ${take} melhor (${Math.round(sc.score * 100)} contra ${Math.round(best.score * 100)})`); best = sc; }
        else { for (const f of takeFiles) { try { if (fs.existsSync(bak(f))) fs.copyFileSync(bak(f), f); } catch { /* opcional */ } } c.log(`MiniMax H3 (Wan2GP): tomada ${take} não ficou melhor — mantida a anterior`); }
      } catch (e) {
        for (const f of takeFiles) { try { if (fs.existsSync(bak(f))) fs.copyFileSync(bak(f), f); } catch { /* opcional */ } }
        if (c.signal.aborted) throw e;
        c.log(`MiniMax H3 (Wan2GP): nova tomada falhou (${(e as Error).message.slice(0, 120)}) — mantida a anterior`);
      }
    }
    if (best.score < 0.8) c.log(`⚠ MiniMax H3 (Wan2GP): cena ${c.scene.id} ficou com a fala imperfeita (${best.why}) — confira na revisão`);
    else c.log(`MiniMax H3 (Wan2GP): cena ${c.scene.id} — fala conferida (${Math.round(best.score * 100)}%)`);
  }
  /* CENA SEM FALA: o H3 às vezes inventa uma (inglês ou língua nenhuma — Tifa × Lara s12/s18/s20/s28/s34, 31/12). Confere às cegas
     (Whisper sem o roteiro como prompt e sem idioma forçado: com o roteiro ele "ouvia" o texto certo no balbucio) e refaz com outra semente (até 3, fica a de menos palavras) */
  if (c.step.kind === 'video' && c.scene && c.sceneDir && !sceneHasLine(c.scene) && !(c.step.params as Record<string, unknown> | undefined)?.['refVideo']) {
    const tools = o.toolsDir ?? path.resolve(__dirname, '../../tools');
    const wcfg = c.settings.whisper ?? { python: 'python', model: 'small', device: 'cpu' };
    const strayOut = path.join(c.sceneDir, '.takes', 'stray-words.json');
    const stray = async (): Promise<string> => { try { fs.mkdirSync(path.dirname(strayOut), { recursive: true }); return (await transcribe(wcfg, path.join(tools, 'whisper_words.py'), dest, strayOut, undefined, c.signal)).text.trim(); } catch (e) { if (c.signal.aborted) throw e; return ''; } };
    const nWords = (t: string) => t.split(/\s+/).filter((w) => /\p{L}{2,}/u.test(w)).length;
    let heardS = await stray(); let bestN = nWords(heardS);
    const seedS = Number((h3.settings as Record<string, unknown>)['seed'] ?? vars['seed']) || 1;
    const bakS = path.join(c.sceneDir, '.takes', 'best-silent' + path.extname(dest));
    for (let take = 2; take <= 3 && bestN >= 3 && !c.signal.aborted; take++) {
      c.log(`MiniMax H3 (Wan2GP): cena ${c.scene.id} sem fala no roteiro, mas o clipe inventou uma ("${heardS.slice(0, 80)}") — nova tomada ${take}/3 (semente ${seedS + take - 1})`);
      fs.copyFileSync(dest, bakS);
      try {
        const r2 = await client.generate(h3.modelType, { ...(h3.settings as Record<string, unknown>), seed: (seedS + take - 1) % 2147483647 }, c.signal, c.log);
        const p2 = r2.files.find((x) => wantExt.test(x) && fs.existsSync(x));
        if (!p2) throw new Error('sem arquivo de vídeo');
        fs.copyFileSync(p2, dest);
        const h = await stray(); const n = nWords(h);
        if (n < bestN) { c.log(`MiniMax H3 (Wan2GP): tomada ${take} com menos fala inventada (${n} palavra(s) contra ${bestN})`); bestN = n; heardS = h; }
        else { fs.copyFileSync(bakS, dest); c.log(`MiniMax H3 (Wan2GP): tomada ${take} não ficou melhor — mantida a anterior`); }
      } catch (e) { if (fs.existsSync(bakS)) fs.copyFileSync(bakS, dest); if (c.signal.aborted) throw e; c.log(`MiniMax H3 (Wan2GP): nova tomada falhou (${(e as Error).message.slice(0, 120)}) — mantida a anterior`); }
    }
    if (bestN >= 3) c.log(`⚠ MiniMax H3 (Wan2GP): cena ${c.scene.id} ainda tem fala inventada ("${heardS.slice(0, 80)}") — confira na revisão`);
    else c.log(`MiniMax H3 (Wan2GP): cena ${c.scene.id} — sem fala inventada`);
  }
  if (c.step.kind === 'sfx') return { files: [await sceneSfxWav(c, dest)] };
  /* loop perfeito (mesma imagem no início e no fim): a mesma marca dos workflows do ComfyUI */
  if (c.step.kind === 'video' && c.sceneDir && tpl.loop && vars['init_image']) {
    fs.mkdirSync(path.join(c.sceneDir, 'clips'), { recursive: true });
    fs.writeFileSync(path.join(c.sceneDir, 'clips', 'loop.json'), JSON.stringify({ template: b.template, firstFrame: 'scene image', lastFrame: 'scene image', at: new Date().toISOString() }, null, 2));
  } else if (c.step.kind === 'video' && c.sceneDir) fs.rmSync(path.join(c.sceneDir, 'clips', 'loop.json'), { force: true });
  return { files: [dest] };
};

/**
 * RefMods (plugin Refmods Studio do Wan2GP) para o MiniMax H3 local: um mod de identidade por personagem em cena, feito do
 * close do rosto + vista 3/4 de frente da folha do figurino DESTA cena (sem folha: o retrato). O nome leva um hash dos
 * arquivos — figurino ou folha nova = mod novo; igual = reaproveitado. Ligado por padrão no UltraFrame (teste 28/12: elenco
 * mais estável, +55% de tempo); desliga com refMods: false/'off' na etapa ou wan2gp.refMods = false; true liga nos outros H3.
 */
export function h3RefMods(c: Pick<ExecContext, 'step' | 'scene' | 'project' | 'projectDir' | 'settings'>, modelType: string, cfg: { refMods?: unknown }): Array<{ name: string; label: string; images: string[] }> {
  const flag = (c.step.params as Record<string, unknown> | undefined)?.['refMods'] ?? cfg.refMods;
  if (flag === false || flag === 'off' || !c.scene || !h3Family(modelType)) return [];
  if (flag !== true && flag !== 'on' && !isUltraFrame(modelType)) return [];
  const out: Array<{ name: string; label: string; images: string[] }> = [];
  for (const ch of castInShots(c.projectDir, c.scene).slice(0, 4)) {
    const outfit = projectSceneOutfit(c.project, c.scene, ch.name);
    const sheet = sheetFile(c.projectDir, ch.name, outfit);
    let images = [faceFile(c.projectDir, ch.name), fs.existsSync(sheet) ? sheetView(c.settings, sheet, 'front') : ''].filter((f) => f && fs.existsSync(f));
    if (!images.length) images = [portraitFile(c.projectDir, ch.name)].filter((f) => fs.existsSync(f));
    if (!images.length) continue;
    const h = crypto.createHash('sha1').update(`${c.project.id}|${images.map((f) => { const st = fs.statSync(f); return `${path.basename(f)}:${st.size}:${Math.round(st.mtimeMs)}`; }).join('|')}`).digest('hex').slice(0, 10);
    const slug = ch.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '_').replace(/^_+|_+$/g, '').toLowerCase() || 'personagem';
    out.push({ name: `ff_${slug}_${h}`, label: ch.name, images });
  }
  return out;
}

/**
 * Referência de áudio para o MiniMax H3: o modelo recusa áudio com menos de 2 s ("Audio Reference must be at least 2 seconds").
 * Fala curta (ex.: "O que você disse?") ganha silêncio no fim — na dublagem o áudio é copiado 1:1, então a fala fica igual.
 */
async function h3RefAudio(c: ExecContext, file: string): Promise<string> {
  let dur = 0;
  try { dur = await ff.duration(c.settings.ffprobe, file); } catch { return file; }
  const pad = refPadSec(dur);
  if (!pad) return file;
  const out = path.join(c.sceneDir ?? path.dirname(file), 'audio', `h3-ref-${path.basename(file).replace(/\.[^.]+$/, '')}.wav`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', file, '-af', `apad=pad_dur=${pad.toFixed(2)}`, '-ac', '2', '-ar', '44100', out], c.signal);
  c.log(`MiniMax H3: áudio de referência com ${dur.toFixed(2)} s — completado com ${pad.toFixed(2)} s de silêncio (mínimo de 2 s do H3)`);
  return out;
}

/**
 * Fala gerada pelo MiniMax H3 no vídeo: o áudio do clipe vira a narração da cena (scenes/<id>/audio/narration.wav),
 * assim a montagem, as legendas e a duração usam a voz do próprio vídeo. Clipe sem áudio: o motor narra por TTS.
 */
/**
 * Antes da timeline: cena com FALA DENTRO DO CLIPE (Guru/H3, Muse…) sem transcrição — o Whisper transcreve o clipe e a voz
 * dele vira a narração (.from-video + words.json). Sem isto a montagem cortava a fala no tempo do plano original (ep2: quase
 * toda fala decepada — o teto speechMax só cede a palavra transcrita). Uma vez por clipe (words.json mais novo que o clipe).
 */
async function transcribeClipSpeech(c: ExecContext, o: ExecutorOptions): Promise<void> {
  const tools = o.toolsDir ?? path.resolve(__dirname, '../../tools');
  for (const sc of c.project.scenes ?? []) {
    if (c.signal.aborted) return;
    if (!sc.narration?.trim() || sc.keepSpeech === false) continue;
    const dir = path.join(c.projectDir, 'scenes', sc.id), clip = path.join(dir, 'clips', 'clip.mp4');
    if (!fs.existsSync(clip)) continue;
    const words = wordsPath(dir), tts = sceneAudio(dir);
    if (tts && !fs.existsSync(path.join(dir, 'audio', '.from-video'))) continue;
    try { if (fs.existsSync(words) && fs.statSync(words).mtimeMs >= fs.statSync(clip).mtimeMs) continue; } catch { continue; }
    if (!(await ff.hasAudioStream(c.settings.ffprobe, clip, c.signal).catch(() => false))) continue;
    c.log(`cena ${sc.id}: transcrevendo a fala do clipe (a cena vai até o fim da fala)`);
    await keepVideoSpeech({ ...c, scene: sc, sceneDir: dir } as ExecContext, clip, tools);
  }
}

async function keepVideoSpeech(c: ExecContext, video: string, toolsDir?: string): Promise<void> {
  if (!c.sceneDir) return;
  const dir = path.join(c.sceneDir, 'audio');
  fs.mkdirSync(dir, { recursive: true });
  const out = path.join(dir, 'narration.wav');
  try {
    await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', video, '-vn', '-ac', '2', '-ar', '44100', out], c.signal);
    if (!fs.existsSync(out) || fs.statSync(out).size < 2000) throw new Error('clipe sem áudio');
    for (const f of fs.readdirSync(dir)) if (f.startsWith('narration.') && f !== 'narration.wav') fs.rmSync(path.join(dir, f), { force: true });
    /* marca que o áudio veio do clipe: a cena usa a duração exata do vídeo (sem a folga de 0,15 s,
       que fazia o clipe repetir o começo no fim) */
    fs.writeFileSync(path.join(dir, '.from-video'), '1');
    c.log('MiniMax H3: a fala do vídeo virou a narração da cena');
  } catch (e) { fs.rmSync(out, { force: true }); fs.rmSync(path.join(dir, '.from-video'), { force: true }); c.log(`MiniMax H3: não deu para usar o áudio do vídeo (${(e as Error).message.slice(0, 120)}) — a cena será narrada por TTS`); return; }
  /* fala curta num clipe de 5 s: o H3 inventa fala antes/depois — o Whisper acha a fala esperada
     e o resto do áudio é silenciado. A duração do clipe NÃO muda (antes o corte encolhia a cena). */
  if (!c.scene?.narration?.trim() || !toolsDir) return;
  try {
    const cfg = c.settings.whisper ?? { python: 'python', model: 'small', device: 'cpu' };
    const w = await transcribe(cfg, path.join(toolsDir, 'whisper_words.py'), out, wordsPath(c.sceneDir), c.project.language, c.signal);
    /* o que o clipe FALOU inteiro, antes de silenciar a fala extra: a conferência da fala usa isto */
    try { fs.writeFileSync(`${wordsPath(c.sceneDir)}.raw.txt`, w.text); } catch { /* só conferência */ }
    const total = await ff.duration(c.settings.ffprobe, out);
    const win = speechWindow(w.words, c.scene.narration);
    if (!win || total <= 0) { c.log(`MiniMax H3: a fala esperada não foi reconhecida no áudio ("${w.text.slice(0, 80)}") — cena mantida inteira`); return; }
    /* só corta onde há fala EXTRA transcrita antes/depois da esperada — palavra que o Whisper não reconheceu nas
       pontas ("Craig, querido…") não é mais silenciada */
    const before = w.words.filter((x) => x.end <= win.start - 0.02);
    const after = w.words.filter((x) => x.start >= win.end + 0.02);
    const from = before.length ? Math.min(win.start, Math.max(0, before[before.length - 1]!.end + 0.06)) : 0;
    const to = after.length ? Math.max(win.end, Math.min(total, after[0]!.start - 0.06)) : total;
    if (from < 0.25 && total - to < 0.4) { c.log('MiniMax H3: a fala já ocupa o clipe — áudio mantido'); return; }
    /* mantém a janela da fala esperada e preenche o resto com silêncio, sem mexer na duração do vídeo */
    const ms = Math.round(from * 1000);
    const pad = Math.max(0, total - to);
    const af = [
      `atrim=start=${from.toFixed(3)}:end=${to.toFixed(3)}`, 'asetpts=PTS-STARTPTS',
      ...(ms > 0 ? [`adelay=${ms}|${ms}`] : []),
      ...(pad > 0.001 ? [`apad=pad_dur=${pad.toFixed(3)}`] : []),
    ].join(',');
    const clean = `${out}.clean.wav`;
    await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', out, '-af', af, '-ac', '2', '-ar', '44100', clean], c.signal);
    fs.copyFileSync(clean, out); fs.rmSync(clean, { force: true });
    /* o áudio embutido no clipe também perde a fala inventada (o vídeo continua com a mesma duração) */
    const tmp = `${video}.audio.mp4`;
    await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', video, '-i', out, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-ar', '44100', '-ac', '2', '-shortest', tmp], c.signal);
    fs.copyFileSync(tmp, video); fs.rmSync(tmp, { force: true });
    /* tempos das palavras (as legendas usam) — a fala ficou na posição original do clipe, então os tempos não mudam */
    const kept = w.words.filter((x) => x.start >= from - 0.01 && x.end <= to + 0.01);
    fs.writeFileSync(wordsPath(c.sceneDir), JSON.stringify({ ...w, words: kept, text: kept.map((x) => x.w).join(' ') }, null, 1));
    c.log(`MiniMax H3: fala "${c.scene.narration.slice(0, 60)}" de ${win.start.toFixed(2)} a ${win.end.toFixed(2)} s — clipe mantido em ${total.toFixed(2)} s (resto do áudio em silêncio)`);
  } catch (e) { c.log(`MiniMax H3: limpeza do áudio pela transcrição indisponível (${(e as Error).message.slice(0, 120)}) — cena mantida inteira`); }
}

/** Prompt do Muse/Meta AI com a fala: o modelo gera a voz no clipe (10 s), sem TTS. */
function museSpeechPrompt(c: ExecContext): string {
  const s = c.scene!;
  const how = deliveryEnglish(s);
  const quem = s.speaker ?? 'the main character';
  const isPt = /^pt/i.test(String(c.project.language || 'pt-BR').trim());
  const lang = isPt ? 'Brazilian Portuguese (pt-BR)' : h3Language(c.project.language);
  const idiomaRegra = isPt ? ' Speak Brazilian Portuguese with a natural Brazilian accent. NEVER speak English. NEVER use European Portuguese (pt-PT).' : '';
  const member = castFor(c.project, s.speaker);
  const desc = (member?.description ?? '').trim();
  const [lookFromCast, vozDesc] = desc.split(/\s+-\s+voz:\s*/i);
  /* a aparencia do falante vem da biblia do projeto (assets.md): nome + idade + pele + olhos + cabelo + roupa */
  const look = characterSheet(c.projectDir).find((ch) => ch.name.trim().toLowerCase() === quem.trim().toLowerCase()
    || ch.name.split(/\s+/).some((w) => w.length > 2 && quem.toLowerCase().includes(w.toLowerCase())))?.look || lookFromCast || '';
  const aparencia = look ? ` How ${quem} looks: ${look}.` : '';
  const voz = vozDesc ? ` Voice type: ${vozDesc}.` : '';
  /* PENSAMENTO: a mesma linha, ouvida como voz interior, com a boca fechada o clipe inteiro */
  if (isThought(s)) return `INNER VOICE (THOUGHT) - ONE SINGLE LINE, NOTHING ELSE.
Language: ${lang}.${idiomaRegra}
${quem} does NOT speak out loud: ${quem}'s mouth stays completely closed and still for the whole clip, lips never move; ${quem} looks lost in thought.${aparencia}${voz}
We hear ${quem}'s inner voice as a soft, intimate voice-over, exactly word for word: "${h3SpokenText(s.narration)}"
Say nothing before and nothing after this line. No other voice. The line is already in ${lang} - pronounce it exactly.

SHOT: ${visualPrompt(c)}`;
  /* a fala vem PRIMEIRO: prompt longo em ingles no fim fazia o Muse narrar em ingles */
  return `SPOKEN AUDIO - ONE SINGLE LINE, NOTHING ELSE.
Language: ${lang}.${idiomaRegra}
The speaker is ${quem}. Only ${quem} speaks and only ${quem}'s lips move; every other person in frame keeps their mouth closed and silent.
The ONLY words spoken in this clip, exactly word for word: "${h3SpokenText(s.narration)}"
Say nothing before and nothing after this line. Do NOT narrate, do NOT describe the scene, do NOT comment, do NOT paraphrase, do NOT translate. No narrator, no voice-over, no second voice, no chorus, no echo. The line is already in ${lang} - pronounce it exactly as written, in a ${how} tone.${aparencia}${voz}

SHOT: ${visualPrompt(c)}`;
}

/**
 * Voz gerada pelo próprio vídeo (Muse/Meta AI): o áudio do clipe vira a narração da cena,
 * como no MiniMax H3, mas sem silenciar nada (o clipe já traz a ambiência).
 */
/**
 * REVISOR DE QUADRINHO: confere a fala (texto exato, idioma do projeto, sem narração) e o visual
 * (só um personagem fala; movimentos fora do prompt; cabelo/olhos/roupa). Devolve o motivo da
 * reprovação ou '' quando o clipe está aprovado.
 */
/**
 * ARQUIVO DE PROMPTS COMPLETO: antes do 1º clipe, os prompts do MiniMax H3 de TODAS as cenas, de uma vez, em
 * prompts/h3-prompts.md (referências de cada cena + o prompt inteiro). Feito uma vez por plano de cenas (assinatura
 * dos planos); cada clipe continua gravando o prompt exato que foi ao modelo em scenes/<id>/clips/h3-prompt.txt.
 */
const H3_ALL_DONE = new Set<string>();
export function allH3Prompts(c: ExecContext): void {
  try {
    const scenes = (c.project.scenes ?? []).filter((x) => x.shots?.length);
    if (!scenes.length) return;
    const sig = crypto.createHash('sha1').update(JSON.stringify(scenes.map((x) => [x.id, x.durationSec, x.shots, x.wardrobe, x.location, x.part]))).digest('hex').slice(0, 12);
    const file = path.join(c.projectDir, 'prompts', 'h3-prompts.md');
    const key = `${c.projectDir}|${sig}`;
    if (H3_ALL_DONE.has(key)) return;
    H3_ALL_DONE.add(key);
    try { if (fs.readFileSync(file, 'utf8').includes(`assinatura: ${sig}`)) return; } catch { /* ainda não existe */ }
    const sp = c.step.params as Record<string, unknown> | undefined;
    const out: string[] = [`# Prompts do MiniMax H3 — ${c.project.name}`, '', `${scenes.length} cenas · gerado de uma vez antes dos clipes · assinatura: ${sig}`,
      'A voz de referência (<Audio N>), quando houver, entra na hora de gerar cada clipe; o prompt exato de cada um fica em scenes/<id>/clips/h3-prompt.txt.', ''];
    for (const s0 of scenes) {
      const s1 = { ...s0, shots: [...(s0.shots ?? [])] };
      const body = nameTheBody(c.project, c.projectDir, s1);
      if (body) s1.shots = body.shots;
      const refs = ref2vPictures(c.settings, c.project, c.projectDir, s1, { storyboard: sp?.['storyboardI2v'] !== false && sp?.['storyboard'] !== false, direct: !!sp?.['refsDirect'], noSet: !!sp?.['refVideo'] });
      const k = Math.min(refs.files.length, 9);
      const prompt = buildRef2vPrompt({ durationSec: s1.durationSec || 8, shots: talkShots(c.project, s1.id, s1.shots), style: storyStyle(c.project, { video: true }), setting: sceneSettingText(c.project as never, s1), wardrobe: refs.wardrobe, ages: refs.ages,
        soundscape: s1.soundscape, music: 'N/A', language: c.project.language, pictures: refs.pictures.slice(0, k), voices: [], identities: refs.identities });
      out.push(`## ${s1.id} — ${s1.title ?? ''}${s1.part ? ` · Parte ${s1.part}` : ''} · ${s1.durationSec ?? '?'} s`, '',
        ...refs.pictures.slice(0, k).map((p, i) => `- <Picture ${i + 1}> ${p.role === 'panel' ? 'painel' : p.name} — ${path.relative(c.projectDir, refs.files[i] ?? '').replace(/\\/g, '/') || refs.files[i]}`), '',
        '```', prompt, '```', '');
    }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, out.join('\n'));
    c.log(`📝 prompts do MiniMax H3 de todas as ${scenes.length} cenas em [prompts/h3-prompts.md](${url.pathToFileURL(file).href})`);
  } catch (e) { c.log(`⚠ arquivo de prompts não gravado: ${(e as Error).message.slice(0, 160)}`); }
}

/** Planos da cena com quem cada um fala e para que lado olha (olhar do diálogo no quadrinho/drama). */
function talkShots(p: ExecContext['project'], sceneId: string, shots: H3Shot[] | undefined): H3Shot[] {
  if (!shots?.length) return shots ?? [];
  const cast = storyCast({ characters: (p.characters ?? []).filter((x) => ((x as { entity?: string }).entity ?? 'character') === 'character'), cast: p.cast } as never);
  return shotAddressees((p.scenes ?? []).map((s) => (s.id === sceneId ? { ...s, shots } : s)) as never, sceneId, cast);
}

async function comicReview(c: ExecContext, video: string, toolsDir?: string): Promise<string> {
  void toolsDir;
  const sc = c.scene;
  const want = String(sc?.narration ?? '').trim();
  if (!want || !c.sceneDir) return '';
  const nrm = (t: unknown) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  let heard = '';
  try { heard = JSON.parse(fs.readFileSync(wordsPath(c.sceneDir), 'utf8')).text ?? ''; } catch { heard = ''; }
  const h = nrm(heard);
  const tw = nrm(want).split(' ').filter(Boolean);
  const sh = new Set(h.split(' '));
  const ratio = tw.length ? tw.filter((x) => sh.has(x)).length / tw.length : 1;
  const ptptMarks = /\b(estas a|estou a|telemovel|ecra|autocarro|pequeno almoco|casa de banho|rapariga|fixe|giro|portagem)\b/.test(h);
  const brMarks = /\b(voce|a gente|celular|onibus|garoto|garota|banheiro|cafe da manha|legal|bacana)\b/.test(h);
  const enStop = (h.match(/\b(the|and|you|your|this|that|with|there|they|are|is|what|have|from|very|love|dance|happy|beautiful|together|night|garden|look|at|them|make|such|couple|do|does|did|not|of|to|in|on|for|it|was|were|be|been|will|would|can|could|should|my|me|we|us|our|his|her|their)\b/g) || []).length;
  const ptStop = (h.match(/\b(de|que|nao|e|o|a|os|as|um|uma|para|com|por|do|da|dos|das|no|na|nos|nas|se|me|te|ele|ela|eles|elas|voce|voces|meu|minha|seu|sua|muito|mais|ja|so|aqui|ali|isso|isto|aquilo|tem|ter|vai|vou|foi|era|sou|esta|estou)\b/g) || []).length;
  const esMarks = /\b(el|los|las|que|con|para|muy|noche|jardin|amor|bella|hermosa)\b/.test(h);
  const projLang = String(c.project.language || 'pt-BR');
  const isPt = /^pt/i.test(projLang);
  const isEn = /^en/i.test(projLang);
  const langName = isPt ? 'portugues do Brasil (pt-BR)' : h3Language(projLang);
  const bad: string[] = [];
  if (ratio < 0.6) bad.push(`the spoken line does not match the script (heard: "${heard}"; expected: "${want}")`);
  if (isPt) {
    if (enStop > ptStop && enStop >= 2) bad.push('the line was spoken in English; the project requires Brazilian Portuguese (pt-BR)');
    if (ptptMarks) bad.push('the line was spoken in European Portuguese; the project requires Brazilian Portuguese (pt-BR)');
  } else if (isEn) {
    if (ptptMarks || brMarks || esMarks) bad.push('the line was spoken in another language; the project language is English');
  }
  try {
    const dir = path.join(c.sceneDir, 'review');
    fs.mkdirSync(dir, { recursive: true });
    const sheet = path.join(dir, 'comic-sheet.jpg');
    await sceneReview.reviewSheet(c.settings.ffmpeg, c.settings.ffprobe, video, sheet, c.signal, c.project.aspect);
    if (fs.existsSync(sheet)) {
      const prompt = [
        `Voce e o REVISOR DE QUADRINHO do FilmForge. Abra o contact sheet "${sheet}" (8 quadros, com o tempo) do clipe "${video}".`,
        `MOVIMENTOS E ACAO PREVISTOS (o unico movimento permitido no clipe): ${String(sc?.visualIntent ?? '').slice(0, 1400)}`,
        `A UNICA fala do clipe e de ${sc?.speaker ?? 'um personagem'}: "${want}".`,
        `Idioma do projeto: ${langName}. A fala TEM de estar exatamente nesse idioma: reprove se sair em outro idioma ou com sotaque de outro pais.`,
        'Responda SO com JSON: {"ok": true|false, "issues": ["..."]}.',
        `Reprove (ok:false) se: (1) MAIS DE UM personagem mexe a boca ou parece falar a mesma frase (coro, unissono, eco) - so ${sc?.speaker ?? 'o falante'} pode falar; (2) ha narrador, voz em off, segunda voz ou legenda; (3) alguem descreve a cena em vez de dizer a frase; (4) cabelo, cor dos olhos, pele ou roupa de um personagem mudou em relacao a referencia; (5) aparece texto, letreiro ou marca d'agua; (6) qualquer movimento, gesto, acao, entrada ou saida de personagem, beijo, danca, corrida, briga, mudanca de camera ou de cenario que NAO esteja em MOVIMENTOS E ACAO PREVISTOS; (7) alguem faz algo diferente do descrito (ex.: personagem que so observa entra na danca, ou um gesto que o prompt nao pede).`,
        'issues vazio se estiver tudo certo.',
      ].join('\n');
      const vision: any[] = [{ type: 'harness', harness: 'antigravity' }, { type: 'harness', harness: 'claude', model: 'sonnet' }, { type: 'harness', harness: 'codex' }];
      for (const b of vision) {
        try {
          const { cfg, model } = await resolveHarness(c.settings, b);
          const http = isHttpHarness(cfg);
          const r = await runHarness(cfg, { cwd: dir, prompt, model, signal: c.signal, timeoutSec: 300, images: http ? [sheet] : undefined, tools: http ? undefined : { roots: [dir], allowShell: false } });
          if (!r.ok && !r.stdout.includes('{')) continue;
          const issues = sceneReview.parseReview(r.stdout);
          if (!Array.isArray(issues)) continue;
          if (issues.length) bad.push(...issues);
          break;
        } catch (e) { c.log(`revisor de quadrinho: ${(e as Error).message.slice(0, 120)}`); }
      }
    }
  } catch (e) { c.log(`revisor de quadrinho (visual): ${(e as Error).message.slice(0, 120)}`); }
  return bad.join('; ');
}

async function keepVideoAudio(c: ExecContext, video: string, toolsDir?: string, label = 'Muse AI'): Promise<void> {
  if (!c.sceneDir) return;
  const dir = path.join(c.sceneDir, 'audio');
  fs.mkdirSync(dir, { recursive: true });
  const out = path.join(dir, 'narration.wav');
  try {
    await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', video, '-vn', '-ac', '2', '-ar', '44100', out], c.signal);
    if (!fs.existsSync(out) || fs.statSync(out).size < 2000) throw new Error('clipe sem áudio');
    for (const f of fs.readdirSync(dir)) if (f.startsWith('narration.') && f !== 'narration.wav') fs.rmSync(path.join(dir, f), { force: true });
    fs.writeFileSync(path.join(dir, '.from-video'), '1');
    c.log(`${label}: a voz do vídeo virou a narração da cena`);
  } catch (e) {
    fs.rmSync(out, { force: true });
    fs.rmSync(path.join(dir, '.from-video'), { force: true });
    c.log(`${label}: o vídeo veio sem áudio (${(e as Error).message.slice(0, 120)}) — a cena fica sem fala`);
    return;
  }
  /* tempos das palavras para as legendas (o áudio não é cortado) */
  if (!c.scene?.narration?.trim() || !toolsDir) return;
  try {
    const cfg = c.settings.whisper ?? { python: 'python', model: 'small', device: 'cpu' };
    const w = await transcribe(cfg, path.join(toolsDir, 'whisper_words.py'), out, wordsPath(c.sceneDir), c.project.language, c.signal);
    fs.writeFileSync(wordsPath(c.sceneDir), JSON.stringify(w, null, 1));
    c.log(`${label}: palavras do áudio para as legendas (${w.words.length})`);
  } catch (e) { c.log(`${label}: tempos das palavras indisponíveis (${(e as Error).message.slice(0, 100)})`); }
}

/** Efeitos gerados por IA viram scenes/<id>/audio/sfx.wav (estéreo 44,1 kHz, no tamanho da cena) — o formato que a montagem mistura. */
async function sceneSfxWav(c: ExecContext, file: string): Promise<string> {
  if (!c.sceneDir) throw new Error('efeitos sonoros são por cena');
  const out = path.join(c.sceneDir, 'audio', 'sfx.wav');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const sec = Math.max(0.5, c.scene?.durationSec ?? 4).toFixed(3);
  const tmp = `${out}.tmp.wav`;
  await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', file, '-af', `aformat=sample_rates=44100:channel_layouts=stereo,apad=whole_dur=${sec},atrim=end=${sec}`, '-ac', '2', '-ar', '44100', tmp], c.signal);
  fs.copyFileSync(tmp, out); fs.rmSync(tmp, { force: true });
  if (path.resolve(file) !== path.resolve(out)) try { fs.rmSync(file, { force: true }); } catch { /* ok */ }
  if (!sfx.validWav(out)) throw new Error('efeito sonoro gerado ficou vazio');
  c.log(`efeitos sonoros por IA: ${path.basename(out)} (${sec} s)`);
  return out;
}

/** Uma geração por vez em cada conta do Flow (a página é uma só). */
const flowLocks = new Map<string, Promise<unknown>>();
/**
 * Flow SEM conta fixa (nem no projeto nem na etapa): tenta a última conta que funcionou e depois as outras — a escolha
 * antiga ("primeira com perfil do navegador") ficava presa numa conta cujo login expirou mesmo com outra conta logada.
 */
let flowGoodAccount: string | undefined;
/** pasta tools (Whisper) para a conferência da fala dos clipes do Guru */
let guruToolsDir: string | undefined;
const flowExec = (o: ExecutorOptions): Executor => {
  const one = flowExecFor(o);
  return async (c) => {
    const b = c.binding as FlowBinding;
    if (b.site === 'guru') { guruToolsDir = o.toolsDir ?? guruToolsDir; return guruExec(c); }
    const fixed = c.project.flowAccount || b.account;
    if (fixed) return one(c, fixed);
    const ids = [...new Set([flowGoodAccount, ...(c.settings.automations?.accounts ?? []).map((a) => a.id)].filter((x): x is string => !!x))];
    let last: unknown;
    for (const id of ids.length ? ids : [undefined as unknown as string]) {
      try { const r = await one(c, id); flowGoodAccount = id; return r; }
      catch (e) {
        last = e;
        if (c.signal.aborted || !/não está logada no Flow/.test((e as Error).message)) throw e;
        c.log(`Flow: a conta "${id}" está sem login — tentando a próxima conta`);
      }
    }
    throw last instanceof Error ? last : new Error('nenhuma conta logada no Flow');
  };
};
/**
 * GURU STUDIO (Byte · Seedance 2.5) no navegador da conta de Automações: o MESMO prompt e as MESMAS referências do MiniMax H3
 * (planos da cena, elenco, cenário, painel — até 9), prompt cortado em 5000 caracteres, proporção do projeto, 10 s.
 */
/** Pares de troca do roteiro do clone: "SAI: …/ENTRA: …" ou numerados "SAI 1:/ENTRA 1:", "SAI 2:/ENTRA 2:". Função pura. */
/** Alvo CURTO da troca para o Qwen Image Swap: "the <bicho/pessoa> on the <lado>" (gatos-sapecas: a descrição longa do SAI,
 *  com posições de vários planos e o mesmo laço do novo, fazia o Qwen achar que o gatinho já era o novo e não trocava). Função pura. */
export function swapTarget(sai: string): string {
  const pos = /\b(?:on|at) the (left|right|center|centre|middle|background|foreground)\b/i.exec(sai)?.[1]?.toLowerCase();
  const noun = /\b(?:an?|the)\s+((?:[\w-]+\s+){0,6}?(?:cat|kitten|dog|puppy|man|woman|boy|girl|child|person|lady|guy|animal|bird|rabbit|fox|bear))\b/i.exec(sai)?.[1];
  if (!noun) return /^the\b/i.test(sai) ? sai : `the ${sai}`;
  return `the ${noun.trim()}${pos ? ` on the ${pos}` : ''}`;
}
/** Resposta do revisor {"present":[1,2]} → números válidos (1..n); sem JSON → undefined. Função pura. */
export function parsePresent(out: string, n: number): number[] | undefined {
  const m = /\{[^{}]*"present"\s*:\s*\[([^\]]*)\][^{}]*\}/.exec(out);
  if (!m) return undefined;
  return [...new Set(m[1]!.split(',').map((x) => Number(x.trim())).filter((x) => Number.isInteger(x) && x >= 1 && x <= n))];
}
/** Clone (v2v): o plano de cenas descrevia o trecho ERRADO (s01 = sofá; o original abre na mesa) e o H3 seguia o texto, não o vídeo.
 *  Agora um só plano: "exatamente como o <Video 1>", com quem entra no lugar de quem (pares SAI/ENTRA do roteiro). */
function v2vShots(c: ExecContext): Scene['shots'] {
  let script = ''; try { script = fs.readFileSync(path.join(c.projectDir, 'script.md'), 'utf8'); } catch { /* sem roteiro */ }
  return [{ t: 0, action: v2vAction(cloneSwapPairs(script)) } as Scene['shots'][number]];
}
/** Texto do plano único do clone. Função pura. */
export function v2vAction(pairs: Array<{ sai: string; entra?: string }>): string {
  const sw = pairs.filter((p) => p.entra).map((p) => `${p.entra!.split(/\s+[—-]\s+/)[0]!.trim()} takes the place of ${swapTarget(p.sai)}`);
  return `Exactly the same shots, framing, camera angles, cuts, positions, actions and timing as <Video 1>, from its first frame to its last${sw.length ? `; ${sw.join('; ')}` : ''}. Everything else stays exactly as in <Video 1>`;
}
/** Pergunta ao revisor = harness/LLM DO PROJETO (1ª etapa com harness da rota), com imagens. */
/** Caixa (pixels) do personagem-alvo numa janela: o revisor vê 3 quadros (início/meio/fim) e dá a união normalizada; margem
 *  de 8%, lados pares. Sem resposta, caixa grande demais (>80% da área) ou pequena demais: undefined (janela inteira). */
async function swapCropBox(c: ExecContext, seg: string, target: string, keep: string, dir: string, key: string): Promise<{ x: number; y: number; w: number; h: number; W: number; H: number } | undefined> {
  const dims = await ff.run(c.settings.ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', seg], c.signal)
    .then((r) => { const j = JSON.parse(r.stdout) as { streams?: Array<{ width?: number; height?: number }>; format?: { duration?: string } }; return { W: j.streams?.[0]?.width ?? 0, H: j.streams?.[0]?.height ?? 0, d: parseFloat(j.format?.duration ?? '0') || 0 }; })
    .catch(() => ({ W: 0, H: 0, d: 0 }));
  if (!dims.W || !dims.H || !dims.d) return undefined;
  const cache = path.join(dir, `recorte-${key.replace(/[^\d.+]/g, '')}.json`);
  let nb: number[] | undefined;
  try { const j = JSON.parse(fs.readFileSync(cache, 'utf8')) as { target?: string; box?: number[]; v?: number }; if (j.target === target && j.v === 2) nb = j.box; } catch { /* perguntar */ }
  if (!nb) {
    const frs: string[] = [];
    /* 8 quadros: com 3 a caixa cortava a cabeça/cauda quando o gato se inclinava ou pulava entre eles (gatos v5, 27/12) */
    for (const [j, t] of [0.03, 0.17, 0.31, 0.45, 0.59, 0.73, 0.87, 0.97].entries()) {
      const fr = path.join(dir, `recorte-${key.replace(/[^\d.+]/g, '')}-${j}.jpg`);
      await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-ss', (dims.d * t).toFixed(3), '-i', seg, '-frames:v', '1', fr], c.signal).catch(() => undefined);
      if (fs.existsSync(fr)) frs.push(fr);
    }
    if (frs.length < 6) return undefined;
    const out = await askProjectHarnessJson(c, `Images 1 to ${frs.length} are frames (${dims.W}x${dims.H}) of the same video shot, in time order.\nTarget character: ${target}.${keep ? `\nOther characters (NOT the target): ${keep}.` : ''}\nGive ONE bounding box that contains the whole target character in ALL these frames (the union of its positions), including head, ears, paws and the full tail, even when it leans, jumps or walks, and that leaves out the other characters as much as possible.\nAnswer ONLY with JSON: {"seen":"one short sentence describing where the target is","box":[x0,y0,x1,y1]} with coordinates normalized from 0 to 1 (x from the left, y from the top).`, frs, dir);
    try { const j = JSON.parse(out) as { box?: unknown; seen?: string }; if (Array.isArray(j.box) && j.box.length === 4 && j.box.every((v) => typeof v === 'number') && (j.seen ?? '').trim().length > 8) nb = j.box as number[]; } catch { /* sem resposta */ }
    if (!nb) { c.log('troca por recorte: o revisor não deu a caixa do personagem — janela inteira'); return undefined; }
    fs.writeFileSync(cache, JSON.stringify({ target, box: nb, v: 2 }, null, 2));
  }
  let [x0, y0, x1, y1] = nb.map((v) => Math.max(0, Math.min(1, v > 1.5 ? v / 1000 : v))) as [number, number, number, number];
  if (x1 < x0) [x0, x1] = [x1, x0];
  if (y1 < y0) [y0, y1] = [y1, y0];
  const m = 0.12; x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(1, x1 + m); y1 = Math.min(1, y1 + m);
  /* perto da moldura: vai até ela (sem faixa fina do original na borda) */
  if (x0 < 0.1) x0 = 0; if (y0 < 0.1) y0 = 0; if (x1 > 0.9) x1 = 1; if (y1 > 0.9) y1 = 1;
  const area = (x1 - x0) * (y1 - y0);
  if (area > 0.8 || x1 - x0 < 0.15 || y1 - y0 < 0.15) { c.log(`troca por recorte: caixa de ${Math.round(area * 100)}% da área — janela inteira`); return undefined; }
  const x = Math.floor((x0 * dims.W) / 2) * 2, y = Math.floor((y0 * dims.H) / 2) * 2;
  const w = Math.min(dims.W - x, Math.round(((x1 - x0) * dims.W) / 2) * 2), h = Math.min(dims.H - y, Math.round(((y1 - y0) * dims.H) / 2) * 2);
  return { x, y, w: w & ~1, h: h & ~1, W: dims.W, H: dims.H };
}
/** O harness escolhido no projeto ({type:'harness',harness,model}), para rotas sem etapa de harness. */
function projectHarnessBinding(c: ExecContext): HarnessBinding | undefined {
  const h = (c.project as { harness?: unknown }).harness as { type?: string; harness?: string } | undefined;
  return h && h.type === 'harness' && h.harness ? (h as unknown as HarnessBinding) : undefined;
}
async function askProjectHarness(c: ExecContext, prompt: string, images: string[], cwd: string): Promise<string> {
  const qb = ((c.project.route?.steps ?? []).filter((st) => st.enabled !== false).flatMap((st) => st.bindings ?? []).find((bb) => bb.type === 'harness') ?? projectHarnessBinding(c)) as HarnessBinding | undefined;
  if (!qb) throw new Error('a rota não tem etapa com harness');
  const hq = await resolveHarness(c.settings, qb, c.project.route?.harnessFallback);
  return (await runHarness(hq.cfg, { cwd, prompt, model: hq.model, effort: (qb.effort ?? hq.cfg.effort) as never, signal: c.signal, timeoutSec: 300,
    env: hq.id === 'antigravity' ? agyEnvForProject(c.settings, c.project) : undefined, images, tools: isHttpHarness(hq.cfg) ? undefined : { roots: [cwd], allowShell: false } })).stdout;
}
/** Como askProjectHarness, mas insiste até vir um JSON: cada harness da rota (na ordem), 2 tentativas cada, registrando o
 *  que veio quando não há JSON (futebol, 24/12: o revisor voltou sem JSON e o pedido em português — "gato cinza LISTRADO" —
 *  virou uma camiseta listrada no H3). Devolve o texto do JSON, ou '' se ninguém respondeu. */
export async function askProjectHarnessJson(c: ExecContext, prompt: string, images: string[], cwd: string): Promise<string> {
  const bs = (c.project.route?.steps ?? []).filter((st) => st.enabled !== false).flatMap((st) => st.bindings ?? []).filter((bb) => bb.type === 'harness') as HarnessBinding[];
  /* rota só com builtins (troca H3: edit + thumbnail): o harness do projeto — antes o revisor nem rodava e as duas passadas
     dos gatos trocaram o mesmo gato (27/12) */
  const pb = projectHarnessBinding(c); if (pb) bs.push(pb);
  const seen = new Set<string>();
  for (const qb of bs) {
    const key = `${qb.harness}:${qb.model ?? ''}`; if (seen.has(key)) continue; seen.add(key);
    for (let at = 1; at <= 2; at++) {
      try {
        const hq = await resolveHarness(c.settings, qb, c.project.route?.harnessFallback);
        const out = (await runHarness(hq.cfg, { cwd, prompt, model: hq.model, effort: (qb.effort ?? hq.cfg.effort) as never, signal: c.signal, timeoutSec: 300,
          env: hq.id === 'antigravity' ? agyEnvForProject(c.settings, c.project) : undefined, images, tools: isHttpHarness(hq.cfg) ? undefined : { roots: [cwd], allowShell: false } })).stdout;
        const m = /\{[\s\S]*\}/.exec(out);
        if (m) { try { JSON.parse(m[0]); return m[0]; } catch { /* JSON quebrado */ } }
        c.log(`revisor (${hq.id}${hq.model ? '/' + hq.model : ''}, tentativa ${at}) sem JSON: ${out.replace(/\s+/g, ' ').slice(0, 160) || '(vazio)'}`);
      } catch (e) { if (c.signal.aborted) throw e; c.log(`revisor (${qb.harness}, tentativa ${at}) falhou: ${(e as Error).message.slice(0, 140)}`); }
    }
  }
  return '';
}
/** Resposta {"map":[{"n":1,"target":"…"|null}]} → alvo por personagem novo (índice 0..n-1). Função pura. */
export function parseCastMap(out: string, n: number): Array<string | undefined> | undefined {
  const m = /\{[\s\S]*"map"[\s\S]*\}/.exec(out);
  if (!m) return undefined;
  try {
    const j = JSON.parse(m[0]) as { map?: Array<{ n?: number; target?: string | null }> };
    const r: Array<string | undefined> = Array.from({ length: n }, () => undefined);
    for (const x of j.map ?? []) if (Number.isInteger(x.n) && x.n! >= 1 && x.n! <= n && typeof x.target === 'string' && x.target.trim()) r[x.n! - 1] = x.target.trim().replace(/^(?!the\b)/i, 'the ');
    return r;
  } catch { return undefined; }
}
/** Caixas [x0,y0,x1,y1] (0–1000) da resposta do revisor, por personagem novo. Função pura. */
export function parseCastBoxes(out: string, n: number): Array<[number, number, number, number] | undefined> {
  const r: Array<[number, number, number, number] | undefined> = Array.from({ length: n }, () => undefined);
  const m = /\{[\s\S]*"map"[\s\S]*\}/.exec(out);
  if (!m) return r;
  try {
    for (const x of (JSON.parse(m[0]) as { map?: Array<{ n?: number; box?: unknown }> }).map ?? []) {
      const b = Array.isArray(x.box) ? (x.box as unknown[]).map(Number) : [];
      if (Number.isInteger(x.n) && x.n! >= 1 && x.n! <= n && b.length === 4 && b.every((v) => Number.isFinite(v) && v >= 0 && v <= 1000) && b[2]! > b[0]! && b[3]! > b[1]!) r[x.n! - 1] = b as [number, number, number, number];
    }
  } catch { /* sem caixas */ }
  return r;
}
/** Roupa que cada alvo veste no quadro original ("outfit" na resposta do revisor), por personagem novo. Função pura. */
export function parseCastOutfits(out: string, n: number): Array<string | undefined> {
  const r: Array<string | undefined> = Array.from({ length: n }, () => undefined);
  const m = /\{[\s\S]*"map"[\s\S]*\}/.exec(out);
  if (!m) return r;
  try {
    for (const x of (JSON.parse(m[0]) as { map?: Array<{ n?: number; outfit?: unknown }> }).map ?? []) {
      if (Number.isInteger(x.n) && x.n! >= 1 && x.n! <= n && typeof x.outfit === 'string' && x.outfit.trim()) r[x.n! - 1] = x.outfit.trim().slice(0, 160);
    }
  } catch { /* sem roupa */ }
  return r;
}
/** As peças de roupa do look do personagem ("…, burgundy skirt suit, cream silk blouse") — sem olhos, cabelo, pele, idade. Função pura. */
export function lookGarments(look: string): string {
  const G = /\b(sweater|turtleneck|jeans|blazer|coat|overcoat|jacket|dress|minidress|shirt|blouse|skirt|suit|trousers|pants|hoodie|cardigan|vest|socks|sneakers|boots|shoes|heels|scarf|hat|cap|gloves|t-shirt|tee|jumper|overalls|uniform|robe|apron|tie|necklace|choker|watch|sobretudo|vestido|terno|conjunto|blusa|saia|camisa|calça|suéter|botas|tênis|gargantilha|relógio|casaco|jaqueta)\b/i;
  return look.split(/[,;.]|\s(?:with|over|e|and)\s/i).map((x) => x.trim()).filter((x) => x.length > 3 && G.test(x) && !/\b(eyes?|hair|skin|face|years?|olhos|cabelos?|pele|rosto|anos)\b/i.test(x)).join(', ');
}
/** Retângulo apertado (pad) dentro do recorte ampliado r: só ele volta ao quadro — o resto do recorte (quem está ao lado)
 *  fica o de antes. Pura: devolve o corte no patch (escala de r) e o destino no quadro. */
export function tightInCrop(box: [number, number, number, number], W: number, H: number, r: { x: number; y: number; w: number; h: number }, pad = 0.08): { inPatch: { x: number; y: number; w: number; h: number }; onFrame: { x: number; y: number; w: number; h: number } } {
  const t = cropRect(box, W, H, pad);
  const x = Math.max(r.x, t.x), y = Math.max(r.y, t.y);
  const e = (v: number) => Math.floor(v / 2) * 2;
  const w = e(Math.min(r.x + r.w, t.x + t.w) - x), h = e(Math.min(r.y + r.h, t.y + t.h) - y);
  return { inPatch: { x: x - r.x, y: y - r.y, w, h }, onFrame: { x, y, w, h } };
}
/** Cola só a caixa da pessoa (tightInCrop) do recorte trocado `raw` (gerado sobre o recorte ampliado r) em `base`. */
async function pasteTight(c: ExecContext, base: string, raw: string, r: { x: number; y: number; w: number; h: number }, box: [number, number, number, number], W: number, H: number, dest: string): Promise<string> {
  const t = tightInCrop(box, W, H, r);
  if (t.onFrame.w < 32 || t.onFrame.h < 32) return featherPaste(c, base, raw, r, dest, false);
  const sub = dest.replace(/\.png$/, '-caixa.png');
  await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', raw, '-vf', `scale=${r.w}:${r.h},crop=${t.inPatch.w}:${t.inPatch.h}:${t.inPatch.x}:${t.inPatch.y}`, '-frames:v', '1', sub], c.signal);
  return featherPaste(c, base, sub, t.onFrame, dest, false);
}
/** Caixas [x0,y0,x1,y1] (0–1000) de textos/marcas d'água ("text" na resposta do revisor). Função pura. */
export function parseTextBoxes(out: string): Array<[number, number, number, number]> {
  const m = /\{[\s\S]*\}/.exec(out);
  if (!m) return [];
  try {
    const t = (JSON.parse(m[0]) as { text?: unknown }).text;
    return (Array.isArray(t) ? t : []).map((b) => (Array.isArray(b) ? b.map(Number) : []))
      .filter((b) => b.length === 4 && b.every((v) => Number.isFinite(v) && v >= 0 && v <= 1000) && b[2]! > b[0]! && b[3]! > b[1]!) as Array<[number, number, number, number]>;
  } catch { return []; }
}
/** Caixa (0–1000) de um texto → retângulo do delogo (folga pequena, sempre 1 px dentro da imagem). Função pura. */
export function delogoRect(box: [number, number, number, number], W: number, H: number, pad = 0.15): { x: number; y: number; w: number; h: number } | undefined {
  const bw = (box[2] - box[0]) / 1000 * W, bh = (box[3] - box[1]) / 1000 * H;
  const x0 = Math.max(1, Math.floor(box[0] / 1000 * W - bw * pad)), y0 = Math.max(1, Math.floor(box[1] / 1000 * H - bh * pad));
  const x1 = Math.min(W - 2, Math.ceil(box[2] / 1000 * W + bw * pad)), y1 = Math.min(H - 2, Math.ceil(box[3] / 1000 * H + bh * pad));
  return x1 - x0 >= 4 && y1 - y0 >= 4 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : undefined;
}
/** Recorte com folga em volta da caixa (0–1000) → retângulo em pixels dentro da imagem. Função pura. */
export function cropRect(box: [number, number, number, number], W: number, H: number, pad = 0.35): { x: number; y: number; w: number; h: number } {
  const bw = (box[2] - box[0]) / 1000 * W, bh = (box[3] - box[1]) / 1000 * H;
  const x0 = Math.max(0, box[0] / 1000 * W - bw * pad), y0 = Math.max(0, box[1] / 1000 * H - bh * pad);
  const x1 = Math.min(W, box[2] / 1000 * W + bw * pad), y1 = Math.min(H, box[3] / 1000 * H + bh * pad);
  const e = (v: number) => Math.floor(v / 2) * 2;
  return { x: e(x0), y: e(y0), w: Math.max(32, e(x1 - x0)), h: Math.max(32, e(y1 - y0)) };
}
/** Filtro da colagem com borda suave (alfa em rampa de `feather` px) e um leve desfoque que tira a nitidez exagerada do Qwen. Função pura. */
export function featherFilter(r: { x: number; y: number; w: number; h: number }, W: number, H: number, fromFull: boolean, feather = 24): string {
  const src = fromFull ? `[1]scale=${W}:${H},crop=${r.w}:${r.h}:${r.x}:${r.y}` : `[1]scale=${r.w}:${r.h}`;
  const F = Math.max(4, Math.min(feather, Math.floor(Math.min(r.w, r.h) / 6)));
  return `${src},gblur=sigma=0.6,format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='255*min(1\\,min(min(X\\,W-1-X)\\,min(Y\\,H-1-Y))/${F})'[p];[0][p]overlay=${r.x}:${r.y}`;
}
/** Cola `patch` (o recorte trocado, ou o quadro inteiro trocado com fromFull) só no retângulo r de `base`, com borda suave. */
async function featherPaste(c: ExecContext, base: string, patch: string, r: { x: number; y: number; w: number; h: number }, dest: string, fromFull: boolean): Promise<string> {
  const dims = await ff.run(c.settings.ffprobe, ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', base], c.signal).then((x) => x.stdout.trim().split(',').map(Number));
  await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', base, '-i', patch, '-filter_complex', featherFilter(r, dims[0] || 1280, dims[1] || 720, fromFull), '-frames:v', '1', dest], c.signal);
  return dest;
}
/** Qwen Image Swap num recorte ampliado do quadro, colado de volta no mesmo lugar. */
async function cropSwap(c: ExecContext, o: ExecutorOptions, frame: string, ref: string, box: [number, number, number, number], dest: string, who: string): Promise<string> {
  const dims = await ff.run(c.settings.ffprobe, ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', frame], c.signal).then((r) => r.stdout.trim().split(',').map(Number));
  const W = dims[0] || 1080, H = dims[1] || 1920;
  const r = cropRect(box, W, H);
  const crop = dest.replace(/\.png$/, '-recorte.png');
  await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', frame, '-vf', `crop=${r.w}:${r.h}:${r.x}:${r.y}`, crop], c.signal);
  const swapped = await qwenSwapFrame(c, o, crop, [ref], dest.replace(/\.png$/, '-recorte-troca.png'), who);
  await featherPaste(c, frame, swapped, r, dest, false);
  c.log(`storyboard do original: troca no recorte ${r.w}x${r.h} em (${r.x},${r.y})`);
  return dest;
}
/** Quadro-chave do STORYBOARD DO ORIGINAL: o quadro do plano original com cada personagem novo no lugar do correspondente
 *  (o revisor diz quem é quem; Qwen Image Swap em sequência). Fica em storyboard/keyframe.png (reaproveitado se nada mudou). */
export type SetStrength = 'strong' | 'light' | 'none';
export interface RemakeSet { strength: SetStrength; set: string }

/** instrução de edição do quadro-chave: tira textos/marcas e aplica o ambiente novo na força pedida, sem mexer nos personagens nem na câmera */
export function storyboardCleanPrompt(s: RemakeSet | string, sheets: { location?: string; props?: string[] } = {}): string {
  const r: RemakeSet = typeof s === 'string' ? { strength: s.trim() ? 'light' : 'none', set: s } : s;
  const set = r.set.trim().replace(/\s+/g, ' ');
  const head = 'Edit <image1>: remove every caption, subtitle, watermark, logo and written text and paint the image behind them; no text anywhere. ';
  /* folhas do projeto: <image2> = local (a sala vira ESSE lugar, igual em todas as cenas), <image3..> = objetos */
  const props = (sheets.props ?? []).map((n, i) => `the ${n} looks exactly like <image${(sheets.location && r.strength !== 'none' ? 3 : 2) + i}> (shape, material, color)`);
  const propTxt = props.length ? ` In the scene, ${props.join('; ')}.` : '';
  if (sheets.location && r.strength !== 'none') return head + `The setting becomes the place shown in <image2> (${sheets.location}): its walls, floor, window, furniture, colors, materials, decor, as if this shot was filmed there; nothing of the old room stays (furniture may only keep its rough position so the action still works).${propTxt} `
    + 'Keep every character exactly as they are (same look, pose, expression and position) and keep what they hold; keep the camera angle, framing and composition; keep the natural lighting, light direction, exposure and color temperature of <image1> (no added color grading or HDR look).';
  if (propTxt) return head + propTxt.trim() + ' ' + storyboardCleanPrompt(r).slice(head.length);
  const keepCast = 'Keep every character exactly as they are (same look, pose, expression and position) and keep what they hold; keep the camera angle, framing and composition; keep the natural lighting, light direction, exposure and color temperature of <image1> (no added color grading or HDR look).';
  if (r.strength === 'none' || !set) return head + keepCast + ' Keep the room as it is.';
  if (r.strength === 'strong') return head + `Completely redesign the setting into a clearly different place: ${set} `
    + 'Every wall, piece of furniture, object, floor and window changes color, material and style to match this new setting; nothing of the old room stays (furniture may only keep its rough position so the action still works). ' + keepCast;
  return head + `Change the setting to a different room: ${set} ` + keepCast + ' Keep the main furniture in the same place.';
}

/** sala nova do remake para o prompt do vídeo ("the desk becomes X" → "the desk is X"); undefined = sem mudança de ambiente */
export function remakeSettingFrom(j: { strength?: string; set?: string } | undefined): string | undefined {
  if (!j || j.strength === 'none' || !j.set || j.set.trim().length < 20) return undefined;
  return 'The room: ' + j.set.trim().replace(/\b(become|becomes|turn into|turns into|is replaced by|are replaced by)\b/gi, (m) => /^(become|turn into|are replaced by)$/i.test(m) ? 'are' : 'is');
}
function remakeSetting(projectDir: string): string | undefined {
  try { return remakeSettingFrom(JSON.parse(fs.readFileSync(path.join(projectDir, 'reference', 'set-change.json'), 'utf8'))); } catch { return undefined; }
}
/** tira das ações da cena os materiais/cores do cenário ORIGINAL (o vídeo segue o texto e voltava para a sala antiga) */
/**
 * Storyboard: a roupa e os acessórios já estão no 1º quadro. Descritos no texto, o H3 os acrescentava no meio do clipe
 * (focinheira surgindo na s002 da moeda). Tira "wearing …" / "in a … vest" até a próxima ação. Função pura.
 */
export function stripWardrobe(action: string): string {
  return action.replace(/,?\s*\b(wearing|dressed in|in an?|with an?)\b(?=[^.,]*\b(vest|shirt|tunic|cloak|coat|armor|armour|dress|robe|muzzle|mask|helmet|collar|wraps?|guard|trousers|boots|gown|hood|coleira|focinheira)\b)[^.]*?(?=,\s*(?:head|eyes|one|facing|three-quarter|looking|staring|gripping|holding|arms?|hands?|raises|shouting|leaning|sitting|standing)\b|\.|$)/gi, '').replace(/\s{2,}/g, ' ').trim();
}
/** A cena PEDE gente ao fundo (multidão, aldeões, figurantes)? Aí o revisor não reprova pelos figurantes (moeda s002/s003: 2 refações perdidas). Função pura. */
export function crowdAsked(scene: { shots?: Array<{ action?: string }>; visualIntent?: string } | undefined): boolean {
  return /\b(crowd|villagers|townsfolk|onlookers|bystanders|passers-by|people|extras|multid[aã]o|alde[oõ]es|figurantes|povo|plateia)\b/i.test([scene?.visualIntent ?? '', ...(scene?.shots ?? []).map((x) => x.action ?? '')].join(' '));
}
/** Aparência de criatura (não humana)? Função pura. */
export function isCreatureLook(look: string): boolean {
  return /\b(creature|criatura|beast|fera|monster|monstro|drake|dragon|drag[aã]o|dracônic|draconic|wolf|lobo|werewolf|lobisomem|scaled|escamas?|horns?|chifres?|animal|cat|gato|dog|cachorro|demon|dem[oô]nio)\b/i.test(look);
}
/**
 * Plano CONTÍNUO no original (sem corte): o vídeo também é um plano só, a partir do quadro-chave. O plano de cenas
 * dividia o trecho em "planos" e o H3 cortava para uma pessoa inventada (moeda s002: corte para um homem que não é do elenco).
 * Fica o 1º plano; a fala de outro plano entra nele se houver uma só. Função pura.
 */
export function continuousShots<T extends { action?: string; speaker?: string; line?: string; transition?: string }>(shots: T[]): T[] {
  if (shots.length <= 1) return shots;
  const talk = shots.filter((s) => s.line?.trim());
  if (new Set(talk.map((s) => (s.speaker ?? '').trim().toUpperCase())).size > 1) return shots;
  const first = shots[0]!;
  const said = talk[0];
  return [{ ...first, ...(said && !first.line?.trim() ? { speaker: said.speaker, line: said.line } : {}), transition: undefined,
    action: `${first.action ?? ''} One continuous shot with no cuts: the camera stays on this framing for the whole clip.`.trim() }];
}
export function scrubOldSet<T>(shots: T): T {
  const clean = (s: string) => s.replace(/\s*\(#[0-9a-f]{3,8}(,\s*#[0-9a-f]{3,8})*\)/gi, '')
    .replace(/\b(warm |dark |light |rich )?(brown |honey |tan )?(wooden|wood|oak|walnut|mahogany|pine)\s+(?=(desk|table|floor|shelf|chair|cabinet)s?\b)/gi, '')
    .replace(/\b(warm |soft )?(taupe-greige|taupe|greige|beige)\s+(?=walls?\b)/gi, '').replace(/ {2,}/g, ' ');
  return JSON.parse(JSON.stringify(shots ?? null), (_k, v) => typeof v === 'string' ? clean(v) : v) as T;
}

/** lê a resposta do harness: {"strength":"strong|light|none","set":"..."} (aceita texto solto como "light") */
export function parseRemakeSet(ans: string): RemakeSet | undefined {
  const m = /\{[\s\S]*\}/.exec(ans);
  if (m) {
    try {
      const j = JSON.parse(m[0]) as { strength?: string; set?: string };
      const strength: SetStrength = j.strength === 'strong' || j.strength === 'none' ? j.strength : 'light';
      const set = String(j.set ?? '').replace(/\s+/g, ' ').trim().slice(0, 700);
      if (strength === 'none' || set.length >= 20) return { strength, set };
    } catch { /* texto solto */ }
  }
  const t = ans.replace(/^[\s"'`]+|[\s"'`]+$/g, '').replace(/\s+/g, ' ').slice(0, 700);
  return t.length >= 20 && !t.startsWith('{') ? { strength: 'light', set: t } : undefined;
}

/** ambiente novo do remake (o mesmo em todas as cenas), na força que o PEDIDO do projeto indica:
 *  params.storyboardSetChange/storyboardSetStrength, ou escrito UMA vez pelo harness do projeto a partir do pedido inicial
 *  (reference/set-change.json; refeito se o pedido mudar) */
async function remakeSetChange(c: ExecContext, frame: string): Promise<RemakeSet> {
  const prm = (c.step.params ?? {}) as Record<string, unknown>;
  const given = String(prm['storyboardSetChange'] ?? '').trim();
  const forced = ['strong', 'light', 'none'].includes(String(prm['storyboardSetStrength'])) ? String(prm['storyboardSetStrength']) as SetStrength : undefined;
  if (given) return { strength: forced ?? 'strong', set: given };
  const idea = String(c.project.idea ?? '').trim();
  const file = path.join(c.projectDir, 'reference', 'set-change.json');
  try { const j = JSON.parse(fs.readFileSync(file, 'utf8')) as RemakeSet & { idea?: string }; if (j.idea === idea && j.strength) return { strength: forced ?? j.strength, set: j.set ?? '' }; } catch { /* escreve */ }
  const ans = await askProjectHarness(c, 'Image 1 is a frame from the ORIGINAL video that is being remade. The user\'s request for the remake:\n"""' + idea.slice(0, 1200) + '"""\n'
    + 'Decide how much the setting must change, from the request: "strong" if it asks to change/swap/redesign the environment, setting, place or scenery, or names a different place or style (then the new setting follows that); '
    + '"none" if it asks to keep the same setting; otherwise "light" (a clearly different room of the same kind, to avoid copying). '
    + 'For "strong", every element must CONTRAST with image 1: a different color family AND a different material for the walls, desk/table, chair/seat, floor and decor (e.g. wood becomes white lacquer, painted metal or glass; plain beige walls become brick, tiles or a bold color), plus a different kind of window and lamp. '
    + 'Then describe the new setting as concrete CHANGES to image 1, one per element, e.g. "the walls become ..., the desk becomes ..., the chair becomes ..., the floor becomes ..., the plant becomes ..., the window becomes ..." (colors, materials, styles), keeping the same kind of layout so the action still works, at most 80 words, no people or animals. '
    + 'Answer ONLY JSON: {"strength":"strong|light|none","set":"..."}', [frame], path.dirname(frame));
  const r = parseRemakeSet(ans);
  if (!r) throw new Error(`o harness não descreveu o ambiente novo (${ans.replace(/\s+/g, ' ').slice(0, 120)})`);
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify({ idea, ...r }, null, 1));
  return { strength: forced ?? r.strength, set: r.set };
}


/** edição por instrução no ComfyUI (Qwen Image 2.1, workflows/qwen-image-21-edit.json); undefined = ComfyUI/workflow indisponível */
/** MiniMax H3 Image (local, 6 passos): edita o quadro (<Picture 1>) com os retratos como <Picture 2>.. — troca de elenco no quadro inteiro */
async function comfyH3ImageEdit(c: ExecContext, o: ExecutorOptions, frame: string, prompt: string, dest: string, extra: string[], seed: number): Promise<string | undefined> {
  const wfPath = resolveWorkflowPath(o.workflowsDir, c.settings, 'minimax-h3-image-edit.json');
  const srv = c.settings.comfyServers.find((x) => x.id === 'local') ?? c.settings.comfyServers[0];
  if (!srv || !fs.existsSync(wfPath)) return undefined;
  const client = new ComfyClient(srv);
  /* ComfyUI FORA DO AR e Wan2GP configurado: o MESMO MiniMax H3 Image no Wan2GP (P-H3-Image, até 8 imagens) em vez de esperar
     10 min e falhar (remix dos gatos v2, 26/12: o storyboard inteiro parou porque o ComfyUI não estava aberto) */
  /* frameImageModel "qwen21": os quadros saem do Qwen Image 2.1 Turbo no Wan2GP (quadro + folhas), sem ComfyUI */
  if (c.settings.wan2gp?.root && frameImageModel(c) === 'qwen21') {
    const got = await wan2gpH3ImageEdit(c, o, frame, prompt, dest, extra, seed).catch((e: Error) => { if (c.signal.aborted) throw e; c.log(`Qwen Image 2.1 no Wan2GP falhou (${e.message.slice(0, 140)}) — tentando o MiniMax H3 Image`); return undefined; });
    if (got) return got;
  }
  if (c.settings.wan2gp?.root && !(await client.ping().catch(() => ({ ok: false }))).ok) {
    const got = await wan2gpH3ImageEdit(c, o, frame, prompt, dest, extra, seed).catch((e: Error) => { if (c.signal.aborted) throw e; c.log(`MiniMax H3 Image no Wan2GP falhou (${e.message.slice(0, 140)}) — esperando o ComfyUI`); return undefined; });
    if (got) return got;
  }
  /* ComfyUI reiniciando: espera até 10 min em vez de desistir */
  for (let w = 0; !(await client.ping().catch(() => ({ ok: false }))).ok; w++) { if (w >= 60) return undefined; if (w === 0) c.log('MiniMax H3 Image: ComfyUI fora do ar — esperando voltar (até 10 min)…'); await new Promise<void>((r) => setTimeout(r, 10_000)); if (c.signal.aborted) throw new Error('cancelado'); }
  const side = fs.existsSync(wfPath.replace(/\.json$/, '.map.json')) ? JSON.parse(fs.readFileSync(wfPath.replace(/\.json$/, '.map.json'), 'utf8')) : {};
  const graph = applyVariables(JSON.parse(fs.readFileSync(wfPath, 'utf8')), { ...(side.vars ?? {}), seed, frame: await client.upload(frame), prompt }, side.mapping) as Record<string, { class_type: string; inputs: Record<string, unknown> }>;
  const enc = Object.entries(graph).find(([, n]) => n.class_type === 'MiniMaxH3ImageConditioning')?.[0];
  for (const [i, f] of extra.slice(0, 8).entries()) {
    if (!enc || !fs.existsSync(f)) continue;
    graph[`x${i + 2}`] = { class_type: 'LoadImage', inputs: { image: await client.upload(f) } };
    graph[enc]!.inputs[`images.image_${i + 2}`] = [`x${i + 2}`, 0];
  }
  const pid = await client.submit(graph);
  const outs = collectOutputs(await client.waitFor(pid, c.signal, () => {}), side.outputNode).filter((x) => x.kind === 'images');
  if (!outs.length) throw new Error('ComfyUI (MiniMax H3 Image) não devolveu imagem');
  const tmp = dest + '.comfy.png';
  await client.download(outs[0]!, tmp);
  /* volta ao tamanho do quadro original (o H3 Image arredonda para múltiplos de 32) */
  const dims = await ff.run(c.settings.ffprobe, ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', frame], c.signal).then((r) => r.stdout.trim().split(',').map(Number));
  await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', tmp, ...(dims[0] && dims[1] ? ['-vf', `scale=${dims[0]}:${dims[1]}:flags=lanczos`] : []), '-frames:v', '1', dest], c.signal);
  fs.rmSync(tmp, { force: true });
  return dest;
}
/** modelo de imagem dos quadros do storyboard: "qwen21" (Qwen Image 2.1 Turbo no Wan2GP) ou o MiniMax H3 Image (padrão) */
export function frameImageModel(c: Pick<ExecContext, 'step'>): 'qwen21' | 'h3' {
  return String(((c.step.params ?? {}) as Record<string, unknown>)['frameImageModel'] ?? '') === 'qwen21' ? 'qwen21' : 'h3';
}
/** o prompt do H3 Image cita "<Picture N>"; o Qwen Image 2.1 entende "image N" (função pura) */
export function h3PromptToQwen(p: string): string {
  return p.replace(/<\s*Picture\s*(\d+)\s*>/gi, 'image $1').replace(/\bPicture\s+(\d+)\b/g, 'image $1');
}
/** MiniMax H3 Image no Wan2GP (minimax_p_h3_image): <Picture 1> = o quadro, <Picture 2>.. = os retratos; volta ao tamanho do quadro.
 *  Com frameImageModel "qwen21" usa o Qwen Image 2.1 Turbo (image 1 = o quadro, modo KI; depois as folhas). */
async function wan2gpH3ImageEdit(c: ExecContext, o: ExecutorOptions, frame: string, prompt: string, dest: string, extra: string[], seed: number): Promise<string | undefined> {
  const cfg = c.settings.wan2gp;
  if (!cfg?.root) return undefined;
  if (frameImageModel(c) === 'qwen21') {
    const dq = await ff.run(c.settings.ffprobe, ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', frame], c.signal).then((r) => r.stdout.trim().split(',').map(Number)).catch(() => [720, 1280]);
    const sq = fitArea(dq[0] || 720, dq[1] || 1280, 1, 16);
    c.log(`Qwen Image 2.1 no Wan2GP: quadro com ${extra.length} folha(s)/retrato(s)…`);
    const wq = Wan2gpClient.get(cfg, path.join(o.toolsDir ?? path.resolve(__dirname, '../../tools'), 'wan2gp_bridge.py'));
    const rq = await wq.generate('qwen_image_21_turbo_7B', {
      prompt: h3PromptToQwen(prompt), image_refs: [frame, ...extra.filter((x) => fs.existsSync(x)).slice(0, 9)], video_prompt_type: 'KI', image_mode: 1,
      resolution: `${sq.width}x${sq.height}`, num_inference_steps: 8, guidance_scale: 1, seed, batch_size: 1, remove_background_images_ref: 0,
    }, c.signal, c.log);
    const oq = rq.files.find((x) => /\.(png|jpe?g|webp)$/i.test(x) && fs.existsSync(x));
    if (!oq) throw new Error('o Wan2GP (Qwen Image 2.1) não devolveu imagem');
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', oq, ...(dq[0] && dq[1] ? ['-vf', `scale=${dq[0]}:${dq[1]}:flags=lanczos`] : []), '-frames:v', '1', dest], c.signal);
    return dest;
  }
  const dims = await ff.run(c.settings.ffprobe, ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', frame], c.signal).then((r) => r.stdout.trim().split(',').map(Number)).catch(() => [720, 1280]);
  const sz = fitArea(dims[0] || 720, dims[1] || 1280, 1, 32);
  c.log(`MiniMax H3 Image no Wan2GP (ComfyUI fora do ar): editando o quadro com ${extra.length} retrato(s)…`);
  const wan = Wan2gpClient.get(cfg, path.join(o.toolsDir ?? path.resolve(__dirname, '../../tools'), 'wan2gp_bridge.py'));
  const r = await wan.generate('minimax_p_h3_image', {
    prompt, image_refs: [frame, ...extra.filter((x) => fs.existsSync(x)).slice(0, 7)], video_prompt_type: 'I', image_mode: 1,
    resolution: `${sz.width}x${sz.height}`, num_inference_steps: 8, guidance_scale: 1, seed, batch_size: 1,
  }, c.signal, c.log);
  const out = r.files.find((x) => /\.(png|jpe?g|webp)$/i.test(x) && fs.existsSync(x));
  if (!out) throw new Error('o Wan2GP não devolveu imagem');
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', out, ...(dims[0] && dims[1] ? ['-vf', `scale=${dims[0]}:${dims[1]}:flags=lanczos`] : []), '-frames:v', '1', dest], c.signal);
  return dest;
}
/** Quadro inteiro pelo Qwen Image 2.1 (Wan2GP) com ControlNet: a profundidade/pose do quadro do original como imagem de controle e as
 *  folhas do elenco como referências de pessoas (video_prompt_type DVI/PVI). */
async function wan2gpQwenControl(c: ExecContext, o: ExecutorOptions, frame: string, prompt: string, dest: string, refs: string[], seed: number, mode: 'depth' | 'pose' | 'none'): Promise<string | undefined> {
  const cfg = c.settings.wan2gp; if (!cfg?.root) return undefined;
  const sp = (c.step.params ?? {}) as Record<string, unknown>;
  const dq = await ff.run(c.settings.ffprobe, ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', frame], c.signal).then((r) => r.stdout.trim().split(',').map(Number)).catch(() => [720, 1280]);
  const sq = fitArea(dq[0] || 720, dq[1] || 1280, 1, 16);
  const model = String(sp['frameControlModel'] ?? 'qwen_image_21_7B') /* BASE (30 passos): no plano médio de 3 pessoas o Turbo perdia as roupas (Helena de bege) e o base acertou — Knockout ep2 s26, 28/12 */;
  c.log(mode === 'none' ? `Qwen Image 2.1 no Wan2GP pela descrição do plano: quadro com ${refs.length} referência(s)…` : `Qwen Image 2.1 no Wan2GP com ControlNet (${mode === 'pose' ? 'pose' : 'profundidade'}): quadro com ${refs.length} folha(s)…`);
  const wq = Wan2gpClient.get(cfg, path.join(o.toolsDir ?? path.resolve(__dirname, '../../tools'), 'wan2gp_bridge.py'));
  const rq = await wq.generate(model, {
    prompt, ...(mode === 'none' ? {} : { image_guide: frame }), image_refs: refs.filter((x) => fs.existsSync(x)).slice(0, 9), video_prompt_type: mode === 'none' ? 'I' : (mode === 'pose' ? 'PV' : 'DV') + 'I', image_mode: 1,
    resolution: `${sq.width}x${sq.height}`, num_inference_steps: Number(sp['frameControlSteps'] ?? (/turbo/.test(model) ? 8 : 30)), guidance_scale: /turbo/.test(model) ? 1 : 4, seed, batch_size: 1, remove_background_images_ref: 0, denoising_strength: 1,
  }, c.signal, c.log);
  const oq = rq.files.find((x) => /\.(png|jpe?g|webp)$/i.test(x) && fs.existsSync(x));
  if (!oq) throw new Error('o Wan2GP (Qwen Image 2.1 + ControlNet) não devolveu imagem');
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', oq, ...(dq[0] && dq[1] ? ['-vf', `scale=${dq[0]}:${dq[1]}:flags=lanczos`] : []), '-frames:v', '1', dest], c.signal);
  return dest;
}
/** Quadro pela DESCRIÇÃO no Krea 2 Turbo Identity Edit v2 (Wan2GP): reencena até 2 pessoas das folhas num quadro novo, 8 passos.
 *  Escolhido pelo usuário para o microdrama por descrição (29/12); com 3+ pessoas no plano segue o Qwen 2.1 (aceita até 9 referências). */
async function wan2gpKreaIdent(c: ExecContext, o: ExecutorOptions, frame: string, prompt: string, dest: string, refs: string[], seed: number): Promise<string | undefined> {
  const cfg = c.settings.wan2gp; if (!cfg?.root) return undefined;
  const dq = await ff.run(c.settings.ffprobe, ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', frame], c.signal).then((r) => r.stdout.trim().split(',').map(Number)).catch(() => [720, 1280]);
  const sq = fitArea(dq[0] || 720, dq[1] || 1280, 1, 16);
  c.log(`Krea 2 Turbo Identity v2 no Wan2GP pela descrição do plano: quadro com ${refs.length} folha(s)…`);
  const wq = Wan2gpClient.get(cfg, path.join(o.toolsDir ?? path.resolve(__dirname, '../../tools'), 'wan2gp_bridge.py'));
  const rq = await wq.generate('krea2_turbo_identity_edit_v2', {
    prompt, image_refs: refs.filter((x) => fs.existsSync(x)).slice(0, 2), video_prompt_type: 'KI', image_mode: 1,
    resolution: `${sq.width}x${sq.height}`, num_inference_steps: 8, guidance_scale: 0, seed, batch_size: 1, remove_background_images_ref: 0,
  }, c.signal, c.log);
  const oq = rq.files.find((x) => /\.(png|jpe?g|webp)$/i.test(x) && fs.existsSync(x));
  if (!oq) throw new Error('o Wan2GP (Krea 2 Identity v2) não devolveu imagem');
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', oq, ...(dq[0] && dq[1] ? ['-vf', `scale=${dq[0]}:${dq[1]}:flags=lanczos`] : []), '-frames:v', '1', dest], c.signal);
  return dest;
}
/** Quadro pela DESCRIÇÃO no Nano Banana 2.1 do Guru Studio (nuvem, 0 crédito, até 14 referências): todo o elenco, objetos e lugar.
 *  Não usa a placa de vídeo; divide a vez da conta com os vídeos (GURU_SLOTS). */
async function guruImageFrame(c: ExecContext, frame: string, prompt: string, dest: string, refs: string[], what = 'pela descrição do plano'): Promise<string | undefined> {
  /* quadro no GOOGLE FLOW (Nano Banana do Flow) em vez do Guru: storyboard_frames.params.imageSite = 'flow' e imageAccount = id da conta
     (ep1 microdrama na conta 2, pedido do usuário 29/12) */
  const fp = c.step.params as Record<string, unknown> | undefined;
  if (String(fp?.['imageSite'] ?? '') === 'flow') {
    const fa = flowAccount(c.settings, String(fp?.['imageAccount'] ?? '') || undefined);
    const prev = flowLocks.get(fa.id) ?? Promise.resolve();
    let rel!: () => void; const mine = new Promise<void>((r) => { rel = r; });
    flowLocks.set(fa.id, prev.then(() => mine)); await prev.catch(() => {});
    try {
      c.log(`Google Flow (${fa.id}) ${what}: quadro com ${refs.length} referência(s)…`);
      const port = await ensureFlowBrowser(c.settings, fa.id, c.log, { headless: !c.settings.automations?.showGuruBrowser });
      const raw = dest.replace(/\.png$/i, '') + '-flow.png';
      /* PNG de 4–5 MB (retrato/rosto) travava em 99% no envio do Flow (ep1 s04/s05): vai como JPEG de até 1536 px */
      const files: string[] = [];
      for (const [i, x] of refs.filter((y) => fs.existsSync(y)).slice(0, 10).entries()) {
        const j = dest.replace(/\.png$/i, '') + `-ref${i + 1}.jpg`;
        try { await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', x, '-vf', "scale='min(1536,iw)':'min(1536,ih)':force_original_aspect_ratio=decrease", '-q:v', '3', '-frames:v', '1', j], c.signal); files.push(j); } catch { files.push(x); }
      }
      const got = await flowGenerate({ port, flowUrl: c.settings.automations?.flowUrl?.trim() || DEFAULT_FLOW_URL, prompt: prompt.replace(/<image(\d+)>/g, 'image $1'), media: 'image', dest: raw, timeoutSec: 900,
        refs: files.map((file, i) => ({ name: `image ${i + 1}`, file })), aspect: c.project.aspect ?? '9:16', signal: c.signal, log: c.log, debugDir: path.join(path.dirname(dest), 'flow-debug') });
      const dq = await ff.run(c.settings.ffprobe, ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', frame], c.signal).then((r) => r.stdout.trim().split(',').map(Number)).catch(() => [] as number[]);
      await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', got, ...(dq[0] && dq[1] ? ['-vf', `scale=${dq[0]}:${dq[1]}:force_original_aspect_ratio=increase:flags=lanczos,crop=${dq[0]}:${dq[1]}`] : []), '-frames:v', '1', dest], c.signal);
      return dest;
    } finally { rel(); }
  }
  const acc = flowAccount(c.settings, c.project.flowAccount);
  const sem = guruLocks.get(acc.id) ?? { active: 0, waiting: [] as Array<() => void> };
  guruLocks.set(acc.id, sem);
  if (sem.active >= GURU_SLOTS) await new Promise<void>((r) => sem.waiting.push(r)); else sem.active++;
  let freed = false;
  const release = () => { if (freed) return; freed = true; const next = sem.waiting.shift(); if (next) next(); else sem.active--; };
  try {
    c.log(`Nano Banana 2.1 (Guru Studio) ${what}: quadro com ${refs.length} referência(s)…`);
    const port = await ensureFlowBrowser(c.settings, acc.id, c.log, { headless: !c.settings.automations?.showGuruBrowser });
    const relogin = isHeadlessBrowser(acc.id) ? () => withVisibleBrowser(c.settings, acc.id, 'about:blank', c.log, (p) => guruLoginAt(p, c.log, c.signal)) : undefined;
    const raw = dest.replace(/\.png$/i, '') + '-guru.png';
    fs.writeFileSync(dest.replace(/\.png$/i, '') + '-pedido.txt', prompt);
    /* MODERAÇÃO do Guru ("The text you entered contains sensitive information", 500063): o harness do projeto reescreve o pedido
       em termos neutros (sem raiva, grito, briga, corpo, idade, gravidez, maquiagem marcante) mantendo enquadramento, elenco e as marcas
       <imageN>, e tenta de novo — o último quadro da s22 do ep2 (30/12) ficava velho porque a etapa só falhava */
    let moderated = 0;
    /* erro da conta/rede (página demorou: "tempo esgotado em Runtime.evaluate", vez da conta, rede) não é do quadro:
       repete no mesmo modelo — o pedido já pago é recuperado pelo registro ao lado do destino (ep2 s25/s27–s30) */
    for (let k = 1; ; k++) {
      try { await guruGenerate({ port, prompt: prompt.replace(/<image(\d+)>/g, 'image $1'), images: refs.filter((x) => fs.existsSync(x)).slice(0, 14), aspect: c.project.aspect ?? '9:16', media: 'image', dest: raw, log: c.log, signal: c.signal, relogin }); break; }
      catch (e) {
        const msg = (e as Error).message;
        if (!c.signal?.aborted && moderated < 2 && /modera|500063|sensitive information/i.test(msg)) {
          moderated++;
          const ans = await askProjectHarnessJson(c, `An image-generation service rejected this prompt as "sensitive". Rewrite it so it passes moderation while describing the SAME picture: same camera, framing, people, positions, clothes, objects, place and light. Remove or soften anything that could be flagged: anger, shouting, scolding, fighting, violence, insults, body or age descriptions ("slim", "slender", "pregnant", "late 20s", "mini dress" → "dress"), makeup emphasis, real brand or person names. Keep every <imageN> or "image N" reference exactly. Answer ONLY JSON: {"prompt": "..."}.\n\nPROMPT:\n${prompt}`, [], c.projectDir).catch(() => '');
          let np = ''; try { np = String(JSON.parse(ans.slice(ans.indexOf('{'), ans.lastIndexOf('}') + 1)).prompt ?? ''); } catch { /* sem reescrita */ }
          if (np.length > 80) { prompt = np; fs.writeFileSync(dest.replace(/\.png$/i, '') + `-pedido-neutro${moderated}.txt`, prompt); c.log(`Guru Studio: pedido barrado pela moderação — reescrito em termos neutros (${prompt.length} caracteres), tentando de novo`); continue; }
        }
        if (k >= 5 || c.signal?.aborted || !guruAccountError(msg)) throw e;
        c.log(`Guru Studio: ${msg.slice(0, 120)} — erro da conta/rede, nova tentativa ${k + 1}/5 em 45 s no mesmo modelo`);
        await new Promise((r) => setTimeout(r, 45_000));
      }
    }
    const dq = await ff.run(c.settings.ffprobe, ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', frame], c.signal).then((r) => r.stdout.trim().split(',').map(Number)).catch(() => [] as number[]);
    await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', raw, ...(dq[0] && dq[1] ? ['-vf', `scale=${dq[0]}:${dq[1]}:force_original_aspect_ratio=increase:flags=lanczos,crop=${dq[0]}:${dq[1]}`] : []), '-frames:v', '1', dest], c.signal);
    return dest;
  } finally { release(); }
}
/** Krea 2 Identity v2 pela descrição: as linhas de identidade numeradas só com as pessoas (image 1, image 2), depois o plano. Função pura. */
export function kreaIdentPrompt(idLines: string[], shotDesc: string, setting: string, count: number): string {
  return `${idLines.map((l, i) => l.replace(/<image\d+>/g, `image ${i + 1}`)).join(' ')} Restage them as a new photograph, a photorealistic live-action film still: ${shotDesc} ${setting ? `Setting: ${setting}. ` : ''}Exactly ${count} ${count === 1 ? 'person' : 'people'} in the picture, each appears ONCE; nobody else, no duplicates. Each person wears only their own clothes. Natural skin, cinematic light, no text.`.replace(/\s+/g, ' ').trim();
}
/** Onde a pessoa está no quadro, pela caixa do revisor (0–1000): "on the left, in the foreground". Função pura. */
/** Pessoa que o original mostra só em parte na borda (caixa encostada na lateral, estreita, ou o revisor disse ombro/costas/perfil):
 *  'left' | 'right' | undefined. Caixa em 0–1000. Função pura. */
export function edgeFigure(box: number[] | null | undefined, who: string): 'left' | 'right' | undefined {
  if (!box || box.length < 4) return undefined;
  const side = box[0]! <= 25 ? 'left' : box[2]! >= 975 ? 'right' : undefined;
  if (!side) return undefined;
  return (box[2]! - box[0]!) < 260 || /shoulder|back of|from behind|profile|partial|cut off|cropped|edge|blurred|out of focus|over-the-shoulder/i.test(who) ? side : undefined;
}
/** Quem aparece MAIS de uma vez no quadro (contando ombro/costas/perfil na borda). Harness do projeto, com visão. */
/** Arquivo da LoRA pelo nome: caminho absoluto existente, <Wan2GP>/loras/(subpasta)/nome, ou copiada de models/loras/(subpasta) do app. */
export function wan2gpLoraFile(root: string, name: string): string | undefined {
  if (path.isAbsolute(name)) return fs.existsSync(name) ? name : undefined;
  const ld = path.join(root, 'loras');
  const dirs = fs.existsSync(ld) ? ['', ...fs.readdirSync(ld).filter((d) => { try { return fs.statSync(path.join(ld, d)).isDirectory(); } catch { return false; } })] : [];
  for (const d of dirs) { const f = path.join(ld, d, name); if (fs.existsSync(f)) return f; }
  const repo = path.resolve(__dirname, '../../models/loras');
  for (const d of fs.existsSync(repo) ? fs.readdirSync(repo) : []) {
    const f = path.join(repo, d, name);
    if (fs.existsSync(f)) { const to = path.join(ld, d, name); try { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(f, to); return to; } catch { return f; } }
  }
  return undefined;
}
/** Descrição do plano do ORIGINAL com os nomes novos (câmera, enquadramento, posições, gestos, olhares, objetos, luz), sem rostos
 *  nem roupas — elas vêm das folhas. Harness do projeto com visão. '' = falhou. */
async function describeOriginalShot(c: ExecContext, frame: string, people: Array<{ name: string; who: string; edge?: 'left' | 'right' }>, objs: Array<{ name: string; who: string }>, dir: string): Promise<string> {
  const local = path.join(dir, 'descreve-original' + path.extname(frame)); fs.copyFileSync(frame, local);
  const cast = people.map((p) => `- ${p.who} → ${p.name}${p.edge ? ` (only a partial figure at the ${p.edge} edge)` : ''}`).join('\n');
  const props = objs.map((p) => `- ${p.who} → the ${p.name}`).join('\n');
  const ans = await askProjectHarnessJson(c, `Image 1 is one frame of the ORIGINAL video of a short drama that is being remade with a new cast. Recasting:\n${cast}${props ? `\nObjects:\n${props}` : ''}\nDescribe THIS exact frame so an image generator can recreate it without seeing it, using the NEW names. In English, 110–170 words, one paragraph: shot size and lens feel (e.g. medium close-up, 50mm, shallow depth of field); camera height and angle; where each person is (left/center/right, foreground/background, how much of the body is in frame); if someone is only a partial figure at the frame edge (a shoulder, the back of the head, a profile) say so and say that this person appears ONLY there; each person's pose, gesture, gaze direction and facial expression; the objects and their state; the background and set; the lighting (direction of the key light, soft or hard, bright or dark key, color temperature, practical lights). Never describe faces, hair, skin or clothes (they come from reference pictures). Never mention the original actors. Answer ONLY JSON: {"description":"…"}`, [local], dir).catch(() => '');
  try { const d = String((JSON.parse(ans) as { description?: string }).description ?? '').replace(/\s+/g, ' ').trim(); if (d.length > 60) { fs.writeFileSync(path.join(dir, 'descricao-original.txt'), d); return d; } } catch { /* falhou */ }
  return '';
}
async function frameDuplicates(c: ExecContext, frame: string, cast: Array<{ name: string; look: string }>, dir: string): Promise<string[]> {
  const local = path.join(dir, 'conta-pessoas' + path.extname(frame)); fs.copyFileSync(frame, local);
  const list = cast.map((x) => `- ${x.name}: ${x.look.slice(0, 200)}`).join('\n');
  const ans = await askProjectHarnessJson(c, `Image 1 is a film still. Cast:\n${list}\nCount every visible person, INCLUDING partial figures at the frame edges (a shoulder, a back, a profile, an arm with the same sleeve). Does any cast member appear MORE THAN ONCE — for example her shoulder and hair at the left edge AND her whole body again in the middle, with the same hair and the same outfit? Answer ONLY JSON: {"dup":["names that appear more than once"],"why":"short"}`, [local], dir).catch(() => '');
  const names = cast.map((x) => x.name.trim().toUpperCase());
  return [...(/"dup"\s*:\s*\[([^\]]*)\]/.exec(ans)?.[1] ?? '').matchAll(/"([^"]+)"/g)].map((x) => x[1]!.trim().toUpperCase()).filter((n) => names.includes(n));
}
export function controlPlace(box?: number[] | null): string {
  if (!box || box.length < 4) return 'in the same place';
  const cx = (box[0]! + box[2]!) / 2, area = (box[2]! - box[0]!) * (box[3]! - box[1]!);
  const h = cx < 340 ? 'on the left' : cx > 660 ? 'on the right' : 'in the center';
  const d = area > 0.3e6 ? ', in the foreground, close to the camera' : area < 0.06e6 ? ', in the background' : '';
  return h + d;
}
/** a troca do elenco no quadro vai pelo MiniMax H3 Image (padrão) ou pelo caminho antigo (Qwen 2.1 + Viggle / Wan2GP) */
export function frameSwapUsesH3Image(params: Record<string, unknown> | undefined, workflowExists: boolean): boolean {
  const e = String(params?.['frameSwapEngine'] ?? 'h3image');
  return e === 'h3image' && workflowExists;
}

async function comfyQwenEdit(c: ExecContext, o: ExecutorOptions, frame: string, prompt: string, dest: string, extra: string[] = []): Promise<string | undefined> {
  const wfPath = resolveWorkflowPath(o.workflowsDir, c.settings, String((c.step.params as Record<string, unknown> | undefined)?.['frameEditWorkflow'] ?? 'qwen-image-21-edit.json'));
  const srv = c.settings.comfyServers.find((x) => x.id === 'local') ?? c.settings.comfyServers[0];
  if (!srv || !fs.existsSync(wfPath)) return undefined;
  const client = new ComfyClient(srv);
  if (!(await client.ping()).ok) return undefined;
  const side = fs.existsSync(wfPath.replace(/\.json$/, '.map.json')) ? JSON.parse(fs.readFileSync(wfPath.replace(/\.json$/, '.map.json'), 'utf8')) : {};
  const vars: Record<string, string | number> = { resolution: 1024, steps: 25, seed: 1916624739, ...(side.vars ?? {}), frame: await client.upload(frame), prompt };
  c.log('ComfyUI Qwen Image 2.1: editando o quadro…');
  const graph = applyVariables(JSON.parse(fs.readFileSync(wfPath, 'utf8')), vars, side.mapping) as Record<string, { class_type: string; inputs: Record<string, unknown> }>;
  /* folhas de local/objetos: image_2.. do Text Encode Qwen Image 2.1 */
  const enc = Object.entries(graph).find(([, n]) => n.class_type === 'TextEncodeQwenImage21')?.[0];
  for (const [i, f] of extra.slice(0, 8).entries()) {
    if (!enc || !fs.existsSync(f)) continue;
    graph[`x${i + 2}`] = { class_type: 'LoadImage', inputs: { image: await client.upload(f) } };
    graph[enc]!.inputs[`images.image_${i + 2}`] = [`x${i + 2}`, 0];
  }
  const pid = await client.submit(graph);
  const outs = collectOutputs(await client.waitFor(pid, c.signal, () => {}), side.outputNode).filter((f) => f.kind === 'images');
  if (!outs.length) throw new Error('ComfyUI (Qwen Image edit) não devolveu imagem');
  const tmp = dest + '.comfy.png';
  await client.download(outs[0]!, tmp);
  await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', tmp, '-frames:v', '1', dest], c.signal);
  fs.rmSync(tmp, { force: true });
  return dest;
}

/** REMIX: o quadro do INÍCIO do plano original, em resolução cheia (reference/targets/pNNN.inicio.jpg). O pNNN.jpg é do
 *  MEIO do plano e de 480 px: o vídeo começava com a ação já acontecida (ela já no chão) e o texto do plano 1 a repetia — "caiu do nada" */
/** Remix: o trecho do original desta cena é UM plano contínuo (nenhum corte medido dentro dele)? */
function originalContinuous(c: ExecContext): boolean {
  const p = c.project;
  if (!/remix/i.test(p.skillId ?? '') || !p.refVideo?.file || !(Number(p.refVideo.durationSec) > 0) || !c.scene) return false;
  const i = p.scenes.findIndex((s) => s.id === c.scene!.id);
  if (i < 0) return false;
  ensureCutTimes(p);
  const t = remixTargets(p.refVideo.edit, Number(p.refVideo.durationSec))[i];
  return !!t && !(p.refVideo.edit?.times ?? []).some((x) => x > t.start + 0.3 && x < t.start + t.dur - 0.3);
}
/** quadro do plano do original que esta cena refaz: o 1º (padrão) ou o ÚLTIMO (end) */
async function originalOpeningFrame(c: ExecContext, end = false): Promise<string | undefined> {
  const p = c.project;
  if (!/remix/i.test(p.skillId ?? '') || !p.refVideo?.file || !(Number(p.refVideo.durationSec) > 0)) return undefined;
  const i = c.scene ? p.scenes.findIndex((s) => s.id === c.scene!.id) : -1;
  if (i < 0) return undefined;
  ensureCutTimes(p);
  const t = remixTargets(p.refVideo.edit, Number(p.refVideo.durationSec))[i];
  if (!t) return undefined;
  const ref = path.resolve(c.projectDir, p.refVideo.file);
  const f = path.join(path.dirname(ref), 'targets', `p${String(i + 1).padStart(3, '0')}.${end ? 'fim' : 'inicio'}.jpg`);
  if (!fs.existsSync(f)) {
    fs.mkdirSync(path.dirname(f), { recursive: true });
    await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-ss', (end ? Math.max(t.start, t.start + t.dur - Math.min(0.25, t.dur / 4)) : t.start + Math.min(0.25, t.dur / 4)).toFixed(2), '-i', ref, '-frames:v', '1', '-q:v', '2', f], c.signal);
  }
  return fs.existsSync(f) ? f : undefined;
}

/** NOVO ÂNGULO (Qwen Image 2.1 + LoRA QMA camera angles, gribbliest): renderiza o quadro de novo com a câmera levemente
 *  deslocada — a cena inteira é redesenhada, então borrões da legenda apagada e marcas somem (Knockout ep2, 27/12).
 *  Sobrescreve o arquivo; marca <arquivo>.angulo para não refazer. Sem a LoRA no disco ou com falha: mantém o quadro. */
async function qwenAngleRefresh(c: ExecContext, o: ExecutorOptions, file: string, prompt: string, strength: number, extraRefs: string[] = [], fast = false, seed = 1): Promise<boolean> {
  const root = c.settings.wan2gp?.root; if (!root) return false;
  /* fast: Qwen 2.1 Turbo pelo texto, sem a LoRA QMA (a QMA posava o elenco em fila e levava ~5 min por quadro) */
  const lora = path.join(root, 'loras', 'qwen21', 'qwen-image-2.1-qma-camera-angles.safetensors');
  if (!fast && !fs.existsSync(lora)) { c.log('novo ângulo: LoRA QMA não encontrada em loras/qwen21 — quadro mantido'); return false; }
  try {
    const dims = await ff.run(c.settings.ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file], c.signal).then((r) => r.stdout.trim().split(',').map(Number));
    const sz = fitArea(dims[0] || 720, dims[1] || 1280, 1, 16);
    const wan = Wan2gpClient.get(c.settings.wan2gp!, path.join(o.toolsDir ?? path.resolve(__dirname, '../../tools'), 'wan2gp_bridge.py'));
    const r = await wan.generate(fast ? 'qwen_image_21_turbo_7B' : 'qwen_image_21_7B', {
      prompt, image_refs: [file, ...extraRefs], video_prompt_type: 'KI', image_mode: 1, resolution: `${sz.width}x${sz.height}`,
      ...(fast ? { num_inference_steps: 8, guidance_scale: 1 } : { activated_loras: [lora], loras_multipliers: String(strength), num_inference_steps: 30, guidance_scale: 3 }), seed, batch_size: 1,
    }, c.signal, c.log);
    const out = r.files.find((x) => /\.(png|jpe?g|webp)$/i.test(x) && fs.existsSync(x));
    if (!out) return false;
    await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', out, '-vf', `scale=${dims[0]}:${dims[1]}`, file.replace(/\.png$/i, '.angulo-tmp.png')], c.signal);
    fs.renameSync(file.replace(/\.png$/i, '.angulo-tmp.png'), file);
    fs.writeFileSync(file + '.angulo', prompt);
    return true;
  } catch (e) { if (c.signal.aborted) throw e; c.log(`⚠ novo ângulo falhou (${(e as Error).message.slice(0, 140)}) — quadro mantido`); return false; }
}

/** 1º quadro sem plano do original (cena do remix além do fim do original): Qwen Image 2.1 Turbo com o elenco/cenário da cena */
async function qwenFirstFrame(c: ExecContext, o: ExecutorOptions, gen: string, prompt: string, seed?: number, look?: string, names?: string[]): Promise<string | undefined> {
  if (!c.scene) return undefined;
  try {
      const refs = ref2vPictures(c.settings, c.project, c.projectDir, c.scene, { storyboard: false });
      const sc0 = c.scene;
      let cast = refs.pictures.map((p, i) => ({ p, f: refs.files[i] })).filter((x) => (x.p.role === 'character' || x.p.role === 'location') && x.f && fs.existsSync(x.f));
      /* só quem a cena NOMEIA, nome mais longo primeiro: "Helena (cinco anos depois)" não traz também a Helena grávida
         (Knockout ep1 s28/s29, 27/12: as duas lado a lado numa folha de estúdio) */
      let intent = `${sc0.visualIntent ?? ''} ${sc0.title ?? ''} ${sc0.speaker ?? ''}`.toLowerCase();
      const named = new Set<string>((names ?? []).map((n) => (c.project.characters ?? []).find((y) => y.name.trim().toUpperCase() === n.trim().toUpperCase())?.name ?? n));
      /* names: quem o prompt de LUTA põe em cena — o pi-H3 parte só deste quadro; com uma lutadora só no quadro ele inventava
         a adversária copiando a mesma (Tifa × Lara s07, 31/12: duas Laras) */
      for (const x of cast.filter((y) => y.p.role === 'character').sort((a, b) => b.p.name.length - a.p.name.length)) {
        const k = x.p.name.toLowerCase(); if (k && intent.includes(k)) { named.add(x.p.name); intent = intent.split(k).join(' '); }
      }
      if (named.size) cast = cast.filter((x) => x.p.role !== 'character' || named.has(x.p.name));
      /* sem foto do cenário: o 1º quadro da cena anterior no MESMO lugar entra como cenário (a sala da mansão do s26) */
      if (!cast.some((x) => x.p.role === 'location') && sc0.location) {
        const idx = c.project.scenes.findIndex((x) => x.id === sc0.id);
        for (let k = idx - 1; k >= 0; k--) {
          const pv = c.project.scenes[k]!; if (pv.location !== sc0.location || !pv.firstFrame) continue;
          const pf = path.isAbsolute(pv.firstFrame) ? pv.firstFrame : path.join(c.projectDir, pv.firstFrame);
          if (fs.existsSync(pf)) { cast.unshift({ p: { role: 'location', name: sc0.location } as (typeof cast)[number]['p'], f: pf }); break; }
        }
      }
      /* UMA imagem por personagem, a com rosto: a folha 3/4 tem o rosto borrado e, mandada junto como "TIFA" de novo, virava
         outra pessoa no quadro (Tifa × Lara s01, 31/12: um homem sem camisa no lugar dela) */
      { const seen = new Set<string>(); const blurred = (f?: string) => /--folha|folha|sheet/i.test(path.basename(f ?? ''));
        cast = [...cast].sort((x, y) => Number(blurred(x.f)) - Number(blurred(y.f))).filter((x) => { if (x.p.role !== 'character') return true; const k = x.p.name.trim().toUpperCase(); if (seen.has(k)) return false; seen.add(k); return true; }); }
      cast = cast.sort((x, y) => (x.p.role === 'location' ? -1 : 0) - (y.p.role === 'location' ? -1 : 0)).slice(0, 5);
      const res = ff.resolution(c.project.aspect);
      const sz = fitArea(res.w, res.h, 1, 16);
      const hasBg = cast[0]?.p.role === 'location';
      const roles = cast.map((x, i) => `image ${i + 1} is ${x.p.role === 'location' ? 'the setting' : x.p.name}`).join('; ');
      const wan = Wan2gpClient.get(c.settings.wan2gp!, path.join(o.toolsDir ?? path.resolve(__dirname, '../../tools'), 'wan2gp_bridge.py'));
      c.log(`sem quadro de abertura: gerando o 1º quadro no Qwen Image 2.1 com ${cast.length} referência(s)…`);
      const r = await wan.generate('qwen_image_21_turbo_7B', {
        prompt: `${cast.length ? roles + `. Keep each character's exact face, hair and clothing. ${cast.filter((x) => x.p.role === 'character').length === 1 ? 'Only ' + cast.find((x) => x.p.role === 'character')!.p.name + ' is in the frame, nobody else. ' : 'Only these characters are in the frame, nobody else. '}` : ''}${look ? `A ${look} still` : 'A cinematic live-action film still'}${sc0.location ? ` in the ${sc0.location}` : ''}: the characters are inside the ${look ? '' : 'real '}environment, interacting naturally, in the poses of the action — NOT a character reference sheet, NOT a line-up of people standing side by side, NO plain or grey studio background.${sc0.setting ? ` Lighting and set: ${sc0.setting}.` : ''} Action: ${prompt.slice(0, 1400)}`,
        ...(cast.length ? { image_refs: cast.map((x) => x.f!), video_prompt_type: hasBg ? 'KI' : 'I' } : {}),
        image_mode: 1, resolution: `${sz.width}x${sz.height}`, num_inference_steps: 8, guidance_scale: 1, seed: seed || 1, batch_size: 1,
      }, c.signal, c.log);
      const out = r.files.find((x) => /\.(png|jpe?g|webp)$/i.test(x) && fs.existsSync(x));
      if (out) { fs.mkdirSync(path.dirname(gen), { recursive: true }); fs.copyFileSync(out, gen); return gen; }
  return undefined;
  } catch (e) { if (c.signal.aborted) throw e; c.log(`⚠ 1º quadro pelo Qwen Image 2.1 falhou (${(e as Error).message.slice(0, 140)})`); return undefined; }
}

/**
 * STORYBOARD DO REMIX (etapa antes do vídeo): o 1º e o último quadro de cada cena = o 1º e o último quadro do plano do
 * original com o elenco novo (troca só da região do personagem; legendas e logos apagados). Ficam em
 * scenes/<id>/storyboard/first.png e last.png e na cena (firstFrame/lastFrame, frameMode first_last): o storyboard mostra,
 * você troca ou edita, e o vídeo (pi-H3 FL2V) começa e termina neles. Quadro que você escolheu (outro arquivo) fica.
 */
async function remixStoryboardFrames(c: ExecContext, o: ExecutorOptions): Promise<ExecResult> {
  if (!c.scene || !c.sceneDir) return { files: [] };
  const sc = c.scene;
  const abs = (f?: string) => (f ? (path.isAbsolute(f) ? f : path.join(c.projectDir, f)) : '');
  const dir = path.join(c.sceneDir, 'storyboard'); fs.mkdirSync(dir, { recursive: true });
  /* as imagens do storyboard ficam juntas na pasta do projeto: storyboard/s001-inicio.png, storyboard/s001-fim.png */
  const board = path.join(c.projectDir, 'storyboard'); fs.mkdirSync(board, { recursive: true });
  const rel = (f: string) => path.relative(c.projectDir, f).split(path.sep).join('/');
  const refs = ref2vPictures(c.settings, c.project, c.projectDir, sc, { storyboard: true });
  const files: string[] = [];
  for (const end of [false, true]) {
    const key = end ? 'lastFrame' : 'firstFrame';
    const label = end ? 'último quadro' : '1º quadro';
    const auto = path.join(board, `${sc.id}-${end ? 'fim' : 'inicio'}.png`);
    const cur = abs(sc[key]);
    /* NOVO ÂNGULO nos quadros já prontos (param angleRefresh): só redesenha, sem refazer a troca do elenco */
    const ang = (c.step.params as Record<string, unknown> | undefined) ?? {};
    if (ang['angleRefresh'] && cur && fs.existsSync(cur)) {
      if (!fs.existsSync(cur + '.angulo')) {
        /* elenco da cena: o close do rosto de cada um vai junto e o prompt repete cabelo/rosto e a roupa da folha — o passe
           corrige quem a troca deixou com a cara do ator original (Theo loiro no Knockout ep2, 27/12) */
        let txt = `${sc.visualIntent ?? ''} ${JSON.stringify(sc.shots ?? '')} ${sc.speaker ?? ''}`.toLowerCase();
        const who: Array<{ name: string; look: string; face: string }> = [];
        for (const pc of [...(c.project.characters ?? [])].filter((x) => (x.entity ?? 'character') === 'character').sort((a, b) => b.name.length - a.name.length)) {
          const k = pc.name.toLowerCase(); if (!k || !txt.includes(k)) continue; txt = txt.split(k).join(' ');
          const fc = faceFile(c.projectDir, pc.name); who.push({ name: pc.name, look: pc.look, face: fs.existsSync(fc) ? fc : '' });
        }
        const faces = who.filter((w) => w.face).slice(0, 4);
        const castTxt = who.length ? ' ' + who.map((w) => { const i = faces.indexOf(w); return `${w.name}${i >= 0 ? ` has exactly the face and hair of image ${i + 2}` : ''}: ${w.look}`; }).join('. ') + '. Keep everything else in the scene the same.' : '';
        const pr = String(ang['anglePrompt'] ?? '<qma> front view elevated shot medium shot') + castTxt;
        c.log(`storyboard: novo ângulo no ${label} (Qwen 2.1 + QMA: ${pr})…`);
        if (await qwenAngleRefresh(c, o, cur, pr, Number(ang['angleStrength'] ?? 0.8) || 0.8, faces.map((w) => w.face))) c.log(`storyboard: ${label} redesenhado em novo ângulo`);
      }
      files.push(cur); continue;
    }
    if (cur && fs.existsSync(cur) && path.resolve(cur) !== path.resolve(auto)) { files.push(cur); c.log(`storyboard: ${label} escolhido por você — mantido`); continue; }
    const orig = await originalOpeningFrame(c, end);
    if (!orig) {
      c.log(`storyboard: sem o plano do original para o ${label}`);
      /* cena além do fim do original (Knockout ep1 s27–s29, 27/12): o 1º quadro sai do Qwen Image 2.1 com o elenco da cena */
      /* 1º e último quadro (o último = o fim da ação, outra semente), para o vídeo ir com início e fim (Guru H3) */
      { const act = String(sc.videoPrompt ?? sc.visualIntent ?? sc.title ?? ''); const g = await qwenFirstFrame(c, o, auto, end ? `The END of the shot, the action already completed: ${act}` : `The START of the shot: ${act}`, end ? 7 : 1); if (g) { sc[key] = rel(g); files.push(g); c.log(`storyboard: ${label} gerado pelo Qwen Image 2.1 (${rel(g)})`); } }
      continue;
    }
    /* OUTRO ÂNGULO (Remix de microdrama), ANTES da troca do elenco: o Qwen 2.1 Turbo redesenha o quadro do ORIGINAL com a câmera
       um pouco deslocada, SEM retratos (com os retratos ele duplicava e posava o elenco — ep2 s03/s05/s09 e s21/s26/s30, 28/12), com a
       MESMA semente do projeto em todos os episódios e o mesmo ângulo no início e no fim da cena; depois a troca é feita nesse quadro */
    let src = orig;
    /* pela DESCRIÇÃO o enquadramento é o do original (mesmo ritmo e planos) e a imagem nem vai ao gerador: sem outro ângulo */
    if ((c.step.params as Record<string, unknown> | undefined)?.['newAngle'] && !microdramaDescribes(c.project as never)) {
      const ANG = ['the camera is a little lower and slightly to the left', 'the camera is slightly higher and a little to the right', 'the camera moves a bit closer, seen slightly more from the side', 'the camera is a little further back and slightly to the right', 'the camera is slightly lower and a bit to the right'];
      const ang = ANG[(Number(String(sc.id).replace(/\D/g, '')) || 0) % ANG.length]!;
      const angled = path.join(dir, `${end ? 'fim' : 'inicio'}-original-angulo.png`);
      if (fs.existsSync(angled) && fs.existsSync(angled + '.angulo')) src = angled;
      else {
        await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', orig, '-frames:v', '1', angled], c.signal);
        const pr = `Same moment of the same scene seen from a slightly different camera angle: ${ang}. Exactly the same people (same number of people, same faces, hair and clothes) in the same places doing the same thing, the same room, objects, lighting and colors; natural film still, no text.`;
        if (await qwenAngleRefresh(c, o, angled, pr, 0, [], true, projectSeed(c.project, c.settings) || 4243)) {
          const ans = await askProjectHarnessJson(c, 'Image 1 is a film frame; image 2 should be THE SAME moment seen from a slightly different camera angle. Reject image 2 if: the people are posed standing and facing the camera like a catalog photo when they were not in image 1; the place or the action changed (e.g. they left the car, stood up, sat down); any person appears twice or a person was added or lost; faces or clothes changed. Answer ONLY JSON: {"ok":true|false,"why":"short"}', [orig, angled], dir).catch(() => '');
          const why = (/"why"\s*:\s*"([^"]*)/.exec(ans)?.[1] ?? '').slice(0, 100);
          if (/"ok"\s*:\s*false/i.test(ans)) { fs.rmSync(angled + '.angulo', { force: true }); fs.rmSync(angled, { force: true }); c.log(`storyboard: ${label} — outro ângulo reprovado (${why}); a troca usa o plano original`); }
          else { src = angled; c.log(`storyboard: ${label} em outro ângulo (${ang}), antes da troca do elenco`); }
        }
      }
    }
    let kf: string | undefined; let swapErr = '';
    try { kf = await storyboardKeyframe(c, o, src, refs, end ? 'last' : ''); }
    catch (e) { if (c.signal.aborted) throw e; if (/fetch failed|ECONNREFUSED|ECONNRESET|H3 Image indispon/i.test((e as Error).message)) throw e; swapErr = (e as Error).message; c.log(`storyboard: troca do elenco no ${label} falhou (${(e as Error).message.slice(0, 140)})`); }
    /* plano sem ninguém do elenco (fachada, objeto): o quadro do original só sem legendas/logo */
    /* rosto grande na abertura: sem quadros (o 1º quadro do original traria o ator original) */
    if (!kf && bigFaceScenes.has(`${c.project.id}/${sc.id}`)) {
      delete sc.firstFrame; delete sc.lastFrame; delete sc.frameMode;
      /* só ilustra o storyboard (plano original limpo); não é quadro do vídeo */
      const guide = await cleanTextFrame(c, orig, path.join(board, `${sc.id}-guia.png`));
      return { files: [guide] };
    }
    /* a troca FALHOU (não é plano sem elenco): o quadro do original traria os ATORES ORIGINAIS e a legenda meio apagada para o vídeo
       (ep2 s17–s30, 29/12, com o ffmpeg do Nano Banana quebrado) — a etapa falha e tenta de novo */
    if (!kf && swapErr) throw new Error(`troca do elenco no ${label} falhou — o quadro do original (atores originais) não é usado: ${swapErr.slice(0, 300)}`);
    if (!kf) kf = await cleanTextFrame(c, orig, path.join(dir, end ? 'last-limpo.png' : 'first-limpo.png'));
    fs.copyFileSync(kf, auto);
    /* OUTRO ÂNGULO (Remix de microdrama): o Qwen 2.1 Turbo redesenha o quadro com a câmera um pouco deslocada — o MESMO ângulo no
       início e no fim da cena (senão o clipe pula) — com o close do rosto de quem está na cena; tira a cara de cópia do original */
    /* o outro ângulo agora é feito ANTES da troca do elenco, no quadro do original (ver acima) */
    sc[key] = rel(auto);
    files.push(auto);
    c.log(`storyboard: ${label} pronto (${rel(auto)})`);
  }
  if (sc.firstFrame) sc.frameMode = 'first_last';
  return { files };
}

/** EPISÓDIOS: narra uma frase com a voz da PROTAGONISTA — clona a voz de uma fala dela num clipe (OmniVoice no ComfyUI);
 *  sem ComfyUI/OmniVoice, a voz grátis do Google em pt-BR */
/** QUADRINHO EM EPISÓDIOS: monta os episódios 9:16 (prévia + recapitulação + episódio + gancho + CTA) e a compilação 16:9
 *  a partir do final.mp4 já pronto. Exportada para remontar só os episódios (dev/rebuild-episodes) sem refazer a montagem. */
export async function assembleEpisodes(c: ExecContext, o: ExecutorOptions, final: string, timeline: { scenes: Array<{ id: string; start: number; seconds: number }> }, params: Record<string, unknown>): Promise<void> {
    const plan = partPlan(c.project.scenes, timeline, { maxParts: Number(params.maxParts) || 60, minSec: 60, maxSec: 180 });
    for (const w of plan.warnings) c.log(`⚠ episódios: ${w}`);
    /* episódio acima de 180 s: divide na reviravolta mais perto do meio (o plano de cenas pode ter marcado longo demais) */
    const maxEp = Number(params.episodeMaxSec) || EPISODE_MAX_SEC;
    const sp = splitLongParts(plan.parts, c.project.scenes, timeline, maxEp, EPISODE_MIN_SEC);
    for (const x of sp.splits) c.log(`episódios: o episódio ${x.from} passava de ${maxEp} s — dividido em ${x.into}`);
    plan.parts = sp.parts;
    /* o episódio que nasceu da divisão também recapitula: a frase vem do harness do projeto (guardada para as próximas montagens) */
    const recapFile = path.join(c.outDir, 'recap-episodios.json');
    const saved: Record<string, string> = (() => { try { return JSON.parse(fs.readFileSync(recapFile, 'utf8')); } catch { return {}; } })();
    const epScenes = c.project.scenes.map((s) => ({ ...s }));
    for (const [i, p] of plan.parts.entries()) {
      if (i === 0 || !sp.splits.length || recapLine(p, epScenes)) continue;
      const prev = plan.parts[i - 1]!, prompt = recapLinePrompt(prev, epScenes, protagonistOf(epScenes), c.project.language);
      const key = crypto.createHash('sha1').update(prompt).digest('hex').slice(0, 16);
      try {
        const line = saved[key] ?? parseRecapLine(await askProjectHarness(c, prompt, [], c.outDir));
        if (!line) { c.log(`⚠ episódio ${p.part}: sem frase de recapitulação`); continue; }
        saved[key] = line; fs.writeFileSync(recapFile, JSON.stringify(saved, null, 1));
        epScenes.find((s) => s.id === p.scenes[0])!.recap = line;
      } catch (e) { if (c.signal.aborted) throw e; c.log(`⚠ episódio ${p.part}: sem frase de recapitulação (${(e as Error).message.slice(0, 120)})`); }
    }
    if (plan.parts.length >= 1) {
      const off = readRecapInfo(c.outDir)?.seconds ?? 0;
      const narrate = protagonistNarrator(c, o);
      /* CTA no fim de cada episódio (não na compilação): "Quer ver a reação da <protagonista>? Comenta 'parte N+1' e segue" */
      const who = protagonistOf(epScenes);
      const W0 = String(who ?? '').normalize('NFC').toUpperCase();
      const desc = [...(c.project.cast ?? []).filter((m) => String(m.speaker ?? '').normalize('NFC').toUpperCase() === W0).map((m) => m.description),
        ...(c.project.characters ?? []).filter((ch) => String(ch.name ?? '').normalize('NFC').toUpperCase() === W0).map((ch) => `${ch.look} ${ch.description ?? ''}`)].join(' ');
      /* a pergunta do CTA sai do GANCHO de cada episódio (harness do projeto, guardada em cta-episodios.json para as próximas montagens) */
    const hooks: Record<number, string> = {};
    if (params.episodeCta !== false) {
      const ctaFile = path.join(c.outDir, 'cta-episodios.json');
      const savedCta: Record<string, string> = (() => { try { return JSON.parse(fs.readFileSync(ctaFile, 'utf8')); } catch { return {}; } })();
      for (const [i, p] of plan.parts.entries()) {
        const prompt = ctaHookPrompt(p, plan.parts[i + 1], epScenes, who, c.project.language);
        const key = crypto.createHash('sha1').update(prompt).digest('hex').slice(0, 16);
        try {
          const q = savedCta[key] ?? parseCtaHook(await askProjectHarness(c, prompt, [], c.outDir));
          if (!q) { c.log(`⚠ episódio ${p.part}: pergunta do CTA não veio — usa a reação da protagonista`); continue; }
          hooks[p.part] = q; savedCta[key] = q; fs.writeFileSync(ctaFile, JSON.stringify(savedCta, null, 1));
          c.log(`episódio ${p.part}: CTA ligado ao gancho — "${q}"`);
        } catch (e) { if (c.signal.aborted) throw e; c.log(`⚠ episódio ${p.part}: pergunta do CTA falhou (${(e as Error).message.slice(0, 120)}) — usa a reação da protagonista`); }
      }
    }
    const cta = params.episodeCta === false ? false as const : { who, gender: genderOf(desc), hooks };
      await buildEpisodes({ ffmpeg: c.settings.ffmpeg, ffprobe: c.settings.ffprobe, final, outDir: c.outDir, parts: plan.parts, scenes: epScenes,
        timeline, language: c.project.language, offset: off, signal: c.signal, log: c.log, narrate, cta });
      if (plan.parts.length >= 2 && params.compilation16x9 !== false) {
        const r = await buildSeries({ ffmpeg: c.settings.ffmpeg, ffprobe: c.settings.ffprobe, final, outDir: c.outDir, parts: plan.parts, language: c.project.language, offset: off, signal: c.signal, compilation: true, skipParts: true, label: episodeLabels(c.project.language).ep });
        if (r.compilation) c.log(`🖥 compilação 16:9 para o YouTube (${plan.parts.length} episódios, sem prévias nem recapitulações): ${path.relative(c.projectDir, r.compilation)}`);
      }
      c.log(`📱 ${plan.parts.length} episódio(s) ${plan.source === 'plan' ? 'marcados no plano de cenas' : 'divididos pelo tempo, no gancho'} em out/episodios`);
    }
}

function protagonistNarrator(c: ExecContext, o: ExecutorOptions): (text: string, dest: string) => Promise<string | undefined> {
  let ref: Promise<string | undefined> | undefined;
  const refAudio = async (): Promise<string | undefined> => {
    const who = protagonistOf(c.project.scenes); if (!who) return undefined;
    const sid = voiceRefScene(c.project.scenes, who); if (!sid) return undefined;
    const clip = path.join(c.projectDir, 'scenes', sid, 'clips', 'clip.mp4'); if (!fs.existsSync(clip)) return undefined;
    const sp = await clipSpeechEnd(c.settings.ffprobe, clip);
    const out = path.join(c.outDir, 'voz-protagonista-ref.wav');
    await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-ss', '0.2', '-i', clip, '-t', Math.max(3, Math.min(9, (sp?.end ?? 8) - 0.2)).toFixed(2), '-vn', '-ac', '1', '-ar', '24000', out], c.signal);
    c.log(`episódios: voz de ${who} clonada da cena ${sid} para as recapitulações`);
    return out;
  };
  return async (text, dest) => {
    ref ??= refAudio().catch(() => undefined);
    const r = await ref;
    /* voz clonada guardada: nova tentativa ou nova montagem não volta para a fila da GPU */
    const kept = r ? path.join(c.outDir, 'recap-voz-clonada', crypto.createHash('sha1').update(text).update(fs.readFileSync(r)).digest('hex').slice(0, 16) + '.mp3') : undefined;
    if (kept && fs.existsSync(kept)) { fs.copyFileSync(kept, dest); return dest; }
    const keep = () => { if (kept) { fs.mkdirSync(path.dirname(kept), { recursive: true }); fs.copyFileSync(dest, kept); } return dest; };
    const wf = resolveWorkflowPath(o.workflowsDir, c.settings, 'omnivoice-clone-tts.json');
    const srv = c.settings.comfyServers.find((x) => x.id === 'local') ?? c.settings.comfyServers[0];
    if (r && srv && fs.existsSync(wf)) {
      try {
        const client = new ComfyClient(srv);
        if ((await client.ping()).ok) {
          const side = fs.existsSync(wf.replace(/\.json$/, '.map.json')) ? JSON.parse(fs.readFileSync(wf.replace(/\.json$/, '.map.json'), 'utf8')) : {};
          const graph = applyVariables(JSON.parse(fs.readFileSync(wf, 'utf8')), { ...(side.vars ?? {}), text, seed: 7, ref_audio: await client.upload(r) }, side.mapping);
          const pid = await client.submit(graph);
          const a = collectOutputs(await client.waitFor(pid, c.signal, () => {}), side.outputNode).find((x) => x.kind === 'audio');
          if (a) { await client.download(a, dest); return keep(); }
        }
      } catch (e) { if (c.signal.aborted) throw e; c.log(`episódios: OmniVoice no ComfyUI falhou (${(e as Error).message.slice(0, 120)}) — tentando o OmniVoice do Wan2GP`); }
    }
    /* alternativa: a mesma clonagem com a OmniVoice do Wan2GP */
    if (r && c.settings.wan2gp?.root) {
      try {
        const client = Wan2gpClient.get(c.settings.wan2gp, path.join(o.toolsDir ?? path.resolve(__dirname, '../../tools'), 'wan2gp_bridge.py'));
        const settings: Record<string, unknown> = { prompt: text, alt_prompt: '', audio_prompt_type: 'A', model_mode: wan2gpLanguage(c.project.language).name,
          multi_prompts_gen_type: 'FG', duration_seconds: 0, pause_seconds: 0.2, num_inference_steps: 32, guidance_scale: 2.0, temperature: 0.1, seed: 7,
          image_mode: 0, video_length: 0, batch_size: 1, repeat_generation: 1 };
        applyWan2gpReferenceVoice(settings, r);
        const g = await client.generate('omnivoice', settings, c.signal, () => {});
        const f = g.files.find((x) => /\.(wav|mp3|flac|m4a|ogg)$/i.test(x)) ?? g.files[0];
        if (f && fs.existsSync(f)) { fs.copyFileSync(f, dest); return keep(); }
      } catch (e) { if (c.signal.aborted) throw e; c.log(`episódios: OmniVoice do Wan2GP falhou (${(e as Error).message.slice(0, 120)}) — voz do Google`); }
    }
    c.log('⚠ episódios: sem clonagem de voz disponível — recapitulação com a voz do Google (diferente da voz dos clipes)');
    return prov.googleFreeTts('', '', text, dest, c.signal, c.project.language ?? 'pt-BR');
  };
}

/** quadro do original sem legendas, marcas d'água e logos (o revisor do projeto aponta as caixas; o ffmpeg apaga só nelas) */
async function cleanTextFrame(c: ExecContext, orig: string, out: string): Promise<string> {
  try {
    const dir = path.dirname(out);
    const local = path.join(dir, 'original-limpar' + path.extname(orig)); fs.copyFileSync(orig, local);
    const ans = await askProjectHarness(c, 'List the box of EVERY caption, subtitle, watermark, channel logo or written text visible in the image, on a 0-1000 scale as [x0,y0,x1,y1]. Answer ONLY JSON: {"text":[[x0,y0,x1,y1]]} ([] if none).', [local], dir);
    const boxes = parseTextBoxes(ans);
    if (!boxes.length) { fs.copyFileSync(orig, out); return out; }
    const dims = await ff.run(c.settings.ffprobe, ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', orig], c.signal).then((r) => r.stdout.trim().split(',').map(Number));
    const vf = boxes.map((bx) => delogoRect(bx, dims[0] || 1280, dims[1] || 720)).filter(Boolean).map((r) => `delogo=x=${r!.x}:y=${r!.y}:w=${r!.w}:h=${r!.h}`).join(',');
    await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', orig, ...(vf ? ['-vf', vf] : []), '-frames:v', '1', out], c.signal);
    c.log(`storyboard: ${boxes.length} texto(s)/logo(s) apagado(s) do quadro do original`);
    return out;
  } catch (e) { if (c.signal.aborted) throw e; c.log(`storyboard: limpeza do texto falhou (${(e as Error).message.slice(0, 140)}) — segue o quadro do original`); fs.copyFileSync(orig, out); return out; }
}

/** semente extra da troca Qwen por execução (nova tentativa depois do rosto reprovado) */
const swapSeed = new WeakMap<ExecContext, number>();
/** cenas com rosto grande na abertura (projeto/cena): sem quadros de storyboard, vídeo pelo H3 Taomate com o retrato */
const bigFaceScenes = new Set<string>();

/** o revisor do projeto confere se a pessoa trocada no quadro é a do retrato; sem resposta clara conta como ok */
async function sameFace(c: ExecContext, frame: string, portrait: string, name: string, dir: string, original?: string): Promise<{ ok: boolean; why: string }> {
  try {
    const a = path.join(dir, 'conferir-quadro.png'), b = path.join(dir, 'conferir-retrato' + path.extname(portrait));
    fs.copyFileSync(frame, a); fs.copyFileSync(portrait, b);
    /* com o quadro do ORIGINAL: pergunta comparativa (parece mais com o retrato novo ou com o ator original?) — o sim/não aprovava o rosto do ator (natal s006) */
    if (original && fs.existsSync(original)) {
      const o3 = path.join(dir, 'conferir-original' + path.extname(original)); fs.copyFileSync(original, o3);
      const ans3 = await askProjectHarness(c, `Image 1 is an edited film frame. Image 2 is the reference photo of ${name}. Image 3 is the ORIGINAL frame before the edit, with another actor in that role. Look at the face of the person in ${name}\'s role in image 1 (same position as in image 3). Is that face the face of image 2 (${name}) or still the face of the actor in image 3? Compare face shape, eyes, nose, mouth, apparent age, hair color and hairstyle. If the face cannot be seen in image 1 (from behind, too small, out of focus), answer "2". Answer ONLY JSON: {"face":"2"|"3","why":"short reason"}`, [a, b, o3], dir);
      const m3 = /\{[\s\S]*\}/.exec(ans3);
      const j3 = m3 ? JSON.parse(m3[0]) as { face?: unknown; why?: unknown } : {};
      return { ok: String(j3.face ?? '2') !== '3', why: String(j3.why ?? '') };
    }
    const ans = await askProjectHarness(c, `Image 1 is a film frame. Image 2 is the reference photo of ${name}. Find ${name} in image 1 (the person who matches image 2 by role, clothes and position). Is it clearly the SAME person as image 2: same face shape, features, apparent age, hair color and hairstyle? If the face of ${name} cannot be seen in image 1 (seen from behind, too small, out of focus or out of frame), answer same:true. Answer ONLY JSON: {"same":true|false,"why":"short reason"}`, [a, b], dir);
    const m = /\{[\s\S]*\}/.exec(ans);
    const j = m ? JSON.parse(m[0]) as { same?: unknown; why?: unknown } : {};
    return { ok: j.same !== false, why: String(j.why ?? '') };
  } catch (e) { if (c.signal.aborted) throw e; return { ok: true, why: '' }; }
}

/** troca dos objetos no quadro-chave do storyboard (storyboardObjects: false desliga) */
const sp0Objects = (c: ExecContext) => ((c.step.params ?? {}) as Record<string, unknown>)['storyboardObjects'] !== false;

/** papéis do remix pelo roteiro: "- NOME (replaces the X): …" → NOME → "the X" */
export function castRoles(script: string): Map<string, string> {
  const m = new Map<string, string>();
  for (const x of script.matchAll(/^\s*[-*]\s*\**([A-ZÀ-Ý0-9_ ]{2,40}?)\**\s*\((?:replaces|substitui)\s+([^)]{3,120})\)/gim)) m.set(x[1]!.trim().toUpperCase(), x[2]!.trim());
  return m;
}

async function storyboardKeyframe(c: ExecContext, o: ExecutorOptions, orig: string, refs: { pictures: Array<{ role: string; name: string }>; files: string[]; identities: Array<{ name: string; look: string }> }, sub = ''): Promise<string | undefined> {
  /* um retrato por NOME: folha + retrato da HELENA ocupavam 2 das 3 vagas, a troca punha a Helena em DUAS pessoas e a Vanessa
     ficava de fora (Knockout ep2 s26, 28/12) */
  const seen0 = new Set<string>();
  /* QUEM ESTÁ NESTE PLANO (reference/quem-em-quadro.json): o elenco da cena inteira entrava na troca e a pessoa do 2º plano (MARINA,
     que fala) virava a amante do 1º plano (ep1 microdrama s02, 29/12). 1º quadro = 1º plano; último quadro = último plano da cena */
  const onShot = (() => { try {
    const rows = JSON.parse(fs.readFileSync(path.join(c.projectDir, 'reference', 'quem-em-quadro.json'), 'utf8')) as Array<{ scene?: string; shot?: number; expect?: string[] }>;
    const mine = rows.filter((r) => r.scene === c.scene?.id && Array.isArray(r.expect)).sort((x, y) => (x.shot ?? 0) - (y.shot ?? 0));
    const r = sub ? mine[mine.length - 1] : mine[0];
    return r?.expect?.length ? new Set(r.expect.map((n) => n.trim().toUpperCase())) : undefined;
  } catch { return undefined; } })();
  const pics0 = refs.pictures.map((p, i) => ({ p, f: refs.files[i] })).filter((x) => x.p.role === 'character' && x.f && fs.existsSync(x.f));
  const inShot = onShot ? pics0.filter((x) => onShot.has(x.p.name.trim().toUpperCase())) : pics0;
  if (onShot && inShot.length && inShot.length < new Set(pics0.map((x) => x.p.name.trim().toUpperCase())).size) c.log(`storyboard do original: neste plano só ${[...onShot].join(', ')} (quem está em quadro no original)`);
  const cast0 = (inShot.length ? inShot : pics0).filter((x) => !seen0.has(x.p.name.trim().toUpperCase()) && !!seen0.add(x.p.name.trim().toUpperCase())).slice(0, 3);
  /* CRIATURA do elenco fora desta cena: o original mostra a fera ao fundo (jaula) e ela ficava como no original — o
     lobisomem seguia na s003 da moeda. Só criaturas: um humano extra seria trocado por qualquer figurante */
  const upper = (n: string) => n.trim().toUpperCase();
  const creatures = (c.project.characters ?? []).filter((ch) => !(ch as { entity?: string }).entity && isCreatureLook(String(ch.look ?? ''))
    && !cast0.some((x) => upper(x.p.name) === upper(ch.name))).map((ch) => ({ p: { role: 'character', name: ch.name }, f: characterPhoto(c.project, c.projectDir, ch.name) }))
    .filter((x): x is { p: { role: string; name: string }; f: string } => !!x.f && fs.existsSync(x.f)).slice(0, Math.max(0, 4 - cast0.length));
  /* OBJETOS da história nova (live-action): o objeto do original no mesmo papel vira o da folha (pingente → relógio de bolso, natal s004) */
  const realistic0 = !c.project.visualStyle || /realis|live|foto|photo|cinem/i.test(String(c.project.visualStyle));
  const objects = realistic0 && sp0Objects(c) ? refs.pictures.map((p, i) => ({ p, f: refs.files[i] })).filter((x) => x.p.role === 'prop' && x.f && fs.existsSync(x.f)).slice(0, 2) : [];
  /* ELENCO FIXO fora do texto da cena (live-action): o Theo aparece ao fundo em planos que só citam a Helena e ficava com o
     rosto do menino original (loiro) — Knockout ep2, 27/12. Entram como candidatos; o revisor só troca quem faz o MESMO papel */
  const extras = realistic0 ? (c.project.characters ?? []).filter((ch) => ((ch as { entity?: string }).entity ?? 'character') === 'character' && !isCreatureLook(String(ch.look ?? ''))
    && !cast0.some((x) => upper(x.p.name) === upper(ch.name) || upper(x.p.name).includes(upper(ch.name)) || upper(ch.name).includes(upper(x.p.name)))).map((ch) => ({ p: { role: 'character', name: ch.name }, f: characterPhoto(c.project, c.projectDir, ch.name) }))
    .filter((x): x is { p: { role: string; name: string }; f: string } => !!x.f && fs.existsSync(x.f)).slice(0, Math.max(0, 5 - cast0.length - creatures.length)) : [];
  const cast = [...cast0, ...creatures, ...extras, ...objects];
  if (!cast.length) return undefined;
  const dir = path.join(c.sceneDir!, 'storyboard', sub); fs.mkdirSync(dir, { recursive: true });
  const out = path.join(dir, 'keyframe.png'), meta = path.join(dir, 'keyframe.json');
  const sp = (c.step.params ?? {}) as Record<string, unknown>;
  const sheetSig = refs.pictures.map((p, i) => ({ p, f: refs.files[i] })).filter((x) => (x.p.role === 'location' || x.p.role === 'prop') && x.f && fs.existsSync(x.f)).map((x) => [x.p.name, fs.statSync(x.f!).mtimeMs]);
  const sig = JSON.stringify({ v: sp['storyboardClean'] !== false ? 9 : 1, cc: sp['storyboardCastCheck'] !== false ? 1 : 0, ctl: String(sp['frameControl'] ?? (/remix-microdrama/i.test(c.project.skillId ?? '') || /remix-microdrama/i.test(String(c.project.routeId ?? '')) ? 'describe' : '')), sheets: sheetSig, idea: sp['storyboardClean'] !== false ? c.project.idea : undefined, orig: path.basename(orig), cast: cast.map((x) => [x.p.name, path.basename(x.f!), fs.statSync(x.f!).mtimeMs]) });
  const h3sig = frameSwapUsesH3Image(sp, fs.existsSync(resolveWorkflowPath(o.workflowsDir, c.settings, 'minimax-h3-image-edit.json'))) ? 'h3img' : '';
  /* REFAZER (sem cache) redesenha: reaproveitar pela assinatura fazia o conserto do ep2 (s22/s26/s27, 30/12) devolver o quadro velho */
  try { if (!c.noCache && fs.existsSync(out) && fs.readFileSync(meta, 'utf8') === sig + h3sig) { c.log('storyboard do original: quadro-chave reaproveitado'); return out; } } catch { /* refaz */ }
  /* o look MAIS COMPLETO: o da identidade vinha sem o cabelo ("pale freckled face") e o Nano pôs o rosto da Helena na Vanessa (ep2 s22/s26/s27, 29/12) */
  const look = (n: string) => { const a = refs.identities.find((x) => x.name.trim().toUpperCase() === n.trim().toUpperCase())?.look ?? '', b = String((c.project.characters ?? []).find((x) => upper(x.name) === upper(n))?.look ?? ''); return b.length > a.length ? b : a; };
  /* quem substitui quem vem do ROTEIRO ("- LOIRA (replaces the red-haired fighter): …"): o revisor casava pela aparência e trocava os papéis (lutadoras s01) */
  let scriptTxt = ''; try { scriptTxt = fs.readFileSync(path.join(c.projectDir, 'script.md'), 'utf8'); } catch { /* sem roteiro */ }
  const roles = castRoles(scriptTxt);
  const prompt = `Image 1 is a frame of the ORIGINAL video. The NEW cast:\n${cast.map((x, i) => `${i + 1}. ${x.p.name}${roles.get(x.p.name.trim().toUpperCase()) ? ` — REPLACES ${roles.get(x.p.name.trim().toUpperCase())} (this role mapping is mandatory; find that original character in image 1 even if the new look is different)` : ''}: ${look(x.p.name).slice(0, 220)}${creatures.includes(x as never) ? ' (not in this scene\'s script: replace ONLY a creature/beast of the same role visible in image 1, never a human; null if there is none)' : ''}${extras.includes(x as never) ? ' (recurring character not named in this scene\'s text: replace ONLY the original person who plays this same role — same age and gender, e.g. the same child — if clearly visible in image 1, even in the background; null otherwise, never an unrelated extra)' : ''}${objects.includes(x as never) ? ' (an OBJECT, not a person: the object visible in image 1 that plays the same role in the story, e.g. the jewel or keepsake in a hand; say in the phrase if it is broken, shattered, open or spilled; null if no such object is visible)' : ''}`).join('\n')}\n`
    + 'For each new cast member, say which character VISIBLE in image 1 they replace, as a short phrase with species/kind, color and position (e.g. "the orange tabby cat on the left"), or null if none fits. Match by role and look; each visible character at most once.\n'
    + 'When no mapping is given, prefer matching by OUTFIT: a new cast member whose description wears the same garment colors as a visible person replaces THAT person (the new cast was dressed after the original actors).\n'
    + 'Also give each target\'s bounding box in image 1 as [x0,y0,x1,y1] on a 0-1000 scale, covering the whole visible body.\n'
    + 'Also give in "outfit" what that target wears in image 1 (garments and colors, a few words).\n'
    + 'Also list in "text" the box of EVERY caption, subtitle, watermark, channel logo or written text visible in image 1 (same 0-1000 scale; [] if none).\n'
    + 'Answer ONLY JSON: {"map":[{"n":1,"target":"...","box":[x0,y0,x1,y1],"outfit":"..."}],"text":[[x0,y0,x1,y1]]}';
  /* a imagem vai DENTRO da pasta do revisor (o harness só lê o que está nas raízes dele) */
  const local = path.join(dir, 'original' + path.extname(orig)); fs.copyFileSync(orig, local);
  const ans = await askProjectHarness(c, prompt, [local], dir);
  const map = parseCastMap(ans, cast.length);
  const boxes = parseCastBoxes(ans, cast.length);
  const textBoxes = parseTextBoxes(ans);
  const outfits = parseCastOutfits(ans, cast.length);
  /* a MESMA pessoa do original para dois do elenco (caixas quase iguais) → só o 1º troca; o 2º viraria um clone */
  for (const i of sameTargetDrops(boxes)) { c.log(`storyboard do original: ${cast[i]!.p.name} apontado para a mesma pessoa que outro do elenco (${map?.[i]}) — fica sem troca`); if (map) map[i] = undefined; }
  /* revisor SEM COTA ("You've hit your 5-hour limit"): a etapa falha — antes seguia com o guia desfocado e as 59 cenas do
     Knockout sairam sem troca de personagem (27/12) */
  if (/hit your .{0,20}limit|usage limit|rate.?limit|quota exceeded|limite de uso/i.test(ans)) throw new Error(`o revisor está sem cota (${ans.replace(/\s+/g, ' ').slice(0, 120)}) — tente depois que o limite liberar`);
  if (!map || !map.some(Boolean)) { c.log(`storyboard do original: o revisor não achou quem trocar no quadro (${ans.replace(/\s+/g, ' ').slice(0, 200)}) — segue com o guia desfocado`); return undefined; }
  /* ROSTO GRANDE NA ABERTURA (close/plano médio, >25% do quadro): a troca no quadro mantinha o rosto do ator original
     (natal s006, 5 tentativas). A cena fica SEM quadros de storyboard e o vídeo sai pelo MiniMax H3 Taomate com o retrato
     do personagem como identidade e o plano original só como guia (aprovado pelo usuário). storyboardBigFaceRef2v: false desliga */
  const h3img = frameSwapUsesH3Image(sp, fs.existsSync(resolveWorkflowPath(o.workflowsDir, c.settings, 'minimax-h3-image-edit.json')));
  if (!sub && !h3img && sp['storyboardBigFaceRef2v'] !== false && (!c.project.visualStyle || /realis|live|foto|photo|cinem/i.test(String(c.project.visualStyle)))) {
    const big = cast.findIndex((x, i) => !objects.includes(x as never) && !creatures.includes(x as never) && map[i] && boxes[i] && (boxes[i]![2] - boxes[i]![0]) * (boxes[i]![3] - boxes[i]![1]) >= 0.25 * 1e6);
    if (big >= 0) { bigFaceScenes.add(`${c.project.id}/${c.scene?.id}`); c.log(`storyboard do original: ${cast[big]!.p.name} aparece grande na abertura — cena sem quadros; o vídeo sai pelo H3 Taomate com o retrato`); return undefined; }
  }
  /* CONTROLNET (Remix de microdrama, padrão): o quadro sai INTEIRO do Qwen Image 2.1 guiado pela PROFUNDIDADE (ou pose) do plano
     do original, com a folha de cada personagem — composição, câmera e poses do original, rosto/cabelo/roupa só das folhas. A troca
     pessoa a pessoa por edição deixava roupas trocadas, clones e o ator original aparecendo (Knockout ep2 s21/s26/s30, 28/12) */
  let cur = local;
  /* Remix de microdrama: o Nano Banana edita o quadro do original (troca o elenco, cabelo e roupa); o 'por descrição' segue descrevendo */
  const mdSkill = `${c.project.skillId ?? ''} ${c.project.routeId ?? ''}`;
  let ctrlMode = String(sp['frameControl'] ?? (/remix-microdrama-descricao/i.test(mdSkill) ? 'describe' : /remix-microdrama/i.test(mdSkill) ? 'nano-edit' : ''));
  let ctrlDone = false;
  let layoutDesc = '';
  if (ctrlMode && ctrlMode !== 'off' && realistic0 && frameImageModel(c) === 'qwen21' && c.settings.wan2gp?.root) {
    const people = cast.map((x, i) => ({ x, i })).filter(({ x, i }) => map[i] && !objects.includes(x as never));
    const objs = cast.map((x, i) => ({ x, i })).filter(({ x, i }) => map[i] && objects.includes(x as never));
    const locIdx = refs.pictures.findIndex((p, i) => p.role === 'location' && refs.files[i] && fs.existsSync(refs.files[i]!));
    /* plano SÓ de objeto (o convite na mão, Your Part s18): sem GPU local também sai pela descrição, com a folha do objeto */
    if (people.length || (objs.length && c.project.localGpu === false)) {
      const files: string[] = []; const lines: string[] = [];
      for (const { x, i } of people) {
        /* roupa POR EXTENSO: sem ela o plano aberto saía com o casaco errado (s30: VANESSA de preto, folha verde) — o figurino da cena vale antes do look */
        files.push(x.f!); const k = files.length, g = (c.scene ? projectSceneOutfit(c.project, c.scene, x.p.name) : '') || lookGarments(look(x.p.name));
        /* só o ombro/costas/perfil na borda (plano por cima do ombro): a pessoa inteira NÃO volta no meio — ep2 s01/s06 */
        const edge = edgeFigure(boxes[i], map[i] ?? '');
        /* nano-edit não usa estas linhas (usa as dele); ficam na forma da descrição para o caso de a edição falhar e seguir pela descrição */
        if (ctrlMode === 'describe' || ctrlMode === 'nano-edit') { lines.push(`<image${k}> is ${x.p.name}${look(x.p.name) ? ` (${look(x.p.name).slice(0, 320)})` : ''}: ${x.p.name} has exactly the face, hair and ${g ? `clothes of <image${k}>: ${g}` : `clothes of <image${k}>`}; never another person's face or hair.`); continue; }
        lines.push(`<image${k}> is ${x.p.name}${look(x.p.name) ? ` (${look(x.p.name).slice(0, 200)})` : ''}: in the picture ${x.p.name} is ${edge ? `ONLY the partial figure cut by the ${edge} edge of the frame (shoulder, back or profile, close to the camera)` : controlPlace(boxes[i])}, exactly where ${map[i]} is in the control image, with the same pose, gaze and gesture, with exactly the face, hair and ${g ? `clothes of <image${k}>: ${g}` : `clothes of <image${k}>`}.${edge ? ` ${x.p.name} appears ONLY there, never a second time anywhere else in the picture.` : ''}`);
      }
      for (const { x, i } of objs) { files.push(x.f!); lines.push(ctrlMode === 'describe' || ctrlMode === 'nano-edit' ? `<image${files.length}> is the ${x.p.name}. ${objectStateNote(map[i] ?? '')}` : `<image${files.length}> is the ${x.p.name}, where ${map[i]} is in the control image. ${objectStateNote(map[i] ?? '')}`); }
      if (locIdx >= 0 && files.length < 9) { files.push(refs.files[locIdx]!); lines.push(`<image${files.length}> is the place (${refs.pictures[locIdx]!.name}): its decor, colors and light.`); }
      const setting = c.scene ? sceneSettingText(c.project as never, c.scene) : undefined;
      /* NANO-EDIT (pedido do usuário, 29/12): o Nano Banana EDITA o próprio quadro do original — câmera, poses e luz ficam; cada pessoa
         vira o personagem do projeto com o rosto, a COR DO CABELO e a roupa da folha dele; legendas saem. Sem descrição no meio. */
      if (ctrlMode === 'nano-edit') {
        const ed: string[] = []; let k = 1;
        for (const { x, i } of people) { k++; const g = (c.scene ? projectSceneOutfit(c.project, c.scene, x.p.name) : '') || lookGarments(look(x.p.name));
          ed.push(`${map[i]} becomes ${x.p.name}, the person of image ${k}${look(x.p.name) ? ` (${look(x.p.name).slice(0, 320)})` : ''}: exactly the face, hair color, hair length, hairstyle${g ? ` and clothes: ${g}` : ` and clothes of image ${k}`}; nothing of the old person's face, hair color or clothes remains.`); }
        for (const { x, i } of objs) { k++; ed.push(`${map[i]} becomes the ${x.p.name} of image ${k}. ${objectStateNote(map[i] ?? '')}`); }
        const pe = `Edit image 1, a frame of a live-action film, recasting it with new actors: ${ed.join(' ')} Keep EXACTLY the camera angle, framing, composition, body poses, gestures, gaze directions, facial expressions, lighting and background of image 1. Remove every caption, subtitle, name card, watermark and written text. Each person appears only once; nobody is added or removed. Photorealistic film still, natural skin.`;
        fs.writeFileSync(path.join(dir, 'nano-edit-prompt.txt'), pe);
        /* o Nano às vezes devolve o quadro SEM a troca (ep1 s01, 30/12: o Flow fez a "V2" igual ao original) — falhou, segue PELA DESCRIÇÃO (não derruba o projeto) */
        const got = await guruImageFrame(c, local, pe, path.join(dir, 'kf-nano-edit.png'), [local, ...files.slice(0, people.length + objs.length)], 'troca do elenco no quadro original')
          .catch((er: Error) => { if (c.signal.aborted) throw er; c.log(`storyboard do original: a edição do Nano Banana falhou (${er.message.slice(0, 160)}) — segue pela DESCRIÇÃO do plano`); return undefined; });
        if (!got) ctrlMode = 'describe';
        if (got) { cur = got; ctrlDone = true; layoutDesc = `Recast of the original frame: ${ed.join(' ')}`; c.log(`storyboard do original: quadro do original EDITADO pelo Nano Banana 2.1 (${people.map((p) => p.x.p.name).join(', ')} com o rosto, o cabelo e a roupa das folhas)`); }
      }
      if (!ctrlDone) {
      /* PELA DESCRIÇÃO: o harness do projeto (com visão) descreve o plano do original com os nomes novos — câmera, enquadramento,
         posições, gestos, olhares e luz — e o quadro nasce do texto + folhas, sem a imagem do original (que trazia os corpos de
         lá e duplicava gente). O ritmo continua o do original: mesmos cortes, tempos e planos. */
      const shotDesc = ctrlMode === 'describe' ? await describeOriginalShot(c, local, people.map((p) => ({ name: p.x.p.name, who: map[p.i] ?? '', edge: edgeFigure(boxes[p.i], map[p.i] ?? '') })), objs.map((p) => ({ name: p.x.p.name, who: map[p.i] ?? '' })), dir) : '';
      if (ctrlMode === 'describe' && !shotDesc && c.project.localGpu === false) throw new Error('a descrição do plano falhou e o projeto é sem GPU local (o ControlNet é local) — a etapa tenta de novo');
      if (ctrlMode === 'describe' && !shotDesc) c.log('storyboard do original: a descrição do plano falhou — segue pelo ControlNet');
      const viaText = ctrlMode === 'describe' && !!shotDesc;
      if (viaText) layoutDesc = shotDesc;
      const pr = viaText ? `A photorealistic live-action film still. ${shotDesc} ${lines.join(' ')} ${c.scene ? `Setting: ${sceneSettingText(c.project as never, c.scene) ?? ''}. ` : ''}${people.length ? `Exactly ${people.length} ${people.length === 1 ? 'person' : 'people'} in the picture, each appears ONCE; nobody else, no duplicates.` : 'An insert shot of the object: no face in the picture, at most hands and a blurred body out of focus.'} Each person wears only their own clothes. Natural skin, cinematic light, no text, no captions, no subtitles, no written dialogue anywhere in the picture.`
        : `A photorealistic live-action film still. The camera, framing, composition, people's positions, body poses and gestures follow the control image exactly. ${lines.join(' ')} ${setting ? `Setting: ${setting}. ` : ''}Exactly ${people.length} ${people.length === 1 ? 'person' : 'people'} in the picture, each appears ONCE; nobody else, no duplicates. Each person wears only their own clothes. Natural skin, cinematic light, no text, no captions, no subtitles, no written dialogue anywhere in the picture.`;
      fs.writeFileSync(path.join(dir, viaText ? 'descricao-prompt.txt' : 'controlnet-prompt.txt'), pr);
      const gmode = viaText ? 'none' as const : ctrlMode === 'pose' ? 'pose' as const : 'depth' as const;
      /* motor do quadro pela descrição: Krea 2 Identity v2 (até 2 pessoas) ou Qwen 2.1 */
      const viaNano = viaText && (String(sp['describeEngine'] ?? '') === 'nano-banana' || c.project.localGpu === false);
      const viaKrea = viaText && String(sp['describeEngine'] ?? '') === 'krea2-ident' && people.length <= 2;
      if (viaText && String(sp['describeEngine'] ?? '') === 'krea2-ident' && !viaKrea) c.log(`storyboard do original: ${people.length} pessoas no plano — o Krea 2 Identity aceita 2 folhas; este quadro vai pelo Qwen 2.1`);
      const kpr = viaKrea ? kreaIdentPrompt(lines.slice(0, people.length), shotDesc, c.scene ? sceneSettingText(c.project as never, c.scene) ?? '' : '', people.length) : '';
      if (viaKrea) fs.writeFileSync(path.join(dir, 'descricao-prompt-krea.txt'), kpr);
      const gen = (prompt: string, dest: string, seed: number) => viaNano ? guruImageFrame(c, local, prompt, dest, files) : viaKrea ? wan2gpKreaIdent(c, o, local, viaKrea && prompt.startsWith(pr) ? kpr + prompt.slice(pr.length) : prompt, dest, files.slice(0, people.length), seed) : wan2gpQwenControl(c, o, local, prompt, dest, files, seed, gmode);
      try {
        const seed0 = (projectSeed(c.project, c.settings) || 4243) % 2147483647;
        let got = await gen(pr, path.join(dir, viaText ? 'kf-descricao.png' : 'kf-controlnet.png'), seed0);
        /* CONTA AS PESSOAS: a mesma pessoa duas vezes (ombro na borda + inteira no meio) passava pela conferência do elenco */
        for (let k = 1; got && people.length && k <= 2 && !c.signal.aborted; k++) {
          const dup = await frameDuplicates(c, got, people.map((p) => ({ name: p.x.p.name, look: look(p.x.p.name) })), dir);
          if (!dup.length) break;
          c.log(`storyboard do original: ${dup.join(', ')} aparece duas vezes no quadro do ControlNet — refazendo (${k}/2)`);
          const g2 = await gen(`${pr} ${dup.map((n) => `${n} appears exactly ONCE in the picture: there is only one ${n}.`).join(' ')}`, path.join(dir, `kf-${viaText ? 'descricao' : 'controlnet'}-${k + 1}.png`), (seed0 + k) % 2147483647);
          if (g2) got = g2;
        }
        if (got && viaText) { cur = got; ctrlDone = true; c.log(`storyboard do original: quadro pela DESCRIÇÃO do plano (${viaNano ? 'Nano Banana 2.1' : viaKrea ? 'Krea 2 Identity v2' : 'Qwen 2.1'} + folhas de ${people.map((p) => p.x.p.name).join(', ')}; sem a imagem do original)`); }
        else if (got) { cur = got; ctrlDone = true; c.log(`storyboard do original: quadro pelo ControlNet (${ctrlMode === 'pose' ? 'pose' : 'profundidade'} do original + folhas de ${people.map((p) => p.x.p.name).join(', ')}) — sem troca pessoa a pessoa`); }
      } catch (e) { if (c.signal.aborted || c.project.localGpu === false) throw e; c.log(`storyboard do original: ControlNet falhou (${(e as Error).message.slice(0, 160)}) — segue com a troca pessoa a pessoa`); }
      }
    }
  }
  /* troca pelo ComfyUI (Qwen Image 2.1 + Viggle) quando o workflow existe; senão Wan2GP */
  const viaComfy = (c.step.params as Record<string, unknown> | undefined)?.['frameSwapEngine'] !== 'wan2gp'
    && fs.existsSync(resolveWorkflowPath(o.workflowsDir, c.settings, String((c.step.params as Record<string, unknown> | undefined)?.['frameSwapWorkflow'] ?? 'qwen-image-21-viggle-swap.json')));
  /* o Qwen no Wan2GP precisa de RAM: com o H3 ainda carregado no ComfyUI a troca falhava ("unsufficient RAM"). Fila do ComfyUI vazia → descarrega os modelos dele antes */
  if (!viaComfy) try {
    const srv = c.settings.comfyServers.find((x) => x.id === 'local') ?? c.settings.comfyServers[0];
    if (srv) { const cc = new ComfyClient(srv); const q = await cc.queue(); if (!q.running.length && !q.pending.length) { await cc.freeMemory(); c.log('storyboard do original: memória do ComfyUI liberada para a troca'); } }
  } catch { /* ComfyUI fora: segue */ }
  const realisticKf = !c.project.visualStyle || /realis|live|foto|photo|cinem/i.test(String(c.project.visualStyle));
  /* MiniMax H3 Image: UMA pessoa por vez, com o retrato dela (<Picture 2>); só a região dela volta ao quadro. Com as três
     de uma vez o H3 Image trocava só uma (CAMILA seguia loira, o terno do HENRIQUE seguia azul — aos 52 s001, 18/12) */
  let h3done = false;
  if (!ctrlDone && c.project.localGpu === false) throw new Error('quadro pela descrição não saiu e o projeto é sem GPU local (a troca pessoa a pessoa é local) — a etapa tenta de novo');
  if (h3img && !ctrlDone) {
    const dims0 = await ff.run(c.settings.ffprobe, ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', local], c.signal).then((r) => r.stdout.trim().split(',').map(Number));
    const W0 = dims0[0] || 1280, H0 = dims0[1] || 720;
    for (const [i, x] of cast.entries()) {
      const t = map[i]; if (!t) continue;
      const isObj = objects.includes(x as never);
      const one = isObj
        ? `Edit <Picture 1>, a frame of a live-action film: replace ${t} with the object from <Picture 2> (${x.p.name}); hands and fingers stay exactly as they are. ${objectStateNote(t)}Everything else stays exactly the same. Photorealistic film still.`
        : `Edit <Picture 1>, a frame of a live-action film: ${t} becomes the person from <Picture 2> (${x.p.name}${look(x.p.name) ? `: ${look(x.p.name).slice(0, 220)}` : ''}) — exactly the face, facial features, apparent age, skin tone, hair color, hair length and hairstyle of <Picture 2>, and the clothes of <Picture 2>${(() => { const g = lookGarments(look(x.p.name)); return g ? ` — CHANGE THE CLOTHES: ${outfits[i] ? `the ${outfits[i]} is removed and ` : ''}${x.p.name} now wears ${g}` : ''; })()}; nothing of the old person's face or hair remains. Keep EXACTLY the same framing, body pose, head turn, gaze direction and facial expression (eyes and mouth as in <Picture 1>), the same lighting, background and every other person and object unchanged. Photorealistic film still, natural skin texture.`;
      fs.writeFileSync(path.join(dir, `h3-image-prompt-${i + 1}.txt`), one);
      const bx = boxes[i];
      const tries = isObj || sp['storyboardFaceCheck'] === false ? 1 : 2;
      const base = cur;
      for (let k = 0; k < tries; k++) {
        /* 1ª tentativa no RECORTE ampliado da pessoa (mais pixels no rosto e no cabelo: no quadro inteiro a CAMILA seguia loira); 2ª no quadro inteiro */
        const dest = path.join(dir, `kf-h3-${i + 1}-${k + 1}.png`);
        if (bx && realisticKf && k === 0) {
          const r = cropRect(bx, W0, H0, 0.35);
          const crop = dest.replace(/\.png$/, '-recorte.png');
          await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', base, '-vf', `crop=${r.w}:${r.h}:${r.x}:${r.y}`, crop], c.signal);
          const raw = await comfyH3ImageEdit(c, o, crop, one, dest.replace(/\.png$/, '-recorte-troca.png'), [x.f!], ((projectSeed(c.project, c.settings) || 4243) + k * 7919) % 2147483647);
          if (!raw) break;
          /* só a CAIXA da pessoa volta ao quadro: o recorte ampliado pegava quem estava ao lado (Vanessa no terno da Helena, ep2 s21, 28/12) */
          cur = await pasteTight(c, base, raw, r, bx, W0, H0, dest);
        } else {
          const raw = await comfyH3ImageEdit(c, o, base, one, dest.replace(/\.png$/, '-inteiro.png'), [x.f!], ((projectSeed(c.project, c.settings) || 4243) + k * 7919) % 2147483647);
          if (!raw) break;
          cur = bx && realisticKf ? await featherPaste(c, base, raw, cropRect(bx, W0, H0, 0.12), dest, true) : raw;
        }
        h3done = true;
        if (tries === 1) break;
        const same = await sameFace(c, cur, x.f!, x.p.name, dir, local);
        if (same.ok) break;
        c.log(`storyboard do original: H3 Image — o rosto de ${x.p.name} não bateu (${same.why.slice(0, 120)})${k < tries - 1 ? ' — tentando outra vez' : ' — fica esta'}`);
      }
      if (h3done) c.log(`storyboard do original: MiniMax H3 Image — ${x.p.name} no lugar de ${t}`);
    }
    /* sem o H3 Image (ComfyUI fora/reiniciando) NÃO cai no Qwen/Wan2GP: a etapa falha e tenta de novo (aos 52: s012–s020 saíram pelo Qwen) */
    if (!h3done && cast.some((_, i) => map[i])) throw new Error('MiniMax H3 Image indisponível (ComfyUI fora do ar?) — a troca do elenco espera o ComfyUI voltar');
  }
  for (const [i, x] of (h3done || ctrlDone ? [] : cast).entries()) {
    const t = map[i];
    if (!t) continue;
    const who = objects.includes(x as never) ? `the object ${x.p.name}${look(x.p.name) ? `, ${look(x.p.name)}` : ''}. It replaces ${t}; hands and fingers stay exactly as they are. ${objectStateNote(t)}` : `${x.p.name}${look(x.p.name) ? `, ${look(x.p.name)}` : ''}. It replaces ${t}.`;
    const bx = boxes[i];
    /* com a caixa do revisor, a troca é SEMPRE no recorte e cola de volta: no quadro inteiro o Qwen mudava pouco o pequeno (gatinho tigrado)
       ou trocava os DOIS (a gata branca também virou o frajola, s01 15/12) */
    /* no ComfyUI a troca no quadro inteiro saiu limpa (s01 15/12: frajola e gata branca, o outro gato intacto) */
    /* LIVE-ACTION: o Qwen redesenha o quadro INTEIRO com textura e nitidez exageradas (cara de desenho: madeira, colete,
       multidão — moeda s003). Só a região do personagem trocado volta para o quadro, com borda suave; o resto fica o
       original. Alvo pequeno (fera atrás das grades) → troca no recorte ampliado, para o Qwen ver o corpo inteiro. */
    const kf = path.join(dir, `kf-${i + 1}.png`);
    const base = cur;
    const isObj = objects.includes(x as never);
    const dims = await ff.run(c.settings.ffprobe, ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', base], c.signal).then((r) => r.stdout.trim().split(',').map(Number));
    /* PELO RETRATO: edição do Qwen Image 2.1 em que o RETRATO manda no rosto, cabelo e idade e o quadro manda no enquadramento,
       pose, luz e roupa; só a região do personagem volta ao quadro */
    const fromPortrait = async (): Promise<string | undefined> => {
      const got = await comfyQwenEdit(c, o, base, `Image 2 is the reference photo of ${x.p.name}${look(x.p.name) ? ` (${look(x.p.name).slice(0, 220)})` : ''}. Recreate image 1 exactly: the same framing, camera angle, distance, pose, gaze, background, lighting, colors and the same other people. Only ${t} changes: that person becomes ${x.p.name} from image 2, with exactly the face, facial features, apparent age, skin tone, hair color and hairstyle of image 2; nothing of the old person's face or hair remains. Keep the clothing of image 1. Photorealistic film frame, no text.`, kf.replace(/\.png$/, '-retrato.png'), [x.f!]);
      if (!got) return undefined;
      return bx && realisticKf ? featherPaste(c, base, got, cropRect(bx, dims[0] || 1280, dims[1] || 720, 0.12), kf, true) : got;
    };
    /* ROSTO GRANDE (close/plano médio, >25% do quadro): a troca Viggle mantinha o rosto do ator original e o revisor nem
       sempre via (natal s006) — o app já começa PELO RETRATO; pequeno → troca no recorte. Depois o revisor compara com o
       retrato e o original; outro rosto → outra estratégia (recorte, quadro inteiro, retrato), até 3 vezes */
    const big = !isObj && !!bx && realisticKf && (bx[2] - bx[0]) * (bx[3] - bx[1]) >= 0.25 * 1e6 && sp['storyboardPortraitFirst'] === true; /* desligado por padrão: pelo retrato a CLARA virou outra pessoa e destoou das outras cenas (natal s006, 15/12) */
    const tries = isObj || sp['storyboardFaceCheck'] === false ? 1 : 3;
    let usedPortrait = false;
    for (let k = 0; k < tries; k++) {
      swapSeed.set(c, k * 7919);
      try {
        let done: string | undefined;
        if (big && k === 0) { done = await fromPortrait().catch((e) => { if (c.signal.aborted) throw e; c.log(`storyboard do original: pelo retrato falhou (${(e as Error).message.slice(0, 120)})`); return undefined; }); if (done) { usedPortrait = true; c.log(`storyboard do original: ${x.p.name} feito a partir do retrato (personagem grande no quadro)`); } }
        if (!done && bx && realisticKf) {
          const small = (bx[2] - bx[0]) * (bx[3] - bx[1]) < 0.25 * 1e6;
          if (small || k === 1) done = await cropSwap(c, o, base, x.f!, bx, kf, who);
          else {
            const full = await qwenSwapFrame(c, o, base, [x.f!], kf.replace(/\.png$/, '-inteiro.png'), who);
            done = await featherPaste(c, base, full, cropRect(bx, dims[0] || 1280, dims[1] || 720, 0.12), kf, true);
          }
        } else if (!done) done = bx && !viaComfy ? await cropSwap(c, o, base, x.f!, bx, kf, who) : await qwenSwapFrame(c, o, base, [x.f!], kf, who);
        cur = done;
      } finally { swapSeed.delete(c); }
      if (tries === 1) break;
      const same = await sameFace(c, cur, x.f!, x.p.name, dir, local);
      if (same.ok) break;
      if (k < tries - 1) { c.log(`storyboard do original: o rosto de ${x.p.name} não bateu com o retrato (${same.why.slice(0, 140)}) — tentando outra vez (${k + 2}/${tries})`); continue; }
      if (usedPortrait) break;
      c.log(`storyboard do original: o rosto de ${x.p.name} ainda não bateu (${same.why.slice(0, 140)}) — refazendo o personagem a partir do retrato`);
      try { const got = await fromPortrait(); if (got) { cur = got; c.log(`storyboard do original: ${x.p.name} refeito a partir do retrato`); } }
      catch (e) { if (c.signal.aborted) throw e; c.log(`storyboard do original: refazer pelo retrato falhou (${(e as Error).message.slice(0, 140)}) — fica a última troca`); }
    }
    c.log(`storyboard do original: ${x.p.name} no lugar de ${t}`);
  }
  /* anti-plágio: sem legendas/marcas d'água e com o ambiente redesenhado (o MESMO para todas as cenas), personagens e enquadramento intactos */
  /* LIVE-ACTION: a edição do quadro INTEIRO pelo Qwen 2.1 deixava a imagem com cara de HDR/desenho (contorno artificial,
     nitidez exagerada, luz clareada — moeda s002, 15/12). Aqui a troca fica como está e só as caixas de texto/marca
     d'água recebem a versão limpa (o resto do quadro não é tocado). */
  const realistic = !c.project.visualStyle || /realis|live|foto|photo|cinem/i.test(String(c.project.visualStyle));
  if (sp['storyboardClean'] !== false && realistic && sp['storyboardCleanFull'] !== true) {
    /* quadro NOVO (pela descrição ou ControlNet): as caixas de texto são as do ORIGINAL — o delogo borrava o Lucas, o globo e o casaco onde
       a legenda do original estava (ep2 s22–s27, 29/12); o texto de verdade do quadro novo fica com a conferência final */
    if (textBoxes.length && ctrlDone) c.log('storyboard do original: quadro novo — as caixas de texto do original não se aplicam (sem delogo); a conferência final olha o texto');
    else if (textBoxes.length) try {
      /* delogo do ffmpeg: preenche a caixa com os pixels em volta — sem IA, sem mudar luz nem deslocar o quadro
         (o remendo pelo Qwen saía mais claro e desalinhado) */
      const dims = await ff.run(c.settings.ffprobe, ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', cur], c.signal).then((r) => r.stdout.trim().split(',').map(Number));
      const W = dims[0] || 1280, H = dims[1] || 720;
      const vf = textBoxes.map((bx) => delogoRect(bx, W, H)).filter(Boolean).map((r) => `delogo=x=${r!.x}:y=${r!.y}:w=${r!.w}:h=${r!.h}`).join(',');
      if (vf) {
        const dest = path.join(dir, 'kf-sem-texto.png');
        await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', cur, '-vf', vf, '-frames:v', '1', dest], c.signal);
        cur = dest;
        c.log(`storyboard do original: ${textBoxes.length} texto(s)/marca(s) apagado(s) só no lugar delas; o resto do quadro é a troca, sem reprocessar (live-action)`);
      }
    } catch (e) { if (c.signal.aborted) throw e; c.log(`storyboard do original: remoção do texto falhou (${(e as Error).message.slice(0, 160)}) — segue com o quadro trocado`); }
    else c.log('storyboard do original: sem texto no quadro — fica a troca como está (live-action, sem reprocessar)');
  } else if (sp['storyboardClean'] !== false && c.project.localGpu !== false) {
    try {
      const set = await remakeSetChange(c, local);
      const pick = (role: string) => refs.pictures.map((p, i) => ({ p, f: refs.files[i] })).filter((x) => x.p.role === role && x.f && fs.existsSync(x.f));
      const loc = set.strength !== 'none' && sp['storyboardLocationSheet'] !== false ? pick('location')[0] : undefined;
      const props = sp['storyboardPropSheets'] !== false ? pick('prop').slice(0, 3) : [];
      if (loc || props.length) c.log(`storyboard do original: folhas no quadro-chave — ${[loc ? `local "${loc.p.name}"` : '', ...props.map((x) => `objeto "${x.p.name}"`)].filter(Boolean).join(', ')}`);
      const ed = await comfyQwenEdit(c, o, cur, storyboardCleanPrompt(set, { location: loc?.p.name, props: props.map((x) => x.p.name) }), path.join(dir, 'kf-limpo.png'),
        [...(loc ? [loc.f!] : []), ...props.map((x) => x.f!)]);
      if (ed) { cur = ed; c.log(`storyboard do original: legendas/marcas removidas, ambiente ${set.strength === 'strong' ? 'redesenhado (forte, pelo pedido do projeto)' : set.strength === 'none' ? 'mantido (pedido do projeto)' : 'mudado (leve)'}: ${set.set.slice(0, 90)}…`); }
    } catch (e) { if (c.signal.aborted) throw e; c.log(`storyboard do original: limpeza/ambiente falhou (${(e as Error).message.slice(0, 160)}) — segue com o quadro trocado`); }
  }
  /* CONFERÊNCIA FINAL DO TEXTO: a legenda do original passava sem ser achada (Knockout ep2 s02 'Surprise me', s04) e o delogo de
     caixa grande deixava listras de código de barras (s16) — o revisor olha o quadro PRONTO; sobrou letra ou mancha → o Qwen
     limpa o quadro inteiro (pessoas, câmera e luz iguais) e confere de novo uma vez (27/12) */
  /* QUEM VESTE O QUÊ: a troca do elenco pôs a loira (Vanessa) no terno vinho da Helena (Knockout ep2 microdrama s21/s26, 28/12) e o
     vídeo herdou o erro — o revisor confere cada pessoa do quadro com o retrato e o figurino dela; trocado → o Qwen corrige e confere de novo */
  if (sp['storyboardCastCheck'] !== false) {
    /* um retrato por NOME: folha + retrato do mesmo personagem repetiam o nome, o corte em 4 deixava a Vanessa fora da lista ("loira fora do
       elenco", ep2 s30) e a 2ª correção da mesma pessoa gravava por cima do próprio quadro de entrada (28/12) */
    const seen = new Set<string>();
    const ccast = refs.pictures.map((p, i) => ({ p, f: refs.files[i] })).filter((x) => x.p.role === 'character' && x.f && fs.existsSync(x.f) && !seen.has(upper(x.p.name)) && !!seen.add(upper(x.p.name))).slice(0, 5);
    let fixN = 0;
    /* correção POR PESSOA: o recorte de quem está errado é refeito com a roupa do look escrita no pedido; só a caixa dela volta */
    const fixOne = async (frame: string, name: string, fix: string): Promise<string | undefined> => {
      const i = cast.findIndex((x) => upper(x.p.name) === upper(name)); const bx = i >= 0 ? boxes[i] : undefined;
      /* sem GPU local: o Nano Banana refaz o quadro inteiro com o quadro + a folha da pessoa (sem recorte) */
      if (c.project.localGpu === false) {
        const sheet = ccast.find((x) => upper(x.p.name) === upper(name))?.f; if (!sheet) return undefined;
        const g = lookGarments(look(name)); const k = ++fixN;
        return guruImageFrame(c, frame, `Edit image 1, a frame of a live-action film: ${fix}. ${name} is exactly the person from image 2: the same face, hair and ${g ? `clothes: ${g}` : 'clothes of image 2'}. Every other person, the framing, poses, lighting and background stay EXACTLY as in image 1. Each person appears only once; nobody is added. No text.`, path.join(dir, `fix-nano-${k}.png`), [frame, sheet], 'correção do elenco');
      }
      if (!bx || !realisticKf) return undefined;
      const d = await ff.run(c.settings.ffprobe, ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', frame], c.signal).then((x) => x.stdout.trim().split(',').map(Number));
      const W = d[0] || 1280, H = d[1] || 720, r = cropRect(bx, W, H, 0.35);
      const k = ++fixN, crop = path.join(dir, `fix-${i + 1}-${k}-recorte.png`);
      await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', frame, '-vf', `crop=${r.w}:${r.h}:${r.x}:${r.y}`, crop], c.signal);
      const g = lookGarments(look(name));
      const pr = `Edit <Picture 1>, a frame of a live-action film: ${fix}. ${map?.[i] ?? 'That person'} is exactly the person from <Picture 2> (${name}): the same face, hair and ${g ? `clothes: ${g}` : 'clothes of <Picture 2>'}. Keep EXACTLY the same framing, body pose, gaze, lighting and background; no new people, nobody appears twice. Photorealistic film still.`;
      const raw = await comfyH3ImageEdit(c, o, crop, pr, path.join(dir, `fix-${i + 1}-${k}-troca.png`), [cast[i]!.f!], ((projectSeed(c.project, c.settings) || 4243) + 3 * 7919) % 2147483647);
      if (!raw) return undefined;
      return pasteTight(c, frame, raw, r, bx, W, H, path.join(dir, `fix-${i + 1}-${k}.png`));
    };
    if (ccast.length) cur = await storyboardCastCheck(c, o, cur, dir, ccast.map((x) => ({ name: x.p.name, file: x.f!, look: c.project.characters?.find((pc) => pc.name.toLowerCase() === String(x.p.name).toLowerCase())?.look ?? '' })), fixOne, ctrlDone ? layoutDesc : '');
  }
  if (sp['storyboardTextCheck'] !== false) cur = await storyboardTextCheck(c, o, cur, dir);
  fs.copyFileSync(cur, out); fs.writeFileSync(meta, sig + h3sig);
  return out;
}
/** Índices cuja caixa repete (IoU >= 0,6) a de um índice anterior: o revisor pôs dois do elenco na mesma pessoa. Função pura. */
export function sameTargetDrops(boxes: Array<number[] | undefined | null>): number[] {
  const iou = (a: number[], b: number[]) => { const w = Math.max(0, Math.min(a[2]!, b[2]!) - Math.max(a[0]!, b[0]!)), h = Math.max(0, Math.min(a[3]!, b[3]!) - Math.max(a[1]!, b[1]!)); const u = (a[2]! - a[0]!) * (a[3]! - a[1]!) + (b[2]! - b[0]!) * (b[3]! - b[1]!) - w * h; return u > 0 ? (w * h) / u : 0; };
  const out: number[] = [];
  boxes.forEach((b, i) => { if (b && b.length >= 4 && boxes.slice(0, i).some((a, j) => a && a.length >= 4 && !out.includes(j) && iou(a, b) >= 0.6)) out.push(i); });
  return out;
}
/** O objeto do original está QUEBRADO/aberto/derramado ("the shattered snow globe…")? A troca pela folha (globo inteiro) desfazia o
 *  estrago da história (Knockout ep2 s30, 28/12): o pedido manda o objeto novo ficar no MESMO estado. Função pura. */
export function objectStateNote(target: string): string {
  const m = /\b(shattered|broken|smashed|cracked|crushed|torn|ripped|burnt|burned|spilled|spilt|melted|open(?:ed)?|bent|dented|in pieces|destroyed)\b/i.exec(target);
  return m ? `The new object is in exactly the same state as in <Picture 1>: ${m[1]!.toLowerCase()} (e.g. glass shards, pieces and debris on the floor stay), NOT intact. ` : '';
}
/** Nomes do elenco citados num texto livre do revisor (palavra inteira, sem caixa). Função pura. */
export function castNamedIn(text: string, names: string[]): string[] {
  const t = text.toUpperCase();
  return [...new Set(names.map((n) => n.trim().toUpperCase()).filter((n) => n && new RegExp(`(^|[^A-ZÀ-Ü])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^A-ZÀ-Ü]|$)`).test(t)))];
}
/** O quadro pronto ainda tem letra, legenda, marca d'água ou remendo listrado? Sim → edição de limpeza pelo Qwen (Wan2GP, ou ComfyUI)
 *  e nova conferência. Devolve o quadro a usar (o mesmo se estiver limpo ou se a limpeza falhar). */
export async function storyboardTextCheck(c: ExecContext, o: ExecutorOptions, cur: string, dir: string): Promise<string> {
  const ask = async (img: string): Promise<boolean | undefined> => {
    const local = path.join(dir, 'confere-texto' + path.extname(img)); fs.copyFileSync(img, local);
    const ans = await askProjectHarness(c, 'Look at image 1, a film still. Is there ANY visible written text in it: a caption or subtitle, letters or words, a watermark or logo, a number overlay — or a smeared, streaked or barcode-like rectangular patch where text was erased? Signs or labels that are naturally part of the set do not count only if they are unreadable. Answer ONLY JSON: {"text":true|false,"what":"short"}', [local], dir).catch(() => '');
    const m = /"text"\s*:\s*(true|false)/i.exec(ans);
    if (m) c.log(`storyboard: conferência de texto — ${m[1] === 'true' ? `tem texto/mancha (${(/"what"\s*:\s*"([^"]*)/.exec(ans)?.[1] ?? '').slice(0, 80)})` : 'limpo'}`);
    return m ? m[1] === 'true' : undefined;
  };
  if (!(await ask(cur))) return cur;
  const prompt = 'Edit <Picture 1>: remove every caption, subtitle, written word, letter, number, watermark and logo, and any smeared, streaked or barcode-like patch; repaint those areas naturally with what is behind them. No text anywhere. Keep everything else exactly the same: every person, face, hair, clothes, pose, expression and position, the objects they hold, the camera angle, framing, lighting, colors and grain.';
  const dest = path.join(dir, 'kf-sem-texto-qwen.png');
  let ed: string | undefined;
  try { ed = c.project.localGpu === false ? await guruImageFrame(c, cur, prompt.replace('<Picture 1>', 'image 1'), dest.replace('-qwen', '-nano'), [cur], 'limpeza do texto') : frameImageModel(c) === 'qwen21' ? await wan2gpH3ImageEdit(c, o, cur, prompt, dest, [], 4242) : await comfyQwenEdit(c, o, cur, prompt.replace('<Picture 1>', '<image1>'), dest, []); }
  catch (e) { if (c.signal.aborted) throw e; c.log(`storyboard: limpeza do texto pelo Qwen falhou (${(e as Error).message.slice(0, 140)}) — fica o quadro como está`); return cur; }
  if (!ed || !fs.existsSync(ed)) return cur;
  const still = await ask(ed);
  c.log(still ? 'storyboard: o texto continuou depois da limpeza — fica a versão limpa mesmo assim' : 'storyboard: texto/mancha removido pelo Qwen no quadro inteiro');
  return ed;
}
/** Confere no quadro pronto se cada personagem está com o próprio rosto, cabelo e figurino (sem troca entre eles, sem gente
 *  duplicada, escala certa); se não, pede ao Qwen a correção que o revisor descreveu, com os retratos, e confere de novo uma vez. */
export async function storyboardCastCheck(c: ExecContext, o: ExecutorOptions, cur: string, dir: string, cast: Array<{ name: string; file: string; look: string }>,
  fixOne?: (frame: string, name: string, fix: string) => Promise<string | undefined>, layout = ''): Promise<string> {
  /* QUEM ESTÁ ONDE: sem o plano, a conferência via "a morena com o casaco da Vanessa" e corrigia a ROUPA — a Helena tomava o lugar e a
     fala da Vanessa (ep2 s22/s26/s27, 29/12). Com o plano, a posição e a ação dizem quem a pessoa tem de ser; o rosto errado é que muda */
  const where = layout ? `\nThe shot as written (positions, actions, who speaks and who holds what): ${layout.slice(0, 1400)}\nThe POSITION and ACTION in this text decide who each person must be: a person standing where the text puts a cast member, or doing that member's action (speaking, shouting, holding the object), MUST have that member's face and hair. If that person has another cast member's face or hair, that is a failure even if the outfit matches; then the fix must give that person the right member's face and hair (and outfit), never change the outfit to match the wrong face, and "wrong" lists the cast member who must be in that place.` : '';
  const list = cast.map((x, i) => `image ${i + 2} = ${x.name}: ${x.look.slice(0, 260)}`).join('\n');
  const ask = async (img: string): Promise<{ ok?: boolean; fix: string; why: string; wrong: string[] }> => {
    const local = path.join(dir, 'confere-elenco' + path.extname(img)); fs.copyFileSync(img, local);
    const ans = await askProjectHarnessJson(c, `Image 1 is a film still. The other images are the cast portraits:\n${list}\n${where}\nCheck image 1: does every visible person match ONE cast member with that member's own face, hair color and outfit, in the place the text gives them? Fail if two people swapped outfits or hair (e.g. the blonde wears the brunette's suit), a cast member appears twice, or a person is wildly out of scale (giant or miniature). Ignore camera angle and pose. Answer ONLY JSON: {"ok":true|false,"why":"short","fix":"one English edit instruction that fixes it, naming people by hair and position, e.g. 'the blonde woman on the left must wear the long dark green coat instead of the burgundy suit'","wrong":["cast names that are wrong"]}`, [local, ...cast.map((x) => x.file)], dir).catch(() => '');
    const m = /"ok"\s*:\s*(true|false)/i.exec(ans);
    const why = (/"why"\s*:\s*"([^"]*)/.exec(ans)?.[1] ?? '').slice(0, 120), fix = /"fix"\s*:\s*"([^"]*)/.exec(ans)?.[1] ?? '';
    if (m) c.log(`storyboard: conferência do elenco — ${m[1] === 'true' ? 'cada um com o próprio rosto e figurino' : `problema (${why})`}`);
    const wrong = [...(/"wrong"\s*:\s*\[([^\]]*)\]/.exec(ans)?.[1] ?? '').matchAll(/"([^"]+)"/g)].map((x) => x[1]!.trim().toUpperCase());
    return { ok: m ? m[1] === 'true' : undefined, fix, why: /"why"\s*:\s*"([^"]*)/.exec(ans)?.[1] ?? '', wrong };
  };
  const r = await ask(cur);
  if (r.ok !== false || !r.fix) return cur;
  /* POR PESSOA: refaz só quem está errado, no recorte dela, com a roupa escrita no pedido — a correção do quadro inteiro com os 4
     retratos duplicava gente (ep2 s26/s30, 28/12). Não passou na nova conferência → fica o quadro de antes (nunca um pior) */
  if (fixOne) {
    /* "wrong" vazio, mas o motivo cita o nome ("Lucas on the bottom left wears a dark grey shirt…") → quem é citado é refeito */
    const named = r.wrong.length ? r.wrong : castNamedIn(`${r.why} ${r.fix}`, cast.map((x) => x.name));
    const who = cast.filter((x, i) => named.includes(x.name.trim().toUpperCase()) && cast.findIndex((y) => y.name.trim().toUpperCase() === x.name.trim().toUpperCase()) === i);
    if (!who.length) { c.log('storyboard: conferência do elenco — o revisor não disse quem está errado; fica o quadro como está'); return cur; }
    let fixed = cur;
    for (const x of who) { const g = await fixOne(fixed, x.name, r.fix).catch((e) => { if (c.signal.aborted) throw e; c.log(`storyboard: refazer ${x.name} falhou (${(e as Error).message.slice(-200)})`); return undefined; }); if (g) fixed = g; }
    if (fixed === cur) return cur;
    const again = await ask(fixed);
    if (again.ok === false) { c.log(`storyboard: ${who.map((x) => x.name).join(', ')} refeito(s) e ainda errado(s) — fica o quadro de antes`); return cur; }
    c.log(`storyboard: elenco corrigido — ${who.map((x) => x.name).join(', ')} refeito(s) no recorte`);
    return fixed;
  }
  const refsN = cast.map((x, i) => `<Picture ${i + 2}> is ${x.name}`).join('; ');
  const prompt = `Edit <Picture 1>: ${r.fix}. ${refsN}; each person keeps their own face, hair and outfit exactly as in their picture. Keep everything else exactly the same: the place, camera angle, framing, poses, objects, lighting, colors and grain. No text.`;
  const dest = path.join(dir, 'kf-elenco-qwen.png');
  let ed: string | undefined;
  try { ed = c.project.localGpu === false ? await guruImageFrame(c, cur, prompt.replace(/<Picture (\d+)>/g, 'image $1'), dest.replace('-qwen', '-nano'), [cur, ...cast.map((x) => x.file)], 'correção do elenco') : frameImageModel(c) === 'qwen21' ? await wan2gpH3ImageEdit(c, o, cur, prompt, dest, cast.map((x) => x.file), 4243) : await comfyQwenEdit(c, o, cur, prompt.replace(/<Picture (\d+)>/g, '<image$1>'), dest, cast.map((x) => x.file)); }
  catch (e) { if (c.signal.aborted) throw e; c.log(`storyboard: correção do elenco pelo Qwen falhou (${(e as Error).message.slice(0, 140)}) — fica o quadro como está`); return cur; }
  if (!ed || !fs.existsSync(ed)) return cur;
  const again = await ask(ed);
  c.log(again.ok === false ? 'storyboard: o elenco continuou trocado depois da correção — fica a versão corrigida mesmo assim' : 'storyboard: elenco corrigido pelo Qwen');
  return ed;
}
/** Pedido de vídeo que parte de um 1º quadro: tira do texto as peças de roupa do figurino ("in an oatmeal cable-knit sweater") e troca a
 *  frase do guarda-roupa por "a roupa do quadro inicial, sem mudar". Função pura. */
export function framesWardrobe(prompt: string, wardrobe: string, looks: string[] = []): string {
  const GARMENT = /\b(sweater|turtleneck|jeans|blazer|coat|jacket|dress|shirt|blouse|skirt|trousers|pants|hoodie|cardigan|vest|suit|socks|sneakers|boots|shoes|heels|scarf|hat|cap|gloves|t-shirt|tee|jumper|overalls|uniform|robe|apron|tie|necklace|earrings|belt|leggings|shorts|pajamas)\b/i;
  const items = new Set<string>();
  for (const part of wardrobe.split(/[;.]/)) { const m = /\bwears?\s+(.+)/i.exec(part); if (m) m[1]!.split(/,|\band\b/).forEach((x) => { const t = x.trim(); if (t.length > 3 && GARMENT.test(t)) items.add(t); }); }
  for (const l of looks) l.split(',').forEach((x) => { const t = x.trim().replace(/\.$/, ''); if (t.length > 3 && GARMENT.test(t) && !/\b(eyes|hair|skin|face|years?)\b/i.test(t)) items.add(t); });
  let out = prompt.replace(/Wardrobe and colors stay exactly the same in every shot:[^.]*\./i, 'Wardrobe: everyone wears exactly the clothes shown in the start frame, unchanged for the whole clip; no garment changes.');
  const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const it of [...items].sort((a, b) => b.length - a.length)) out = out.replace(new RegExp(`(?:,\\s*|\\s+)?(?:\\b(?:in|wearing|wears|with)\\s+(?:an?|the|her|his|their)\\s+)?${esc(it)}`, 'gi'), '');
  return out.replace(/\s+,/g, ',').replace(/ {2,}/g, ' ');
}
export function cloneSwapPairs(script: string): Array<{ sai: string; entra?: string }> {
  const sai = [...script.matchAll(/^SAI(?:\s*(\d+))?\s*:\s*(.+)$/gim)].map((m) => ({ n: Number(m[1] ?? 1), v: m[2]!.trim() }));
  const ent = [...script.matchAll(/^ENTRA(?:\s*(\d+))?\s*:\s*(.+)$/gim)].map((m) => ({ n: Number(m[1] ?? 1), v: m[2]!.trim() }));
  return sai.sort((x, y) => x.n - y.n).map((s) => ({ sai: s.v, entra: ent.find((e) => e.n === s.n)?.v }));
}
const guruLocks = new Map<string, { active: number; waiting: Array<() => void> }>();
/** Cena do remix com CORTE (2+ planos) e 1º e último quadro: um clipe por plano — o 1º plano sai do 1º quadro, o 2º do último
 *  quadro —, cada um cortado no tempo do plano e juntos com corte seco. Com os dois quadros num clipe só o H3 inventava o corte
 *  e duplicava a Vanessa (Knockout ep2 s26, 28/12). Devolve os planos ou undefined quando a cena não se divide. Função pura. */
export function guruShotParts(scene: Pick<Scene, 'shots' | 'durationSec' | 'firstFrame' | 'lastFrame'>): Array<{ first: string; start: number; dur: number; shots: NonNullable<Scene['shots']> }> | undefined {
  const sh = scene.shots ?? [], dur = Number(scene.durationSec) || 0;
  if (sh.length < 2 || !scene.firstFrame || !scene.lastFrame || !(dur > 0)) return undefined;
  const cut = Number(sh[1]!.t);
  if (!(cut >= 0.5) || !(dur - cut >= 0.5)) return undefined;
  return [
    { first: scene.firstFrame, start: 0, dur: cut, shots: [sh[0]!] },
    { first: scene.lastFrame, start: cut, dur: dur - cut, shots: sh.slice(1).map((x) => ({ ...x, t: Math.max(0, Number(x.t ?? cut) - cut) })) },
  ];
}
/**
 * FALA DO CLIPE DO GURU (MiniMax H3): a voz do clipe vira a narração da cena (.from-video — a montagem não corta a fala no
 * tempo do plano original) e é conferida pela transcrição × roteiro. Fala errada, cortada, ausente ou com a descrição da voz
 * lida em voz alta → 1 nova tomada; fica a melhor. Sem isto o ep2 saiu com "voz infantil clara e aguda" no lugar da fala (s06)
 * e frases decepadas no tempo do original (s01, s07, s08…).
 */
async function guruSpeechPass(c: ExecContext, scene: Scene, dest: string, regen: () => Promise<void>): Promise<void> {
  if (!scene.narration?.trim() || !c.sceneDir) return;
  const raw = () => { try { return fs.readFileSync(`${wordsPath(c.sceneDir!)}.raw.txt`, 'utf8'); } catch { return undefined; } };
  const listen = async () => { fs.rmSync(`${wordsPath(c.sceneDir!)}.raw.txt`, { force: true }); await keepVideoSpeech(c, dest, guruToolsDir); const h = raw(); return h === undefined ? undefined : { h, ...speechScore(h, scene.narration!) }; };
  const first = await listen();
  if (!first) { c.log(`Guru Studio: cena ${scene.id} — fala não conferida (sem transcrição)`); return; }
  if (first.score >= 0.8) { c.log(`Guru Studio: cena ${scene.id} — fala conferida (${Math.round(first.score * 100)}%)`); return; }
  c.log(`Guru Studio: cena ${scene.id} — fala ${first.why || 'diferente do roteiro'} (${Math.round(first.score * 100)}%: "${first.h.slice(0, 90)}") — nova tomada`);
  const dir = path.join(c.sceneDir, '.takes'); fs.mkdirSync(dir, { recursive: true });
  const files = [dest, path.join(c.sceneDir, 'audio', 'narration.wav'), wordsPath(c.sceneDir), path.join(c.sceneDir, 'audio', '.from-video')];
  const bak = (f: string) => path.join(dir, `fala1-${path.basename(f)}`);
  for (const f of files) { try { if (fs.existsSync(f)) fs.copyFileSync(f, bak(f)); else fs.rmSync(bak(f), { force: true }); } catch { /* opcional */ } }
  const restore = () => { for (const f of files) { try { if (fs.existsSync(bak(f))) fs.copyFileSync(bak(f), f); else fs.rmSync(f, { force: true }); } catch { /* opcional */ } } };
  try {
    await regen();
    const again = await listen();
    if (again && again.score > first.score) c.log(`Guru Studio: cena ${scene.id} — tomada 2 com a fala melhor (${Math.round(again.score * 100)}% contra ${Math.round(first.score * 100)}%)`);
    else { restore(); c.log(`Guru Studio: cena ${scene.id} — tomada 2 não melhorou a fala${again ? ` (${Math.round(again.score * 100)}%)` : ''} — fica a 1ª`); }
    if (Math.max(first.score, again?.score ?? 0) < 0.8) c.log(`⚠ Guru Studio: cena ${scene.id} ficou com a fala imperfeita — confira na revisão`);
  } catch (e) {
    if (c.signal.aborted) throw e;
    restore(); c.log(`Guru Studio: nova tomada da fala falhou (${(e as Error).message.slice(0, 120)}) — fica a 1ª`);
  }
}

async function guruSplitShots(c: ExecContext, parts: NonNullable<ReturnType<typeof guruShotParts>>): Promise<ExecResult> {
  const scene = c.scene!, dest = primaryFile('video', c);
  const make = async (): Promise<void> => {
    const segs: string[] = [];
    for (const [n, pt] of parts.entries()) {
      const sd = path.join(c.sceneDir!, 'planos', `p${n + 1}`); fs.mkdirSync(path.join(sd, 'clips'), { recursive: true });
      const sub = { ...scene, firstFrame: pt.first, lastFrame: undefined, shots: pt.shots, durationSec: Math.max(5, Math.ceil(pt.dur)) } as Scene;
      c.log(`Guru Studio: plano ${n + 1}/${parts.length} da cena (${pt.dur.toFixed(1)} s) a partir do ${n === 0 ? '1º' : 'último'} quadro`);
      const r = await guruExec({ ...c, scene: sub, sceneDir: sd, step: { ...c.step, params: { ...(c.step.params ?? {}), _guruPart: n + 1 } } } as ExecContext);
      const got = r.files[0]; if (!got || !fs.existsSync(got)) throw new Error(`Guru Studio: o plano ${n + 1} da cena não saiu`);
      const cut = path.join(sd, 'plano.mp4');
      /* plano COM FALA vai inteiro: cortado no tempo do original a fala ficava pela metade (ep2 s26 "Devolve o globo…", s30) */
      const talks = pt.shots.some((x) => !!x.line);
      const keepSec = talks ? Math.max(pt.dur, await ff.duration(c.settings.ffprobe, got).catch(() => pt.dur)) : pt.dur;
      await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', got, '-t', keepSec.toFixed(3), '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', '24', '-c:a', 'aac', '-ar', '48000', '-ac', '2', cut], c.signal);
      segs.push(cut);
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    await ff.concat(c.settings.ffmpeg, segs, dest, c.signal);
    c.log(`Guru Studio: cena com corte em ${parts.length} clipes (um por plano), juntos com corte seco`);
  };
  await make();
  await remixFidelityPass(c, scene, dest, async () => { await make(); });
  await guruSpeechPass(c, scene, dest, make);
  return { files: [dest] };
}
async function guruExec(c: ExecContext): Promise<ExecResult> {
  const b = c.binding as FlowBinding;
  const k = c.step.kind;
  { const pr = (c.step.params ?? {}) as Record<string, unknown>;
    const parts = k === 'video' && c.scene && c.sceneDir && !pr['_guruPart'] && pr['guruSplitShots'] !== false && /remix/i.test(c.project.skillId ?? '') ? guruShotParts(c.scene) : undefined;
    if (parts) return guruSplitShots(c, parts); }
  if (k !== 'video' && k !== 'image' && k !== 'thumbnail') throw new Error(`o Guru Studio gera imagem ou vídeo (etapa "${k}" não suportada)`);
  if (k === 'video' && !c.scene) throw new Error('o Guru Studio gera o vídeo das cenas (etapa de vídeo)');
  const acc = flowAccount(c.settings, c.project.flowAccount || b.account);
  /* vez na conta: GURU_SLOTS pedidos ao mesmo tempo (um gerando + um na fila do Guru) — antes uma corrente de um por vez */
  const sem = guruLocks.get(acc.id) ?? { active: 0, waiting: [] as Array<() => void> };
  guruLocks.set(acc.id, sem);
  /* a vaga passa direto para quem espera (ninguém fura a fila) */
  if (sem.active >= GURU_SLOTS) await new Promise<void>((r) => sem.waiting.push(r)); else sem.active++;
  let freed = false;
  const release = () => { if (freed) return; freed = true; const next = sem.waiting.shift(); if (next) next(); else sem.active--; };
  try {
    /* IMAGEM (cena ou thumbnail): o prompt visual da cena e os retratos de quem aparece, como no Google Flow */
    if (k !== 'video') {
      const prompt = guruPrompt(k === 'thumbnail' ? thumbnailPrompt(c) : visualPrompt(c));
      const imgs = c.scene ? charactersInScene(c.projectDir, c.scene, 4).map((ch) => characterPhoto(c.project, c.projectDir, ch.name) ?? portraitFile(c.projectDir, ch.name)).filter((f): f is string => !!f && fs.existsSync(f)) : [];
      saveScenePrompt(c, prompt, `Guru Studio ${b.model || GURU_IMAGE_DEFAULT}`);
      const port = await ensureFlowBrowser(c.settings, acc.id, c.log, { headless: !c.settings.automations?.showGuruBrowser });
      const relogin = isHeadlessBrowser(acc.id) ? () => withVisibleBrowser(c.settings, acc.id, 'about:blank', c.log, (p) => guruLoginAt(p, c.log, c.signal)) : undefined;
      const dest = primaryFile(k, c);
      await guruGenerate({ port, prompt, images: imgs, aspect: c.project.aspect ?? '16:9', media: 'image', modelId: b.model, dest, log: c.log, signal: c.signal, relogin });
      return { files: [dest] };
    }
    const scene = c.scene!;
    /* duração: a da etapa, senão a da cena (antes sempre 10 s — a cena de 6 s vinha com 4 s sobrando) */
    /* 5 a 10 s por clipe (pedido do usuário); o modelo arredonda para cima, dentro do que aceita */
    const wantSec = Math.min(10, Math.max(5, b.seconds ?? (Math.round(Number(scene.durationSec) || 0) || 10)));
    const vKey = b.model ?? GURU_VIDEO_DEFAULT, vPage = GURU_AUDIO_VIDEO.find((x) => x.id === vKey);
    /* modelo pela chave de GURU_MODELS ou pelo id da página (hailuo-03): durações da ficha dele */
    const seconds = guruSeconds(wantSec, GURU_MODELS[vKey] ?? (vPage?.durations?.length ? { id: vKey, byte: vKey, name: vPage.name, durations: vPage.durations } : GURU_MODELS['seedance-2-5']!));
    let prompt: string; let images: string[] = [];
    /* texto sem o mapa "<Picture N> é …" (modo quadros ou só texto: as imagens não são as referências) */
    let promptNoPics: string | undefined;
    let wardrobeTxt = '';
    if (scene.shots?.length) {
      const body = nameTheBody(c.project, c.projectDir, scene);
      if (body) { scene.shots = body.shots; c.log(`o corpo da cena é ${body.name} (cenas vizinhas)`); }
      const refs = ref2vPictures(c.settings, c.project, c.projectDir, scene);
      wardrobeTxt = refs.wardrobe ?? '';
      const n = Math.min(refs.files.length, GURU_MAX_REFS);
      for (const [i, f0] of refs.files.slice(0, n).entries()) {
        images.push(refs.pictures[i]?.role === 'character' && !/--(?:folha(?:--frente|--costas)?|rosto)\.png$/i.test(f0) ? await singleViewOf(c.settings.ffmpeg, f0, path.join(c.projectDir, 'cache', 'ref-vista-unica'), c.log) : f0);
      }
      prompt = buildRef2vPrompt({ durationSec: seconds, shots: talkShots(c.project, scene.id, scene.shots), style: storyStyle(c.project, { video: true }), setting: sceneSettingText(c.project as never, scene), wardrobe: refs.wardrobe, ages: refs.ages,
        soundscape: scene.soundscape, music: 'N/A', language: c.project.language, pictures: refs.pictures.slice(0, n), voices: [], identities: refs.identities });
      promptNoPics = buildRef2vPrompt({ durationSec: seconds, shots: talkShots(c.project, scene.id, scene.shots), style: storyStyle(c.project, { video: true }), setting: sceneSettingText(c.project as never, scene), wardrobe: refs.wardrobe, ages: refs.ages,
        soundscape: scene.soundscape, music: 'N/A', language: c.project.language, pictures: [], voices: [], identities: refs.identities });
      c.log(`Guru Studio: ${scene.shots.length} plano(s), ${n} referência(s) (${refs.pictures.slice(0, n).map((p) => p.role === 'panel' ? 'painel' : p.name).join(', ') || 'nenhuma'})`);
    } else {
      prompt = visualPrompt(c);
      images = charactersInScene(c.projectDir, scene, 4).map((ch) => characterPhoto(c.project, c.projectDir, ch.name) ?? portraitFile(c.projectDir, ch.name)).filter((f): f is string => !!f && fs.existsSync(f));
    }
    /* CENA COM 1º QUADRO: a roupa é a do quadro. O texto do figurino (suéter) contra o quadro (blazer) fazia o H3 trocar a roupa
       no meio do clipe (Knockout ep2 s02/s04, 27/12) — as peças saem do texto e o pedido manda manter as do quadro */
    const firstAbs = scene.firstFrame ? (path.isAbsolute(scene.firstFrame) ? scene.firstFrame : path.join(c.projectDir, scene.firstFrame)) : '';
    if (firstAbs && fs.existsSync(firstAbs) && wardrobeTxt) {
      const looks = (c.project.characters ?? []).map((x) => String(x.look ?? ''));
      prompt = framesWardrobe(prompt, wardrobeTxt, looks);
      if (promptNoPics) promptNoPics = framesWardrobe(promptNoPics, wardrobeTxt, looks);
      c.log('Guru Studio: roupa pelo 1º quadro (as peças do figurino saem do texto do pedido)');
    }
    const sent = guruPrompt(prompt);
    if (sent.length < prompt.replace(/\s+/g, ' ').trim().length) c.log(`Guru Studio: prompt de ${prompt.length} caracteres cortado em ${sent.length} (limite ${GURU_MAX_PROMPT})`);
    saveScenePrompt(c, sent, `Guru Studio ${GURU_MODELS[b.model ?? GURU_VIDEO_DEFAULT]?.name ?? GURU_AUDIO_VIDEO.find((x) => x.id === (b.model ?? GURU_VIDEO_DEFAULT))?.name ?? b.model ?? GURU_VIDEO_DEFAULT}`);
    const port = await ensureFlowBrowser(c.settings, acc.id, c.log, { headless: !c.settings.automations?.showGuruBrowser });
    const relogin = isHeadlessBrowser(acc.id) ? () => withVisibleBrowser(c.settings, acc.id, 'about:blank', c.log, (p) => guruLoginAt(p, c.log, c.signal)) : undefined;
    const dest = primaryFile('video', c);
    /* o modelo pedido falhou → os OUTROS modelos de vídeo com áudio/fala que a página oferece; todos falharam → o erro sobe
       e a etapa segue para a reserva (MiniMax H3 Taomate no ComfyUI) só nesta cena */
    const preferred = GURU_MODELS[vKey]?.id ?? vKey;
    /* ordem: o pedido (se não anda falhando), quem gerou por último, os de referência de personagem e os de só texto, todos com áudio */
    /* o que a cena tem: 1º/último quadro (storyboard ou escolhido), retratos (referências) e a imagem da cena */
    const abs = (f?: string) => (f ? (path.isAbsolute(f) ? f : path.join(c.projectDir, f)) : '');
    const first = abs(scene.firstFrame), last = abs(scene.lastFrame), still = path.join(c.sceneDir ?? path.join(c.projectDir, 'scenes', scene.id), 'frames', 'frame.png');
    const have: GuruInputs = { first: first && fs.existsSync(first) ? first : undefined, last: last && fs.existsSync(last) ? last : undefined, refs: images, frame: fs.existsSync(still) ? still : undefined };
    const want = guruWants(have);
    const page = await guruPageModels(port).catch(() => [] as GuruPageModel[]);
    const all = guruVideoCandidates(page, preferred, guruHealth, Date.now(), want, !!have.last);
    const order = b.onlyModel ? all.filter((m) => m.id === preferred) : all;
    c.log(`Guru Studio: a cena vai com ${want === 'frames' ? (have.last ? '1º e último quadro' : '1º quadro') : want === 'elements' ? `${images.length} referência(s)` : 'só o texto'}`);
    if (order[0]?.id !== preferred) c.log(`Guru Studio: ${preferred} falhou seguidamente nas últimas cenas — começando por ${order[0]?.name ?? order[0]?.id}`);
    let lastErr: Error | undefined;
    const accountRetries = new Map<string, number>();
    for (let i = 0; i < order.length; i++) {
      const m = order[i]!;
      const id = m.id;
      try {
        const spec = page.find((x) => x.id === id) ?? GURU_AUDIO_VIDEO.find((x) => x.id === id) ?? m;
        /* Hailuo H3 (3 referências): 1º quadro feito no Google Flow com os retratos, e o vídeo sai dele (Início/Fim); Flow falhou → referências */
        let haveM = have;
        if (guruNeedsFlowFrame(id, have)) {
          const f = await guruFlowFrame(c, acc.id, port, scene).catch((err: Error) => { if (c.signal.aborted) throw err; c.log(`Guru Studio: quadro do Flow falhou (${err.message.slice(0, 140)}) — ${m.name} vai com até ${spec.maxRefs ?? 0} referência(s)`); return ''; });
          if (f) haveM = { ...have, first: f };
        }
        const plan = guruPlan(spec, haveM);
        if (i > 0 || plan.mode !== want) c.log(`Guru Studio: ${m.name} — ${plan.why}`);
        const mapped = plan.mode === 'elements' && plan.refs.every((r, k) => r === images[k]);
        const gen = (pr: string) => guruGenerate({ port, prompt: pr, images: plan.refs, frames: plan.first ? { first: plan.first, last: plan.last } : undefined, aspect: c.project.aspect ?? '16:9', seconds, model: b.model, modelId: id === preferred && GURU_MODELS[b.model ?? GURU_VIDEO_DEFAULT] ? undefined : id,
          /* modelo principal escolhido pelo id da página (ex.: akool-pixverse-v6): vai com a ficha dele, não a do Seedance */
          spec: id === preferred && GURU_MODELS[b.model ?? GURU_VIDEO_DEFAULT] ? undefined : { durations: m.durations, maxRefs: spec.maxRefs ?? 0, name: m.name }, dest, log: c.log, signal: c.signal, relogin });
        const basePrompt = mapped || !promptNoPics ? sent : guruPrompt(promptNoPics);
        await gen(basePrompt);
        /* clipe deitado ou mudo não entra na história: conta como falha deste modelo e passa ao próximo */
        const dim = (await ff.run(c.settings.ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0:s=x', dest], c.signal)).stdout.trim().split('x').map(Number);
        const defect = guruClipDefect(c.project.aspect, dim[0] ?? 0, dim[1] ?? 0, await ff.hasAudioStream(c.settings.ffprobe, dest, c.signal), scene.shots?.some((s) => !!s.line) ?? false);
        if (defect) { fs.rmSync(dest, { force: true }); throw new Error(`Guru Studio: ${m.name} entregou ${defect}`); }
        guruNote(id, true);
        /* REVISOR DE FIDELIDADE DO REMIX: câmera, enquadramento, posição, luz e energia contra o plano do original; desvio → refaz 1 vez */
        if (!(c.step.params as Record<string, unknown> | undefined)?.['_guruPart']) await remixFidelityPass(c, scene, dest, async (extra) => { await gen(guruPrompt(basePrompt + extra)); });
        if (!(c.step.params as Record<string, unknown> | undefined)?.['_guruPart']) await guruSpeechPass(c, scene, dest, async () => { await gen(basePrompt); });
        if (id !== preferred) c.log(`Guru Studio: cena gerada com ${m.name} (${m.provider ?? 'Guru Studio'}) — o modelo pedido falhou`);
        return { files: [dest] };
      } catch (e) {
        if (c.signal.aborted) throw e;
        lastErr = e as Error;
        /* login ou limite diário valem para todos os modelos: não adianta tentar outro */
        if (/não está logada|limite diário/i.test(lastErr.message)) break;
        /* erro da conta ou da rede (vez da conta, "Failed to fetch", demora): o MESMO modelo de novo (até 2 vezes), sem marcá-lo
           como ruim — trocar de modelo aqui fazia cenas saírem no PixVerse com outra cara */
        /* FORA DO AR no provedor (o Byte recusa o upload das referências, 'render is still going'): é o serviço do modelo, não a
           cena — espera o modelo pedido voltar (até ~2 h, de 5 em 5 min) em vez de cair no PixVerse com outra cara (parte 1, s19/s20) */
        const outage = id === preferred && guruProviderOutage(lastErr.message) && (b as { waitOutage?: boolean }).waitOutage !== false; /* waitOutage: false = cai logo no próximo modelo (rodando sem ninguém olhando) */
        if (guruAccountError(lastErr.message) && (accountRetries.get(id) ?? 0) < (outage ? GURU_OUTAGE_TRIES : 2)) {
          accountRetries.set(id, (accountRetries.get(id) ?? 0) + 1);
          const waitMs = outage && (accountRetries.get(id) ?? 0) > 2 ? 5 * 60_000 : 60_000;
          c.log(`Guru Studio: ${m.name} — ${outage ? 'o serviço do modelo está falhando' : 'problema da conta/rede'} (${lastErr.message.slice(0, 120)}); tentando de novo no mesmo modelo em ${waitMs / 60_000} min${outage ? ` (${accountRetries.get(id)}/${GURU_OUTAGE_TRIES})` : ''}`);
          await new Promise<void>((res, rej) => { const t = setTimeout(res, waitMs); c.signal.addEventListener('abort', () => { clearTimeout(t); rej(new Error('cancelado')); }, { once: true }); });
          i--; continue;
        }
        guruNote(id, false);
        const next = order[i + 1];
        c.log(`Guru Studio: ${m.name} falhou (${lastErr.message.slice(0, 160)})${next ? ` — tentando ${next.name} (${next.provider ?? 'Guru Studio'}, vídeo com áudio)` : ' — nenhum outro modelo com áudio disponível'}`);
      }
    }
    throw lastErr ?? new Error('Guru Studio: nenhum modelo gerou a cena');
  } finally { release(); }
}
/** Cena com 2+ planos ("insert do pote, cortando para o plano aberto"): o 1º quadro é SÓ o plano de abertura — sem isso o
 *  gerador de imagem empilha os planos numa imagem dividida e o vídeo anima a tela dividida. Devolve '' com 1 plano só. Pura. */
export function openingShotNote(visualIntent: string | undefined, shots: Array<{ framing?: string; action?: string }> | undefined): string {
  const intent = String(visualIntent ?? '');
  const multi = (shots?.length ?? 0) > 1 || /\b(cutting to|cuts? to|corta(?:ndo)? para|then cut)\b/i.test(intent);
  if (!multi) return '';
  const s0 = shots?.[0];
  const first = s0 && (s0.framing || s0.action) ? [s0.framing, s0.action].filter(Boolean).join(': ')
    : intent.split(/,?\s*\b(?:cutting to|cuts? to|corta(?:ndo)? para|then cut(?: to)?)\b/i)[0]!.trim();
  return ` ONE single full-frame image of ONLY the opening shot: ${first.slice(0, 400)}. Not a split screen, not a collage, not stacked or side-by-side panels, no borders — the later shots are NOT in this image.`;
}
/** Remix: compara o clipe com o plano do original (remix-fidelity.ts). Reprovado → um take novo com as correções; se o take
 *  novo falhar, o primeiro fica. Desliga com project.remixReview === false. */
async function remixFidelityPass(c: ExecContext, scene: Scene, clip: string, regen: (extra: string) => Promise<void>): Promise<void> {
  const p = c.project;
  if (!/remix/i.test(p.skillId ?? '') || (p as { remixReview?: boolean }).remixReview === false || !p.refVideo?.file || !(Number(p.refVideo.durationSec) > 0) || !c.sceneDir) return;
  const i = p.scenes.findIndex((s) => s.id === scene.id);
  ensureCutTimes(p);
  const t = remixTargets(p.refVideo.edit, Number(p.refVideo.durationSec))[i];
  if (!t) return;
  const ref = path.resolve(c.projectDir, p.refVideo.file);
  const dir = path.join(c.sceneDir, 'review');
  const desc = (scene.shots ?? []).map((s) => [s.framing, s.camera, s.action].filter(Boolean).join(', ')).join(' | ') || String(scene.visualIntent ?? '');
  const chain = pyFilm.textBindingsOf(p.route);
  const check = async (tag: string): Promise<string[] | undefined> => {
    const sheet = await fidelity.fidelitySheet(c.settings.ffmpeg, c.settings.ffprobe, ref, t.start, t.dur, clip, path.join(dir, `fidelidade${tag}.jpg`), c.signal).catch(() => undefined);
    if (!sheet) return undefined;
    return fidelity.reviewFidelity(c.settings, chain, sheet, fidelity.fidelityPrompt(sheet, { mode: p.remixMode, similarity: p.remixSimilarity, idea: p.idea, scene: desc }), c.signal, c.log);
  };
  const issues = await check('');
  if (!issues) { c.log(`revisor de fidelidade: cena ${scene.id} não revisada (nenhum harness com visão respondeu)`); return; }
  if (!issues.length) { c.log(`revisor de fidelidade: cena ${scene.id} fiel ao original`); return; }
  c.log(`revisor de fidelidade: cena ${scene.id} desviou — ${issues.join(' · ').slice(0, 400)} — refazendo 1 vez`);
  const keep = clip.replace(/\.mp4$/i, '.take1.mp4');
  fs.copyFileSync(clip, keep);
  try {
    await regen(fidelity.fidelityCorrection(issues));
    const again = await check('-2');
    c.log(`revisor de fidelidade: take 2 da cena ${scene.id} ${again && !again.length ? 'fiel ao original' : again ? `ainda com: ${again.join(' · ').slice(0, 300)}` : 'não revisado'}`);
    if (again && again.length > issues.length) { fs.copyFileSync(keep, clip); c.log(`revisor de fidelidade: o 1º take estava mais fiel — fica ele`); }
  } catch (e) {
    if (c.signal.aborted) throw e;
    fs.copyFileSync(keep, clip);
    c.log(`revisor de fidelidade: o take novo falhou (${(e as Error).message.slice(0, 120)}) — fica o 1º`);
  } finally { fs.rmSync(keep, { force: true }); }
}

/** 1º quadro da cena feito no Google Flow com os retratos de quem aparece (para modelo de vídeo de poucas referências). Fica em
 *  scenes/<id>/storyboard/flow-inicio.png: nova tentativa da cena reaproveita. Usa a fila do Flow da conta. */
async function guruFlowFrame(c: ExecContext, accId: string, port: number, scene: Scene): Promise<string> {
  const dir = path.join(c.sceneDir ?? path.join(c.projectDir, 'scenes', scene.id), 'storyboard');
  const dest = path.join(dir, 'flow-inicio.png');
  const refs = charactersInScene(c.projectDir, scene, 3).map((ch) => ({ name: ch.name, file: characterPhoto(c.project, c.projectDir, ch.name) ?? portraitFile(c.projectDir, ch.name) })).filter((x) => !!x.file && fs.existsSync(x.file));
  const prompt = visualPrompt(c) + openingShotNote(scene.visualIntent, scene.shots) + ' Live-action photorealistic film still, natural light. Sem nenhuma letra, palavra, legenda ou marca d\'água na imagem (no text).';
  /* reaproveita só se o pedido e os retratos são os mesmos (cena editada ou elenco trocado = quadro novo) */
  const key = crypto.createHash('sha1').update(JSON.stringify([prompt, refs.map((r) => { try { return [r.file, fs.statSync(r.file!).size]; } catch { return [r.file]; } })])).digest('hex').slice(0, 16);
  const keyFile = path.join(dir, 'flow-inicio.key');
  if (fs.existsSync(dest)) {
    if ((() => { try { return fs.readFileSync(keyFile, 'utf8').trim() === key; } catch { return false; } })()) { c.log('Guru Studio: 1º quadro do Flow já feito — reaproveitado'); return dest; }
    c.log('Guru Studio: a cena ou o elenco mudou desde o 1º quadro — gerando outro');
    try { fs.mkdirSync(path.join(dir, '_antigo'), { recursive: true }); fs.renameSync(dest, path.join(dir, '_antigo', `flow-inicio-${Date.now()}.png`)); } catch { fs.rmSync(dest, { force: true }); }
  }
  if (!refs.length) throw new Error('a cena não tem retrato de personagem');
  const prev = flowLocks.get(accId) ?? Promise.resolve();
  let release!: () => void;
  const mine = new Promise<void>((res) => { release = res; });
  flowLocks.set(accId, prev.then(() => mine));
  await prev.catch(() => {});
  try {
    fs.mkdirSync(dir, { recursive: true });
    c.log(`Guru Studio: gerando o 1º quadro no Google Flow com ${refs.length} retrato(s) (${refs.map((x) => x.name).join(', ')})…`);
    const got = await flowGenerate({ port, flowUrl: c.settings.automations?.flowUrl?.trim() || DEFAULT_FLOW_URL, prompt, media: 'image', dest, timeoutSec: 900, refs,
      aspect: c.project.aspect, projectUrl: flowProjectOf(c.settings, accId, flowKeyOf(c.project)), onProject: (u) => setFlowProject(c.settings, accId, u, flowKeyOf(c.project)),
      signal: c.signal, log: c.log, debugDir: path.join(dir, 'flow-debug') });
    if (got !== dest) { await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', got, '-frames:v', '1', dest], c.signal); fs.rmSync(got, { force: true }); }
    fs.writeFileSync(keyFile, key);
    return dest;
  } finally { release(); }
}
const flowExecFor = (_o: ExecutorOptions) => async (c: ExecContext, accountId?: string): Promise<ExecResult> => {
  const b = c.binding as FlowBinding;
  const k = c.step.kind;
  if (k !== 'image' && k !== 'thumbnail' && k !== 'video') throw new Error(`o Flow gera imagem ou vídeo (etapa "${k}" não suportada)`);
  /* conta escolhida no projeto vence a da etapa (Novo projeto / editor → Conta do Flow) */
  const acc = flowAccount(c.settings, accountId || c.project.flowAccount || b.account);
  if (c.project.flowAccount) c.log(`Flow com a conta do projeto: ${acc.label}`);
  const prev = flowLocks.get(acc.id) ?? Promise.resolve();
  let release!: () => void;
  const mine = new Promise<void>((r) => { release = r; });
  flowLocks.set(acc.id, prev.then(() => mine));
  await prev.catch(() => {});
  try {
    const port = await ensureFlowBrowser(c.settings, acc.id, c.log);
    const media = k === 'video' ? 'video' : 'image';
    const prompt = k === 'thumbnail' ? thumbnailPrompt(c) : visualPrompt(c);   // proporção, duração e "1 mídia" entram no pedido ao agente (flowPrompt)
    c.log(`Flow (conta "${acc.label}"): gerando ${media === 'image' ? 'imagem' : 'vídeo'}${b.model ? ` — modelo ${b.model}` : ''}…`);
    const dest = primaryFile(k, c);
    /* personagens da cena (biblioteca/elenco): folha ou retrato como referência, na ordem em que aparecem */
    const styleRefImg = k === 'thumbnail' ? thumbStyleImage(c.settings, c.project) : undefined;
    const refs = !c.scene && styleRefImg ? [{ name: 'MODELO DA THUMBNAIL (copie o estilo, não o conteúdo)', file: styleRefImg },
      ...(c.project.characters ?? []).filter(isPerson).slice(0, 2).map((ch) => ({ name: `rosto de ${ch.name} (mantenha)`, file: characterPhoto(c.project, c.projectDir, ch.name) ?? portraitFile(c.projectDir, ch.name) })).filter((r) => fs.existsSync(r.file))]
      : c.scene && k !== 'thumbnail' ? charactersInScene(c.projectDir, c.scene, 3).map((ch) => ({ name: ch.name, file: characterPhoto(c.project, c.projectDir, ch.name) ?? portraitFile(c.projectDir, ch.name) })).filter((r) => fs.existsSync(r.file)) : [];
    /* cenários e objetos da biblioteca citados na cena + o esboço escolhido no storyboard (composição) */
    if (c.scene && k !== 'thumbnail') {
      for (const it of (c.project.characters ?? []).filter((x) => x.entity && inScene(x.name, c.scene))) {
        const f = ['.png', '.jpg', '.jpeg', '.webp'].map((e) => path.join(c.projectDir, 'assets', 'user', it.entity === 'location' ? 'locations' : 'props', `${it.id}${e}`)).find((x) => fs.existsSync(x));
        if (f && refs.length < 5) refs.push({ name: it.entity === 'location' ? `cenário ${it.name}` : `objeto ${it.name}`, file: f });
      }
      const sk = c.scene.sketch ? path.join(c.projectDir, c.scene.sketch) : '';
      if (sk && fs.existsSync(sk) && refs.length < 6) refs.push({ name: 'esboço do storyboard (siga a composição)', file: sk });
    }
    /* sem personagem na biblioteca (ex.: anime 2D sem bíblia): a 1ª cena vira a referência das seguintes — no teste
       dark54 a protagonista mudava de cabelo/uniforme a cada cena. O podcast ilustra o ASSUNTO, não um personagem. */
    const first = c.project.scenes[0];
    if (c.scene && k !== 'thumbnail' && !refs.some((r) => !/esbo|cen[aá]rio|objeto/i.test(r.name)) && first && first.id !== c.scene.id && c.project.skill?.id !== 'podcast-16-9') {
      const f0 = path.join(c.projectDir, 'scenes', first.id, 'frames', 'frame.png');
      if (fs.existsSync(f0)) { refs.unshift({ name: 'protagonista e estilo da 1ª cena (mesmo rosto, cabelo, roupa e traço)', file: f0 }); c.log('Flow: 1ª cena anexada como referência da protagonista'); }
    }
    /* cena que descreve só um diagrama/conceito: o Flow inventava OUTRA pessoa (um rapaz explicando, cena 3 do anime) */
    const onlyHer = refs.some((r) => /protagonista e estilo da 1/.test(r.name))
      ? ' Se aparecer qualquer pessoa nesta imagem, é a MESMA protagonista da imagem anexada (mesmo rosto, cabelo e uniforme) — nunca outra pessoa.' : '';
    /* cena: texto na imagem sai errado e cobre a composição; a thumbnail é a exceção (o texto é pedido) */
    /* só em pedido de IMAGEM: no de vídeo a palavra "imagem" fazia o agente do Flow devolver imagem */
    const noText = k === 'thumbnail' || media !== 'image' ? '' : ' Sem nenhuma letra, palavra, rótulo, legenda, número ou marca d\'água na imagem (no text, no letters, no labels, no captions).';
    saveScenePrompt(c, prompt + onlyHer + noText, `Google Flow (${media})`);
    const gen = (extra = '') => flowGenerate({ port, flowUrl: c.settings.automations?.flowUrl?.trim() || DEFAULT_FLOW_URL, prompt: prompt + onlyHer + extra + noText, media, dest, timeoutSec: Math.max(60, c.step.timeoutSec - 30), downloadsDir: accountPaths(c.settings, acc.id).downloads, refs: refs.length ? refs : undefined,
      aspect: k === 'thumbnail' ? THUMB_ASPECT : c.project.aspect, seconds: c.scene?.durationSec, model: b.model, projectUrl: flowProjectOf(c.settings, acc.id, flowKeyOf(c.project)), onProject: (u) => setFlowProject(c.settings, acc.id, u, flowKeyOf(c.project)),
      signal: c.signal, log: c.log, debugDir: path.join(c.sceneDir ?? c.outDir, 'flow-debug') });
    let got = await gen();
    /* conferência por visão: mesmo com a referência e a instrução, o Flow às vezes desenha OUTRA pessoa (um rapaz na cena 4
       do anime). Compara com a 1ª cena e gera de novo até 2 vezes; sem harness com visão, segue sem conferir. */
    const herRef = onlyHer && media === 'image' ? refs.find((r) => /protagonista e estilo da 1/.test(r.name))?.file : undefined;
    for (let retry = 1; herRef && retry <= 2; retry++) {
      const ok = await sceneReview.samePerson(c.settings, got, herRef, c.signal, c.log).catch(() => undefined);
      if (ok !== false) break;
      c.log(`Flow: a imagem trocou a protagonista — gerando de novo (${retry}/2)`);
      got = await gen(` ATENÇÃO: a tentativa anterior desenhou OUTRA pessoa. A pessoa desta imagem TEM de ser a mesma pessoa da imagem anexada, com o mesmo rosto, cabelo e uniforme.`);
    }
    // formato que a montagem espera: frame.png / thumbnail.png / clip.mp4
    if (got !== dest) {
      if (media === 'image') await ff.run(c.settings.ffmpeg, ['-y', '-i', got, '-frames:v', '1', dest], c.signal);
      else await ff.run(c.settings.ffmpeg, ['-y', '-i', got, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', dest], c.signal);
      fs.rmSync(got, { force: true });
    }
    return { files: [dest] };
  } finally { release(); }
};

const stockExec = (_o: ExecutorOptions): Executor => async (c) => {
  const b = c.binding as StockBinding;
  if (!c.scene || !c.sceneDir) throw new Error('banco de mídia é por cena');
  const allowed = c.project.mediaSources?.length ? b.sources.filter((x) => c.project.mediaSources!.includes(x)) : b.sources;
  /* a rota é explícita: se o projeto (herdado da skill) não lista nenhuma das
     fontes da rota, usa as da rota em vez de falhar (ex.: rota só com YouTube). */
  let sources = allowed.length ? allowed : b.sources;
  if (!allowed.length && c.project.mediaSources?.length) c.log(`rota usa ${b.sources.join(', ')}; o projeto não lista essas fontes — usando as da rota`);
  /* ordem pelo tema: cena com imagens antigas busca primeiro no Internet Archive, espaço na NASA… (params.autoOrder=false desliga) */
  if ((c.step.params as Record<string, unknown> | undefined)?.autoOrder !== false) {
    const sc = c.scene;
    const ord = orderStockSources(sources, [sc.title, sc.narration, sc.visualIntent, termsText(sc.searchTerms)].filter(Boolean).join(' \n '), `${c.project.name ?? ''}\n${c.project.idea ?? ''}`);
    if (ord.theme && ord.sources.join() !== sources.join()) c.log(`bancos de mídia em ordem para ${ord.theme}: ${ord.sources.join(' → ')}`);
    sources = ord.sources;
  }
  if (sources.length === 0) throw new Error('nenhuma fonte de mídia habilitada neste projeto');
  const query = (termsText(c.scene.searchTerms) || termsText(c.scene.visualIntent) || termsText(c.scene.title)).slice(0, 120);
  const { w, h } = ff.resolution(c.project.aspect);
  const dir = path.join(c.sceneDir, 'stock');
  /* duração real da cena (inclui a narração quando já existe), não só o alvo do plano */
  const sceneSec = await sceneSeconds(c, c.scene, c.sceneDir);
  const assets = await fetchForScene(c.settings, sources, b.media, query, dir, {
    width: w, height: h, count: c.scene.kind === 'stock' ? 1 : 3,
    /* maxSeconds (ex.: 4) define o tamanho de cada trecho; se a cena for maior, o
       YouTube é completado com trechos seguintes do mesmo vídeo (sem repetir). */
    seconds: Math.min(sceneSec, Math.max(2, Number((c.step.params as Record<string, unknown> | undefined)?.maxSeconds ?? sceneSec ?? 4))),
    sceneSeconds: sceneSec,
    context: c.scene.narration, signal: c.signal, log: c.log,
    seed: `${c.project.id}:${c.scene.id}:${Date.now()}`,
  });
  c.log(`${assets.length} mídia(s) para "${query}"`);
  const files = [path.join(dir, 'stock.json'), ...assets.map((a) => a.file)];
  if (c.scene.kind === 'stock') {            // cena só de mídia: vira o visual principal
    const vid = assets.find((a) => a.hit.kind === 'video'), img = assets.find((a) => a.hit.kind === 'image');
    if (vid) { const d = path.join(c.sceneDir, 'clips', 'clip.mp4'); ensureDir(d); fs.copyFileSync(vid.file, d); files.push(d); }
    else if (img) {
      const d = path.join(c.sceneDir, 'frames', 'frame.png'); ensureDir(d);
      await ff.run(c.settings.ffmpeg, ['-y', '-i', img.file, '-frames:v', '1', d], c.signal);   // converte jpg/webp → png
      files.push(d);
    }
  }
  return { files };
};

export function sceneVisual(sceneDir: string, kind: Scene['kind']): string | undefined {
  const order: Record<Scene['kind'], string[]> = {
    image: ['frames/frame.png', 'clips/clip.mp4', 'clips/code.mp4', 'clips/motion.mp4'],
    video: ['clips/clip.mp4', 'frames/frame.png', 'clips/code.mp4', 'clips/motion.mp4'],
    code: ['clips/code.mp4', 'clips/clip.mp4', 'frames/frame.png', 'clips/motion.mp4'],
    motion: ['clips/motion.mp4', 'clips/code.mp4', 'clips/clip.mp4', 'frames/frame.png'],
    mixed: ['clips/code.mp4', 'clips/clip.mp4', 'clips/motion.mp4', 'frames/frame.png'],
    stock: ['clips/clip.mp4', 'frames/frame.png', 'clips/code.mp4', 'clips/motion.mp4'],
  };
  return [...order[kind].map((r) => path.join(sceneDir, r)),
    // fallback: mídia de banco já baixada (ex.: cena "mixed" sem a etapa de código)
    ...['stock-1.mp4', 'stock-1.webm', 'stock-1.jpg', 'stock-1.png', 'stock-1.webp'].map((r) => path.join(sceneDir, 'stock', r))]
    .find((f) => fs.existsSync(f));
}
/** Cartão de fallback (título da cena) quando a rota não produziu nenhum visual. */
async function fallbackCard(ffmpeg: string, scene: Scene, aspect: Aspect, signal?: AbortSignal): Promise<string> {
  const { w, h } = ff.resolution(aspect);
  /* pasta própria por chamada: dois projetos com a mesma cena (s01) não escrevem o mesmo cartão */
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'forge-cards-'));
  const txt = path.join(dir, `${scene.id}.txt`);
  const png = path.join(dir, `${scene.id}.png`);
  fs.writeFileSync(txt, scene.title || `Cena ${scene.index}`, 'utf8');
  const textFile = txt.replace(/\\/g, '/').replace(/:/g, '\\:');
  const vf = `drawtext=fontfile='C\\:/Windows/Fonts/arialbd.ttf':textfile='${textFile}':fontcolor=white:fontsize=${Math.round(h / 14)}:x=(w-text_w)/2:y=(h-text_h)/2`;
  try {
    await ff.run(ffmpeg, ['-y', '-f', 'lavfi', '-i', `color=c=0x14213d:s=${w}x${h}:r=30`, '-vf', vf, '-frames:v', '1', png], signal);
  } catch {
    await ff.run(ffmpeg, ['-y', '-f', 'lavfi', '-i', `color=c=0x14213d:s=${w}x${h}:r=30`, '-frames:v', '1', png], signal);
  }
  return png;
}

const MOVES: NonNullable<SceneEffects['zoom']>[] = ['in', 'pan_right', 'out', 'pan_left', 'in_right', 'pan_up', 'in_left', 'pan_down'];
/** Slideshow: imagens paradas ganham movimento e transição padrão quando a cena não define. */
export function autoMotion(s: Scene, params: Record<string, unknown>): SceneEffects | undefined {
  const e = { ...(s.effects ?? {}) };
  if (params.autoMotion && (!e.zoom) && (s.kind === 'image' || s.kind === 'stock')) e.zoom = MOVES[(s.index - 1) % MOVES.length]!;
  const tr = typeof params.defaultTransition === 'string' ? params.defaultTransition as SceneEffects['transition'] : undefined;
  if (tr && !e.transition) { e.transition = tr; e.transitionSec ??= Number(params.transitionSec ?? 0.6); }
  /* filtro e textura padrão da skill (assistente de skill, tela 12): valem onde a cena não define os seus */
  if (typeof params.defaultFilter === 'string' && !e.filter) e.filter = params.defaultFilter as SceneEffects['filter'];
  if (typeof params.defaultTexture === 'string' && !e.texture) e.texture = params.defaultTexture as SceneEffects['texture'];
  return Object.keys(e).length ? e : undefined;
}

/** Narração da cena (definida em `timeline.ts`: um só lugar para o relógio e o áudio). */
export const sceneAudio = narrationAudio;
/** Duração da cena: sempre a regra da timeline (montagem, legenda, capítulos e thumb leem o mesmo número). */
async function sceneSeconds(c: ExecContext, s: Scene, dir: string): Promise<number> {
  return sceneSecondsOf(c.settings.ffprobe, s, dir);
}

const FALLBACK_16BIT_HTML = String.raw`<!doctype html>
<html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000;overflow:hidden}canvas{display:block;width:100vw;height:100vh}</style></head>
<body><canvas id="c" width="1920" height="1080"></canvas>
<script>
(function(){
  var W=320,H=180;
  var view=document.createElement('canvas'); view.width=W; view.height=H;
  var v=view.getContext('2d');
  var c=document.getElementById('c'); var ctx=c.getContext('2d');
  c.width=1920; c.height=1080;
  function px(x,y,w,h,col){v.fillStyle=col;v.fillRect(x|0,y|0,w|0,h|0);}
  function tower(cx,base,height){
    for (var i=0;i<height;i++){ var w=Math.max(1,Math.round((height-i)/height*18)); px(cx-w/2, base-i, w, 1, '#171021'); }
    px(cx-11, base-Math.round(height*0.30), 22, 2, '#171021');
    px(cx-7, base-Math.round(height*0.58), 14, 2, '#171021');
    px(cx-1, base-height-6, 2, 6, '#171021');
  }
  function draw(t){
    var u=(t%12)/12;
    var bands=['#20182e','#2b1b3b','#4a2b48','#7a4252','#b96560','#e08a68','#f2b07a','#ffd29a'];
    for (var i=0;i<bands.length;i++) px(0, i*23, W, 24, bands[i]);
    v.fillStyle='#ffe3a3'; v.beginPath(); v.arc(252,52,13,0,6.29); v.fill();
    v.fillStyle='rgba(255,214,140,0.25)'; v.beginPath(); v.arc(252,52,22,0,6.29); v.fill();
    for (var k=0;k<4;k++){ var cx=((k*88 + u*40)%(W+60))-30; px(cx, 34+k*11, 30, 4, 'rgba(255,225,190,0.35)'); px(cx+6,30+k*11,18,4,'rgba(255,225,190,0.35)'); }
    px(0,78,78,62,'#2a203b'); px(78,92,34,48,'#332541'); px(288,72,32,68,'#26304a'); px(262,88,26,52,'#2b243d');
    for (var b=0;b<22;b++){ px(5+(b%5)*14, 84+Math.floor(b/5)*12, 3,4, b%3?'#f3c57a':'#8ad0c0'); }
    for (var b2=0;b2<10;b2++){ px(292+(b2%4)*7, 80+Math.floor(b2/4)*12, 3,4, b2%2?'#f3c57a':'#8ad0c0'); }
    tower(238,132,74);
    px(0,128,W,52,'#221a2d'); px(0,128,W,4,'#3b2b44');
    for (var r=0;r<9;r++) px(6+r*34, 136+((r*7)%16), 18, 2, 'rgba(255,194,125,0.18)');
    for (var ci=0; ci<3; ci++){
      var dir = ci%2? -1: 1;
      var x = dir>0 ? ((u*90 + ci*110)%(W+80))-50 : W+50-((u*70+ci*90)%(W+80));
      var y = ci%2? 142: 134;
      px(x,y,26,9, ci===1?'#b34b4b':'#d8a34f');
      px(x+4,y-4,14,5, ci===1?'#b34b4b':'#d8a34f');
      px(x+5,y-3,5,3,'#7ec8d8'); px(x+14,y-3,4,3,'#7ec8d8');
      px(dir>0?x+24:x-2, y+3, 3, 3, '#ffe6a0');
      px(x+4,y+9,4,3,'#171021'); px(x+18,y+9,4,3,'#171021');
    }
    v.fillStyle='rgba(190,220,255,0.5)';
    for (var ri=0;ri<46;ri++){ var rx=(ri*37)%W, ry=(ri*23 + u*180)%128; v.fillRect(rx,ry,1,3); }
    px(0,0,W,5,'#0d0a13'); px(0,0,5,H,'#0d0a13'); px(W-5,0,5,H,'#0d0a13');
    px(0,124,W,3,'#0d0a13');
    px(0,146,W,34,'#3a241f'); px(0,146,W,3,'#5a372b');
    px(52,154,36,18,'#efdcb8'); px(52,154,36,3,'#fff0d2'); px(56,155,28,4,'#5a3421');
    px(88,158,6,8,'#efdcb8'); px(90,160,3,4,'#3a241f');
    px(46,171,48,3,'#caa98d');
    v.fillStyle='rgba(255,255,255,0.35)';
    for (var s=0;s<4;s++){ var sy=151-((u*60+s*13)%46); var sx=64+Math.sin((u*6.28)+s)*6; v.fillRect(sx,sy,3,7); }
    px(280,142,24,24,'#3b2b44'); px(284,128,4,16,'#4d7a56'); px(290,124,4,20,'#5d8a5f'); px(296,130,4,14,'#4d7a56');
    px(284,124,10,3,'#6f9c6d');
    for (var li=0;li<7;li++){ var lx=18+li*44, ly=14+Math.round(Math.sin(li*1.7)*3); px(lx,ly,2,2,'#ffd28a'); v.fillStyle='rgba(255,210,138,0.18)'; v.beginPath(); v.arc(lx+1,ly+1,4,0,6.29); v.fill(); }
    px(210,145,12,6,'#5a3a35'); px(219,141,5,5,'#5a3a35'); px(220,140,2,2,'#5a3a35'); px(222,140,2,2,'#5a3a35');
    px(209,146,3,4,'#5a3a35'); px(206,149,4,1,'#5a3a35');
    var g=v.createRadialGradient(W/2,H/2,60,W/2,H/2,200); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,0.35)'); v.fillStyle=g; v.fillRect(0,0,W,H);
    ctx.imageSmoothingEnabled=false; ctx.drawImage(view,0,0,W,H,0,0,c.width,c.height);
  }
  var paused=false, raf=0, t0=0;
  function seek(t){ draw(Number(t)||0); }
  function loop(now){ if(!t0)t0=now; if(!paused) seek(((now-t0)/1000)%12); raf=requestAnimationFrame(loop); }
  window.__forge={ duration:12, fps:30, seek:seek, pause:function(){ paused=true; cancelAnimationFrame(raf); } };
  loop(0);
})();
</script></body></html>`;

const FALLBACK_8BIT_HTML = String.raw`<!doctype html>
<html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000;overflow:hidden}canvas{display:block;width:100vw;height:100vh}</style></head>
<body><canvas id="c" width="1920" height="1080"></canvas>
<script>
(function(){
  var W=256,H=144;
  var view=document.createElement('canvas'); view.width=W; view.height=H;
  var v=view.getContext('2d');
  var c=document.getElementById('c'); var ctx=c.getContext('2d');
  c.width=1920; c.height=1080;
  var P={ink:'#0b0b16',night:'#1b2438',blue:'#2e4a5e',green:'#4f7a6a',red:'#a85b4f',orange:'#d18a4f',gold:'#f2c46b',cream:'#fff1c0',wood:'#3a2a24'};
  function px(x,y,w,h,col){v.fillStyle=col;v.fillRect(x|0,y|0,w|0,h|0);}
  function tower(cx,base,height){
    for (var i=0;i<height;i++){ var w=Math.max(1,Math.round((height-i)/height*14)); px(cx-w/2, base-i, w, 1, P.ink); }
    px(cx-8, base-Math.round(height*0.30), 16, 2, P.ink);
    px(cx-5, base-Math.round(height*0.58), 10, 2, P.ink);
    px(cx-1, base-height-5, 2, 5, P.ink);
  }
  function draw(t){
    var u=(t%12)/12, tau=u*6.28318;
    /* ---------- exterior (through the window) ---------- */
    px(0,0,W,H,P.night);
    px(0,0,W,26,'#141a2c'); px(0,26,W,20,P.night); px(0,46,W,18,P.blue); px(0,64,W,24,'#3f5a6a');
    for (var st=0; st<26; st++){ px((st*53+11)%W, (st*29+7)%58, 1, 1, st%4?P.cream:P.gold); }
    /* moon */
    px(174,10,16,14,P.gold); px(178,8,8,18,P.gold); px(182,8,8,10,P.night);
    /* skyline */
    px(0,58,34,30,P.night); px(38,64,28,24,P.night); px(70,60,16,28,P.night);
    px(196,56,26,32,P.night); px(226,62,24,26,P.night);
    for (var bw=0; bw<14; bw++){ var bx=[6,16,48,56,74,200,210,232,242,250][bw%10]; var by=64+(bw%3)*6; px(bx,by,3,3, bw%2?P.gold:P.orange); }
    /* Eiffel */
    tower(150,88,50);
    /* avenue */
    px(0,86,W,9,'#232a3c'); px(0,87,W,1,P.blue);
    for (var lp=0; lp<4; lp++){ var lx2=18+lp*68; px(lx2,64,1,22,P.ink); px(lx2-2,62,5,3,P.gold); }
    /* cars (periodic) */
    for (var ci=0; ci<3; ci++){
      var span=W+36;
      var cx2=((u*72 + ci*88 + 20) % span) - 18;
      var cy2=88 + (ci%2)*3;
      var col=ci===1?P.red:(ci===2?P.green:P.orange);
      px(cx2,cy2,18,6,col); px(cx2+3,cy2-3,11,3,col);
      px(cx2+4,cy2-2,3,2,P.blue); px(cx2+10,cy2-2,3,2,P.blue);
      px(cx2+2,cy2+6,3,2,P.ink); px(cx2+13,cy2+6,3,2,P.ink);
      px(cx2+16,cy2+2,2,2,P.cream);
    }
    /* rain (periodic) */
    v.fillStyle='#6f93a0';
    for (var r=0; r<46; r++){ v.fillRect((r*61+7)%W, ((r*19 + u*88) % 88), 1, 3); }
    /* ---------- window frame ---------- */
    px(0,0,W,6,P.ink); px(0,0,6,H,P.ink); px(W-6,0,6,H,P.ink);
    px(0,88,W,5,P.ink); px(124,0,5,88,P.ink);
    v.fillStyle='rgba(255,255,255,0.045)'; v.fillRect(8,8,46,76); v.fillRect(132,8,30,76);
    /* curtains */
    px(6,6,10,82,P.red); px(10,6,4,82,'#7a3a3a'); px(16,6,5,82,P.red);
    px(W-16,6,10,82,P.red); px(W-20,6,4,82,'#7a3a3a'); px(W-26,6,5,82,P.red);
    /* ---------- interior ---------- */
    px(0,93,W,51,P.wood); px(0,93,W,2,'#241a16'); px(0,96,W,1,P.orange);
    /* saucer + cup */
    px(34,110,36,3,'#d9c9a8');
    px(36,107,32,4,P.cream); px(38,104,28,4,P.cream); px(40,103,24,2,P.gold);
    px(66,106,5,4,P.cream); px(44,105,16,1,'#c9a36b'); px(34,113,36,1,'#2a1b17');
    /* steam (periodic) */
    for (var s=0; s<3; s++){
      var sy2=100 - ((u*36 + s*7) % 22);
      v.fillStyle='rgba(255,241,192,0.30)';
      v.fillRect(48 + Math.round(Math.sin(tau*2 + s*1.7)*3), sy2, 2, 5);
    }
    /* cat (periodic tail) */
    px(206,104,14,11,P.ink); px(208,98,10,8,P.ink);
    px(208,96,2,4,P.ink); px(216,96,2,4,P.ink);
    px(209,100,2,2,P.gold); px(214,100,2,2,P.gold);
    var tw=Math.round(Math.sin(tau)*2);
    px(220,112,2+tw,2,P.ink); px(218,114,4,2,P.ink);
    /* plant */
    px(24,126,10,10,'#5a3a2e'); px(25,124,8,3,P.green);
    px(28,116,1,8,P.green); px(25,118,3,1,P.green); px(31,120,3,1,P.green);
    /* string lights */
    for (var li2=0; li2<7; li2++){
      var lx3=20+li2*32, ly3=10+(li2%2)*3;
      v.fillStyle='rgba(242,196,107,0.12)'; v.beginPath(); v.arc(lx3,ly3+1,4,0,6.29); v.fill();
      px(lx3-1,ly3,3,3,li2%2?P.gold:P.cream); px(lx3,ly3+3,1,1,P.ink);
    }
    v.fillStyle='rgba(11,11,22,0.25)'; v.fillRect(0,0,4,H); v.fillRect(W-4,0,4,H);
    ctx.imageSmoothingEnabled=false; ctx.drawImage(view,0,0,W,H,0,0,c.width,c.height);
  }
  var paused=false, raf=0, t0=0;
  function seek(t){ draw(Number(t)||0); }
  function loop(now){ if(!t0)t0=now; if(!paused) seek(((now-t0)/1000)%12); raf=requestAnimationFrame(loop); }
  window.__forge={ duration:12, fps:30, seek:seek, pause:function(){ paused=true; cancelAnimationFrame(raf); } };
  loop(0);
})();
</script></body></html>`;

const FALLBACK_ANIME_HTML = String.raw`<!doctype html>
<html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000;overflow:hidden}canvas{display:block;width:100vw;height:100vh}</style></head>
<body><canvas id="c" width="1920" height="1080"></canvas>
<script>
(function(){
  var c=document.getElementById('c'), ctx=c.getContext('2d');
  var W=1920,H=1080,TAU=Math.PI*2;
  c.width=W;c.height=H;
  function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
  function petal(x,y,s,rot,col,alpha){ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.globalAlpha=alpha;ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(0,0,s,s*0.55,0,0,TAU);ctx.fill();ctx.restore();}
  var petals=[]; for(var i=0;i<34;i++){petals.push({x:(i*137+80)%W,y:(i*83+60)%H,s:8+(i%5)*3,ph:i*1.7,rot:i*0.9});}
  function draw(t){
    var u=(t%12)/12, tau=u*TAU;
    var sky=ctx.createLinearGradient(0,0,0,H*0.82);
    sky.addColorStop(0,'#2c2450'); sky.addColorStop(0.38,'#7b4a7a'); sky.addColorStop(0.62,'#e07a5f'); sky.addColorStop(0.82,'#f2b36b'); sky.addColorStop(1,'#f6d7a8');
    ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    var sx=W*0.70, sy=H*0.57;
    var glow=ctx.createRadialGradient(sx,sy,20,sx,sy,260);
    glow.addColorStop(0,'rgba(255,244,200,0.95)');glow.addColorStop(0.25,'rgba(255,190,120,0.55)');glow.addColorStop(1,'rgba(255,150,90,0)');
    ctx.fillStyle=glow;ctx.beginPath();ctx.arc(sx,sy,260,0,TAU);ctx.fill();
    ctx.fillStyle='#fff1c9';ctx.beginPath();ctx.arc(sx,sy,78,0,TAU);ctx.fill();
    ctx.fillStyle='rgba(255,205,190,0.55)';
    for(var ci=0;ci<7;ci++){var cx=((ci*330+u*120)%(W+420))-210, cy=120+(ci%3)*95;ctx.beginPath();ctx.ellipse(cx,cy,180,42,0,0,TAU);ctx.ellipse(cx+120,cy+10,120,30,0,0,TAU);ctx.ellipse(cx-110,cy+14,90,24,0,0,TAU);ctx.fill();}
    ctx.fillStyle='#4d3a5e';ctx.beginPath();ctx.moveTo(0,H*0.78);ctx.lineTo(180,H*0.63);ctx.lineTo(360,H*0.74);ctx.lineTo(560,H*0.58);ctx.lineTo(760,H*0.73);ctx.lineTo(980,H*0.62);ctx.lineTo(1200,H*0.75);ctx.lineTo(1440,H*0.60);ctx.lineTo(1680,H*0.74);ctx.lineTo(1920,H*0.66);ctx.lineTo(1920,H*0.82);ctx.lineTo(0,H*0.82);ctx.closePath();ctx.fill();
    ctx.fillStyle='#2a2438';
    var bld=[[0,760,120,180],[130,720,90,220],[230,780,150,160],[390,700,110,240],[510,760,140,180],[660,730,100,210],[770,780,170,160],[950,710,90,230],[1050,760,130,180],[1190,730,160,210],[1360,780,120,160],[1490,720,100,220],[1600,760,150,180],[1760,730,160,210]];
    for(var b=0;b<bld.length;b++){var B=bld[b];ctx.fillRect(B[0],B[1],B[2],B[3]);}
    for(var wi=0;wi<160;wi++){var wx=(wi*97+31)%W, wy=740+((wi*53)%150);if(wy<900){ctx.fillStyle=(wi%7===0)?'#ffd58a':'#f0a36b';ctx.fillRect(wx,wy,5,7);}}
    ctx.fillStyle='#1b1626';ctx.fillRect(0,H*0.82,W,H*0.18);
    ctx.strokeStyle='rgba(255,180,120,0.55)';ctx.lineWidth=3;
    for(var l=0;l<14;l++){var lx=((l*170+u*260)%(W+200))-100;ctx.beginPath();ctx.moveTo(lx,H*0.86);ctx.lineTo(lx+80,H*0.86);ctx.stroke();}
    ctx.strokeStyle='#2b2335';ctx.lineWidth=4;
    for(var p=0;p<5;p++){var px=80+p*420;ctx.beginPath();ctx.moveTo(px,H*0.90);ctx.lineTo(px,H*0.34);ctx.stroke();ctx.beginPath();ctx.moveTo(px-45,H*0.38);ctx.lineTo(px+45,H*0.38);ctx.stroke();}
    ctx.lineWidth=3;ctx.strokeStyle='rgba(40,30,50,0.8)';
    for(var w=0;w<4;w++){ctx.beginPath();ctx.moveTo(0,H*(0.36+w*0.025));ctx.bezierCurveTo(W*0.3,H*(0.33+w*0.02),W*0.7,H*(0.39+w*0.02),W,H*(0.35+w*0.025));ctx.stroke();}
    for(var pi=0;pi<petals.length;pi++){var P=petals[pi];var py=(P.y+u*H*1.2+P.ph*20)%(H+60)-30;var px2=(P.x+Math.sin(tau+P.ph)*40+u*120)%W;petal(px2,py,P.s,P.rot+tau*0.6,pi%4===0?'#ffd1dc':'#f7a8b8',0.85);}
    ctx.fillStyle='#171420';ctx.fillRect(0,0,W,54);ctx.fillRect(0,H-54,W,54);ctx.fillRect(0,0,54,H);ctx.fillRect(W-54,0,54,H);
    ctx.strokeStyle='#3a3040';ctx.lineWidth=10;rr(54,54,W-108,H-108,26);ctx.stroke();
    ctx.save();ctx.globalAlpha=0.08;ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(120,80);ctx.lineTo(420,80);ctx.lineTo(180,H-100);ctx.lineTo(80,H-100);ctx.closePath();ctx.fill();ctx.restore();
    var seat=ctx.createLinearGradient(0,H-260,0,H);
    seat.addColorStop(0,'#3b2e3f');seat.addColorStop(1,'#201a28');
    ctx.fillStyle=seat;ctx.beginPath();ctx.moveTo(0,H-120);ctx.quadraticCurveTo(W*0.5,H-260,W,H-120);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fill();
    var bob=Math.sin(tau*2)*3;
    ctx.save();ctx.translate(0,bob);
    ctx.fillStyle='#2f4a5a';ctx.beginPath();ctx.moveTo(230,H-40);ctx.bezierCurveTo(240,H-330,360,H-420,520,H-430);ctx.bezierCurveTo(700,H-440,760,H-300,780,H-40);ctx.closePath();ctx.fill();
    ctx.fillStyle='#d85d5d';ctx.beginPath();ctx.moveTo(320,H-380);ctx.bezierCurveTo(380,H-330,470,H-330,540,H-370);ctx.bezierCurveTo(600,H-400,660,H-360,700,H-300);ctx.bezierCurveTo(620,H-300,560,H-320,500,H-300);ctx.bezierCurveTo(430,H-280,360,H-300,320,H-380);ctx.fill();
    ctx.fillStyle='#1c1a28';ctx.beginPath();ctx.ellipse(500,H-540,190,220,0,0,TAU);ctx.fill();
    ctx.beginPath();ctx.moveTo(320,H-560);ctx.bezierCurveTo(300,H-360,360,H-300,390,H-280);ctx.lineTo(420,H-400);ctx.closePath();ctx.fill();
    ctx.fillStyle='#f2c9a8';ctx.beginPath();ctx.ellipse(560,H-570,120,145,-0.12,0,TAU);ctx.fill();
    ctx.fillStyle='#252033';ctx.beginPath();ctx.moveTo(430,H-620);ctx.bezierCurveTo(480,H-760,650,H-760,700,H-600);ctx.bezierCurveTo(650,H-660,560,H-650,520,H-610);ctx.bezierCurveTo(490,H-580,460,H-560,430,H-620);ctx.fill();
    ctx.strokeStyle='#c98f78';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(660,H-560);ctx.lineTo(676,H-540);ctx.lineTo(660,H-530);ctx.stroke();
    ctx.strokeStyle='#3a2a2a';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(600,H-590);ctx.quadraticCurveTo(625,H-600,650,H-588);ctx.stroke();
    ctx.strokeStyle='#3a2a2a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(605,H-576);ctx.quadraticCurveTo(628,H-584,648,H-574);ctx.stroke();
    ctx.fillStyle='rgba(230,120,120,0.35)';ctx.beginPath();ctx.ellipse(605,H-550,28,12,0,0,TAU);ctx.fill();
    ctx.strokeStyle='#25202c';ctx.lineWidth=16;ctx.beginPath();ctx.arc(540,H-610,180,Math.PI*1.05,Math.PI*1.95);ctx.stroke();
    ctx.fillStyle='#25202c';ctx.beginPath();ctx.ellipse(690,H-560,34,48,-0.2,0,TAU);ctx.fill();
    ctx.fillStyle='#4a3a52';ctx.beginPath();ctx.ellipse(690,H-560,20,30,-0.2,0,TAU);ctx.fill();
    var hp=0.55+0.15*Math.sin(tau*3);
    ctx.fillStyle='rgba(130,220,255,'+hp+')';ctx.beginPath();ctx.arc(690,H-560,8,0,TAU);ctx.fill();
    ctx.restore();
    for(var fp=0;fp<9;fp++){var fpx=(fp*230+u*180)%W, fpy=(H-100+Math.sin(tau+fp)*40+fp*30)%H;petal(fpx,fpy,14+(fp%3)*4,tau*0.5+fp,'#ffd1dc',0.7);}
    var vg=ctx.createRadialGradient(W*0.5,H*0.5,H*0.35,W*0.5,H*0.5,H*0.9);
    vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(10,8,18,0.35)');
    ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
  }
  var paused=false,raf=0,t0=0;
  function seek(t){draw(Number(t)||0);}
  function loop(now){if(!t0)t0=now;if(!paused)seek(((now-t0)/1000)%12);raf=requestAnimationFrame(loop);}
  window.__forge={duration:12,fps:30,seek:seek,pause:function(){paused=true;cancelAnimationFrame(raf);}};
  loop(0);
})();
</script></body></html>`;

interface MusicPlanTrack { name: string; style?: string; lyrics?: string; seconds?: number }

function readMusicPlan(c: ExecContext): MusicPlanTrack[] {
  const fallback: MusicPlanTrack[] = [
    { name: 'Café da Janela', style: 'mellow lo-fi, coffee shop, vinyl' },
    { name: 'Carros na Rua', style: 'chill lo-fi hip hop, night city' },
    { name: 'Pixel Latte', style: 'warm lo-fi, soft piano' },
  ];
  let list: MusicPlanTrack[] = [];
  try {
    const md = fs.readFileSync(path.join(c.projectDir, 'script.md'), 'utf8');
    const at = md.search(/MUSIC_PLAN/i);
    if (at >= 0) {
      const start = md.indexOf('[', at);
      let end = -1;
      if (start >= 0) {
        let depth = 0, inStr = false, esc = false;
        for (let i = start; i < md.length; i++) {
          const ch = md[i]!;
          if (inStr) {
            if (esc) esc = false;
            else if (ch === '\\') esc = true;
            else if (ch === '"') inStr = false;
            continue;
          }
          if (ch === '"') inStr = true;
          else if (ch === '[') depth++;
          else if (ch === ']') { depth--; if (depth === 0) { end = i; break; } }
        }
      }
      if (start >= 0 && end > start) {
        const arr = JSON.parse(md.slice(start, end + 1));
        if (Array.isArray(arr)) {
          list = arr.map((x: Record<string, unknown>) => {
            const rawSeconds = Number(x.seconds ?? x.duration);
            return {
              name: String(x.name ?? x.title ?? '').trim(),
              style: String(x.style ?? '').trim(),
              lyrics: String(x.lyrics ?? x.lyric ?? '').trim() || undefined,
              seconds: Number.isFinite(rawSeconds) && rawSeconds > 0 ? rawSeconds : undefined,
            };
          }).filter((x) => x.name);
        }
      }
    }
  } catch { /* usa fallback */ }
  /* Compilado: o plano pode ter 10, 12 ou mais faixas. O limite real é o
     tempo total (padrão 6 min), aplicado depois em clipMusical(). */
  list = list.slice(0, 200);
  while (list.length < 2) list.push(fallback[list.length]!);
  return list;
}

/** Metadados do vídeo (fps e número de frames) para fechar o loop sem depender do container. */
async function probeVideoMeta(c: ExecContext, file: string): Promise<{ fps: number; frames: number }> {
  try {
    const { stdout } = await ff.run(c.settings.ffprobe, ['-v', 'error', '-select_streams', 'v:0',
      '-show_entries', 'stream=avg_frame_rate,nb_frames,duration', '-of', 'json', file], c.signal);
    const j = JSON.parse(stdout) as { streams?: Array<{ avg_frame_rate?: string; nb_frames?: string; duration?: string }> };
    const st = j.streams?.[0] ?? {};
    let fps = 24;
    const [num, den] = (st.avg_frame_rate ?? '').split('/').map(Number);
    if (num && den) fps = num / den;
    let frames = Number(st.nb_frames);
    if (!Number.isFinite(frames) || frames <= 0) {
      const d = Number(st.duration) || await ff.duration(c.settings.ffprobe, file);
      frames = Math.round(d * fps);
    }
    return { fps: fps > 0 ? fps : 24, frames: frames > 0 ? frames : 0 };
  } catch { return { fps: 24, frames: 0 }; }
}

/**
 * Clipe musical: imagem (Krea 2 / Z-Image) → vídeo MiniMax H3 com o MESMO frame
 * como primeiro e último (loop perfeito) → músicas no Yue 2 → loop exato +
 * nome da faixa + waveform.
 */
async function clipMusical(c: ExecContext, o: ExecutorOptions): Promise<ExecResult> {
  const outDir = c.outDir;
  const ffmpeg = c.settings.ffmpeg;
  const tracks = readMusicPlan(c);
  const clipParams = (c.step.params ?? {}) as Record<string, unknown>;
  const requestedLoop = clamp(Number(clipParams.loopSeconds ?? 12), 2, 15);
  /* clipes curtos e ÚNICOS por faixa: 4 a 8 s cada, sem repetir o mesmo clipe dentro da mesma música.
     0 (padrão) mantém o comportamento antigo de um loop por faixa. */
  const rawClip = Number(clipParams.clipSeconds ?? 0);
  /* somente a rota "clipe musical com a sua pasta" usa clipes curtos e únicos por faixa;
     as demais rotas de clipe musical mantêm o loop contínuo por faixa. */
  const clipSeconds = c.project.routeId === 'clipe-musical-pasta' && rawClip >= 4 && rawClip <= 8 ? rawClip : 0;
  /* Coletânea de N a M minutos (estimados pelo usuário no projeto). Cada faixa tem 60–300 s:
     nunca músicas de poucos segundos. Faixas do plano são repetidas como variações (outro seed)
     até alcançar o mínimo; o máximo nunca é ultrapassado. */
  const plan = compilationPlan(c.project);
  const minTotalSeconds = plan.minSec, maxTotalSeconds = plan.maxSec, targetTotal = plan.targetSec;
  const perTrack = clipParams.perTrackLoop === true || String(clipParams.loopMode ?? '') === 'per-track';
  const instrumental = c.project.musicMode !== 'song';
  /* faixa: 60–300 s; numa coletânea CURTA (projeto de 15 s) a faixa pode ser do tamanho do projeto */
  const minTrack = Math.min(60, plan.trackSec);
  const trackLen = (t: MusicPlanTrack) => { const s = Number(t.seconds); return Math.round(clamp(Number.isFinite(s) && s >= minTrack ? s : plan.trackSec, minTrack, 300)); };
  c.log(`coletânea: ${Math.round(minTotalSeconds / 60)}–${Math.round(maxTotalSeconds / 60)} min (alvo ${Math.round(targetTotal / 60)} min), ~${plan.trackSec}s por faixa, ${tracks.length} faixa(s) no plano`);

  /* motor das faixas: por código (projeto com "música por código" ou params.music = 'code'), YuE 2 no ComfyUI quando
     ele está ligado, senão ACE-Step no Wan2GP (params.wan2gpTemplate) — ComfyUI desligado não derruba mais a coletânea */
  const server = c.settings.comfyServers.find((x) => x.id === 'local');
  const wfName = instrumental ? 'yue2-instrumental.json' : 'yue2-text2music.json';
  const wfPath = resolveWorkflowPath(o.workflowsDir, c.settings, wfName);
  const sidePath = wfPath.replace(/\.json$/, '.map.json');
  const side = fs.existsSync(sidePath) ? JSON.parse(fs.readFileSync(sidePath, 'utf8')) as { outputNode?: string; mapping?: Record<string, string>; vars?: Record<string, string | number> } : {};
  const wanTpl = String(clipParams.wan2gpTemplate ?? 'wan2gp-music-ace.json');
  let engine: 'code' | 'comfy' | 'wan2gp' = c.project.codeMusic || clipParams.music === 'code' ? 'code' : clipParams.music === 'wan2gp' ? 'wan2gp' : 'comfy';
  let wf: Parameters<typeof applyVariables>[0] | undefined, client: ComfyClient | undefined;
  if (engine === 'comfy') {
    const ping = !server ? { ok: false, error: 'ComfyUI local não configurado' } : !fs.existsSync(wfPath) ? { ok: false, error: `workflow ${wfName} não encontrado` } : await new ComfyClient(server).ping();
    if (ping.ok) { client = new ComfyClient(server!); wf = JSON.parse(fs.readFileSync(wfPath, 'utf8')); }
    else if (c.settings.wan2gp?.root && fs.existsSync(path.join(o.workflowsDir, wanTpl))) { engine = 'wan2gp'; c.log(`ComfyUI indisponível (${ping.error}) — faixas no Wan2GP (${wanTpl})`); }
    else throw new Error(`ComfyUI offline: ${ping.error} (e o Wan2GP não está configurado para música)`);
  }
  if (engine === 'wan2gp' && !c.settings.wan2gp?.root) throw new Error('Wan2GP não configurado (Provedores → wan2gp.root) para as faixas da coletânea');
  c.log(`faixas da coletânea: ${engine === 'code' ? 'música por código' : engine === 'wan2gp' ? `Wan2GP ${wanTpl}` : `YuE 2 (${wfName})`}`);
  const seedBase = parseInt(crypto.createHash('md5').update(c.project.id).digest('hex').slice(0, 8), 16) % 2147483647;

  const scenes = c.project.scenes;
  const first = scenes[0];
  if (!first) throw new Error('clipe musical sem cena visual');
  const { w, h } = ff.resolution(c.project.aspect);
  const forceTemplate = clipParams.forceTemplate === true;
  const fallbackCache = new Map<string, string>();

  async function fallbackVisual(scene: Scene, template: string): Promise<string> {
    const key = `${template}:${scene.id}`;
    const cached = fallbackCache.get(key);
    if (cached) return cached;
    if (o.renderHtml) {
      const htmlTemplate = template === 'anime' ? FALLBACK_ANIME_HTML : template === '8bit' ? FALLBACK_8BIT_HTML : FALLBACK_16BIT_HTML;
      const html = path.join(outDir, `fallback-${template}-${scene.id}.html`);
      const clip = path.join(outDir, `fallback-${template}-${scene.id}.mp4`);
      fs.writeFileSync(html, htmlTemplate, 'utf8');
      await o.renderHtml(html, clip, { w, h, ffmpeg, duration: 12, fps: 30 });
      fallbackCache.set(key, clip);
      return clip;
    }
    const card = await fallbackCard(ffmpeg, scene, c.project.aspect, c.signal);
    fallbackCache.set(key, card);
    return card;
  }

  interface PreparedVisual { visual: string; isImage: boolean; loopPeriod: number; exactLoop: boolean }
  /* Fecha o loop por fusão: usa o trecho [F, D] e, nos últimos F s, faz fade para o trecho [0, F] — o vídeo termina
     no quadro em que começa e a repetição não tem pulo. Período = D − F. */
  async function fuseLoop(src: string, out: string, F: number): Promise<{ file: string; period: number } | undefined> {
    const D = await ff.duration(c.settings.ffprobe, src);
    if (!(D > 2 * F + 0.5) || F <= 0) return undefined;
    await ff.run(ffmpeg, ['-y', '-i', src, '-filter_complex',
      `[0:v]split[s1][s2];[s1]trim=start=${F}:end=${D},setpts=PTS-STARTPTS[a];[s2]trim=start=0:end=${F},setpts=PTS-STARTPTS[b];[a][b]xfade=transition=fade:duration=${F}:offset=${(D - 2 * F).toFixed(3)},format=yuv420p[v]`,
      '-map', '[v]', '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', out], c.signal);
    return { file: out, period: (await ff.duration(c.settings.ffprobe, out)) || D - F };
  }
  const visualCache = new Map<string, Promise<PreparedVisual>>();
  async function prepareVisual(scene: Scene): Promise<PreparedVisual> {
    const cached = visualCache.get(scene.id);
    if (cached) return cached;
    const run = (async () => {
      const sceneDir = path.join(c.projectDir, 'scenes', scene.id);
      let visual = forceTemplate ? undefined : sceneVisual(sceneDir, scene.kind);
      if (!visual) {
        const template = String(clipParams.template ?? '16bit');
        visual = await fallbackVisual(scene, template);
        c.log(forceTemplate
          ? `template ${template} forcado (cena de codigo reprovada/ignorada)`
          : `visual ausente na cena ${scene.id} - template ${template} renderizado`);
      }
      const isVideo = /\.(mp4|webm|mov|mkv|gif)$/i.test(visual);
      let loopPeriod = requestedLoop;
      let exactLoop = false;
      if (isVideo) {
        const loopMarker = path.join(sceneDir, 'clips', 'loop.json');
        /* a marca só vale para o clipe que a gerou (clipe refeito depois por outra rota não fecha o loop) */
        const perfectLoop = clipParams.perfectLoop !== false && fs.existsSync(loopMarker) && fs.statSync(loopMarker).mtimeMs >= fs.statSync(visual).mtimeMs - 120_000;
        if (perfectLoop) {
          const meta = await probeVideoMeta(c, visual);
          if (meta.frames > 2) {
            const trimmed = path.join(outDir, `visual-perfect-${scene.id}.mp4`);
            await ff.run(ffmpeg, ['-y', '-i', visual, '-frames:v', String(meta.frames - 1), '-an',
              '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(meta.fps), trimmed], c.signal);
            visual = trimmed;
            const d = await ff.duration(c.settings.ffprobe, trimmed);
            loopPeriod = d > 0 ? d : (meta.frames - 1) / meta.fps;
            exactLoop = true;
            c.log(`loop perfeito: ${meta.frames - 1} quadros a ${meta.fps} fps = ${loopPeriod.toFixed(3)}s`);
            /* Wan2GP: o último quadro é uma âncora "suave" (parecido, não idêntico): fusão curta esconde o resto */
            let softEnd = false;
            try { softEnd = !!(JSON.parse(fs.readFileSync(loopMarker, 'utf8')) as { template?: string }).template; } catch { /* marca antiga */ }
            if (softEnd) {
              const fused = await fuseLoop(visual, path.join(outDir, `visual-perfect-fused-${scene.id}.mp4`), 0.5);
              if (fused) { visual = fused.file; loopPeriod = fused.period; c.log(`loop do Wan2GP: fusão de 0,5 s na emenda (período ${loopPeriod.toFixed(2)} s)`); }
            }
          }
        }
        if (!exactLoop) {
          /* clipe sem último quadro igual ao primeiro (Snapgen, Flow, I2V comum): o fim FUNDE no começo */
          const D = await ff.duration(c.settings.ffprobe, visual);
          const fused = D >= 3 ? await fuseLoop(visual, path.join(outDir, `visual-loop-${scene.id}.mp4`), Math.min(1.2, Math.round((D / 4) * 100) / 100)) : undefined;
          if (fused) {
            visual = fused.file; loopPeriod = fused.period; exactLoop = true;
            c.log(`loop com fusão: clipe de ${D.toFixed(1)} s sem quadro final igual ao inicial — fim funde no começo, período ${loopPeriod.toFixed(2)} s`);
          } else {
            const loopFile = path.join(outDir, `visual-loop-${scene.id}.mp4`);
            await ff.run(ffmpeg, ['-y', '-stream_loop', '-1', '-i', visual, '-t', String(loopPeriod), '-an',
              '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', loopFile], c.signal);
            visual = loopFile;
          }
        }
      }
      return { visual, isImage: !isVideo, loopPeriod, exactLoop };
    })();
    visualCache.set(scene.id, run);
    return run;
  }

  const files: string[] = [];
  const trackNames: string[] = [];
  const visuals: Array<PreparedVisual & { seconds: number; clips?: PreparedVisual[] }> = [];
  let usedSeconds = 0;

  /* Gera uma faixa no YuE 2 (instrumental = workflow com LoRA instrumental, sem voz).
     Reaproveita a faixa já gerada com os mesmos parâmetros (retomar coletâneas longas). */
  async function generateTrack(i: number, t: MusicPlanTrack, seconds: number, seed: number): Promise<{ file: string; dur: number }> {
    const style = [c.project.musicStyle, t.style, instrumental ? 'instrumental, no vocals' : '', c.project.idea].filter(Boolean).join('; ').slice(0, 600);
    const lyrics = instrumental ? '[instrumental]' : (t.lyrics || '[instrumental]');
    const vars: Record<string, string | number> = { ...(side.vars ?? {}), style, lyrics, music_seconds: seconds, seed };
    const key = crypto.createHash('md5').update(JSON.stringify([engine === 'comfy' ? wfName : engine === 'wan2gp' ? wanTpl : 'code', vars])).digest('hex');
    const raw = path.join(outDir, `music-${i + 1}.mp3`), marker = raw + '.json';
    try {
      if (fs.existsSync(raw) && JSON.parse(fs.readFileSync(marker, 'utf8')).key === key) {
        const d = await ff.duration(c.settings.ffprobe, raw);
        if (d > 0) { c.log(`faixa ${i + 1} "${t.name}" já gerada (${d.toFixed(0)}s) — reaproveitada`); return { file: raw, dur: d }; }
      }
    } catch { /* gera de novo */ }
    c.log(`faixa ${i + 1}: "${t.name}" (${seconds}s; ${engine === 'comfy' ? wfName : engine === 'wan2gp' ? wanTpl : 'código'}) - ${style.slice(0, 80)}`);
    if (engine !== 'comfy') {
      let made: string;
      if (engine === 'code') {
        made = (await renderCodeMusic(c.settings, { mood: moodFor(c.project, clipParams), duration: seconds, out: raw.replace(/\.mp3$/, '.code.mp3'), signal: c.signal, log: c.log })).file;
      } else {
        /* o Wan2GP grava em out/music.*: gera com estilo/letra/duração desta faixa e converte para music-N.mp3 */
        const got = await wan2gpExec(o)({ ...c, step: { ...c.step, kind: 'music', params: { ...(c.step.params ?? {}), varsOverride: { style, lyrics, music_seconds: seconds, seed } } }, binding: { type: 'wan2gp', template: wanTpl } as Binding });
        made = got.files[0] ?? '';
        if (!made || !fs.existsSync(made)) throw new Error(`Wan2GP ${wanTpl} não gerou a faixa "${t.name}"`);
      }
      await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', made, '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '192k', raw], c.signal);
      fs.rmSync(made, { force: true });
      fs.writeFileSync(marker, JSON.stringify({ key, name: t.name, seconds }));
      return { file: raw, dur: await ff.duration(c.settings.ffprobe, raw) };
    }
    const pid = await client!.submit(applyVariables(wf!, vars, side.mapping));
    const entry = await client!.waitFor(pid, c.signal, (pct) => { if (pct % 20 === 0) c.log(`YuE 2 ${pct}%`); });
    const outs = collectOutputs(entry, side.outputNode);
    const audio = outs.find((f) => f.kind === 'audio') ?? outs[0];
    if (!audio) throw new Error(`YuE 2 não retornou áudio para "${t.name}"`);
    await client!.download(audio, raw);
    fs.writeFileSync(marker, JSON.stringify({ key, name: t.name, seconds }));
    return { file: raw, dur: await ff.duration(c.settings.ffprobe, raw) };
  }

  const maxAttempts = Math.max(tracks.length, Math.ceil(maxTotalSeconds / 60)) * 2;
  for (let i = 0; i < maxAttempts && usedSeconds < targetTotal; i++) {
    const remaining = maxTotalSeconds - usedSeconds;
    if (remaining < Math.min(30, maxTotalSeconds * 0.5)) break;
    /* plano esgotado e ainda abaixo do alvo: repete as faixas como variações */
    const base = tracks[i % tracks.length]!;
    const round = Math.floor(i / tracks.length);
    const t: MusicPlanTrack = round ? { ...base, name: `${base.name} ${['', 'II', 'III', 'IV', 'V', 'VI'][round] ?? round + 1}`.trim() } : base;
    let want = Math.min(trackLen(t), remaining);
    /* última faixa: não deixa um resto curto demais no fim */
    if (remaining - want < Math.min(60, minTrack) && remaining - want > 0 && usedSeconds + want >= minTotalSeconds) want = Math.min(300, remaining);
    let got = await generateTrack(i, t, want, (seedBase + i) % 2147483647);
    if (got.dur < Math.min(want * 0.6, 45)) {
      c.log(`faixa ${i + 1} saiu curta (${got.dur.toFixed(0)}s de ${want}s) — gerando de novo com outro seed`);
      got = await generateTrack(i, t, want, (seedBase + i + 7919) % 2147483647);
    }
    /* sem silêncio no fim: a faixa dura o que o YuE gerou (no máximo o pedido), com fade */
    const trackSeconds = Math.round(Math.min(got.dur, want) * 1000) / 1000;
    if (trackSeconds < Math.min(20, want * 0.5)) { c.log(`faixa ${i + 1} descartada (${trackSeconds.toFixed(0)}s)`); continue; }
    /* clipe musical com a sua pasta: vários clipes curtos e distintos por faixa (4–8 s),
       com rotação do pool entre faixas — nenhum clipe se repete dentro da mesma música. */
    let trackVisuals: PreparedVisual[];
    if (clipSeconds > 0) {
      const n = Math.max(1, Math.ceil(trackSeconds / clipSeconds));
      trackVisuals = [];
      const start = (i * n) % scenes.length;
      for (let k = 0; k < n; k++) trackVisuals.push(await prepareVisual(scenes[(start + k) % scenes.length]!));
      if (n > scenes.length) c.log(`aviso: ${n} clipes pedidos na faixa ${i + 1}, mas só há ${scenes.length} cenas — alguns podem se repetir nesta faixa`);
      else c.log(`faixa ${i + 1}: ${n} clipes únicos de ${clipSeconds}s (rotação a partir da cena ${start + 1})`);
    } else {
      const scene = perTrack ? (scenes[i % scenes.length] ?? first) : first;
      trackVisuals = [await prepareVisual(scene)];
    }
    const prep = trackVisuals[0]!;
    const exact = path.join(outDir, `music-${i + 1}.loop.mp3`);
    await ff.run(ffmpeg, ['-y', '-i', got.file, '-t', trackSeconds.toFixed(3), '-af', `afade=t=in:d=0.4,afade=t=out:st=${Math.max(0, trackSeconds - 2.5).toFixed(2)}:d=2.5`,
      '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '192k', exact], c.signal);
    files.push(exact);
    trackNames.push(t.name);
    visuals.push({ ...prep, seconds: trackSeconds, clips: trackVisuals });
    usedSeconds += trackSeconds;
    c.log(`coletânea: ${(usedSeconds / 60).toFixed(1)} de ${(targetTotal / 60).toFixed(1)} min`);
  }
  if (usedSeconds < minTotalSeconds) c.log(`aviso: a coletânea ficou com ${(usedSeconds / 60).toFixed(1)} min (mínimo pedido ${(minTotalSeconds / 60).toFixed(1)} min)`);
  if (client && server?.freeAfter) await client.freeMemory();
  if (files.length === 0) throw new Error('nenhuma faixa gerada');

  const playlist = path.join(outDir, 'playlist.mp3');
  if (files.length === 1) fs.copyFileSync(files[0]!, playlist);
  else {
    const list = path.join(outDir, 'music-list.txt');
    fs.writeFileSync(list, files.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join('\n'), 'utf8');
    await ff.run(ffmpeg, ['-y', '-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'libmp3lame', '-b:a', '192k', playlist], c.signal);
  }
  const total = visuals.reduce((sum, v) => sum + v.seconds, 0);
  /* lista de faixas com o início de cada uma (capítulos do YouTube na etapa de SEO) */
  { let at = 0; const mmss = (s: number) => `${s >= 3600 ? Math.floor(s / 3600) + ':' : ''}${String(Math.floor((s % 3600) / 60)).padStart(s >= 3600 ? 2 : 1, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    fs.writeFileSync(path.join(outDir, 'tracklist.txt'), trackNames.map((n, i) => { const line = `${mmss(at)} ${n}`; at += visuals[i]!.seconds; return line; }).join('\n') + '\n', 'utf8'); }
  c.log(`playlist: ${files.length} faixas = ${total.toFixed(3)}s (${perTrack ? 'um loop por faixa' : 'mesmo loop para todas'})`);

  /* Cada faixa tem o seu segmento visual; o mesmo loop pode ser repetido. */
  const segments: string[] = [];
  for (let i = 0; i < visuals.length; i++) {
    const v = visuals[i]!;
    const seg = path.join(outDir, `visual-${i + 1}.mp4`);
    if (clipSeconds > 0 && v.clips && v.clips.length > 1) {
      /* faixa montada com N clipes distintos de 4–8 s (cada cena usada uma única vez na faixa) */
      const parts: string[] = [];
      let used = 0;
      for (let k = 0; k < v.clips.length; k++) {
        const pv = v.clips[k]!;
        const dur = Math.min(clipSeconds, v.seconds - used);
        if (dur <= 0.1) break;
        const part = path.join(outDir, `visual-${i + 1}-part-${k}.mp4`);
        const inputPart = pv.isImage ? ['-loop', '1', '-framerate', '30', '-i', pv.visual] : ['-i', pv.visual];
        await ff.run(ffmpeg, ['-y', ...inputPart, '-t', dur.toFixed(3), '-an',
          '-vf', 'scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=30,setsar=1',
          '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', part], c.signal);
        parts.push(part); used += dur;
      }
      const listFile = path.join(outDir, `visual-${i + 1}-list.txt`);
      fs.writeFileSync(listFile, parts.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'), 'utf8');
      await ff.run(ffmpeg, ['-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', seg], c.signal);
    } else {
      const input = v.isImage ? ['-loop', '1', '-framerate', '30', '-i', v.visual] : ['-stream_loop', '-1', '-i', v.visual];
      await ff.run(ffmpeg, ['-y', ...input, '-t', v.seconds.toFixed(3), '-an',
        '-vf', 'scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=30,setsar=1',
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', seg], c.signal);
    }
    segments.push(seg);
  }
  const visualFull = path.join(outDir, 'visual-full.mp4');
  if (segments.length === 1) fs.copyFileSync(segments[0]!, visualFull);
  else await ff.concat(ffmpeg, segments, visualFull, c.signal);

  const ass = path.join(outDir, 'songs.ass');
  const assTime = (sec: number) => {
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return `${h}:${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`;
  };
  let start = 0;
  const events = trackNames.map((name, i) => {
    const end = start + visuals[i]!.seconds;
    const text = `♪ ${name}`.replace(/\\/g, '\\\\').replace(/\{/g, '\\{').replace(/\}/g, '\\}').replace(/\n/g, '\\N');
    const line = `Dialogue: 0,${assTime(start)},${assTime(end)},Song,,0,0,0,,{\\pos(70,70)}${text}`;
    start = end;
    return line;
  }).join('\n');
  fs.writeFileSync(ass, `[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\nWrapStyle: 2\nScaledBorderAndShadow: yes\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Song,Arial,54,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,1,0,0,0,100,100,0,0,1,2,0,7,70,70,70,1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n${events}\n`, 'utf8');

  const final = primaryFile('edit', c);
  const waveform = c.project.waveform ?? 'line';
  const color = hexColor(c.project.waveformColor);
  const colorHex = '0x' + color.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
  const encode = ['-t', total.toFixed(3), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', final];
  const base = `[0:v]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,setpts=PTS-STARTPTS[base];`;
  try {
    if (waveform === 'none') {
      await ff.run(ffmpeg, ['-y', '-i', visualFull, '-i', playlist, '-filter_complex', `${base}[base]subtitles='${ff.filterPath(ass)}'[v]`, '-map', '[v]', '-map', '1:a', ...encode], c.signal);
    } else if (isAppVisualizer(waveform)) {
      /* espectro desenhado pelo app: quadros RGBA por pipe (entrada 2), sobrepostos ao vídeo */
      const box = visualizerBox(waveform), rate = 22050;
      const samples = await decodeMono(ffmpeg, playlist, rate, c.signal);
      const filter = `${base}[2:v]format=rgba[w];[base][w]overlay=${box.x}:${box.y}:shortest=1,subtitles='${ff.filterPath(ass)}'[v]`;
      const p = spawn(ff.resolveBin(ffmpeg), ['-y', '-loglevel', 'error', '-i', visualFull, '-i', playlist, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${box.w}x${box.h}`, '-r', '30', '-i', 'pipe:0',
        '-filter_complex', filter, '-map', '[v]', '-map', '1:a', ...encode], { stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true });
      let err = '';
      p.stderr!.on('data', (d) => { err = (err + String(d)).slice(-1500); });
      p.stdin!.on('error', () => { /* ffmpeg terminou antes: o erro vem no código de saída */ });
      const done = new Promise<number | null>((r) => p.on('close', r));
      c.signal?.addEventListener('abort', () => p.kill(), { once: true });
      await writeVisualizer(p.stdin!, samples, rate, { style: waveform, seconds: total, fps: 30, color: c.project.waveformColor, signal: c.signal }).catch((e) => { p.kill(); throw e; });
      const code = await done;
      if (code !== 0) throw new Error(`ffmpeg ${code}: ${err.slice(-300)}`);
    } else {
      const wfMode = waveform === 'bar' || waveform === 'p2p' ? 'p2p' : waveform === 'dot' ? 'point' : waveform === 'line' ? 'line' : 'cline';
      const wfHeight = waveform === 'bar' || waveform === 'p2p' ? 260 : waveform === 'dot' ? 180 : 220;
      const filter = base +
        `[1:a]showwaves=s=1800x${wfHeight}:mode=${wfMode}:scale=sqrt:rate=30:colors=${colorHex},format=rgb24,` +
        `colorlevels=rimax=0.45:gimax=0.45:bimax=0.45,colorkey=black:0.10:0.04[w];` +
        `[base][w]overlay=60:H-h-40,subtitles='${ff.filterPath(ass)}'[v]`;
      await ff.run(ffmpeg, ['-y', '-i', visualFull, '-i', playlist, '-filter_complex', filter, '-map', '[v]', '-map', '1:a', ...encode], c.signal);
    }
  } catch (e) {
    c.log(`waveform falhou (${(e as Error).message.slice(0, 120)}) - gerando sem waveform`);
    const base = `[0:v]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,subtitles='${ff.filterPath(ass)}'[v]`;
    await ff.run(ffmpeg, ['-y', '-i', visualFull, '-i', playlist, '-filter_complex', base, '-map', '[v]', '-map', '1:a',
      '-t', total.toFixed(3), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', final], c.signal);
  }
  c.log(`clipe musical pronto: ${total.toFixed(2)}s em ${files.length} faixas (${perTrack ? 'um loop por faixa' : 'loop único'}, música: ${engine === 'comfy' ? wfName : engine === 'wan2gp' ? wanTpl : 'código'}), waveform ${waveform}, ${c.project.aspect}`);
  return { files: [final] };
}

/** Envia o vídeo final de um projeto ao YouTube pela conta Google das Automações e grava out/publish.json. */
export async function uploadProjectToYouTube(s: import('../shared/types').Settings, p: import('../shared/types').Project, projectDir: string, o: { account?: string; visibility?: 'UNLISTED' | 'PRIVATE' | 'PUBLIC'; log: (l: string) => void; signal?: AbortSignal }): Promise<{ file: string; url?: string }> {
  const outDir = path.join(projectDir, 'out');
  const video = path.join(outDir, 'final.mp4');
  if (!fs.existsSync(video)) throw new Error('o projeto ainda não tem o vídeo final (renderize antes de enviar)');
  const acc = flowAccount(s, o.account || s.automations?.youtubeAccount || undefined);
  const port = await ensureFlowBrowser(s, acc.id, o.log);
  const meta = uploadMeta(outDir, p.name);
  o.log(`YouTube: conta ${acc.label}${acc.email ? ` (${acc.email})` : ''} · ${o.visibility ?? 'UNLISTED'}`);
  const r = await youtubeUpload({ port, file: video, title: meta.title, description: meta.description, thumbnail: meta.thumbnail, tags: meta.tags, visibility: o.visibility ?? 'UNLISTED', log: o.log, signal: o.signal, debugDir: path.join(outDir, 'youtube-debug'), uploadUrl: s.automations && (s.automations as { youtubeUploadUrl?: string }).youtubeUploadUrl });
  /* publish.json guarda um registro por canal/plataforma (array); leitores antigos veem o último item */
  appendPublish(projectDir, { platform: 'youtube', channelId: p.channelId, account: acc.id, visibility: o.visibility ?? 'UNLISTED', title: meta.title, url: r.url ?? null, studioUrl: r.studioUrl, at: new Date().toISOString() });
  return { file: path.join(outDir, 'publish.json'), url: r.url };
}

const builtinExec = (o: ExecutorOptions): Executor => async (c) => {
  const tool = (c.binding as Extract<Binding, { type: 'builtin' }>).tool;
  if (tool === 'clip-musical') return clipMusical(c, o);
  if (tool === 'viggle-remake') return viggleRemake(c, o);
  if (tool === 'guru-motion') return guruMotionClone(c, o);
  if (tool === 'guru-motion-frames') return guruMotionClone(c, o, true);
  if (tool === 'h3-character-swap') return h3SwapRefine(c, o);
  if (tool === 'kit-film') return kitFilm(c);
  const scenes = c.project.scenes;
  const dirOf = (s: Scene) => path.join(c.projectDir, 'scenes', s.id);
  if (tool === 'whisper' || tool === 'estimate-words') {
    if (!c.scene || !c.sceneDir) throw new Error('transcrição é por cena');
    const audio = sceneAudio(c.sceneDir);
    if (!audio) throw new Error('cena sem áudio de narração');
    const out = wordsPath(c.sceneDir);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    if (tool === 'whisper') {
      const script = path.join(o.toolsDir ?? path.resolve(__dirname, '../../tools'), 'whisper_words.py');
      let cfg = c.settings.whisper ?? { python: 'python', model: 'small', device: 'cpu' };
      const prompt = (c.scene.subtitle?.trim() || c.scene.narration || '').trim();
      let w;
      try {
        /* sem VAD e com o roteiro como prompt: o tempo é o do áudio e a grafia vem do texto */
        w = await transcribe(cfg, script, audio, out, c.project.language, c.signal, { prompt, noVad: true });
      } catch (e) {
        const msg = (e as Error).message;
        /* primeira execução sem faster-whisper: instala num venv isolado e tenta de novo */
        if (cfg.autoInstall === false || !/faster-whisper|No module|ModuleNotFound|não foi possível executar|ENOENT|python/i.test(msg)) throw e;
        c.log(`Whisper indisponível (${msg.slice(0, 140)}) → instalando faster-whisper…`);
        const inst = await ensureWhisper(c.settings, { log: c.log, signal: c.signal });
        cfg = { ...cfg, python: inst.python, device: 'cpu' };
        w = await transcribe(cfg, script, audio, out, c.project.language, c.signal, { prompt, noVad: true });
      }
      /* grava com a marca do áudio: se a narração mudar, o arquivo é inválido */
      const stamped = stampWords(w, audio, await ff.duration(c.settings.ffprobe, audio));
      fs.writeFileSync(out, JSON.stringify(stamped, null, 1));
      c.log(`whisper: ${w.words.length} palavras (sem VAD, roteiro como prompt)`);
    } else {
      const dur = await ff.duration(c.settings.ffprobe, audio);
      fs.writeFileSync(out, JSON.stringify(estimateWords(c.scene.narration, dur > 0 ? dur : c.scene.durationSec ?? 4), null, 1));
      c.log('tempos das palavras estimados (sem Whisper)');
    }
    return { files: [out] };
  }
  if (tool === 'subtitles') {
    /* legendas desligadas no projeto (padrão dos projetos novos): não gera .srt; o lyric video sempre tem a letra */
    if (c.project.subtitles === 'off' && !isLyricVideo(c.project)) {
      fs.rmSync(primaryFile('subtitles', c), { force: true });
      c.log('legendas desligadas neste projeto (ligue no editor, cartão "Legendas", e use "Renderizar final")');
      return { files: [] };
    }
    /* UM RELÓGIO SÓ: a duração de cada cena vem da timeline (a mesma que a montagem usa) */
    await transcribeClipSpeech(c, o);
    const timeline = await ensureTimeline(c.settings, c.projectDir, c.project);
    const pairs = timeline.scenes
      .map((ts) => ({ ts, scene: scenes.find((s) => s.id === ts.id) }))
      .filter((x): x is { ts: typeof timeline.scenes[number]; scene: Scene } => !!x.scene);
    const items: Array<{ scene: Scene; seconds: number; words?: ff.SubWord[] }> = [];
    if (isLyricVideo(c.project)) {
      for (const { ts, scene } of pairs) items.push({ scene, seconds: ts.seconds });
      const file = primaryFile('subtitles', c);
      ff.writeSrt(file, items);
      return { files: [file] };
    }
    /* WHISPER NO STEM FINAL: transcreve a narração concatenada (a mesma que entra no vídeo)
       uma vez, sem VAD e com o roteiro como prompt, e recorta as palavras por cena pela timeline.
       O stem também é o áudio do QA de sincronia. */
    const byScene = new Map<string, ff.SubWord[]>();
    let stem: string | undefined;
    let segs: Segment[] = [];
    if (pairs.some(({ ts }) => ts.audio)) {
      try {
        stem = await buildNarrationStem(c.settings, c.projectDir, c.project, timeline, c.signal);
        segs = await speechSegments(c.settings.ffmpeg, stem, c.signal);
      } catch (e) {
        if (c.signal.aborted) throw e;
        c.log(`aviso: stem de narração indisponível (${(e as Error).message.slice(0, 140)})`);
      }
    }
    const cfg = c.settings.whisper;
    const fresh = pairs.length > 0 && pairs.every(({ ts, scene }) => {
      const dir = dirOf(scene);
      return wordsFresh(readWords(wordsPath(dir)), sceneAudio(dir), ts.seconds);
    });
    if (cfg && stem && pairs.length && !fresh) {
      try {
        const script = path.join(o.toolsDir ?? path.resolve(__dirname, '../../tools'), 'whisper_words.py');
        const prompt = pairs.map(({ scene }) => (scene.subtitle?.trim() || scene.narration || '').trim()).filter(Boolean).join('\n');
        const outFile = path.join(c.outDir, 'narration.stem.words.json');
        let useCfg = cfg;
        let w;
        try {
          w = await transcribe(useCfg, script, stem, outFile, c.project.language, c.signal, { prompt, noVad: true });
        } catch (e) {
          const msg = (e as Error).message;
          if (useCfg.autoInstall === false || !/faster-whisper|No module|ModuleNotFound|não foi possível executar|ENOENT|python/i.test(msg)) throw e;
          c.log(`Whisper indisponível (${msg.slice(0, 140)}) → instalando faster-whisper…`);
          const inst = await ensureWhisper(c.settings, { log: c.log, signal: c.signal });
          useCfg = { ...useCfg, python: inst.python, device: 'cpu' };
          w = await transcribe(useCfg, script, stem, outFile, c.project.language, c.signal, { prompt, noVad: true });
        }
        for (const { ts, scene } of pairs) {
          const dir = dirOf(scene);
          /* recorta pela timeline e ancora o início/fim da cena na fala real do stem */
          const cut = snapSceneWords(cutWords(w.words, ts.start, ts.start + ts.seconds), segs, ts.start, ts.seconds);
          byScene.set(ts.id, cut);
          const target = wordsPath(dir);
          fs.mkdirSync(path.dirname(target), { recursive: true });
          const data = stampWords({
            language: w.language, text: (scene.subtitle?.trim() || scene.narration || '').trim(),
            words: cut, source: 'align', sceneStart: ts.start,
          }, sceneAudio(dir), ts.seconds);
          fs.writeFileSync(target, JSON.stringify(data, null, 1));
        }
        c.log(`whisper no stem final: ${w.words.length} palavras (sem VAD, roteiro como prompt) · recortadas em ${pairs.length} cena(s) pela timeline`);
      } catch (e) {
        if (c.signal.aborted) throw e;
        c.log(`aviso: whisper no stem falhou (${(e as Error).message.slice(0, 160)}) — usando as palavras por cena`);
      }
    }
    for (const { ts, scene } of pairs) items.push({ scene, seconds: ts.seconds, words: byScene.get(ts.id) ?? readWords(wordsPath(dirOf(scene)))?.words });
    const file = primaryFile('subtitles', c);
    /* tempos reais das palavras (Whisper) quando houver; .ass com o tipo e a posição escolhidos no editor */
    const words = ff.subtitleWords(items);
    const st = c.project.subtitleStyle ?? { burn: false, position: 'bottom' as const, size: 46, color: '#ffffff', box: true };
    const size = ff.resolution(c.project.aspect ?? '16:9');
    ff.writeSrtFromWords(file, words, size.h > size.w ? 4 : 6);
    const ass = file.replace(/\.srt$/i, '.ass');
    fs.writeFileSync(ass, ff.buildAss(words, st, size));
    c.log(`legendas: ${words.length} palavras · tipo ${ff.subtitleKind(st)} · ${st.position === 'top' ? 'em cima' : st.position === 'middle' ? 'no meio' : st.position === 'instagram' ? 'altura Instagram' : 'embaixo'}`);
    /* QA DE SINCRONIA: mede o início de cada cue no stem de narração (o áudio que vai ao ar) */
    if (stem && words.length) {
      try {
        const qa = await checkSync(c.settings.ffmpeg, stem, words, timeline, c.outDir, c.signal, segs);
        c.log(syncQaLine(qa));
        if (!qa.ok && c.step.params.qaStrict === true) throw new Error(`QA de sincronia reprovado (limite ${qa.limit} s): ${syncQaLine(qa)}`);
      } catch (e) {
        if (c.signal.aborted || (e as Error).message.startsWith('QA de sincronia')) throw e;
        c.log(`aviso: QA de sincronia não medido (${(e as Error).message.slice(0, 140)})`);
      }
    }
    return { files: [file, ass] };
  }
  if (tool === 'library-music') {
    const dir = path.join(c.settings.workspace, 'library', 'music');
    const list = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.(mp3|wav|m4a|ogg)$/i.test(f)).sort() : [];
    if (list.length === 0) { c.log('biblioteca de músicas vazia (coloque arquivos em library/music)'); return { files: [] }; }
    const wanted = String((c.step.params as Record<string, unknown> | undefined)?.file ?? '').trim();
    const byName = wanted ? (list.find((f) => f === wanted) ?? list.find((f) => f.toLowerCase().includes(wanted.toLowerCase()))) : undefined;
    /* história/remix: a faixa cujo nome mais combina com o briefing musical (época, instrumentos, climas) — não sorteio */
    const byBrief = !byName && wantsScore(c.project) ? (() => {
      const kw = briefKeywords(musicBrief(c.project));
      const score = (f: string) => kw.filter((w) => f.toLowerCase().includes(w)).length;
      const best = [...list].sort((a, b) => score(b) - score(a))[0];
      if (best && score(best) > 0) { c.log(`trilha da biblioteca pelo briefing: ${best}`); return best; }
      return undefined;
    })() : undefined;
    const pick = byName ?? byBrief ?? list[parseInt(crypto.createHash('md5').update(c.project.id).digest('hex').slice(0, 6), 16) % list.length]!;
    const dest = path.join(c.outDir, 'music' + path.extname(pick));
    fs.copyFileSync(path.join(dir, pick), dest);
    return { files: [dest] };
  }
  if (tool === 'silence-trim') {
    const files: string[] = [];
    for (const s of scenes) { const a = sceneAudio(dirOf(s)); if (a) files.push(await trimNarration(c, a)); }
    return { files };
  }
  if (tool === 'assemble') {
    const params = (c.step.params ?? {}) as Record<string, unknown>;
    /* a montagem lê a MESMA timeline que as legendas, os capítulos e a thumb */
    await transcribeClipSpeech(c, o);
    const timeline = await ensureTimeline(c.settings, c.projectDir, c.project);
    const segDir = path.join(c.outDir, 'segments');
    try { fs.rmSync(segDir, { recursive: true, force: true }); } catch { /* arquivos imutáveis: sobrescreve com -y */ }
    fs.mkdirSync(segDir, { recursive: true });
    const segs: Array<{ file: string; seconds: number; transition?: SceneEffects['transition']; transitionSec?: number }> = [];
    /* NOME DO PERSONAGEM (dramas, não quadrinho): na primeira cena em que ele fala */
    let scriptMd = ''; try { scriptMd = fs.readFileSync(path.join(c.projectDir, 'script.md'), 'utf8'); } catch { /* sem roteiro */ }
    const wantCards = c.project.nameCards && !/quadrinho|comic/i.test(`${c.project.skillId ?? ''} ${c.project.routeId ?? ''}`);
    const fromScript = wantCards ? scriptCards(scriptMd) : [];
    /* o roteiro pediu cartelas (nome · papel, lugares): valem elas, no instante pedido; senão, o nome de quem fala */
    const cards = !wantCards ? new Map<string, { name: string; role?: string }>()
      : fromScript.length ? scriptCardPlan(fromScript, plannedStarts(scenes))
        : nameCardPlan(c.project, scenes);
    if (cards.size) c.log(`nome na tela: ${[...cards.values()].map((x) => x.name).join(', ')}`);
    const contJoins = /remix/i.test(c.project.skillId ?? '') && c.project.refVideo?.edit && remixTargets(c.project.refVideo.edit, Number(c.project.refVideo.durationSec)).length === c.project.scenes.length ? continuousJoins(c.project.refVideo.edit, Number(c.project.refVideo.durationSec)) : [];
    for (const s of scenes) {
      const dir = dirOf(s);
      /* a montagem usa os QUADROS da timeline: o arquivo fecha na mesma duração que a legenda lê */
      const ts = timeline.scenes.find((x) => x.id === s.id);
      const seconds = ts?.seconds ?? await sceneSeconds(c, s, dir);
      const frames = ts?.frames ?? Math.max(1, Math.round(seconds * PROJECT_FPS));
      let visual = sceneVisual(dir, s.kind);
      if (!visual) {
        visual = await fallbackCard(c.settings.ffmpeg, s, c.project.aspect, c.signal);
        c.log(`cena ${s.index} (${s.kind}) sem visual — usando cartão com o título`);
      }
      let loop: boolean | undefined;
      if (visual && /\.(mp4|webm|mov|mkv|gif)$/i.test(visual)) {
        const vd = await ff.duration(c.settings.ffprobe, visual);
        /* só repete se o clipe for realmente mais curto que a cena (evita loop de 1 frame) */
        loop = !(vd > 0 && vd - (s.trimStart ?? 0) + 0.05 >= seconds);
      }
      const out = path.join(segDir, `${String(s.index).padStart(3, '0')}.mp4`);
      const sfxFile = path.join(dir, 'audio', 'sfx.wav');
      const sfxOk = sfx.validWav(sfxFile);
      if (!sfxOk && fs.existsSync(sfxFile)) c.log(`aviso: ${s.id}/audio/sfx.wav inválido (vazio ou corrompido) — cena montada sem efeitos sonoros; refaça "Efeitos sonoros" nesta cena para recuperá-los`);
      /* INVERTER: a cena toca de trás para frente. Prepara um arquivo finito do tamanho exato
         da cena e o inverte — `reverse` sobre fluxo infinito (loop) travaria. */
      if (s.transform?.reverse && visual && /\.(mp4|webm|mov|mkv|gif)$/i.test(visual)) {
        const cut = path.join(c.outDir, `visual-cut-${s.id}.mp4`);
        const rev = path.join(c.outDir, `visual-rev-${s.id}.mp4`);
        const dur = seconds.toFixed(6);
        const trim = s.trimStart && s.trimStart > 0 ? ['-ss', s.trimStart.toFixed(3)] : [];
        try {
          await ff.run(c.settings.ffmpeg, ['-y', ...(loop ? ['-stream_loop', '-1'] : []), ...trim, '-i', visual, '-t', dur, '-an',
            '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', cut], c.signal);
          await ff.run(c.settings.ffmpeg, ['-y', '-i', cut, '-vf', 'reverse', '-an',
            '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', rev], c.signal);
          visual = rev; loop = false;
        } catch (e) {
          if (c.signal.aborted) throw e;
          c.log(`aviso: não consegui inverter ${s.id} (${(e as Error).message.slice(0, 120)})`);
        } finally { fs.rmSync(cut, { force: true }); }
      }
      /* vídeo de referência: o ritmo medido nele (corte seco / fade / fusão) vira a transição padrão da montagem */
      const effects = autoMotion(s, editParamsFromRef(c.project, params));
      /* REMIX: duas cenas que são partes do MESMO plano do original (plano longo dividido) se juntam com corte seco — a fusão
         deixava uma imagem fantasma no meio do plano (gatos na cozinha, 7,5 s) */
      if (effects && contJoins[c.project.scenes.indexOf(s)]) { effects.transition = 'none'; effects.transitionSec = 0; }
      /* cena sem fala: o audio tem de vir do PROPRIO CLIPE (narration.wav pode nao existir e a cena ficava muda) */
      /* cena COM texto mas SEM arquivo de narração (drama de vídeo com fala nativa: Guru/H3/PixVerse com áudio):
         a fala está DENTRO do clipe — usar o som dele. Antes o segmento saía mudo e o vídeo ficava só com a música. */
      const isClip = !!visual && /\.(mp4|webm|mov|mkv)$/i.test(visual);
      const narrFile = sceneAudio(dir);
      /* fala EXTRAÍDA do clipe (.from-video): o narration.wav pode estar cortado na duração planejada — o som vem do clipe inteiro */
      const fromClip = fs.existsSync(path.join(dir, 'audio', '.from-video'));
      const clipAudio = isClip && (!String(s.narration ?? '').trim() || !narrFile || fromClip)
        && await ff.hasAudioStream(c.settings.ffprobe, visual!, c.signal).catch(() => false) ? visual : undefined;
      const narrVol = c.project.tracks?.narration?.muted ? 0 : c.project.narrationVolume;
      const noVoice = s.audioOverride?.contract === 'musica' || s.audioOverride?.contract === 'silencio';
      const sfxVol = c.project.tracks?.sfx?.muted ? 0 : (c.project.sfxVolume ?? SFX_DEFAULT_VOLUME);
      /* PENSAMENTO: eco leve só nos trechos de voz interior (cena inteira ou os planos marcados) */
      let segAudio = clipAudio ?? narrFile;
      /* fala nativa do clipe baixa demais (sussurro do H3) sumia sob trilha/efeitos: nivela pelo trecho das palavras */
      if (segAudio && fromClip && String(s.narration ?? '').trim()) {
        const ws = readWords(wordsPath(dir))?.words ?? [];
        if (ws.length) {
          try {
            const lv = await ff.levelSpeech(c.settings.ffmpeg, segAudio, path.join(segDir, `voice-${s.id}.wav`), ws[0].start, ws[ws.length - 1].end, c.signal);
            if (lv) { segAudio = lv.file; c.log(`cena ${s.index}: fala baixa no clipe (${lv.mean.toFixed(1)} dB) — voz +${lv.gain.toFixed(1)} dB`); }
          } catch (e) { if (c.signal.aborted) throw e; c.log(`aviso: não consegui nivelar a fala de ${s.id}`); }
        }
      }
      const tr = thoughtRanges(s, seconds);
      if (tr.length && segAudio) {
        const wet = path.join(segDir, `thought-${s.id}.wav`);
        try { await ff.thoughtVoice(c.settings.ffmpeg, segAudio, wet, tr, c.signal); segAudio = wet; c.log(`cena ${s.index}: voz de pensamento (eco) em ${tr.map(([a, b]) => `${a.toFixed(1)}–${b.toFixed(1)} s`).join(', ')}`); }
        catch (e) { if (c.signal.aborted) throw e; c.log(`aviso: eco do pensamento falhou em ${s.id} — vai sem eco`); }
      }
      const card = cards.get(s.id);
      let nameCard: { file: string; subFile?: string } | undefined;
      if (card) {
        nameCard = { file: path.join(segDir, `name-${s.id}.txt`) };
        fs.writeFileSync(nameCard.file, card.name.toUpperCase());
        if (card.role) { nameCard.subFile = path.join(segDir, `role-${s.id}.txt`); fs.writeFileSync(nameCard.subFile, card.role); }
      }
      await ff.makeSegment(c.settings.ffmpeg, { nameCard, visual, audio: segAudio, seconds, frames, fps: PROJECT_FPS, effects, loop, sfx: sfxOk ? sfxFile : undefined, sfxVolume: sfxVol, trimStart: s.trimStart, narrationVolume: noVoice ? 0 : narrVol, muted: !!s.audio?.muted, mirror: !!s.transform?.mirror }, out, c.project.aspect, c.signal);
      segs.push({ file: out, seconds, transition: effects?.transition, transitionSec: effects?.transitionSec });
      c.log(`segmento ${s.index}/${scenes.length} ok`);
    }
    if (segs.length === 0) throw new Error('nenhuma cena para montar');
    const final = primaryFile('edit', c);
    const raw = path.join(c.outDir, 'raw.mp4');
    const nTr = segs.slice(0, -1).filter((x) => x.transition && x.transition !== 'none').length;
    await ff.concatWithTransitions(c.settings.ffmpeg, segs, raw, c.signal);
    if (nTr) c.log(`${nTr} transição(ões) aplicada(s) entre cenas`);
    /* acabamento do vídeo inteiro (filtro, vinheta, grão, letterbox) */
    const fin = [...ff.segmentFilters(c.project.fxSegments, segs.reduce((a, x) => a + x.seconds, 0)), ...ff.finalFilters(c.project.finalEffects)];
    if (fin.length) {
      const graded = path.join(c.outDir, 'raw.graded.mp4');
      await ff.run(c.settings.ffmpeg, ['-y', '-i', raw, '-vf', [...fin, 'format=yuv420p'].join(','), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-c:a', 'copy', graded], c.signal);
      try { fs.renameSync(graded, raw); } catch { fs.copyFileSync(graded, raw); fs.rmSync(graded, { force: true }); }
      c.log(`acabamento do vídeo final: ${fin.length} filtro(s)`);
    }
    /* só áudio: out/ também tem marcadores (ex.: music-source.json) e listas de faixas */
    /* a trilha MAIS NOVA (trocar de provedor deixa music.wav velha ao lado de music.mp3 nova) */
    const music = fs.readdirSync(c.outDir).filter((f) => /^music.(mp3|wav|m4a|ogg|flac|aac)$/i.test(f))
      .sort((a, b) => fs.statSync(path.join(c.outDir, b)).mtimeMs - fs.statSync(path.join(c.outDir, a)).mtimeMs)[0];
    /* volume da trilha: o do editor (projeto) vence o da rota; 0 = mudo (mudo da faixa também) */
    /* sem trilha (opção do projeto, ou a skill de lutas, que não gera música — 30/12): uma music.* velha em out/ não entra */
    const musicVol = c.project.musicOff || /lutas/.test(String(c.project.skillId ?? c.project.routeId ?? '')) || c.project.tracks?.music?.muted ? 0 : (c.project.musicVolume ?? Number(params.musicVolume ?? 0.05));
    /* TRILHA REATIVA (histórias): o volume sobe e desce com a intensidade de cada cena, na timeline real */
    const env = music && musicVol > 0 && wantsScore(c.project) && c.project.reactiveScore !== false && params.reactiveScore !== false ? scoreEnvelope(c.project, timeline) : undefined;
    if (env) c.log(`trilha reativa: ${env.changes} mudança(s) de intensidade, ${env.peaks} pico(s) de tensão`);
    if (music && musicVol > 0) await ff.mixMusic(c.settings.ffmpeg, raw, path.join(c.outDir, music), final, c.signal, musicVol, env?.expr);
    else { if (music) c.log('trilha sonora no mudo'); fs.copyFileSync(raw, final); }
    /* ACABAMENTO DE CINEMA (cinema.ts): cor, nitidez leve, granulação e cartela de título — antes das legendas */
    { const cm = cinemaOf(c.project);
      if (cm.on && (cm.grade !== 'none' || cm.titleCard || cm.grain || cm.sharpen)) {
        try {
          const { w: fw, h: fh } = ff.resolution(c.project.aspect);
          let title: { file: string; start: number; seconds: number } | undefined;
          if (cm.titleCard) {
            let md = ''; try { md = fs.readFileSync(path.join(c.projectDir, 'script.md'), 'utf8'); } catch { /* sem roteiro */ }
            const at = titleCardAt(timeline.scenes[0]?.seconds ?? 0, timeline.total);
            if (at) { const tf = path.join(c.outDir, 'title-card.txt'); fs.writeFileSync(tf, episodeTitle(md, c.project.name).toUpperCase()); title = { file: tf, ...at }; }
          }
          const tmp = path.join(c.outDir, 'final.cine.mp4');
          const filters = ff.cinemaFinishFilters({ grade: gradeFilters(cm.grade), sharpen: cm.sharpen, grain: cm.grain, w: fw, h: fh, title });
          await ff.cinemaFinish(c.settings.ffmpeg, final, tmp, filters, c.signal);
          /* TRAVA DE BRILHO: o acabamento não pode escurecer o vídeo (o abacaxi caiu de Y 78 para 43) */
          const yIn = await ff.meanLuma(c.settings.ffmpeg, final, c.signal), yOut = await ff.meanLuma(c.settings.ffmpeg, tmp, c.signal);
          const g = exposureFix(yIn, yOut);
          if (g > 1) {
            c.log(`acabamento escureceu (Y ${yIn.toFixed(0)} → ${yOut.toFixed(0)}): refazendo com gamma ${g}`);
            await ff.cinemaFinish(c.settings.ffmpeg, final, tmp, [...filters.slice(0, gradeFilters(cm.grade).length), `eq=gamma=${g}`, ...filters.slice(gradeFilters(cm.grade).length)], c.signal);
          }
          try { fs.renameSync(tmp, final); } catch { fs.copyFileSync(tmp, final); fs.rmSync(tmp, { force: true }); }
          c.log(`🎬 acabamento de cinema: cor "${cm.grade}"${cm.sharpen ? ', nitidez' : ''}${cm.grain ? ', granulação' : ''}${title ? `, cartela de título em ${title.start.toFixed(1)} s` : ''} (CRF 16)`);
        } catch (e) { if (c.signal.aborted) throw e; c.log(`⚠ acabamento de cinema ignorado: ${(e as Error).message.slice(0, 200)}`); }
      } }
    const srt = primaryFile('subtitles', c);
    /* 'burn' no projeto já pede legenda gravada (antes exigia também subtitleStyle.burn e o .srt ficava de fora) */
    if ((c.project.subtitleStyle?.burn || c.project.subtitles === 'burn') && c.project.subtitles !== 'off' && c.project.subtitles !== 'srt' && fs.existsSync(srt)) {
      const tmp = path.join(c.outDir, 'final.subs.mp4'), ass = srt.replace(/\.srt$/i, '.ass');
      if (fs.existsSync(ass)) await ff.burnAss(c.settings.ffmpeg, final, ass, tmp, c.signal);
      else await ff.burnSubtitles(c.settings.ffmpeg, final, srt, c.project.subtitleStyle ?? { burn: true, position: 'bottom', size: 46, color: '#ffffff', box: true }, tmp, c.signal);
      try { fs.renameSync(tmp, final); }
      catch { fs.copyFileSync(tmp, final); fs.rmSync(tmp, { force: true }); }
      c.log('legendas gravadas no vídeo');
    }
    /* marca d'água opcional (por cima de tudo, inclusive das legendas) */
    if (c.project.watermark?.enabled) {
      const tmp = path.join(c.outDir, 'final.wm.mp4');
      try {
        if (await ff.applyWatermark(c.settings.ffmpeg, final, c.project.watermark, tmp, ff.resolution(c.project.aspect).w, c.signal)) {
          try { fs.renameSync(tmp, final); } catch { fs.copyFileSync(tmp, final); fs.rmSync(tmp, { force: true }); }
          c.log(`marca d'água aplicada (${c.project.watermark.text ? `"${c.project.watermark.text}"` : 'imagem'}, ${c.project.watermark.position})`);
        }
      } catch (e) { if (c.signal.aborted) throw e; c.log(`⚠ marca d'água ignorada: ${(e as Error).message.slice(0, 200)}`); }
    }
    /* Masterização YouTube: -14 LUFS, true peak -1 dB. */
    try {
      const norm = path.join(c.outDir, 'final.norm.mp4');
      await ff.run(c.settings.ffmpeg, ['-y', '-i', final, '-c:v', 'copy', '-af', `loudnorm=I=${Math.min(-8, Math.max(-30, Number((c.step.params as Record<string, unknown> | undefined)?.['lufs'] ?? -14) || -14))}:TP=-1.5:LRA=11,alimiter=limit=0.88:level=false,aresample=48000,atrim=duration=${timeline.total.toFixed(6)}`, '-ar', '48000', '-ac', '2', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', norm], c.signal);
      try { fs.renameSync(norm, final); }
      catch { fs.copyFileSync(norm, final); fs.rmSync(norm, { force: true }); }
      c.log('áudio masterizado para -14 LUFS (YouTube)');
    } catch (e) {
      c.log(`masterização de áudio ignorada: ${(e as Error).message.slice(0, 120)}`);
    }
    /* CLIP DE VENDA de produto (projeto): entra numa fronteira de cena (início/meio/fim/segundo), já masterizado */
    if (c.project.productClip?.file) {
      try {
        const bounds: number[] = []; let acc = 0;
        for (const sc of timeline.scenes) { acc += sc.seconds; bounds.push(acc); }
        const { w, h } = ff.resolution(c.project.aspect);
        await insertProductClip({ ffmpeg: c.settings.ffmpeg, ffprobe: c.settings.ffprobe, final, clip: c.project.productClip, at: clipInsertAt(bounds, timeline.total, c.project.productClip.position),
          total: timeline.total, w, h, fps: PROJECT_FPS, outDir: c.outDir, signal: c.signal, log: c.log });
      } catch (e) { if (c.signal.aborted) throw e; c.log(`⚠ clip de venda não inserido: ${(e as Error).message.slice(0, 200)}`); }
    } else { try { fs.rmSync(productClipInfoFile(c.outDir), { force: true }); } catch { /* nada */ } }
    /* ➕ PARTE N: abre com 10–20 s da parte anterior ("Anteriormente…") — clipes reais, mesmos rostos, vozes e nomes */
    try { fs.rmSync(recapInfoFile(c.outDir), { force: true }); } catch { /* nada */ }
    const cont = c.project.continuationOf;
    /* REMIX: segue a estrutura do original, que não abre com "Anteriormente" — o recap de 15 s tirava a força do gancho (parte 2 da véspera de Natal) */
    const remixNoRecap = /remix/i.test(c.project.skillId ?? "") && c.project.recap !== true && params.recap !== true;
    if (cont?.id && remixNoRecap) c.log("remix: sem resumo da parte anterior (o original não tem) — ligue \"recap\" no projeto para forçar");
    if (cont?.id && !remixNoRecap && c.project.recap !== false && params.recap !== false) {
      try {
        const prevDir = path.join(path.dirname(c.projectDir), cont.id);
        const prev = JSON.parse(fs.readFileSync(path.join(prevDir, 'project.json'), 'utf8')) as typeof c.project;
        /* MOMENTOS-CHAVE: o harness do projeto lê a parte anterior e aponta as cenas que mais importam para entender esta
           parte (guardado em out/recap-pick.json); sem resposta válida, vale a regra de posição */
        const ids = (prev.scenes ?? []).map((s) => s.id), sig = `${cont.id}:${ids.length}:${ids.at(-1) ?? ''}`;
        /* a PROTAGONISTA narra a recapitulação em pensamento (quem mais pensa/fala na parte anterior) */
        const narrator = params.recapVoice === false ? undefined : protagonistOf(prev.scenes ?? []);
        let pick: { sig?: string; key: string[]; why?: string; line?: string } | undefined;
        try { pick = JSON.parse(fs.readFileSync(recapPickFile(c.outDir), 'utf8')); if (pick?.sig !== sig || (narrator && !pick?.line)) pick = undefined; } catch { pick = undefined; }
        if (!pick) {
          try {
            const ans = await askProjectHarness(c, recapPickPrompt(prev, c.project, 4, narrator), [], c.projectDir);
            const got = parseRecapPick(ans, ids);
            if (got.key.length >= 2) { pick = { sig, ...got }; fs.writeFileSync(recapPickFile(c.outDir), JSON.stringify(pick, null, 2)); }
            else c.log('⚠ resumo da parte anterior: o harness não indicou cenas válidas — vale a regra de posição');
          } catch (e) { if (c.signal.aborted) throw e; c.log(`⚠ resumo da parte anterior: harness indisponível (${(e as Error).message.slice(0, 120)}) — vale a regra de posição`); }
        }
        if (pick) c.log(`resumo da parte anterior: momentos-chave do harness ${pick.key.join(', ')}${pick.why ? ` — ${pick.why}` : ''}`);
        /* narração: a voz dela (clonada do clipe) com eco de pensamento; a recapitulação dura o que a fala dura (5–15 s) */
        let voice: string | undefined, voiceSec = 0;
        if (narrator && pick?.line) {
          try {
            fs.mkdirSync(path.join(c.outDir, 'recap-voz'), { recursive: true });
            const raw = await protagonistNarrator(c, o)(pick.line, path.join(c.outDir, 'recap-voz', 'fala.mp3'));
            if (raw && fs.existsSync(raw)) {
              voice = path.join(c.outDir, 'recap-voz', 'pensamento.wav');
              await ff.thoughtVoice(c.settings.ffmpeg, raw, voice, [[0, 60]], c.signal);
              voiceSec = await ff.duration(c.settings.ffprobe, voice);
              c.log(`resumo da parte anterior: ${narrator} narra em pensamento (${voiceSec.toFixed(1)} s) — "${pick.line.slice(0, 100)}"`);
            }
          } catch (e) { if (c.signal.aborted) throw e; voice = undefined; c.log(`⚠ resumo da parte anterior: narração não gerada (${(e as Error).message.slice(0, 120)}) — som original dos trechos`); }
        }
        const plan = recapPlan(prev, await prevClips(c.settings.ffprobe, prevDir, prev), c.project, voice
          ? { key: pick?.key, min: RECAP_VOICE_MIN, max: RECAP_VOICE_MAX, target: voiceSec + 0.5 } : { key: pick?.key });
        for (const w of plan.warnings) c.log(`⚠ resumo da parte anterior: ${w}`);
        if (plan.shots.length) {
          c.log(`resumo da parte anterior: ${plan.shots.length} trecho(s) de "${prev.name}" (${plan.shots.map((s) => s.sceneId).join(', ')}), ${plan.total.toFixed(1)} s — elenco conferido: ${plan.names.join(', ') || 'sem falas com nome'}`);
          const { w, h } = ff.resolution(c.project.aspect);
          const rc = await buildRecap({ ffmpeg: c.settings.ffmpeg, ffprobe: c.settings.ffprobe, plan, prevName: prev.name, language: c.project.language, w, h, fps: PROJECT_FPS, outDir: c.outDir, signal: c.signal, voice });
          const total = (await ff.duration(c.settings.ffprobe, final)) || timeline.total;
          const ins = await insertClipAt({ ffmpeg: c.settings.ffmpeg, ffprobe: c.settings.ffprobe, final, file: rc.file, at: 0, total, w, h, fps: PROJECT_FPS, outDir: c.outDir, signal: c.signal });
          fs.writeFileSync(recapInfoFile(c.outDir), JSON.stringify({ seconds: ins.seconds, from: prev.name, shots: plan.shots.map((s) => ({ scene: s.sceneId, name: s.name, seconds: Number(s.seconds.toFixed(2)) })) }, null, 2));
          c.log(`⏪ resumo da parte anterior (${ins.seconds.toFixed(1)} s) no começo do vídeo`);
        }
      } catch (e) { if (c.signal.aborted) throw e; c.log(`⚠ resumo da parte anterior não inserido: ${(e as Error).message.slice(0, 200)}`); }
    }
    /* pós-processamento do Wan2GP (opcional): upscale (FlashVSR/SeedVR2/Lanczos) e fluidez (RIFE, dobra o fps) */
    const post = { spatial: c.project.wan2gpPost?.spatial ?? (typeof params.wan2gpUpscale === 'string' ? params.wan2gpUpscale : ''), temporal: c.project.wan2gpPost?.temporal ?? (typeof params.wan2gpSmooth === 'string' ? params.wan2gpSmooth : '') };
    if (post.spatial || post.temporal) {
      if (!c.settings.wan2gp?.root && smoothTargetFps(post.temporal) && !post.spatial) {
        /* sem Wan2GP: interpolação por compensação de movimento do ffmpeg (mais lenta, sem IA) */
        const target = smoothTargetFps(post.temporal)!; const tmp = path.join(c.outDir, 'final.post.mp4');
        try {
          c.log(`fluidez: interpolando o vídeo final para ${target} fps no ffmpeg (minterpolate) — pode demorar`);
          await ff.run(c.settings.ffmpeg, ['-y', '-i', final, '-vf', `minterpolate=fps=${target}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1`, '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', tmp], c.signal);
          try { fs.renameSync(tmp, final); } catch { fs.copyFileSync(tmp, final); fs.rmSync(tmp, { force: true }); }
          c.log(`fluidez: vídeo final a ${target} fps`);
        } catch (er) { if (c.signal.aborted) throw er; c.log(`⚠ interpolação ignorada: ${(er as Error).message.slice(0, 200)}`); }
      } else if (!c.settings.wan2gp?.root) c.log('⚠ pós-processamento do Wan2GP ignorado: configure a pasta do Wan2GP em Configurações');
      else {
        try {
          c.log(`Wan2GP: pós-processando o vídeo final (${[post.spatial && `upscale ${post.spatial}`, post.temporal && `fluidez ${post.temporal}`].filter(Boolean).join(' + ')}) — pode demorar`);
          const client = Wan2gpClient.get(c.settings.wan2gp, path.join(o.toolsDir ?? path.resolve(__dirname, '../../tools'), 'wan2gp_bridge.py'));
          /* fps alvo (48/60/62): RIFE ×2 no Wan2GP (30 → 60) e, fora dos 60, reamostragem com mistura de quadros (framerate) no ffmpeg */
          const target = smoothTargetFps(post.temporal);
          const pp = await client.postprocess(final, target ? { ...post, temporal: 'rife*2' } : post, c.signal, c.log);
          /* o áudio masterizado vem do final.mp4 (o pós-processamento cuida só da imagem) */
          const tmp = path.join(c.outDir, 'final.post.mp4');
          if (target && target !== 60) await ff.run(c.settings.ffmpeg, ['-y', '-i', pp, '-i', final, '-map', '0:v:0', '-map', '1:a:0?', '-vf', `framerate=fps=${target}`, '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', tmp], c.signal);
          else await ff.run(c.settings.ffmpeg, ['-y', '-i', pp, '-i', final, '-map', '0:v:0', '-map', '1:a:0?', '-c', 'copy', '-movflags', '+faststart', tmp], c.signal);
          if (target) c.log(`fluidez: vídeo final a ${target} fps`);
          try { fs.renameSync(tmp, final); } catch { fs.copyFileSync(tmp, final); fs.rmSync(tmp, { force: true }); }
          c.log(`Wan2GP: vídeo final pós-processado (${path.basename(pp)})`);
        } catch (e) { if (c.signal.aborted) throw e; c.log(`⚠ pós-processamento do Wan2GP ignorado: ${(e as Error).message.slice(0, 200)}`); }
      }
    }
    /* SÉRIE EM PARTES (quadrinho viral): partes verticais de 1 a 3 min + compilado 16:9 para o YouTube, do mesmo final.mp4 */
    if (params.splitParts === true) {
      try {
        const plan = partPlan(c.project.scenes, timeline, { maxParts: Number(params.maxParts) || 3 });
        for (const w of plan.warnings) c.log(`⚠ partes: ${w}`);
        if (plan.parts.length >= 2) {
          const off = readRecapInfo(c.outDir)?.seconds ?? 0;
          const r = await buildSeries({ ffmpeg: c.settings.ffmpeg, ffprobe: c.settings.ffprobe, final, outDir: c.outDir, parts: plan.parts, language: c.project.language, offset: off, signal: c.signal, compilation: params.compilation16x9 !== false });
          c.log(`🎞 ${plan.parts.length} partes (${plan.source === 'plan' ? 'marcadas no plano de cenas' : 'divididas pelo tempo, no gancho'}): ${plan.parts.map((p) => `parte ${p.part} ${Math.round(p.to - p.from)} s (${p.scenes[0]}–${p.scenes[p.scenes.length - 1]})`).join(' · ')} → out/partes${r.compilation ? ' + compilado 16:9 para o YouTube' : ''}`);
        } else c.log('partes: a história é curta demais para dividir — fica uma parte só');
      } catch (e) { if (c.signal.aborted) throw e; c.log(`⚠ partes não geradas: ${(e as Error).message.slice(0, 200)}`); }
    }
    /* QUADRINHO EM EPISÓDIOS: episódios 9:16 de 60–180 s (prévia + recapitulação narrada + episódio) e a compilação 16:9
       com os MESMOS clipes, sem prévias nem recapitulações entre os episódios */
    if (params.episodes === true) {
      try { await assembleEpisodes(c, o, final, timeline, params); } catch (e) { if (c.signal.aborted) throw e; c.log(`⚠ episódios não gerados: ${(e as Error).message.slice(0, 200)}`); }
    }
    /* QA DE A/V: o teste que fecha o loop — mede o arquivo que vai ao ar, não a conta */
    try {
      let qa = await checkAv(c.settings.ffprobe, final, c.outDir, c.signal);
      if (!qa.ok) {
        c.log(avQaLine(qa));
        /* áudio fora da duração do vídeo: conserta só o áudio (preenche ou corta) e mede de novo */
        if (await conformAv(c.settings.ffmpeg, final, qa.video, c.signal)) {
          qa = await checkAv(c.settings.ffprobe, final, c.outDir, c.signal);
          c.log('A/V corrigido: áudio reescrito para a duração do vídeo');
        }
      }
      c.log(avQaLine(qa));
      if (!qa.ok && c.step.params.qaStrict === true) throw new Error(`QA de A/V reprovado: ${avQaLine(qa)}`);
    } catch (e) {
      if (c.signal.aborted || (e as Error).message.startsWith('QA de A/V')) throw e;
      c.log(`aviso: QA de A/V não medido (${(e as Error).message.slice(0, 140)})`);
    }
    return { files: [final] };
  }
  if (tool === 'lyric-song') return lyricSong(c, o);
  if (tool === 'folder-join') return folderJoin(c);
  /* referências únicas (personagem/cenário/objeto) da bíblia → biblioteca (capa do item) e projeto */
  if (tool === 'library-refs') return libraryRefsTool(c, createExecutors(o));
  if (tool === 'remix-storyboard-frames') return remixStoryboardFrames(c, o);
  if (tool === 'media-folder') return mediaFolder(c);
  if (tool === 'beat-montage') return beatMontage(c);
  if (tool === 'lyric-words') return lyricWords(c);
  if (tool === 'frame-thumbnail') return frameThumbnail(c);
  /* vídeo longo 16:9 → N shorts 9:16 nos momentos de maior impacto, seguindo o rosto */
  if (tool === 'long-to-shorts') {
    const r = await longToShorts({ settings: c.settings, project: c.project, projectDir: c.projectDir, outDir: c.outDir, toolsDir: o.toolsDir ?? path.resolve(__dirname, '../../tools'),
      textChain: pyFilm.textBindingsOf(c.project.route), signal: c.signal, log: c.log });
    return { files: r.files };
  }
  if (tool === 'wan2gp-showrunner') {
    /* o Showrunner do Wan2GP produz o vídeo inteiro (plano, elenco, tomadas, revisão e montagem) e o FilmForge traz o final */
    if (!c.settings.wan2gp?.root) throw new Error('Showrunner: configure a pasta do Wan2GP em Configurações → Wan2GP');
    const params = (c.step.params ?? {}) as Record<string, unknown>;
    Wan2gpClient.shutdownAll();   // a ponte local solta a GPU: o servidor do Wan2GP vai usá-la
    const r = await runShowrunner({ cfg: c.settings.wan2gp, project: c.project, kind: showrunnerKind(c.project, params.kind), dest: primaryFile('edit', c),
      stateFile: path.join(c.outDir, 'showrunner.json'), log: c.log, signal: c.signal, maxHours: Number(params.maxHours) || 8,
      mode: params.mode === 'app' ? 'app' : 'director', director: typeof params.director === 'string' && params.director ? params.director : c.settings.wan2gp.director,
      narratorVoice: typeof params.narratorVoice === 'string' ? params.narratorVoice : undefined });
    const final = primaryFile('edit', c);
    /* mp4 com faststart (o export do Showrunner pode vir em outro contêiner) */
    await ff.run(c.settings.ffmpeg, ['-y', '-i', r.file, '-map', '0:v:0', '-map', '0:a?', '-c:v', /\.mp4$/i.test(r.file) ? 'copy' : 'libx264', '-c:a', 'aac', '-movflags', '+faststart', final], c.signal);
    fs.rmSync(r.file, { force: true });
    c.log(`Showrunner: vídeo final em out/final.mp4 (produção ${r.production})`);
    return { files: [final] };
  }
  if (tool === 'youtube-upload') {
    /* publicação automática: envia out/final.mp4 com título/descrição/thumbnail do SEO (padrão: não listado) */
    const params = (c.step.params ?? {}) as Record<string, unknown>;
    const r = await uploadProjectToYouTube(c.settings, c.project, c.projectDir, { account: typeof params.account === 'string' ? params.account : undefined, visibility: (params.visibility as 'UNLISTED' | 'PRIVATE' | 'PUBLIC' | undefined) ?? 'UNLISTED', log: c.log, signal: c.signal });
    return { files: [r.file] };
  }
  if (tool === 'social-publish') {
    /* varias redes: YouTube, TikTok, Instagram, Facebook, Kwai (canais da aba Canais + perfis ligados a eles) */
    const params = (c.step.params ?? {}) as Record<string, unknown>;
    const targets = Array.isArray(params.targets) ? (params.targets as unknown[]).map(String) : (c.project.publishTargets ?? []);
    const res = await publishEverywhere(c.settings, { targets, projectId: c.project.id, projectDir: c.projectDir, projectName: c.project.name, language: c.project.language,
      visibility: (params.visibility as 'UNLISTED' | 'PRIVATE' | 'PUBLIC' | undefined) ?? 'UNLISTED', log: c.log, signal: c.signal });
    const ok = res.filter((r) => r.ok);
    c.log(`publicação: ${ok.length}/${res.length} rede(s)${res.some((r) => !r.ok) ? ` — falharam: ${res.filter((r) => !r.ok).map((r) => r.channelId).join(', ')}` : ''}`);
    if (!ok.length) throw new Error(`nenhuma rede publicou: ${res.map((r) => `${r.channelId}: ${r.error}`).join(' | ').slice(0, 400)}`);
    const rep = path.join(c.outDir, 'publicacoes.json');
    fs.writeFileSync(rep, JSON.stringify(res, null, 2));
    return { files: [rep] };
  }
  if (tool === 'music-code') {
    /* trilha programática com a duração exata do vídeo (soma das cenas) */
    const params = (c.step.params ?? {}) as Record<string, unknown>;
    let total = 0;
    for (const s of scenes) total += await sceneSeconds(c, s, dirOf(s));
    if (total <= 0) total = c.project.targetDurationSec || 60;
    for (const f of fs.existsSync(c.outDir) ? fs.readdirSync(c.outDir).filter((x) => /^music\.(mp3|wav|m4a|ogg)$/i.test(x)) : []) fs.rmSync(path.join(c.outDir, f), { force: true });
    const engine = (['auto', 'mgaudio', 'interno'] as const).find((x) => x === params.engine) ?? 'auto';
    const r = await renderCodeMusic(c.settings, { mood: moodFor(c.project, params), duration: Math.round((total + 0.5) * 100) / 100, out: primaryFile('music', c), engine, signal: c.signal, log: c.log });
    c.log(`trilha programática pronta (${r.engine}, ${r.mood})`);
    return { files: [r.file] };
  }
  if (tool === 'sfx-code') {
    if (!c.scene || !c.sceneDir) throw new Error('efeitos sonoros são por cena');
    const params = (c.step.params ?? {}) as Record<string, unknown>;
    let cues = sfx.sceneCues(c.scene, c.sceneDir);
    /* microdrama: só as cenas dos momentos dramáticos (plano do projeto inteiro) */
    if (!cues.length && params.dramatic) cues = sfx.dramaticSfxPlan(c.project.scenes ?? []).get(c.scene.id) ?? [];
    else if (!cues.length && params.auto !== false) cues = sfx.autoCues(c.scene);
    const out = primaryFile('sfx', c);
    if (!cues.length) { try { fs.rmSync(out, { force: true }); } catch { /* ok */ } c.log('cena sem efeitos sonoros'); return { files: [] }; }
    const seconds = await sceneSeconds(c, c.scene, c.sceneDir);
    let words: WordTime[] = [];
    try { words = (JSON.parse(fs.readFileSync(wordsPath(c.sceneDir), 'utf8')) as { words?: WordTime[] }).words ?? []; } catch { /* sem transcrição: usa os instantes/espalha */ }
    const times = sfx.cueTimes(cues, seconds, words);
    await sfx.buildSceneSfx(c.settings.ffmpeg, cues, times, seconds, out, path.join(c.sceneDir, 'audio', 'sfx-parts'), c.signal);
    c.log(`efeitos sonoros: ${cues.map((x, i) => `${x.name}@${times[i]!.toFixed(1)}s`).join(', ')}`);
    return { files: [out] };
  }
  throw new Error(`ferramenta builtin desconhecida: ${tool}`);
};

/* ───────── remake de vídeo curto com o Viggle (Wan2GP) ───────── */

/** Quadro editado no Wan2GP: imagem 2 = personagem novo (anexo do usuário ou Z-Image pela descrição do roteiro); Qwen Viggle Image Swap troca no quadro. */
/** sigmas do agendador "Viggle Turbo" (Wan2GP viggle_v02) com o shift dinâmico do Qwen Image 2.1 (base 0.5 @256 → 0.9 @8192 tokens) */
export function viggleSigmas(w: number, h: number, steps: 4 | 5 | 6 = 6): string {
  const raw = { 4: [1, 0.75, 0.5, 0.25], 5: [1, 0.875, 0.75, 0.5, 0.25], 6: [1, 0.9375, 0.875, 0.75, 0.5, 0.25] }[steps];
  const seq = (w / 16) * (h / 16), mu = 0.5 + (0.9 - 0.5) / (8192 - 256) * (seq - 256), e = Math.exp(mu);
  return [...raw.map((s) => e / (e + (1 / s - 1))), 0].map((x) => x.toFixed(6)).join(', ');
}

/** Troca de personagem num quadro pelo ComfyUI (Qwen Image 2.1 + LoRA Viggle Image Swap, workflows/qwen-image-21-viggle-swap.json).
 *  undefined = ComfyUI ou workflow indisponível (quem chama cai no Wan2GP). */
async function comfyQwenSwap(c: ExecContext, o: ExecutorOptions, frame: string, sheet: string, prompt: string, dest: string): Promise<string | undefined> {
  const prm = (c.step.params ?? {}) as Record<string, unknown>;
  if (prm['frameSwapEngine'] === 'wan2gp') return undefined;
  const wfName = String(prm['frameSwapWorkflow'] ?? 'qwen-image-21-viggle-swap.json');
  const wfPath = resolveWorkflowPath(o.workflowsDir, c.settings, wfName);
  const srv = c.settings.comfyServers.find((x) => x.id === 'local') ?? c.settings.comfyServers[0];
  if (!srv || !fs.existsSync(wfPath)) return undefined;
  const client = new ComfyClient(srv);
  if (!(await client.ping()).ok) return undefined;
  const side = fs.existsSync(wfPath.replace(/\.json$/, '.map.json')) ? JSON.parse(fs.readFileSync(wfPath.replace(/\.json$/, '.map.json'), 'utf8')) : {};
  const res = Number(side.vars?.resolution ?? 1024) || 1024;
  const vars: Record<string, string | number> = { ...(side.vars ?? {}), frame: await client.upload(frame), sheet: await client.upload(sheet), prompt, resolution: res, sigmas: viggleSigmas(res, res) };
  if (swapSeed.get(c)) vars['seed'] = (Number(side.vars?.seed ?? 1) || 1) + swapSeed.get(c)!;
  c.log(`ComfyUI Qwen Image 2.1 Viggle Swap: trocando no quadro (${wfName})…`);
  const pid = await client.submit(applyVariables(JSON.parse(fs.readFileSync(wfPath, 'utf8')), vars, side.mapping));
  const outs = collectOutputs(await client.waitFor(pid, c.signal, () => {}), side.outputNode).filter((f) => f.kind === 'images');
  if (!outs.length) throw new Error('ComfyUI (Qwen Image Swap) não devolveu imagem');
  const tmp = dest + '.comfy.png';
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  await client.download(outs[0]!, tmp);
  await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', tmp, '-frames:v', '1', dest], c.signal);
  fs.rmSync(tmp, { force: true });
  c.log('quadro editado pronto (ComfyUI Qwen Image Swap)');
  return dest;
}

async function qwenSwapFrame(c: ExecContext, o: ExecutorOptions, frame: string, refs: string[], destName = 'viggle-frame-edit.png', who?: string, noCaptions = false): Promise<string> {
  const cfg = c.settings.wan2gp!;
  const wan = () => Wan2gpClient.get(cfg, path.join(o.toolsDir ?? path.resolve(__dirname, '../../tools'), 'wan2gp_bridge.py'));
  let script = '';
  try { script = fs.readFileSync(path.join(c.projectDir, 'script.md'), 'utf8'); } catch { /* sem roteiro */ }
  /* quem entra (descrição em inglês do roteiro: "<Subject 1> is …") e quem sai (o personagem substituído) */
  const subject = who ?? /<Subject 1> is ([^\n]+)/i.exec(script)?.[1]?.trim() ?? c.project.idea;
  const replaced = /replaces? (the [^.\n]+)/i.exec(subject)?.[1] ?? 'the main character';
  let sheet = refs[0];
  if (!sheet) {
    c.log('Wan2GP Z-Image: gerando o personagem novo (imagem de referência)…');
    const r = await wan().generate('z_image', {
      prompt: `Character reference: ${subject.replace(/\.?\s*(She|He|It) replaces?[^.]*\.?/i, '')} One single character, full body, front view, standing, neutral pose, plain light grey background, same art style as the source video, no text.`,
      resolution: '768x1344', num_inference_steps: 8, guidance_scale: 0, seed: 1916624739,
    }, c.signal, c.log);
    const img = r.files.find((x) => /\.(png|jpe?g|webp)$/i.test(x) && fs.existsSync(x));
    if (!img) throw new Error('o Z-Image não gerou o personagem');
    sheet = path.join(c.outDir, 'clone-personagem.png');
    fs.copyFileSync(img, sheet);
    c.log(`personagem novo pronto: ${path.basename(sheet)}`);
  }
  /* resolução do quadro (~1 MP, múltiplo de 16) */
  const dims = await ff.run(c.settings.ffprobe, ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', frame], c.signal).then((r) => r.stdout.trim().split(',').map(Number)).catch(() => [1080, 1920]);
  const sz = fitArea(dims[0] || 1080, dims[1] || 1920, 1, 16);
  const newDesc = subject.replace(/\s*It replaces?[^.]*\.?\s*$/i, '').trim().slice(0, 400);
  /* cor do cabelo dita em frase própria: só dentro da lista o Qwen mantinha o cabelo castanho da original (RUIVA, lutadoras s01) */
  const hair = newDesc ? libChars.hairTone(newDesc) : undefined;
  const hairLine = hair ? ` The new character has ${hair === 'red' ? 'vivid red (ginger)' : hair} hair, the same color and hairstyle as in image 2; none of the old hair color of ${replaced} remains.` : '';
  const swapPrompt = `${newDesc ? `New character (image 2): ${newDesc}${/[.!]$/.test(newDesc) ? '' : '.'} ` : ''}Replace ${replaced} in image 1 with the character from image 2 (its exact fur or skin color, pattern, markings, eyes, hair color and hairstyle, face and body build come ONLY from image 2, even if the old one looks similar), with the same facial expression and gaze as ${replaced}.${hairLine} Keep the clothing and accessories that ${replaced} visibly wears in image 1 on the new character, unless the new character description says it never wears them; add no accessory that is not visible in image 1 or image 2. Keep everything else exactly as in image 1: the pose, framing, background, other characters, art style and lighting.${noCaptions ? ' Remove the caption/subtitle words written over image 1 and paint the image behind them; no text anywhere.' : ''}`;
  const dest = path.isAbsolute(destName) ? destName : path.join(c.outDir, destName);
  /* ComfyUI primeiro (Qwen Image 2.1 + LoRA Viggle, nativo): sem disputar RAM com o H3 no Wan2GP; Wan2GP fica de reserva */
  try { const got = await comfyQwenSwap(c, o, frame, sheet, swapPrompt, dest); if (got) return got; }
  catch (e) { if (c.signal.aborted) throw e; c.log(`ComfyUI Qwen Image Swap falhou (${(e as Error).message.slice(0, 160)}) — tentando o Wan2GP`); }
  if (!cfg?.root) throw new Error('troca de personagem no quadro: ComfyUI sem o workflow qwen-image-21-viggle-swap.json e Wan2GP não configurado');
  c.log(`Wan2GP Qwen Image Swap: trocando ${replaced} no quadro (o modelo é baixado no 1º uso)…`);
  const r = await wan().generate('qwen_image_21_viggle_image_swap_7B', {
    prompt: swapPrompt,
    image_refs: [frame, sheet], video_prompt_type: 'KI', resolution: `${sz.width}x${sz.height}`, num_inference_steps: 6, guidance_scale: 1, seed: 1916624739,
  }, c.signal, c.log);
  const out = r.files.find((x) => /\.(png|jpe?g|webp)$/i.test(x) && fs.existsSync(x));
  if (!out) throw new Error('o Qwen Image Swap não gerou o quadro');
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', out, '-frames:v', '1', dest], c.signal);
  c.log('quadro editado pronto (Wan2GP Qwen Image Swap)');
  return dest;
}

/** Quadro do vídeo com a troca já feita (personagem novo no lugar): o anexado pelo usuário ("quadro editado"), a troca local
 *  no Wan2GP (Qwen Image 2.1 Viggle Image Swap) ou o quadro editado no Google Flow com as fotos de referência — na ordem de `editors`. */
/** SSIM (cinza, 360x640) entre duas imagens: 1 = iguais. undefined = não deu para medir. */
async function frameSimilarity(ffmpeg: string, a: string, b: string, signal?: AbortSignal): Promise<number | undefined> {
  try {
    const r = await ff.run(ffmpeg, ['-hide_banner', '-i', a, '-i', b, '-lavfi', '[0]scale=360:640,format=gray[a];[1]scale=360:640,format=gray[b];[a][b]ssim', '-f', 'null', '-'], signal);
    const m = /All:\s*([\d.]+)/.exec(r.stderr + r.stdout);
    return m ? Number(m[1]) : undefined;
  } catch { return undefined; }
}

/** Maior mudança local (0–255) entre dois quadros: diferença em blocos de 20x20 px (360x640 → 18x32). A semelhança do quadro
 *  inteiro (SSIM) não vê a troca de um personagem pequeno — gato frajola de roupão: troca certa e SSIM 0.962, bloco 124;
 *  a mesma imagem devolvida dá bloco ~1. undefined = não deu para medir. */
async function frameChangeMax(ffmpeg: string, a: string, b: string, signal?: AbortSignal): Promise<number | undefined> {
  try {
    const r = await ff.run(ffmpeg, ['-hide_banner', '-i', a, '-i', b, '-lavfi', '[0]scale=360:640,format=gray[a];[1]scale=360:640,format=gray[b];[a][b]blend=all_mode=difference,scale=18:32:flags=area,signalstats,metadata=print:key=lavfi.signalstats.YMAX', '-f', 'null', '-'], signal);
    const m = /YMAX=([\d.]+)/.exec(r.stderr + r.stdout);
    return m ? Number(m[1]) : undefined;
  } catch { return undefined; }
}

async function cloneEditedFrame(c: ExecContext, o: ExecutorOptions, frame: string, inp: ReturnType<typeof viggleInputs>, mode: ViggleMode, noCaptions: boolean, editors: string[], destName: string): Promise<string> {
  if (inp.editedFrame) { c.log(`quadro editado anexado: ${inp.editedFrame.file}`); return attachmentPath(c.projectDir, inp.editedFrame); }
  /* nova tentativa da mesma execução (login refeito, conta ocupada): o quadro feito há pouco serve — antes ia outro pedido ao Flow */
  const made = path.join(c.outDir, destName);
  const srcSig = crypto.createHash('sha1').update(fs.readFileSync(frame)).digest('hex'), sigFile = made + '.origem';
  try { if (Date.now() - fs.statSync(made).mtimeMs < 14 * 24 * 3600_000 && fs.statSync(made).size > 2000 && fs.readFileSync(sigFile, 'utf8') === srcSig) { c.log(`quadro com o personagem novo reaproveitado (${destName})`); return made; } } catch { /* ainda não existe */ }
  const refFiles = inp.refs.map((x) => attachmentPath(c.projectDir, x)).filter((x) => fs.existsSync(x));
  for (const ed of editors) {
    try {
      if (ed === 'wan2gp-qwen-swap') {
        if (mode !== 'swap') continue;
        return await qwenSwapFrame(c, o, frame, refFiles, destName, undefined, noCaptions);
      }
      if (ed === 'flow') {
        const acc = flowAccount(c.settings, c.project.flowAccount);
        const port = await ensureFlowBrowser(c.settings, acc.id, c.log);
        const refs = [{ name: 'imagem 1 — quadro original do vídeo (edite ESTA imagem)', file: frame },
          ...inp.refs.map((a, i) => ({ name: `imagem ${i + 2} — ${a.note || a.character || path.basename(a.file)}`, file: attachmentPath(c.projectDir, a) })).filter((r) => fs.existsSync(r.file))];
        const dest = path.join(c.outDir, destName);
        const basePrompt = frameEditPrompt(c.project.idea, mode, refs.slice(1).map((r) => r.name));
        /* o Flow às vezes devolve a própria imagem anexada (gatos na cozinha v3, plano 3; gato frajola na praia: 0.973 duas vezes)
           — repetir o MESMO pedido devolve a mesma coisa: a 2ª passada insiste na troca, com o personagem novo descrito como obrigatório */
        let same: number | undefined, other = false;
        for (let pass = 1; pass <= 2; pass++) {
          c.log(`Flow: editando o quadro original${refs.length > 1 ? ` com ${refs.length - 1} referência(s)` : ''}${pass > 1 ? ' — pedindo a troca de novo, com insistência' : ''}…`);
          const prompt = pass === 1 ? basePrompt
            : other ? `IMPORTANT: the previous result was a different picture, not an edit of image 1. Start from image 1 itself: keep its exact composition, framing, camera angle and the position of everything in it, and only make this change. ${basePrompt}`
            : `IMPORTANT: the previous edit came back identical to image 1 — that is wrong. The output MUST visibly show the character from image 2 (its exact species, fur colors and markings) in place of the main character of image 1, in the same pose and place. Do not return image 1 unchanged. ${basePrompt}`;
          const got = await flowGenerate({ port, flowUrl: c.settings.automations?.flowUrl?.trim() || DEFAULT_FLOW_URL, prompt,
            media: 'image', dest, timeoutSec: 900, refs, aspect: c.project.aspect, projectUrl: flowProjectOf(c.settings, acc.id, flowKeyOf(c.project)), onProject: (u) => setFlowProject(c.settings, acc.id, u, flowKeyOf(c.project)),
            signal: c.signal, log: c.log, debugDir: path.join(c.outDir, 'flow-debug') });
          if (got !== dest) { await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', got, '-frames:v', '1', dest], c.signal); fs.rmSync(got, { force: true }); }
          same = await frameSimilarity(c.settings.ffmpeg, frame, dest, c.signal);
          /* outra imagem no lugar da edição (item antigo da grade do Flow, composição de outro plano: esfregão plano 3 = 0.44,
             café plano 2 = 0.21; edições certas ficam entre 0.75 e 0.96) — o Guru animaria o plano errado */
          other = same !== undefined && same < 0.6;
          if (other) {
            try { fs.renameSync(dest, dest.replace(/\.[a-z]+$/i, `.recusado-${pass}.jpg`)); } catch { fs.rmSync(dest, { force: true }); }
            c.log(`Flow: veio outra imagem, não a edição do quadro (semelhança ${same!.toFixed(3)} com o original)`);
            continue;
          }
          if (same === undefined || same <= 0.96) break;
          /* personagem pequeno no quadro: o quadro todo parece igual, mas a região dele mudou de verdade */
          const local = await frameChangeMax(c.settings.ffmpeg, frame, dest, c.signal);
          if (local !== undefined && local >= 40) { c.log(`Flow: troca num personagem pequeno (semelhança ${same.toFixed(3)}, mudança local ${Math.round(local)}) — aceita`); same = undefined; break; }
          try { fs.renameSync(dest, dest.replace(/\.[a-z]+$/i, `.recusado-${pass}.jpg`)); } catch { fs.rmSync(dest, { force: true }); }
          c.log(`Flow: o quadro voltou sem a troca (semelhança ${same.toFixed(3)} com o original)`);
        }
        if (other) throw new Error(`o Flow devolveu outra imagem em vez da edição do quadro (semelhança ${same!.toFixed(3)} com o original)`);
        if (same !== undefined && same > 0.96) throw new Error(`o Flow devolveu o quadro sem a troca (semelhança ${same.toFixed(3)} com o original)`);
        fs.writeFileSync(sigFile, srcSig);
        return dest;
      }
    } catch (e) {
      if (c.signal.aborted) throw e;
      c.log(`quadro editado (${ed === 'flow' ? 'Flow' : 'Wan2GP'}) falhou: ${(e as Error).message.slice(0, 160)}`);
    }
  }
  throw new Error(`não foi possível montar o quadro com o personagem novo (${editors.join(', ')}) — anexe uma imagem com "quadro editado" na nota`);
}

/** CLONE pelo Motion Control do Guru (Kling Character to Video, fila ilimitada): o vídeo original dá o movimento, o quadro com o
 *  personagem novo dá quem aparece e o cenário. Vídeo longo vai em trechos de 10 s (1 por vez na conta) e é emendado; o som é o do original. */
/** framesOnly: só os quadros com o personagem novo (etapa "frames", 1ª passada do lote) — o Motion Control fica para a etapa seguinte */
async function guruMotionClone(c: ExecContext, o: ExecutorOptions, framesOnly = false): Promise<ExecResult> {
  const prm = (c.step.params ?? {}) as Record<string, unknown>;
  const inp = viggleInputs(c.project);
  if (!inp.video) throw new Error('anexe o vídeo que será clonado (anexo de vídeo no projeto)');
  const mode = viggleMode(c.project.idea, String(prm['mode'] ?? ''));
  const maxSec = clamp(Math.min(Number(prm['maxSec'] ?? 60) || 60, Number(c.project.targetDurationSec) || 60), 3, 120);
  const manualAt = Number(prm['frameAt']);
  const src = await prepareViggleSource(c.settings.ffmpeg, c.settings.ffprobe, attachmentPath(c.projectDir, inp.video), c.outDir, maxSec, manualAt > 0 ? manualAt : 0, c.signal);
  if (src.seconds < 2.6) throw new Error(`o vídeo tem ${src.seconds.toFixed(1)} s — o Motion Control pede pelo menos 3 s`);
  const noCaptions = prm['removeCaptions'] !== false;
  /* padrão: o quadro no Qwen Image Swap do Wan2GP (o Flow falhava ou devolvia a própria imagem); o Flow fica de reserva */
  const editors = Array.isArray(prm['frameEditors']) ? (prm['frameEditors'] as string[]) : ['wan2gp-qwen-swap', 'flow'];
  /* PLANOS: o Character to Video anima UMA imagem no trecho inteiro — num corte para close ele não sabe de quem é o close
     (gatos na cozinha v2: o close do gato trocado saiu com o gato mascarado). Cada plano vira seus trechos, com o quadro
     do próprio plano; quadro de referência = o momento do plano em que TODOS os personagens aparecem (o revisor escolhe
     numa folha de quadros). frameAt > 0 ou "quadro editado" anexado = um quadro só, escolhido à mão. */
  const auto = !(manualAt > 0) && !inp.editedFrame;
  const cuts = auto && prm['byShot'] !== false ? await sceneCuts(c.settings.ffmpeg, src.video, c.signal).catch(() => [] as number[]) : [];
  const shots = mergeShots(cuts, src.seconds);
  if (shots.length > 1) c.log(`Guru Motion Control: ${shots.length} planos (${shots.map(([x, y]) => `${x.toFixed(1)}–${y.toFixed(1)} s`).join(', ')}) — um quadro com o personagem novo para cada`);
  const pickDir = path.join(c.outDir, 'guru-motion-quadros'), saved = path.join(pickDir, 'escolha.json');
  let picks: Array<{ at: number; characters: string[] } | undefined> = [];
  try { const j = JSON.parse(fs.readFileSync(saved, 'utf8')) as { seconds: number; shots: Array<[number, number]>; picks: typeof picks }; if (Math.abs(j.seconds - src.seconds) < 0.05 && JSON.stringify(j.shots) === JSON.stringify(shots)) picks = j.picks; } catch { /* ainda não escolheu */ }
  const userRoot = path.dirname(attachmentPath(c.projectDir, { file: 'x' }));
  const images: string[] = [], prompts: string[] = [];
  for (const [i, [a, b]] of shots.entries()) {
    const nn = String(i + 1).padStart(2, '0');
    if (auto && !picks[i]) {
      picks[i] = await sceneReview.pickCastFrame(c.settings, c.settings.ffmpeg, src.video, src.seconds, pickDir, c.signal, c.log, shots.length > 1 ? [a, b] : undefined, shots.length > 1 ? `-p${i + 1}` : '', mode === 'swap' ? c.project.idea : undefined);
      if (!picks[i]) c.log(`quadro do elenco${shots.length > 1 ? ` (plano ${i + 1})` : ''}: nenhum revisor respondeu — usa o começo do plano (para escolher, ponha frameAt na etapa ou anexe o "quadro editado")`);
      fs.mkdirSync(pickDir, { recursive: true });
      fs.writeFileSync(saved, JSON.stringify({ seconds: src.seconds, shots, picks }));
    }
    const frame = shots.length > 1 ? path.join(pickDir, `plano-${nn}.png`) : src.frame;
    const at = picks[i]?.at ?? (shots.length > 1 ? a + Math.min(0.4, (b - a) / 2) : undefined);
    if (at !== undefined) { fs.mkdirSync(path.dirname(frame), { recursive: true }); await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-ss', String(at), '-i', src.video, '-frames:v', '1', frame], c.signal); }
    /* plano 2 em diante: o quadro já trocado do 1º plano vai junto como referência — o personagem novo fica igual em todos */
    const inpI = i && images[0] ? { ...inp, refs: [...inp.refs, { file: path.relative(userRoot, images[0]), kind: 'image', note: 'referência SÓ do visual do personagem novo (o que substitui o original); todos os outros personagens, roupas, máscaras e objetos seguem a imagem 1, não esta' } as Attachment] } : inp;
    /* plano sem o personagem a trocar (só a cobra, só a shiba de costas): fica o quadro original — pedir a troca ao Flow
       num quadro sem o personagem faz ele inventar outra imagem */
    if (i > 0 && !inp.editedFrame && mode === 'swap' && fs.existsSync(frame) && await sceneReview.frameHasSwapTarget(c.settings, frame, c.project.idea, c.signal) === false) {
      c.log(`plano ${i + 1}: o personagem a trocar não aparece — segue com o quadro original`);
      images.push(frame); prompts.push(String(prm['prompt'] ?? '').trim() || motionPrompt(c.project.idea, picks[i]?.characters ?? []));
      continue;
    }
    images.push(await cloneEditedFrame(c, o, frame, inpI, mode, noCaptions, editors, shots.length > 1 ? `guru-motion-frame-${nn}.png` : 'guru-motion-frame.png'));
    prompts.push(String(prm['prompt'] ?? '').trim() || motionPrompt(c.project.idea, picks[i]?.characters ?? []));
  }
  if (framesOnly) { c.log(`quadros prontos: ${images.length} (${images.map((f) => path.basename(f)).join(', ')}) — o Motion Control vem na etapa seguinte`); return { files: images }; }
  const image = images[0]!;
  /* vídeo de envio: 720p no lado menor, leve (o Guru aceita até 120 MB) */
  const up = path.join(c.outDir, 'guru-motion-source.mp4');
  await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', src.video, '-vf', "scale='if(gt(iw,ih),-2,min(720,iw))':'if(gt(iw,ih),min(720,ih),-2)'", '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', up], c.signal);
  const windows = shotWindows(shots, src.seconds).map((w) => ({ ...w, prompt: prompts[w.image ?? 0] }));
  const projectId = Number(prm['projectId'] ?? GURU_MOTION_DEFAULT_PROJECT) || GURU_MOTION_DEFAULT_PROJECT;
  c.log(`Guru Motion Control: vídeo de ${src.seconds.toFixed(1)} s em ${windows.length} trecho(s), pasta ${projectId}`);
  const acc = flowAccount(c.settings, c.project.flowAccount || String(prm['account'] ?? '') || undefined);
  const port = await ensureFlowBrowser(c.settings, acc.id, c.log, { headless: !c.settings.automations?.showGuruBrowser });
  const relogin = isHeadlessBrowser(acc.id) ? () => withVisibleBrowser(c.settings, acc.id, 'about:blank', c.log, (p) => guruLoginAt(p, c.log, c.signal)) : undefined;
  const partsDir = path.join(c.outDir, 'guru-motion');
  const files = await guruMotionGenerate({ port, projectId, video: up, videoSec: src.seconds, image, images, prompt: prompts[0],
    subject: prm['subject'] === 'ANIMAL' || prm['subject'] === 'HUMAN' ? prm['subject'] : motionSubject(c.project.idea), ratio: String(prm['ratio'] ?? motionRatio(undefined)),
    windows, dest: (i) => path.join(partsDir, `trecho-${String(i + 1).padStart(2, '0')}.mp4`), log: c.log, signal: c.signal, relogin, timeoutMs: Number(prm['windowTimeoutMin'] ?? 60) * 60_000 });
  /* emenda: cada trecho sem o começo que repete o anterior e cortado no tamanho da janela; quadros iguais (24 fps, mesmo tamanho) */
  const dims = await ff.run(c.settings.ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', files[0]!], c.signal).then((r) => r.stdout.trim().split(',').map(Number)).catch(() => [720, 1280]);
  const W = (dims[0] || 720) & ~1, H = (dims[1] || 1280) & ~1;
  const norm: string[] = [];
  for (const [i, f] of files.entries()) {
    const w = windows[i]!;
    const keep = Math.max(0.1, Math.min(w.seconds, Math.min(w.end ?? src.seconds, src.seconds) - w.start) - w.skip);
    const out = path.join(partsDir, `norm-${String(i + 1).padStart(2, '0')}.mp4`);
    await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-ss', String(w.skip), '-i', f, '-t', keep.toFixed(3), '-an', '-vf', `scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2,fps=24,setsar=1`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', out], c.signal);
    norm.push(out);
  }
  const list = path.join(partsDir, 'lista.txt');
  fs.writeFileSync(list, norm.map((f) => `file '${f.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
  const joined = path.join(partsDir, 'emendado.mp4');
  await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', joined], c.signal);
  /* rota Guru + Viggle: o clone do Guru é a BASE da 2ª passada (troca no H3 do Wan2GP), não o final */
  const final = prm['output'] ? path.join(c.projectDir, String(prm['output'])) : primaryFile('edit', c);
  ensureDir(final);
  /* som: o do vídeo original (o Character to Video não traz o som da referência) */
  await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', joined, '-i', src.video, '-map', '0:v:0', '-map', '1:a:0?', '-c:v', 'copy', '-c:a', 'aac', '-shortest', final], c.signal);
  c.log(`clone pronto: ${path.basename(final)} (Guru Motion Control, ${files.length} trecho(s))`);
  return { files: [final] };
}

async function viggleRemake(c: ExecContext, o: ExecutorOptions): Promise<ExecResult> {
  const prm = (c.step.params ?? {}) as Record<string, unknown>;
  const cfg = c.settings.wan2gp;
  if (!cfg?.root) throw new Error('Wan2GP não configurado (o Viggle roda no Wan2GP: Provedores → Wan2GP)');
  const inp = viggleInputs(c.project);
  if (!inp.video) throw new Error('anexe o vídeo curto que será refeito (anexo de vídeo no projeto)');
  const mode = viggleMode(c.project.idea, String(prm['mode'] ?? ''));
  /* VÍDEO INTEIRO EM JANELAS (usuário, 02/01: "o viggle 2 você pode gerar de 12 em 12 segundos e depois juntar"): uma janela do
     Viggle vai até 294 quadros (12,25 s a 24 fps); o vídeo é cortado em janelas iguais de até 12 s, cada uma com o seu quadro
     pintado (Qwen Image Swap) e o seu pedido, e as janelas são emendadas com o som do original */
  const maxSec = clamp(Math.max(Number(prm['maxSec'] ?? 0) || 0, Number(c.project.targetDurationSec) || 15), 3, 180);
  const src = await prepareViggleSource(c.settings.ffmpeg, c.settings.ffprobe, attachmentPath(c.projectDir, inp.video), c.outDir, maxSec, Number(prm['frameAt'] ?? 0.5), c.signal);
  const WIN = clamp(Number(prm['windowSec'] ?? 12) || 12, 4, 12.2);
  const n = Math.max(1, Math.ceil(src.seconds / WIN - 0.02));
  const winLen = src.seconds / n;
  const noCaptions = prm['removeCaptions'] !== false;
  c.log(`Viggle ${mode === 'swap' ? 'troca de personagem' : 'troca de objeto/cenário'}: vídeo de ${src.seconds.toFixed(1)} s${n > 1 ? ` em ${n} janelas de ${winLen.toFixed(1)} s` : ''}`);
  const editors = Array.isArray(prm['frameEditors']) ? (prm['frameEditors'] as string[]) : ['wan2gp-qwen-swap', 'flow'];
  let script: string | undefined;
  try { script = fs.readFileSync(path.join(c.projectDir, 'script.md'), 'utf8'); } catch { /* sem roteiro */ }
  const dims = await ff.run(c.settings.ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', src.video], c.signal).then((r) => r.stdout.trim().split(',').map(Number)).catch(() => [1280, 720]);
  const size = fitArea(dims[0] || 1280, dims[1] || 720, 0.6, 32);
  const chosen = mode === 'swap' ? cfg.special?.swap : cfg.special?.swapEdit;
  const base = chosen && /^viggle_(remake|animate)/.test(chosen) ? chosen : VIGGLE_MODEL[mode];
  if (chosen && chosen !== base) c.log(`modelo de troca escolhido (${chosen}) usa outro formato de entrada — usando ${base}`);
  const pin = mode === 'swap' && prm['pinFrame'] !== false;
  const seed = parseInt(crypto.createHash('md5').update(c.project.id).digest('hex').slice(0, 8), 16) % 2147483647;
  const fam = h3Family(base);
  const client = Wan2gpClient.get(cfg, path.join(o.toolsDir ?? path.resolve(__dirname, '../../tools'), 'wan2gp_bridge.py'));
  const wdir = path.join(c.outDir, 'viggle-janelas'); fs.mkdirSync(wdir, { recursive: true });
  const parts: string[] = []; let modelUsed = base;
  for (let w = 0; w < n; w++) {
    const t0 = w * winLen, len = w === n - 1 ? src.seconds - t0 : winLen;
    const tag = n > 1 ? `janela ${w + 1}/${n} (${t0.toFixed(1)}–${(t0 + len).toFixed(1)} s)` : 'vídeo';
    const wv = n > 1 ? path.join(wdir, `origem-${w + 1}.mp4`) : src.video;
    if (n > 1) await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-ss', t0.toFixed(3), '-i', src.video, '-t', len.toFixed(3), '-r', '24', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-pix_fmt', 'yuv420p', '-c:a', 'aac', wv], c.signal);
    /* quadro pintado: no meio da janela (na 1ª, o instante pedido) — o personagem novo fica preso a ele */
    const frameAt = n > 1 ? Math.min(len / 2, Math.max(0, len - 0.2)) : Math.min(Number(prm['frameAt'] ?? 0.5), Math.max(0, len - 0.2));
    const wf = n > 1 ? path.join(wdir, `quadro-${w + 1}.png`) : src.frame;
    if (n > 1) await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-ss', frameAt.toFixed(3), '-i', wv, '-frames:v', '1', wf], c.signal);
    const part = path.join(wdir, `gerado-${w + 1}.mp4`), sigF = part + '.sig';
    const sig = crypto.createHash('sha1').update(`${base}|${seed}|${c.project.idea}|${fs.statSync(wv).size}|${len.toFixed(2)}|${size.width}x${size.height}`).digest('hex');
    if (fs.existsSync(part) && (() => { try { return fs.readFileSync(sigF, 'utf8') === sig; } catch { return false; } })()) { c.log(`${tag}: reaproveitada`); parts.push(part); continue; }
    const edited = await cloneEditedFrame(c, o, wf, inp, mode, noCaptions, editors, n > 1 ? `viggle-frame-edit-${w + 1}.png` : 'viggle-frame-edit.png');
    /* o roteiro (6 seções) descreve o vídeo INTEIRO com tempos: numa janela ele mandaria a ação errada — usa o pedido */
    const winScript = n > 1 && script && /detailed_description:/.test(script) ? script.replace(/(detailed_description:)[\s\S]*?(\n\s*overall_soundscape:)/, `$1\n[Shot 1] The target video shows exactly the same action as <Video 1>, at the same moments, with the new characters in place of the old ones in every frame; it passes through <Picture 1> at ${frameAt.toFixed(1)} s.$2`) : undefined;
    const prompt = viggleprompt(n > 1 ? winScript : script, c.project.idea, mode, len, { frameAtSec: frameAt, noCaptions });
    const settings: Record<string, unknown> = { prompt, video_guide: wv, image_refs: [edited], video_prompt_type: pin ? 'FIVU' : 'IVU', ...(pin ? { frames_positions: String(Math.round(frameAt * 24) + 1) } : {}), multi_prompts_gen_type: 'FG', video_length: `${Math.max(1, Math.round(len))}s`,
      resolution: `${size.width}x${size.height}`, seed };
    const ch = applyH3Choice(base, settings, fam ? cfg.h3?.[fam] : undefined);
    if (ch.note && w === 0) c.log(ch.note);
    modelUsed = ch.modelType;
    c.log(`${tag}: Viggle ${ch.modelType}…`);
    const res = await client.generate(ch.modelType, ch.settings, c.signal, c.log);
    if (res.unknownKeys.length) c.log(`Wan2GP: chaves desconhecidas para ${ch.modelType}: ${res.unknownKeys.join(', ')}`);
    const pick = res.files.find((f) => /\.(mp4|mov|webm|mkv)$/i.test(f) && fs.existsSync(f));
    if (!pick) throw new Error(`o Viggle não gerou a ${tag}: ${res.files.join(', ')}`);
    /* mesma medida, 24 fps e a duração exata da janela (último quadro repetido se vier um pouco menor) */
    await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', pick, '-vf', `fps=24,scale=${size.width}:${size.height}:flags=lanczos,setsar=1,tpad=stop_mode=clone:stop_duration=1`, '-t', len.toFixed(3), '-an', '-c:v', 'libx264', '-crf', '16', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', part], c.signal);
    fs.writeFileSync(sigF, sig);
    parts.push(part);
  }
  const final = primaryFile('edit', c);
  ensureDir(final);
  const list = path.join(wdir, 'lista.txt');
  fs.writeFileSync(list, parts.map((p) => `file '${p.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
  const joined = path.join(wdir, 'emendado.mp4');
  await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', joined], c.signal);
  /* som: o do vídeo original, inteiro (as janelas saem mudas para emendar sem estalo) */
  await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', joined, '-i', src.video, '-map', '0:v:0', '-map', '1:a:0?', '-c:v', 'copy', '-c:a', 'aac', '-shortest', final], c.signal);
  c.log(`remake pronto: ${path.basename(final)} (${mode}, ${modelUsed}, ${n} janela(s), ${src.seconds.toFixed(1)} s)`);
  return { files: [final] };
}

/**
 * 2ª passada da rota "Guru Motion + troca no H3": o clone do Guru Motion (movimento e câmera do original, personagem novo
 * aproximado pelo Kling) vai ao MiniMax H3 Ref2VA do Wan2GP com a LoRA de troca de personagem (h3_character_swap, preset
 * "BFS Character Swap" do Wan2GP): <Video 1> = guia alinhado (cenário, câmera, pose, movimento), <Picture 1> = a FOTO
 * anexada do personagem (sem quadro repintado). Janelas de até 8 s; janelas já feitas do mesmo clone são reaproveitadas.
 */
export const H3_SWAP_LORA_URL = 'https://huggingface.co/Alissonerdx/Minimax-H3-ComfyUI/resolve/main/loras/minimax_h3_character_swap_v1.1_ref2va_fro.safetensors';
export function h3SwapLoraFile(wan2gpRoot: string): string {
  let files: string[] = [];
  try { files = fs.readdirSync(path.join(wan2gpRoot, 'loras', 'minimax_h3')); } catch { /* sem pasta */ }
  /* a versão mais nova instalada; sem nenhuma, o Wan2GP baixa a do preset dele (v1.1) */
  const got = files.filter((x) => /character[_ -]?swap/i.test(x) && !/image/i.test(x) && /\.safetensors$/i.test(x)).sort((x, y) => y.localeCompare(x, undefined, { numeric: true }));
  return got[0] ?? H3_SWAP_LORA_URL;
}
/** acelerador de 8 passos do Ref2VA que o Wan2GP aceita (o perfil "Lightx2v Ref2V 8 Steps" dele): o MiniMax-H3-Ref2VA-Acc-8Step
 *  traz camadas inteiras (final_layer.audio_out…) e o Wan2GP recusa ("contains non Lora keys") */
export const H3_SWAP_ACCEL_URL = 'https://huggingface.co/DeepBeepMeep/MiniMax-H3/resolve/main/loras/minimax_h3_lightx2v_ref2v_turbo_8step_alpha8_v1.0_768p_bf16.safetensors';
export function h3SwapAccelLora(wan2gpRoot: string): string {
  let files: string[] = [];
  try { files = fs.readdirSync(path.join(wan2gpRoot, 'loras', 'minimax_h3')); } catch { /* sem pasta */ }
  return files.filter((x) => /lightx2v_ref2v_turbo_8step/i.test(x)).sort((x, y) => y.localeCompare(x, undefined, { numeric: true }))[0] ?? H3_SWAP_ACCEL_URL;
}
/** modo da LoRA de troca: a v1.1 (BFS, "Aligned Guide") lê o vídeo como guia alinhado (VU2); a v1.5 (a do workflow do
 *  ComfyUI do app) lê o vídeo em contexto como <Video 1> (VU) — com VU2 a v1.5 só COPIA o vídeo (gato laranja continuou laranja) */
/** Janelas da troca no H3 respeitando os CORTES do vídeo: cada plano vira um ou mais trechos de até `win` s (iguais dentro
 *  do plano); planos curtos (< 0,75 s) entram no vizinho. Sem cortes = janelas iguais como antes. Função pura.
 *  (roupão listrado, 25/12: a janela atravessava o corte para a COBRA e o H3 emendou tudo num plano só, sem a cobra) */
export function h3Segments(total: number, win: number, cuts: number[]): Array<{ s: number; d: number }> {
  const cs = [...new Set(cuts.filter((t) => t > 0.75 && t < total - 0.75).map((t) => Math.round(t * 1000) / 1000))].sort((a, b) => a - b);
  const bounds = [0, ...cs, total];
  const shots: Array<{ s: number; d: number }> = [];
  for (let i = 0; i < bounds.length - 1; i++) {
    const d = bounds[i + 1]! - bounds[i]!;
    if (d < 0.75 && shots.length) shots[shots.length - 1]!.d += d; else shots.push({ s: bounds[i]!, d });
  }
  const out: Array<{ s: number; d: number }> = [];
  for (const sh of shots) { const k = Math.max(1, Math.ceil(sh.d / win - 0.05)); for (let j = 0; j < k; j++) out.push({ s: sh.s + (sh.d / k) * j, d: sh.d / k }); }
  return out;
}
export function h3SwapAligned(lora: string): boolean { return /v1[._]1|aligned|bfs/i.test(path.basename(lora)); }
/** pedido da v1.5 (o mesmo do workflow do ComfyUI): quem sai em <Video 1>, quem entra em <Picture 1> */
export function h3SwapPromptV15(target: string, subject: string, look = false, keep = ''): string {
  return [`Replace ${target ? `the one in <Video 1> who is ${target}` : 'the main character in <Video 1>'} with the character in <Picture 1>: ${subject}.`,
    /* do <Picture 1> vem SÓ a identidade (cara, pelagem, manchas); a ROUPA e os acessórios são os de <Video 1> — com "clothing"
       o gato frajola perdeu o roupão rosa do original (roupão-rosa, 24/12) */
    "Take only the identity from <Picture 1>: face, head, fur or hair colour and markings, in every frame.",
    /* sem exemplos de roupa: "(robe, glasses, bandana…)" fez o H3 trocar o roupão rosa por uma bandana (24/12) */
    'The new character wears exactly the same outfit as the replaced character in <Video 1>, with the same colours and fit, and holds the same objects; add no clothing or accessory that is not in <Video 1>.',
    "Follow the source performance's pose, gaze, facial expression and movement at every moment, and the camera, cuts and timing of <Video 1>.",
    'Every shot, cut and camera framing comes from <Video 1>, from its first frame to its last.',
    'Only this one character changes: every other person or animal in <Video 1> keeps their own look and actions.',
    ...(keep ? [`Do not change ${keep}: they keep their own species, face, fur and clothing in every frame.`] : []),
    'Preserve the scene and the sound of <Video 1>. No caption or subtitle text anywhere.',
    /* janelas 2+: <Picture 2> = quadro da 1ª janela, o personagem novo JÁ trocado e vestido — a 2ª janela do roupão rosa,
       gerada sem saber da 1ª, saiu sem o roupão (24/12) */
    ...(look ? ['<Picture 2> shows the new character earlier in this same video, already replaced and dressed: keep exactly that look, fur and outfit in every frame.'] : [])].join(' ');
}
export function h3SwapPrompt(subject: string): string {
  return `body_swap: subject_definitions: <Subject 1> is the ${subject} shown in <Picture 1>, whose identity, face, head, hair or fur, skin, body shape, proportions and clothing define the character in the target video. The guide video provides the scene and the performance: its background, environment, lighting, camera, framing, body pose, hand and arm movement, head rotation, gaze direction, lip movement and facial expression, frame by frame; only the main subject of the guide video is replaced: its face, hair, body and clothing become <Subject 1>.  summary: [video generation + reference] Replace the guide subject with <Subject 1>, keeping the scene, camera and the complete motion and performance of the guide video.  detailed_description: [Shot 1] <Subject 1> takes the exact place of the guide subject and moves with the same timing, body pose, gestures, head motion, gaze, speech and facial expressions, while keeping the complete identity from <Picture 1>: facial structure, hair or fur, markings, skin, body shape and clothing stay stable in every frame. The background, lighting, colors and camera of the guide video are preserved. Prevent identity drift, clothing changes, texture crawling and flicker.`;
}
async function h3SwapRefine(c: ExecContext, o: ExecutorOptions): Promise<ExecResult> {
  const prm = (c.step.params ?? {}) as Record<string, unknown>;
  const cfg = c.settings.wan2gp;
  if (!cfg?.root) throw new Error('Wan2GP não configurado (a troca no H3 roda no Wan2GP: Provedores → Wan2GP)');
  const source = String(prm['source'] ?? 'original');
  const inp = viggleInputs(c.project);
  /* 'original' = o vídeo anexado (o reel do Instagram): o H3 troca o personagem no vídeo LIMPO — o clone do Guru como guia
     só era copiado pelo H3, com os defeitos do Kling (sombra do personagem antigo, borrões) */
  if (source === 'original' && !inp.video) throw new Error('anexe o vídeo que será clonado (anexo de vídeo no projeto)');
  const base = source === 'original' ? attachmentPath(c.projectDir, inp.video!) : path.resolve(c.projectDir, source);
  if (!fs.existsSync(base) || fs.statSync(base).size < 10_000) throw new Error(`a troca no H3 precisa do vídeo de origem (${source === 'original' ? 'anexo de vídeo' : source})`);
  /* QUEM ENTRA: cada foto anexada (fora o "quadro editado") é um personagem novo — UMA PASSADA DO H3 POR PERSONAGEM, cada
     passada sobre o resultado da anterior (a LoRA de troca muda um personagem por geração) */
  const refs = inp.refs.map((x) => ({ a: x, f: attachmentPath(c.projectDir, x) })).filter((x) => fs.existsSync(x.f)).slice(0, Math.max(1, Math.min(4, Number(prm['maxSwaps'] ?? 4) || 4)));
  if (!refs.length) throw new Error('anexe a foto do personagem novo (imagem) — ela é a <Picture 1> da troca no H3');
  const ref = refs[0]!;
  /* quem SAI: param target, senão o pedido do projeto ("troque o gato laranja de roupão rosa…") sem a lista do resto */
  const target = String(prm['target'] ?? '').trim() || swapOnly(c.project.idea).replace(/^\s*(?:troque|substitua|replace)\s+/i, '').replace(/\s+(?:por|pelo|pela|with)\s+.*$/i, '').trim();
  const subjectOf = (r: typeof ref) => String(refs.length === 1 ? prm['subject'] ?? '' : '').trim() || (r.a.note && /[a-z]{3,}\s+[a-z]{3,}/i.test(r.a.note) ? r.a.note : '') || c.project.idea;
  const full = await ff.run(c.settings.ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', base], c.signal).then((r) => parseFloat(r.stdout.trim()) || 0);
  if (full < 1) throw new Error(`vídeo de origem sem duração legível: ${source}`);
  const total = Math.min(full, Math.max(3, Number(c.project.targetDurationSec) || full));
  const win = clamp(Number(prm['windowSec'] ?? 8) || 8, 3, 10);
  /* cortes do vídeo (mudança de plano): as janelas não atravessam um corte */
  const cuts = await ff.run(c.settings.ffmpeg, ['-hide_banner', '-v', 'info', '-t', total.toFixed(3), '-i', base, '-an', '-vf', "select='gt(scene,0.35)',showinfo", '-f', 'null', '-'], c.signal)
    .then((r) => [...`${r.stdout}\n${r.stderr}`.matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1]))).catch(() => [] as number[]);
  const segs = h3Segments(total, win, cuts);
  const n = segs.length, len = total / n;
  const byCuts = cuts.length > 0;
  if (byCuts) c.log(`cortes no vídeo: ${cuts.map((t) => t.toFixed(1) + ' s').join(', ')} → ${n} trecho(s) que não atravessam um corte`);
  const dir = path.join(c.outDir, source === 'original' ? 'h3-original' : 'h3-troca');
  fs.mkdirSync(dir, { recursive: true });
  const lora = h3SwapLoraFile(cfg.root);
  const aligned = h3SwapAligned(lora);
  /* QUEM SAI, em inglês e pela imagem: o revisor (harness do projeto) olha um quadro e as fotos. Com o alvo em português
     ("o gato preto ao lado do husky") o H3 trocou o HUSKY (cinema-16+, 24/12) — o gato preto já parecia frajola */
  let swaps: Array<{ r: typeof ref; target: string; keep: string }> = refs.length === 1 ? [{ r: ref, target, keep: '' }] : [];
  if (!aligned && !prm['target']) {
    const tj = path.join(dir, 'alvo.json'), want = crypto.createHash('sha1').update(`${swapOnly(c.project.idea)}:${fs.statSync(base).size}${refs.length > 1 ? ':' + refs.map((r) => r.a.file).join('|') : ''}`).digest('hex');
    try {
      const j = JSON.parse(fs.readFileSync(tj, 'utf8')) as { sig?: string; target?: string; keep?: string; swaps?: Array<{ n: number; target: string; keep?: string }> };
      if (j.sig === want && refs.length === 1 && j.target) swaps = [{ r: ref, target: j.target, keep: j.keep ?? '' }];
      if (j.sig === want && refs.length > 1 && j.swaps?.length) swaps = j.swaps.filter((x) => refs[x.n - 1]).map((x) => ({ r: refs[x.n - 1]!, target: x.target, keep: x.keep ?? '' }));
    } catch { /* perguntar */ }
    const asked = refs.length === 1 ? swaps[0]!.target !== target || !!swaps[0]!.keep : swaps.length > 0;
    if (!asked) {
      const fr = path.join(dir, 'alvo-quadro.jpg');
      try {
        await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-ss', '0.5', '-i', base, '-frames:v', '1', '-vf', 'scale=-2:720', fr], c.signal);
        if (refs.length === 1) {
          const out = await askProjectHarnessJson(c, `Image 1 is a frame of a video. Image 2 is a NEW character that will replace ONE character of that video.\nThe user's request (Portuguese): "${swapOnly(c.project.idea)}"\nAnswer ONLY with JSON: {"target":"short English description of the ONE character in image 1 that must be replaced, with its position and distinctive look (e.g. 'the small black cat on the left, beside the husky')","keep":"short English list of the OTHER characters in image 1 that must stay unchanged (e.g. 'the husky and the man in the red vest'), or empty"}`, [fr, ref.f], dir);
          const m = /\{[\s\S]*\}/.exec(out); const j = m ? JSON.parse(m[0]) as { target?: string; keep?: string } : {};
          if (j.target && j.target.length > 5) { swaps = [{ r: ref, target: j.target.trim().replace(/^the\s+one\s+/i, ''), keep: (j.keep ?? '').trim() }]; fs.writeFileSync(tj, JSON.stringify({ sig: want, target: swaps[0]!.target, keep: swaps[0]!.keep }, null, 2)); }
        } else {
          const out = await askProjectHarnessJson(c, `Image 1 is a frame of a video. Images 2 to ${refs.length + 1} are NEW characters; each one replaces ONE different character of that video.\nThe user's request (Portuguese): "${swapOnly(c.project.idea)}"\nAnswer ONLY with JSON: {"swaps":[{"n":1,"target":"short English description of the character in image 1 that new character n (image n+1) replaces, with its position and distinctive look","keep":"short English list of the characters in image 1 that are NOT replaced by anyone, or empty"}]} — one item per new character that replaces someone; n counts the new characters from 1.`, [fr, ...refs.map((r) => r.f)], dir);
          const m = /\{[\s\S]*\}/.exec(out); const j = m ? JSON.parse(m[0]) as { swaps?: Array<{ n?: number; target?: string; keep?: string }> } : {};
          const ok = (j.swaps ?? []).filter((x) => x.n && refs[x.n - 1] && x.target && x.target.length > 5);
          if (ok.length) { swaps = ok.map((x) => ({ r: refs[x.n! - 1]!, target: x.target!.trim(), keep: (x.keep ?? '').trim() })); fs.writeFileSync(tj, JSON.stringify({ sig: want, swaps: ok }, null, 2)); }
        }
        if (!fs.existsSync(tj)) c.log('revisor não respondeu com JSON — usando o pedido do projeto (pode confundir o H3)');
        else c.log(`revisor: ${swaps.map((x) => `troca ${x.target}`).join(' · ')}${swaps[0]?.keep ? ` · mantém ${swaps[0].keep}` : ''}`);
      } catch (e) { if (c.signal.aborted) throw e; c.log(`revisor não respondeu sobre quem trocar (${(e as Error).message.slice(0, 120)}) — usando o pedido do projeto`); }
    }
  }
  /* sem resposta com várias fotos: SAI/ENTRA do roteiro, senão uma passada por foto com o pedido do projeto */
  if (!swaps.length) {
    let script = ''; try { script = fs.readFileSync(path.join(c.projectDir, 'script.md'), 'utf8'); } catch { /* sem roteiro */ }
    const pairs = cloneSwapPairs(script);
    /* nota do anexo "entra no lugar do gato prateado…": cada foto com o SEU alvo — antes as duas passadas iam no mesmo
       alvo (o pedido do projeto) e o 2º gato nunca era trocado (gatos na cozinha, 27/12) */
    const noteTarget = (r: (typeof refs)[number]): string | undefined => {
      const m = /no lugar d[oae]s?\s+(.+?)(?:[:;]|\.\s|$)/i.exec(String((r.a as { note?: string }).note ?? ''));
      return m && m[1]!.trim().length > 3 ? m[1]!.trim() : undefined;
    };
    swaps = refs.map((r, i) => ({ r, target: pairs[i] ? swapTarget(pairs[i]!.sai).replace(/^the\s+/i, '') : noteTarget(r) ?? target, keep: '' }));
    /* mantém: quem já foi trocado (agora é o personagem novo, pelo nome da nota) e quem ainda vai ser */
    const nameOf = (r: (typeof refs)[number]) => String((r.a as { note?: string }).note ?? '').split(/[,:]/)[0]!.trim();
    if (refs.length > 1) for (const [i, x] of swaps.entries()) x.keep = swaps.map((y, j) => (j < i ? nameOf(y.r) : j > i ? y.target : '')).filter(Boolean).join(', ');
  }
  const dims = await ff.run(c.settings.ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', base], c.signal).then((r) => r.stdout.trim().split(',').map(Number)).catch(() => [720, 1280]);
  /* saída em 720 no lado menor (o reel vem em 1080x1920) */
  const sc = Math.min(1, 720 / Math.min(dims[0] || 720, dims[1] || 1280));
  const W = Math.round((dims[0] || 720) * sc) & ~1, H = Math.round((dims[1] || 1280) * sc) & ~1;
  const size = fitArea(W, H, Number(prm['megapixels'] ?? 0.45) || 0.45, 32);
  const accel = String(prm['accelLora'] ?? h3SwapAccelLora(cfg.root));
  const client = Wan2gpClient.get(cfg, path.join(o.toolsDir ?? path.resolve(__dirname, '../../tools'), 'wan2gp_bridge.py'));
  const model = String(prm['model'] ?? 'minimax_h3_ref2va');
  const P = swaps.length;
  c.log(`troca de personagem no MiniMax H3 (Wan2GP, LoRA ${path.basename(lora)}): ${source === 'original' ? 'vídeo original' : 'clone do Guru'} de ${total.toFixed(1)} s em ${n} janela(s) de ${len.toFixed(1)} s, ${P > 1 ? `${P} passadas (uma por personagem)` : `referência ${path.basename(ref.f)}`}`);
  /* uma passada = todas as janelas com UM personagem; a passada k usa o resultado da k-1 como <Video 1> */
  const runPass = async (src: string, sw: (typeof swaps)[number], pdir: string, tag: string, cropMode = false): Promise<string> => {
    fs.mkdirSync(pdir, { recursive: true });
    const subject = subjectOf(sw.r);
    const baseSig = crypto.createHash('sha1').update(`${fs.statSync(src).size}:${fs.statSync(src).mtimeMs}:${sw.r.f}:${lora}:${total.toFixed(2)}:${aligned ? "vu2" : "vu-v15-roupa"}`).digest('hex');
    const tSig = sw.target === target && !sw.keep ? '' : `:${crypto.createHash('sha1').update(sw.target + '|' + sw.keep).digest('hex').slice(0, 10)}`;
    const parts: string[] = [];
    /* quadro do personagem novo na 1ª janela (meio dela): referência de visual/roupa para as janelas seguintes */
    const lookFrame = path.join(pdir, 'visual-janela-01.png');
    /* plano sem o personagem que sai (a cobra no chão): copia o trecho, sem H3 — o revisor olha o quadro do meio */
    const presFile = path.join(pdir, 'presenca.json');
    let pres: Record<string, boolean> = {}; try { pres = JSON.parse(fs.readFileSync(presFile, 'utf8')) as Record<string, boolean>; } catch { /* novo */ }
    const visible = async (sg: { s: number; d: number }): Promise<boolean> => {
      if (!byCuts || aligned) return true;
      const key = `${sg.s.toFixed(2)}+${sg.d.toFixed(2)}|${sw.target}`;
      if (key in pres) return pres[key]!;
      const fr = path.join(pdir, `plano-${sg.s.toFixed(2)}.jpg`);
      try {
        await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-ss', (sg.s + sg.d / 2).toFixed(3), '-i', base, '-frames:v', '1', '-vf', 'scale=-2:540', fr], c.signal);
        /* "seen" obrigatório: sem descrever o quadro (não abriu a imagem), a resposta não vale e o plano vai ao H3 */
        const out = await askProjectHarnessJson(c, `Look at Image 1. Is this character visible in it (even partially): ${sw.target}?\nAnswer ONLY with JSON: {"seen":"one short sentence describing what Image 1 shows","visible": true or false}`, [fr], pdir);
        const j = out ? JSON.parse(out) as { visible?: boolean; seen?: string } : {};
        const v = typeof j.visible === 'boolean' && (j.seen ?? '').trim().length > 12 && !/no image|not provided|cannot see|can't see|unable to (?:see|view)/i.test(j.seen ?? '') ? j.visible : undefined;
        c.log(`revisor, plano ${sg.s.toFixed(1)} s: ${(j.seen ?? '(sem descrição)').slice(0, 120)} → ${v === undefined ? 'sem certeza, vai ao H3' : v ? 'aparece' : 'não aparece'}`);
        if (typeof v !== 'boolean') return true;
        pres[key] = v; fs.writeFileSync(presFile, JSON.stringify(pres, null, 2));
        return v;
      } catch (e) { if (c.signal.aborted) throw e; return true; }
    };
    /* VÁRIAS passadas num plano contínuo (sem cortes): a janela onde o personagem desta passada só aparece em parte vai ao H3
       só nesse trecho; o resto é copiado — gatos na cozinha (27/12): o gato rajado sai aos ~10 s e, na 2ª passada, o H3
       trocou o FRAJOLA do close final pela gata branca */
    let lsegs: Array<{ s: number; d: number; copy?: boolean }> = segs;
    /* VÁRIAS passadas num plano contínuo (sem cortes): o revisor olha 1 quadro por segundo do vídeo INTEIRO e o H3 só entra
       de onde o personagem desta passada aparece até onde some (com margem), em janelas de até ${win} s; o resto é copiado.
       Gatos na cozinha (27/12): com 4 quadros por janela fixa o revisor perdeu o gato rajado trazendo a caixa (7,5–10 s) e a
       gata branca sumia de repente aos 6,3 s */
    if (P > 1 && !byCuts && !aligned) {
      /* o vídeo DESTA passada (a anterior pode ter desenhado o personagem onde o original só mostrava a cauda — gatos 7,5–9 s) */
      const key = `timeline2|${fs.statSync(src).size}|${total.toFixed(2)}|${sw.target}`;
      let vis = (pres as unknown as Record<string, boolean[] | boolean>)[key] as boolean[] | undefined;
      const step = total / Math.min(20, Math.max(4, Math.round(total)));
      const times: number[] = []; for (let t = step / 2; t < total; t += step) times.push(t);
      if (!Array.isArray(vis) || vis.length !== times.length) {
        vis = undefined;
        const frs: string[] = [];
        for (const [j, t] of times.entries()) {
          const fr = path.join(pdir, `presenca-${String(j).padStart(2, '0')}.jpg`);
          await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-ss', t.toFixed(3), '-i', src, '-frames:v', '1', '-vf', 'scale=-2:360', fr], c.signal).catch(() => undefined);
          if (fs.existsSync(fr)) frs.push(fr);
        }
        if (frs.length === times.length) {
          const out = await askProjectHarnessJson(c, `Images 1 to ${frs.length} are frames of ONE continuous video shot, in time order (one every ${step.toFixed(1)} s). For EACH image, is this character visible in it, even partially or only an ear, paw or tail at the edge: ${sw.target}?\nAnswer ONLY with JSON: {"seen":"one short sentence on when the character enters and leaves","visible":[${frs.map(() => 'true|false').join(', ')}]}`, frs, pdir);
          try { const j = JSON.parse(out) as { seen?: string; visible?: unknown }; if (Array.isArray(j.visible) && j.visible.length === frs.length && j.visible.every((x) => typeof x === 'boolean')) { vis = j.visible as boolean[]; c.log(`${tag}revisor: ${(j.seen ?? '').slice(0, 160)}`); (pres as unknown as Record<string, boolean[]>)[key] = vis; fs.writeFileSync(presFile, JSON.stringify(pres, null, 2)); } } catch { /* sem resposta */ }
        }
      }
      if (vis && vis.some(Boolean) && !vis.every(Boolean)) {
        const first = vis.indexOf(true), last = vis.lastIndexOf(true);
        let b0 = Math.max(0, times[first]! - step), e0 = Math.min(total, times[last]! + step);
        if (b0 < 0.6) b0 = 0; if (total - e0 < 0.6) e0 = total;
        const k = Math.max(1, Math.ceil((e0 - b0) / win)), dd = (e0 - b0) / k;
        lsegs = [];
        if (b0 > 0) lsegs.push({ s: 0, d: b0, copy: true });
        for (let q = 0; q < k; q++) lsegs.push({ s: b0 + q * dd, d: dd });
        if (e0 < total) lsegs.push({ s: e0, d: total - e0, copy: true });
        c.log(`${tag}${sw.target.slice(0, 60)} aparece de ${b0.toFixed(1)} a ${e0.toFixed(1)} s — H3 só nesse trecho (${k} janela(s)), o resto copiado`);
      } else if (vis && !vis.some(Boolean)) { lsegs = [{ s: 0, d: total, copy: true }]; c.log(`${tag}o revisor não viu ${sw.target.slice(0, 60)} no vídeo — passada copiada`); }
    }
    const n = lsegs.length;
    const split = lsegs.length !== segs.length || lsegs.some((x) => x.copy);
    let firstSwapped = -1;
    for (let i = 0; i < n; i++) {
      const nn = String(i + 1).padStart(2, '0');
      const sg = lsegs[i]!, segSig = byCuts || split ? `:${sg.s.toFixed(2)}+${sg.d.toFixed(2)}` : '';
      const part = path.join(pdir, `refeito-${nn}.mp4`), sig = part + '.origem';
      /* janelas 2+ (v1.5) dependem do visual da 1ª: assinatura própria (a 1ª continua reaproveitável) */
      const wantSig = (i > 0 && !aligned ? `${baseSig}:visual` : baseSig) + tSig + segSig + (cropMode ? ':recorte' : '');
      /* trecho COPIADO do original só é reaproveitado se o revisor ainda diz que o personagem não aparece (sem a decisão
         guardada, volta a perguntar — roupão listrado: a cópia feita com o revisor cego foi reaproveitada) */
      const copyKey = `${sg.s.toFixed(2)}+${sg.d.toFixed(2)}|${sw.target}`;
      const staleCopy = fs.existsSync(part + '.copia') && pres[copyKey] !== false;
      const okSig = (() => { try { const v = fs.readFileSync(sig, 'utf8'); return v === wantSig || (v === wantSig + ':copia' && pres[copyKey] === false); } catch { return false; } })();
      try { if (!staleCopy && okSig && fs.statSync(part).size > 10_000) { c.log(`${tag}janela ${i + 1}/${n}: reaproveitada`); parts.push(part); if (firstSwapped < 0 && !fs.existsSync(part + '.copia')) firstSwapped = parts.length - 1; continue; } } catch { /* refazer */ }
      const seg = path.join(pdir, `janela-${nn}.mp4`);
      if (sg.copy || !(await visible(sg))) {
        c.log(`${tag}janela ${i + 1}/${n} (${sg.s.toFixed(1)}–${(sg.s + sg.d).toFixed(1)} s): o personagem não aparece neste plano — trecho copiado do vídeo, sem H3`);
        await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-ss', sg.s.toFixed(3), '-i', src, '-t', sg.d.toFixed(3), '-an', '-vf', `scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2,fps=24,setsar=1,format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', part], c.signal);
        fs.writeFileSync(sig, wantSig + ':copia'); fs.writeFileSync(part + '.copia', '1'); parts.push(part); continue;
      }
      try { fs.unlinkSync(part + '.copia'); } catch { /* não era cópia */ }
      await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-ss', sg.s.toFixed(3), '-i', src, '-t', sg.d.toFixed(3), '-vf', 'fps=24,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-c:a', 'aac', '-b:a', '160k', seg], c.signal);
      if (firstSwapped >= 0 && !aligned && !fs.existsSync(lookFrame)) await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-ss', (lsegs[firstSwapped]!.d / 2).toFixed(3), '-i', parts[firstSwapped]!, '-frames:v', '1', lookFrame], c.signal).catch(() => undefined);
      const look = firstSwapped >= 0 && !aligned && fs.existsSync(lookFrame);
      /* TROCA POR RECORTE (2ª passada em diante): o H3 troca o personagem mais central, seja qual for o texto — gatos na
         cozinha (27/12): na 2ª passada trocou de novo o gato da pia e só vestiu o rajado. O H3 vê só a região do alvo
         (caixa do revisor, união de 3 quadros) e o resultado é colado sobre a passada anterior com borda suavizada */
      const box = cropMode ? await swapCropBox(c, seg, sw.target, sw.keep, pdir, `${sg.s.toFixed(2)}+${sg.d.toFixed(2)}`) : undefined;
      const guide = box ? path.join(pdir, `recorte-${nn}.mp4`) : seg;
      if (box) {
        await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', seg, '-vf', `crop=${box.w}:${box.h}:${box.x}:${box.y},format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-an', guide], c.signal);
        c.log(`${tag}janela ${i + 1}/${n}: troca por recorte — região ${box.w}x${box.h} em (${box.x},${box.y}) de ${box.W}x${box.H}`);
      }
      const gsize = box ? fitArea(box.w, box.h, Number(prm['megapixels'] ?? 0.45) || 0.45, 32) : size;
      const settings: Record<string, unknown> = { prompt: aligned ? h3SwapPrompt(subject) : h3SwapPromptV15(sw.target, subject, look, box ? '' : sw.keep), video_guide: guide, image_refs: look ? [sw.r.f, lookFrame] : [sw.r.f], video_prompt_type: aligned ? 'IVU2' : 'IVU',
        activated_loras: [lora, accel], loras_multipliers: '1.0 1.0', num_inference_steps: 8, guidance_scale: 1, flow_shift: 12, sample_solver: 'euler',
        video_length: `${Math.max(1, Math.round(sg.d))}s`, resolution: `${gsize.width}x${gsize.height}`, seed: parseInt(crypto.createHash('md5').update(c.project.id).digest('hex').slice(0, 8), 16) % 2147483647 };
      c.log(`${tag}janela ${i + 1}/${n} (${sg.s.toFixed(1)}–${(sg.s + sg.d).toFixed(1)} s): H3 Ref2VA + troca de personagem no Wan2GP…`);
      const res = await client.generate(model, settings, c.signal, c.log);
      if (res.unknownKeys.length && i === 0) c.log(`Wan2GP: chaves desconhecidas para ${model}: ${res.unknownKeys.join(', ')}`);
      const pick = res.files.find((f) => /\.(mp4|mov|webm|mkv)$/i.test(f) && fs.existsSync(f));
      if (!pick) throw new Error(`o H3 (troca de personagem) não gerou a janela ${i + 1}: ${res.files.join(', ')}`);
      if (box) {
        /* cola o recorte trocado sobre a janela da passada anterior SÓ onde o H3 mudou algo (máscara pela diferença, dilatada e
           desfocada) — o retângulo inteiro deixava a área delimitada visível (cor do fundo refeita, gatos v5 27/12); a borda
           suavizada nos lados que não tocam a moldura continua */
        const F = Math.max(8, Math.round(Math.min(box.w, box.h) * 0.08));
        const dl = box.x > 0 ? 'X' : '99999', dr = box.x + box.w < box.W ? '(W-1-X)' : '99999', dt = box.y > 0 ? 'Y' : '99999', db = box.y + box.h < box.H ? '(H-1-Y)' : '99999';
        await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', seg, '-i', pick, '-filter_complex',
          `[1:v]scale=${box.w}:${box.h},fps=24,setsar=1,format=rgb24,split[fa][fb];[0:v]fps=24,setsar=1,format=rgb24,split[bg][b2];[b2]crop=${box.w}:${box.h}:${box.x}:${box.y}[oc];`
          + `[fb][oc]blend=all_mode=difference:shortest=1,format=gray,lut=y='if(gt(val\\,26)\\,255\\,0)',dilation,dilation,dilation,dilation,dilation,dilation,dilation,dilation,gblur=sigma=7,geq=lum='lum(X\\,Y)*clip(min(min(${dl}\\,${dr})\\,min(${dt}\\,${db}))/${F}\\,0\\,1)'[m];[fa][m]alphamerge[fg];`
          + `[bg][fg]overlay=${box.x}:${box.y}:eof_action=pass,scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2,format=yuv420p[v]`,
          '-map', '[v]', '-t', sg.d.toFixed(3), '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', part], c.signal);
      } else await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', pick, '-t', sg.d.toFixed(3), '-an', '-vf', `scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2,fps=24,setsar=1,format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', part], c.signal);
      fs.writeFileSync(sig, wantSig);
      parts.push(part);
      if (firstSwapped < 0) firstSwapped = parts.length - 1;
    }
    const list = path.join(pdir, 'lista.txt');
    fs.writeFileSync(list, parts.map((f) => `file '${f.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
    const out = path.join(pdir, 'emendado.mp4');
    await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', out], c.signal);
    return out;
  };
  /* DOIS OU MAIS personagens: trechos de ~5 s, cada um num pedido SEPARADO ao H3 Ref2VA (UltraFrame) com a foto de TODOS os
     que aparecem nele ("o gato laranja vira o da foto 1, o rajado o da foto 2"), depois emendados com o som original.
     Ideia do usuário (gatos na cozinha, 27/12): as passadas com recorte deixavam a área delimitada visível e o H3 com a LoRA
     trocava sempre o gato do centro; o vídeo inteiro num pedido só quebra (2ª janela mostra as fotos, 3ª volta ao original).
     swapMode: 'passes' volta às passadas por personagem */
  /* descrição CURTA do personagem novo: com a nota inteira ("Hyper-realistic … photorealistic …") o UltraFrame devolveu a
     foto de referência num fundo de estúdio em vez da cozinha (gatos, trechos 2 e 3, 27/12) */
  const shortSubject = (t: string) => t.replace(/^[^:]*?\b(?:entra|no lugar)\b[^:]*:\s*/i, '').replace(/\b(?:hyper-?realistic|photorealistic|ultra-?realistic|realistic)\b\s*/gi, '')
    .split(/(?<=[.;])\s/)[0]!.replace(/[.;]\s*$/, '').slice(0, 170).trim();
  /* o trecho gerado ainda é a MESMA cena? SSIM mínimo (2 quadros/s, cinza, 72x128) contra o trecho original: os bons deram
     0,42–0,52; os que viraram a foto de estúdio, 0,08–0,14 */
  const sceneKept = async (gen: string, orig: string): Promise<number> => {
    const r = await ff.run(c.settings.ffmpeg, ['-v', 'error', '-i', gen, '-i', orig, '-lavfi', '[0]fps=2,scale=72:128,format=gray[a];[1]fps=2,scale=72:128,format=gray[b];[a][b]ssim=stats_file=-', '-f', 'null', '-'], c.signal).catch(() => ({ stdout: '', stderr: '' }));
    const v = [...`${r.stdout}\n${r.stderr}`.matchAll(/All:([\d.]+)/g)].map((m) => Number(m[1]));
    return v.length ? Math.min(...v) : 1;
  };
  const runChunks = async (): Promise<string> => {
    const cdir = path.join(dir, 'trechos'); fs.mkdirSync(cdir, { recursive: true });
    /* chunkModel 'pika': H3 Ref2VA base com o adaptador Pika H3 Flex Ref2VA (6 passos, sampler Pika Re-noise) — pedido do usuário, 01/01 */
    const pikaLora = prm['chunkModel'] === 'pika' ? (wan2gpLoraFile(c.settings.wan2gp?.root ?? '', 'pika_h3_flex_ref2va_v1_bf16.safetensors') ? 'pika_h3_flex_ref2va_v1_bf16.safetensors' : undefined) : undefined;
    if (prm['chunkModel'] === 'pika' && !pikaLora) throw new Error('Pika H3 Flex Ref2VA não está em loras/minimax_h3 do Wan2GP (pika_h3_flex_ref2va_v1_bf16.safetensors)');
    const cmodel = pikaLora ? 'minimax_h3_ref2va_pruned' : String(prm['chunkModel'] ?? 'minimax_h3_ref2va_pruned_ultraframe');
    const cmodelLabel = pikaLora ? 'minimax_h3_ref2va_pruned + Pika H3 Flex 6 passos' : cmodel;
    const chunks = h3Segments(total, clamp(Number(prm['chunkSec'] ?? 5) || 5, 3, 8), cuts);
    c.log(`troca em trechos: ${chunks.length} trecho(s) de ~${(total / chunks.length).toFixed(1)} s no ${cmodelLabel}, todos os personagens de cada trecho no mesmo pedido`);
    const presFile = path.join(cdir, 'presenca.json');
    let pres: Record<string, boolean[]> = {}; try { pres = JSON.parse(fs.readFileSync(presFile, 'utf8')) as Record<string, boolean[]>; } catch { /* novo */ }
    /* a MESMA semente em todos os trechos e tentativas (pedido do usuário, 27/12): o visual dos personagens não muda de um trecho
       para o outro; param seed fixa outra */
    const seed = Number.isFinite(Number(prm['seed'])) && prm['seed'] !== undefined ? Number(prm['seed']) : parseInt(crypto.createHash('md5').update(c.project.id).digest('hex').slice(0, 8), 16) % 2147483647;
    const parts: string[] = [];
    for (const [i, sg] of chunks.entries()) {
      const tag = `trecho ${i + 1}/${chunks.length} (${sg.s.toFixed(1)}–${(sg.s + sg.d).toFixed(1)} s)`;
      const chunk = path.join(cdir, `origem-${String(i + 1).padStart(2, '0')}.mp4`);
      if (!fs.existsSync(chunk)) await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-ss', sg.s.toFixed(3), '-t', sg.d.toFixed(3), '-i', base, '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', '-c:a', 'aac', chunk], c.signal);
      /* quem aparece no trecho: o revisor olha 4 quadros dele */
      const pkey = `${sg.s.toFixed(2)}+${sg.d.toFixed(2)}|${swaps.map((x) => x.target).join('|')}`;
      let vis = pres[pkey];
      /* o que ACONTECE no trecho, com os objetos ("traz a caixa do iPhone, acha a esponja"): vai no pedido — sem isso o H3
         trocou a caixa do iPhone por um prato e a piada sumiu (gatos, 27/12) */
      let seen = String((pres as unknown as Record<string, unknown>)[pkey + '#seen2'] ?? '');
      if (!Array.isArray(vis) || vis.length !== swaps.length || !seen) {
        vis = swaps.map(() => true);
        const frs: string[] = [];
        for (const [j, t] of [0.12, 0.38, 0.62, 0.88].entries()) {
          const fr = path.join(cdir, `presenca-${String(i + 1).padStart(2, '0')}-${j}.jpg`);
          await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-ss', (sg.d * t).toFixed(3), '-i', chunk, '-frames:v', '1', '-vf', 'scale=-2:480', fr], c.signal).catch(() => undefined);
          if (fs.existsSync(fr)) frs.push(fr);
        }
        if (frs.length) {
          const out = await askProjectHarnessJson(c, `Images 1 to ${frs.length} are frames of ONE short video clip, in time order.\nFor EACH of these characters, say if it is visible in ANY of the images (even partially, only a head, paw or tail at the edge):\n${swaps.map((x, j) => `${j + 1}. ${x.target}`).join('\n')}\nAnswer ONLY with JSON: {"seen":"one or two short sentences on what happens in the clip, naming every object that is handled or matters (e.g. a white iPhone box, a sponge); call the listed characters ONLY [1], [2]… (never describe their look)","visible":[${swaps.map(() => 'true|false').join(', ')}]}`, frs, cdir);
          try { const j = JSON.parse(out) as { seen?: string; visible?: unknown }; if (Array.isArray(j.visible) && j.visible.length === swaps.length && j.visible.every((x) => typeof x === 'boolean')) { vis = j.visible as boolean[]; pres[pkey] = vis; seen = (j.seen ?? '').trim(); (pres as unknown as Record<string, unknown>)[pkey + '#seen2'] = seen; fs.writeFileSync(presFile, JSON.stringify(pres, null, 2)); c.log(`${tag} · revisor: ${(j.seen ?? '').slice(0, 140)}`); } } catch { /* sem resposta: manda todos */ }
        }
      }
      const here = swaps.filter((_, j) => vis![j]);
      /* a ação com os personagens NOVOS ("[1] traz a caixa" → "o da <Picture 1> traz a caixa"): descrita com o gato laranja e o
         rajado, o H3 copiou o vídeo sem trocar ninguém (gatos v8, 27/12) */
      const act = /\[\d\]/.test(seen) ? seen.replace(/\[(\d)\]/g, (_m, d: string) => { const j = here.indexOf(swaps[Number(d) - 1]!); return j >= 0 ? `the new character from <Picture ${j + 1}>` : 'someone'; }) : '';
      const part = path.join(cdir, `parte-${String(i + 1).padStart(2, '0')}.mp4`);
      let gen = chunk;
      if (here.length) {
        const prompt = [here.length > 1 ? `Replace the ${here.length} characters in <Video 1>:` : 'Replace one character in <Video 1>:',
          ...here.map((x, k) => `- the one who is ${x.target} becomes the character in <Picture ${k + 1}>: ${shortSubject(subjectOf(x.r))}.`),
          `Take only the identity (face, fur or hair colour, markings, accessories) from ${here.length > 1 ? 'each picture' : '<Picture 1>'}. Each new character does exactly what the one it replaces does in <Video 1>, at every moment: same pose, gaze, expression, movement, entrances and exits, holding the same objects.`,
          ...(act ? [`What happens, with the same objects as in <Video 1>: ${act}`] : []),
          'Every other person, animal and object in <Video 1> stays as it is (no object becomes another one); add no person, hand or animal that is not in <Video 1>.',
          'Same place, camera, framing, lighting, cuts and timing as <Video 1>, from its first frame to its last. Preserve the sound of <Video 1>. No caption or text anywhere.'].join('\n');
        const sig = crypto.createHash('sha1').update(`${cmodelLabel}|${prompt}|${here.map((x) => x.r.f + ':' + fs.statSync(x.r.f).size).join('|')}|${fs.statSync(chunk).size}|${size.width}x${size.height}|${seed}`).digest('hex');
        const outF = path.join(cdir, `gerado-${String(i + 1).padStart(2, '0')}.mp4`), sigF = outF + '.sig';
        /* a troca ACONTECEU neste arquivo? o revisor olha 2 quadros (30% e 75%) e as fotos */
        const swapCheck = async (pick: string, k: number | string, dur = sg.d): Promise<boolean> => {
          let swapped = true;
          for (const at of [0.3, 0.75]) {
            if (!swapped) break;
            const fr = path.join(cdir, `confere-${String(i + 1).padStart(2, '0')}-${k}-${Math.round(at * 100)}.jpg`);
            await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-ss', (dur * at).toFixed(3), '-i', pick, '-frames:v', '1', '-vf', 'scale=-2:480', fr], c.signal).catch(() => undefined);
            if (fs.existsSync(fr)) {
              const lr = here.map((x, j) => { const d = path.join(cdir, `foto-${j + 1}${path.extname(x.r.f)}`); try { fs.copyFileSync(x.r.f, d); } catch { /* sem cópia */ } return d; });
              const out = await askProjectHarnessJson(c, `Image 1 is a frame of a generated video. Images 2 to ${here.length + 1} are the NEW characters that must appear in it, in place of these old ones:\n${here.map((x, j) => `image ${j + 2} replaces ${x.target}`).join('\n')}\nFor each pair: is the OLD character still visible in image 1 (not replaced)?\nAlso: is image 1 just a copy of one of the reference pictures (a character alone on a plain studio or grey background) instead of a real scene?\nAnswer ONLY with JSON: {"seen":"one short sentence on the characters and the place in image 1","old_still_there":[${here.map(() => 'true|false').join(', ')}],"picture_copy":true|false}`, [fr, ...lr], cdir);
              /* FOTO COPIADA (reel 01, 01/01): o H3 entregou a foto do gato no fundo cinza no lugar da cena — conta como troca que falhou */
              try { const j = JSON.parse(out) as { seen?: string; old_still_there?: unknown; picture_copy?: unknown }; if (Array.isArray(j.old_still_there) && j.old_still_there.length === here.length) { const copy = j.picture_copy === true; swapped = !copy && !j.old_still_there.some((v) => v === true); c.log(`${tag}: conferência — ${(j.seen ?? '').slice(0, 120)}${copy ? ' → é a FOTO de referência, não a cena' : swapped ? '' : ' → a troca NÃO aconteceu'}`); } } catch { /* sem resposta: aceita */ }
            }
          }
          return swapped;
        };
        /* guardado: reaproveita SÓ se a troca aconteceu (os guardados de antes da conferência em 2 quadros podiam ter o original de volta) */
        const keptOk = fs.existsSync(outF) && (() => { try { return fs.readFileSync(sigF, 'utf8') === sig; } catch { return false; } })()
          && (fs.existsSync(outF + '.ok') || await swapCheck(outF, 'guardado') || (c.log(`${tag}: o guardado tem o personagem original de volta — gera de novo`), false));
        if (keptOk) { c.log(`${tag}: reaproveitado`); gen = outF; try { fs.writeFileSync(outF + '.ok', ''); } catch { /* sem marca */ } }
        else {
          const tries = clamp(Number(prm['chunkTries'] ?? 3) || 3, 1, 5);
          /* modelo com a Turbo Fusion de 8 passos FUNDIDA (Eros v3 'tf8'): 8 passos, CFG 1, Euler, shift 12 — sem isso o Wan2GP usava o padrão
             da arquitetura Ref2VA (20 passos): 2,5× mais lento (clones 31/12) */
          const turbo: Record<string, unknown> = pikaLora ? { activated_loras: [pikaLora], loras_multipliers: '1', sample_solver: 'pika_renoise', num_inference_steps: 6, guidance_scale: 1, guidance_phases: 1, flow_shift: 12, custom_sigmas: '', skip_steps_cache_type: '' }
            : /_tf8(_|$)|turbofusion/i.test(cmodel) ? { num_inference_steps: 8, guidance_scale: 1, guidance_phases: 1, sample_solver: 'euler', flow_shift: 12 } : {};
          let best = -1;
          for (let k = 0; k < tries; k++) {
            /* nova tentativa: mesma semente, pedido mais curto e com a cena primeiro (sem as descrições, só as fotos) */
            const pk = k === 0 ? prompt : k === 2 ? prompt.split('\n').filter((l) => !l.startsWith('What happens')).join('\n') : [`Keep <Video 1> exactly: the same place, camera, framing, lighting and action, from its first frame to its last.`,
              ...(act ? [`What happens, with the same objects: ${act}`] : []),
              ...here.map((x, j) => `The one who is ${x.target} is replaced by the character in <Picture ${j + 1}>, doing exactly the same.`),
              'Never show the pictures themselves or a plain studio background. Everything else stays as in <Video 1>. Preserve the sound of <Video 1>. No text.'].join('\n');
            c.log(`${tag}: H3 ${cmodel} — ${here.map((x) => path.basename(x.r.f)).join(' + ')}${k ? ` (tentativa ${k + 1}, mesma semente, ${k === 1 ? 'pedido curto' : 'sem a descrição da ação'})` : ''}…`);
            const res = await client.generate(cmodel, { prompt: pk, video_guide: chunk, image_refs: here.map((x) => x.r.f), video_prompt_type: 'IVU', audio_prompt_type: 'KS',
              video_length: `${Math.max(2, Math.round(sg.d))}s`, resolution: `${size.width}x${size.height}`, seed, ...turbo }, c.signal, c.log);
            const pick = res.files.find((x) => /\.(mp4|mov|webm|mkv)$/i.test(x) && fs.existsSync(x));
            if (!pick) throw new Error(`o H3 não gerou o ${tag}: ${res.files.join(', ')}`);
            const sim = await sceneKept(pick, chunk);
            /* a troca ACONTECEU? o revisor olha o quadro do meio e as fotos — com o pedido longo o H3 só copiou o vídeo (SSIM alto) */
            /* SEMPRE confere (clones 31/12: com a semelhança baixa — corte ou câmera diferente no trecho — a conferência era pulada e
               o trecho com o gato/husky ORIGINAL de volta contava como trocado) e em DOIS quadros: o original voltava só numa parte */
            const swapped = await swapCheck(pick, k);
            c.log(`${tag}: semelhança com a cena original ${sim.toFixed(2)}${sim < 0.3 ? ' — a cena se perdeu' : ''}`);
            /* trocou vale mais que qualquer semelhança: um trecho com o personagem ORIGINAL nunca ganha de um trocado */
            const score = sim + (swapped ? 10 : 0);
            if (score > best) { best = score; fs.copyFileSync(pick, outF); }
            if (sim >= 0.3 && swapped) break;
          }
          /* RESGATE (usuário, 02/01: "às vezes os personagens não se mantêm... voltando ao original"): as 3 tentativas devolveram o
             personagem ORIGINAL → 1) o outro modelo (Pika ↔ Eros v3), mesma semente; 2) o trecho em duas metades, cada uma com o seu
             pedido — o original costuma voltar no fim do trecho, e um trecho curto fica preso às fotos */
          if (best < 10 && prm['chunkRescue'] !== false) {
            const root = c.settings.wan2gp?.root ?? '';
            const eros = 'minimax_h3_singularity_v3_10eros_tf8_pruned';
            const pikaFile = 'pika_h3_flex_ref2va_v1_bf16.safetensors';
            const alt = pikaLora ? (fs.existsSync(path.join(root, 'finetunes', eros + '.json')) ? { model: eros, label: 'Eros v3', extra: { num_inference_steps: 8, guidance_scale: 1, guidance_phases: 1, sample_solver: 'euler', flow_shift: 12 } as Record<string, unknown> } : undefined)
              : wan2gpLoraFile(root, pikaFile) ? { model: 'minimax_h3_ref2va_pruned', label: 'Pika H3 Flex', extra: { activated_loras: [pikaFile], loras_multipliers: '1', sample_solver: 'pika_renoise', num_inference_steps: 6, guidance_scale: 1, guidance_phases: 1, flow_shift: 12, custom_sigmas: '', skip_steps_cache_type: '' } as Record<string, unknown> } : undefined;
            if (alt) {
              c.log(`${tag}: resgate — o personagem original voltou nas ${tries} tentativas; tentando no ${alt.label} (mesma semente)…`);
              const res = await client.generate(alt.model, { prompt, video_guide: chunk, image_refs: here.map((x) => x.r.f), video_prompt_type: 'IVU', audio_prompt_type: 'KS',
                video_length: `${Math.max(2, Math.round(sg.d))}s`, resolution: `${size.width}x${size.height}`, seed, ...alt.extra }, c.signal, c.log);
              const pick = res.files.find((x) => /\.(mp4|mov|webm|mkv)$/i.test(x) && fs.existsSync(x));
              if (pick && await swapCheck(pick, 'resgate')) { const sim = await sceneKept(pick, chunk); best = sim + 10; fs.copyFileSync(pick, outF); c.log(`${tag}: resgate no ${alt.label} trocou (semelhança ${sim.toFixed(2)})`); }
            }
            if (best < 10 && sg.d >= 2.5) try {
              c.log(`${tag}: resgate — dividindo o trecho em duas metades…`);
              /* o Wan2GP pede ao menos 2 s de vídeo guia: metade curta (trecho de 3,5 s) gera 2 s com sobreposição e depois corta */
              const half = sg.d / 2; const L = Math.max(2.05, half); const halves: string[] = []; let okHalves = 0;
              const ph = prompt.split('\n').filter((l) => !l.startsWith('What happens')).join('\n');
              for (let h = 0; h < 2; h++) {
                const src = path.join(cdir, `metade-${String(i + 1).padStart(2, '0')}-${h + 1}.mp4`);
                await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-ss', (h ? sg.d - L : 0).toFixed(3), '-i', chunk, '-t', L.toFixed(3), '-c:v', 'libx264', '-crf', '16', '-preset', 'veryfast', '-c:a', 'aac', src], c.signal);
                const res = await client.generate(cmodel, { prompt: ph, video_guide: src, image_refs: here.map((x) => x.r.f), video_prompt_type: 'IVU', audio_prompt_type: 'KS',
                  video_length: `${Math.max(2, Math.round(L))}s`, resolution: `${size.width}x${size.height}`, seed, ...turbo }, c.signal, c.log);
                const pick = res.files.find((x) => /\.(mp4|mov|webm|mkv)$/i.test(x) && fs.existsSync(x));
                if (!pick) break;
                const fixed = path.join(cdir, `metade-${String(i + 1).padStart(2, '0')}-${h + 1}-gerada.mp4`);
                await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', ...(h && L > half ? ['-ss', (L - half).toFixed(3)] : []), '-i', pick, '-vf', `fps=24,scale=${size.width}:${size.height}:flags=lanczos,setsar=1,tpad=stop_mode=clone:stop_duration=1`, '-t', half.toFixed(3), '-an', '-c:v', 'libx264', '-crf', '16', '-preset', 'veryfast', fixed], c.signal);
                halves.push(fixed); if (await swapCheck(fixed, `metade${h + 1}`, half)) okHalves++;
              }
              c.log(`${tag}: metades trocadas: ${okHalves} de 2`);
              if (halves.length === 2 && okHalves === 2) {
                const lst = path.join(cdir, `metades-${String(i + 1).padStart(2, '0')}.txt`);
                fs.writeFileSync(lst, halves.map((p) => `file '${p.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
                await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', outF], c.signal);
                best = 10 + await sceneKept(outF, chunk);
              }
            } catch (e) { if (c.signal?.aborted) throw e; c.log(`${tag}: resgate em metades falhou (${(e as Error).message}) — fica a melhor tentativa`); }
          }
          if (best < 10) c.log(`${tag}: ⚠ nenhuma tentativa trocou o personagem — fica a mais parecida com a cena`);
          else if (best < 10.3) c.log(`${tag}: nenhuma tentativa trocou e manteve a cena — fica a melhor`);
          fs.writeFileSync(sigF, sig); gen = outF;
          try { if (best >= 10) fs.writeFileSync(outF + '.ok', ''); else fs.rmSync(outF + '.ok', { force: true }); } catch { /* sem marca */ }
        }
      } else c.log(`${tag}: nenhum personagem a trocar — trecho copiado do original`);
      /* mesma medida, fps e duração exata do trecho (último quadro repetido se o H3 entregou um pouco menos) */
      await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', gen, '-vf', `fps=24,scale=${W}:${H}:flags=lanczos,setsar=1,tpad=stop_mode=clone:stop_duration=1`, '-t', sg.d.toFixed(3), '-an', '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', part], c.signal);
      parts.push(part);
    }
    const list = path.join(cdir, 'lista.txt'); fs.writeFileSync(list, parts.map((p) => `file '${p.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
    const out = path.join(cdir, 'juntado.mp4');
    await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', out], c.signal);
    return out;
  };
  /* CONTÍNUO (pedido do usuário, 02/01, a partir do workflow "MiniMax Multi Character Swap Official"): o vídeo INTEIRO num
     pedido só, com as janelas deslizantes do Wan2GP — cada janela continua dos últimos quadros da anterior (sobreposição),
     então o personagem novo passa de uma janela para a outra (coerência temporal). Todos os personagens de uma vez, cada um
     com a sua <Picture N>; LoRA de troca h3_character_swap_v1.5 + acelerador de 4 passos. contModel: 'singularity-v2'
     (padrão: MiniMax H3 Singularity V2 Ref2VA Pruned) ou 'pika' (Ref2VA base + Pika H3 Flex) */
  const runContinuous = async (): Promise<string> => {
    const kdir = path.join(dir, 'continuo'); fs.mkdirSync(kdir, { recursive: true });
    const root = cfg.root;
    const swapLora = wan2gpLoraFile(root, 'h3_character_swap_v1.5.safetensors') ? 'h3_character_swap_v1.5.safetensors' : lora;
    const pika = (prm['contModel'] ?? 'pika') === 'pika';
    if (pika && !wan2gpLoraFile(root, 'pika_h3_flex_ref2va_v1_bf16.safetensors')) throw new Error('Pika H3 Flex Ref2VA não está em loras/minimax_h3 do Wan2GP');
    let turbo4 = ''; try { turbo4 = fs.readdirSync(path.join(root, 'loras', 'minimax_h3')).filter((x) => /ref2v_turbo_4step/i.test(x)).sort().reverse()[0] ?? ''; } catch { /* sem pasta */ }
    const cm = String(prm['contModel'] ?? 'pika');
    const kmodel = pika ? 'minimax_h3_ref2va_pruned' : cm === 'singularity-v2' ? 'minimax_h3_singularity_v2_pruned' : cm;
    /* o Pika H3 Flex só aceita 6 passos (o Wan2GP recusa outro valor) */
    const steps = pika ? 6 : Math.max(2, Math.min(12, Number(prm['steps'] ?? 4) || 4));
    const loras = pika ? [swapLora, 'pika_h3_flex_ref2va_v1_bf16.safetensors'] : [swapLora, ...(turbo4 ? [turbo4] : [])];
    const extra: Record<string, unknown> = pika ? { sample_solver: 'pika_renoise', custom_sigmas: '', skip_steps_cache_type: '' } : { sample_solver: 'euler' };
    /* o Ref2VA aceita até 737 quadros de controle (~30 s) num pedido */
    const tot = Math.min(total, 30.5);
    if (tot < total) c.log(`contínuo: o H3 aceita até ~30 s num pedido — troca nos primeiros ${tot.toFixed(1)} s`);
    const winF = 124 + 17 * Math.max(0, Math.round((clamp(Number(prm['windowSec'] ?? 8) || 8, 5.2, 15) * 24 - 124) / 17));
    const ovF = Number(prm['overlapFrames'] ?? 18) || 18;
    const guide = path.join(kdir, 'origem.mp4');
    if (!fs.existsSync(guide)) await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-t', tot.toFixed(3), '-i', base, '-vf', 'fps=24,format=yuv420p', '-c:v', 'libx264', '-crf', '16', '-c:a', 'aac', guide], c.signal);
    const prompt = [
      ...swaps.map((x, k) => `Swap completely the one in <Video 1> who is ${x.target} with the character in <Picture ${k + 1}>: ${shortSubject(subjectOf(x.r))}. Keep the replacement character's identity, face, fur or hair colour and markings from <Picture ${k + 1}>.`),
      'Each new character wears and holds exactly what the one it replaces wears and holds in <Video 1>; add no clothing or accessory that is not in <Video 1>.',
      "Match each replaced character's position, scale, pose, gaze, facial expression and movement at every moment, with the same entrances and exits.",
      "Preserve the source <Video 1> video's camera, cuts, background, lighting and objects. Every other person or animal in <Video 1> keeps their own look and actions.",
      'Do not show the reference pictures or their background. Preserve the sound of <Video 1>. No caption or text anywhere.'].join('\n');
    const seed = Number.isFinite(Number(prm['seed'])) && prm['seed'] !== undefined ? Number(prm['seed']) : parseInt(crypto.createHash('md5').update(c.project.id).digest('hex').slice(0, 8), 16) % 2147483647;
    const sig = crypto.createHash('sha1').update(`${kmodel}|${loras.join(',')}|${steps}|${prompt}|${swaps.map((x) => x.r.f + ':' + fs.statSync(x.r.f).size).join('|')}|${fs.statSync(guide).size}|${size.width}x${size.height}|${winF}/${ovF}|${seed}`).digest('hex');
    const outF = path.join(kdir, 'gerado.mp4'), sigF = outF + '.sig';
    const cached = fs.existsSync(outF) && fs.existsSync(sigF) && fs.readFileSync(sigF, 'utf8') === sig;
    const revF = outF + '.revisado';
    if (cached && (fs.existsSync(revF) || prm['contReview'] === false)) { c.log('contínuo: reaproveitando a geração anterior (mesmo pedido, já revisada)'); return outF; }
    const t0 = Date.now();
    if (cached) c.log('contínuo: reaproveitando a geração anterior (mesmo pedido) — falta a revisão');
    else {
    fs.writeFileSync(path.join(kdir, 'pedido.txt'), prompt);
    fs.rmSync(revF, { force: true });
    c.log(`troca contínua: ${tot.toFixed(1)} s num pedido só no ${kmodel} (${loras.join(' + ')}, ${steps} passos), janelas de ${winF} quadros com ${ovF} de sobreposição, ${swaps.length} personagem(ns): ${swaps.map((x, k) => `<Picture ${k + 1}> no lugar de ${x.target}`).join(' · ')}`);
    const res = await client.generate(kmodel, { prompt, video_guide: guide, image_refs: swaps.map((x) => x.r.f), video_prompt_type: 'IVU',
      activated_loras: loras, loras_multipliers: loras.map(() => '1').join(' '), num_inference_steps: steps, guidance_scale: 1, guidance_phases: 1, flow_shift: 12, ...extra,
      video_length: `${Math.round(tot * 24)}`, sliding_window_size: winF, sliding_window_overlap: ovF, sliding_window_discard_last_frames: 0,
      resolution: `${size.width}x${size.height}`, seed }, c.signal, c.log);
    if (res.unknownKeys.length) c.log(`Wan2GP: chaves desconhecidas para ${kmodel}: ${res.unknownKeys.join(', ')}`);
    /* com janelas deslizantes o Wan2GP também devolve os arquivos de cada janela: o vídeo inteiro é o ÚLTIMO (reel 03, 02/01: o 1º era a janela 1, 8 s) */
    const pick = res.files.filter((f) => /\.(mp4|mov|webm|mkv)$/i.test(f) && fs.existsSync(f)).pop();
    if (!pick) throw new Error(`o H3 (troca contínua) não gerou o vídeo: ${res.files.join(', ')}`);
    await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', pick, '-vf', `fps=24,scale=${W}:${H}:flags=lanczos,setsar=1,tpad=stop_mode=clone:stop_duration=1`, '-t', tot.toFixed(3), '-an', '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', outF], c.signal);
    c.log(`troca contínua gerada em ${((Date.now() - t0) / 60000).toFixed(1)} min`);
    fs.writeFileSync(sigF, sig);
    }
    /* REVISOR (pedido do usuário, 02/01): reel 03 — o husky voltou por ~2 s no cinema e o frajola virou uma 2ª gata branca
       entre 4 e 8 s. O revisor (harness do projeto) olha 1 quadro por segundo com as fotos; cada trecho errado é refeito SÓ
       ali, preso ao quadro bom de antes (início) e ao de depois (fim), e colado no lugar. Ação só quando ele detecta. */
    if (prm['contReview'] !== false) {
      const t1 = Date.now();
      const rdir = path.join(kdir, 'revisor'); fs.mkdirSync(rdir, { recursive: true });
      const photos = swaps.map((x, j) => { const d = path.join(rdir, `foto-${j + 1}${path.extname(x.r.f)}`); try { fs.copyFileSync(x.r.f, d); } catch { /* sem cópia */ } return d; });
      const reviewTimes = async (file: string, times: number[], tag: string): Promise<number[]> => {
        const bad: number[] = [];
        for (let b = 0; b < times.length; b += 8) {
          const ts = times.slice(b, b + 8), frs: string[] = [];
          for (const t of ts) { const fr = path.join(rdir, `${tag}-${t.toFixed(1)}.jpg`); await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-ss', t.toFixed(3), '-i', file, '-frames:v', '1', '-vf', 'scale=-2:420', fr], c.signal).catch(() => undefined); if (fs.existsSync(fr)) frs.push(fr); }
          if (!frs.length) continue;
          const out = await askProjectHarnessJson(c, `Images 1 to ${frs.length} are frames (in time order) of a video where characters were REPLACED. The last ${photos.length} images are the NEW characters:\n${swaps.map((x, j) => `- image ${frs.length + j + 1}: ${shortSubject(subjectOf(x.r))} — it replaces ${x.target}`).join('\n')}\nA frame is WRONG if, in it, a replaced character still appears as the ORIGINAL one (e.g. the old animal is back), or one new character turned into a copy of another new character (e.g. two identical white cats where one should be the black-and-white cat), or a new character lost its colours/markings. A character simply not visible in a frame is fine.\nAnswer ONLY with JSON: {"wrong":[numbers of the wrong frames, 1 to ${frs.length}],"why":"short"}`, [...frs, ...photos], rdir).catch(() => '');
          try { const j = JSON.parse(out) as { wrong?: unknown; why?: string }; if (Array.isArray(j.wrong)) { for (const w of j.wrong) { const k = Number(w); if (k >= 1 && k <= frs.length) bad.push(ts[k - 1]!); } if (j.wrong.length) c.log(`revisor (${tag}): ${j.wrong.length} quadro(s) errado(s) — ${String(j.why ?? '').slice(0, 160)}`); } } catch { /* sem resposta */ }
        }
        return bad;
      };
      const samp = Array.from({ length: Math.floor(tot) }, (_, i) => i + 0.5);
      const bad = await reviewTimes(outF, samp, 'geral');
      /* trechos (reel 03, 02/01: o conserto do husky no cinema atravessou a troca de plano e o quadro de fim ainda tinha o husky):
         cada sequência de quadros errados vai do último quadro BOM revisado antes até o primeiro BOM depois (os quadros de
         início/fim são quadros que o revisor aprovou); uma troca de plano no meio corta o trecho ali, sem quadro de início/fim
         daquele lado; no mínimo 2,5 s (o H3 pede ≥ 2 s) */
      const rcuts = await ff.run(c.settings.ffmpeg, ['-hide_banner', '-v', 'info', '-i', guide, '-an', '-vf', "select='gt(scene,0.25)',showinfo", '-f', 'null', '-'], c.signal)
        .then((x) => [...`${x.stdout}\n${x.stderr}`.matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1]))).catch(() => [] as number[]);
      const badSet = new Set(bad);
      const ranges: Array<{ s: number; e: number; aS: boolean; aE: boolean }> = [];
      for (let i = 0; i < samp.length; i++) {
        if (!badSet.has(samp[i]!)) continue;
        let j = i; while (j + 1 < samp.length && badSet.has(samp[j + 1]!)) j++;
        let s0 = i > 0 ? samp[i - 1]! + 0.04 : 0, e0 = j + 1 < samp.length ? samp[j + 1]! - 0.04 : tot, aS = i > 0, aE = j + 1 < samp.length;
        const cs = rcuts.filter((t) => t > s0 && t < samp[i]!).pop(); if (cs !== undefined) { s0 = cs + 0.02; aS = false; }
        const ce = rcuts.find((t) => t > samp[j]! && t < e0); if (ce !== undefined) { e0 = ce - 0.02; aE = false; }
        const need = 2.5 - (e0 - s0);
        if (need > 0) { if (ce === undefined && e0 < tot) e0 = Math.min(tot, e0 + need); else s0 = Math.max(0, s0 - need); if (e0 - s0 < 2.5) s0 = Math.max(0, e0 - 2.5); }
        const last = ranges[ranges.length - 1];
        if (last && s0 <= last.e + 0.3) { last.e = Math.max(last.e, e0); last.aE = aE; } else ranges.push({ s: s0, e: e0, aS: aS && s0 > 0.05, aE: aE && e0 < tot - 0.05 });
        i = j;
      }
      if (!ranges.length) c.log('revisor: nenhum quadro com o personagem original ou trocado errado');
      let cur = outF;
      for (const [ri, r] of ranges.slice(0, 5).entries()) {
        const tag = `conserto ${ri + 1}/${Math.min(5, ranges.length)} (${r.s.toFixed(1)}–${r.e.toFixed(1)} s)`;
        const d = r.e - r.s;
        const seg = path.join(rdir, `origem-${ri + 1}.mp4`);
        await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-ss', r.s.toFixed(3), '-t', d.toFixed(3), '-i', guide, '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', '-c:a', 'aac', seg], c.signal);
        /* quadro bom de antes e de depois (do próprio vídeo gerado): o conserto começa e termina neles e emenda sem salto */
        const fs0 = path.join(rdir, `inicio-${ri + 1}.png`), fe = path.join(rdir, `fim-${ri + 1}.png`);
        const hasStart = r.aS, hasEnd = r.aE;
        if (hasStart) await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-ss', Math.max(0, r.s - 0.04).toFixed(3), '-i', cur, '-frames:v', '1', fs0], c.signal);
        if (hasEnd) await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-ss', Math.min(tot - 0.05, r.e + 0.04).toFixed(3), '-i', cur, '-frames:v', '1', fe], c.signal);
        const anchors = [...(hasStart ? [fs0] : []), ...(hasEnd ? [fe] : [])];
        const shift = anchors.length;
        const fixPrompt = (shift ? `${hasStart ? '<Picture 1> is the first frame of this clip' : ''}${hasStart && hasEnd ? ' and ' : ''}${hasEnd ? `<Picture ${shift}> is its last frame` : ''}: the new characters already look exactly right there — keep them identical in every frame.\n` : '')
          + prompt.replace(/<Picture (\d+)>/g, (_m, n: string) => `<Picture ${Number(n) + shift}>`);
        let fixed = '';
        for (const withAnchors of shift ? [true, false] : [false]) {
          let gen = '';
          try {
            const rr = await client.generate(kmodel, { prompt: withAnchors ? fixPrompt : prompt, video_guide: seg, image_refs: swaps.map((x) => x.r.f), video_prompt_type: 'IVU',
              ...(withAnchors ? { image_prompt_type: `${hasStart ? 'S' : ''}${hasEnd ? 'E' : ''}`, ...(hasStart ? { image_start: [fs0] } : {}), ...(hasEnd ? { image_end: [fe] } : {}) } : {}),
              activated_loras: loras, loras_multipliers: loras.map(() => '1').join(' '), num_inference_steps: steps, guidance_scale: 1, guidance_phases: 1, flow_shift: 12, ...extra,
              video_length: `${Math.max(2, Math.round(d))}s`, resolution: `${size.width}x${size.height}`, seed: seed + 7919 * (ri + 1) + (withAnchors ? 0 : 101) }, c.signal, c.log);
            gen = rr.files.filter((f) => /\.(mp4|mov|webm|mkv)$/i.test(f) && fs.existsSync(f)).pop() ?? '';
          } catch (e) { if (c.signal.aborted) throw e; c.log(`${tag}: ${withAnchors ? 'com quadros de início/fim' : 'sem quadros'} falhou (${(e as Error).message.slice(0, 140)})${withAnchors ? ' — tentando sem' : ''}`); }
          if (!gen) continue;
          const fx = path.join(rdir, `conserto-${ri + 1}${withAnchors ? '' : '-livre'}.mp4`);
          await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', gen, '-vf', `fps=24,scale=${W}:${H}:flags=lanczos,setsar=1,tpad=stop_mode=clone:stop_duration=1`, '-t', d.toFixed(3), '-an', '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', fx], c.signal);
          /* o conserto ficou certo? o revisor olha 3 quadros dele; errado com quadros de início/fim = tenta sem eles (outra semente) */
          const still = await reviewTimes(fx, [d * 0.2, d * 0.5, d * 0.8], `conserto-${ri + 1}${withAnchors ? '' : '-livre'}`);
          if (!still.length) { fixed = fx; break; }
          c.log(`${tag}: o conserto ${withAnchors ? 'com quadros de início/fim' : 'sem quadros'} ainda está errado${withAnchors ? ' — tentando sem eles' : ''}`);
        }
        if (!fixed) { c.log(`${tag}: nenhum conserto certo — fica o trecho original da geração`); continue; }
        const next = path.join(rdir, `emendado-${ri + 1}.mp4`);
        await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', cur, '-i', fixed, '-filter_complex',
          `[0:v]trim=0:${r.s.toFixed(3)},setpts=PTS-STARTPTS[a];[1:v]setpts=PTS-STARTPTS[b];[0:v]trim=${r.e.toFixed(3)},setpts=PTS-STARTPTS[c];[a][b][c]concat=n=3:v=1:a=0,fps=24,format=yuv420p[v]`,
          '-map', '[v]', '-t', tot.toFixed(3), '-c:v', 'libx264', '-crf', '17', next], c.signal);
        cur = next;
        c.log(`${tag}: refeito e colado no lugar`);
      }
      if (cur !== outF) fs.copyFileSync(cur, outF);
      c.log(`revisor da troca contínua: ${ranges.length} trecho(s) errado(s), ${((Date.now() - t1) / 60000).toFixed(1)} min`);
      fs.writeFileSync(revF, String(ranges.length));
    }
    fs.writeFileSync(sigF, sig);
    c.log(`troca contínua pronta em ${((Date.now() - t0) / 60000).toFixed(1)} min`);
    return outF;
  };
  let joined = base;
  if (prm['swapMode'] === 'continuous') joined = await runContinuous();
  else if (prm['swapMode'] === 'chunks' ||(P > 1 && !aligned && prm['swapMode'] !== 'passes')) joined = await runChunks();
  else for (let p = 0; p < P; p++) {
    if (P > 1) c.log(`passada ${p + 1}/${P}: ${path.basename(swaps[p]!.r.f)} no lugar de ${swaps[p]!.target}`);
    joined = await runPass(joined, swaps[p]!, p === 0 ? dir : path.join(dir, `passada-${p + 1}`), P > 1 ? `passada ${p + 1}/${P} · ` : '', p > 0 && !aligned && prm['cropSwap'] !== false);
  }
  const final = primaryFile('edit', c);
  ensureDir(final);
  /* som: o do vídeo de origem (o original, ou o clone do Guru que já traz o som do original) */
  await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', joined, '-t', total.toFixed(3), '-i', base, '-map', '0:v:0', '-map', '1:a:0?', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', final], c.signal);
  /* COMPARAÇÃO: Guru (esquerda) × H3 no original (direita), lado a lado, com o som do original — out/comparacao-guru-h3.mp4 */
  const cmpWith = prm['compareWith'] ? path.resolve(c.projectDir, String(prm['compareWith'])) : undefined;
  if (cmpWith && fs.existsSync(cmpWith)) {
    const cmp = path.join(c.outDir, 'comparacao-guru-h3.mp4');
    await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', cmpWith, '-i', final, '-filter_complex', `[0:v]scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2,fps=24,setsar=1[a];[1:v]scale=${W}:${H},fps=24,setsar=1[b];[a][b]hstack=inputs=2:shortest=1[v]`, '-map', '[v]', '-map', '1:a:0?', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', cmp], c.signal)
      .then(() => c.log(`comparação: ${path.basename(cmp)} (esquerda: Guru Motion · direita: H3 no vídeo original)`))
      .catch((e) => c.log(`comparação não montada: ${(e as Error).message.slice(0, 160)}`));
  }
  c.log(`clone pronto: ${path.basename(final)} (Guru Motion + troca de personagem no H3, ${n} janela(s))`);
  return { files: [final] };
}

/* ───────── lyric video ───────── */

interface LyricLine { text: string; start: number; end: number }
interface LyricBlock { label: string; start: number; end: number; lines: LyricLine[] }
interface LyricTiming { title: string; duration: number; source: string; blocks: LyricBlock[] }

/** Lê TITLE / STYLE / LYRICS do script.md do lyric video (formato pedido pela skill). */
export function parseLyricScript(md: string): { title: string; style: string; blocks: Array<{ label: string; lines: string[] }>; raw: string } {
  const title = /^\s*TITLE\s*:\s*(.+)$/im.exec(md)?.[1]?.trim() ?? '';
  const style = /^\s*STYLE\s*:\s*(.+)$/im.exec(md)?.[1]?.trim() ?? '';
  const at = md.search(/^\s*LYRICS\s*:/im);
  let body = at >= 0 ? md.slice(at).replace(/^\s*LYRICS\s*:\s*/i, '') : md;
  const stop = body.search(/^\s*(VISUAL|STYLE|TITLE)\s*:/im);
  if (stop >= 0) body = body.slice(0, stop);
  const blocks: Array<{ label: string; lines: string[] }> = [];
  let cur: { label: string; lines: string[] } | undefined;
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.replace(/^#+\s*/, '').replace(/^[-*]\s+/, '').trim();
    const tag = /^\[([^\]]+)\]$/.exec(line);
    if (!line) { if (cur?.lines.length) cur = undefined; continue; }
    if (tag) { cur = { label: tag[1]!.trim(), lines: [] }; blocks.push(cur); continue; }
    if (!cur) { cur = { label: blocks.length ? 'verse' : 'intro', lines: [] }; blocks.push(cur); }
    cur.lines.push(line);
  }
  const clean = blocks.filter((b) => b.lines.length);
  const raw = clean.map((b) => `[${b.label}]\n${b.lines.join('\n')}`).join('\n\n');
  return { title, style, blocks: clean, raw };
}

/** Distribui os versos pelo tempo da canção: tempos do Whisper (proporcionais às palavras) ou estimativa. */
export function timeLyrics(blocks: Array<{ label: string; lines: string[] }>, duration: number, words?: WordTime[]): LyricBlock[] {
  const lines = blocks.flatMap((b, bi) => b.lines.map((text) => ({ bi, text, n: Math.max(1, text.split(/\s+/).filter(Boolean).length) })));
  const total = lines.reduce((a, l) => a + l.n, 0) || 1;
  const intro = Math.min(8, duration * 0.08), outro = duration * 0.96;
  let acc = 0;
  const starts = lines.map((l) => {
    const frac = acc / total; acc += l.n;
    if (words && words.length > lines.length) return words[Math.min(words.length - 1, Math.floor(frac * words.length))]!.start;
    return intro + frac * (outro - intro);
  });
  const timed: Array<LyricLine & { bi: number }> = lines.map((l, i) => ({ bi: l.bi, text: l.text, start: +starts[i]!.toFixed(2), end: +(i + 1 < lines.length ? starts[i + 1]! : Math.min(duration, outro + 2)).toFixed(2) }));
  return blocks.map((b, bi) => {
    const ls = timed.filter((t) => t.bi === bi).map(({ text, start, end }) => ({ text, start, end }));
    return { label: b.label, start: ls[0]?.start ?? 0, end: ls[ls.length - 1]?.end ?? 0, lines: ls };
  }).filter((b) => b.lines.length);
}

/** Ouve a música do projeto (Whisper): grava a letra com tempos em out/music.lyrics.md + out/music.words.json.
 *  Devolve o arquivo da letra (ou undefined se o Whisper não estiver disponível). */
async function listenMusic(c: ExecContext, file: string, seconds: number, o: ExecutorOptions): Promise<string | undefined> {
  const lyrics = path.join(c.outDir, 'music.lyrics.md');
  try {
    const cfg = c.settings.whisper ?? { python: 'python', model: 'small', device: 'auto' };
    const script = path.join(o.toolsDir ?? path.resolve(__dirname, '../../tools'), 'whisper_words.py');
    const out = path.join(c.outDir, 'music.words.json');
    let w;
    try { w = await transcribe(cfg, script, file, out, c.project.language, c.signal, { prompt: 'song lyrics', noVad: false }); }
    catch (e) {
      if (cfg.autoInstall === false || !/faster-whisper|No module|ModuleNotFound|não foi possível executar|ENOENT|python/i.test((e as Error).message)) throw e;
      const inst = await ensureWhisper(c.settings, { log: c.log, signal: c.signal });
      w = await transcribe({ ...cfg, python: inst.python, device: 'cpu' }, script, file, out, c.project.language, c.signal, { prompt: 'song lyrics', noVad: false });
    }
    const words = w.words ?? [];
    /* grava a letra com tempos (instrumental detectado = sem letra) em out/music.lyrics.md */
    writeMusicLyrics(c.projectDir, file, out, c.log);
    c.log(`música ouvida: ${w.text.trim().split(/\s+/).filter(Boolean).length} palavra(s) transcrita(s) → out/music.lyrics.md`);
    return lyrics;
  } catch (e) {
    c.log(`não consegui ouvir a música (${(e as Error).message.slice(0, 140)}) — o clipe segue com a faixa e os tempos estimados`);
    return undefined;
  }
}

/** Título da canção do projeto (primeira linha `TITLE:` do script, ou o nome do projeto). */
function parsedTitleOf(c: ExecContext): string {
  try { return parseLyricScript(fs.readFileSync(path.join(c.projectDir, 'script.md'), 'utf8')).title || c.project.name; } catch { return c.project.name; }
}

/** Tempos da letra para a música DO PROJETO: monta out/lyrics-timing.json a partir das palavras transcritas
 *  (o passo "lyrics" das cenas e as legendas leem esse arquivo; sem ele o clipe não monta). */
function writeLyricsTiming(c: ExecContext, wordsJson: string, duration: number, title: string): string | undefined {
  try {
    const j = JSON.parse(fs.readFileSync(wordsJson, 'utf8')) as { words?: Array<{ w: string; start: number; end: number }> };
    const words = (j.words ?? []).filter((x) => Number.isFinite(Number(x.start)) && String(x.w ?? '').trim());
    const norm = (w: string) => String(w).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
    const uniq = new Set(words.map((x) => norm(x.w)).filter(Boolean)).size;
    const top = (() => { const m = new Map<string, number>(); for (const x of words) { const k = norm(x.w); if (k) m.set(k, (m.get(k) ?? 0) + 1); } return Math.max(0, ...m.values()); })();
    const degenerate = words.length < 20 || uniq <= 3 || top > words.length * 0.6;
    /* instrumental (ou transcrição sem sentido): linhas a cada 10 s — cada cena fica com ~10 s, o limite do clipe */
    const lines: Array<{ text: string; start: number; end: number }> = [];
    if (degenerate || !words.length) {
      const step = 10;
      for (let t = 0; t < duration - 0.5; t += step) lines.push({ text: '♪', start: +t.toFixed(2), end: +Math.min(duration, t + step).toFixed(2) });
    } else {
      const per = 8;
      for (let i = 0; i < words.length; i += per) {
        const ch = words.slice(i, i + per);
        lines.push({ text: ch.map((x) => String(x.w).trim()).join(' '), start: +Number(ch[0]!.start).toFixed(2), end: +Number(ch[ch.length - 1]!.end).toFixed(2) });
      }
    }
    if (!lines.length) return undefined;
    const timing = { title, duration: +duration.toFixed(2), source: degenerate ? 'structure' : 'whisper', blocks: [{ label: degenerate ? 'song (instrumental)' : 'song', start: 0, end: +duration.toFixed(2), lines }] };
    const f = path.join(c.outDir, 'lyrics-timing.json');
    fs.writeFileSync(f, JSON.stringify(timing, null, 1));
    c.log(`tempos ${degenerate ? 'pela estrutura musical (instrumental)' : 'da letra (whisper)'}: ${lines.length} bloco(s) até ${duration.toFixed(1)} s`);
    return f;
  } catch { return undefined; }
}

async function lyricSong(c: ExecContext, o: ExecutorOptions): Promise<ExecResult> {
  const seconds0 = clamp(Math.round(c.project.targetDurationSec || 120), 20, 360);
  /* MÚSICA DO PROJETO (anexo/arquivo/pasta de músicas): a canção é ELA — não precisa de letra no script.md.
     O app copia para out/music.* e OUVE (Whisper: letra + tempos) para o diretor montar o clipe em cima da música real.
     Só gera canção quando não há música no projeto. */
  const attached = musicAttachment(c.project, c.projectDir);
  if (attached) {
    fs.mkdirSync(c.outDir, { recursive: true });
    const dest = path.join(c.outDir, 'music' + (path.extname(attached).toLowerCase() || '.mp3'));
    if (path.resolve(dest) !== path.resolve(attached)) fs.copyFileSync(attached, dest);
    const dur = (await ff.duration(c.settings.ffprobe, dest).catch(() => 0)) || seconds0;
    c.log(`música do projeto: ${path.basename(attached)} (${dur.toFixed(1)} s) — ouvindo a faixa para o clipe`);
    /* videoclipe com a música do usuário: o vídeo dura a MÚSICA (o trecho, quando escolhido, já é o arquivo) — não o padrão da skill */
    if (dur > 0 && Math.abs(dur - c.project.targetDurationSec) > 1) {
      c.log(`duração do projeto: ${c.project.targetDurationSec} s → ${Math.round(dur)} s (a da música)`);
      c.project.targetDurationSec = Math.round(dur);
    }
    const lyrics = await listenMusic(c, dest, dur, o);
    /* tempos da letra para as cenas/legendas (o passo "lyrics" lê out/lyrics-timing.json) */
    const timing = writeLyricsTiming(c, path.join(c.outDir, 'music.words.json'), dur, parsedTitleOf(c));
    return { files: [dest, ...(lyrics ? [lyrics] : []), ...(timing ? [timing] : [])] };
  }
  /* CANÇÃO GERADA (sem música no projeto): apaga a letra de uma faixa antiga para o roteiro/plano não lerem a
     transcrição de outra música — aqui a letra vem do script.md (seção LYRICS) e os tempos do songTiming */
  for (const f of ['music.lyrics.md', 'music.words.json', 'lyrics-timing.json']) { try { fs.rmSync(path.join(c.outDir, f), { force: true }); } catch { /* nada */ } }
  const md = fs.readFileSync(path.join(c.projectDir, 'script.md'), 'utf8');
  const parsed = parseLyricScript(md);
  if (!parsed.blocks.length) throw new Error('script.md sem letra (seção LYRICS:)');
  const seconds = seconds0;
  /* canção no Wan2GP (ex.: ACE-Step 1.5 XL): params.template = template de música do Wan2GP; a letra e o estilo vêm do script.md */
  let tplName = String((c.step.params as Record<string, unknown>)['template'] ?? '');
  /* sem template: YuE 2 no ComfyUI; ComfyUI desligado → ACE-Step no Wan2GP (a canção não fica sem rota) */
  if (!tplName && c.settings.wan2gp?.root && fs.existsSync(path.join(o.workflowsDir, 'wan2gp-music-ace.json'))) {
    const srv = c.settings.comfyServers.find((x) => x.id === 'local') ?? c.settings.comfyServers[0];
    const ping = srv ? await new ComfyClient(srv).ping() : { ok: false, error: 'ComfyUI não configurado' };
    if (!ping.ok) { tplName = 'wan2gp-music-ace.json'; c.log(`ComfyUI indisponível (${ping.error}) — canção no Wan2GP (${tplName})`); }
  }
  if (tplName) {
    c.log(`canção "${parsed.title || c.project.name}": ${parsed.blocks.length} bloco(s), ${seconds}s, Wan2GP ${tplName}`);
    const got = await wan2gpExec(o)({ ...c, step: { ...c.step, params: { ...(c.step.params ?? {}), song: true } }, binding: { type: 'wan2gp', template: tplName } as Binding });
    const raw = got.files[0];
    if (!raw || !fs.existsSync(raw)) throw new Error(`Wan2GP ${tplName} não gerou a canção`);
    return songTiming(c, o, parsed, raw, seconds);
  }
  const server = c.settings.comfyServers.find((x) => x.id === 'local') ?? c.settings.comfyServers[0];
  if (!server) throw new Error('ComfyUI não configurado (a canção é gerada no Yue 2)');
  const wfName = String((c.step.params as Record<string, unknown>)['workflow'] ?? 'yue2-text2music.json');
  const wfPath = resolveWorkflowPath(o.workflowsDir, c.settings, wfName);
  if (!fs.existsSync(wfPath)) throw new Error(`workflow ${wfName} não encontrado`);
  const sidePath = wfPath.replace(/\.json$/, '.map.json');
  const side = fs.existsSync(sidePath) ? JSON.parse(fs.readFileSync(sidePath, 'utf8')) as { outputNode?: string; mapping?: Record<string, string>; vars?: Record<string, string | number> } : {};
  const client = new ComfyClient(server);
  const ping = await client.ping();
  if (!ping.ok) throw new Error(`ComfyUI offline: ${ping.error}`);
  const style = [parsed.style, c.project.musicStyle, 'clear lead vocals, catchy chorus'].filter(Boolean).join('; ').slice(0, 600);
  const seed = parseInt(crypto.createHash('md5').update(c.project.id).digest('hex').slice(0, 8), 16) % 2147483647;
  c.log(`canção "${parsed.title || c.project.name}": ${parsed.blocks.length} bloco(s), ${seconds}s, ${wfName} — ${style.slice(0, 80)}`);
  const graph = applyVariables(JSON.parse(fs.readFileSync(wfPath, 'utf8')), { ...(side.vars ?? {}), style, lyrics: parsed.raw, music_seconds: seconds, seed: (seed + (c.scene?.variation ?? 0)) % 2147483647 }, side.mapping);
  const pid = await client.submit(graph);
  const entry = await client.waitFor(pid, c.signal, (pct) => { if (pct % 10 === 0) c.log(`Yue 2 ${pct}%`); });
  const audio = collectOutputs(entry, side.outputNode).find((f) => f.kind === 'audio');
  if (!audio) throw new Error('Yue 2 não retornou áudio');
  const raw = path.join(c.outDir, 'song.raw' + (path.extname(audio.filename) || '.mp3'));
  await client.download(audio, raw);
  if (server.freeAfter) await client.freeMemory();
  return songTiming(c, o, parsed, raw, seconds);
}

/**
 * Provedor "Pasta / banco de mídia": a imagem (etapa de imagem) ou o clipe (etapa de vídeo) da cena vem da pasta do
 * usuário — o arquivo que mais combina com a cena (termos de busca, título e intenção visual), sem repetir no vídeo.
 * Sem arquivo novo que sirva → erro → próximo provedor da cadeia.
 */
/**
 * Imagens de referência para geradores que aceitam várias (SnapGen Muse/Meta/Nano Banana: até 10), sem repetir:
 * 1) elenco citado na cena (foto da biblioteca/projeto ou retrato gerado); 2) anexos de personagem; 3) anexos de
 * referência (imagens); 4) imagem de estilo do projeto; 5) o resto do elenco do projeto. `exclude` = já enviadas.
 */
export function sceneReferenceImages(c: Pick<ExecContext, 'project' | 'projectDir' | 'scene'>, exclude: string[] = [], max = 10): string[] {
  if (c.scene) return sceneReferenceSet(c, exclude, max).map((r) => r.file);
  return allReferenceImages(c, exclude, max);
}

/**
 * Referências DE UMA CENA, com rótulo (o que cada imagem é): no remix da vendedora toda cena recebia as MESMAS 10 imagens
 * (4 rostos + 3 locais + 3 objetos, sem dizer quem é quem) e o Muse ora ignorava, ora trocava o local, ora punha gente a mais.
 * Agora: só quem está na cena (falante + citados nos planos), só o LOCAL da cena, só os OBJETOS da cena, estilo; nada do resto.
 */
export function sceneReferenceSet(c: Pick<ExecContext, 'project' | 'projectDir' | 'scene'>, exclude: string[] = [], max = 10): Array<{ file: string; label: string }> {
  const s = c.scene;
  if (!s) return allReferenceImages(c, exclude, max).map((file) => ({ file, label: 'reference' }));
  const out: Array<{ file: string; label: string }> = [];
  const seen = new Set(exclude.map((x) => path.resolve(x).toLowerCase()));
  const add = (f: string | undefined, label: string) => {
    if (!f || out.length >= max) return;
    const abs = path.isAbsolute(f) ? f : path.join(c.projectDir, f);
    const key = path.resolve(abs).toLowerCase();
    if (seen.has(key) || !/\.(png|jpe?g|webp)$/i.test(abs) || !fs.existsSync(abs)) return;
    seen.add(key); out.push({ file: abs, label });
  };
  const slug = (v: unknown) => String(v ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const shots = (s as { shots?: Array<{ action?: string; speaker?: string; line?: string }> }).shots ?? [];
  const visual = [s.visualIntent, (s as { videoPrompt?: string }).videoPrompt, ...shots.map((x) => x.action)].filter(Boolean).join(' ');
  /* elenco: falante(s) dos planos, figurino da cena e quem a parte visual cita (a fala pode só mencionar alguém) */
  const names = new Set<string>();
  const who = (n?: string) => { if (n && n.trim()) names.add(n.trim()); };
  who(s.speaker); for (const x of shots) who(x.speaker);
  for (const k of Object.keys((s as { wardrobe?: Record<string, string> }).wardrobe ?? {})) who(k);
  for (const ch of charactersInScene(c.projectDir, { ...s, narration: visual ? '' : s.narration, visualIntent: visual }, 6)) who(ch.name);
  for (const ch of (c.project.characters ?? []).filter((x) => !(x as { entity?: string }).entity)) {
    const n = (ch as { name: string }).name;
    if (n && new RegExp(`(^|[^\\p{L}])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\p{L}]|$)`, 'iu').test(visual)) who(n);
  }
  const charAtts = (c.project.attachments ?? []).filter((a) => a.kind === 'image' && a.use === 'character');
  for (const n of names) {
    const att = charAtts.find((a) => slug(a.character) === slug(n));
    add(characterPhoto(c.project, c.projectDir, n) ?? (att ? attachmentPath(c.projectDir, att) : undefined) ?? portraitFile(c.projectDir, n), `${n} (same face, hair, body and outfit)`);
  }
  /* local e objetos DA CENA: anexos de referência e folhas da Biblioteca cujo nome bate com scene.location / scene.props */
  const refAtts = (c.project.attachments ?? []).filter((a) => a.kind === 'image' && a.use === 'reference');
  let lib: Array<{ name?: string; id?: string; file?: string }> = [];
  try { lib = JSON.parse(fs.readFileSync(path.join(c.projectDir, 'assets', 'library.json'), 'utf8')); } catch { /* sem manifesto */ }
  const findImg = (name: string): string | undefined => {
    const k = slug(name); if (!k) return undefined;
    const a = refAtts.find((x) => slug(path.basename(x.file).replace(/\.[^.]+$/, '')) === k || slug(x.note) === k);
    if (a) return attachmentPath(c.projectDir, a);
    const it = lib.find((x) => slug(x.name ?? x.id) === k);
    return it?.file;
  };
  if (s.location) { const f = findImg(s.location); if (f) add(f, `the location "${s.location}" (recreate this place)`); }
  for (const pr of (s as { props?: string[] }).props ?? []) { const f = findImg(pr); if (f) add(f, `the object "${pr}"`); }
  /* anexos de referência que NÃO são local/objeto de outra cena (ex.: uma foto de estilo do usuário) continuam valendo */
  const sceneNames = new Set(c.project.scenes.flatMap((x) => [x.location, ...((x as { props?: string[] }).props ?? [])]).filter(Boolean).map(slug));
  for (const a of refAtts) {
    const base = slug(path.basename(a.file).replace(/\.[^.]+$/, ''));
    if (sceneNames.has(base) || /^(locations|props|locais|objetos)[\\/]/i.test(a.file)) continue;
    add(attachmentPath(c.projectDir, a), a.note ? `reference: ${a.note.slice(0, 80)}` : 'style/look reference');
  }
  add(c.project.styleRef?.file, 'visual style reference');
  for (const f of c.project.skill?.refImages ?? []) add(f, 'visual style reference');
  return out;
}

/** Sem cena (ex.: imagem geral do projeto): todas as referências, como antes. */
function allReferenceImages(c: Pick<ExecContext, 'project' | 'projectDir' | 'scene'>, exclude: string[] = [], max = 10): string[] {
  const out: string[] = [];
  const seen = new Set(exclude.map((x) => path.resolve(x).toLowerCase()));
  const add = (f?: string) => {
    if (!f || out.length >= max) return;
    const abs = path.isAbsolute(f) ? f : path.join(c.projectDir, f);
    const key = path.resolve(abs).toLowerCase();
    if (seen.has(key) || !/\.(png|jpe?g|webp)$/i.test(abs) || !fs.existsSync(abs)) return;
    seen.add(key); out.push(abs);
  };
  if (c.scene) for (const ch of charactersInScene(c.projectDir, c.scene, 10)) add(characterPhoto(c.project, c.projectDir, ch.name) ?? portraitFile(c.projectDir, ch.name));
  /* folhas de locais e objetos da Biblioteca do projeto: so as citadas no texto desta cena */
  try {
    const man = JSON.parse(fs.readFileSync(path.join(c.projectDir, 'assets', 'library.json'), 'utf8')) as Array<{ name?: string; id?: string; file?: string }>;
    const normL = (v: unknown) => String(v ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    const texto = normL([c.scene?.title, c.scene?.visualIntent, c.scene?.narration, c.scene?.speaker].filter(Boolean).join(' '));
    for (const it of man) {
      const nome = normL(it?.name ?? it?.id ?? '');
      if (!nome || !it.file) continue;
      const palavras = nome.split(' ').filter((w) => w.length > 3);
      if (texto.includes(nome) || (palavras.length && palavras.every((w) => texto.includes(w)))) add(it.file);
    }
  } catch { /* projeto sem manifesto da biblioteca */ }
  const atts = (c.project.attachments ?? []).filter((a) => a.kind === 'image');
  for (const a of atts.filter((x) => x.use === 'character')) add(attachmentPath(c.projectDir, a));
  for (const a of atts.filter((x) => x.use === 'reference')) add(attachmentPath(c.projectDir, a));
  add(c.project.styleRef?.file);
  for (const f of c.project.skill?.refImages ?? []) add(f);
  for (const ch of c.project.characters ?? []) add(characterPhoto(c.project, c.projectDir, (ch as { name: string }).name));
  return out;
}

/**
 * MONTAGEM MUSICAL sem IA: música do projeto (arquivo, trecho ou coletânea; ou a gerada em out/music.*) → beat grid →
 * planos de 4–8 s nos tempos fortes, cada um com uma foto/um trecho de vídeo da pasta do usuário (índice: duração,
 * movimento, cor, cópias) → scenes.json. O vídeo dura a música.
 */
async function beatMontage(c: ExecContext): Promise<ExecResult> {
  const out = path.join(c.outDir);
  const music = musicAttachment(c.project, c.projectDir)
    ?? ['mp3', 'wav', 'm4a', 'flac', 'ogg'].map((x) => path.join(out, `music.${x}`)).find((f) => fs.existsSync(f));
  if (!music) throw new Error('montagem musical: o projeto não tem música (escolha um arquivo ou uma pasta em "🎵 Música do projeto")');
  const total = (await ff.duration(c.settings.ffprobe, music).catch(() => 0)) || c.project.targetDurationSec;
  if (Math.abs(total - c.project.targetDurationSec) > 1) { c.log(`duração do projeto: ${c.project.targetDurationSec} s → ${Math.round(total)} s (a da música)`); c.project.targetDurationSec = Math.round(total); }
  let grid: BeatGrid;
  try { grid = analyzeBeats(c.settings.ffmpeg, music); } catch (e) { c.log(`⚠ beat grid: ${(e as Error).message.split('\n')[0]} — grade de 120 BPM`); grid = { bpm: 120, beats: Array.from({ length: Math.ceil(total * 2) }, (_, i) => i * 0.5), downbeats: Array.from({ length: Math.ceil(total / 2) }, (_, i) => i * 2), duration: total, confidence: 0 }; }
  c.log(`🎵 ${path.basename(music)}: ${total.toFixed(1)} s · ${grid.bpm} BPM · ${grid.beats.length} batidas`);
  const media = (c.project.attachments ?? []).filter((a) => a.use === 'scene' && (a.kind === 'image' || a.kind === 'video') && fs.existsSync(attachmentPath(c.projectDir, a)));
  if (!media.length) throw new Error('montagem musical: anexe a pasta de fotos/vídeos (Arquivos do projeto → 📁 pasta)');
  /* índice dos arquivos (fica em assets/user/.filmforge-index.json; só mede o que mudou) */
  const bankDir = path.join(c.projectDir, 'assets', 'user');
  const idx = loadIndex(bankDir);
  let dirty = false, n = 0;
  const clips: MontageClip[] = [];
  for (const a of media) {
    if (c.signal.aborted) throw new Error('cancelado');
    try { const m = metaOf(idx, bankDir, a.file, a.kind as 'image' | 'video', { ffmpeg: c.settings.ffmpeg, ffprobe: c.settings.ffprobe }); dirty ||= m.dirty; clips.push({ rel: a.file, kind: a.kind as 'image' | 'video', meta: m.meta }); }
    catch { clips.push({ rel: a.file, kind: a.kind as 'image' | 'video' }); }
    if (++n % 25 === 0) { c.log(`índice dos clipes: ${n}/${media.length}`); if (dirty) { saveIndex(bankDir, idx); dirty = false; } }
  }
  if (dirty) saveIndex(bankDir, idx);
  const p = (c.step.params ?? {}) as Record<string, unknown>;
  const scenes = planMontage({ total, grid, clips, minSec: Number(p['minShotSec'] ?? 4), maxSec: Number(p['maxShotSec'] ?? 8), seed: c.project.id, trackStarts: c.project.musicCompilation?.tracks.map((t) => t.start) });
  const dups = clips.length - new Set(clips.map((x) => x.meta?.qsha ?? x.rel)).size;
  const usedFiles = new Set(scenes.map((s) => s.userMedia)).size;
  const file = primaryFile('scene_plan', c);
  fs.writeFileSync(file, JSON.stringify(scenes, null, 2));
  const onBeat = cutsOnBeat(scenes.map((s) => s.durationSec), grid.beats);
  c.log(`🎬 montagem: ${scenes.length} planos de ${Math.min(...scenes.map((s) => s.durationSec)).toFixed(1)}–${Math.max(...scenes.map((s) => s.durationSec)).toFixed(1)} s · ${usedFiles} de ${clips.length} arquivo(s) usados${dups ? ` · ${dups} cópia(s) ignoradas` : ''} · ${onBeat.onBeat}/${onBeat.cuts} cortes no beat`);
  return { files: [file] };
}

/** Pasta de clipes -> vídeo final determinístico (001, 002, 010...): ordem natural, corte seco, áudio original. */
async function folderJoin(c: ExecContext): Promise<ExecResult> {
  const prm = (c.step.params ?? {}) as Record<string, unknown>;
  const VEXT = /\.(mp4|mov|mkv|webm|avi|m4v)$/i;
  const FPS = 24;
  const nat = (v: string) => String(v).replace(/\d+/g, (n) => n.padStart(8, '0'));
  const walkVideos = (base: string): string[] => {
    const out: string[] = [];
    const rec = (dir: string) => {
      let ents: fs.Dirent[] = [];
      try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
      for (const e of ents) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) rec(p); else if (VEXT.test(e.name)) out.push(p);
      }
    };
    rec(base);
    return out.sort((a, b) => nat(path.relative(base, a)).localeCompare(nat(path.relative(base, b))));
  };
  const userDir = path.join(c.projectDir, 'assets', 'user');
  const abs = (rel: string) => (path.isAbsolute(rel) ? rel : path.join(userDir, rel));
  const paramFolder = typeof prm['folder'] === 'string' && String(prm['folder']).trim() ? String(prm['folder']).trim() : '';
  let items: Array<{ file: string; rel: string }> = [];
  if (paramFolder) {
    const base = path.isAbsolute(paramFolder) ? paramFolder : path.join(c.projectDir, paramFolder);
    items = walkVideos(base).map((f) => ({ file: f, rel: path.relative(base, f) }));
  } else {
    items = (c.project.attachments ?? []).filter((a) => a.kind === 'video').map((a) => ({ file: abs(a.file), rel: a.file }));
    if (!items.length) items = walkVideos(userDir).map((f) => ({ file: f, rel: path.relative(userDir, f) }));
  }
  items = items.filter((x) => fs.existsSync(x.file));
  if (!items.length) throw new Error('pasta de clipes: nenhum vídeo encontrado (anexe a pasta no projeto ou informe params.folder)');
  items.sort((a, b) => nat(a.rel).localeCompare(nat(b.rel)));
  const { w, h } = ff.resolution(c.project.aspect);
  const segDir = path.join(c.outDir, 'join-segments');
  fs.rmSync(segDir, { recursive: true, force: true });
  fs.mkdirSync(segDir, { recursive: true });
  c.log(`pasta de clipes: ${items.length} vídeo(s) em ordem natural (${items.slice(0, 3).map((x) => x.rel).join(', ')}${items.length > 3 ? ', ...' : ''})`);
  const segs: string[] = [];
  let total = 0;
  for (let i = 0; i < items.length; i++) {
    const it = items[i]!;
    const dur = await ff.duration(c.settings.ffprobe, it.file);
    total += dur > 0 ? dur : 0;
    const hasAudio = await ff.run(c.settings.ffprobe, ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', it.file], c.signal).then((r) => !!String(r.stdout || '').trim()).catch(() => false);
    const out = path.join(segDir, String(i + 1).padStart(3, '0') + '.mp4');
    const vf = `scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=${FPS}`;
    const args = ['-y', '-v', 'error', '-i', it.file];
    if (!hasAudio) args.push('-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000');
    args.push('-vf', vf, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-ar', '48000', '-ac', '2', '-shortest', out);
    await ff.run(c.settings.ffmpeg, args, c.signal);
    segs.push(out);
    c.log(`clipe ${i + 1}/${items.length}: ${it.rel}${dur > 0 ? ` (${dur.toFixed(2)} s)` : ''}${hasAudio ? '' : ' - sem áudio, com silêncio'}`);
  }
  const listFile = path.join(segDir, 'list.txt');
  fs.writeFileSync(listFile, segs.map((f) => `file '${f.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'), 'utf8');
  const final = primaryFile('edit', c);
  fs.mkdirSync(path.dirname(final), { recursive: true });
  await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', '-movflags', '+faststart', final], c.signal);
  const report = { files: items.map((x, i) => ({ order: i + 1, file: x.rel, segment: path.basename(segs[i]!) })), clips: items.length, totalSeconds: Number(total.toFixed(3)), width: w, height: h, fps: FPS, mode: 'concat-copy', at: new Date().toISOString() };
  fs.writeFileSync(path.join(c.outDir, 'join.json'), JSON.stringify(report, null, 2));
  c.log(`pasta: ${items.length} clipes -> ${path.basename(final)} (${w}x${h}, ${FPS} fps, ${total.toFixed(1)} s)`);
  return { files: [final] };
}

async function mediaFolder(c: ExecContext): Promise<ExecResult> {
  if (!c.scene) throw new Error('pasta/banco de mídia: só nas etapas por cena (imagem ou vídeo)');
  const kind: 'image' | 'video' = c.step.kind === 'video' ? 'video' : 'image';
  const want = (c.binding as { bank?: string }).bank;
  const banks = (c.settings.mediaBanks ?? []).filter((b) => !want || b.id === want);
  if (!banks.length) throw new Error(want ? `banco de mídia "${want}" não existe (Provedores → Pastas e bancos de mídia)` : 'nenhuma pasta/banco de mídia em Provedores → Pastas e bancos de mídia');
  const terms = mediaWords([termsText(c.scene.searchTerms), c.scene.title, c.scene.visualIntent].join(' ')).slice(0, 40);
  /* cobertura antes do render (uma vez por etapa): avisa se o banco não tem arquivos novos para todas as cenas */
  const covFile = path.join(c.outDir, `media-bank-coverage.${kind}.json`);
  if (!fs.existsSync(covFile)) {
    const need = c.project.scenes.filter((s) => (c.step.onlySceneKinds ?? [kind]).includes(s.kind ?? 'image')).length;
    try {
      const cov = bankCoverage(banks, { image: kind === 'image' ? need : 0, video: kind === 'video' ? need : 0 }, c.outDir);
      fs.mkdirSync(c.outDir, { recursive: true }); fs.writeFileSync(covFile, JSON.stringify(cov, null, 1));
      for (const l of cov.lines) c.log(`📁 cobertura do banco — ${l}`);
    } catch { /* cobertura é só aviso */ }
  }
  const got = takeMedia({ banks, kind, terms, outDir: c.outDir, sceneKey: `${c.project.id}/${c.scene.id}`, tools: c.settings.ffmpeg && c.settings.ffprobe ? { ffmpeg: c.settings.ffmpeg, ffprobe: c.settings.ffprobe } : undefined, sceneSec: c.scene.durationSec });
  if (!got) throw new Error(`pasta/banco de mídia: nenhum${kind === 'video' ? ' clipe' : 'a imagem'} novo(a) para esta cena (todos já usados ou pasta vazia)`);
  const dest0 = primaryFile(c.step.kind, c);
  ensureDir(dest0);
  let dest = dest0;
  if (kind === 'image' && !/\.png$/i.test(got.item.file) && /\.png$/i.test(dest0)) {
    await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', got.item.file, '-frames:v', '1', dest0], c.signal);   // jpg/webp → png do quadro
  } else {
    dest = kind === 'video' ? dest0.replace(/\.\w+$/, path.extname(got.item.file).toLowerCase()) : dest0;
    if (kind === 'image' && !IMAGE_EXT.test(dest)) dest = dest0;
    fs.copyFileSync(got.item.file, dest);
  }
  /* clipe mais curto que a cena: até 20% mais curto → câmera lenta (0,8×); mais curto que isso → congela o último quadro */
  const sceneLen = c.scene.durationSec ?? 0, have = got.meta?.duration ?? 0;
  if (kind === 'video' && sceneLen > 0 && have > 0 && have < sceneLen - 0.1) {
    const fitted = dest.replace(/\.\w+$/, '.fit.mp4');
    const slow = have >= sceneLen * 0.8;
    const vf = slow ? `setpts=${(sceneLen / have).toFixed(4)}*PTS` : `tpad=stop_mode=clone:stop_duration=${(sceneLen - have + 0.2).toFixed(2)}`;
    try {
      await ff.run(c.settings.ffmpeg, ['-y', '-v', 'error', '-i', dest, '-vf', vf, '-an', '-t', String(sceneLen), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'veryfast', fitted], c.signal);
      fs.rmSync(dest, { force: true }); dest = dest.replace(/\.\w+$/, '.mp4'); fs.renameSync(fitted, dest);
      c.log(`📁 clipe de ${have.toFixed(1)} s para cena de ${sceneLen} s → ${slow ? 'câmera lenta' : 'último quadro congelado'}`);
    } catch (er) { c.log(`⚠ ajuste do clipe curto falhou: ${(er as Error).message.slice(0, 100)}`); }
  }
  c.log(`📁 ${got.bank.name}: ${got.item.rel}${terms.length ? ` (combina com: ${terms.slice(0, 6).join(', ')})` : ''}${got.score !== undefined ? ` · nota ${got.score}${got.meta?.avg ? ` · cor ${got.meta.avg}` : ''}${got.meta?.motion !== undefined && kind === 'video' ? ` · movimento ${got.meta.motion}` : ''}` : ''}`);
  return { files: [dest] };
}

/** Canção pronta (Yue 2 ou Wan2GP) → out/music.mp3 na duração do projeto + tempos de cada verso (Whisper ou estimativa). */
async function songTiming(c: ExecContext, o: ExecutorOptions, parsed: ReturnType<typeof parseLyricScript>, raw0: string, seconds: number): Promise<ExecResult> {
  const song = primaryFile('music', c);          // out/music.mp3 → a montagem usa como trilha (volume cheio)
  /* o Wan2GP grava out/music.wav e o primário é out/music.mp3: converte de uma cópia para não ler e escrever o mesmo arquivo */
  const raw = path.join(c.outDir, `song.raw${path.extname(raw0) || '.mp3'}`);
  if (path.resolve(raw0) !== path.resolve(raw)) fs.copyFileSync(raw0, raw);
  for (const f of fs.readdirSync(c.outDir).filter((x) => /^music\.(wav|m4a|ogg|flac)$/i.test(x))) fs.rmSync(path.join(c.outDir, f), { force: true });
  await ff.run(c.settings.ffmpeg, ['-y', '-i', raw, '-af', 'apad', '-t', String(seconds), '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '192k', song], c.signal);
  const duration = (await ff.duration(c.settings.ffprobe, song)) || seconds;

  // tempos dos versos: Whisper na canção (com voz) ou estimativa proporcional
  let words: WordTime[] | undefined, source = 'estimate';
  try {
    const script = path.join(o.toolsDir ?? path.resolve(__dirname, '../../tools'), 'whisper_words.py');
    const w = await transcribe(c.settings.whisper ?? { python: 'python', model: 'small', device: 'cpu' }, script, song, path.join(c.outDir, 'song-words.json'), c.project.language, c.signal);
    if (w.words.length) { words = w.words; source = 'whisper'; }
  } catch (e) { c.log(`whisper na canção indisponível (${(e as Error).message.slice(0, 100)}) — tempos estimados`); }
  const timing: LyricTiming = { title: parsed.title || c.project.name, duration: +duration.toFixed(2), source, blocks: timeLyrics(parsed.blocks, duration, words) };
  const tf = path.join(c.outDir, 'lyrics-timing.json');
  fs.writeFileSync(tf, JSON.stringify(timing, null, 1));
  c.log(`tempos da letra (${source}): ${timing.blocks.map((b) => `${b.label} ${b.start}–${b.end}s`).join(' · ')}`);
  return { files: [song, tf] };
}

/** Tempos da letra de cada cena (audio/words.json relativo ao início da cena) e duração exata da cena. */
async function lyricWords(c: ExecContext): Promise<ExecResult> {
  if (!c.scene || !c.sceneDir) throw new Error('tempos da letra são por cena');
  const timing = JSON.parse(fs.readFileSync(path.join(c.outDir, 'lyrics-timing.json'), 'utf8')) as LyricTiming;
  const lines = timing.blocks.flatMap((b) => b.lines);
  const scenes = c.project.scenes;
  // quantos versos cada cena cobre: 1 cena por bloco quando os números batem; senão pelos versos da narração
  const counts = scenes.length === timing.blocks.length
    ? timing.blocks.map((b) => b.lines.length)
    /* cena sem letra (intro/solo instrumental) não consome verso: antes ela "comia" um verso e a letra inteira atrasava */
    : scenes.map((s) => s.narration.trim() ? Math.max(1, s.narration.split(/\s*\/\s*|\r?\n/).filter((x) => x.trim()).length) : 0);
  let li = 0;
  const spans = scenes.map((s, i) => {
    const rest = counts.slice(i + 1).filter((n) => n > 0).length;      // um verso reservado por cena com letra que vem depois
    const take = i === scenes.length - 1 ? Math.max(0, lines.length - li) : Math.min(counts[i]!, Math.max(0, lines.length - li - rest));
    const mine = lines.slice(li, li + take); li += take;
    return { s, mine };
  });
  /* início de cada cena = primeiro verso dela; cenas instrumentais repartem o intervalo até a próxima cena com letra;
     mínimo de 2,5 s (versos amontoados no fim davam cena de 0,5 s; o lipsync do H3 pede ≥ 2 s) */
  const starts = minSpanStarts(fillStarts(spans.map((sp, i) => (i === 0 ? 0 : sp.mine[0]?.start)), timing.duration), timing.duration);
  /* TODAS as cenas recebem a duração: a etapa nem roda nas cenas sem letra, que ficavam com a duração do plano
     (o vídeo de teste saiu com 45,9 s e cortou o fim da canção de 50 s) */
  scenes.forEach((sc, j) => { sc.durationSec = Math.max(0.5, +((j + 1 < scenes.length ? starts[j + 1]! : timing.duration) - starts[j]!).toFixed(2)); sc.manualDuration = true; });
  const idx = scenes.findIndex((x) => x.id === c.scene!.id);
  const start = starts[idx]!;
  const end = idx + 1 < scenes.length ? starts[idx + 1]! : timing.duration;
  const dur = Math.max(0.5, +(end - start).toFixed(2));
  c.scene.durationSec = dur; c.scene.manualDuration = true;
  const ws: WordTime[] = [];
  for (const l of spans[idx]!.mine) {
    const est = estimateWords(l.text, Math.max(0.2, l.end - l.start));
    for (const w of est.words) ws.push({ w: w.w, start: +(l.start - start + w.start).toFixed(3), end: +(l.start - start + w.end).toFixed(3) });
  }
  const out = wordsPath(c.sceneDir);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify({ text: spans[idx]!.mine.map((l) => l.text).join(' / '), words: ws, source: `lyrics:${timing.source}` }, null, 1));
  c.log(`cena ${c.scene.id}: ${spans[idx]!.mine.length} verso(s), ${start.toFixed(2)}–${end.toFixed(2)}s (${dur}s)`);
  return { files: [out] };
}

/** Thumbnail a partir de um quadro real do vídeo final + texto curto do SEO (reserva sem modelo de imagem). */
async function frameThumbnail(c: ExecContext): Promise<ExecResult> {
  const final = primaryFile('edit', c);
  if (!fs.existsSync(final)) throw new Error('final.mp4 ainda não existe');
  const total = await ff.duration(c.settings.ffprobe, final);
  // quadro do meio da cena visual mais longa (vídeo/imagem) — nos tempos da timeline, senão 35% do vídeo
  const timeline = await ensureTimeline(c.settings, c.projectDir, c.project);
  let t = total * 0.35, best = -1;
  for (const ts of timeline.scenes) {
    const s = c.project.scenes.find((x) => x.id === ts.id);
    if (!s) continue;
    if ((s.kind === 'video' || s.kind === 'image' || s.kind === 'stock') && ts.seconds > best) { best = ts.seconds; t = ts.start + ts.seconds / 2; }
  }
  t = clamp(t, 0, Math.max(0, total - 0.1));
  let text = c.project.name.split(/\s+/).slice(0, 3).join(' ').toUpperCase();
  try { const m = JSON.parse(fs.readFileSync(path.join(c.outDir, 'metadata.json'), 'utf8')) as { thumbnailText?: string }; if (m.thumbnailText) text = m.thumbnailText; } catch { /* sem SEO */ }
  const { w, h } = thumbSize(c.project.aspect);   // 16:9 mesmo em vídeo vertical
  const dest = primaryFile('thumbnail', c);
  ensureDir(dest);
  const txt = path.join(c.outDir, 'thumb-text.txt');
  fs.writeFileSync(txt, text, 'utf8');
  const tf = txt.replace(/\\/g, '/').replace(/:/g, '\\:');
  const font = process.platform === 'win32' ? `fontfile='C\\:/Windows/Fonts/arialbd.ttf':` : '';
  const size = Math.round(Math.min(w, h) / 8);
  /* vídeo vertical/quadrado: o quadro inteiro no centro sobre ele mesmo desfocado (sem cortar o assunto) */
  const scale = c.project.aspect === '16:9' ? `scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},eq=contrast=1.12:saturation=1.25`
    : `split[a][b];[a]scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},boxblur=30:2[bg];[b]scale=${w}:${h}:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,eq=contrast=1.12:saturation=1.25`;
  const draw = `drawtext=${font}textfile='${tf}':fontcolor=white:fontsize=${size}:borderw=${Math.round(size / 10)}:bordercolor=black:x=(w-text_w)/2:y=h-text_h-h*0.12`;
  try { await ff.run(c.settings.ffmpeg, ['-y', '-ss', t.toFixed(2), '-i', final, '-frames:v', '1', '-vf', `${scale},${draw}`, dest], c.signal); }
  catch { await ff.run(c.settings.ffmpeg, ['-y', '-ss', t.toFixed(2), '-i', final, '-frames:v', '1', '-vf', scale, dest], c.signal); }
  fs.rmSync(txt, { force: true });
  c.log(`thumbnail do quadro ${t.toFixed(1)}s do vídeo final ("${text}")`);
  /* QA DA THUMBNAIL: o teste do feed (168×94) + o brief (3 palavras, contraste, foco).
     Mede e grava; não derruba a execução por padrão. */
  try {
    const qa = await checkThumb(c.settings.ffmpeg, { thumb: dest, outDir: c.outDir, title: c.project.titleModel?.chosen || c.project.name, brief: { textOverlay: text }, signal: c.signal });
    c.log(thumbQaLine(qa));
  } catch (e) {
    if (c.signal.aborted) throw e;
    c.log(`aviso: QA da thumbnail não medido (${(e as Error).message.slice(0, 140)})`);
  }
  return { files: [dest] };
}

const manualExec = (o: ExecutorOptions): Executor => async (c) => {
  const f = primaryFile(c.step.kind, c);
  if (!fs.existsSync(f)) throw new Error(`etapa manual: coloque o arquivo em ${f} e execute novamente`);
  if ((c.step.kind === 'code_scene' || c.step.kind === 'motion_graphics') && /\.html?$/i.test(f)) {
    return finishRendered(c, o, f);
  }
  return { files: [f] };
};

/**
 * Roteiro importado "usar como está": a etapa de roteiro grava o texto do usuário (ou a transcrição do
 * áudio/vídeo dele) em script.md, sem passar por IA. As outras etapas seguem normalmente.
 */
export function importedScript(c: ExecContext): ExecResult | undefined {
  const ref = c.project.refScript;
  if (c.step.kind !== 'script' || !ref?.useAsScript || !ref.textFile || !fs.existsSync(ref.textFile)) return undefined;
  const text = fs.readFileSync(ref.textFile, 'utf8').trim();
  if (!text) return undefined;
  const file = primaryFile('script', c);
  ensureDir(file);
  fs.writeFileSync(file, text + '\n');
  c.log(`roteiro importado usado como está (${text.split(/\s+/).length} palavras${ref.transcribed ? ', transcrito do áudio/vídeo' : ''})`);
  return { files: [file] };
}

export function createExecutors(o: ExecutorOptions): Record<Binding['type'], Executor> {
  /* thumbnail em qualquer formato: 16:9 no YouTube, capa 9:16 em shorts/reels (antes era ignorada fora do 16:9) */
  const all: Record<Binding['type'], Executor> = { harness: harnessExec(o), api: apiExec(o), comfyui: comfyExec(o), wan2gp: wan2gpExec(o), stock: stockExec(o), builtin: builtinExec(o), manual: manualExec(o), flow: flowExec(o) };
  return Object.fromEntries(Object.entries(all).map(([k, ex]) => [k, async (c: ExecContext) => { await ensurePodcastSource(c, o.toolsDir ?? path.join(process.cwd(), 'tools')); return userFiles(c) ?? importedScript(c) ?? (await podcastVoice(c)) ?? (c.step.kind === 'thumbnail' ? visualThumb(c, o, ex) : ex(c)); }])) as Record<Binding['type'], Executor>;
}

/**
 * Podcast 16:9: o APP baixa o trecho pedido na ideia (link + minuto inicial/final) para web/podcast.mp4
 * antes do roteiro — o harness lê a transcrição dele em vez de depender do LLM rodar o yt-dlp certo.
 */
async function ensurePodcastSource(c: ExecContext, toolsDir: string): Promise<void> {
  if (c.project.skill?.id !== 'podcast-16-9' || !['script', 'scene_plan', 'narration', 'code_scene'].includes(c.step.kind)) return;
  const dest = path.join(c.projectDir, 'web', 'podcast.mp4');
  if (!fs.existsSync(dest) || fs.statSync(dest).size === 0) {
    const sec = sectionFromIdea(c.project.idea ?? '');
    if (!sec) { c.log('podcast-16-9: a ideia não tem link — o harness precisa baixar o trecho'); return; }
    try { await downloadSection(c.settings, sec.url, sec.start, sec.end, dest, c.signal, c.log); c.log(`podcast-16-9: trecho original salvo em web/podcast.mp4 (${sec.end - sec.start} s)`); }
    catch (e) { c.log(`podcast-16-9: download do trecho falhou — ${(e as Error).message.slice(0, 200)}`); return; }
  }
  /* a FALA REAL do trecho: o roteiro e o plano leem web/podcast.transcript.md (sem isto o LLM inventava a fala) */
  const wordsFile = path.join(c.projectDir, 'web', 'podcast.words.json');
  if (!readWords(wordsFile)?.words?.length) {
    try {
      c.log('podcast-16-9: transcrevendo o trecho original (Whisper)…');
      await transcribe(c.settings.whisper ?? { python: 'python', model: 'small', device: 'auto' }, path.join(toolsDir, 'whisper_words.py'), dest, wordsFile, (c.project.language || 'pt').slice(0, 2), c.signal);
    } catch (e) { c.log(`podcast-16-9: transcrição falhou — ${(e as Error).message.slice(0, 200)}`); return; }
  }
  const blocks = podcastBlocks(readWords(wordsFile)?.words ?? []);
  if (!blocks.length) return;
  const md = path.join(c.projectDir, 'web', 'podcast.transcript.md');
  if (!fs.existsSync(md)) { fs.writeFileSync(md, blocksMarkdown(blocks), 'utf8'); c.log(`podcast-16-9: fala real em ${blocks.length} blocos → web/podcast.transcript.md`); }
  /* antes da primeira narração: cada cena recebe início, duração e fala EXATOS do trecho (voz, PiP e imagem batem) */
  if (c.step.kind === 'narration' && c.project.scenes.some((s) => s.clipStart === undefined)) {
    const n = alignPodcastScenes(c.project.scenes, blocks);
    c.log(`podcast-16-9: ${c.project.scenes.length} cenas encaixadas na fala real (${n} ajustadas)`);
  }
}

/**
 * Podcast 16:9: a voz é a do trecho ORIGINAL, nunca TTS. A narração de cada cena é recortada de
 * web/podcast.mp4 no mesmo ponto em que a PiP da cena começa (podcastOffsets) — som e boca batem.
 * Sem o vídeo baixado ainda, deixa a etapa seguir o executor normal.
 */
async function podcastVoice(c: ExecContext): Promise<ExecResult | undefined> {
  if (c.step.kind !== 'narration' || c.project.skill?.id !== 'podcast-16-9' || !c.scene || !c.sceneDir) return undefined;
  const src = path.join(c.projectDir, 'web', 'podcast.mp4');
  if (!fs.existsSync(src)) return undefined;
  const start = podcastOffsets(c.project.scenes).get(c.scene.id) ?? 0;
  const dur = Math.max(0.5, Number(c.scene.durationSec) || 8);
  const dir = path.join(c.sceneDir, 'audio');
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) if (f.startsWith('narration.')) fs.rmSync(path.join(dir, f), { force: true });
  const out = path.join(dir, 'narration.wav');
  await ff.run(c.settings.ffmpeg, ['-y', '-ss', start.toFixed(3), '-t', dur.toFixed(3), '-i', src, '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_s16le', out], c.signal);
  c.log(`podcast-16-9: voz original do trecho ${start.toFixed(2)}–${(start + dur).toFixed(2)} s (sem TTS)`);
  return { files: [out] };
}

/**
 * Thumbnail visual: com um layout (template visual, estúdio do editor ou o padrão do quadro do vídeo), o texto e o
 * desenho são feitos por código. Gerador de imagem (ComfyUI/OpenAI/Gemini/Flow) → a imagem dele vira o fundo;
 * "quadro do vídeo" → o fundo é um quadro do final.mp4.
 */
async function visualThumb(c: ExecContext, o: ExecutorOptions, ex: Executor): Promise<ExecResult> {
  /* personagem da biblioteca no projeto e nenhum design escolhido: a capa usa um QUADRO do vídeo (o rosto certo) com o
     texto escrito por código — o gerador de imagem sem referência inventava outra pessoa (cantor homem no clipe da
     Seo-yeon) e escrevia o texto com erro ("Ela ainda especa") */
  const castFrame = !projectThumbDesign(c.settings, c.project) && !thumbStyleImage(c.settings, c.project) && (c.project.characters ?? []).some(isPerson) && fs.existsSync(primaryFile('edit', c));
  const fromFrame = castFrame || (c.binding.type === 'builtin' && c.binding.tool === 'frame-thumbnail');
  const design = projectThumbDesign(c.settings, c.project) ?? (fromFrame ? THUMB_DESIGN_TEMPLATES[0]!.design : undefined);
  if (!design || !o.snapHtml) {
    const res = await ex(c);
    /* thumbnail com MODELO e sem layout por código: o GERADOR escreve o texto da LLM. Confere; se faltou, pede de novo
       com o texto reforçado (até 2 vezes) e só no fim escreve por código, para não ficar sem o texto */
    let img = res.files.find((f) => /\.(png|jpe?g|webp)$/i.test(f));
    if (img && o.snapHtml && thumbStyleImage(c.settings, c.project)) {
      const text = thumbTextOf(c.projectDir, c.project, undefined);
      let has = await sceneReview.imageHasText(c.settings, img, text, c.signal, c.log).catch(() => undefined);
      for (let retry = 1; has === false && retry <= 2; retry++) {
        c.log(`o gerador não escreveu "${text}" — pedindo de novo com o texto reforçado (${retry}/2)`);
        const r2 = await ex({ ...c, thumbTextRetry: retry }).catch((e: Error) => { c.log(`nova tentativa falhou: ${e.message.slice(0, 120)}`); return undefined; });
        const img2 = r2?.files.find((f) => /\.(png|jpe?g|webp)$/i.test(f));
        if (!img2) break;
        img = img2;
        has = await sceneReview.imageHasText(c.settings, img, text, c.signal, c.log).catch(() => undefined);
        if (has !== false) return r2!;
      }
      if (has === false) {
        const out = primaryFile('thumbnail', c), tmp2 = out.replace(/(\.\w+)$/, '.text$1');
        const d2 = { ...THUMB_DESIGN_TEMPLATES[0]!.design, shade: 0.25 };
        await renderThumb({ settings: c.settings, snap: o.snapHtml, projectDir: c.projectDir, project: c.project, design: d2, out: tmp2, bgFile: img, signal: c.signal });
        fs.renameSync(tmp2, out);
        c.log(`texto "${text}" escrito por código sobre a thumbnail gerada no estilo do modelo`);
        return { files: [out] };
      }
    }
    return res;
  }
  let bgFile: string | undefined;
  if (!fromFrame) {
    const r = await ex(c);
    bgFile = r.files.find((f) => /.(png|jpe?g|webp)$/i.test(f));
    if (!bgFile) return r;
  } else if (!fs.existsSync(primaryFile('edit', c))) throw new Error('final.mp4 ainda não existe');
  const out = primaryFile('thumbnail', c);
  const tmp = out.replace(/(.w+)$/, '.design$1');
  const r = await renderThumb({ settings: c.settings, snap: o.snapHtml, projectDir: c.projectDir, project: c.project, design, out: tmp, bgFile, signal: c.signal });
  fs.renameSync(tmp, out);
  c.log(`thumbnail visual "${design.layout}" (${bgFile ? 'fundo da IA' : `quadro ${r.frames.map((t) => t.toFixed(1) + 's').join(' e ')} do vídeo`}) com o texto "${r.text}"`);
  return { files: [out] };
}

/**
 * Arquivos anexados pelo usuário vencem a geração: imagem/vídeo marcado na cena (userMedia) vira o quadro/clipe,
 * e o áudio marcado como trilha vira a trilha. Imagem do usuário + etapa de vídeo: o vídeo IA anima a imagem dele.
 */
/** Grava o prompt ENVIADO ao modelo de imagem/vídeo desta cena (scenes/<id>/prompts/<etapa>.txt) — o editor mostra e copia. */
export function saveScenePrompt(c: Pick<ExecContext, 'scene' | 'sceneDir' | 'step'>, text: string, engine: string): void {
  if (!c.scene || !c.sceneDir || !text?.trim() || !['image', 'video', 'stock_media'].includes(c.step.kind)) return;
  try {
    const d = path.join(c.sceneDir, 'prompts'); fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, `${c.step.id}.txt`), `# ${c.step.kind} · ${engine} · ${new Date().toISOString()}\n${text.trim()}\n`);
    writeProjectPrompts(path.dirname(path.dirname(c.sceneDir)), c.step.kind, c.step.id);
  } catch { /* só registro */ }
}
/**
 * TODOS os prompts do projeto em .txt na pasta do projeto (pedido do usuário, 14/12): prompts/imagens.txt e prompts/videos.txt,
 * cena por cena na ordem (o de cada cena continua em scenes/<id>/prompts/). Reescrito a cada cena gerada.
 */
export function writeProjectPrompts(projectDir: string, kind: string, stepId: string): void {
  try {
    const name = kind === 'video' ? 'videos' : kind === 'image' ? 'imagens' : 'midia';
    const sd = path.join(projectDir, 'scenes');
    const ids = fs.readdirSync(sd).filter((x) => fs.existsSync(path.join(sd, x, 'prompts', `${stepId}.txt`)))
      .sort((x, y) => x.localeCompare(y, undefined, { numeric: true }));
    const body = ids.map((id) => `===== ${id} =====\n${fs.readFileSync(path.join(sd, id, 'prompts', `${stepId}.txt`), 'utf8').trim()}\n`).join('\n');
    const d = path.join(projectDir, 'prompts'); fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, `${name}${stepId !== kind ? `-${stepId}` : ''}.txt`), body);
  } catch { /* só registro */ }
}
/** Textos de prompt de um grafo do ComfyUI (nós MiniMax H3, CLIPTextEncode, textos multilinha). */
function graphPrompts(graph: Record<string, { class_type?: string; inputs?: Record<string, unknown> }>): string {
  const out: string[] = [];
  for (const n of Object.values(graph)) {
    const ct = n?.class_type ?? '';
    for (const k of ['prompt', 'text', 'value', 'positive_prompt']) {
      const v = n?.inputs?.[k];
      if (typeof v === 'string' && v.trim().length > 20 && /MiniMax|TextEncode|String|Prompt|Text/i.test(ct)) out.push(v.trim());
    }
  }
  return [...new Set(out)].join('\n\n');
}

function userFiles(c: ExecContext): Promise<ExecResult> | undefined {
  const k = c.step.kind;
  if (k === 'music' && !(c.step.bindings ?? []).some((b) => b.type === 'builtin' && (b.tool === 'lyric-song' || b.tool === 'clip-musical'))) {
    const src = musicAttachment(c.project, c.projectDir);
    if (!src) return undefined;
    return (async () => {
      const out = primaryFile('music', c);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      for (const f of fs.readdirSync(c.outDir).filter((x) => /^music\.(mp3|wav|m4a|ogg)$/i.test(x))) fs.rmSync(path.join(c.outDir, f), { force: true });
      await ff.run(c.settings.ffmpeg, ['-y', '-i', src, '-vn', '-c:a', 'libmp3lame', '-b:a', '192k', out], c.signal);
      c.log(`trilha do usuário: ${path.basename(src)}`);
      return { files: [out] };
    })();
  }
  const um = c.scene && (k === 'image' || k === 'video' || k === 'stock_media') ? sceneUserMedia(c.project, c.projectDir, c.scene) : undefined;
  if (!um || (k === 'video' && um.kind === 'image')) return undefined;
  /* vídeo-para-vídeo (MiniMax H3 com o trecho do original como <Video 1>): o clipe é GERADO, o arquivo do usuário é só a referência */
  if (k === 'video' && (c.step.params as Record<string, unknown> | undefined)?.['refVideo']) return undefined;
  return (async () => {
    if (k === 'stock_media') { c.log(`cena usa o arquivo do usuário (${path.basename(um.file)}): sem busca nos bancos`); return { files: [] }; }
    const out = primaryFile(k, c);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    if (k === 'image') {
      /* quadro no formato do vídeo: a foto inteira (contain) sobre ela mesma desfocada (cover) — uma foto de produto
         quadrada num vídeo 9:16 virava clipe quadrado com faixas pretas */
      const { w: W, h: H } = ff.resolution(c.project.aspect);
      await ff.run(c.settings.ffmpeg, ['-y', '-i', um.file, '-filter_complex',
        `[0:v]split[a][b];[a]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},boxblur=40:2[bg];[b]scale=${W}:${H}:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2`,
        '-frames:v', '1', out], c.signal);
    }
    else {
      /* trecho pedido pelo plano (clipStart/durationSec): corta só o pedaço que aparece, sem áudio (a cena é silenciosa) */
      const start = Math.max(0, Number(c.scene?.clipStart) || 0);
      const dur = c.scene?.manualDuration && c.scene?.durationSec ? Number(c.scene.durationSec) : 0;
      const crop = c.scene?.clipCrop;
      const { w: outW, h: outH } = ff.resolution(c.project.aspect);
      const isMp4 = /\.mp4$/i.test(um.file);
      if (isMp4 && !start && !dur && !crop) fs.copyFileSync(um.file, out);
      else if (!start && !dur && !crop) await ff.run(c.settings.ffmpeg, ['-y', '-i', um.file, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', out], c.signal);
      else {
        const args = ['-y'];
        if (start > 0) args.push('-ss', start.toFixed(3));
        args.push('-i', um.file);
        if (dur > 0) args.push('-t', (dur + 0.5).toFixed(3));
        if (crop) args.push('-vf', `crop=${crop.w}:${crop.h}:${crop.x ?? 0}:${crop.y ?? 0},scale=${outW}:${outH}`);
        args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-an', out);
        await ff.run(c.settings.ffmpeg, args, c.signal);
        c.log(`trecho do vídeo do usuário: ${start.toFixed(1)}s${dur ? ` + ${dur.toFixed(1)}s` : ''}${crop ? ` · recorte ${crop.w}×${crop.h} em ${crop.x ?? 0},${crop.y ?? 0}` : ''} (${path.basename(um.file)})`);
      }
    }
    c.log(`${k === 'image' ? 'quadro' : 'clipe'} da cena = arquivo do usuário (${path.basename(um.file)})`);
    return { files: [out] };
  })();
}

/** Cena de skill de kit de blocos: tem de importar a blocky3d do kit e criar os personagens com avatar(). Função pura. */
export function blockyPageProblem(page: string): string | undefined {
  if (!/from\s*["'][^"']*blocky3d\.js["']/.test(page)) return 'a página não importa a biblioteca do kit (kit/blocky3d.js): os personagens têm de ser os avatares de blocos do kit, com os rostos do kit.';
  if (!/\bavatar\s*\(/.test(page)) return 'a página importa a blocky3d mas não cria nenhum personagem com avatar(preset, faces).';
  if (!/loadFaces\s*\(/.test(page)) return 'a página não carrega os rostos do kit com loadFaces(...) — sem eles o rosto sai genérico.';
  return undefined;
}

/**
 * Filme de KIT COM MOTOR PYTHON (ex.: kaz-short-films): a IA escreve o storyboard JSON pelas regras/schema/exemplo do
 * kit, o app valida (devolve o erro à IA uma vez) e o motor do próprio kit (scripts/render.py) renderiza out/final.mp4.
 */
async function kitFilm(c: ExecContext): Promise<ExecResult> {
  const kitId = c.project.skill?.kitId ?? c.project.skill?.plugins?.[0];
  if (!kitId) throw new Error('a skill não veio de um kit (kitId)');
  const k = pyFilm.detectPythonFilm(path.join(pluginsRoot(c.settings), kitId));
  if (!k) throw new Error(`o kit "${kitId}" não tem motor (scripts/render.py + examples/*.json)`);
  fs.mkdirSync(c.outDir, { recursive: true });
  const story = path.join(c.outDir, 'story.json');
  const script = (() => { try { return fs.readFileSync(path.join(c.projectDir, 'script.md'), 'utf8'); } catch { return ''; } })();
  const vocab = pyFilm.schemaVocab(k.schema ? fs.readFileSync(k.schema, 'utf8') : '');
  const target = Math.max(2, Math.round(c.project.targetDurationSec || 30));
  let prompt = pyFilm.storyboardPrompt(k, { idea: c.project.idea, script, targetSec: target, language: languageName(c.project.language), out: story, rules: c.project.skill?.global?.slice(0, 6000) });
  let json: unknown;
  for (let round = 0; round < 3; round++) {
    const r = await llmJson(pyFilm.textBindingsOf(c.project.route), c.settings, c.outDir, prompt, c.signal, c.log);
    json = r.json;
    const bad = pyFilm.storyboardProblem(json, vocab, target);
    if (!bad) break;
    if (round === 2) throw new Error(`storyboard inválido para o motor do kit: ${bad}`);
    c.log(`storyboard recusado pelo validador: ${bad.slice(0, 240)} — pedindo correção`);
    prompt = `${prompt}\n\nO VALIDADOR recusou o JSON anterior: ${bad}\nJSON anterior:\n${JSON.stringify(json).slice(0, 6000)}\nDevolva o JSON CORRIGIDO inteiro.`;
  }
  fs.writeFileSync(story, JSON.stringify(json, null, 1));
  const py = pyFilm.pythonOf(c.settings);
  pyFilm.ensurePythonDeps(py, c.log);
  const file = path.join(c.outDir, 'final.mp4');
  /* trilha escolhida/gerada no editor: o motor usa ela (e mantém os efeitos sonoros das cenas) */
  const chosen = musicFile(c.outDir);
  if (chosen) c.log(`trilha do editor: ${path.basename(chosen)} (no lugar do score do motor)`);
  c.log(`motor do kit: ${path.relative(k.root, k.render)} → ${path.basename(file)}`);
  await pyFilm.runPythonFilm(py, k, story, file, { ffmpeg: c.settings.ffmpeg, res: c.project.aspect === '16:9' ? 1080 : 720, sheet: path.join(c.outDir, 'storyboard-sheet.jpg'), music: chosen, signal: c.signal, log: c.log });
  if (!fs.existsSync(file)) throw new Error('o motor do kit não gravou o vídeo');
  return { files: [file] };
}

/**
 * Cena → personagem apresentado nela: a primeira cena em que cada PESSOA do elenco fala (speaker da cena ou do plano).
 * Papel = descrição curta do personagem (até 34 caracteres), se houver. Função pura.
 */
export function nameCardPlan(p: { characters?: import('../shared/types').ProjectCharacter[] }, scenes: Array<Pick<Scene, 'id' | 'speaker' | 'shots'>>): Map<string, { name: string; role?: string }> {
  const key = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\(.*?\)/g, '').trim().toUpperCase();
  const people = (p.characters ?? []).filter((ch) => !/^(outro|other|cen[aá]rio|set|objeto|object|lugar|place)$/i.test(String(ch.kind ?? '')) && ch.name?.trim());
  const byKey = new Map(people.map((ch) => [key(ch.name), ch] as const));
  const seen = new Set<string>();
  const out = new Map<string, { name: string; role?: string }>();
  for (const s of scenes) {
    const who = [s.speaker, ...(s.shots ?? []).map((x) => x.speaker)].filter((x): x is string => !!x && !!x.trim());
    for (const w of who) {
      const ch = byKey.get(key(w)) ?? people.find((c) => key(c.name).split(/\s+/)[0] === key(w).split(/\s+/)[0]);
      if (!ch || seen.has(ch.id)) continue;
      seen.add(ch.id);
      if (out.has(s.id)) continue;   /* um nome por cena; o outro aparece quando falar de novo */
      const role = String(ch.description ?? '').split(/[.;\n]/)[0]!.trim();
      out.set(s.id, { name: ch.name.replace(/\s*\(.*?\)\s*/g, ' ').trim(), ...(role && role.length <= 34 ? { role } : {}) });
    }
  }
  return out;
}

/**
 * Cartelas que o ROTEIRO pediu (remix/drama): bloco "CARTELAS" com linhas `- 34,9 s: "DAVI ROCHA · motorista"`
 * (personagem ou lugar). Sem isso o app só punha o nome de quem FALA e as cartelas do roteiro sumiam. Função pura.
 */
export function scriptCards(md: string): Array<{ t: number; name: string; role?: string }> {
  const m = /^\s*#*\s*CARTELAS\b[^\n]*\n([\s\S]*?)(?:\n\s*\n|(?![\s\S]))/im.exec(md);
  if (!m) return [];
  const out: Array<{ t: number; name: string; role?: string }> = [];
  for (const l of m[1]!.split(/\r?\n/)) {
    const x = /^\s*[-*•]?\s*(\d+(?:[.,]\d+)?)\s*s\s*[:—–-]\s*["“]?([^"”]+?)["”]?\s*$/.exec(l);
    if (!x) continue;
    const [name, role] = x[2]!.split(/\s*[·|—–]\s*/);
    if (name?.trim()) out.push({ t: Number(x[1]!.replace(',', '.')), name: name.trim(), ...(role?.trim() ? { role: role.trim().slice(0, 40) } : {}) });
  }
  return out;
}

/** Início PLANEJADO de cada cena (soma das durações do plano): os instantes do roteiro são do plano, não da montagem
 *  (falas alongam cenas e a cartela do Davi caía na tela preta anterior). Função pura. */
export function plannedStarts(scenes: Array<Pick<Scene, 'id' | 'durationSec'> & { visualIntent?: string; title?: string }>): Array<{ id: string; start: number; seconds: number; text: string }> {
  let t = 0;
  return scenes.map((x) => { const seconds = Number(x.durationSec) || 0; const r = { id: x.id, start: t, seconds, text: `${x.visualIntent ?? ''} ${x.title ?? ''}` }; t += seconds; return r; });
}

/** Cartelas do roteiro → cena que está no ar no instante pedido (uma por cena). Função pura. */
export function scriptCardPlan(cards: Array<{ t: number; name: string; role?: string }>, scenes: Array<{ id: string; start: number; seconds: number; text?: string }>): Map<string, { name: string; role?: string }> {
  const out = new Map<string, { name: string; role?: string }>();
  const norm = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  for (const c of cards) {
    const at = scenes.find((x) => c.t >= x.start - 0.05 && c.t < x.start + x.seconds);
    /* o instante do roteiro é aproximado: vale a cena (até 3 s dali) em que o personagem/lugar aparece no visual —
       "O ECO" caía no carro arremessado e "CENTRAL" no grito da criatura, uma cena antes */
    const key = norm(c.name).split(/\s+/).slice(0, 2).join(' ');
    const shows = (x: { text?: string }) => !!x.text && norm(x.text).includes(key);
    const near = scenes.filter((x) => !out.has(x.id) && shows(x) && x.start - 3 <= c.t && x.start + x.seconds + 3 >= c.t)
      .sort((p, q) => Math.abs(p.start + p.seconds / 2 - c.t) - Math.abs(q.start + q.seconds / 2 - c.t));
    const s = (at && shows(at) && !out.has(at.id) ? at : near[0]) ?? at ?? scenes[scenes.length - 1];
    if (s && !out.has(s.id)) out.set(s.id, { name: c.name, ...(c.role ? { role: c.role } : {}) });
  }
  return out;
}

/** A fala da cena é pensamento (cena marcada ou todos os planos com fala marcados)? */
export function isThought(s: Pick<Scene, 'thought' | 'shots'>): boolean {
  if (s.thought) return true;
  const talk = (s.shots ?? []).filter((x) => x.line);
  return talk.length > 0 && talk.every((x) => x.thought);
}

/** Trechos (s) de voz interior na cena: a cena inteira ou de cada plano marcado até o próximo. Função pura. */
export function thoughtRanges(s: Pick<Scene, 'thought' | 'shots'>, seconds: number): Array<[number, number]> {
  if (s.thought) return [[0, seconds]];
  const shots = s.shots ?? [];
  const out: Array<[number, number]> = [];
  shots.forEach((x, i) => {
    if (!x.thought) return;
    const a = Math.max(0, Number(x.t) || 0), b = Math.min(seconds, Number(shots[i + 1]?.t) || seconds);
    if (b > a) out.push([a, b]);
  });
  return out;
}

/** A cena tem alguma fala (narração da cena ou linha de um plano)? Função pura. */
export const sceneHasLine = (s: Pick<Scene, 'narration' | 'shots'>): boolean => !!s.narration?.trim() || (s.shots ?? []).some((x) => !!(x as { line?: string }).line?.trim());

/** Pedido do H3 SEM a voz interior: a frase pensada sai e fica o silêncio de boca fechada. Sem pensamento no pedido → undefined. Função pura. */
export function silentThoughtPrompt(prompt: string): string | undefined {
  const re = /[^.]*? is heard thinking, as an inner-voice off-screen voiceover <d>[\s\S]*?<\/d> while [^.]*?the whole time\./g;
  if (!re.test(prompt)) return undefined;
  return prompt.replace(re, ' Nobody speaks in this shot: silence, only the ambient sound; the mouth stays closed and the lips never move.');
}
