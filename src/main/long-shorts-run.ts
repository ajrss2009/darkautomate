import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Binding, Project, Settings } from '../shared/types';
import { attachmentPath, transcriptsDir } from './attachments';
import { llmJson } from './editor';
import * as ff from './ffmpeg';
import { cameraPath, cropXExpr, momentsPrompt, normalizeMoments, sentencesOf, shortCaptions, shortsCount, type Moment, type Word } from './long-shorts';
import { readWords, transcribe } from './whisper';
import { ensureWhisper } from './whisper-install';

export interface ShortsCtx {
  settings: Settings; project: Project; projectDir: string; outDir: string; toolsDir: string;
  textChain: Binding[]; signal: AbortSignal; log: (l: string) => void;
}

/** Vídeo de origem: o anexo de vídeo do projeto (link baixado ou arquivo) ou o vídeo de referência. */
export function shortsSource(p: Project, projectDir: string): { file: string; wordsFile: string } | undefined {
  const att = (p.attachments ?? []).find((a) => a.kind === 'video');
  if (att) {
    const file = attachmentPath(projectDir, att);
    return { file, wordsFile: path.join(transcriptsDir(projectDir), `${path.basename(att.file).replace(/\.[^.]+$/, '')}.words.json`) };
  }
  if (p.refVideo?.file) return { file: p.refVideo.file, wordsFile: path.join(projectDir, 'out', 'shorts', 'source.words.json') };
  return undefined;
}

