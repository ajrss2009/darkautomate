import * as assert from 'node:assert/strict';
import { parseScript, scriptScenes, scriptSummary } from '../main/script-import';

async function main() {
  const screenplay = `TÍTULO: O Envelope

EPISÓDIO 1

INT. COZINHA - NOITE
A porta bate. MARIA segura o envelope.
MARIA: Você guardou?
(baixinho)
JOÃO: Ele sabe.

EXT. RUA - DIA
Chuva fina. Um carro passa.
JOÃO: Ela não devia estar aqui.
`;
  const p = parseScript(screenplay);
  assert.equal(p.title, 'O Envelope');
  assert.equal(p.format, 'screenplay');
  assert.deepEqual(p.episodes, [1]);
  assert.equal(p.scenes.length, 2);
  const s1 = p.scenes[0]!;
  assert.equal(s1.heading, 'INT. COZINHA - NOITE');
  assert.equal(s1.location, 'COZINHA');
  assert.equal(s1.time, 'NOITE');
  assert.equal(s1.episode, 1);
  assert.match(s1.title, /Cozinha/);
  assert.match(s1.action.join(' '), /A porta bate/);
  assert.equal(s1.dialogue.length, 2);
  assert.deepEqual(s1.dialogue[0], { speaker: 'MARIA', text: 'Você guardou?' });
  assert.deepEqual(s1.dialogue[1], { speaker: 'JOÃO', text: 'Ele sabe.', parenthetical: 'baixinho' });

  const specs = scriptScenes(p);
  assert.equal(specs.length, 2);
  assert.equal(specs[0]!.kind, 'video');
  assert.match(specs[0]!.narration, /MARIA: Você guardou\?/);
  assert.match(specs[0]!.narration, /JOÃO: \(baixinho\) Ele sabe\./);
  assert.match(specs[0]!.visualIntent, /INT\. COZINHA/);
  assert.equal(specs[0]!.speaker, 'MARIA');
  assert.ok(specs[0]!.durationSec! >= 2 && specs[0]!.durationSec! <= 12);
  assert.match(scriptSummary(p), /2 cena/);

  /* HQ: páginas, quadros e balões */
  const comic = `PÁGINA 1
QUADRO 1
A rua vazia, chuva fina.
JOÃO: Ela não devia estar aqui.
QUADRO 2
O carro para. MARIA desce.
MARIA: Você demorou.`;
  const c = parseScript(comic);
  assert.equal(c.format, 'comic');
  assert.equal(c.scenes.length, 2);
  assert.equal(c.scenes[0]!.page, 1);
  assert.equal(c.scenes[0]!.panel, 1);
  assert.match(c.scenes[0]!.title, /Quadro 1/);
  assert.match(c.scenes[0]!.title, /A rua vazia/);
  assert.equal(c.scenes[1]!.dialogue[0]!.speaker, 'MARIA');

  /* vazio e uma linha solta */
  const empty = parseScript('');
  assert.equal(empty.scenes.length, 0);
  assert.ok(empty.warnings.length > 0, 'texto vazio avisa');
  const one = parseScript('só uma linha solta');
  assert.equal(one.scenes.length, 1);
  assert.equal(one.scenes[0]!.action[0], 'só uma linha solta');

  /* formato simples CENA N */
  const simple = parseScript('CENA 1 - O reencontro\nEla abre a porta.\nANA: Você voltou.');
  assert.equal(simple.scenes.length, 1);
  assert.equal(simple.scenes[0]!.title, 'O reencontro');
  assert.equal(simple.scenes[0]!.dialogue[0]!.speaker, 'ANA');

  console.log('script-import tests: OK');
}

void main();
