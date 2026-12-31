import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Settings } from '../shared/types';
import * as ff from './ffmpeg';
import { titleCardAt } from './cinema';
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
  /* CARTELA DE TÍTULO (gravada no final 16:9): recortar cortava o texto — nesse intervalo vai o quadro inteiro
     sobre o próprio quadro desfocado (Tifa × Lara, 31/12) */
  const total = tl.scenes.reduce((a, x) => Math.max(a, x.start + x.seconds), 0);
  const title = fs.existsSync(path.join(out, 'title-card.txt')) ? titleCardAt(tl.scenes[0]?.seconds ?? 0, total) : undefined;
  const fit = `split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=24:2[bg];[b]scale=1080:-2:flags=lanczos[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,fps=30`;
  const segs: string[] = [];
  for (const [i, sc] of tl.scenes.entries()) {
    if (o.signal.aborted) throw new Error('cancelado');
    const end = sc.start + sc.seconds;
    /* pedaços da cena: antes / durante / depois da cartela */
    const cuts = [sc.start, ...(title ? [title.start, title.start + title.seconds] : []).filter((t) => t > sc.start + 0.05 && t < end - 0.05), end];
    let tr: Awaited<ReturnType<typeof trackFaces>> | undefined;
    for (let k = 0; k + 1 < cuts.length; k++) {
      const a0 = cuts[k]!, a1 = cuts[k + 1]!;
      const seg = path.join(dir, `${String(i + 1).padStart(2, '0')}-${sc.id}${cuts.length > 2 ? `-${k + 1}` : ''}.mp4`);
      segs.push(seg);
      if (fs.existsSync(seg) && fs.statSync(seg).size > 10_000) continue;
      const inTitle = !!title && a0 >= title.start - 0.05 && a1 <= title.start + title.seconds + 0.05;
      let vf = fit;
      if (!inTitle) {
        tr ??= await trackFaces(o, src, { start: sc.start, end }, path.join(dir, `${String(i + 1).padStart(2, '0')}-${sc.id}.faces.json`));
        /* falsos rostos (buraco de bala, joelho) são bem menores que o rosto real da cena: fora (s16, 31/12) */
        const big = Math.max(0, ...tr.points.map((p) => Number((p as { fw?: number }).fw ?? 0)));
        const pts = tr.points.filter((p) => !big || Number((p as { fw?: number }).fw ?? big) >= big * 0.6).map((p) => ({ ...p, t: p.t - (a0 - sc.start) }));
        const x = pts.length ? cropXExpr(cameraPath(pts, a1 - a0, { centerUntilFirst: true }), W, cropW) : String(Math.round((W - cropW) / 2));
        vf = `crop=${cropW}:${H}:x='${x}':y=0,scale=1080:1920:flags=lanczos,fps=30`;
      }
      await ff.run(o.settings.ffmpeg, ['-y', '-ss', a0.toFixed(3), '-t', (a1 - a0).toFixed(3), '-i', src, '-an',
        '-vf', vf, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', seg], o.signal);
      o.log(`9:16 ${i + 1}/${tl.scenes.length} ${sc.id}${cuts.length > 2 ? ` (${k + 1})` : ''}: ${inTitle ? 'cartela — quadro inteiro' : tr?.points.length ? `seguindo o rosto (${tr.points.length} pontos)` : 'sem rosto — centro'}`);
    }
  }
  const list = path.join(dir, 'list.txt');
  fs.writeFileSync(list, segs.map((s) => `file '${s.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
  const dest = path.join(out, 'final-9x16.mp4');
  await ff.run(o.settings.ffmpeg, ['-y', '-f', 'concat', '-safe', '0', '-i', list, '-i', src, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-shortest', '-movflags', '+faststart', dest], o.signal);
  o.log(`9:16 pronto: ${dest}`);
  return dest;
}
