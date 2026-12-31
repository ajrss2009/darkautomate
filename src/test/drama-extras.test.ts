import * as assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import { dramaticSfxPlan } from '../main/sfx';
import { nameCardPlan, viggleSigmas, storyboardCleanPrompt, parseRemakeSet, parseTextBoxes, delogoRect, scriptSpeechWords, isCreatureLook, continuousShots, featherFilter, stripWardrobe, crowdAsked, kreaIdentPrompt } from '../main/executors';
import { withDramaExtras, withMusicStep } from '../main/engine';
import { nameCardFilters } from '../main/ffmpeg';
import { BUILTIN_SKILLS as SKILLS } from '../main/skills-builtin';
import { ROUTES } from '../main/presets';

/* efeitos só nos momentos dramáticos: no máximo 1 em 4, nunca vizinhas, gancho no fim */
{
  const sc = (id: string, narration: string, durationSec = 5) => ({ id, narration, visualIntent: '', title: '', durationSec });
  const scenes = [sc('s1', 'Bom dia, querida.'), sc('s2', 'Eu descobri o seu segredo: você está grávida!'), sc('s3', 'O quê?'), sc('s4', 'Ela deu um tapa na cara dele.'),
    sc('s5', 'Vamos jantar.'), sc('s6', 'Ele ameaça contar a verdade.'), sc('s7', 'Tudo bem.'), sc('s8', 'Quem é você de verdade?', 6)];
  const plan = dramaticSfxPlan(scenes);
  assert.ok(plan.has('s2'), 'revelação ganha efeito');
  assert.equal(plan.get('s2')![0]!.name, 'impact');
  assert.equal(plan.get('s8')![0]!.name, 'riser', 'gancho final');
  assert.ok(Math.abs(plan.get('s8')![0]!.at! - 3.9) < 0.01);
  assert.ok(!plan.has('s1') && !plan.has('s5') && !plan.has('s7'), 'cenas calmas sem efeito');
  assert.ok(plan.size - 1 <= Math.ceil(scenes.length / 4), 'no máximo 1 em 4');
  const ids = [...plan.keys()].map((k) => scenes.findIndex((s) => s.id === k)).sort((a, b) => a - b);
  for (let i = 1; i < ids.length; i++) assert.ok(ids[i]! - ids[i - 1]! > 1, 'nunca duas seguidas');
  console.log('ok   efeitos nos momentos dramáticos:', [...plan.entries()].map(([k, v]) => `${k}=${v[0]!.name}`).join(' '));
}

/* nome do personagem na primeira fala de cada pessoa do elenco */
{
  const p = { characters: [
    { id: 'ross', name: 'ROSS', kind: 'pessoa', look: '', description: 'o herdeiro desconfiado' },
    { id: 'leslie', name: 'Leslie Kirby', kind: 'pessoa', look: '' },
    { id: 'ponte', name: 'A Ponte', kind: 'outro', look: '' },
  ] } as never;
  const m = nameCardPlan(p, [{ id: 's1', speaker: 'ROSS' }, { id: 's2', speaker: 'LESLIE' }, { id: 's3', speaker: 'ROSS' }, { id: 's4', speaker: 'NARRADOR' }] as never);
  assert.deepEqual([...m.keys()], ['s1', 's2']);
  assert.deepEqual(m.get('s1'), { name: 'ROSS', role: 'o herdeiro desconfiado' });
  assert.equal(m.get('s2')!.name, 'Leslie Kirby', 'casa pelo primeiro nome');
  console.log('ok   nome do personagem ao aparecer');
}

/* rota: trilha opcional e etapa de efeitos */
{
  const st = (id: string, kind: string, dependsOn: string[] = []) => ({ id, kind, enabled: true, dependsOn, bindings: [] }) as never;
  const route = { id: 'remix-video-referencia', steps: [st('scene_plan', 'scene_plan'), st('video', 'video', ['scene_plan']), st('music', 'music', ['scene_plan']), st('edit', 'edit', ['video', 'music'])] } as { id: string; steps: Array<{ id: string; kind: string; dependsOn?: string[]; params?: Record<string, unknown> }> };
  const off = withDramaExtras(route as never, { musicOff: true }) as typeof route;
  assert.deepEqual(off.steps.map((s) => s.id), ['scene_plan', 'video', 'edit'], 'sem trilha: etapa de música sai');
  assert.deepEqual(off.steps.find((s) => s.id === 'edit')!.dependsOn, ['video']);
  assert.equal((withMusicStep({ id: 'quadrinho-dinamico', steps: [st('scene_plan', 'scene_plan'), st('edit', 'edit')] } as never, { skillId: 'quadrinho-dinamico', musicOff: true } as never) as { steps: unknown[] }).steps.length, 2, 'sem trilha: não inclui a automática');
  const fx = withDramaExtras(route as never, { dramaSfx: true }) as typeof route;
  assert.deepEqual(fx.steps.map((s) => s.id), ['scene_plan', 'video', 'music', 'sfx', 'edit']);
  assert.equal(fx.steps.find((s) => s.id === 'sfx')!.params!['dramatic'], true);
  assert.deepEqual(fx.steps.find((s) => s.id === 'edit')!.dependsOn, ['video', 'music', 'sfx']);
  assert.equal(withDramaExtras(route as never, {}), route, 'sem opções: não mexe');
  console.log('ok   trilha opcional e efeitos dramáticos na rota');
}

/* skill e rota do remix de microdrama */
{
  const k = SKILLS.find((s: { id: string }) => s.id === 'remix-microdrama');
  assert.ok(k, 'skill remix-microdrama');
  assert.equal(k!.aspect, '9:16'); assert.ok(k!.nameCards && k!.dramaSfx, 'nome e efeitos de impacto: ligados por padrão (desmarcáveis no projeto)'); assert.equal(k!.routeId, 'remix-microdrama');
  const r = ROUTES.find((x) => x.id === 'remix-microdrama');
  assert.ok(r, 'rota remix-microdrama');
  const m = r!.steps.find((s) => s.kind === 'music')!;
  assert.equal((m.bindings[0] as { workflow?: string }).workflow, 'yue2-text2music.json');
  assert.ok(SKILLS.filter((s: { id: string; nameCards?: boolean; dramaSfx?: boolean }) => s.nameCards || s.dramaSfx).every((s: { id: string }) => /microdrama|serie-cinematografica|lutas/.test(s.id)), 'só microdrama, série cinematográfica e lutas ligam nome/efeitos sozinhas');
  console.log('ok   skill e rota do remix de microdrama');
}

/* cartela renderiza de verdade no ffmpeg */
{
  const ffmpeg = process.env['FFMPEG'] || 'ffmpeg';
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'namecard-'));
  const file = path.join(dir, 'n.txt'); fs.writeFileSync(file, 'LESLIE'); const sub = path.join(dir, 'r.txt'); fs.writeFileSync(sub, 'a herdeira');
  const vf = ['format=yuv420p', ...nameCardFilters({ file, subFile: sub }, 4, 1080, 1920)].join(',');
  const out = path.join(dir, 'o.png');
  const r = spawnSync(ffmpeg, ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=gray:s=1080x1920:r=30:d=4', '-vf', vf, '-ss', '1.5', '-frames:v', '1', out]);
  if (r.error) console.log('pulado (sem ffmpeg no PATH)');
  else { assert.equal(r.status, 0, String(r.stderr)); assert.ok(fs.statSync(out).size > 1000); console.log('ok   cartela do nome no ffmpeg'); }
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log('drama-extras tests: OK');

/* HQ: plano de longe ou de costas não ganha regra de conversa e a fala vai sem boca */
{
  const { distantShot, buildRef2vPrompt } = require('../main/h3-ref2v') as typeof import('../main/h3-ref2v');
  assert.equal(distantShot({ framing: 'extreme wide shot', action: 'x' }), true);
  assert.equal(distantShot({ framing: 'wide shot', action: 'Three people in frame seen from behind walking' }), true);
  assert.equal(distantShot({ framing: 'wide shot', action: 'Small distant figures in the canyon' }), true);
  assert.equal(distantShot({ framing: 'medium shot', action: 'COWBOY looks at INDÍGENA' }), false);
  const pics = [{ role: 'character', name: 'COWBOY', retention: 'fully_preserved' }, { role: 'character', name: 'INDÍGENA', retention: 'fully_preserved' }] as never;
  const far = buildRef2vPrompt({ language: 'pt-BR', durationSec: 4, pictures: pics, shots: [{ t: 0, framing: 'extreme wide shot', action: 'Small distant figures: COWBOY and INDÍGENA', speaker: 'COWBOY', line: 'Esse cânion parece infinito.' }] } as never);
  assert.ok(!/face each other|eye to eye|never looks into the camera/.test(far), 'sem regra de conversa no plano de longe');
  assert.ok(/off-screen voiceover/.test(far) && /faces not visible/.test(far));
  const near = buildRef2vPrompt({ language: 'pt-BR', durationSec: 4, pictures: pics, shots: [{ t: 0, framing: 'two-shot', action: 'COWBOY and INDÍGENA', speaker: 'COWBOY', line: 'Oi.' }] } as never);
  assert.ok(/face each other/.test(near), 'plano próximo mantém a conversa');
  console.log('ok   HQ: plano de longe/de costas sem regra de conversa');
}

/* VOZ DE PENSAMENTO: H3 com boca fechada, trechos com eco na montagem */
{
  const { buildRef2vPrompt, normalizeShots } = require('../main/h3-ref2v') as typeof import('../main/h3-ref2v');
  const { thoughtRanges, isThought } = require('../main/executors') as typeof import('../main/executors');
  const { thoughtVoice } = require('../main/ffmpeg') as typeof import('../main/ffmpeg');
  assert.equal(normalizeShots([{ t: 0, line: 'x', thought: true }])![0]!.thought, true);
  const pics = [{ role: 'character', name: 'LESLIE', retention: 'fully_preserved' }, { role: 'character', name: 'ROSS', retention: 'fully_preserved' }] as never;
  const pr = buildRef2vPrompt({ language: 'pt-BR', durationSec: 5, pictures: pics, shots: [{ t: 0, framing: 'close-up', action: 'LESLIE looks out the window', speaker: 'LESLIE', line: 'Ele não pode saber.', thought: true }] } as never);
  assert.ok(/lips remain completely closed/.test(pr) && /inner-voice/.test(pr), 'pensamento com boca fechada');
  assert.ok(!/Only LESLIE moves the lips|face each other|eyes stay on the person/.test(pr), 'sem fala nem conversa');
  assert.deepEqual(thoughtRanges({ thought: true } as never, 4), [[0, 4]]);
  assert.deepEqual(thoughtRanges({ shots: [{ t: 0, line: 'a' }, { t: 2, line: 'b', thought: true }, { t: 3.5, line: 'c' }] } as never, 5), [[2, 3.5]]);
  assert.equal(isThought({ shots: [{ line: 'a', thought: true }] } as never), true);
  assert.equal(isThought({ shots: [{ line: 'a', thought: true }, { line: 'b' }] } as never), false);
  const ffmpeg = process.env['FFMPEG'] || 'ffmpeg';
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'thought-'));
  const src = path.join(dir, 'in.wav'), out = path.join(dir, 'out.wav');
  const g = spawnSync(ffmpeg, ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'sine=f=440:d=3', '-ac', '2', src]);
  if (g.error) console.log('pulado (sem ffmpeg no PATH)');
  else {
    void thoughtVoice(ffmpeg, src, out, [[1, 2]]).then(() => {
      assert.ok(fs.statSync(out).size > 1000);
      fs.rmSync(dir, { recursive: true, force: true });
      console.log('ok   voz de pensamento: eco no ffmpeg');
    }, (e) => { console.error(e); process.exit(1); });
  }
  console.log('ok   voz de pensamento: H3 de boca fechada e trechos de eco');
}

