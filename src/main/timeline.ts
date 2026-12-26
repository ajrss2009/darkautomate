import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Project, Scene, Settings } from '../shared/types';
import * as ff from './ffmpeg';

/**
 * O RELÓGIO ÚNICO do projeto.
 *
 * A legenda não descobre onde a cena começa: ela herda esse número de quem monta o
 * vídeo. Montagem, legendas, capítulos e thumbnail leem a mesma timeline (gravada em
 * out/timeline.json) — o +0,15 s existe aqui, uma vez só.
 */

/** O app monta, legenda e mede a 30 fps: a duração se escreve em quadros. */
export const PROJECT_FPS = 30;

export interface SceneTiming {
  /** duração em quadros — é este número que manda */
  frames: number;
  /** derivado de `frames` (só para ler) */
  seconds: number;
  audio?: string;
  audioSeconds: number;
  source: 'manual' | 'audio' | 'video-audio' | 'clip-speech' | 'planned';
  fromVideo: boolean;
  mtimeMs?: number;
  bytes?: number;
}

export interface TimelineScene {
  id: string;
  index: number;
  title: string;
  /** início no vídeo final (s) */
  start: number;
  /** duração no vídeo final (s) — a mesma usada pela montagem */
  seconds: number;
  /** duração em quadros (a fonte; `seconds = frames / fps`) */
  frames: number;
  source: SceneTiming['source'];
  fromVideo: boolean;
  audio?: string;
  audioSeconds: number;
  audioMtimeMs?: number;
  audioBytes?: number;
}

export interface Timeline {
  /** 2: a cena vai até o fim da fala dentro do clipe */
  version: 2;
  fps: number;
  builtAt: string;
  total: number;
  scenes: TimelineScene[];
}

export const timelinePath = (projectDir: string): string => path.join(projectDir, 'out', 'timeline.json');

/** Narração da cena (o arquivo que a montagem usa como áudio). */
export function narrationAudio(sceneDir: string): string | undefined {
  const dir = path.join(sceneDir, 'audio');
  if (!fs.existsSync(dir)) return undefined;
  const f = fs.readdirSync(dir).find((x) => x.startsWith('narration.') && !x.includes('.trim'));
  return f ? path.join(dir, f) : undefined;
}

const round = (n: number) => Math.round(n * 1000) / 1000;

/** Fim (s) da última palavra falada na cena (audio/words.json); 0 sem palavras. */
/** Fim da última palavra transcrita (words.json), 0 sem transcrição. */
export function wordsEnd(sceneDir: string): number {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(sceneDir, 'audio', 'words.json'), 'utf8')) as { words?: Array<{ end?: number }> } | Array<{ end?: number }>;
    return (Array.isArray(j) ? j : j.words ?? []).reduce((m, w) => Math.max(m, Number(w.end) || 0), 0);
  } catch { return 0; }
}

export function speechEnd(sceneDir: string): number {
  let words = 0;
  try {
    const j = JSON.parse(fs.readFileSync(path.join(sceneDir, 'audio', 'words.json'), 'utf8')) as { words?: Array<{ end?: number }> } | Array<{ end?: number }>;
    const ws = Array.isArray(j) ? j : j.words ?? [];
    words = ws.reduce((m, w) => Math.max(m, Number(w.end) || 0), 0);
  } catch { /* sem words.json (ex.: Whisper indisponível) */ }
  /* o fim da fala também vem do PRÓPRIO SOM: sem words.json a guarda ficava desligada e a duração manual cortava
     0,3–0,5 s do fim das frases (110 de 121 cenas num projeto H3) */
  return Math.max(words, wavSpeechEnd(path.join(sceneDir, 'audio', 'narration.wav')));
}

