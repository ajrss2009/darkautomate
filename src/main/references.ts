import * as fs from 'node:fs';
import * as path from 'node:path';
import type { FxTransition, Project, RefEditRhythm, Settings } from '../shared/types';
import * as ff from './ffmpeg';
import { measurePalette, normalizeStyleRef, styleRequest } from './style-ref';
import { describeImage } from './vision';
import { normalizePalette } from './channel-setup';
import { transcribe } from './whisper';

const TEXT_EXT = /\.(txt|md|markdown|srt|vtt|json|csv|html?)$/i;
const MEDIA_EXT = /\.(mp4|mov|mkv|webm|avi|m4v|mp3|wav|m4a|ogg|flac|aac)$/i;
const VIDEO_EXT = /\.(mp4|mov|mkv|webm|avi|m4v|gif)$/i;

/** Remove numeração e tempos de SRT/VTT, deixando só o texto falado. */
export function subtitleToText(raw: string): string {
  return raw.replace(/\r/g, '').split('\n')
    .filter((l) => !/^\d+$/.test(l.trim()) && !/-->/.test(l) && !/^WEBVTT/i.test(l.trim()) && !/^(NOTE|STYLE|REGION)\b/.test(l.trim()))
    .map((l) => l.replace(/<[^>]+>/g, '').trim()).filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
}

export interface RefInput { scriptFile?: string; videoFile?: string }

/**
 * Copia os arquivos de referência para <projeto>/reference/, extrai o texto do roteiro
 * (ou transcreve com Whisper, se for áudio/vídeo) e tira quadros-chave do vídeo de referência.
 * Falhas não impedem a criação do projeto: ficam registradas em `note`.
 */