/* pensamento no H3: o pedido da 2ª passada sai sem a fala */
{
  const { silentThoughtPrompt } = require('../main/executors') as typeof import('../main/executors');
  const p = "A medium shot. COWBOY stays silent, lost in thought, mouth closed. COWBOY (S1) is heard thinking, as an inner-voice off-screen voiceover <d>[Portuguese] Gwendoline. Se eu pudesse.</d> while COWBOY's lips remain completely closed the whole time. overall_soundscape: wind.";
  const s = silentThoughtPrompt(p)!;
  assert.ok(s && !/<d>|Gwendoline|heard thinking/.test(s) && /Nobody speaks/.test(s) && /overall_soundscape: wind/.test(s) && /lost in thought/.test(s), s);
  assert.equal(silentThoughtPrompt('COWBOY (S1) says <d>[Portuguese] oi</d>.'), undefined);
  console.log('ok   pensamento no H3: 2ª passada sem fala');
}

/* folha 3/4: acha a cabeça das duas figuras no fundo branco */
{
  const { sheetHeads, faceFile, sheetFile } = require('../main/story-refs') as typeof import('../main/story-refs');
  const W = 200, H = 100; const px = new Uint8Array(W * H).fill(250);
  const fig = (cx: number) => { for (let y = 10; y < 95; y++) { const half = y < 22 ? 6 : 12; for (let x = cx - half; x <= cx + half; x++) px[y * W + x] = 60; } };
  fig(50); fig(150);
  const hs = sheetHeads(px, W, H);
  assert.equal(hs.length, 2);
  assert.ok(hs[0]!.y <= 10 && hs[0]!.y + hs[0]!.h <= 26 && hs[0]!.x < 50 && hs[0]!.x + hs[0]!.w > 50, JSON.stringify(hs));
  assert.ok(hs[1]!.x >= 100 && hs[1]!.x < 150, JSON.stringify(hs));
  assert.ok(/--rosto\.png$/.test(faceFile('/p', 'ANA')) && /--folha\.png$/.test(sheetFile('/p', 'ANA', 'red dress')) && sheetFile('/p', 'ANA', 'red dress') !== sheetFile('/p', 'ANA'));
  console.log('ok   folha 3/4: cabeças das duas figuras');
}
{
  /* figuras fora do meio (uma bem à esquerda, outra no centro-direita) e fundo cinza claro */
  const { sheetHeads } = require('../main/story-refs') as typeof import('../main/story-refs');
  const W = 300, H = 120; const px = new Uint8Array(W * H).fill(215);
  const fig = (cx: number) => { for (let y = 8; y < 115; y++) { const half = y < 24 ? 7 : 14; for (let x = cx - half; x <= cx + half; x++) px[y * W + x] = 90; } };
  fig(40); fig(170);
  const hs = sheetHeads(px, W, H);
  assert.equal(hs.length, 2, JSON.stringify(hs));
  assert.ok(hs[0]!.x < 40 && hs[0]!.x + hs[0]!.w > 40 && hs[1]!.x < 170 && hs[1]!.x + hs[1]!.w > 170 && hs[1]!.h < 30, JSON.stringify(hs));
  console.log('ok   folha 3/4: figuras fora do meio');
}
{
  /* folha 3/4: só UMA vista vai ao vídeo (frente ou costas) */
  const { sheetView } = require('../main/story-refs') as typeof import('../main/story-refs');
  const ffmpeg = process.env['FFMPEG'] || 'ffmpeg';
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'folha-'));
  const sheet = path.join(dir, 'ana--folha.png');
  const g = spawnSync(ffmpeg, ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=white:s=640x360,drawbox=x=120:y=40:w=60:h=300:color=black:t=fill,drawbox=x=440:y=40:w=60:h=300:color=black:t=fill', '-frames:v', '1', sheet]);
  if (g.error) console.log('pulado (sem ffmpeg)');
  else {
    const f = sheetView({ ffmpeg } as never, sheet, 'front'), b = sheetView({ ffmpeg } as never, sheet, 'back');
    assert.ok(/--folha--frente\.png$/.test(f) && /--folha--costas\.png$/.test(b) && fs.existsSync(f) && fs.existsSync(b), f + ' ' + b);
    fs.rmSync(dir, { recursive: true, force: true });
    console.log('ok   folha 3/4: uma vista só (frente/costas)');
  }
}

/* nome com acento no fim (TAINÁ): \b do JS não vê "Á" como letra e a personagem ficava sem foto (H3 clonava outro) */
{
  const { castInShots } = require('../main/story-refs') as typeof import('../main/story-refs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cast-acento-'));
  fs.mkdirSync(path.join(dir, 'assets'));
  fs.writeFileSync(path.join(dir, 'assets', 'assets.md'), '## Personagens fixos\n- **LUCAS**: 24-year-old man\n- **TAINÁ**: 22-year-old woman\n- **JOSÉ**: 40-year-old man\n');
  const names = castInShots(dir, { speaker: 'LUCAS', shots: [{ speaker: 'LUCAS', action: 'Three people in frame: LUCAS, TAINÁ, and José wade into the river.' }] as never }).map((c) => c.name);
  assert.deepEqual(names, ['LUCAS', 'TAINÁ', 'JOSÉ']);
  assert.deepEqual(castInShots(dir, { speaker: 'LUCAS', shots: [{ speaker: 'LUCAS', action: 'LUCAS alone, TAINÁS hat on the ground' }] as never }).map((c) => c.name), ['LUCAS']);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('ok   elenco: nome com acento (TAINÁ) recebe foto');
}

/* mesmo nome, outra época: o LUCAS de terno (drama de hoje) não vira o LUCAS do faroeste */
{
  const { lookConflict, lookEra } = require('../main/characters') as typeof import('../main/characters');
  const modern = '25-year-old very handsome man, athletic lean build, dark brown hair, wearing a tailored dark charcoal suit, crisp white shirt, black blazer, and silver wristwatch.';
  const west = '24-year-old lean, athletic young man, sun-tanned skin, messy dark brown hair under a dusty wide-brimmed felt hat, worn tan canvas shirt, leather vest, dark trousers, battered riding boots.';
  assert.equal(lookEra(modern), 'modern');
  assert.equal(lookEra(west), 'period');
  assert.equal(lookEra('young woman with long black hair'), undefined);
  assert.equal(lookConflict(modern, west), true);
  assert.equal(lookConflict(modern, modern.replace('25', '26')), false);
  console.log('ok   biblioteca: mesmo nome em outra época = outro personagem');
}

/* página de gibi em vídeo realista: o quadro vira filmagem real (chuva desenhada em riscos aparecia no vídeo) */
{
  const { buildRef2vPrompt } = require('../main/h3-ref2v') as typeof import('../main/h3-ref2v');
  const pics = [{ role: 'panel', retention: 'partially_preserved', file: 'p.png' }];
  const shots = [{ t: 0, framing: 'wide shot', action: 'HENRIQUE stands in the storm' }];
  const real = buildRef2vPrompt({ language: 'pt-BR', durationSec: 4, pictures: pics, shots } as never);
  assert.ok(/rendered as real photographed footage[^;.]*real falling rain/.test(real), real);
  assert.ok(!/streak|balloon|lettering|hatching/i.test(real), 'não cita o que não deve aparecer');
  const drawn = buildRef2vPrompt({ language: 'pt-BR', durationSec: 4, style: '2D comic book animation, ink outlines', pictures: pics, shots } as never);
  assert.ok(!/real photographed footage/.test(drawn));
  console.log('ok   quadro de gibi: vira filmagem real só em vídeo realista');
}

/* gibi em vídeo realista: o quadro vai desfocado (guia) e o prompt diz que é só layout */
{
  const { comicGuide, liveActionStory } = require('../main/story-refs') as typeof import('../main/story-refs');
  const { buildRef2vPrompt } = require('../main/h3-ref2v') as typeof import('../main/h3-ref2v');
  assert.equal(liveActionStory({ idea: 'Transforme para realista. Cinematográfico.' } as never), true);
  assert.equal(liveActionStory({ idea: 'x', videoStyle: '2D cartoon' } as never), false);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'comic-guide-'));
  const src = path.join(dir, 'p.png');
  spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'testsrc=size=320x240', '-frames:v', '1', src]);
  const g = comicGuide({ ffmpeg: 'ffmpeg' } as never, src);
  assert.ok(g && /\.comicguide2\.jpg$/.test(g) && fs.existsSync(g), String(g));
  const pr = buildRef2vPrompt({ language: 'pt-BR', durationSec: 4, pictures: [{ role: 'panel', retention: 'weak_reference', note: 'comic-guide' }], shots: [{ t: 0, framing: 'wide shot', action: 'HENRIQUE in the storm' }] } as never);
  assert.ok(/blurred layout of the comic panel, a weak reference/.test(pr) && /real photographed live-action footage/.test(pr), pr);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('ok   gibi em vídeo realista: guia desfocado do quadro');
}