/** Fim do último trecho com som (RMS em janelas de 20 ms acima de −35 dBFS) num WAV PCM 16 bits; 0 se não der para ler. */
export function wavSpeechEnd(file: string, thresholdDb = -35): number {
  try {
    const b = fs.readFileSync(file);
    if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WAVE') return 0;
    let o = 12, ch = 0, sr = 0, bits = 0, start = -1, size = 0;
    while (o + 8 <= b.length) {
      const id = b.toString('ascii', o, o + 4), sz = b.readUInt32LE(o + 4);
      if (id === 'fmt ') { ch = b.readUInt16LE(o + 10); sr = b.readUInt32LE(o + 12); bits = b.readUInt16LE(o + 22); }
      if (id === 'data') { start = o + 8; size = Math.min(sz, b.length - o - 8); break; }
      o += 8 + sz + (sz & 1);
    }
    if (start < 0 || bits !== 16 || !ch || !sr) return 0;
    const frame = ch * 2, n = Math.floor(size / frame), win = Math.max(1, Math.round(sr * 0.02));
    const thr = 32768 * Math.pow(10, thresholdDb / 20);
    let last = 0;
    for (let i = 0; i + win <= n; i += win) {
      let e = 0;
      for (let k = 0; k < win; k++) { const v = b.readInt16LE(start + (i + k) * frame); e += v * v; }
      if (Math.sqrt(e / win) > thr) last = (i + win) / sr;
    }
    return last;
  } catch { return 0; }
}

/**
 * A duração manual desta cena protege a fala? Sim quando o APP travou a duração (remix: plano do original → keepSpeech)
 * ou, em projetos antigos sem a marca, quando o áudio é o do próprio clipe (H3) e não há corte no início. Duração
 * editada pelo usuário (keepSpeech: false) manda: ele pode encurtar de propósito.
 */
export const guardsSpeech = (s: Pick<Scene, 'keepSpeech' | 'trimStart'>, fromVideo: boolean): boolean =>
  s.keepSpeech ?? (fromVideo && !s.trimStart);

/** Duração manual que não corta a fala: até o fim da última palavra + SPEECH_TAIL (0,2 s), sem passar do áudio. */
export const SPEECH_TAIL = 0.2;
export function manualSeconds(durationSec: number, sceneDir: string, audioSeconds = 0): number {
  const end = speechEnd(sceneDir);
  /* áudio do PRÓPRIO clipe (H3): se a fala chega perto do fim da duração manual, a cena vai até o fim do clipe — a
     cauda da última sílaba (abaixo do limiar de volume) era cortada e soava como frase decepada */
  if (end > 0 && audioSeconds > 0 && end + SPEECH_TAIL > durationSec && fs.existsSync(path.join(sceneDir, 'audio', '.from-video'))) return Math.max(durationSec, audioSeconds);
  const need = end > 0 ? Math.min(end + SPEECH_TAIL, audioSeconds > 0 ? audioSeconds : end + SPEECH_TAIL) : 0;
  return Math.max(durationSec, need);
}

/**
 * Quantiza a duração em quadros: é o único jeito de o arquivo, a legenda e o áudio
 * fecharem no mesmo instante. Nunca corta a fala — se o áudio passar da conta, sobe
 * um quadro.
 */
export function framesOf(seconds: number, audioSeconds = 0, fps = PROJECT_FPS): number {
  const bySeconds = Math.round(Math.max(0.05, seconds) * fps);
  const byAudio = audioSeconds > 0 ? Math.ceil(audioSeconds * fps - 1e-6) : 0;
  return Math.max(1, bySeconds, byAudio);
}

/** Segundos a partir dos quadros (a leitura do relógio). */
export const secondsOf = (frames: number, fps = PROJECT_FPS) => +(frames / fps).toFixed(6);

