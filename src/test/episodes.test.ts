import * as assert from 'node:assert/strict';
import { seriesTargetSec, isEpisodesSkill, protagonistOf, hookScene, recapLine, recapShots, recapSeconds, voiceRefScene, episodeLabels, splitLongParts, recapLinePrompt, parseRecapLine, finishedEpisodes, episodeCta, genderOf, displayName, splitLine, ctaHookPrompt, parseCtaHook, reelsBox, fitFont, textEm, REELS_SAFE } from '../main/episodes';
import { publishItems } from '../main/channel-publish';
import { guruClipDefect } from '../main/guru';
import { episodeChaptersNote } from '../main/prompts';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { stepTimeoutSec } from '../main/timeouts';
import { partPlan } from '../main/series-parts';
import { NS_SKILLS, NS_ROUTES } from '../main/ns-builtin';

const scenes = Array.from({ length: 40 }, (_, i) => ({
  id: `s${String(i + 1).padStart(2, '0')}`, part: i < 14 ? 1 : i < 27 ? 2 : 3,
  narration: i % 5 === 0 ? 'Grito! Socorro! Não pode ser!' : 'fala calma',
  shots: i % 4 === 0 ? [{ speaker: 'JUDITH', line: 'hmm', thought: true }] : i % 4 === 1 ? [{ speaker: 'ERNE', line: 'oi' }] : [{ speaker: 'JUDITH', line: 'oi' }],
  ...(i === 14 ? { recap: 'Ontem meu marido morto acordou no caixão.' } : {}), ...(i === 20 ? { hook: true } : {}),
})) as never[];
const timeline = { scenes: (scenes as Array<{ id: string }>).map((s, i) => ({ id: s.id, start: i * 7, seconds: 7 })) };

assert.equal(protagonistOf(scenes), 'JUDITH');
const plan = partPlan(scenes, timeline, { maxParts: 60, minSec: 60, maxSec: 180 });
assert.equal(plan.source, 'plan');
assert.equal(plan.parts.length, 3);
assert.deepEqual(plan.parts.map((p) => p.scenes.length), [14, 13, 13]);
/* prévia: a marcada; sem marca, a mais intensa (nunca a última do episódio) */
assert.equal(hookScene(plan.parts[1]!, scenes), 's21');
const h1 = hookScene(plan.parts[0]!, scenes)!;
assert.ok(h1 !== 's14' && h1 !== 's01', h1);
assert.equal(recapLine(plan.parts[1]!, scenes), 'Ontem meu marido morto acordou no caixão.');
assert.equal(recapLine(plan.parts[2]!, scenes), undefined);
const rs = recapShots(plan.parts[0]!, scenes, timeline, 4.5);
assert.ok(rs.length >= 2 && rs.length <= 3);
assert.ok(Math.abs(rs.reduce((a, s) => a + s.seconds, 0) - 4.5) < 0.01);
assert.ok(rs.every((s, i) => i === 0 || s.start > rs[i - 1]!.start), 'em ordem');
assert.equal(recapSeconds(3.1, 'short'), 3.5);
assert.equal(recapSeconds(9, 'short'), 5);
assert.equal(recapSeconds(2, 'long'), 5);
assert.equal(recapSeconds(20, 'long'), 15);
assert.ok(voiceRefScene(scenes, 'JUDITH'));
assert.equal(episodeLabels('pt-BR').ep, 'EPISÓDIO');
/* episódios além de 3 */
const many = Array.from({ length: 60 }, (_, i) => ({ id: `e${i}`, part: Math.floor(i / 10) + 1, narration: 'x' })) as never[];
const tl2 = { scenes: (many as Array<{ id: string }>).map((s, i) => ({ id: s.id, start: i * 8, seconds: 8 })) };
assert.equal(partPlan(many, tl2, { maxParts: 60, minSec: 60, maxSec: 180 }).parts.length, 6);
/* skill + rota padrão */
const sk = NS_SKILLS.find((s) => s.id === 'quadrinho-episodios') as { aspect?: string; routeId?: string; steps?: Record<string, string> } | undefined;
assert.ok(sk && sk.aspect === '9:16' && sk.routeId === 'quadrinho-episodios');
assert.match(sk!.steps!.scene_plan!, /"recap"/);
assert.match(sk!.steps!.scene_plan!, /"hook": true/);
const rt = NS_ROUTES.find((r) => r.id === 'quadrinho-episodios') as { steps: Array<{ id: string; params?: Record<string, unknown>; bindings: Array<{ type: string; site?: string }> }> } | undefined;
const ed = rt!.steps.find((s) => s.id === 'edit')!;
assert.equal(ed.params!.episodes, true);
assert.equal(ed.params!.compilation16x9, true);
assert.equal(ed.params!.musicVolume, 0.02);
assert.equal(rt!.steps.find((s) => s.id === 'video')!.bindings[0]!.site, 'guru');
assert.equal((rt!.steps.find((s) => s.id === 'video')!.bindings[1] as { workflow?: string }).workflow, 'minimax-h3-ultraframe-ref2v.json');
assert.equal(seriesTargetSec(20), 500);
assert.equal(seriesTargetSec(2), 60);
assert.equal(seriesTargetSec(0), undefined);
assert.ok(isEpisodesSkill({ skillId: 'quadrinho-episodios' }) && !isEpisodesSkill({ skillId: 'x' }));
assert.match(sk!.steps!.scene_plan!, /TODAS AS PÁGINAS/);
console.log('episodes ok');