/* ➕ Parte 2: nome, número e ideia da continuação */
{
  const { nextPartName, partNumber, nextPartIdea, NEXT_PART_KEEP } = require('../shared/next-part') as typeof import('../shared/next-part');
  assert.equal(nextPartName('Quatro Dedos parte 1'), 'Quatro Dedos parte 2');
  assert.equal(nextPartName('Quatro Dedos Parte 9'), 'Quatro Dedos Parte 10');
  assert.equal(nextPartName('Quatro Dedos'), 'Quatro Dedos parte 2');
  assert.equal(partNumber('Quatro Dedos'), 1);
  const idea = nextPartIdea({ name: 'Quatro Dedos parte 1', idea: 'Transforme para realista.', scenes: [{ narration: 'Voltei!' }, { title: 'Fim' }] } as never);
  assert.ok(/^Transforme para realista\.\nCONTINUAÇÃO de "Quatro Dedos parte 1"/.test(idea) && /terminou com: Voltei! \/ Fim/.test(idea), idea);
  const again = nextPartIdea({ name: 'Quatro Dedos parte 2', idea, scenes: [] } as never);
  assert.equal((again.match(/CONTINUAÇÃO/g) ?? []).length, 1, again);
  assert.ok(NEXT_PART_KEEP.includes('characters') && NEXT_PART_KEEP.includes('route'));
  assert.ok(/Personagens, cenários ou objetos NOVOS/.test(idea), idea);
  assert.ok(NEXT_PART_KEEP.includes('visualStyle') && NEXT_PART_KEEP.includes('remixMode') && NEXT_PART_KEEP.includes('skill') && NEXT_PART_KEEP.includes('routeId') && NEXT_PART_KEEP.includes('watermark'));
  for (const k of ['scenes', 'storyboard', 'refVideo', 'refScript', 'production', 'log', 'series', 'derivedFrom']) assert.ok(!(NEXT_PART_KEEP as readonly string[]).includes(k), k);
  console.log('ok   ➕ Parte 2: nome, ideia e campos herdados');
}

/* ➕ Parte 2: leva retratos, cenários, objetos e estilo (não o material de origem); remix pega o vídeo novo; elenco aceita gente nova */
{
  const { nextPartAssets, splitNextPartFiles } = require('../shared/next-part') as typeof import('../shared/next-part');
  const { charactersPrompt } = require('../main/characters') as typeof import('../main/characters');
  const keep = nextPartAssets([
    { file: 'ref-1.mp4', kind: 'video', use: 'reference' }, { file: 'style-reference.jpg', kind: 'image', use: 'reference' },
    { file: 'characters/clara-3.png', kind: 'image', use: 'character', character: 'CLARA' }, { file: 'locations/hotel.png', kind: 'image', use: 'reference' },
    { file: 'props/relogio.png', kind: 'image', use: 'reference' }, { file: 'sheets/ref-1-01.jpg', kind: 'image', use: 'reference' },
    { file: 'pagina-07.jpg', kind: 'image', use: 'scene' }, { file: 'roteiro.txt', kind: 'text', use: 'reference' },
  ] as never).map((a) => a.file);
  assert.deepEqual(keep, ['style-reference.jpg', 'characters/clara-3.png', 'locations/hotel.png', 'props/relogio.png']);
  assert.deepEqual(splitNextPartFiles(['C:/x/notas.txt', 'C:/x/parte2.mp4', 'C:/x/b.mp4'], true), { refVideoFile: 'C:/x/parte2.mp4', attachFiles: ['C:/x/notas.txt', 'C:/x/b.mp4'] });
  assert.deepEqual(splitNextPartFiles(['C:/x/p1.jpg', 'C:/x/clipe.mp4'], false), { refVideoFile: undefined, attachFiles: ['C:/x/p1.jpg', 'C:/x/clipe.mp4'] });
  const cast = [{ id: 'clara', name: 'CLARA', kind: 'pessoa', look: 'red hair' }] as never;
  const first = charactersPrompt({ characters: cast }, 'asset_design');
  const cont = charactersPrompt({ characters: cast, continuationOf: { id: 'a', name: 'Natal parte 1', part: 2 } }, 'asset_design');
  assert.ok(/não invente outros protagonistas/.test(first) && !/ACRESCENTE/.test(first), first);
  assert.ok(!/não invente outros/.test(cont) && /elenco de "Natal parte 1"/.test(cont) && /personagens NOVOS só se o roteiro, o gibi ou o storyboard/.test(cont) && /ACRESCENTE/.test(cont), cont);
  console.log('ok   ➕ Parte 2: assets copiados, vídeo do remix e personagens novos permitidos');
}

/* gibi com quadro desfocado: a chuva do cenário vira chuva visível no texto */
{
  const { buildRef2vPrompt } = require('../main/h3-ref2v') as typeof import('../main/h3-ref2v');
  const pics = [{ role: 'panel', retention: 'weak_reference', note: 'comic-guide' }];
  const rain = buildRef2vPrompt({ language: 'pt-BR', durationSec: 4, setting: 'Torrential rain at night.', pictures: pics, shots: [{ t: 0, framing: 'close-up', action: 'TAINÁ glares' }] } as never);
  assert.ok(/Heavy real rain pours down/.test(rain) && !/where each figure stands/.test(rain), rain);
  const dry = buildRef2vPrompt({ language: 'pt-BR', durationSec: 4, setting: 'Harsh midday sun.', pictures: pics, shots: [{ t: 0, framing: 'close-up', action: 'TAINÁ glares' }] } as never);
  assert.ok(!/real rain|snow falls/i.test(dry));
  console.log('ok   gibi desfocado: chuva do cenário aparece no texto');
}

/* guia de gibi sem balão nem borda; depois da tempestade não chove; cavaleiro sem clone */
{
  const { comicGuide } = require('../main/story-refs') as typeof import('../main/story-refs');
  const { buildRef2vPrompt } = require('../main/h3-ref2v') as typeof import('../main/h3-ref2v');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'comic-balloon-'));
  const src = path.join(dir, 'b.png');
  /* quadro marrom com borda branca e um balão branco grande no alto */
  spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=0x6a4a30:size=400x300', '-vf', 'pad=440:340:20:20:white,drawbox=x=60:y=40:w=200:h=90:color=white:t=fill', '-frames:v', '1', src]);
  const g = comicGuide({ ffmpeg: 'ffmpeg' } as never, src)!;
  const raw = spawnSync('ffmpeg', ['-v', 'error', '-i', g, '-vf', 'scale=11:8,format=gray', '-f', 'rawvideo', '-']).stdout as Buffer;
  assert.ok(raw.length === 88 && Math.max(...raw) < 170, 'balão/borda ainda claros: ' + Math.max(...raw));
  fs.rmSync(dir, { recursive: true, force: true });
  const pics = [{ role: 'panel', retention: 'weak_reference', note: 'comic-guide' }];
  const post = buildRef2vPrompt({ language: 'pt-BR', durationSec: 4, setting: 'Damp post-storm clearing with low morning mist.', pictures: pics, shots: [{ t: 0, framing: 'wide shot', action: 'TAINÁ waits' }] } as never);
  assert.ok(!/real rain/.test(post), post);
  const ride = buildRef2vPrompt({ language: 'pt-BR', durationSec: 4, pictures: [{ role: 'character', name: 'LUCAS' }, { role: 'character', name: 'TAINÁ' }], shots: [{ t: 0, framing: 'wide shot', action: 'TAINÁ in the foreground turns as LUCAS rides Égua Ventania into the clearing.' }] } as never);
  assert.ok(/LUCAS is the rider and stays in the saddle/.test(ride) && !/TAINÁ is the rider/.test(ride), ride);
  console.log('ok   gibi: guia sem balão/borda, pós-tempestade seco, cavaleiro único');
}

/* plano vazio (insert do cenário): sem regra de olhar; corte no clipe mantém o mesmo lugar (niji s05) */
{
  const { buildRef2vPrompt, emptyShot } = require('../main/h3-ref2v') as typeof import('../main/h3-ref2v');
  assert.ok(emptyShot('Empty frame with no people: tall white-framed window') && !emptyShot('ELENA walks to the window'));
  const pics = [{ role: 'character', name: 'ELENA' }, { role: 'character', name: 'ARTHUR' }];
  const pr = buildRef2vPrompt({ language: 'pt-BR', durationSec: 6, pictures: pics, shots: [
    { t: 0, framing: 'wide shot', action: 'Empty frame with no people: tall window with dusty-rose curtains.', speaker: 'ELENA', line: 'Eu sou a condessa?', offscreen: true },
    { t: 2.5, framing: 'medium shot', action: 'Empty frame with no people: closer view of the curtains.', speaker: 'ARTHUR', line: 'São seus.', offscreen: true },
  ] } as never);
  assert.ok(!/face each other|eye to eye/.test(pr) && /same place: the same walls, windows/.test(pr), pr);
  const one = buildRef2vPrompt({ language: 'pt-BR', durationSec: 4, pictures: pics, shots: [{ t: 0, framing: 'wide shot', action: 'ELENA and ARTHUR stand by the window' }] } as never);
  assert.ok(!/same place: the same walls/.test(one));
  console.log('ok   plano vazio sem olhar; corte mantém o mesmo lugar');
}

/* quadrinho só de cenário com balões: o vazio vira abertura e quem fala aparece em cena (niji s05) */
{
  const { normalizeShots } = require('../main/h3-ref2v') as typeof import('../main/h3-ref2v');
  const two = normalizeShots([
    { t: 0, framing: 'wide shot', action: 'Empty frame with no people: tall window.', speaker: 'ELENA', line: 'Eu sou a condessa?', offscreen: true },
    { t: 2.5, framing: 'medium shot', action: 'Empty frame with no people: closer view of the curtains.', speaker: 'ARTHUR', line: 'São seus.', offscreen: true },
  ])!;
  assert.ok(/Empty frame/.test(two[0]!.action!) && two[0]!.line, 'abertura mantém o cenário e a 1ª fala');
  assert.ok(/ARTHUR and ELENA stand close together/.test(two[1]!.action!) && !two[1]!.offscreen && two[1]!.line === 'São seus.', JSON.stringify(two[1]));
  const one = normalizeShots([{ t: 0, framing: 'wide shot', action: 'Empty room, no people.', speaker: 'ELENA', line: 'Olá.', offscreen: true }])!;
  assert.ok(one.length === 2 && !one[0]!.line && one[1]!.t === 2 && one[1]!.line === 'Olá.' && /ELENA stands/.test(one[1]!.action!), JSON.stringify(one));
  const mixed = normalizeShots([{ t: 0, action: 'Empty frame with no people: window.' }, { t: 2, action: 'ELENA walks in', speaker: 'ELENA', line: 'Oi.' }])!;
  assert.ok(/^Empty frame/.test(mixed[0]!.action!) && mixed[1]!.action === 'ELENA walks in');
  console.log('ok   quadrinho vazio com balões: abertura + quem fala em cena');
}

