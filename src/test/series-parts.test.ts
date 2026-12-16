import * as assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import { buildSeries, partPlan, youtubeChapters } from '../main/series-parts';

const tl = (secs: number[]) => { let t = 0; return { scenes: secs.map((s, i) => { const r = { id: `s${i + 1}`, start: t, seconds: s }; t += s; return r; }) }; };

/* pelo tempo: 300 s → 2 partes, o corte cai depois da cena mais intensa perto do meio */
{
  const secs = Array.from({ length: 30 }, () => 10);
  const scenes = secs.map((_, i) => ({ id: `s${i + 1}`, emotion: i === 13 ? 'raiva' : 'neutro' }));
  const p = partPlan(scenes as never, tl(secs));
  assert.equal(p.source, 'auto');
  assert.equal(p.parts.length, 2);
  assert.equal(p.parts[1]!.scenes[0], 's15', 'corta logo depois da briga (s14)');
  assert.equal(p.parts[0]!.from, 0); assert.equal(p.parts[1]!.to, 300);
}
/* 420 s → 3 partes; curto demais → uma só */
{
  const secs = Array.from({ length: 42 }, () => 10);
  assert.equal(partPlan(secs.map((_, i) => ({ id: `s${i + 1}` })) as never, tl(secs)).parts.length, 3);
  const short = [10, 10, 10, 10, 10, 10, 10, 10, 10, 10];
  assert.equal(partPlan(short.map((_, i) => ({ id: `s${i + 1}` })) as never, tl(short)).parts.length, 1);
}
/* marcado no plano de cenas: vale a marca (cena sem marca herda a anterior) */
{
  const secs = [30, 30, 30, 30, 30, 30];
  const scenes = [{ id: 's1', part: 1 }, { id: 's2' }, { id: 's3', part: 2 }, { id: 's4' }, { id: 's5', part: 3 }, { id: 's6' }];
  const p = partPlan(scenes as never, tl(secs));
  assert.equal(p.source, 'plan');
  assert.deepEqual(p.parts.map((x) => x.scenes), [['s1', 's2'], ['s3', 's4'], ['s5', 's6']]);
  assert.equal(youtubeChapters(p.parts, 'pt'), '0:00 PARTE 1\n1:00 PARTE 2\n2:00 PARTE 3');
}
/* ffmpeg de verdade: vídeo vertical → 2 partes verticais + compilado 1920x1080 */
(async () => {
  const ffmpeg = process.env.FFMPEG ?? 'ffmpeg', ffprobe = process.env.FFPROBE ?? 'ffprobe';
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'partes-'));
  const final = path.join(dir, 'final.mp4');
  const g = spawnSync(ffmpeg, ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'testsrc2=s=360x640:r=30:d=12', '-f', 'lavfi', '-i', 'sine=f=440:d=12', '-c:v', 'libx264', '-c:a', 'aac', '-shortest', final]);
  if (g.status !== 0) { console.log('series-parts: ffmpeg ausente, só as regras testadas'); return; }
  const r = await buildSeries({ ffmpeg, ffprobe, final, outDir: dir, parts: [{ part: 1, from: 0, to: 6, scenes: ['s1'] }, { part: 2, from: 6, to: 12, scenes: ['s2'] }], language: 'pt' });
  const probe = (f: string) => spawnSync(ffprobe, ['-v', 'error', '-show_entries', 'stream=width,height:format=duration', '-of', 'default=nw=1', f]).stdout.toString().replace(/\r/g, '');
  assert.equal(r.parts.length, 2);
  assert.match(probe(r.parts[0]!), /width=360\nheight=640/);
  assert.ok(Math.abs(Number(/duration=([\d.]+)/.exec(probe(r.parts[1]!))![1]) - 6) < 0.3, 'parte 2 com 6 s');
  assert.match(probe(r.compilation!), /width=1920\nheight=1080/);
  assert.equal(fs.readFileSync(r.chapters!, 'utf8'), '0:00 PARTE 1\n0:06 PARTE 2\n');
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('series-parts ok');
})().catch((e) => { console.error(e); process.exit(1); });
