import * as assert from 'node:assert/strict';
import { VISUAL_STYLES, composeVideoStyle } from '../shared/visual-styles';
import { portraitStyleOf, referencePrompt, styleKind } from '../main/characters';
import { storyStyle } from '../main/story-refs';
import type { Project } from '../shared/types';

const person = { name: 'ISOLDE', look: '25-year-old woman, dark brown hair in a low bun, navy Victorian dress', kind: 'pessoa', entity: 'character' } as never;
const proj = (visual?: string) => ({ videoStyle: composeVideoStyle(visual, 'paleta azul'), skill: { id: 'quadrinho-video-dialogos' }, idea: '' }) as unknown as Project;

/* cada estilo vira texto do Estilo de vídeo, e o texto que o usuário escreveu continua junto */
assert.equal(composeVideoStyle(undefined, ' só texto '), 'só texto');
assert.equal(composeVideoStyle('', ''), undefined);
assert.match(composeVideoStyle('anime', 'paleta azul')!, /^Estilo visual: anime[\s\S]*paleta azul$/);
assert.equal(composeVideoStyle('anime', 'Estilo visual: cartoon 2D'), 'Estilo visual: cartoon 2D', 'não repete o estilo');

/* o estilo de cada opção é reconhecido do jeito certo (vídeo do H3 e retratos) */
const want: Record<string, [string, RegExp]> = {
  'realista': ['photo', /live-action film still, photorealistic[\s\S]*shallow depth of field/],
  'microdrama-realista': ['niji', /Niji realistic aesthetic/],
  'niji-realista': ['niji', /Niji aesthetic[\s\S]*porcelain skin/],
  'anime': ['anime', /2D anime style/],
  'cartoon': ['cartoon', /2D cartoon animation/],
  '3d': ['3d', /3D CG animation/],
};
for (const v of VISUAL_STYLES) {
  const [kind, video] = want[v.id]!;
  const st = storyStyle(proj(v.id), { video: true });
  assert.match(st, video, `${v.id}: estilo do vídeo`);
  assert.equal(styleKind(st), kind, `${v.id}: tipo do retrato`);
  const r = referencePrompt(person, st);
  if (kind === 'photo') assert.match(r, /photorealistic/, 'realista: retrato fotográfico');
  else if (v.id !== 'microdrama-realista') assert.doesNotMatch(r.replace(/Style: [\s\S]*$/, ''), /photorealistic/, `${v.id}: retrato não pede foto`);
  else assert.match(r, /realistic photograph[\s\S]*porcelain skin/, 'Niji realista: foto com pele de porcelana');
  if (kind === 'anime') assert.match(r, /^Modern 2D anime illustration/);
  if (kind === 'cartoon') assert.match(r, /^Flat 2D cartoon illustration/);
}
console.log('visual-styles: OK');

/* Niji realista (foto): o texto montado pelo storyStyle continua reconhecido como foto — retrato sem palavras de pintura */
{
  const st = storyStyle(proj('microdrama-realista'));
  assert.equal(portraitStyleOf(st), 'niji-foto', 'retrato do Niji realista é foto');
  assert.doesNotMatch(referencePrompt({ name: 'ANA', look: 'young woman', kind: 'pessoa' } as Parameters<typeof referencePrompt>[0], st, false, true), /digital painting|CG portrait art/, 'sem pintura no retrato');
  assert.equal(portraitStyleOf(storyStyle(proj('niji-realista'))), 'niji', 'Niji semi-realista continua pintado');
}
