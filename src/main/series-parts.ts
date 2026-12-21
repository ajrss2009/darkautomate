/**
 * SÉRIE EM PARTES (quadrinho → vídeo viral): a mesma história gerada UMA vez, na vertical, e entregue como
 *  - partes de 1 a 3 min para TikTok/Reels (out/partes/parte-N.mp4), cada uma com "PARTE N" no começo e
 *    "CONTINUA NA PARTE N+1" no fim (o corte cai depois de uma cena intensa: o gancho);
 *  - um compilado horizontal 16:9 para o YouTube (out/partes/compilado-youtube.mp4): a história inteira em pé
 *    sobre o próprio vídeo desfocado, com o título de cada parte na virada e os capítulos em capitulos-youtube.txt.
 * Nada é gerado de novo: os cortes saem do final.mp4 pela timeline da montagem.
 * O plano de cenas pode marcar "part" em cada cena; sem isso o app divide pelo tempo, no gancho mais forte.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as ff from './ffmpeg';
import type { Scene } from '../shared/types';
import { sceneIntensity } from './music-brief';

export const PART_MIN_SEC = 60;
export const PART_MAX_SEC = 180;
export interface PartCut { part: number; from: number; to: number; scenes: string[] }
export interface PartPlan { parts: PartCut[]; source: 'plan' | 'auto'; warnings: string[] }
type TL = { scenes: Array<{ id: string; start: number; seconds: number }> };

/** Onde cortar a história em partes (função pura). */
export function partPlan(scenes: Array<Pick<Scene, 'id'> & Partial<Scene> & { part?: number }>, timeline: TL, opts: { maxParts?: number; maxSec?: number; minSec?: number } = {}): PartPlan {
  const maxParts = Math.max(1, opts.maxParts ?? 3), maxSec = opts.maxSec ?? PART_MAX_SEC, minSec = opts.minSec ?? PART_MIN_SEC;
  const byId = new Map(scenes.map((s) => [s.id, s]));
  const rows = timeline.scenes.filter((t) => byId.has(t.id)).map((t) => ({ ...t, end: t.start + t.seconds, s: byId.get(t.id)! }));
  const warnings: string[] = [];
  if (!rows.length) return { parts: [], source: 'auto', warnings: ['timeline vazia'] };
  const total = rows[rows.length - 1]!.end;
  const group = (cuts: number[]): PartCut[] => {
    const out: PartCut[] = []; let k = 0;
    rows.forEach((r, i) => {
      if (i === 0 || cuts.includes(i)) out.push({ part: ++k, from: r.start, to: r.end, scenes: [r.id] });
      else { const p = out[out.length - 1]!; p.to = r.end; p.scenes.push(r.id); }
    });
    return out;
  };
  let parts: PartCut[]; let source: PartPlan['source'];
  /* 1) as partes que o plano de cenas marcou (cena sem marca herda a anterior; só vale se crescer em ordem) */
  let last = 0; const marks = rows.map((r) => { const n = Math.round(Number(r.s.part)); if (n >= 1 && n <= maxParts && n >= last) last = n; return last || 1; });
  const declared = new Set(marks).size >= 2 && rows.some((r) => Number(r.s.part) >= 1);
  if (declared) {
    parts = group(marks.map((m, i) => (i > 0 && m !== marks[i - 1] ? i : -1)).filter((i) => i > 0));
    source = 'plan';
  } else {
    /* 2) pelo tempo: 2 ou 3 partes, cada corte perto da fração ideal e logo depois da cena mais intensa (o gancho) */
    const k = total < 2 * minSec ? 1 : Math.min(maxParts, Math.max(2, Math.ceil(total / maxSec)));
    const cuts: number[] = [];
    for (let j = 1; j < k; j++) {
      const target = (total * j) / k, win = (total / k) * 0.25;
      let best = -1, score = -Infinity;
      for (let i = 1; i < rows.length; i++) {
        if (cuts.length && i <= cuts[cuts.length - 1]!) continue;
        const b = rows[i]!.start, d = Math.abs(b - target);
        if (d > win) continue;
        const sc = sceneIntensity(rows[i - 1]!.s as Scene) * 10 - (d / win) * 10;
        if (sc > score) { score = sc; best = i; }
      }
      if (best < 0) best = rows.findIndex((r, i) => i > (cuts[cuts.length - 1] ?? 0) && r.start >= target);
      if (best > 0) cuts.push(best);
    }
    parts = group(cuts);
    source = 'auto';
  }
  for (const p of parts) {
    const d = p.to - p.from;
    if (d > maxSec + 15) warnings.push(`parte ${p.part} com ${Math.round(d)} s (acima de ${maxSec} s)`);
    if (parts.length > 1 && d < minSec - 15) warnings.push(`parte ${p.part} com só ${Math.round(d)} s`);
  }
  return { parts, source, warnings };
}

const LABEL: Record<string, { part: string; next: string }> = {
  pt: { part: 'PARTE', next: 'CONTINUA NA PARTE' }, en: { part: 'PART', next: 'TO BE CONTINUED — PART' },
  es: { part: 'PARTE', next: 'CONTINÚA EN LA PARTE' }, fr: { part: 'PARTIE', next: 'SUITE DANS LA PARTIE' },
};
export const partLabels = (language?: string) => LABEL[String(language ?? 'pt').slice(0, 2).toLowerCase()] ?? LABEL.pt!;

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** Capítulos do YouTube para o compilado (função pura). */
export const youtubeChapters = (parts: PartCut[], language?: string, offset = 0, label?: string): string =>
  parts.map((p, i) => `${mmss(i === 0 ? 0 : p.from + offset)} ${label ?? partLabels(language).part} ${p.part}`).join('\n');

