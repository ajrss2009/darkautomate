import * as assert from 'node:assert/strict';
import { ROUTES, BUILTIN_SKILLS } from '../main/presets';
import { episodeName, formulaById, nextEpisodeSeries, nextHookOf, SERIES_FORMULAS, seriesFormulaBlock } from '../main/microdrama-series';
import { cameraPath, cropXExpr, fallbackMoments, normalizeMoments, sentencesOf, shortCaptions, shortsCount, SHORT_MAX, SHORT_MIN, type Word } from '../main/long-shorts';

/* ── séries de microdrama ── */
assert.ok(SERIES_FORMULAS.length >= 5 && formulaById('vinganca'));
assert.equal(formulaById('nao-existe'), undefined);
assert.equal(nextHookOf('cena...\n[PRÓXIMO EPISÓDIO: a irmã aparece com o anel]\n'), 'a irmã aparece com o anel');
assert.equal(nextHookOf('linha 1\nEla apaga a prova.'), 'Ela apaga a prova.');
assert.equal(episodeName('Herdeira Oculta — Ep. 3', 4), 'Herdeira Oculta — Ep. 4');
assert.equal(episodeName('Herdeira Oculta', 2), 'Herdeira Oculta — Ep. 2');
const s1 = { storyId: 's', title: 'Herdeira', episode: 1, total: 10, formula: 'vinganca' };
let ser = nextEpisodeSeries({ id: 'p1', name: 'Herdeira — Ep. 1', series: s1 }, 'Ela é humilhada.\n[PRÓXIMO EPISÓDIO: o pai descobre]', 'assets/user/abertura-ep2.png');
assert.equal(ser.episode, 2); assert.equal(ser.prevProjectId, 'p1'); assert.equal(ser.openingFrame, 'assets/user/abertura-ep2.png');
assert.match(ser.previously!, /Ep\. 1:.*GANCHO DEIXADO: o pai descobre/);
for (let i = 2; i <= 5; i++) ser = nextEpisodeSeries({ id: 'p' + i, name: 'x', series: ser }, `Episódio ${i}.`);
assert.equal(ser.episode, 6);
assert.match(ser.previously!, /^\(2 episódio\(s\) antes\) /);           // só os 3 últimos ficam por extenso
assert.equal(ser.previously!.split('⟫').length, 3);
assert.match(seriesFormulaBlock({ series: { ...s1, episode: 2, openingFrame: 'a.png' } }, 'script'), /CONTINUIDADE/);
assert.equal(seriesFormulaBlock({ series: undefined }, 'script'), '');
assert.ok(ROUTES.some((r) => r.id === 'microdrama-serie'));

/* ── vídeo longo → shorts ── */
const words: Word[] = [];
let t = 0;
const say = (txt: string) => { for (const w of txt.split(' ')) { words.push({ w, start: t, end: t + 0.35 }); t += 0.4; } t += 0.9; };
for (let k = 0; k < 40; k++) say(k % 7 === 3 ? `Ninguém te conta isso, mas ${k} pessoas perderam tudo!` : `Essa é a frase comum número ${k} do vídeo.`);
const sents = sentencesOf(words);
assert.equal(sents.length, 40);
assert.ok(sents.every((s) => /[.!]$/.test(s.text)));
const total = t;
const auto = fallbackMoments(sents, 4, total);
assert.equal(auto.length, 4);
for (const m of auto) assert.ok(m.end - m.start >= SHORT_MIN - 0.01 && m.end - m.start <= SHORT_MAX + 0.5, `duração ${m.end - m.start}`);
for (let i = 0; i < auto.length; i++) for (let j = i + 1; j < auto.length; j++) assert.ok(auto[i]!.end <= auto[j]!.start || auto[j]!.end <= auto[i]!.start, 'sem sobreposição');
/* IA: começa no meio de uma frase → encaixa no início da frase; "mm:ss" aceito; sobreposto descartado; completa o que falta */
const norm = normalizeMoments({ moments: [{ start: sents[5]!.start + 1, end: sents[5]!.start + 20, title: 'A', hook: 'gancho' }, { start: '0:' + (sents[6]!.start).toFixed(1), end: sents[6]!.start + 15 }] }, sents, 3, total);
assert.equal(norm.length, 3);
assert.ok(Math.abs(norm[0]!.start - (sents[5]!.start - 0.15)) < 0.01);
assert.equal(norm[0]!.title, 'A');
assert.ok(norm.every((m) => m.end - m.start >= SHORT_MIN - 0.01 && m.end - m.start <= SHORT_MAX + 0.5));
/* câmera: parada na zona morta, corte seco ao trocar de pessoa */
const cam = cameraPath([{ t: 0, cx: 0.3 }, { t: 1, cx: 0.32 }, { t: 2, cx: 0.8 }, { t: 3, cx: 0.8 }], 3);
assert.equal(cam[0]!.x, 0.3); assert.equal(cam.find((k) => k.t === 1)!.x, 0.3);
assert.equal(cam.find((k) => k.t === 2)!.x, 0.8);
assert.equal(cameraPath([], 2).every((k) => k.x === 0.5), true);
const ex = cropXExpr(cam, 1920, 608);
assert.match(ex, /^if\(lt\(t,/);
assert.equal(cropXExpr([{ t: 0, x: 0 }], 1920, 608), '0');                  // não sai do quadro
assert.equal(cropXExpr([{ t: 0, x: 1 }], 1920, 608), String(1920 - 608));
const ass = shortCaptions(words, sents[3]!.start, sents[3]!.end, { hook: 'olha isso' });
assert.match(ass, /Style: Cap,/); assert.match(ass, /,Hook,,0,0,0,,OLHA ISSO/); assert.match(ass, /NINGUÉM TE CONTA/);
assert.equal(shortsCount(8, ''), 8); assert.equal(shortsCount(undefined, 'quero 12 shorts disso'), 12);
assert.equal(shortsCount(undefined, 'corta isso'), 5); assert.equal(shortsCount(99, ''), 30);
assert.ok(ROUTES.some((r) => r.id === 'shorts-de-video-longo' && r.steps[0]!.bindings[0]!.type === 'builtin'));
void BUILTIN_SKILLS;

console.log('series/shorts tests: OK');
