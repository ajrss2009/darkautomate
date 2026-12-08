import * as assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { analysisWindows, lightLabel, measureReference, measuresText, motionLabel, parseAudioStats, parseFrameSamples, targetLook } from '../main/remix-analysis';
import { remixModeText, remixSimilarity, similarityText } from '../main/prompts';

/**
 * REMIX: o original é analisado em janelas de 15 s (folhas de quadros, luz, movimento, áudio) e a barra de
 * SEMELHANÇA (0–100 %) decide o quanto o remix copia o visual/ambiente; nenhuma semelhança permite suavizar.
 */
async function main() {
  /* janelas de 15 s; resto curto junta com a anterior */
  assert.deepEqual(analysisWindows(40).map((w) => [w.start, w.end]), [[0, 15], [15, 30], [30, 40]]);
  assert.deepEqual(analysisWindows(32).map((w) => [w.start, w.end]), [[0, 15], [15, 32]]);
  assert.deepEqual(analysisWindows(0), []);

  /* metadata=print do ffmpeg → amostras */
  const txt = [
    'frame:0    pts:0       pts_time:0', 'lavfi.scene_score=0.000000', 'lavfi.signalstats.YAVG=40.1', 'lavfi.signalstats.YLOW=16', 'lavfi.signalstats.YHIGH=230',
    'lavfi.signalstats.SATAVG=12', 'lavfi.signalstats.UAVG=120', 'lavfi.signalstats.VAVG=140',
    'frame:1    pts:1       pts_time:0.5', 'lavfi.scene_score=0.002', 'lavfi.signalstats.YAVG=42', 'lavfi.signalstats.YLOW=16', 'lavfi.signalstats.YHIGH=228',
    'lavfi.signalstats.SATAVG=14', 'lavfi.signalstats.UAVG=121', 'lavfi.signalstats.VAVG=139',
  ].join('\n');
  const s = parseFrameSamples(txt);
  assert.equal(s.length, 2);
  assert.equal(s[1]!.t, 0.5);
  assert.equal(s[0]!.warm, 20);
  const light = lightLabel(s);
  assert.match(light, /dark low-key/); assert.match(light, /high contrast/); assert.match(light, /desaturated/); assert.match(light, /warm amber/);
  assert.match(motionLabel(s), /static/);
  assert.match(targetLook({ version: 1, file: 'x', durationSec: 1, windowSec: 15, windows: [{ n: 1, start: 0, end: 15, light: '', motion: '', sound: '', cuts: [] }], samples: s }, 0, 1), /^J01 · luz medida: dark low-key/);

  /* áudio: volume e % de silêncio (silêncio aberto no fim conta) */
  const au = parseAudioStats('[silencedetect] silence_start: 2\n[silencedetect] silence_end: 5 | silence_duration: 3\n[silencedetect] silence_start: 12\nmean_volume: -24.5 dB\nmax_volume: -3.0 dB', 15);
  assert.equal(au.meanDb, -24.5); assert.equal(au.maxDb, -3);
  assert.equal(Math.round(au.silencePct!), 40);

  /* semelhança: padrão 85, limites e faixas */
  assert.equal(remixSimilarity({}), 85);
  assert.equal(remixSimilarity({ remixSimilarity: 140 }), 100);
  assert.equal(remixSimilarity({ remixSimilarity: -3 }), 0);
  assert.match(similarityText(100), /MUITO PRÓXIMO/);
  assert.match(similarityText(50), /EQUILIBRADO/);
  assert.match(similarityText(0), /MÁXIMA CRIATIVIDADE/);
  const close = remixModeText({ skillId: 'remix-video-referencia', remixMode: 'new-lines', remixSimilarity: 90 }, 'scene_plan');
  assert.match(close, /FIDELIDADE AO ORIGINAL/); assert.match(close, /PROIBIDO "limpar"/); assert.match(close, /90%/);
  const free = remixModeText({ skillId: 'remix-video-referencia', remixMode: 'new-story', remixSimilarity: 0 }, 'script');
  assert.doesNotMatch(free, /FIDELIDADE AO ORIGINAL/);
  assert.match(free, /PROIBIDO "limpar"/, 'criatividade máxima ainda não pode suavizar');
  assert.equal(remixModeText({ skillId: 'outra', remixSimilarity: 50 }, 'script'), '');

  /* medição real (só com ffmpeg disponível): vídeo de 20 s com cor e som */
  const bin = (n: string) => { const env = process.env[n.toUpperCase()]; if (env && fs.existsSync(env)) return env; try { execFileSync(n, ['-version'], { stdio: 'ignore' }); return n; } catch { return ''; } };
  const ffmpeg = bin('ffmpeg'), ffprobe = bin('ffprobe');
  if (!ffmpeg || !ffprobe) { console.log('remix-analysis tests: OK (sem ffmpeg: medição real pulada)'); return; }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'forge-remix-an-'));
  const ref = path.join(dir, 'video-ref.mp4');
  execFileSync(ffmpeg, ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'testsrc2=s=360x640:d=20:r=30', '-f', 'lavfi', '-i', 'sine=f=440:d=20', '-shortest', '-pix_fmt', 'yuv420p', ref]);
  const a = await measureReference({ ffmpeg, ffprobe }, ref, 20, [7.5], undefined, () => undefined);
  assert.equal(a.windows.length, 2);
  assert.equal(a.fps, 30); assert.equal(a.width, 360);
  assert.ok(a.samples.length >= 38, `amostras: ${a.samples.length}`);
  for (const w of a.windows) { assert.ok(w.sheet && fs.existsSync(w.sheet), 'folha de quadros'); assert.ok(w.audio && fs.existsSync(w.audio), 'áudio da janela'); assert.ok(w.light); assert.notEqual(w.meanDb, undefined); }
  assert.deepEqual(a.windows[0]!.cuts, [7.5]);
  assert.match(measuresText(a), /J02 \| 15\.0–20\.0 s/);
  /* cache: segunda chamada não mede de novo */
  const again = await measureReference({ ffmpeg, ffprobe }, ref, 20, [7.5]);
  assert.equal(again.samples.length, a.samples.length);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('remix-analysis tests: OK');
}
main().catch((e) => { console.error(e); process.exit(1); });