async function size(ffprobe: string, file: string, signal?: AbortSignal): Promise<{ w: number; h: number }> {
  const r = await ff.run(ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0:s=x', file], signal);
  const [w, h] = r.stdout.trim().split('x').map(Number);
  return { w: w || 1080, h: h || 1920 };
}

const text = (dir: string, name: string, s: string) => { const f = path.join(dir, name); fs.writeFileSync(f, s); return ff.filterPath(f); };

/** Corta o final.mp4 nas partes e grava o compilado horizontal (se o vídeo for vertical). */
export async function buildSeries(o: { ffmpeg: string; ffprobe: string; final: string; outDir: string; parts: PartCut[]; language?: string; offset?: number; signal?: AbortSignal; compilation?: boolean;
  /** episódios: só a compilação (os episódios saem de buildEpisodes) e o rótulo dos capítulos ("EPISÓDIO") */
  skipParts?: boolean; label?: string }): Promise<{ parts: string[]; compilation?: string; chapters?: string }> {
  const dir = path.join(o.outDir, 'partes');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const tmp = path.join(dir, '.txt'); fs.mkdirSync(tmp, { recursive: true });
  const { w, h } = await size(o.ffprobe, o.final, o.signal);
  const L = partLabels(o.language), off = o.offset ?? 0, total = await ff.duration(o.ffprobe, o.final);
  const fs1 = Math.round(Math.min(w, h) * 0.075), fs2 = Math.round(Math.min(w, h) * 0.05);
  const out: string[] = [];
  for (const [i, p] of (o.skipParts ? [] : o.parts).entries()) {
    /* a 1ª parte leva o resumo/clip que a montagem pôs no começo; as outras começam na cena */
    const from = i === 0 ? 0 : p.from + off, to = i === o.parts.length - 1 ? total : p.to + off, dur = Math.max(1, to - from);
    const vf = [
      `drawtext=${ff.fontArg()}textfile='${text(tmp, `p${p.part}.txt`, `${L.part} ${p.part}`)}':expansion=none:fontsize=${fs1}:fontcolor=white:borderw=4:bordercolor=black@0.7:x=(w-text_w)/2:y=h*0.12:enable='lt(t,2.5)'`,
      ...(i < o.parts.length - 1 ? [`drawtext=${ff.fontArg()}textfile='${text(tmp, `n${p.part}.txt`, `${L.next} ${p.part + 1}`)}':expansion=none:fontsize=${fs2}:fontcolor=0xF5C518:borderw=3:bordercolor=black@0.7:x=(w-text_w)/2:y=h*0.80:enable='gte(t,${(dur - 3).toFixed(2)})'`] : []),
      'format=yuv420p',
    ].join(',');
    const file = path.join(dir, `parte-${p.part}.mp4`);
    await ff.run(o.ffmpeg, ['-y', '-ss', from.toFixed(3), '-i', o.final, '-t', dur.toFixed(3), '-vf', vf,
      '-af', `afade=t=in:d=0.15,afade=t=out:st=${Math.max(0, dur - 0.4).toFixed(2)}:d=0.4`,
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', file], o.signal);
    out.push(file);
  }
  let compilation: string | undefined, chapters: string | undefined;
  if (o.compilation !== false && h > w) {
    /* compilado 16:9: o vídeo em pé no centro, o próprio vídeo desfocado no fundo e o título de cada parte na virada */
    const titles = o.parts.slice(1).map((p) => `drawtext=${ff.fontArg()}textfile='${text(tmp, `c${p.part}.txt`, `${o.label ?? L.part} ${p.part}`)}':expansion=none:fontsize=72:fontcolor=white:borderw=4:bordercolor=black@0.7:x=(w-text_w)/2:y=h*0.08:enable='between(t,${(p.from + off).toFixed(2)},${(p.from + off + 2.5).toFixed(2)})'`);
    compilation = path.join(dir, 'compilado-youtube.mp4');
    await ff.run(o.ffmpeg, ['-y', '-i', o.final, '-filter_complex',
      `[0:v]split=2[a][b];[a]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,boxblur=40:2,eq=brightness=-0.08[bg];[b]scale=-2:1080[fg];[bg][fg]overlay=(W-w)/2:0${titles.length ? `,${titles.join(',')}` : ''},format=yuv420p[v]`,
      '-map', '[v]', '-map', '0:a?', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-c:a', 'copy', '-movflags', '+faststart', compilation], o.signal);
    chapters = path.join(dir, 'capitulos-youtube.txt');
    fs.writeFileSync(chapters, youtubeChapters(o.parts, o.language, off, o.label) + '\n');
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.writeFileSync(path.join(dir, 'partes.json'), JSON.stringify({ parts: o.parts.map((p, i) => ({ ...p, file: out[i] ? path.basename(out[i]!) : undefined })), compilation: compilation && path.basename(compilation) }, null, 1));
  return { parts: out, compilation, chapters };
}