/* morto em cena: não conversa, não é clonado em pé; "o corpo" sem nome vira o personagem morto (ressuscitei s05/s16) */
{
  const { buildRef2vPrompt, lifelessNames } = require('../main/h3-ref2v') as typeof import('../main/h3-ref2v');
  const { nameTheBody } = require('../main/story-refs') as typeof import('../main/story-refs');
  assert.deepEqual(lifelessNames(['Two people in frame: ERNE lies still in his light-gray suit on the dark stone altar at center'], ['ERNE', 'SACERDOTE']), ['ERNE']);
  const pics = [{ role: 'character', name: 'ERNE' }, { role: 'character', name: 'SACERDOTE' }];
  const pr = buildRef2vPrompt({ language: 'pt-BR', durationSec: 8, pictures: pics, shots: [
    { t: 0, framing: 'wide shot', action: 'Two people in frame: ERNE lies still on the dark stone altar at center, and SACERDOTE stands to the left.' },
    { t: 3, framing: 'medium close-up', action: 'SACERDOTE, one person in frame, speaking solemnly toward the altar off-screen right.', speaker: 'SACERDOTE', line: 'Descanse.' },
  ] } as never);
  assert.ok(/<Picture 1> is ERNE \(only the face, hair and outfit come from it; in the video ERNE is only the lifeless body/.test(pr) && /ERNE is a lifeless body in the whole video/.test(pr) && !/face each other/.test(pr) && /eyes stay on ERNE's lifeless body/.test(pr) && /ERNE is visible only as the lifeless body lying flat and still, never standing/.test(pr) && !/person SACERDOTE is talking to/.test(pr), pr);
  const proj = { characters: [{ name: 'ERNE' }, { name: 'SACERDOTE' }], scenes: [
    { id: 's05', shots: [{ t: 0, action: 'ERNE lies still on the dark stone altar.' }] },
    { id: 's16', shots: [{ t: 0, action: 'SACERDOTE, eyes fixed on the chest of the body off-screen right.' }] },
  ] };
  const named = nameTheBody(proj as never, os.tmpdir(), proj.scenes[1] as never);
  assert.ok(named && named.name === 'ERNE' && /chest of ERNE's lifeless body/.test(named.shots[0]!.action!), JSON.stringify(named));
  console.log('ok   morto em cena: corpo imóvel, olhar no corpo, "o corpo" ganha nome');
}

/* descrição pessoal sempre, também para pessoas */
{
  const { buildRef2vPrompt } = require('../main/h3-ref2v') as typeof import('../main/h3-ref2v');
  const pr = buildRef2vPrompt({ language: 'pt-BR', durationSec: 4, pictures: [{ role: 'character', name: 'ELENA' }], identities: [{ name: 'ELENA', look: '22-year-old woman, long black wavy hair, pale skin' }], wardrobe: 'ELENA wears deep purple gown', shots: [{ t: 0, action: 'ELENA smiles' }] } as never);
  assert.ok(/Identity stays exactly the same in every shot: ELENA is 22-year-old woman, long black wavy hair/.test(pr) && /ELENA wears deep purple gown/.test(pr), pr);
  console.log('ok   descrição pessoal e roupa sempre no prompt');
}

/* storyboard/imagem: nomes dos planos levam descrição e a roupa da cena vai junto */
{
  const { sceneCastText, sceneWardrobe } = require('../main/prompts') as typeof import('../main/prompts');
  const txt = sceneCastText({ visualIntent: 'A cold ritual hall', shots: [{ action: "ERNE's lifeless body on the altar" }, { action: 'x', speaker: 'SACERDOTE' }] } as never);
  assert.ok(/ERNE/.test(txt) && /SACERDOTE/.test(txt));
  assert.equal(sceneWardrobe({ wardrobe: { ERNE: 'light-gray Victorian suit.', SACERDOTE: 'dark hooded robe' } }), 'WARDROBE in this scene (exactly this outfit): ERNE wears light-gray Victorian suit; SACERDOTE wears dark hooded robe');
  assert.equal(sceneWardrobe({}), '');
  console.log('ok   storyboard/imagem: nomes dos planos e roupa da cena');
}

/* morto SEM foto: reconhecido pela descrição; nenhuma <Picture> dele */
{
  const { buildRef2vPrompt } = require('../main/h3-ref2v') as typeof import('../main/h3-ref2v');
  const pr = buildRef2vPrompt({ language: 'pt-BR', durationSec: 6, pictures: [{ role: 'character', name: 'SACERDOTE' }], identities: [{ name: 'ERNE', look: 'blond young man' }, { name: 'SACERDOTE', look: 'hooded man' }], shots: [
    { t: 0, framing: 'wide shot', action: 'ERNE lies still on the altar while SACERDOTE prays.' },
    { t: 3, framing: 'close-up', action: 'SACERDOTE points toward the altar.', speaker: 'SACERDOTE', line: 'Aqui.' },
  ] } as never);
  assert.ok(/ERNE is a lifeless body in the whole video/.test(pr) && !/Picture \d> is ERNE/.test(pr) && /ERNE is visible only as the lifeless body/.test(pr), pr);
  console.log('ok   morto sem foto: só pelo texto');
}

/* revisor achou clone em cena com corpo: só planos fechados, uma pessoa viva por plano */
{
  const { closeShotsForBody } = require('../main/h3-ref2v') as typeof import('../main/h3-ref2v');
  const shots = [
    { t: 0, framing: 'medium shot', action: "Two people in frame beside ERNE's lifeless body lying on the stone altar: SACERDOTE on the left points at ERNE's chest, speaking to PARENTE, who listens.", speaker: 'SACERDOTE', line: 'Aqui.' },
    { t: 3, framing: 'close-up', action: "SACERDOTE, one person in frame, eyes on ERNE's lifeless body.", speaker: 'SACERDOTE', line: 'No peito.' },
    { t: 6, framing: 'medium shot', action: 'PARENTE on the right lowers his hand.', speaker: 'PARENTE', line: 'Pronto.' },
  ];
  const c = closeShotsForBody(shots as never, ['ERNE', 'SACERDOTE', 'PARENTE'])!;
  assert.ok(c[0]!.framing === 'close-up' && /^ERNE's lifeless body lying still/.test(c[0]!.action!) && c[0]!.line === 'Aqui.' && c[0]!.offscreen === true, JSON.stringify(c[0]));
  assert.equal(c[1], shots[1]);
  assert.ok(/^PARENTE, the only living person/.test(c[2]!.action!));
  assert.equal(closeShotsForBody([{ t: 0, action: 'ELENA smiles' }] as never, ['ELENA']), undefined);
  console.log('ok   clone com corpo: só planos fechados');
}

/* revisor com o harness do projeto: lê o JSON da resposta e marca clone */
{
  const { judgeClipWith } = require('../main/vision') as typeof import('../main/vision');
  (async () => {
    let asked: string[] = [];
    const qa = await judgeClipWith(async (_p, imgs) => { asked = imgs; return 'Vi o ERNE deitado e em pé.\n```json\n{"floating_particles":false,"text_or_balloons":false,"people":[4,3,2],"same_look_pairs":1,"why":"ERNE deitado e em pé"}\n```'; },
      'C:/x/t1-folha.jpg', ['C:/x/t1-q1.jpg', 'C:/x/t1-q2.jpg', 'C:/x/t1-q3.jpg'], ['ERNE', 'SACERDOTE', 'PARENTE']);
    assert.ok(qa && qa.duplicates && !qa.particles && asked.length === 4 && /ERNE deitado e em pé/.test(qa.why), JSON.stringify(qa));
    const clean = await judgeClipWith(async () => '{"floating_particles":false,"text_or_balloons":false,"people":[2,1,1],"same_look_pairs":0,"why":"ok"}', 'a.jpg', ['b.jpg'], ['A', 'B']);
    assert.ok(clean && !clean.duplicates && clean.why === 'limpo', JSON.stringify(clean));
    console.log('ok   revisor com o harness do projeto');
  })().catch((e) => { console.error('FAIL revisor harness', e); process.exitCode = 1; });
}

/* gibi com troca de elenco: guia desfocado em qualquer estilo e regra de nomes novos */
{
  const { comicSwap } = require('../main/story-refs') as typeof import('../main/story-refs');
  const { buildRef2vPrompt } = require('../main/h3-ref2v') as typeof import('../main/h3-ref2v');
  const { h3ShotsRule } = require('../main/prompts') as typeof import('../main/prompts');
  assert.ok(comicSwap({ idea: 'Troque CONAN pelo MARLOCK e a mulher pela KYRA' }) && !comicSwap({ idea: 'Transforme para realista' }));
  const pr = buildRef2vPrompt({ language: 'pt-BR', durationSec: 4, pictures: [{ role: 'panel', retention: 'weak_reference', note: 'comic-swap' }], shots: [{ t: 0, action: 'MARLOCK grabs the RAT' }] } as never);
  assert.ok(/blurred layout of the original comic panel/.test(pr) && /never from this layout/.test(pr), pr);
  const rule = h3ShotsRule({ language: 'pt-BR', idea: 'Troque CONAN pelo MARLOCK', attachments: [{ kind: 'image', use: 'scene', file: 'p1.jpg' }] } as never);
  assert.ok(/HQ COM TROCA DE ELENCO/.test(rule));
  console.log('ok   gibi com troca de elenco: guia desfocado e nomes novos');
}

/* prompts do projeto em .txt na pasta do projeto */
{
  const { writeProjectPrompts } = require('../main/executors') as typeof import('../main/executors');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'proj-prompts-'));
  for (const [id, txt] of [['s10', 'dez'], ['s2', 'dois']]) { fs.mkdirSync(path.join(dir, 'scenes', id, 'prompts'), { recursive: true }); fs.writeFileSync(path.join(dir, 'scenes', id, 'prompts', 'video.txt'), txt); }
  writeProjectPrompts(dir, 'video', 'video');
  const out = fs.readFileSync(path.join(dir, 'prompts', 'videos.txt'), 'utf8');
  assert.ok(/^===== s2 =====\ndois\n\n===== s10 =====\ndez/.test(out), out);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('ok   prompts do projeto em prompts/videos.txt');
}

/* Guru Studio: prompt até 5000, proporção do projeto, 10 s, até 9 referências, Byte Seedance 2.5 */
{
  const g = require('../main/guru') as typeof import('../main/guru');
  const long = ('Uma frase longa da cena. ').repeat(400);
  const p = g.guruPrompt(long);
  assert.ok(p.length <= 5000 && p.endsWith('.'), String(p.length));
  assert.ok(g.guruAspect('9:16') === '9:16' && g.guruAspect('4:5') === '3:4' && g.guruAspect('16:9') === '16:9');
  const m = g.GURU_MODELS['seedance-2-5']!;
  assert.ok(g.guruSeconds(10, m) === 10 && g.guruSeconds(8, m) === 10 && g.guruSeconds(undefined, m) === 10);
  assert.ok(g.guruSeconds(6, m) === 10 && g.guruSeconds(5, m) === 5 && g.guruSeconds(4, m) === 5, 'arredonda para cima: a cena de 6 s não vira 5 s');
  /* referência estreita/larga demais ou pequena demais vai inteira numa tela com borda */
  assert.ok(g.guruFitBox(1280, 720) === null && g.guruFitBox(720, 1280) === null, 'proporção normal vai como está');
  const tall = g.guruFitBox(300, 1400)!; assert.ok(tall && tall.w / tall.h >= 0.5 - 1e-3 && tall.h >= 1400, 'painel estreito ganha borda dos lados: ' + JSON.stringify(tall));
  const wide = g.guruFitBox(3000, 600)!; assert.ok(wide && wide.w / wide.h <= 2 + 1e-3 && wide.w >= 3000, 'faixa larga ganha borda em cima/embaixo: ' + JSON.stringify(wide));
  const tiny = g.guruFitBox(200, 200)!; assert.ok(tiny && tiny.w >= 360 && tiny.h >= 360, 'imagem pequena é ampliada');
  assert.ok(new Function('return (' + g.guruFitBox.toString() + ')')()(300, 1400).w === tall.w, 'o texto da função roda sozinho na página');
  const pl = g.guruPayload('x', ['u1', 'u2'], m, '9:16', 10) as { modelo: string; imagens: string[]; configuracoes: Record<string, unknown> };
  assert.ok(pl.modelo === 'byte_ai' && pl.imagens.length === 2 && pl.configuracoes['studio_model_id'] === 'byte-seedance-2-5' && pl.configuracoes['duration'] === 10 && pl.configuracoes['aspect_ratio'] === '9:16' && pl.configuracoes['generationType'] === 'ELEMENTOS_REFERENCE');
  assert.ok(g.GURU_MAX_REFS === 9);
  console.log('ok   Guru Studio: prompt, proporção, duração e pedido');
}

/* link de rede social no remix/clone: login só se o download falhar */
{
  const a = require('../main/automations') as typeof import('../main/automations');
  assert.ok(a.socialSite('https://www.instagram.com/reel/abc/') === 'instagram.com' && a.socialSite('https://fb.watch/xyz') === 'facebook.com' && a.socialSite('https://vm.tiktok.com/Z1/') === 'tiktok.com' && a.socialSite('https://youtu.be/x') === undefined);
  assert.ok(a.needsLogin('ERROR: [Instagram] abc: Requested content is not available, rate-limit reached or login required') && !a.needsLogin('HTTP Error 404: Not Found'));
  const txt = a.netscapeCookies([{ name: 'sessionid', value: 'v', domain: '.instagram.com', path: '/', expires: 1900000000.5, secure: true, httpOnly: true }]);
  assert.ok(/^# Netscape HTTP Cookie File\n#HttpOnly_\.instagram\.com\tTRUE\t\/\tTRUE\t1900000000\tsessionid\tv\n$/.test(txt), txt);
  console.log('ok   link de rede social: login das contas só se o download falhar');
}

/* remix gatos → gatos: o quadro do original fica (mesmo enquadramento); pessoas → gatos: sai */
{
  const { originalHasPeople } = require('../main/story-refs') as typeof import('../main/story-refs');
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'orig-')); fs.mkdirSync(path.join(d, 'reference'));
  fs.writeFileSync(path.join(d, 'reference', 'analysis.md'), 'An orange tabby cat sits; a smaller grey cat stands. The cat holds a jar. human-like pose.');
  assert.ok(!originalHasPeople(d));
  fs.writeFileSync(path.join(d, 'reference', 'analysis.md'), 'A woman sits at the desk; a man stands beside her holding a cat.');
  assert.ok(originalHasPeople(d));
  fs.rmSync(d, { recursive: true, force: true });
  console.log('ok   remix com bichos no original: quadro do original como guia de enquadramento');
}

/* clone com dois personagens trocados: pares SAI n / ENTRA n */
{
  const { cloneSwapPairs } = require('../main/executors') as typeof import('../main/executors');
  const p = cloneSwapPairs('SAI 1: orange tabby cat with black headphones, left\nENTRA 1: GATO MALHADO\nSAI 2: small grey-brown tabby with red bow, right\nENTRA 2: GATO CINZA\n');
  assert.ok(p.length === 2 && /headphones/.test(p[0]!.sai) && p[1]!.entra === 'GATO CINZA', JSON.stringify(p));
  assert.ok(cloneSwapPairs('SAI: the man in red\nENTRA: a fox').length === 1);
  console.log('ok   clone com dois personagens: um par por troca');
}

/* alvo curto da troca (Qwen): bicho + lado */
{
  const { swapTarget } = require('../main/executors') as typeof import('../main/executors');
  const t = swapTarget('On the right standing on its hind legs reaching for the jar (and later on the left edge of the kitchen counter), a young smaller grey-brown striped tabby kitten with amber eyes, wearing a red bow');
  assert.ok(t === 'the young smaller grey-brown striped tabby kitten on the right', t);
  assert.ok(swapTarget('the man in red') === 'the man', swapTarget('the man in red'));
  console.log('ok   alvo curto da troca no quadro de abertura');
}

/* quem aparece no 1º quadro (revisor): só esses são trocados */
{
  const { parsePresent } = require('../main/executors') as typeof import('../main/executors');
  assert.deepStrictEqual(parsePresent('ok ```json\n{"present":[1]}\n```', 2), [1]);
  assert.deepStrictEqual(parsePresent('{"present":[2,1,5]}', 2), [2, 1]);
  assert.deepStrictEqual(parsePresent('{"present":[]}', 2), []);
  assert.strictEqual(parsePresent('não sei', 2), undefined);
  console.log('ok   clone: troca só quem aparece no quadro de abertura');
}

/* clone: plano único "igual ao <Video 1>" com as trocas */
{
  const { v2vAction } = require('../main/executors') as typeof import('../main/executors');
  const a = v2vAction([{ sai: 'On the left, an adult orange tabby cat with headphones', entra: 'GATO MALHADO — brown tabby' }, { sai: 'On the right, a young grey-brown tabby kitten', entra: 'GATO CINZA — grey cat' }]);
  assert.ok(/Exactly the same shots/.test(a) && /GATO MALHADO takes the place of the adult orange tabby cat on the left/.test(a) && /GATO CINZA takes the place of the young grey-brown tabby kitten on the right/.test(a), a);
  console.log('ok   clone: plano único seguindo o vídeo original');
}

/* remix com storyboard do original: quem o revisor diz que cada personagem novo substitui */
{
  const { parseCastMap } = require('../main/executors') as typeof import('../main/executors');
  const m = parseCastMap('```json\n{"map":[{"n":1,"target":"orange tabby cat on the left"},{"n":2,"target":null}]}\n```', 2);
  assert.deepStrictEqual(m, ['the orange tabby cat on the left', undefined]);
  assert.strictEqual(parseCastMap('nada', 2), undefined);
  const { buildRef2vPrompt } = require('../main/h3-ref2v') as typeof import('../main/h3-ref2v');
  const pr = buildRef2vPrompt({ durationSec: 4, shots: [{ t: 0, action: 'GATO CINZA reaches for the jar' }] as never, pictures: [{ role: 'first_frame', name: 'opening frame', retention: 'fully_preserved' }, { role: 'character', name: 'GATO CINZA', retention: 'fully_preserved' }] } as never);
  assert.ok(/starts exactly on the opening frame picture: the same framing/.test(pr), pr.slice(0, 400));
  console.log('ok   remix com storyboard do original: quadro-chave como abertura');
}

/* troca por recorte: caixas do revisor e o recorte com folga */
{
  const { parseCastBoxes, cropRect } = require('../main/executors') as typeof import('../main/executors');
  const b = parseCastBoxes('{"map":[{"n":1,"target":"a","box":[10,100,450,700]},{"n":2,"target":"b","box":[600,300,900,1000]}]}', 2);
  assert.deepStrictEqual(b, [[10, 100, 450, 700], [600, 300, 900, 1000]]);
  const r = cropRect([600, 300, 900, 1000], 736, 1312);
  assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= 736 && r.y + r.h <= 1312 && r.w % 2 === 0, JSON.stringify(r));
  console.log('ok   storyboard: troca no recorte do personagem pequeno');
}