export async function prepareReferences(s: Settings, p: Project, projectDir: string, input: RefInput, toolsDir: string, signal: AbortSignal): Promise<Project> {
  const dir = path.join(projectDir, 'reference');
  if (input.scriptFile) {
    const src = input.scriptFile;
    if (!fs.existsSync(src)) throw new Error(`roteiro de referência não encontrado: ${src}`);
    fs.mkdirSync(dir, { recursive: true });
    const copy = path.join(dir, 'script-ref' + path.extname(src).toLowerCase());
    fs.copyFileSync(src, copy);
    const textFile = path.join(dir, 'script-ref.txt');
    p.refScript = { file: copy };
    try {
      if (TEXT_EXT.test(src)) {
        const raw = fs.readFileSync(src, 'utf8');
        fs.writeFileSync(textFile, /\.(srt|vtt)$/i.test(src) ? subtitleToText(raw) : raw);
        p.refScript.textFile = textFile;
      } else if (MEDIA_EXT.test(src)) {
        if (!s.whisper?.python) throw new Error('Whisper não configurado (Configurações → Whisper)');
        const wav = path.join(dir, 'script-ref.wav');
        await ff.run(s.ffmpeg, ['-y', '-i', src, '-vn', '-ac', '1', '-ar', '16000', wav], signal);
        const w = await transcribe(s.whisper, path.join(toolsDir, 'whisper_words.py'), wav, path.join(dir, 'script-ref.words.json'), p.language, signal);
        fs.writeFileSync(textFile, w.text || w.words.map((x) => x.w).join(' '));
        p.refScript.textFile = textFile; p.refScript.transcribed = true;
      } else {
        p.refScript.note = 'formato não lido automaticamente; use .txt, .md, .srt, .vtt ou um áudio/vídeo para transcrever';
      }
    } catch (e) { p.refScript.note = (e as Error).message; }
  }
  if (input.videoFile) {
    const src = input.videoFile;
    if (!fs.existsSync(src)) throw new Error(`vídeo de referência não encontrado: ${src}`);
    if (!VIDEO_EXT.test(src)) throw new Error('vídeo de referência: use mp4, mov, mkv, webm, avi, m4v ou gif');
    fs.mkdirSync(path.join(dir, 'frames'), { recursive: true });
    const copy = path.join(dir, 'video-ref' + path.extname(src).toLowerCase());
    fs.copyFileSync(src, copy);
    p.refVideo = { file: copy, frames: [] };
    try {
      const d = await ff.duration(s.ffprobe, copy);
      p.refVideo.durationSec = d || undefined;
      const n = 8;
      for (let i = 0; i < n; i++) {
        const t = d > 0 ? (d * (i + 0.5)) / n : i;
        const out = path.join(dir, 'frames', `f${String(i + 1).padStart(2, '0')}.jpg`);
        try { await ff.run(s.ffmpeg, ['-y', '-ss', t.toFixed(2), '-i', copy, '-frames:v', '1', '-vf', 'scale=640:-2', '-q:v', '3', out], signal); if (fs.existsSync(out)) p.refVideo.frames.push(out); }
        catch { if (d <= 0) break; }
      }
      if (!p.refVideo.frames.length) p.refVideo.note = 'não foi possível extrair quadros (ffmpeg)';
      /* RITMO DA EDIÇÃO: cortes e fades do vídeo de referência viram o ritmo do plano de cenas e as transições da montagem */
      try { const r = await measureEditRhythm(s.ffmpeg, copy, d, dir, signal); if (r) p.refVideo.edit = r; } catch (e) { if (signal.aborted) throw e; }
      /* A APARÊNCIA DO VÍDEO VIRA O ESTILO DO PROJETO: paleta medida nos quadros + descrição
         (visão local, se houver). Sem isso o vídeo só era citado no prompt e o modelo de
         imagem nunca via a aparência dele. Um estilo escolhido à mão pelo usuário vence. */
      if (p.refVideo.frames.length && !p.styleRef) {
        const frame = p.refVideo.frames[Math.floor(p.refVideo.frames.length / 2)]!;
        const measured = await measurePalette(s.ffmpeg, frame);
        let raw: Record<string, unknown> | undefined;
        let by = 'vídeo de referência (paleta medida)';
        try {
          const ollama = s.providers.find((x) => /ollama/i.test(x.id))?.baseUrl?.replace(/\/v1\/?$/, '');
          const timeout = new Promise<undefined>((r) => { const t = setTimeout(() => r(undefined), 12_000); t.unref?.(); });
          const txt = await Promise.race([describeImage(frame, styleRequest(path.basename(frame), measured), ollama).catch(() => undefined), timeout]);
          if (txt) { const a = txt.indexOf('{'), b = txt.lastIndexOf('}'); if (a >= 0 && b > a) { try { raw = JSON.parse(txt.slice(a, b + 1)) as Record<string, unknown>; by = 'vídeo de referência (visão local)'; } catch { /* fica a paleta */ } } }
        } catch { /* sem visão: fica a paleta */ }
        let style: Project['styleRef'] | undefined;
        if (raw) { try { style = normalizeStyleRef(raw, measured, frame, by); } catch { /* JSON sem stylePrompt */ } }
        if (!style) {
          style = {
            file: frame, palette: measured.slice(0, 6), by, at: new Date().toISOString(),
            stylePrompt: `Cinematic look inspired by the reference video: color palette ${measured.join(', ') || 'measured from its frames'}. Match its contrast, lighting, framing and color treatment; keep one consistent look across every scene; no text, logos or characters from the reference.`,
          };
        }
        p.styleRef = style;
        /* a imagem de referência do estilo vai junto (assets/user) e a paleta vira a do vídeo */
        try {
          const ud = path.join(projectDir, 'assets', 'user');
          fs.mkdirSync(ud, { recursive: true });
          const rel = `style-reference${path.extname(style.file ?? frame).toLowerCase() || '.jpg'}`;
          fs.copyFileSync(style.file ?? frame, path.join(ud, rel));
          p.styleRef = { ...style, file: path.join(ud, rel) };
          p.attachments = [...(p.attachments ?? []), { file: rel, kind: 'image', use: 'reference', note: `Imagem de referência do ESTILO (extraída do vídeo de referência: ${p.styleRef.stylePrompt.slice(0, 180)})` }];
        } catch { /* sem cópia: o quadro extraído ainda serve */ }
        if (p.styleRef.palette?.length && !p.palette?.video) {
          const pv = normalizePalette({ extra: p.styleRef.palette } as never) ?? normalizePalette(p.styleRef.palette as never);
          if (pv) p.palette = { ...(p.palette ?? {}), video: pv };
        }
      }
    } catch (e) { p.refVideo.note = (e as Error).message; }
  }
  return p;
}

/** Tempos (s) dos cortes no arquivo do filtro metadata=print (linhas "frame:N pts:… pts_time:X"). Função pura. */
export function parseCutTimes(txt: string): number[] {
  const out: number[] = [];
  for (const m of txt.matchAll(/pts_time:([\d.]+)/g)) { const v = Number(m[1]); if (Number.isFinite(v) && (!out.length || v - out[out.length - 1]! > 0.2)) out.push(v); }
  return out;
}
/** Quantos trechos pretos (fade para o preto) o blackdetect achou. Função pura. */
export const countBlacks = (stderr: string): number => (stderr.match(/black_start:/g) ?? []).length;