/** Duração de UMA cena — a regra que a montagem, as legendas e os capítulos usam. */
export async function sceneTiming(ffprobe: string, scene: Scene, sceneDir: string): Promise<SceneTiming> {
  const audio = narrationAudio(sceneDir);
  const audioSeconds = audio ? await ff.duration(ffprobe, audio) : 0;
  const fromVideo = fs.existsSync(path.join(sceneDir, 'audio', '.from-video'));
  let st: fs.Stats | undefined;
  try { if (audio) st = fs.statSync(audio); } catch { /* arquivo sumiu */ }
  const fp = { audio, audioSeconds, fromVideo, mtimeMs: st?.mtimeMs, bytes: st?.size };
  const timing = (raw: number, source: SceneTiming['source'], guardAudio = false): SceneTiming => {
    /* a duração manual manda; a guarda de áudio só vale quando a cena é definida pelo áudio */
    const frames = framesOf(raw, guardAudio ? audioSeconds : 0);
    return { frames, seconds: secondsOf(frames), source, ...fp };
  };
  /* duração manual (ex.: remix = duração do plano do original) manda, MAS nunca corta a fala: se a última palavra
     termina depois, a cena vai até ela (+ 0,2 s, sem passar do áudio). Antes o remix cortava o fim das falas. */
  if (scene.manualDuration && scene.durationSec) {
    let sec = guardsSpeech(scene, fromVideo) ? manualSeconds(scene.durationSec, sceneDir, audioSeconds) : scene.durationSec;
    /* fala DENTRO do clipe sem narração gravada (remix H3 pelo Wan2GP: sem audio/narration.wav) — a guarda acima não via
       fala nenhuma e a cena ficava no tempo do plano original (knockout: clipe de 6,7 s entrando com 5,8 s, frase decepada).
       Vale o fim da última fala do clipe (+0,3 s), sem passar do clipe. */
    const clipF = path.join(sceneDir, 'clips', 'clip.mp4');
    if ((scene.keepSpeech ?? true) && !audio && String(scene.narration ?? '').trim() && fs.existsSync(clipF)) {
      const sp = await clipSpeechEnd(ffprobe, clipF);
      if (sp && sp.end + SPEECH_TAIL_CLIP > sec + 0.05) sec = Math.min(sp.dur, Math.max(sec, sp.end + SPEECH_TAIL_CLIP));
    }
    /* remix: teto da cena (o plano já tem a fala estimada + 0,3 s) — o som de fundo do clipe Guru/H3 parecia fala e a cena
       ia até o fim do clipe de 6–10 s (parte 1 com 293 s para um original de 166 s) */
    if (Number(scene.speechMax) > 0 && sec > Number(scene.speechMax)) sec = Number(scene.speechMax);
    /* ...mas PALAVRA transcrita (words.json do Whisper) é fala de verdade, não ruído: o teto não corta a fala (drama 1 min:
       "Quem tá falando?" às 3,78–4,20 s num plano de 3,43 s sumia; "Atende, Helena" saía decepada no fim) */
    const wEnd = wordsEnd(sceneDir);
    if ((scene.keepSpeech ?? true) && wEnd > 0 && wEnd + SPEECH_TAIL > sec + 0.05) sec = Math.min(audioSeconds > 0 ? Math.max(audioSeconds, sec) : wEnd + SPEECH_TAIL, wEnd + SPEECH_TAIL);
    return timing(sec, 'manual');
  }
  /* áudio extraído do próprio clipe H3: a cena dura o clipe inteiro (sem a folga de 0,15 s) */
  if (audioSeconds > 0.2 && fromVideo) {
    /* a fala extraída do clipe pode ter sido cortada na duração planejada (8 s de um clipe de 10 s): vale o fim da fala NO CLIPE */
    const clipF = path.join(sceneDir, 'clips', 'clip.mp4');
    const sp = fs.existsSync(clipF) ? await clipSpeechEnd(ffprobe, clipF) : undefined;
    const sec = sp ? Math.max(audioSeconds, Math.min(sp.dur, sp.end + SPEECH_TAIL_CLIP)) : audioSeconds;
    return timing(sec, 'video-audio', true);
  }
  if (audioSeconds > 0.2) return timing(fromVideo ? audioSeconds : audioSeconds + 0.15, fromVideo ? 'video-audio' : 'audio', fromVideo);
  /* FALA DENTRO DO CLIPE (Guru/H3 com áudio, sem narração gravada): o clipe tem 10 s e a cena foi planejada com 7–8 s —
     a montagem cortava a fala no meio. A cena vai até o fim da ÚLTIMA fala do clipe (+0,3 s), nunca menos que o planejado
     e nunca além do clipe. */
  const planned = scene.durationSec ?? 4;
  const clip = path.join(sceneDir, 'clips', 'clip.mp4');
  if (String(scene.narration ?? '').trim() && fs.existsSync(clip)) {
    const sp = await clipSpeechEnd(ffprobe, clip);
    if (sp && sp.end + SPEECH_TAIL_CLIP > planned + 0.05) return timing(Math.min(sp.dur, Math.max(planned, sp.end + SPEECH_TAIL_CLIP)), 'clip-speech');
  }
  return timing(planned, 'planned');
}