function runPy(python: string, args: string[], signal: AbortSignal): Promise<{ code: number; err: string }> {
  return new Promise((resolve) => {
    let err = '';
    const p = spawn(python, args, { windowsHide: true, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    p.stderr.on('data', (d: Buffer) => { err = (err + d.toString('utf8')).slice(-2000); });
    const kill = () => { try { p.kill(); } catch { /* já saiu */ } };
    signal.addEventListener('abort', kill, { once: true });
    p.on('error', (e) => { signal.removeEventListener('abort', kill); resolve({ code: -1, err: e.message }); });
    p.on('close', (code) => { signal.removeEventListener('abort', kill); resolve({ code: code ?? -1, err }); });
  });
}

let opencvTried = false;
/** Rostos no trecho (face_track.py + OpenCV; instala o opencv-python-headless uma vez). Sem OpenCV: [] (centro). */
export async function trackFaces(c: Pick<ShortsCtx, 'settings' | 'toolsDir' | 'signal' | 'log'>, src: string, m: Moment, out: string): Promise<{ points: Array<{ t: number; cx: number }>; width?: number; height?: number }> {
  const script = path.join(c.toolsDir, 'face_track.py');
  if (!fs.existsSync(script)) { c.log('shorts: face_track.py ausente — enquadramento no centro'); return { points: [] }; }
  const python = c.settings.whisper?.python || 'python';
  const args = [script, src, m.start.toFixed(2), m.end.toFixed(2), out, '3'];
  let r = await runPy(python, args, c.signal);
  if (r.code === 3 && !opencvTried) {
    opencvTried = true;
    c.log('shorts: instalando o OpenCV 4 (opencv-python-headless) para seguir o rosto…');
    const inst = await runPy(python, ['-m', 'pip', 'install', '--quiet', 'opencv-python-headless>=4.8,<5'], c.signal);
    if (inst.code === 0) r = await runPy(python, args, c.signal);
    else c.log(`shorts: OpenCV não instalou (${inst.err.slice(-160)}) — enquadramento no centro`);
  }
  if (r.code !== 0) { if (r.code !== 3) c.log(`shorts: rastreio de rosto falhou (${r.err.slice(-160)}) — centro`); return { points: [] }; }
  try { return JSON.parse(fs.readFileSync(out, 'utf8')) as { points: Array<{ t: number; cx: number }>; width: number; height: number }; } catch { return { points: [] }; }
}

async function videoSize(c: ShortsCtx, file: string): Promise<{ w: number; h: number }> {
  try {
    const r = await ff.run(c.settings.ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=s=x:p=0', file], c.signal);
    const m = /(\d+)x(\d+)/.exec(r.stdout);
    if (m) return { w: Number(m[1]), h: Number(m[2]) };
  } catch { /* abaixo */ }
  return { w: 1920, h: 1080 };
}

/**
 * Executor da skill: N shorts 9:16 (10–30 s) dos momentos de maior impacto, seguindo o rosto, com legenda grande.
 * Retoma: momentos ficam em out/shorts/moments.json e shorts já renderizados não são refeitos.
 */
export async function longToShorts(c: ShortsCtx): Promise<{ files: string[]; final: string }> {
  const source = shortsSource(c.project, c.projectDir);
  if (!source || !fs.existsSync(source.file)) throw new Error('shorts: nenhum vídeo de origem — cole o link na ideia/"Vídeo de referência" ou anexe o vídeo longo');
  const dir = path.join(c.outDir, 'shorts');
  fs.mkdirSync(dir, { recursive: true });
  const total = await ff.duration(c.settings.ffprobe, source.file);
  /* fala com tempos (o anexo já foi transcrito antes da rota; o vídeo de referência transcreve aqui) */
  let words = readWords(source.wordsFile)?.words as Word[] | undefined;
  if (!words?.length) {
    const script = path.join(c.toolsDir, 'whisper_words.py');
    let cfg = c.settings.whisper ?? { python: 'python', model: 'small', device: 'auto' };
    c.log('shorts: transcrevendo o vídeo (Whisper)…');
    try { await transcribe(cfg, script, source.file, source.wordsFile, undefined, c.signal); }
    catch (e) {
      if (cfg.autoInstall === false) throw e;
      const inst = await ensureWhisper(c.settings, { log: c.log, signal: c.signal });
      cfg = { ...cfg, python: inst.python, device: 'cpu' };
      await transcribe(cfg, script, source.file, source.wordsFile, undefined, c.signal);
    }
    words = readWords(source.wordsFile)?.words as Word[] | undefined;
  }
  const sents = sentencesOf(words ?? []);
  const n = shortsCount(c.project.clipCount, c.project.idea);
  /* momentos: guardados (retomar não chama a IA de novo) */
  const mf = path.join(dir, 'moments.json');
  let moments: Moment[] = [];
  try { const j = JSON.parse(fs.readFileSync(mf, 'utf8')) as { n: number; moments: Moment[] }; if (j.n === n && j.moments.length) moments = j.moments; } catch { /* escolhe agora */ }
  if (!moments.length) {
    let raw: unknown = [];
    if (sents.length) {
      try {
        c.log(`shorts: escolhendo os ${n} momentos de maior impacto em ${Math.round(total / 60)} min de vídeo…`);
        raw = (await llmJson(c.textChain, c.settings, c.outDir, momentsPrompt(sents, n, { language: c.project.language, title: c.project.name, note: c.project.idea.replace(/https?:\/\/\S+/g, '').trim().slice(0, 400) || undefined }), c.signal, c.log)).json;
      } catch (e) { c.log(`shorts: IA indisponível (${(e as Error).message.slice(0, 140)}) — escolha automática pela fala`); }
    }
    moments = normalizeMoments(raw, sents, n, total);
    if (!moments.length) throw new Error('shorts: o vídeo é curto demais para cortes de 10 s');
    fs.writeFileSync(mf, JSON.stringify({ n, moments }, null, 2));
  }
  c.log(`shorts: ${moments.map((m, i) => `#${i + 1} ${m.start.toFixed(1)}–${m.end.toFixed(1)} s${m.title ? ` "${m.title}"` : ''}`).join(' · ')}`);
  const size = await videoSize(c, source.file);
  const vertical = size.h > size.w;
  const cropW = Math.min(size.w, Math.round((size.h * 9) / 16 / 2) * 2);
  const files: string[] = [];
  for (const [i, m] of moments.entries()) {
    if (c.signal.aborted) throw new Error('cancelado');
    const out = path.join(dir, `short-${String(i + 1).padStart(2, '0')}.mp4`);
    if (fs.existsSync(out) && fs.statSync(out).size > 10_000) { files.push(out); continue; }   // já feito (retomada)
    const len = m.end - m.start;
    let xExpr = String(Math.round((size.w - cropW) / 2));
    if (!vertical) {
      const tr = await trackFaces(c, source.file, m, path.join(dir, `short-${String(i + 1).padStart(2, '0')}.faces.json`));
      if (tr.points.length) xExpr = cropXExpr(cameraPath(tr.points, len), size.w, cropW);
      c.log(`shorts #${i + 1}: ${tr.points.length ? `seguindo o rosto (${tr.points.length} pontos)` : 'sem rosto detectado — centro do quadro'}`);
    }
    const ass = path.join(dir, `short-${String(i + 1).padStart(2, '0')}.ass`);
    fs.writeFileSync(ass, shortCaptions(words ?? [], m.start, m.end, { hook: m.hook }), 'utf8');
    const vf = [vertical ? 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920' : `crop=${cropW}:${size.h}:x='${xExpr}':y=0,scale=1080:1920`,
      `ass='${ff.filterPath(ass)}'`].join(',');
    await ff.run(c.settings.ffmpeg, ['-y', '-ss', m.start.toFixed(3), '-t', len.toFixed(3), '-i', source.file, '-vf', vf, '-r', '30',
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-movflags', '+faststart', out], c.signal);
    files.push(out);
    c.log(`shorts #${i + 1}/${moments.length}: ${path.basename(out)} (${len.toFixed(1)} s)`);
  }
  /* títulos/ganchos para publicar */
  fs.writeFileSync(path.join(dir, 'shorts.json'), JSON.stringify(moments.map((m, i) => ({ file: path.basename(files[i] ?? ''), ...m })), null, 2));
  fs.writeFileSync(path.join(dir, 'shorts.md'), moments.map((m, i) => `## Short ${i + 1} — ${m.title ?? m.hook ?? ''}\n- trecho: ${m.start.toFixed(1)}–${m.end.toFixed(1)} s\n- gancho: ${m.hook ?? ''}\n- por quê: ${m.why ?? ''}\n`).join('\n'), 'utf8');
  /* final.mp4 = o short mais forte (o 1º): o projeto fica "pronto" e o Telegram/biblioteca mostram algo */
  const final = path.join(c.outDir, 'final.mp4');
  if (files[0]) fs.copyFileSync(files[0], final);
  return { files: [final, ...files], final };
}