/* episódio acima de 180 s é dividido na reviravolta perto do meio, renumerando os seguintes */
{
  const tl = { scenes: Array.from({ length: 30 }, (_, i) => ({ id: `x${i}`, start: i * 10, seconds: 10 })) };
  const sc = tl.scenes.map((t, i) => ({ id: t.id, mood: i === 12 ? 'shock' : 'calm', shots: [] })) as never[];
  const parts = [{ part: 1, from: 0, to: 250, scenes: tl.scenes.slice(0, 25).map((t) => t.id) }, { part: 2, from: 250, to: 300, scenes: tl.scenes.slice(25).map((t) => t.id) }];
  const r = splitLongParts(parts, sc, tl);
  assert.equal(r.parts.length, 3);
  assert.deepEqual(r.parts.map((p) => p.part), [1, 2, 3]);
  assert.ok(r.parts[0]!.to - r.parts[0]!.from <= 180 && r.parts[1]!.to - r.parts[1]!.from <= 180);
  assert.equal(r.parts[2]!.scenes[0], 'x25');
  assert.deepEqual(r.splits, [{ from: 1, into: 2 }]);
  const same = splitLongParts([parts[1]!], sc, tl);
  assert.equal(same.parts.length, 1);
}
assert.equal(parseRecapLine('ok {"recap":"Acordei casada com um morto que abriu os olhos."}'), 'Acordei casada com um morto que abriu os olhos.');
assert.equal(parseRecapLine('{"recap":"..."}'), undefined);
assert.equal(parseRecapLine('nada'), undefined);
assert.ok(recapLinePrompt({ part: 1, from: 0, to: 9, scenes: ['a'] }, [{ id: 'a', shots: [{ speaker: 'JÚLIA', line: 'Onde estou?', thought: true }] }] as never[], 'JÚLIA').includes('JÚLIA (pensando): "Onde estou?"'));
/* montagem em episódios: prazo maior que o da rota (a voz clonada espera a fila da GPU) */
assert.equal(stepTimeoutSec({ id: 'edit', kind: 'edit', timeoutSec: 1800, params: { episodes: true } }, 830), 3600 + 7 * 900);
assert.equal(stepTimeoutSec({ id: 'edit', kind: 'edit', timeoutSec: 1800 }, 830), 1800);
/* Guru: clipe deitado ou mudo é recusado */
assert.match(guruClipDefect('9:16', 1280, 720, true) ?? '', /propor/);
assert.match(guruClipDefect('9:16', 720, 1280, false) ?? '', /sem som/);
assert.equal(guruClipDefect('9:16', 720, 1280, false, false), undefined);
assert.equal(guruClipDefect('9:16', 768, 1376, true), undefined);
assert.equal(guruClipDefect('16:9', 1280, 720, true), undefined);
/* metadados: capítulos da montagem real */
{
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-cap-'));
  assert.equal(episodeChaptersNote({ outDir: d, project: { scenes: [] } }), '');
  fs.mkdirSync(path.join(d, 'partes')); fs.mkdirSync(path.join(d, 'episodios'));
  fs.writeFileSync(path.join(d, 'partes', 'capitulos-youtube.txt'), '0:00 EPISÓDIO 1\n1:46 EPISÓDIO 2\n');
  fs.writeFileSync(path.join(d, 'episodios', 'episodios.json'), JSON.stringify({ episodes: [{ scenes: ['a'] }, { scenes: ['b'] }] }));
  const n = episodeChaptersNote({ outDir: d, project: { scenes: [{ id: 'a', title: 'O ritual' }, { id: 'b', title: 'Acordou' }] } });
  assert.ok(n.includes('tem 2 episódios') && n.includes('1:46 EPISÓDIO 2 — cenas: Acordou'));
}
/* editor: só os episódios da última montagem que existem no disco, e a compilação no fim */
{
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-eps-'));
  assert.deepEqual(finishedEpisodes(d), []);
  fs.mkdirSync(path.join(d, 'partes')); fs.mkdirSync(path.join(d, 'episodios'));
  for (const n of ['episodio-1.mp4', 'episodio-2.mp4', 'episodio-9.mp4']) fs.writeFileSync(path.join(d, 'episodios', n), 'x');
  fs.writeFileSync(path.join(d, 'partes', 'compilado-youtube.mp4'), 'x');
  fs.writeFileSync(path.join(d, 'episodios', 'episodios.json'), JSON.stringify({ episodes: [1, 2, 3].map((part) => ({ part, file: `episodio-${part}.mp4` })) }));
  assert.deepEqual(finishedEpisodes(d).map((e) => e.label), ['Episódio 1', 'Episódio 2', 'Compilação 16:9']);
}
/* CTA do fim do episódio: protagonista + comenta "parte N+1" + segue; artigo pelo gênero */
{
  assert.equal(displayName('JÚLIA MARIA'), 'Júlia Maria');
  assert.equal(genderOf('22 years old, navy blue Victorian gown — voz: feminina, 22 anos'), 'f');
  assert.equal(genderOf('26 years old, tall muscular build, beard — voz: masculina'), 'm');
  assert.equal(genderOf('pessoa'), undefined);
  const c = episodeCta({ who: 'JÚLIA', gender: 'f', next: 2 });
  assert.equal(c.say, 'Quer ver a reação da Júlia? Comenta "parte 2" e segue para não perder.');
  assert.deepEqual(c.lines, ['QUER VER A REAÇÃO DA JÚLIA?', 'COMENTA "PARTE 2" E SEGUE']);
  assert.ok(episodeCta({ who: 'ERNESTO', gender: 'm', next: 5 }).say.startsWith('Quer ver a reação do Ernesto?'));
  assert.ok(episodeCta({ who: 'KIM', next: 3 }).say.startsWith('Quer ver a reação de Kim?'));
  assert.ok(episodeCta({ next: 3 }).say.startsWith('Quer ver o que acontece agora?'));
  assert.ok(episodeCta({ who: 'ANNA', next: 4, language: 'en' }).say.includes('Comment "part 4"'));
  /* pergunta ligada ao gancho: substitui a reação; longa vira 2 linhas + o pedido */
  const h = episodeCta({ who: 'REN', gender: 'm', next: 3, hook: 'O que o Ren vai fazer com o segredo do Genta?' });
  assert.equal(h.say, 'O que o Ren vai fazer com o segredo do Genta? Comenta "parte 3" e segue para não perder.');
  assert.equal(h.lines.length, 3); assert.equal(h.lines[2], 'COMENTA "PARTE 3" E SEGUE');
  assert.deepEqual(splitLine('O QUE O REN VAI FAZER COM O SEGREDO DO GENTA?'), ['O QUE O REN VAI FAZER', 'COM O SEGREDO DO GENTA?']);
  assert.deepEqual(splitLine('CURTA?'), ['CURTA?']);
  assert.equal(parseCtaHook('ok {"cta":"Será que a mãe do Ren sabia de tudo"}'), 'Será que a mãe do Ren sabia de tudo?');
  assert.equal(parseCtaHook('{"cta":"Oi?"}'), undefined);
  assert.equal(parseCtaHook('nada'), undefined);
  const pr = ctaHookPrompt({ part: 1, from: 0, to: 70, scenes: ['s01', 's02', 's03'] }, { part: 2, from: 70, to: 140, scenes: ['s15'] }, scenes, 'JUDITH');
  assert.ok(pr.includes('s03') && pr.includes('NÃO revele') && pr.includes('Judith') && pr.includes('{"cta"'));
}
/* área segura do Reels: 1080x1920 → x 65..929, y 269..1248; a fonte cabe na largura */
{
  const b = reelsBox(1080, 1920);
  assert.deepEqual([b.x0, b.x1, b.y0, b.y1], [65, 929, 269, 1248]);
  assert.equal(b.x, '65+(864-text_w)/2');
  assert.ok(fitFont('COMENTA "PARTE 12" E SEGUE', 73, b.width) * 'COMENTA "PARTE 12" E SEGUE'.length * 0.6 <= b.width);
  assert.equal(fitFont('OI', 73, b.width), 73);
  /* caso real: a 2ª linha passava da margem esquerda (fonte 57 com ~925 px numa caixa de 864) */
  const ln = 'DESSA EMBOSCADA NO PÁTIO?';
  assert.ok(fitFont(ln, 67, b.width) * 0.64 * ln.length <= b.width, 'cabe com a largura medida no quadro');
  assert.ok(textEm('MMMM') > textEm('IIII'));
  assert.ok(REELS_SAFE.bottom >= 0.3 && REELS_SAFE.right > REELS_SAFE.left);
}
/* publicação: episódios nas redes curtas; YouTube = compilação 16:9 + episódios como Shorts; sem episódios = final.mp4 */
{
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-pub-'));
  const meta = { title: 'Ressuscitei meu marido', description: 'desc', tags: ['drama'], thumbnail: path.join(d, 'thumbnail.png') };
  assert.deepEqual(publishItems(d, 'tiktok', meta).map((x) => x.kind), ['final']);
  fs.mkdirSync(path.join(d, 'partes')); fs.mkdirSync(path.join(d, 'episodios'));
  for (const n of ['episodio-1.mp4', 'episodio-2.mp4']) fs.writeFileSync(path.join(d, 'episodios', n), 'x');
  fs.writeFileSync(path.join(d, 'episodios', 'episodios.json'), JSON.stringify({ episodes: [1, 2].map((part) => ({ part, file: 'episodio-' + part + '.mp4' })) }));
  for (const pl of ['tiktok', 'instagram', 'facebook', 'kwai'] as const) {
    const it = publishItems(d, pl, meta);
    assert.deepEqual(it.map((x) => x.title), ['Ressuscitei meu marido — Episódio 1', 'Ressuscitei meu marido — Episódio 2']);
  }
  assert.deepEqual(publishItems(d, 'youtube', meta).map((x) => x.kind), ['episode', 'episode']);
  fs.writeFileSync(path.join(d, 'partes', 'compilado-youtube.mp4'), 'x');
  const yt = publishItems(d, 'youtube', meta);
  assert.deepEqual(yt.map((x) => x.kind), ['compilation', 'episode', 'episode']);
  assert.equal(yt[0]!.title, 'Ressuscitei meu marido');
  assert.ok(yt[0]!.file.endsWith('compilado-youtube.mp4'));
  assert.equal(yt[1]!.title, 'Ressuscitei meu marido — Episódio 1 #shorts');
  assert.ok(yt[1]!.description.endsWith('#shorts'));
  assert.ok(publishItems(d, 'youtube', { ...meta, title: 'x'.repeat(120) }).every((x) => x.title.length <= 100));
}
console.log('episodes split ok');