/* troca no quadro pelo ComfyUI: sigmas do Viggle Turbo com o shift do Qwen Image 2.1 (iguais ao Wan2GP a ~1 MP) */
{
  const s = viggleSigmas(1024, 1024).split(', ').map(Number);
  assert.equal(s.length, 7); assert.equal(s[0], 1); assert.equal(s[6], 0);
  assert.ok(Math.abs(s[1]! - 0.9678) < 1e-3 && Math.abs(s[5]! - 0.4001) < 1e-3, String(s));
  for (let i = 1; i < s.length; i++) assert.ok(s[i]! < s[i - 1]!);
  console.log('ok   troca no quadro: sigmas do Viggle Turbo no ComfyUI');
}

/* anti-plágio no quadro-chave: tira textos/marcas, aplica o ambiente novo, mantém personagens e câmera */
{
  const p = storyboardCleanPrompt('soft teal wall,   white oak desk.');
  assert.match(p, /watermark/); assert.match(p, /no text anywhere/); assert.match(p, /different room: soft teal wall, white oak desk\./);
  assert.match(p, /Keep every character exactly/); assert.match(p, /camera angle, framing/);
  assert.doesNotMatch(storyboardCleanPrompt(''), /different room/);
  console.log('ok   storyboard: limpeza de textos e ambiente novo');
}