/** Ritmo a partir dos cortes: plano médio, cortes por minuto e a transição que imita a referência. Função pura. */
export function editRhythm(cutTimes: number[], durationSec: number, blacks: number): RefEditRhythm | undefined {
  if (!(durationSec > 0)) return undefined;
  const cuts = cutTimes.length;
  const shotSec = Math.round((durationSec / (cuts + 1)) * 10) / 10;
  const cutsPerMin = Math.round((cuts / durationSec) * 60 * 10) / 10;
  /* muitos pretos entre planos = fade para o preto; planos longos sem preto = fusão suave; o resto = corte seco */
  const transition: FxTransition = blacks >= 2 && blacks >= (cuts + 1) * 0.2 ? 'fadeblack' : shotSec >= 6 && cuts > 0 ? 'fade' : 'none';
  /* tempos dos cortes e duração de CADA plano: o remix usa uma cena por plano, com a mesma duração (mesmo ritmo) */
  const times = [...cutTimes].filter((t) => t > 0.2 && t < durationSec - 0.2).sort((a, b) => a - b).map((t) => Math.round(t * 100) / 100);
  const edges = [0, ...times, Math.round(durationSec * 100) / 100];
  const shots = edges.slice(1).map((t, i) => Math.round((t - edges[i]!) * 100) / 100).filter((d) => d > 0);
  return { cuts, shotSec, cutsPerMin, fades: blacks, transition, times, shots };
}

/** Projeto medido antes dos tempos de corte: recalcula pelo cuts.txt guardado (sem medir de novo). */
export function ensureCutTimes(p: Pick<Project, 'refVideo'>): boolean {
  const r = p.refVideo;
  if (!r?.file || !r.edit || r.edit.shots?.length || !(Number(r.durationSec) > 0)) return false;
  const meta = path.join(path.dirname(r.file), 'cuts.txt');
  if (!fs.existsSync(meta)) return false;
  const e = editRhythm(parseCutTimes(fs.readFileSync(meta, 'utf8')), Number(r.durationSec), r.edit.fades);
  if (!e?.shots?.length) return false;
  r.edit = { ...r.edit, times: e.times, shots: e.shots };
  return true;
}

/** Mede o ritmo com o ffmpeg: scene detection (corte > 0,1 — com 0,3 o filme escuro e chuvoso perdia 7 de 9 cortes nos primeiros 24 s) + blackdetect, numa passada. */
export async function measureEditRhythm(ffmpeg: string, file: string, durationSec: number, dir: string, signal: AbortSignal): Promise<RefEditRhythm | undefined> {
  if (!(durationSec > 0)) return undefined;
  const meta = path.join(dir, 'cuts.txt');
  fs.rmSync(meta, { force: true });
  const metaArg = meta.replace(/\\/g, '/').replace(/:/g, '\\:');
  const { stderr } = await ff.run(ffmpeg, ['-hide_banner', '-nostats', '-i', file, '-an', '-vf',
    `blackdetect=d=0.08:pix_th=0.10,select='gt(scene,0.1)',metadata=print:file='${metaArg}'`, '-f', 'null', '-'], signal);
  const txt = fs.existsSync(meta) ? fs.readFileSync(meta, 'utf8') : '';
  return editRhythm(parseCutTimes(txt), durationSec, countBlacks(stderr));
}

/** Parâmetros da montagem com o ritmo da referência: a transição dela vence o padrão da rota (a cena que define a sua continua valendo). */
export function editParamsFromRef(p: Pick<Project, 'refVideo'>, params: Record<string, unknown>): Record<string, unknown> {
  const e = p.refVideo?.edit;
  if (!e) return params;
  return { ...params, defaultTransition: e.transition, transitionSec: e.transition === 'none' ? 0 : Math.min(1, Math.max(0.3, e.shotSec / 8)) };
}

/** Texto do ritmo para as etapas que planejam/geram cenas. Função pura. */
export function rhythmText(e: RefEditRhythm | undefined, sameRhythm = false): string {
  if (!e) return '';
  const list = e.shots?.length ? ` Duração de CADA plano do original, na ordem: ${e.shots.map((x) => x.toFixed(1)).join(' · ')} s (cortes em ${(e.times ?? []).map((x) => x.toFixed(1)).join(', ')} s).` : '';
  if (sameRhythm && e.shots?.length) return `RITMO DO ORIGINAL (medido) — MESMO RITMO OBRIGATÓRIO: ${e.shots.length} cortes medidos, ${e.transition === 'none' ? 'cortes secos' : 'transições suaves'}.${list.length > 1500 ? '' : list} No plano de cenas o app entrega a lista de PLANOS-ALVO (cortes < 2 s já juntados, > 10 s já divididos): uma cena por plano-alvo, com a mesma duração; a soma fecha a duração do original.`;
  const tr = e.transition === 'none' ? 'cortes secos' : e.transition === 'fadeblack' ? 'fades para o preto entre os planos' : 'fusões suaves entre os planos';
  return `RITMO DE EDIÇÃO DO VÍDEO DE REFERÊNCIA (medido): ${e.cuts} cortes, plano médio de ≈ ${e.shotSec} s (${e.cutsPerMin} cortes/min), ${tr}. Planeje cenas/planos com essa duração média (cenas longas viram vários planos) e o mesmo tipo de transição.${list}`;
}
