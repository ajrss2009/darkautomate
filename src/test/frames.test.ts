import * as assert from 'node:assert/strict';
import * as path from 'node:path';
import type { Project, Scene } from '../shared/types';
import { sceneFrameFile } from '../main/frames';

const sc = (id: string, o: Partial<Scene> = {}): Scene => ({
  id, index: 1, title: id, narration: '', visualIntent: '', kind: 'image', status: {}, artifacts: {}, ...o,
});

async function main() {
  const dir = path.resolve('proj-root');
  const a = sc('s01', { artifacts: { image: [path.join(dir, 'scenes', 's01', 'frame.png')] } });
  const b = sc('s02', { firstFrame: 'scenes/s02/f.png', lastFrame: 'scenes/s02/l.png', continuityFrom: 's01' });
  const p = { scenes: [a, b] } as unknown as Pick<Project, 'scenes'>;

  assert.equal(sceneFrameFile(p, b, dir, 'first'), path.join(dir, 'scenes', 's02', 'f.png'));
  assert.equal(sceneFrameFile(p, b, dir, 'last'), path.join(dir, 'scenes', 's02', 'l.png'));

  /* continuidade usa o último quadro da cena ligada */
  const c = sc('s03', { continuityFrom: 's02' });
  assert.equal(sceneFrameFile({ scenes: [a, b, c] }, c, dir, 'first'), path.join(dir, 'scenes', 's02', 'l.png'));

  /* sem último quadro: usa o primeiro quadro da anterior; sem quadro: usa a imagem gerada */
  const d = sc('s04', { continuityFrom: 's01' });
  assert.equal(sceneFrameFile({ scenes: [a, b, d] }, d, dir, 'first'), path.join(dir, 'scenes', 's01', 'frame.png'));
  const e = sc('s05');
  const f = sc('s06', { continuityFrom: 's05' });
  assert.equal(sceneFrameFile({ scenes: [e, f] }, f, dir, 'first'), undefined);

  /* ciclo de continuidade não estoura */
  const g = sc('s07', { continuityFrom: 's08' });
  const h = sc('s08', { continuityFrom: 's07' });
  assert.equal(sceneFrameFile({ scenes: [g, h] }, g, dir, 'first'), undefined);

  console.log('frames tests: OK');
}

void main();