/* força da mudança de ambiente vem do pedido do projeto */
{
  const forte = storyboardCleanPrompt({ strength: 'strong', set: 'a Japanese tatami room with paper screens.' });
  assert.match(forte, /Completely redesign/); assert.match(forte, /tatami/); assert.match(forte, /Every wall, piece of furniture, object, floor and window changes color, material and style/); assert.match(forte, /nothing of the old room stays/);
  assert.doesNotMatch(forte, /Keep the main furniture in the same place/);
  const nada = storyboardCleanPrompt({ strength: 'none', set: '' });
  assert.match(nada, /watermark/); assert.match(nada, /Keep the room as it is/); assert.doesNotMatch(nada, /redesign|different room/);
  assert.deepEqual(parseRemakeSet('ok: {"strength":"strong","set":"sage green walls, white desk with steel legs"}'), { strength: 'strong', set: 'sage green walls, white desk with steel legs' });
  assert.equal(parseRemakeSet('{"strength":"none","set":""}')?.strength, 'none');
  assert.equal(parseRemakeSet('{"strength":"weird","set":"a cozy attic room with brick walls"}')?.strength, 'light');
  assert.equal(parseRemakeSet('curto'), undefined);
  console.log('ok   storyboard: força do ambiente pelo pedido do projeto');
}

/* vídeo do remake segue a sala nova: cenário antigo fora das ações e "becomes" vira descrição */
{
  const { scrubOldSet, remakeSettingFrom } = require('../main/executors') as typeof import('../main/executors');
  const s = scrubOldSet([{ action: 'GATO FRAJOLA sits behind the warm brown wooden desk (#6c533a) near warm taupe-greige walls' }]);
  assert.equal(s[0]!.action, 'GATO FRAJOLA sits behind the desk near walls');
  assert.equal(remakeSettingFrom({ strength: 'strong', set: 'the walls become slate-blue brick, the desk becomes white lacquer' }), 'The room: the walls are slate-blue brick, the desk is white lacquer');
  assert.equal(remakeSettingFrom({ strength: 'none', set: 'x'.repeat(30) }), undefined);
  console.log('ok   storyboard: vídeo segue a sala nova');
}

/* folhas de local e objetos no quadro-chave: <image2> = local, <image3..> = objetos */
{
  const p = storyboardCleanPrompt({ strength: 'strong', set: 'qualquer coisa longa o bastante aqui' }, { location: 'Academia', props: ['halter', 'saco de pancada'] });
  assert.match(p, /becomes the place shown in <image2> \(Academia\)/); assert.match(p, /halter looks exactly like <image3>/); assert.match(p, /saco de pancada looks exactly like <image4>/);
  assert.match(p, /watermark/); assert.match(p, /Keep every character exactly/);
  const so = storyboardCleanPrompt({ strength: 'none', set: '' }, { location: 'Academia', props: ['halter'] });
  assert.doesNotMatch(so, /place shown/); assert.match(so, /halter looks exactly like <image2>/); assert.match(so, /Keep the room as it is/);
  console.log('ok   storyboard: folhas de local e objetos no quadro-chave');
}

/* mesmo nome, físico oposto = outro personagem (LOIRA magra de outro projeto × LOIRA bem musculosa) */
{
  const { lookConflict, lookBuild } = require('../main/characters') as typeof import('../main/characters');
  const magra = 'Young woman, 21 years old, slender athletic build, golden-blonde hair in a neat high bun, round glasses, oversized black hoodie, black pants';
  const forte = 'Very muscular blonde woman, mid-20s, broad defined shoulders and arms, blonde hair in a messy high bun, black top, black pants';
  assert.equal(lookBuild(magra), 'slim'); assert.equal(lookBuild(forte), 'muscular'); assert.equal(lookBuild('a woman with blonde hair'), undefined);
  assert.equal(lookConflict(magra, forte), true);
  assert.equal(lookConflict(forte, forte.replace('mid-20s', '25 years old')), false);
  console.log('ok   biblioteca: físico oposto não reaproveita o personagem');
}

/* remix: quem substitui quem vem do roteiro, não da aparência */
{
  const { castRoles } = require('../main/executors') as typeof import('../main/executors');
  const m = castRoles('PERSONAGENS:\n- LOIRA (replaces the red-haired fighter): Very muscular blonde\n- RUIVA (replaces the brunette aggressor): Strong redhead\n- FIGURANTE_HOMEM: Lean man');
  assert.equal(m.get('LOIRA'), 'the red-haired fighter'); assert.equal(m.get('RUIVA'), 'the brunette aggressor'); assert.equal(m.has('FIGURANTE_HOMEM'), false);
  console.log('ok   storyboard: papéis do remix pelo roteiro');
}

/* cor do cabelo pela descrição (troca no quadro) */
{
  const { hairTone } = require('../main/characters') as typeof import('../main/characters');
  assert.equal(hairTone('Strong redhead woman with long wavy copper hair in a ponytail'), 'red');
  assert.equal(hairTone('blonde hair in a messy high bun'), 'blonde');
  console.log('ok   troca: cor do cabelo da nova personagem');
}

/* fala olhando para o ponto de interesse do plano */
{
  const { gazeTarget, gazeLine } = require('../main/h3-ref2v') as typeof import('../main/h3-ref2v');
  assert.equal(gazeTarget('RUIVA stands center-left looking down at LOIRA crouching on the floor, smirking'), 'LOIRA');
  assert.equal(gazeTarget('RUIVA in a maroon sports bra stands center-left looking down at LOIRA in an oversized black hoodie crouching on the floor at bottom-right, smirking'), 'LOIRA');
  assert.equal(gazeTarget('MAYA stares at the cracked phone screen, trembling'), 'the cracked phone screen');
  assert.equal(gazeTarget('he talks to camera'), undefined);
  assert.equal(gazeTarget('RUIVA grabs LOIRA by the collar'), undefined);
  assert.match(gazeLine('MAYA', ['MAYA', 'LEO'], 'MAYA stares at the cracked phone screen'), /eyes stay on the cracked phone screen/);
  assert.match(gazeLine('MAYA', ['MAYA', 'LEO'], 'MAYA argues with LEO'), /the person MAYA is talking to/);
  console.log('ok   olhar: quem fala olha para o ponto de interesse do plano');
}