const SPEECH_TAIL_CLIP = 0.3;
/** fim da última fala/som do clipe (silencedetect), guardado ao lado do clipe ({clip}.fala.json) pelo tamanho+data */
export async function clipSpeechEnd(ffprobe: string, clip: string): Promise<{ end: number; dur: number } | undefined> {
  let st: fs.Stats; try { st = fs.statSync(clip); } catch { return undefined; }
  const memo = clip + '.fala.json';
  try { const j = JSON.parse(fs.readFileSync(memo, 'utf8')); if (j.mtimeMs === st.mtimeMs && j.size === st.size) return j.end > 0 ? { end: j.end, dur: j.dur } : undefined; } catch { /* mede */ }
  const ffmpeg = path.join(path.dirname(ffprobe), path.basename(ffprobe).replace(/ffprobe/i, 'ffmpeg'));
  let end = 0, dur = 0;
  try {
    dur = await ff.duration(ffprobe, clip);
    if (dur > 0 && await ff.hasAudioStream(ffprobe, clip)) {
      const r = await ff.run(fs.existsSync(ffmpeg) ? ffmpeg : 'ffmpeg', ['-hide_banner', '-i', clip, '-vn', '-af', 'silencedetect=noise=-38dB:d=0.35', '-f', 'null', '-']);
      end = speechEndFromSilence(r.stderr, dur);
    }
  } catch { return undefined; }
  try { fs.writeFileSync(memo, JSON.stringify({ mtimeMs: st.mtimeMs, size: st.size, end, dur })); } catch { /* sem cache */ }
  return end > 0 ? { end, dur } : undefined;
}
/** silencedetect → fim do último som: silêncio aberto até o fim do arquivo começa onde a fala acaba. Função pura. */
export function speechEndFromSilence(log: string, dur: number): number {
  const starts = [...log.matchAll(/silence_start:\s*(-?[\d.]+)/g)].map((m) => Number(m[1]));
  const ends = [...log.matchAll(/silence_end:\s*(-?[\d.]+)/g)].map((m) => Number(m[1]));
  if (!starts.length) return dur;
  const last = starts[starts.length - 1]!;
  /* o último silêncio não fechou (vai até o fim) ou fechou colado no fim: a fala acaba onde ele começa */
  const closed = ends.length >= starts.length ? ends[ends.length - 1]! : undefined;
  if (closed === undefined || closed >= dur - 0.15) return Math.max(0, last);
  return dur;
}

/** Atalho: só a duração (para sfx/exportação, que não precisam do resto). */
export async function sceneSeconds(ffprobe: string, scene: Scene, sceneDir: string): Promise<number> {
  return (await sceneTiming(ffprobe, scene, sceneDir)).seconds;
}

/** Calcula a timeline inteira (uma leitura de ffprobe por cena) e grava out/timeline.json. */
export async function projectTimeline(settings: Pick<Settings, 'ffprobe'>, projectDir: string, project: Project, opts: { write?: boolean } = {}): Promise<Timeline> {
  const scenes: TimelineScene[] = [];
  let acc = 0;
  for (const s of project.scenes) {
    const timing = await sceneTiming(settings.ffprobe, s, path.join(projectDir, 'scenes', s.id));
    scenes.push({
      id: s.id, index: s.index, title: s.title ?? `Cena ${s.index}`,
      start: secondsOf(acc), seconds: secondsOf(timing.frames), frames: timing.frames,
      source: timing.source, fromVideo: timing.fromVideo,
      audio: timing.audio ? path.basename(timing.audio) : undefined,
      audioSeconds: round(timing.audioSeconds),
      audioMtimeMs: timing.mtimeMs, audioBytes: timing.bytes,
    });
    acc += timing.frames;
  }
  const timeline: Timeline = { version: 2, fps: PROJECT_FPS, builtAt: new Date().toISOString(), total: secondsOf(acc), scenes };
  if (opts.write !== false) writeTimeline(projectDir, timeline);
  return timeline;
}

export function writeTimeline(projectDir: string, timeline: Timeline): string {
  const file = timelinePath(projectDir);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(timeline, null, 1));
  return file;
}

export function readTimeline(projectDir: string): Timeline | undefined {
  try {
    const t = JSON.parse(fs.readFileSync(timelinePath(projectDir), 'utf8')) as Timeline;
    return t && t.version === 2 && Array.isArray(t.scenes) ? t : undefined;
  } catch { return undefined; }
}

/** Inícios de cada cena (o que a legenda, os capítulos e a thumb leem). */
export function sceneStarts(t: Timeline): number[] { return t.scenes.map((s) => s.start); }

