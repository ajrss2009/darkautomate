import * as assert from 'node:assert/strict';
import { recapPlan, recapHeader, recapTitle, castNames, recapPickPrompt, parseRecapPick, RECAP_MIN_SEC, RECAP_MAX_SEC } from '../main/recap';

const chars = (...n: string[]) => n.map((name) => ({ id: name.toLowerCase(), name, look: '' })) as never;
const prev = {
  characters: chars('JUDITH', 'ERNE', 'SACERDOTE'),
  scenes: Array.from({ length: 30 }, (_, i) => ({ id: `s${String(i + 1).padStart(2, '0')}`, speaker: i % 3 === 0 ? 'JUDITH' : i % 3 === 1 ? 'ERNE' : '', narration: i % 3 === 2 ? '' : 'fala' })),
};
const clips = new Map(prev.scenes.map((s) => [s.id, { file: `C:/p/scenes/${s.id}/clips/clip.mp4`, seconds: 7 }]));

/* parte 2 com o mesmo elenco: 5 momentos espalhados, o último é o final da parte 1, 10–20 s, nomes do elenco */
{
  const p = recapPlan(prev, clips, { characters: chars('JUDITH', 'ERNE', 'SACERDOTE', 'HENRY') });
  assert.equal(p.shots.length, 5);
  assert.equal(p.shots.at(-1)!.sceneId, 's30', 'termina no gancho da parte anterior');
  assert.ok(p.total >= RECAP_MIN_SEC && p.total <= RECAP_MAX_SEC, `total ${p.total}`);
  const idx = p.shots.map((s) => Number(s.sceneId.slice(1)));
  assert.deepEqual([...idx].sort((a, b) => a - b), idx, 'em ordem da história');
  assert.ok(idx[0]! <= 8 && new Set(idx).size === idx.length, 'começa cedo e não repete');
  assert.ok(p.shots.slice(0, -1).every((s) => s.name), 'cenas com fala de alguém do elenco primeiro');
  assert.ok(p.names.every((n) => ['JUDITH', 'ERNE'].includes(n)));
  assert.deepEqual(p.warnings, []);
}
/* nome da parte anterior que sumiu do elenco desta parte: avisa */
{
  const p = recapPlan(prev, clips, { characters: chars('JUDITH') });
  assert.ok(p.warnings.some((w) => /ERNE/.test(w) && /elenco desta parte/.test(w)));
}
/* fala de alguém fora do elenco anterior: trecho sem nome + aviso (nunca inventa nome) */
{
  const pv = { ...prev, scenes: prev.scenes.map((s) => (s.id === 's30' ? { ...s, speaker: 'FULANO' } : s)) };
  const p = recapPlan(pv, clips, { characters: chars('JUDITH', 'ERNE') });
  assert.equal(p.shots.at(-1)!.name, undefined);
  assert.ok(p.warnings.some((w) => /FULANO/.test(w)));
}
/* clipes curtos: estica até 10 s; poucos clipes que não somam 10 s: sem resumo */
{
  const short = new Map([...clips].map(([k, v]) => [k, { ...v, seconds: 2.2 }]));
  const p = recapPlan(prev, short, prev);
  assert.ok(p.total >= RECAP_MIN_SEC - 0.01 && p.total <= 11.1, `curto ${p.total}`);
  const two = new Map([...clips].slice(0, 2).map(([k, v]) => [k, { ...v, seconds: 3 }]));
  const q = recapPlan(prev, two, prev);
  assert.equal(q.shots.length, 0);
  assert.ok(q.warnings.length);
  assert.equal(recapPlan(prev, new Map(), prev).shots.length, 0);
}
/* momentos-chave do harness: usados em ordem da história, o final continua sendo o gancho */
{
  const p = recapPlan(prev, clips, prev, { key: ['s20', 's05', 's11', 's26'] });
  assert.deepEqual(p.shots.map((s) => s.sceneId), ['s05', 's11', 's20', 's26', 's30']);
  /* só 2 válidos: as outras vagas seguem a regra de posição, sem repetir */
  const q = recapPlan(prev, clips, prev, { key: ['s07', 's22'] });
  assert.equal(q.shots.length, 5);
  assert.ok(q.shots.some((s) => s.sceneId === 's07') && q.shots.some((s) => s.sceneId === 's22'));
  assert.equal(new Set(q.shots.map((s) => s.sceneId)).size, 5);
  assert.equal(q.shots.at(-1)!.sceneId, 's30');
}
/* resposta do harness: só ids da parte anterior, sem o final, sem repetir, em ordem */
{
  const ids = prev.scenes.map((s) => s.id);
  const r = parseRecapPick('Claro! {"key":["s14","s03","s99","s30","s03","s21"],"why":"virada e revelação"}', ids);
  assert.deepEqual(r.key, ['s03', 's14', 's21']);
  assert.equal(r.why, 'virada e revelação');
  assert.deepEqual(parseRecapPick('não sei', ids).key, []);
  const pr = recapPickPrompt({ name: 'Ressuscitei', scenes: [{ id: 's01', title: 'A', speaker: 'JUDITH', narration: 'Quem é você?' }, { id: 's02', title: 'B', narration: 'fim' }] as never },
    { name: 'Ressuscitei parte 2', scenes: [{ title: 'x', narration: 'Erne acorda na mansão' }] as never });
  assert.match(pr, /s01 \| JUDITH \| Quem é você\?/);
  assert.match(pr, /ÚLTIMA cena \(s02\)/);
  assert.match(pr, /Erne acorda na mansão/);
}
assert.equal(recapHeader('pt-BR'), 'ANTERIORMENTE');
assert.equal(recapHeader('en-US'), 'PREVIOUSLY');
assert.equal(recapTitle('Ressuscitei meu Marido por Acidente parte 2'), 'Ressuscitei meu Marido por Acidente');
assert.deepEqual(castNames({ characters: chars('Clara'), cast: [{ speaker: 'Narrador' }, { speaker: 'LUCAS' }] as never }), ['Clara', 'LUCAS']);
console.log('recap tests: OK');

/* recapitulação NARRADA (partes longas): 5–15 s do tamanho da fala; pedido com a frase da protagonista */
{
  const p = recapPlan(prev, clips, prev, { min: 5, max: 15, target: 7.2 });
  assert.ok(p.total >= 5 && p.total <= 7.3, `narrado ${p.total}`);
  assert.ok(p.shots.length >= 2 && p.shots.length <= 3, `trechos ${p.shots.length}`);
  assert.equal(p.shots.at(-1)!.sceneId, 's30');
  const q = recapPlan(prev, clips, prev, { min: 5, max: 15, target: 30 });
  assert.ok(q.total <= 15.01, `teto ${q.total}`);
  const pr = recapPickPrompt({ name: 'A', scenes: [{ id: 's01', title: 'A', speaker: 'JUDITH', narration: 'x' }, { id: 's02', title: 'B', narration: 'y' }] as never }, { name: 'B' }, 1, 'JUDITH');
  assert.match(pr, /PENSAMENTO de JUDITH/);
  assert.match(pr, /"line"/);
  const r = parseRecapPick('{"key":["s01"],"line":"  Meu marido   voltou dos mortos. ","why":"w"}', ['s01', 's02']);
  assert.equal(r.line, 'Meu marido voltou dos mortos.');
}
console.log('recap narrado ok');