/* o olhar vai DENTRO da fala ("RUIVA looking at LOIRA, not at the camera, says") */
{
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'src', 'main', 'h3-ref2v.ts'), 'utf8') as string;
  assert.match(src, /looking at \$\{poi\}, not at the camera,/);
  console.log('ok   olhar: dentro da fala');
}
{
  assert.deepEqual(parseTextBoxes('ok {"map":[{"n":1,"target":"x","box":[1,2,3,4]}],"text":[[820,900,990,960],[5,5,2,2]]}'), [[820, 900, 990, 960]]);
  assert.deepEqual(parseTextBoxes('{"map":[]}'), []);
  console.log('ok   caixas de texto/marca d\'água');
}
{
  assert.deepEqual(delogoRect([820, 900, 1000, 1000], 1280, 720), { x: 1015, y: 637, w: 263, h: 81 });
  assert.equal(delogoRect([500, 500, 501, 501], 1280, 720), undefined);
  console.log('ok   delogo dentro da imagem');
}
{
  const sc = 'DURACAO: 10 s\nFALAS:\n  VARGAS: Cinco moedas de prata! (21,3 s)\n  LYRA: Pare com isso. (58,0 s)\n\nELENCO:\n  - LYRA: young woman with many words here\n';
  assert.equal(scriptSpeechWords(sc), 7);
  console.log('ok   palavras das FALAS do remix');
}
{
  assert.equal(isCreatureLook('obsidian-scaled abyssal drake-kin humanoid, curved onyx horns'), true);
  assert.equal(isCreatureLook('Young woman, early 20s, emerald-green eyes'), false);
  const one = continuousShots([{ action: 'KAELOR sits in the cage.' }, { action: 'Cut to VARGAS.', speaker: 'VARGAS', line: 'Cinco pratas!' }]);
  assert.equal(one.length, 1);
  assert.equal(one[0]!.line, 'Cinco pratas!');
  assert.match(one[0]!.action!, /^KAELOR sits in the cage\. One continuous shot/);
  assert.equal(continuousShots([{ action: 'a', speaker: 'A', line: 'x' }, { action: 'b', speaker: 'B', line: 'y' }]).length, 2);
  console.log('ok   criatura do elenco e plano contínuo');
}
{
  /* colagem com borda suave: o filtro roda de verdade no ffmpeg (escape das vírgulas do geq) */
  const cp = require('child_process') as typeof import('child_process');
  const os = require('os') as typeof import('os'); const pth = require('path') as typeof import('path');
  const d = fs.mkdtempSync(pth.join(os.tmpdir(), 'feather-'));
  const a = pth.join(d, 'a.png'), b = pth.join(d, 'b.png'), out = pth.join(d, 'o.png');
  cp.execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=red:s=320x180', '-frames:v', '1', a]);
  cp.execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=blue:s=400x220', '-frames:v', '1', b]);
  cp.execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', a, '-i', b, '-filter_complex', featherFilter({ x: 100, y: 40, w: 120, h: 100 }, 320, 180, true), '-frames:v', '1', out]);
  assert.ok(fs.statSync(out).size > 100);
  console.log('ok   colagem com borda suave no ffmpeg');
}
{
  assert.equal(stripWardrobe('KAELOR sits on wet straw, wearing an iron muzzle-guard, tattered dark leather wraps, and Coleira gravada, head lowered, one creature in frame.'), 'KAELOR sits on wet straw, head lowered, one creature in frame.');
  assert.equal(stripWardrobe('LYRA walks in a hurry.'), 'LYRA walks in a hurry.');
  console.log('ok   storyboard: sem roupa/acessório no texto do vídeo');
}
{
  assert.equal(crowdAsked({ shots: [{ action: 'From inside the cage, looking out at the crowd of hooded villagers.' }] }), true);
  assert.equal(crowdAsked({ shots: [{ action: 'VARGAS pulls the chain.' }], visualIntent: 'O orc segura o monstro.' }), false);
  console.log('ok   revisor: figurantes pedidos na cena não reprovam');
}
/* criatura humanoide fica de pé (o draconiano ia de quatro como um bicho na moeda s002) */
{
  const { buildRef2vPrompt, humanoidCreature } = require('../main/h3-ref2v') as typeof import('../main/h3-ref2v');
  assert.equal(humanoidCreature('Tall muscular abyssal drake-kin humanoid creature, obsidian scales'), true);
  assert.equal(humanoidCreature('Burly orc merchant, greenish-gray skin, tusks'), true);
  assert.equal(humanoidCreature('Young woman, early 20s, emerald eyes'), false);
  assert.equal(humanoidCreature('real cat, four-legged, natural cat body'), false);
  const pr = buildRef2vPrompt({ language: 'pt-BR', durationSec: 4, pictures: [], shots: [{ t: 0, framing: 'wide shot', action: 'KAELOR waits in the cage' }],
    identities: [{ name: 'KAELOR', look: 'Tall abyssal drake-kin humanoid creature' }] } as never);
  assert.match(pr, /KAELOR is a bipedal humanoid: always on two legs/);
  console.log('ok   criatura humanoide: sempre bípede no vídeo');
}
{
  const { remixPace } = require('../main/remix-long') as typeof import('../main/remix-long');
  assert.equal(remixPace({ refVideo: { durationSec: 855 } }), 1);
  assert.ok(Math.abs(remixPace({ remixDurationSec: 720, refVideo: { durationSec: 855 } }) - 0.842) < 0.001);
  console.log('ok   remix com duração escolhida: planos na mesma proporção');
}
/* biblioteca: idade (32 × 40), olhos e pele diferentes = outra pessoa (RAFAEL e SOFIA do Natal Inesperado) */
{
  const { lookConflict, eyeTone, skinTone } = require('../main/characters') as typeof import('../main/characters');
  assert.equal(lookConflict('Brazilian man, 32 years old, short dark curly hair', 'Caucasian man, 40 years old, short wavy dark hair'), true);
  assert.equal(eyeTone('bright hazel eyes'), 'hazel');
  assert.equal(eyeTone('bright innocent dark eyes'), 'brown');
  assert.equal(skinTone('warm light-tan skin'), 'medium');
  assert.equal(skinTone('Caucasian girl, fair skin'), 'light');
  assert.equal(lookConflict('10-year-old Brazilian girl, warm light-tan skin, bright innocent dark eyes, long straight dark brown hair',
    '9-year-old Caucasian girl, fair skin, long light-brown hair, bright hazel eyes'), true);
  assert.equal(lookConflict('42-year-old woman, fair skin, hazel eyes, wavy chestnut-brown hair', '40-year-old woman with fair skin, warm hazel eyes and chestnut brown hair, beige coat'), false);
  console.log('ok   biblioteca: idade, olhos e pele separam pessoas diferentes');
}
/* Guru Studio: o modelo pedido falha → outros modelos de VÍDEO COM ÁUDIO da página; todos falham → MiniMax H3 Taomate na cena */
{
  const { guruVideoCandidates } = require('../main/guru') as typeof import('../main/guru');
  const page = [
    { id: 'byte-seedance-2-5', name: 'Seedance 2.5', media: 'video', audio: true },
    { id: 'google-veo-3-1', name: 'Veo 3.1', media: '', audio: false },
    { id: 'kling-2-1', name: 'Kling 2.1', media: 'video', audio: false },
    { id: 'pv-gemini-nano-banana-2.1', name: 'Nano Banana 2.1', media: 'image', audio: false },
    { id: 'sora-2', name: 'Sora 2', media: 'video', audio: false },
  ];
  const ids = (l: Array<{ id: string }>) => l.map((m) => m.id);
  assert.deepEqual(ids(guruVideoCandidates(page, 'byte-seedance-2-5')), ['byte-seedance-2-5', 'google-veo-3-1', 'sora-2']);
  /* sem a lista da página: a ficha do levantamento — com referência de personagem primeiro (mais refs antes), depois só texto */
  const fb = guruVideoCandidates([], 'byte-seedance-2-5');
  assert.deepEqual(ids(fb).slice(0, 7), ['byte-seedance-2-5', 'akool-pixverse-v6', 'akool-pixverse-c1-reference', 'akool-pixverse-v5-6-reference', 'byte-seedance-2-0-mini', 'hailuo-03', 'ff-kling-3.0-omni'], ids(fb).join(' '));
  assert.ok(fb.every((m) => m.audio) && !ids(fb).includes('akool-premium'));
  /* da página: bloqueado e "precisa de quadro inicial" ficam fora; refs da página valem */
  const live = guruVideoCandidates([{ id: 'byte-seedance-2-5', name: 'Seedance 2.5', media: 'video', audio: true, maxRefs: 9 },
    { id: 'akool-premium', name: 'Akool Premium', media: 'video', audio: true, needsStartFrame: true }, { id: 'ff-kling-3.0', name: 'Kling 3.0', media: 'video', audio: true, maxRefs: 0 },
    { id: 'hailuo-03', name: 'Hailuo H3', media: 'video', audio: true, maxRefs: 3 }, { id: 'x-blocked', name: 'Veo', media: 'video', audio: true, maxRefs: 5, blocked: true }], 'byte-seedance-2-5');
  assert.deepEqual(ids(live), ['byte-seedance-2-5', 'hailuo-03', 'ff-kling-3.0']);
  /* "fica falhando": 2 falhas seguidas em 30 min → o Seedance 2.5 vai para o fim; quem gerou por último vem primeiro */
  const { guruNote, guruSick } = require('../main/guru') as typeof import('../main/guru');
  const hm = new Map(); const now = 1_000_000_000;
  const note = (id: string, ok: boolean) => { const h = hm.get(id) ?? { fails: 0, at: now }; hm.set(id, ok ? { fails: 0, at: now, ok: now } : { ...h, fails: h.fails + 1, at: now }); };
  note('byte-seedance-2-5', false); note('byte-seedance-2-5', false); note('hailuo-03', true);
  const sick = ids(guruVideoCandidates([], 'byte-seedance-2-5', hm, now));
  assert.equal(sick[0], 'hailuo-03', sick.join(' ')); assert.equal(sick[sick.length - 1], 'byte-seedance-2-5');
  assert.ok(!guruSick(hm.get('byte-seedance-2-5'), now + 31 * 60_000), 'depois de 30 min volta a tentar');
  void guruNote;
  /* quadro × referência: a cena decide o modo; o modelo decide o que cabe */
  const { guruPlan, guruWants } = require('../main/guru') as typeof import('../main/guru');
  const sb = { first: 'ini.png', last: 'fim.png', refs: ['clara.png', 'lucas.png'] };
  assert.equal(guruWants(sb), 'frames'); assert.equal(guruWants({ refs: ['a.png'] }), 'elements'); assert.equal(guruWants({ refs: [] }), 'text');
  assert.deepEqual(guruPlan({ maxRefs: 9, maxFrames: 2 }, sb), { mode: 'frames', first: 'ini.png', last: 'fim.png', refs: [], why: '1º e último quadro do storyboard' });
  assert.equal(guruPlan({ maxRefs: 0, maxFrames: 1 }, sb).last, undefined, 'modelo de 1 quadro: sem o último');
  {
    const g = require('../main/guru') as typeof import('../main/guru');
    const refsOnly = { refs: ['vera.png', 'eduardo.png'] };
    assert.ok(g.guruNeedsFlowFrame('hailuo-03', refsOnly), 'Hailuo H3 sem quadro e com retratos: quadro do Flow');
    assert.ok(!g.guruNeedsFlowFrame('byte-seedance-2-5', refsOnly), 'Seedance (9 referências): retratos direto');
    assert.ok(!g.guruNeedsFlowFrame('hailuo-03', { first: 'ini.png', refs: ['vera.png'] }), 'já tem quadro: não pede outro');
    assert.ok(!g.guruNeedsFlowFrame('hailuo-03', { refs: [] }), 'sem retrato: só texto');
    assert.deepEqual(guruPlan({ maxRefs: 3, maxFrames: 2 }, { first: 'flow.png', refs: ['vera.png', 'eduardo.png'] }), { mode: 'frames', first: 'flow.png', last: undefined, refs: [], why: '1º quadro do storyboard' }, 'Hailuo com quadro do Flow: Início/Fim, sem referências');
    assert.equal(g.GURU_AUDIO_VIDEO[0]!.id, 'hailuo-03', 'Hailuo H3 é o 1º da lista');
  }
  assert.deepEqual(guruPlan({ maxRefs: 7, maxFrames: 0 }, sb).refs, ['ini.png', 'clara.png', 'lucas.png'], 'só referências: o quadro vira a 1ª');
  assert.equal(guruPlan({ maxRefs: 0, maxFrames: 0 }, sb).mode, 'text');
  const big = { refs: ['clara.png', 'lucas.png', 'hotel.png'], frame: 'cena.png' };
  assert.deepEqual(guruPlan({ maxRefs: 2, maxFrames: 2 }, big).refs, ['clara.png', 'lucas.png']);
  assert.deepEqual(guruPlan({ maxRefs: 0, maxFrames: 2 }, big), { mode: 'frames', first: 'cena.png', refs: [], why: 'modelo só de quadros: a imagem da cena vai como 1º quadro' });
  assert.equal(guruPlan({ maxRefs: 0, maxFrames: 2 }, { refs: ['clara.png'] }).mode, 'text');
  /* ordem na cena com quadros: quem aceita início+fim antes; os só-de-referência depois */
  const fr = ids(guruVideoCandidates([], 'byte-seedance-2-5', new Map(), now, 'frames', true));
  assert.ok(fr.indexOf('ff-kling-3.0-omni') < fr.indexOf('akool-pixverse-c1-reference') && !fr.includes('gm-ltx-2.3'), fr.join(' ')); /* LTX fora da reserva (27/12) */
  const { withTaomateAfterGuru } = require('../main/engine') as typeof import('../main/engine');
  const guru = { type: 'flow', site: 'guru' } as never;
  const out = withTaomateAfterGuru({ kind: 'video' }, [guru, { type: 'api', provider: 'x' } as never]);
  assert.equal((out[1] as { workflow?: string }).workflow, 'minimax-h3-taomate-ref2v.json');
  assert.equal(withTaomateAfterGuru({ kind: 'video' }, [guru, out[1]!]).length, 2, 'já tem o Taomate: não duplica');
  assert.equal(withTaomateAfterGuru({ kind: 'image' }, [guru]).length, 1);
  console.log('ok   Guru Studio: outros modelos com áudio e depois MiniMax H3 Taomate na cena');
}