/** A timeline gravada ainda descreve o projeto (mesmas cenas e mesmo áudio)? */
function timelineFresh(projectDir: string, project: Project, t: Timeline | undefined): t is Timeline {
  if (!t || t.fps !== PROJECT_FPS || t.scenes.length !== project.scenes.length) return false;
  for (let i = 0; i < t.scenes.length; i++) {
    const ts = t.scenes[i]!, s = project.scenes[i]!;
    if (ts.id !== s.id) return false;
    /* título mudou (capítulos, publish kit e thumbnail leem daqui) */
    if (ts.title !== (s.title ?? `Cena ${s.index}`)) return false;
    /* a duração tem que ser exatamente um número inteiro de quadros */
    if (!Number.isInteger(ts.frames) || ts.frames < 1 || Math.abs(ts.seconds - secondsOf(ts.frames)) > 1e-6) return false;
    const dir = path.join(projectDir, 'scenes', s.id);
    const audio = narrationAudio(dir);
    const fromVideo = fs.existsSync(path.join(dir, 'audio', '.from-video'));
    if ((ts.audio ?? '') !== (audio ? path.basename(audio) : '')) return false;
    if (ts.fromVideo !== fromVideo) return false;
    if (s.manualDuration && s.durationSec && ts.frames !== framesOf(guardsSpeech(s, fromVideo) ? manualSeconds(s.durationSec, dir, ts.audioSeconds) : s.durationSec)) return false;
    /* cena sem áudio definida por duração (plano): a duração editada também invalida */
    /* fala dentro do clipe: a duração vem do clipe (pode ter sido refeito) — recalcula (a medida fica guardada ao lado do clipe) */
    if (ts.source === 'clip-speech') return false;
    if (!audio && s.durationSec && ts.source === 'planned' && Math.abs(ts.seconds - s.durationSec) > 0.02) return false;
    if (audio) {
      try {
        const st = fs.statSync(audio);
        if (ts.audioMtimeMs !== undefined && st.mtimeMs !== ts.audioMtimeMs) return false;
        if (ts.audioBytes !== undefined && st.size !== ts.audioBytes) return false;
      } catch { return false; }
    } else if (ts.audio) return false;
  }
  return true;
}

/** Lê a timeline gravada se ela ainda vale; senão calcula de novo (e grava). */
export async function ensureTimeline(settings: Pick<Settings, 'ffprobe'>, projectDir: string, project: Project): Promise<Timeline> {
  const saved = readTimeline(projectDir);
  if (timelineFresh(projectDir, project, saved)) return saved;
  return projectTimeline(settings, projectDir, project);
}

/**
 * Monta o STEM de narração concatenado: a mesma narração que entra no vídeo, no tempo
 * do vídeo (silêncio onde a cena não fala). É sobre ele que o Whisper roda — o tempo
 * nasce no arquivo que vai ao ar, não no arquivo isolado de cada cena.
 */
export async function buildNarrationStem(settings: Pick<Settings, 'ffmpeg'>, projectDir: string, project: Project, timeline: Timeline, signal?: AbortSignal): Promise<string> {
  const out = path.join(projectDir, 'out', 'narration.stem.wav');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const args: string[] = ['-y'];
  const chains: string[] = [];
  timeline.scenes.forEach((ts, i) => {
    const scene = project.scenes.find((s) => s.id === ts.id);
    const dir = path.join(projectDir, 'scenes', ts.id);
    const audio = narrationAudio(dir);
    const trim = scene?.trimStart && scene.trimStart > 0 ? scene.trimStart : 0;
    const dur = Math.max(0.05, ts.seconds).toFixed(6);
    if (audio) args.push(...(trim > 0 ? ['-ss', trim.toFixed(3)] : []), '-i', audio);
    else args.push('-f', 'lavfi', '-t', dur, '-i', 'anullsrc=r=48000:cl=stereo');
    chains.push(`[${i}:a]aformat=sample_rates=48000:channel_layouts=stereo,apad,atrim=duration=${dur},asetpts=PTS-STARTPTS[a${i}]`);
  });
  if (!timeline.scenes.length) return out;
  args.push('-filter_complex', `${chains.join(';')};${timeline.scenes.map((_, i) => `[a${i}]`).join('')}concat=n=${timeline.scenes.length}:v=0:a=1[o]`,
    '-map', '[o]', '-c:a', 'pcm_s16le', out);
  await ff.run(settings.ffmpeg, args, signal);
  return out;
}
