import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Settings } from '../shared/types';
import * as ff from './ffmpeg';
import { cameraPath, cropXExpr } from './long-shorts';
import { trackFaces } from './long-shorts-run';

/**
 * REENQUADRAR 16:9 → 9:16 (sem gerar de novo): corta o out/final.mp4 cena a cena (out/timeline.json), seguindo o
 * rosto principal de cada cena (face_track.py, o mesmo dos shorts); sem rosto, centro. A câmera recomeça em cada
 * corte de cena e o áudio é o do final, intacto. Saída: out/final-9x16.mp4. Segmentos prontos não são refeitos.
 */
export async function reframeVertical(o: { settings: Settings; projectDir: string; toolsDir: string; signal: AbortSignal; log: (l: string) => void }): Promise<string> {
  const out = path.join(o.projectDir, 'out');
  const src = path.join(out, 'final.mp4');
  if (!fs.existsSync(src)) throw new Error('reenquadrar: monte o vídeo final primeiro (out/final.mp4)');
  const tl = JSON.parse(fs.readFileSync(path.join(out, 'timeline.json'), 'utf8')) as { scenes: Array<{ id: string; start: number; seconds: number }> };
  const r = await ff.run(o.settings.ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=s=x:p=0', src], o.signal);
  const m = /(\d+)x(\d+)/.exec(r.stdout);
  const W = Number(m?.[1] ?? 1920), H = Number(m?.[2] ?? 1080);
  if (H >= W) throw new Error('reenquadrar: o vídeo já é vertical');
  const cropW = Math.min(W, Math.round((H * 9) / 16 / 2) * 2);
  const dir = path.join(out, 'vertical');
  fs.mkdirSync(dir, { recursive: true });
  const segs: string[] = [];
  for (const [i, sc] of tl.scenes.entries()) {
    if (o.signal.aborted) throw new Error('cancelado');
    const seg = path.join(dir, `${String(i + 1).padStart(2, '0')}-${sc.id}.mp4`);
    segs.push(seg);
    if (fs.existsSync(seg) && fs.statSync(seg).size > 10_000) continue;
    const tr = await trackFaces(o, src, { start: sc.start, end: sc.start + sc.seconds }, seg.replace(/\.mp4$/, '.faces.json'));
    const x = tr.points.length ? cropXExpr(cameraPath(tr.points, sc.seconds), W, cropW) : String(Math.round((W - cropW) / 2));
    await ff.run(o.settings.ffmpeg, ['-y', '-ss', sc.start.toFixed(3), '-t', sc.seconds.toFixed(3), '-i', src, '-an',
      '-vf', `crop=${cropW}:${H}:x='${x}':y=0,scale=1080:1920:flags=lanczos,fps=30`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', seg], o.signal);
    o.log(`9:16 ${i + 1}/${tl.scenes.length} ${sc.id}: ${tr.points.length ? `seguindo o rosto (${tr.points.length} pontos)` : 'sem rosto — centro'}`);
  }
  const list = path.join(dir, 'list.txt');
  fs.writeFileSync(list, segs.map((s) => `file '${s.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
  const dest = path.join(out, 'final-9x16.mp4');
  await ff.run(o.settings.ffmpeg, ['-y', '-f', 'concat', '-safe', '0', '-i', list, '-i', src, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-shortest', '-movflags', '+faststart', dest], o.signal);
  o.log(`9:16 pronto: ${dest}`);
  return dest;
}
