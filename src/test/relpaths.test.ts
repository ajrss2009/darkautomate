import assert from 'node:assert/strict';
import * as path from 'node:path';
import { pathToAbs, pathToRel, remapDrives, toAbs, toRel } from '../main/relpaths';

const dir = path.resolve('H:/P/projects/meu-proj-ab12');
const inside = path.join(dir, 'reference', 'video-ref.mp4');

// absoluto dentro do projeto → relativo; e volta
assert.equal(pathToRel(inside, dir), './reference/video-ref.mp4');
assert.equal(pathToAbs('./reference/video-ref.mp4', dir), inside);

// caminho ANTIGO de outro disco (G:) do mesmo projeto → pasta atual
assert.equal(pathToAbs('G:\\OUTRO\\projects\\meu-proj-ab12\\scenes\\s03\\clips\\clip.mp4', dir), path.join(dir, 'scenes', 's03', 'clips', 'clip.mp4'));
assert.equal(pathToRel('G:\\OUTRO\\projects\\meu-proj-ab12\\out\\final.mp4', dir), './out/final.mp4');

// fora do projeto, URLs e textos: intactos
for (const v of ['C:\\tools\\ffmpeg.exe', 'https://x.com/a.mp4', 'Uma cena com ./ no meio', 'G:\\projects\\outro-proj\\a.mp4', '']) {
  assert.equal(pathToRel(v, dir), v);
  assert.equal(pathToAbs(v, dir), v);
}

// objetos inteiros (project.json / cache) — ida e volta
const p = { name: 'x', refVideo: { file: inside, frames: [path.join(dir, 'reference', 'frames', 'f01.jpg')], durationSec: 3 }, n: 1, ok: true, nada: null };
const rel = toRel(p, dir);
assert.equal(rel.refVideo.file, './reference/video-ref.mp4');
assert.deepEqual(toAbs(rel, dir), p);
assert.deepEqual(toAbs({ k: ['./a/b.png'] }, dir), { k: [path.join(dir, 'a', 'b.png')] });

// configurações: disco trocou de letra (G: → H:)
const onDisk = new Set(['H:\\tools\\ffmpeg.exe']);
const r = remapDrives({ ffmpeg: 'G:\\tools\\ffmpeg.exe', python: 'C:\\py\\python.exe', url: 'https://a', n: 3 }, ['H:\\app\\x.exe'], (f) => onDisk.has(f));
assert.equal(r.changed, 1);
assert.deepEqual(r.data, { ffmpeg: 'H:\\tools\\ffmpeg.exe', python: 'C:\\py\\python.exe', url: 'https://a', n: 3 });

console.log('relpaths tests: OK');
