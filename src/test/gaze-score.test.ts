import * as assert from 'node:assert/strict';
import { buildRef2vPrompt, gazeTarget, phoneCallSpeakers, shotAddressees } from '../main/h3-ref2v';
import { sameOutfit } from '../main/story-refs';
import { scoreEnvelope, sceneIntensity } from '../main/music-brief';

/* direção não é alvo do olhar */
assert.equal(gazeTarget('JUDITH looks slightly aside with a wry tense expression'), undefined);
assert.equal(gazeTarget('JUDITH on the left looks right with a composed smile'), undefined);
assert.equal(gazeTarget('JUDITH looks straight ahead'), undefined);
assert.equal(gazeTarget('JUDITH looking down at the contract'), 'the contract');

/* com quem fala: plano e contraplano, vizinhas, vocativo; eixo fixo do par */
{
  const scenes = [
    { id: 's01', speaker: 'SMITH', shots: [{ speaker: 'SMITH', line: 'Pague.', action: 'SMITH on the right, one person in frame.' }] },
    { id: 's02', speaker: 'JUDITH', shots: [
      { speaker: 'JUDITH', line: 'Não tenho.', action: 'JUDITH looks slightly aside, one person in frame.' },
      { action: 'Close of gold rings on the table.' },
    ] },
    { id: 's03', speaker: 'JUDITH', shots: [{ speaker: 'JUDITH', line: 'Erne, acorde!', action: 'JUDITH alone, one person in frame.' }] },
  ];
  const cast = ['JUDITH', 'SMITH', 'ERNE'];
  const s2 = shotAddressees(scenes, 's02', cast);
  assert.equal(s2[0]!.to, 'SMITH', 'cena vizinha');
  assert.equal(s2[0]!.toSide, 'left', 'SMITH falou primeiro: fica à esquerda, JUDITH olha para a esquerda');
  assert.equal(s2[1]!.to, undefined, 'plano sem fala fica como está');
  assert.equal(shotAddressees(scenes, 's03', cast)[0]!.to, 'ERNE', 'vocativo');
  assert.equal(shotAddressees(scenes, 's01', cast)[0]!.to, 'JUDITH');

  const prompt = buildRef2vPrompt({ durationSec: 6, shots: s2, style: 'realistic', language: 'pt', pictures: [{ role: 'character', name: 'JUDITH', retention: 'fully_preserved' }] });
  assert.match(prompt, /JUDITH is the only person in frame, in three-quarter profile turned left, talking to someone out of the shot to the left/);
  assert.doesNotMatch(prompt, /SMITH/, 'quem está fora do quadro não é citado (o H3 desenhava a pessoa)');
  assert.doesNotMatch(prompt, /toward slightly aside/);
}

/* figurino: a peça que muda o visual separa as roupas */
{
  const base = 'royal-blue Victorian puff-sleeve dress with white lace-trimmed collar, black corset waist';
  assert.equal(sameOutfit(base, `${base}, white face mask, and protective white gloves`), false);
  assert.equal(sameOutfit(base, `${base}, small silver earrings`), true);
}

/* trilha reativa: o volume segue a intensidade das cenas na timeline real */
{
  const p = { scenes: [
    { id: 's01', emotion: 'carinho' }, { id: 's02', emotion: 'carinho' }, { id: 's03', emotion: 'raiva' }, { id: 's04', emotion: 'triste' },
  ] } as never;
  assert.equal(sceneIntensity({ id: 'x', emotion: 'raiva' } as never), 3);
  const env = scoreEnvelope(p, { scenes: [{ id: 's01', start: 0, seconds: 5 }, { id: 's02', start: 5, seconds: 5 }, { id: 's03', start: 10, seconds: 4 }, { id: 's04', start: 14, seconds: 6 }] })!;
  assert.equal(env.changes, 2);
  assert.equal(env.peaks, 1);
  const at = (t: number) => Function('t', 'clip', `return ${env.expr}`)(t, (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)));
  assert.ok(Math.abs(at(2) - 0.75) < 1e-9, 'calmo');
  assert.ok(Math.abs(at(12) - 1.6) < 1e-9, 'briga sobe');
  assert.ok(Math.abs(at(18) - 0.75) < 1e-9, 'tristeza desce');
  assert.ok(at(9.9) > 0.75 && at(9.9) < 1.6, 'rampa curta no choque');
  assert.equal(scoreEnvelope(p, { scenes: [{ id: 's01', start: 0, seconds: 5 }] }), undefined, 'uma cena só: plana');
}
/* TELEFONEMA: um plano para cada interlocutor, nunca os dois no mesmo quadro */
{
  const shots = [
    { speaker: 'HAL', line: 'Lenore, preciso te ver.', action: 'HAL in his office holds the corded telephone handset to his ear.' },
    { speaker: 'LENORE', line: 'Não ligue mais aqui.', action: 'LENORE in her bedroom answers the rotary phone.' },
  ];
  assert.deepEqual(phoneCallSpeakers(shots), ['HAL', 'LENORE']);
  assert.deepEqual(phoneCallSpeakers([{ speaker: 'HAL', line: 'Oi', action: 'HAL talks to LENORE.' }, { speaker: 'LENORE', line: 'Oi', action: 'LENORE smiles.' }]), []);
  const pics = [{ role: 'character' as const, name: 'HAL', retention: 'fully_preserved' as const }, { role: 'character' as const, name: 'LENORE', retention: 'fully_preserved' as const }];
  const pr = buildRef2vPrompt({ durationSec: 6, shots: shots.map((x, i) => ({ ...x, t: i * 3, to: i ? 'HAL' : 'LENORE' })), style: 'realistic', language: 'pt', pictures: pics });
  assert.match(pr, /telephone call: HAL and LENORE are in different places/);
  assert.match(pr, /never in the same frame or the same room/);
  assert.match(pr, /HAL is the only person in this shot/);
  assert.match(pr, /LENORE is the only person in this shot/);
  assert.doesNotMatch(pr, /Every shot happens in the same place/);
  assert.doesNotMatch(pr, /looking at (?:HAL|LENORE)/);
}
console.log('gaze-score ok');