/* 💾 Template na lista de Projetos: o mesmo formato do Novo projeto, com executores, elenco e vozes; sem cenas */
{
  const { projectTemplate } = require('../shared/project-template') as typeof import('../shared/project-template');
  const p = { id: 'natal', name: 'Natal Inesperado', idea: 'remix', skillId: 'remix-de-video', routeId: 'remix', aspect: '16:9', targetDurationSec: 720, language: 'pt-BR',
    visualStyle: 'realista', remixMode: 'new-story', subtitles: 'burn', subtitleStyle: { font: 'Inter', kind: 'karaoke' },
    route: { id: 'remix', steps: [{ id: 'video', bindings: [{ type: 'flow', site: 'guru', model: 'seedance-2-5' }, { type: 'comfyui' }] }, { id: 'refs', bindings: [] }] },
    characters: [{ id: 'clara-3', name: 'CLARA', variant: 'gala' }, { id: 'lucas-2', name: 'LUCAS' }], cast: [{ speaker: 'CLARA', voice: 'nova' }],
    scenes: [{ id: 's001' }], attachments: [{ file: 'x.mp4' }], storyboard: { enabled: true, approval: true } } as never;
  const t = projectTemplate(p, new Date('2026-12-16T00:00:00Z'));
  assert.equal(t['kind'], 'filmforge-project-template');
  assert.deepEqual(t['characterIds'], ['clara-3', 'lucas-2']); assert.deepEqual(t['characterVariants'], { 'clara-3': 'gala' });
  assert.deepEqual((t['providers'] as { steps: Record<string, unknown> }).steps, { video: { type: 'flow', site: 'guru', model: 'seedance-2-5' } });
  assert.equal(t['subtitleFont'], 'Inter'); assert.equal(t['visualStyle'], 'realista'); assert.equal(t['remixMode'], 'new-story');
  assert.deepEqual(t['storyboard'], { enabled: true, approval: true, sketches: undefined });
  assert.ok(!('scenes' in t) && !('attachments' in t));
  console.log('ok   💾 Template de um projeto da lista: mesmo formato do Novo projeto');
}

/* Guru Studio: conta ocupada espera no mesmo modelo, pedido preso não segura a fila, erro da conta não troca de modelo */
{
  const g = require('../main/guru') as typeof import('../main/guru');
  const busy = { ok: false, status: 429, data: { error: '⚠️ Limite atingido! Você já possui 1 solicitação em geração (Byte • Seedance 2.5 no GURU STUDIO #365809).' } };
  assert.ok(g.guruBusy(busy), '429 com pedido em geração = esperar a vez');
  assert.ok(!g.guruBusy({ ok: false, status: 429, data: { error: 'Limite diário atingido' } }), 'limite diário não é vez da conta');
  assert.ok(!g.guruBusy({ ok: true, status: 200, data: { success: true } }));
  const now = Date.parse('2026-12-17T15:00:00Z');
  assert.ok(g.guruStuck('2026-12-17T14:10:00Z', now), '50 min gerando = preso');
  assert.ok(!g.guruStuck('2026-12-17T14:40:00Z', now) && !g.guruStuck(undefined, now), '20 min ou sem data = ainda vale esperar');
  for (const m of ['TypeError: Failed to fetch', 'Guru Studio: o vídeo não ficou pronto a tempo', 'Guru Studio recusou o pedido (429): Você já possui 1 solicitação em geração', 'Guru Studio: outra geração da conta não terminou em 30 min', 'tempo esgotado em Runtime.evaluate', 'Guru Studio: o pedido #920000608 não apareceu na lista da conta — o Guru não criou a geração', 'Guru Studio: a geração #381184 falhou — Upload de anexo ao CDN Byte falhou (HTTP 500): {"error":"Upload failed"}', 'Falha ao iniciar geração no Byte (429): Your render is still going'])
    assert.ok(g.guruAccountError(m), `erro da conta/rede repete o mesmo modelo: ${m}`);
  assert.ok(!g.guruAccountError('Guru Studio: a geração #1 falhou — conteúdo recusado'), 'falha do próprio modelo troca de modelo');
  console.log('ok   Guru Studio: espera a vez no mesmo modelo, pedido preso não segura a fila');
}

/* ComfyUI: fila por modelo (troca de modelo só quando os trabalhos do atual terminam; quem espera demais passa) */
{
  const cu = require('../main/comfyui') as typeof import('../main/comfyui');
  const img = { '1': { class_type: 'UNETLoader', inputs: { unet_name: 'minimax_h3_image_pruned_int8_convrot.safetensors' } } };
  const vid = { '1': { class_type: 'UNETLoader', inputs: { unet_name: 'minimax_h3_fl2va_pruned_int8_convrot.safetensors' } } };
  const A = cu.modelFamily(img), B = cu.modelFamily(vid);
  assert.ok(A && B && A !== B && cu.modelFamily({ '1': { class_type: 'SaveImage', inputs: {} } }) === '');
  const now = 1e9;
  assert.ok(cu.gateAdmits({ key: A, activeCount: 1, waiters: [] }, A, now), 'mesmo modelo entra junto');
  assert.ok(!cu.gateAdmits({ key: A, activeCount: 1, waiters: [] }, B, now), 'outro modelo espera');
  assert.ok(cu.gateAdmits({ key: A, activeCount: 0, waiters: [] }, B, now), 'livre: troca');
  assert.ok(!cu.gateAdmits({ key: A, activeCount: 1, waiters: [{ key: B, since: now - 9 * 60_000 }] }, A, now), 'quem espera há muito passa na frente');
  assert.ok(cu.gateAdmits({ key: A, activeCount: 0, waiters: [{ key: B, since: now - 9 * 60_000 }] }, B, now));
  console.log('ok   ComfyUI: fila por modelo, sem trocar de modelo a cada cena');
}

{
  const g = require('../main/guru') as typeof import('../main/guru');
  assert.ok(g.guruProviderOutage('Upload de anexo ao CDN Byte falhou (HTTP 500): {"error":"Upload failed"}') && g.guruProviderOutage('Your render is still going') && !g.guruProviderOutage('limite diário'));
  console.log('ok   Guru: serviço do modelo fora do ar espera o mesmo modelo');
}

{
  const ns = require('../main/ns-builtin') as typeof import('../main/ns-builtin');
  const sr = require('../main/story-refs') as typeof import('../main/story-refs');
  const sk = ns.NS_SKILLS.find((s) => s.id === 'remix-descricao');
  const rt = ns.NS_ROUTES.find((r) => r.id === 'remix-descricao');
  assert.ok(sk && rt, 'skill e rota padrão "Remix pela descrição"');
  assert.equal(sk!.routeId, 'remix-descricao');
  assert.ok(!rt!.steps.some((st) => st.id === 'storyboard_frames' || (st.dependsOn ?? []).includes('storyboard_frames')), 'sem quadros de storyboard');
  assert.ok(rt!.steps.some((st) => st.kind === 'video') && rt!.steps.some((st) => st.id === 'refs'), 'vídeo pelas referências');
  assert.ok(/NÃO vão para os geradores/.test(String((sk as unknown as { steps: Record<string, string> }).steps.scene_plan)));
  assert.ok(sr.remixByDescription({ skillId: 'remix-descricao', routeId: 'remix-descricao' }));
  assert.ok(!sr.remixByDescription({ skillId: 'remix-video-referencia', routeId: 'remix-video-referencia' }));
  { const ff = require('../main/ffmpeg') as typeof import('../main/ffmpeg'); assert.equal(ff.thoughtGainDb(-32), 13); assert.equal(ff.thoughtGainDb(-15), 0); assert.equal(ff.thoughtGainDb(-60), 18); assert.equal(ff.thoughtGainDb(undefined), 2); }
  console.log('ok   remix pela descrição: sem quadros, referências + texto · pensamento no volume das falas');
  { const sd = sk as unknown as { faceSheets?: boolean; steps: Record<string, string> }; assert.ok(sd.faceSheets && /PLANO A PLANO/.test(sd.steps.scene_plan) && /luz medida/.test(sd.steps.scene_plan), 'remix pela descrição: plano a plano + medições + folhas de rosto');
    const md = ns.NS_SKILLS.find((s) => s.id === 'remix-microdrama-descricao') as unknown as { aspect: string; faceSheets: boolean; routeId: string; steps: Record<string, string> } | undefined;
    const mr = ns.NS_ROUTES.find((r) => r.id === 'remix-microdrama-descricao');
    assert.ok(md && mr, 'skill e rota padrão "Microdrama por descrição"'); assert.equal(md!.aspect, '9:16'); assert.ok(md!.faceSheets);
    const sb = mr!.steps.find((st) => st.id === 'storyboard_frames'); assert.equal((sb?.params as Record<string, unknown>)?.['frameControl'], 'describe');
    assert.equal((sb?.params as Record<string, unknown>)?.['describeEngine'], 'nano-banana');
    { const kp = kreaIdentPrompt(['<image1> is HELENA (32): HELENA has exactly the face, hair and clothes of <image1>: blazer.', '<image2> is LUCAS (5): clothes of <image2>.'], 'A medium shot in a car.', 'night limo', 2);
      assert.ok(/^image 1 is HELENA/.test(kp) && /clothes of image 2/.test(kp) && !/<image/.test(kp) && /Restage them/.test(kp) && /Exactly 2 people/.test(kp)); }
    assert.ok(/MICRODRAMA POR DESCRIÇÃO/.test(md!.steps.scene_plan) && /MESMO RITMO/.test(md!.steps.scene_plan));
    assert.ok(sr.microdramaDescribes({ skillId: md!.routeId, routeId: md!.routeId, route: mr as never }));
    assert.ok(!sr.microdramaDescribes({ skillId: 'remix-microdrama', routeId: 'remix-microdrama', route: { steps: [{ id: 'storyboard_frames', params: { frameControl: 'depth' } }] } }));
    console.log('ok   microdrama por descrição: quadros pela descrição + folhas de rosto, mesmo ritmo'); }
}

{
  const tl = require('../main/timeline') as typeof import('../main/timeline');
  assert.equal(tl.speechEndFromSilence('[silencedetect] silence_start: 8.6\n', 10), 8.6, 'silêncio até o fim: a fala acaba onde ele começa');
  assert.equal(tl.speechEndFromSilence('silence_start: 1.2\nsilence_end: 1.8\nsilence_start: 9.1\nsilence_end: 10.0', 10), 9.1);
  assert.equal(tl.speechEndFromSilence('silence_start: 2.0\nsilence_end: 2.6', 10), 10, 'fala até o fim do clipe');
  assert.equal(tl.speechEndFromSilence('', 10), 10);
  console.log('ok   montagem: a cena vai até o fim da fala dentro do clipe');
}
