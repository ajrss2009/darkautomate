import { wordsEnd } from "../main/timeline";
import { speechGainDb } from "../main/ffmpeg";
import { cinemaOf, capShotLengths, withCinemaLook, cinemaPlanText, episodeTitle, titleCardAt, gradeFilters, exposureFix } from '../main/cinema';
import { cleanShots, saveGuides, sceneGuide3d, removeGuide, guideLayout, guide3dClause } from '../main/storyboard-guides';
import { byEntityPriority } from "../main/characters";
import { innerShots, snapToShotMap, remixTargets, onScreenIssues, offscreenSpeakers } from "../main/remix-long";
import { rescaleShotTimes } from "../main/engine";
import { openingShotNote, hqMissingLines, hqPlanIssues } from "../main/executors";
import { parseDirectorRoute, stepCatalog, directorPrompt, defaultScope } from "../main/canvas-director";
import { refTrimPoint, NS_SKILLS as NSK_SERIE, NS_ROUTES as NSR_SERIE } from "../main/ns-builtin";
import { scriptCards, scriptCardPlan, plannedStarts } from "../main/executors";
import { sheetWear } from "../main/story-refs";
import { createProject as cpG, defaultSettings as dsG } from "../main/settings";
import { BUILTIN_TOOL_VERSION, cacheKey } from '../main/engine';
import { withCloneEngine as wceG } from "../main/clone-engine";
import { castFrameTimes, parseCastPick } from "../main/scene-review";
import { mergeShots, shotWindows, motionPrompt, swapOnly, motionWindows, motionPayload, motionRatio, motionSubject } from "../main/guru-motion";
import { CLONE_ENGINES as CE_GURU, parseCloneEngine as pce, cloneEngineOf as ceo } from "../main/clone-engine";
import { NS_ROUTES as NSR_GURU } from "../main/ns-builtin";
import { framePhaseSteps } from "../main/batch";
import { splitImages } from "../main/engine";
import { motionSafeText } from "../main/guru-motion";
import { scriptSpeechWords, h3Segments, h3SwapAligned, h3SwapPromptV15, h3SwapLoraFile, h3SwapPrompt, H3_SWAP_LORA_URL, h3SwapAccelLora, H3_SWAP_ACCEL_URL } from "../main/executors";
import { claudeNeedsShell } from "../main/harness";
import { remixDurations } from "../main/engine";
import * as assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { applyDnaToSkill, contactSheet, cutMetrics, measureVideo, normalizeDna, normalizeLanguages, pickVideos, speechMetrics } from '../main/channel-dna';
import { CLONE_KIND, LocalCloneStore } from '../main/clone-store';
import type { ChannelCloneResult } from '../main/channel-clone';
import type { Skill } from '../shared/types';

async function main() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), 'forge-clone-'));

  // ───────── escolha dos vídeos: o que funcionou + o estilo atual, mínimo 3, formato dominante
  const entries = [
    { id: 'r1', title: 'recente 1', view_count: 1000, duration: 600 }, { id: 'r2', title: 'recente 2', view_count: 1200, duration: 620 },
    { id: 'hit', title: 'viral', view_count: 90000, duration: 640 }, { id: 'ok', title: 'bom', view_count: 20000, duration: 610 },
    { id: 'sh', title: 'short', view_count: 500000, duration: 40 }, { id: 'r3', title: 'recente 3', view_count: 900, duration: 590 },
  ];
  const p = pickVideos(entries, 1);
  assert.equal(p.length, 3, 'mínimo 3 vídeos');
  assert.equal(p[0]!.id, 'hit', 'o mais performático primeiro');
  assert.match(p[0]!.reason, /mediana/);
  assert.ok(!p.some((x) => x.id === 'sh'), 'canal de vídeos longos: o Short não entra');
  assert.ok(p.some((x) => x.reason.startsWith('recente')), 'inclui o estilo atual (recente)');
  assert.equal(pickVideos(entries, 99).length, 5, 'máximo limitado ao que existe no formato');

  // ───────── métricas puras
  assert.deepEqual(cutMetrics([2, 4, 6, 8], 10), { shots: 5, avgShotSec: 2, cutsPerMin: 24, jumpCutShare: 0, shotStdSec: 0 });
  const sp = speechMetrics('Você sabia disso? Eu também não sabia. Vamos ver agora como funciona tudo.', 6);
  assert.equal(sp.words, 13);
  assert.equal(sp.wpm, 130);
  assert.equal(sp.questions, 1);
  assert.ok((sp.secondPerson ?? 0) > 0, 'conta a 2ª pessoa');
  assert.ok(sp.hook?.startsWith('Você sabia'));

  // ───────── vídeo real (ffmpeg embutido): cortes detectados e folha de contato
  const ffmpeg = path.join(__dirname, '..', '..', 'tools', 'ffmpeg', 'win', 'ffmpeg.exe');
  const ffprobe = path.join(__dirname, '..', '..', 'tools', 'ffmpeg', 'win', 'ffprobe.exe');
  if (fs.existsSync(ffmpeg)) {
    const vid = path.join(ws, 'v.mp4');
    /* 4 planos de 2 s com cores bem diferentes = 3 cortes */
    execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=red:s=320x180:d=2', '-f', 'lavfi', '-i', 'color=c=blue:s=320x180:d=2', '-f', 'lavfi', '-i', 'color=c=green:s=320x180:d=2', '-f', 'lavfi', '-i', 'color=c=white:s=320x180:d=2',
      '-filter_complex', '[0][1][2][3]concat=n=4:v=1[v]', '-map', '[v]', '-r', '25', '-pix_fmt', 'yuv420p', vid]);
    const mm = await measureVideo(ffmpeg, ffprobe, vid, 'Uma frase. Outra frase aqui.');
    assert.equal(mm.durationSec, 8);
    assert.equal(mm.shots, 4, `4 planos detectados (veio ${mm.shots})`);
    assert.equal(mm.avgShotSec, 2);
    const sheet = await contactSheet(ffmpeg, vid, 8, path.join(ws, 'sheets', 'v.jpg'));
    assert.ok(sheet && fs.statSync(sheet).size > 1000, 'folha de contato gerada');
  } else console.log('(sem ffmpeg embutido: medição de vídeo pulada)');

  // ───────── DNA e idiomas normalizados
  const dna = normalizeDna({ visual: { style: '2D chapado', palette: ['#112233', 'vermelho', '#ffcc00'] }, camera: { shots: '60% close' }, script: { hook: 'pergunta absurda', structure: ['gancho', 'contexto', 'virada'] },
    titles: { formula: '[número] + [segredo]' }, thumbnail: { focal: 'rosto à direita', avoid: ['texto longo'] }, lixo: { x: 1 } });
  assert.deepEqual(dna.visual?.palette, ['#112233', '#ffcc00'], 'só cores em hex');
  assert.equal(dna.script?.structure?.length, 3);
  const langs = normalizeLanguages([{ code: 'en', score: 9 }, { code: 'pt-BR', score: 7.5, why: 'público grande' }, { code: 'EN', score: 3 }, { code: 'es', score: 15 }, { foo: 1 }]);
  assert.deepEqual(langs.map((l) => l.code), ['es', 'en', 'pt-BR'], 'ordenado, sem repetidos, nota limitada a 10');
  assert.equal(langs[0]!.score, 10);

  // ───────── DNA gravado na skill (blocos marcados, idempotente)
  const sk: Skill = { id: 'k', name: 'K', description: '', global: 'regra minha', steps: { script: 'texto meu' } };
  const once = applyDnaToSkill(sk, dna, { avgShotSec: 2.5, cutsPerMin: 24, wpm: 160, wordsPerSentence: 9 }, { summary: '10 títulos · 48 caracteres', examples: ['A', 'B'] } as never, 'Canal X');
  const twice = applyDnaToSkill(once, dna, { avgShotSec: 2.5, cutsPerMin: 24, wpm: 160, wordsPerSentence: 9 }, undefined, 'Canal X');
  assert.match(once.global, /regra minha[\s\S]*plano médio de 2.5 s/);
  assert.match(once.steps['script']!, /texto meu[\s\S]*pergunta absurda[\s\S]*160 palavras\/min/);
  assert.match(once.steps['scene_plan']!, /corta a cada ≈ 2.5 s[\s\S]*cada cena tem ≈ 8 s[\s\S]*NÃO uma cena por corte/, 'plano ≠ cena: cenas de 2–4 planos');
  assert.match(once.steps['code_scene']!, /mude o enquadramento a cada ≈ 2.5 s/, 'cortes dentro da cena');
  assert.match(once.steps['code_scene']!, /2D chapado/);
  assert.match(once.steps['thumbnail']!, /rosto à direita/);
  assert.match(once.steps['metadata']!, /\[número\] \+ \[segredo\][\s\S]*48 caracteres/);
  assert.equal((twice.steps['script']!.match(/dna:start/g) ?? []).length, 1, 'reaplicar não duplica o bloco');

  // ───────── falhas que não mudam tentando de novo vão direto ao próximo executor
  const { isPersistentFailure } = await import('../main/engine');
  assert.ok(!isPersistentFailure('timeout (900s)', { type: 'harness', harness: 'opencode' }, 1), 'timeout de agente: 1 nova rodada (continua do que gravou)');
  assert.ok(isPersistentFailure('timeout (900s)', { type: 'harness', harness: 'opencode' }, 2), '2º timeout do agente: vai para a reserva');
  assert.ok(isPersistentFailure('timeout (900s)', { type: 'harness', harness: 'ollama' }, 1, { harnesses: { ollama: { command: 'http://127.0.0.1:11434' } } } as never), 'harness HTTP: sem repetir');
  assert.ok(isPersistentFailure('timeout (900s)', { type: 'api', provider: 'x', model: 'm' } as never), 'API: sem repetir');
  assert.ok(!isPersistentFailure('timeout (900s)', { type: 'comfyui', server: 'local', workflow: 'x.json' }), 'GPU local: repete (fila/VRAM passam)');
  assert.ok(isPersistentFailure('antigravity: error: invalid model selection (--model "x")', { type: 'harness', harness: 'antigravity' }));
  assert.ok(!isPersistentFailure('a cena lançou erro em seek', { type: 'harness', harness: 'claude' }), 'erro de conteúdo: repete');
  const { agyAvailableModels } = await import('../main/kit-exec');
  assert.deepEqual(agyAvailableModels('error: invalid model\nAvailable models:\n  Gemini 3.8 Flash (High)\n  Gemini 3.8 Flash (Medium)\n  Claude Sonnet 4.6 (Thinking)\n'), ['gemini-3.8-flash-high', 'gemini-3.8-flash-medium', 'claude-sonnet-4.6-thinking']);

  // ───────── armazenamento: relativo, portátil, revisão e pacote
  const root = path.join(ws, 'channels');
  const store = new LocalCloneStore(root, '9.9');
  const dir = path.join(root, 'canal-x-1');
  fs.mkdirSync(path.join(dir, 'thumbs'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'thumbs', '01.jpg'), 'img');
  const rec = { id: 'canal-x-1', dir, createdAt: new Date().toISOString(), source: { url: 'https://youtube.com/@x', name: 'X' }, metrics: {} as never,
    recent: [{ id: 'a', title: 't', thumb: path.join(dir, 'thumbs', '01.jpg') }], analysis: {}, bends: [], chosenBend: 0, brand: {}, skill: { id: 'k', name: 'K' } as never, route: { id: 'r' } as never,
    files: {}, warnings: [], dna } as unknown as ChannelCloneResult;
  const s1 = store.save(rec);
  assert.equal(s1.meta?.schemaVersion, 2);
  assert.equal(s1.meta?.kind, CLONE_KIND);
  assert.equal(s1.meta?.sync.rev, 1);
  const json = fs.readFileSync(path.join(dir, 'result.json'), 'utf8');
  assert.ok(json.includes('"./thumbs/01.jpg"') && !json.includes(ws.replace(/\\/g, '\\\\')), 'caminhos gravados relativos');
  assert.equal(store.get('canal-x-1')!.recent[0]!.thumb, path.join(dir, 'thumbs', '01.jpg'), 'lido como absoluto');
  assert.equal(store.save(store.get('canal-x-1')!).meta?.sync.rev, 2, 'revisão sobe a cada gravação');
  /* pasta movida para outro disco/PC: continua abrindo, com os caminhos novos */
  const moved = path.join(ws, 'outro-pc', 'channels');
  fs.cpSync(root, moved, { recursive: true });
  const m2 = new LocalCloneStore(moved).get('canal-x-1')!;
  assert.equal(m2.recent[0]!.thumb, path.join(moved, 'canal-x-1', 'thumbs', '01.jpg'));
  assert.ok(fs.existsSync(m2.recent[0]!.thumb!));
  /* pacote .ffclone: exporta (sem vídeos baixados) e importa com id novo se já existir */
  fs.mkdirSync(path.join(dir, 'videos'), { recursive: true }); fs.writeFileSync(path.join(dir, 'videos', 'grande.mp4'), 'x');
  const pkg = store.exportPackage('canal-x-1', path.join(ws, 'pacote.ffclone'));
  assert.ok(fs.statSync(pkg).size > 100);
  const imp = store.importPackage(pkg);
  assert.equal(imp.id, 'canal-x-1-2', 'id novo quando já existe');
  assert.ok(!fs.existsSync(path.join(root, 'canal-x-1-2', 'videos')), 'vídeos baixados não vão no pacote');
  assert.ok(fs.existsSync(imp.recent[0]!.thumb!), 'imagens vieram junto');
  assert.equal(imp.dna?.visual?.style, '2D chapado', 'DNA preservado');
  assert.equal(store.list().length, 2);
  store.remove('canal-x-1-2');
  assert.equal(store.list().length, 1);

  fs.rmSync(ws, { recursive: true, force: true });
  /* folha de corpo antes do plano de cenas: a roupa vem da aparência (sem isso a folha saía sem roupa) */
  { const w = sheetWear('woman, about 30, long platinum-blonde hair, tailored black suit, long black coat, deep red tights, black high heels');
    assert.match(w, /fully clothed, wearing tailored black suit, long black coat, deep red tights, black high heels/); assert.doesNotMatch(w, /blonde/);
    assert.match(sheetWear('man, 40, short hair', 'grey wool overcoat'), /wearing grey wool overcoat/);
    assert.match(sheetWear('man, 40, heavy fur-collared overcoat'), /fur-collared overcoat/);
    assert.equal(sheetWear('boy, 10, short hair'), ', fully clothed in everyday clothes'); }
  /* cartelas pedidas pelo roteiro (remix/drama): nome · papel no instante pedido */
  { const md = 'ELENCO:\n- X\n\nCARTELAS (pt-BR, letras marfim):\n- 34,9 s: "DAVI ROCHA · motorista"\n- 47,5 s: "CENTRAL DE CONTENÇÃO · sala de escuta"\n- 55,9 s: "HELENA"\n\nCOR POR SEQUÊNCIA: ...';
    const cs = scriptCards(md); assert.equal(cs.length, 3); assert.deepEqual(cs[0], { t: 34.9, name: 'DAVI ROCHA', role: 'motorista' }); assert.equal(cs[2]!.role, undefined);
    const plan = scriptCardPlan(cs, [{ id: 's10', start: 30, seconds: 6 }, { id: 's15', start: 46, seconds: 4 }, { id: 's17', start: 54, seconds: 4 }]);
    assert.equal(plan.get('s10')!.name, 'DAVI ROCHA'); assert.equal(plan.get('s15')!.role, 'sala de escuta'); assert.equal(plan.get('s17')!.name, 'HELENA');
    assert.equal(scriptCards('sem cartelas').length, 0);
    { const p2 = scriptCardPlan([{ t: 42.8, name: 'O ECO' }, { t: 47.5, name: 'CENTRAL DE CONTENÇÃO' }], [{ id: 's13', start: 41.8, seconds: 2.5, text: 'burnt car hurled' }, { id: 's14', start: 44.3, seconds: 3.3, text: 'O ECO screams' }, { id: 's15', start: 47.6, seconds: 4.7, text: 'then the Central de Contenção' }]);
      assert.equal(p2.get('s14')!.name, 'O ECO'); assert.equal(p2.get('s15')!.name, 'CENTRAL DE CONTENÇÃO'); }
    assert.deepEqual(byEntityPriority([{ entity: 'prop', n: 1 }, { n: 2 }, { entity: 'location', n: 3 }, { entity: 'character', n: 4 }] as any[]).map((x: any) => x.n), [2, 4, 3, 1]);
    assert.equal(refTrimPoint([12, 58.2, 60.83, 75], 60, 156), 60.83); assert.equal(refTrimPoint([10, 100], 60, 156), 60); assert.equal(refTrimPoint([], 60, 50), 50);
    { const sk: any = NSK_SERIE.find((x) => x.id === 'remix-serie-cinematografica'); const rt: any = NSR_SERIE.find((x) => x.id === 'remix-serie-cinematografica');
      assert.ok(sk && rt && sk.faceSheets && sk.nameCards && sk.trimRefToDuration && sk.remixMode === 'new-story');
      assert.ok(!rt.steps.some((st: any) => st.id === 'storyboard_frames' || (st.dependsOn ?? []).includes('storyboard_frames')));
      assert.equal(rt.steps.find((st: any) => st.kind === 'video').bindings[0].template, 'wan2gp-h3-ultraframe-ref2va.json'); }
    { const o: any = NSK_SERIE.find((x) => x.id === 'drama-serie-cinematografica'); const r: any = NSR_SERIE.find((x) => x.id === 'drama-serie-cinematografica');
      assert.ok(o && r && o.faceSheets && !o.trimRefToDuration && !/remix/.test(o.id) && /drama/.test(o.id)); assert.ok(!r.steps.some((st: any) => st.id === 'storyboard_frames')); }
    { const o: any = NSK_SERIE.find((x) => x.id === 'storyboard-serie-cinematografica'); const r: any = NSR_SERIE.find((x) => x.id === 'storyboard-serie-cinematografica');
      assert.ok(o && r && o.nameCards && !/quadrinho|comic|remix/.test(o.id)); assert.equal(r.steps.find((st: any) => st.kind === 'video').bindings[0].template, 'wan2gp-h3-ultraframe-ref2va.json'); }
    { /* agente diretor do canvas: JSON do modelo vira rota válida; executores da etapa existente são mantidos */
      const cur: any = { id: 'r', name: 'Rota', videoTypes: [], steps: [{ id: 'script', kind: 'script', label: 'Roteiro', scope: 'project', dependsOn: [], enabled: true, bindings: [{ type: 'harness', harness: 'claude', model: 'sonnet' }], params: { a: 1 }, retry: { max: 2, backoffMs: 1 }, timeoutSec: 60 }] };
      const cat = stepCatalog([{ id: 'x', name: 'X', steps: [{ id: 'v', kind: 'video', label: 'Vídeo', scope: 'scene', dependsOn: [], enabled: true, bindings: [{ type: 'wan2gp', template: 'wan2gp-h3-ultraframe-ref2va.json' }], params: {}, retry: { max: 1, backoffMs: 1 }, timeoutSec: 1 }] } as any, cur]);
      assert.equal(cat.length, 2);
      const txt = '```json\n{"explain":"ok","steps":[{"id":"script","kind":"script"},{"id":"Plano de Cenas","kind":"scene_plan","dependsOn":["script"]},{"id":"video","kind":"video","dependsOn":["plano_de_cenas","nada"],"use":0},{"id":"edit","kind":"edit","dependsOn":["video"]}]}\n```';
      const r = parseDirectorRoute(txt, cur, cat);
      assert.equal(r.explain, 'ok');
      assert.deepEqual(r.route.steps.map((x: any) => x.id), ['script', 'plano_de_cenas', 'video', 'edit']);
      assert.equal((r.route.steps[0] as any).bindings[0].harness, 'claude'); assert.equal((r.route.steps[0] as any).params.a, 1);
      assert.deepEqual(r.route.steps[2]!.dependsOn, ['plano_de_cenas']); assert.equal(r.route.steps[2]!.scope, 'scene');
      assert.equal((r.route.steps[2]!.bindings[0] as any).template, 'wan2gp-h3-ultraframe-ref2va.json');
      assert.ok(r.errors.some((e: string) => /plano_de_cenas|edit/.test(e)), 'etapas sem executor no catálogo aparecem como erro');
      assert.equal(parseDirectorRoute('sem json', cur, cat).errors[0], 'o agente não devolveu um JSON válido');
      assert.match(directorPrompt(cur, cat, '8 beats', undefined), /#0 Wan2GP/); assert.equal(defaultScope('narration'), 'scene'); }
    { /* 1º quadro do Guru: cena de 2 planos = só o plano de abertura (sem tela dividida) */
      assert.equal(openingShotNote('Close of HELENA crying.', [{ action: 'x' }]), '');
      const n = openingShotNote('High-angle insert of broken jar on the floor, cutting to wide shot of the dining table.', undefined);
      assert.match(n, /ONLY the opening shot: High-angle insert of broken jar on the floor\./); assert.doesNotMatch(n, /dining table/); assert.match(n, /Not a split screen/);
      assert.match(openingShotNote('a', [{ framing: 'MCU', action: 'Rafael glares' }, { action: 'suitcase falls' }]), /opening shot: MCU: Rafael glares\./); }
    { /* HQ: falas da leitura que o roteiro cortou */
      const rd = 'FALAS:\n- Fora do quadro — "POR ISSO VOCÊ PRECISA FAZER BOAS AÇÕES."\n- Garoto — "MÃE..."\n- Garoto — "VOCÊ TINHA RAZÃO."\n- Narração — "SE OS CÉUS ESCOLHERAM RESPONDER A MALDADE COM SILÊNCIO..."\n- Garoto — "AH."';
      assert.deepEqual(hqMissingLines('HIROSHI: Mãe... você tinha razão.\nYUMI: Por isso precisa fazer boas ações.', rd), ['SE OS CÉUS ESCOLHERAM RESPONDER A MALDADE COM SILÊNCIO...']);
      assert.equal(hqMissingLines('HIROSHI: Mãe, você tinha razão.', rd).length, 2); }
    assert.ok(!hqPlanIssues(JSON.stringify([{ id: "s01", narration: "Oi mãe", shots: [{ speaker: "HIROSHI", line: "Oi mãe tudo bem", action: "x" }] }, { id: "s02", shots: [{ speaker: "HIROSHI", line: "Oi mãe tudo bem de novo", action: "y" }] }, { id: "s03", shots: [{ action: "z" }] }, { id: "s04", shots: [{ action: "w" }] }]), "**Formato:** 9:16 | **Duração alvo:** 40s\n**Gancho:** Nos 3 primeiros segundos\nHIROSHI: Oi mãe tudo bem", 40).some((x) => /Formato|Gancho/.test(x)), "cabeçalho do roteiro não é fala");
    { /* MAPA DE PLANOS do remix: cortes curtos viram planos dentro da cena; o app acerta durações e instantes */
      const edit: any = { cuts: 5, shotSec: 1, cutsPerMin: 60, fades: 0, transition: 'none', times: [1.2, 2.0, 3.1, 6.0, 9.5] };
      const tg = remixTargets(edit, 12);
      assert.deepEqual(tg.map((x) => [x.start, x.dur]), [[0, 2], [2, 4], [6, 3.5], [9.5, 2.5]]);
      assert.deepEqual(innerShots(edit, tg[0]!), [{ t: 0, dur: 1.2 }, { t: 1.2, dur: 0.8 }]);
      assert.deepEqual(innerShots(edit, tg[1]!), [{ t: 0, dur: 1.1 }, { t: 1.1, dur: 2.9 }]);
      assert.equal(innerShots({ times: [0.7, 1.4, 2.1, 2.8, 3.5, 4.2] } as any, { start: 0, dur: 5 }).length, 5);
      assert.deepEqual(innerShots({ times: [1, 1.33, 1.66] } as any, { start: 0, dur: 3 }), [{ t: 0, dur: 1.66 }, { t: 1.66, dur: 1.34 }], 'cortes de 0,33 s são falsos');
      { const sc: any[] = [{ id: "s09", shots: [{ action: "HELENA in a cream blouse begs", speaker: "HELENA" }, { action: "MARCÃO mocks her", speaker: "MARCÃO" }] }];
        const iss = onScreenIssues(sc, [{ scene: "s09", shot: 1, original: "homem sorrindo", expect: ["MARCÃO"] }, { scene: "s09", shot: 2, expect: ["Marcao"] }], ["HELENA", "MARCÃO"]);
        assert.equal(iss.length, 1); assert.match(iss[0]!, /s09 plano 1/);
        const sc2: any[] = [{ id: "s09", shots: [{ action: "MARCÃO smiles, listening", speaker: "HELENA" }, { action: "HELENA talks", speaker: "HELENA" }] }];
        assert.equal(offscreenSpeakers(sc2, ["HELENA", "MARCÃO"]), 1); assert.equal(sc2[0].shots[0].offscreen, true); assert.equal(sc2[0].shots[1].offscreen, undefined); }
      assert.deepEqual(rescaleShotTimes([{ durationSec: 4, shots: [{ t: 0 }, { t: 1 }] }, { durationSec: 1, shots: [{ t: 0.5 }] }], [2, 2]).map((x: any) => x.shots.map((y: any) => y.t)), [[0, 2], [0.25]]);
      const scenes = [
        { id: 's01', durationSec: 3, shots: [{ t: 0, framing: 'close-up' }, { t: 0.5, framing: 'insert' }] },
        { id: 's02', durationSec: 4, shots: [{ t: 0, framing: 'wide shot' }] },
        { id: 's03', shots: [{ t: 0, framing: '' }] }, { id: 's04', shots: [{ t: 0, framing: 'medium shot' }] }];
      const m = snapToShotMap(scenes, tg, edit);
      assert.deepEqual(m.scenes.map((x: any) => x.durationSec), [2, 4, 3.5, 2.5]);
      assert.equal((m.scenes[0] as any).shots[1].t, 1.2); assert.equal(m.snapped, 1);
      assert.ok(m.issues.some((x) => /^s02: 1 plano\(s\), mas o original tem 2/.test(x)));
      assert.ok(m.issues.some((x) => /^s03: 1 plano\(s\) sem "framing"/.test(x))); }
    assert.equal(speechGainDb(-29.8), 11.8); assert.equal(speechGainDb(-16.2), 0); assert.equal(speechGainDb(-40), 15); assert.equal(speechGainDb(undefined), 0);
    assert.deepEqual(plannedStarts([{ id: 'a', durationSec: 3 }, { id: 'b', durationSec: 2.5 }]).map((x) => x.start), [0, 3]); }
  /* fim da fala pelas palavras transcritas (o teto do remix não corta palavra) */
  { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'we-')); fs.mkdirSync(path.join(d, 'audio'));
    assert.equal(wordsEnd(d), 0);
    fs.writeFileSync(path.join(d, 'audio', 'words.json'), JSON.stringify({ words: [{ w: 'Quem', start: 3.78, end: 3.86 }, { w: 'falando?', start: 3.98, end: 4.2 }] }));
    assert.equal(wordsEnd(d), 4.2); fs.rmSync(d, { recursive: true, force: true }); }
  console.log('channel clone (DNA, métricas, armazenamento portátil) tests: OK');
}
/* Guru Motion Control: trechos de 10 s cobrindo o vídeo, a última janela encostada no fim (sem repetir o que já saiu) */
assert.deepEqual(motionWindows(4), [{ start: 0, seconds: 5, skip: 0 }]);
assert.deepEqual(motionWindows(9.5), [{ start: 0, seconds: 10, skip: 0 }]);
assert.deepEqual(motionWindows(23), [{ start: 0, seconds: 10, skip: 0 }, { start: 10, seconds: 10, skip: 0 }, { start: 18, seconds: 5, skip: 2 }]);
assert.deepEqual(motionWindows(27), [{ start: 0, seconds: 10, skip: 0 }, { start: 10, seconds: 10, skip: 0 }, { start: 17, seconds: 10, skip: 3 }]);
assert.deepEqual(motionWindows(20), [{ start: 0, seconds: 10, skip: 0 }, { start: 10, seconds: 10, skip: 0 }]);
for (const T of [3, 7, 10.2, 12, 15.5, 31, 59.9]) {
  const w = motionWindows(T); const covered = w.reduce((a, x) => a + Math.min(x.seconds, T - x.start) - x.skip, 0);
  assert.ok(Math.abs(covered - T) < 0.35 || T <= 10.2, "cobre " + T + " s: " + covered);
}
assert.equal(motionRatio("9:16"), "9:16"); assert.equal(motionRatio("21:9"), "Auto");
assert.equal(motionSubject("troque o cachorro por um gato"), "ANIMAL"); assert.equal(motionSubject("troque o homem pela mulher"), "HUMAN");
{
  const p = motionPayload({ projectId: 59260, video: "v", image: "i", subject: "HUMAN", ratio: "Auto", seconds: 10, trimStart: 17, videoSec: 27 }) as { modelo: string; projeto_id: number; imagens: string[]; configuracoes: Record<string, unknown> };
  assert.equal(p.modelo, "kling_motion"); assert.equal(p.projeto_id, 59260); assert.deepEqual(p.imagens, ["i"]);
  assert.equal(p.configuracoes["mode"], "character_to_video"); assert.equal(p.configuracoes["trim_start_sec"], 17); assert.equal(p.configuracoes["duration"], 10); assert.equal(p.configuracoes["reference_video"], "v");
}
assert.equal(pce("guru"), "guru"); assert.equal(pce("motion-control"), "guru");
assert.equal(CE_GURU.guru.routeId, "clonar-video-guru-motion");
assert.equal(ceo({ routeId: "clonar-video-guru-motion", skillId: "clonar-video-troca" } as never), "guru");
{ const r = NSR_GURU.find((x) => x.id === "clonar-video-guru-motion") as unknown as { steps: Array<{ id: string; bindings: Array<{ tool?: string }> }> };
  assert.ok(r && r.steps[0]!.bindings[0]!.tool === "guru-motion-frames" && r.steps[1]!.bindings[0]!.tool === "guru-motion"); }
/* quadro do elenco: candidatos espalhados no vídeo, resposta do revisor validada, prompt mantém os outros personagens */
{
  const ts = castFrameTimes(13.04); assert.equal(ts.length, 12); assert.ok(ts[0]! > 0 && ts[11]! < 13.04 - 0.2);
  assert.equal(castFrameTimes(3).length, 5);
  assert.deepEqual(parseCastPick('ok {"tile": 3, "characters": ["black and white cat", "white cat in a ghost mask"]}', 12), { tile: 3, characters: ["black and white cat", "white cat in a ghost mask"] });
  assert.equal(parseCastPick('{"tile": 13}', 12), undefined); assert.equal(parseCastPick('nada', 12), undefined);
  const mp = motionPrompt("troque o gato preto por um laranja", ["white cat in a ghost mask"]);
  assert.match(mp, /white cat in a ghost mask/); assert.match(mp, /do not add, remove or replace anyone else/);
  /* a lista "o resto fica igual: café derramado…" não vai ao modelo (desenhava o café derramado desde o 1º segundo) */
  const mp2 = motionPrompt("Troque o gato preto e branco que segura a caneca por o gato frajola da foto; o resto fica igual: o gato cinza com o esfregão, café derramado, a briga no chão, movimentos e câmera.", []);
  assert.match(mp2, /gato frajola da foto/); assert.doesNotMatch(mp2, /café derramado|briga no chão/);
  assert.equal(swapOnly("o resto fica igual"), "o resto fica igual");
  assert.equal((NSR_GURU.find((x) => x.id === "clonar-video-guru-motion") as unknown as { steps: Array<{ params: Record<string, unknown> }> }).steps[0]!.params["frameAt"], "auto");
}
/* planos: gatos na cozinha (cortes 3,21 e 5,92 s em 13,04 s) = 3 planos, cada um com a sua imagem */
{
  const sh = mergeShots([3.208333, 5.916667], 13.04);
  assert.deepEqual(sh, [[0, 3.21], [3.21, 5.92], [5.92, 13.04]]);
  const w = shotWindows(sh, 13.04);
  assert.deepEqual(w.map((x) => [x.start, x.seconds, x.skip, x.end, x.image]), [[0, 5, 0, 3.21, 0], [3.21, 5, 0, 5.92, 1], [5.92, 5, 0, 13.04, 2], [8.04, 5, 2.88, 13.04, 2]]);
  /* plano curto junta com o vizinho; plano no fim recua e descarta o começo repetido */
  assert.deepEqual(mergeShots([2, 2.5, 9], 12), [[0, 2.5], [2.5, 9], [9, 12]]);
  assert.deepEqual(mergeShots([0.6, 6], 12), [[0, 6], [6, 12]]);
  const tail = shotWindows([[0, 9], [9, 12]], 12);
  assert.deepEqual(tail[1], { start: 7, seconds: 5, skip: 2, end: 12, image: 1 }); /* plano de 3 s no fim: não há como não recuar */
  assert.equal(mergeShots([], 8).length, 1);
  assert.equal(mergeShots(Array.from({ length: 20 }, (_, i) => 2 * (i + 1)), 42).length, 8);
}
/* criar o projeto de clone com o motor Guru mantém a rota (ela não tem plano de cenas, como a do Viggle) */
{
  const s = dsG(fs.mkdtempSync(path.join(os.tmpdir(), "ff-gm-")));
  const p = cpG(s, wceG({ name: "t", idea: "troque o gato", videoType: "custom", skillId: "clonar-video-troca", cloneEngine: "guru" } as never) as never);
  assert.equal(p.routeId, "clonar-video-guru-motion");
  assert.deepEqual(p.route!.steps.map((x) => x.id), ["frames", "edit", "metadata", "thumbnail"]);
  // Guru Motion + troca de personagem no H3 (Wan2GP): duas passadas, a 2ª lê o clone do Guru
  assert.equal(pce("guruh3"), "guruh3"); assert.equal(pce("guru-h3"), "guruh3"); assert.equal(pce("guru"), "guru");
  const pgh = cpG(s, wceG({ name: "t2", idea: "troque o gato", videoType: "custom", skillId: "clonar-video-troca", cloneEngine: "guruh3" } as never) as never);
  assert.equal(pgh.routeId, "clonar-video-guru-h3");
  assert.deepEqual(pgh.route!.steps.map((x) => x.id), ["frames", "motion", "edit", "metadata", "thumbnail"]);
  const mo = pgh.route!.steps[1]!, sw = pgh.route!.steps[2]!;
  assert.deepEqual(framePhaseSteps(pgh.route), ["frames"]);
  { const st = (id: string, kind: string, dependsOn: string[] = []) => ({ id, kind, dependsOn }) as never;
    const sp = splitImages([st("image", "image"), st("video", "video", ["image"]), st("review", "review", ["video"])]);
    assert.deepEqual(sp.images.map((x: { id: string }) => x.id), ["image"]); assert.deepEqual(sp.rest.map((x: { id: string }) => x.id), ["video", "review"]); }
  assert.equal((mo.params!["frameEditors"] as string[])[0], "wan2gp-qwen-swap");
  assert.equal(motionSafeText("a young woman; a cat with white chest and belly"), "a woman; a cat with white front and front");
  assert.equal(sw.params!["source"], "original"); assert.equal(mo.params!["output"], sw.params!["compareWith"]);
  assert.equal(sw.bindings[0]!.type === "builtin" && sw.bindings[0]!.tool, "h3-character-swap");
  assert.equal(ceo({ routeId: "clonar-video-guru-h3" } as never), "guruh3");
  assert.equal(pce("h3wan"), "h3wan"); assert.equal(ceo({ routeId: "clonar-video-h3-wan2gp" } as never), "h3wan");
  { const pw: any = cpG(s, wceG({ name: "t3", idea: "troque o gato", videoType: "custom", skillId: "clonar-video-troca", cloneEngine: "h3wan" } as never) as never);
    assert.deepEqual(pw.route.steps.map((x: { id: string }) => x.id), ["edit", "metadata", "thumbnail"]); assert.equal(pw.route.steps[0].bindings[0].tool, "h3-character-swap"); assert.equal(pw.route.steps[0].params.source, "original"); }
  const wr = fs.mkdtempSync(path.join(os.tmpdir(), "wan-")); fs.mkdirSync(path.join(wr, "loras", "minimax_h3"), { recursive: true });
  assert.equal(h3SwapLoraFile(wr), H3_SWAP_LORA_URL);
  assert.equal(h3SwapAccelLora(wr), H3_SWAP_ACCEL_URL);
  for (const x of ["h3_character_swap_v1.1.safetensors", "h3_character_swap_v1.5.safetensors", "h3_image_character_swap_v1.safetensors", "viggle_remake_swap_bf16.safetensors", "MiniMax-H3-Ref2VA-Acc-8Step.safetensors", "minimax_h3_lightx2v_ref2v_turbo_8step_alpha8_v1.0_768p_bf16.safetensors"]) fs.writeFileSync(path.join(wr, "loras", "minimax_h3", x), "");
  assert.equal(h3SwapLoraFile(wr), "h3_character_swap_v1.5.safetensors");
  assert.equal(h3SwapAccelLora(wr), "minimax_h3_lightx2v_ref2v_turbo_8step_alpha8_v1.0_768p_bf16.safetensors");
  assert.equal(h3SwapAligned("h3_character_swap_v1.5.safetensors"), false); assert.equal(h3SwapAligned(H3_SWAP_LORA_URL), true);
  assert.match(h3SwapPromptV15("x", "y", true), /<Picture 2> shows the new character earlier/); assert.doesNotMatch(h3SwapPromptV15("x", "y"), /Picture 2/); assert.match(h3SwapPromptV15("x", "y", false, "the husky"), /Do not change the husky:/);
  assert.match(h3SwapPromptV15("x", "y"), /exactly the same outfit as the replaced character in <Video 1>/); assert.doesNotMatch(h3SwapPromptV15("x", "y"), /markings and clothing/);
  assert.match(h3SwapPromptV15("o gato laranja de roupão rosa", "tuxedo cat"), /^Replace the one in <Video 1> who is o gato laranja de roupão rosa with the character in <Picture 1>: tuxedo cat\./);
  assert.ok(h3SwapPrompt("tuxedo cat").includes("<Subject 1> is the tuxedo cat shown in <Picture 1>"));
}
main().catch((e) => { console.error(e); process.exit(1); });

{ /* nova versão da ferramenta muda a chave de cache (etapa refeita) */
  const p = { quality: 'standard' } as never; const st = { id: 'edit', kind: 'edit', params: { a: 1 } } as never;
  const b = { type: 'builtin', tool: 'h3-character-swap' } as never; const k1 = cacheKey(p, st, b);
  BUILTIN_TOOL_VERSION['h3-character-swap'] = (BUILTIN_TOOL_VERSION['h3-character-swap'] ?? 0) + 1;
  if (cacheKey(p, st, b) === k1) throw new Error('cacheKey não mudou com BUILTIN_TOOL_VERSION');
  BUILTIN_TOOL_VERSION['h3-character-swap']! -= 1; }

{ /* janelas do H3 não atravessam cortes */
  const a = h3Segments(15, 8, []); if (a.length !== 2 || Math.abs(a[1]!.s - 7.5) > 1e-6) throw new Error('h3Segments sem cortes');
  const b = h3Segments(22, 8, [9.4, 11.2, 11.5]); /* 11.5 a 0,3 s do corte anterior entra no plano */
  if (b.some((x) => x.s < 9.4 && x.s + x.d > 9.41)) throw new Error('janela atravessa o corte 9.4');
  if (Math.abs(b.reduce((t, x) => t + x.d, 0) - 22) > 1e-6) throw new Error('h3Segments não cobre o vídeo');
  if (b.some((x) => x.d > 8.0001)) throw new Error('trecho maior que a janela'); }

{ /* FALAS em título markdown (Claude Code) e com intervalo de tempo */
  const md = '# T\n\n## FALAS\n- **ANA:** Oi, tudo bem? (2,2–4,0 s)\n- BIA: Tudo. (4,0 s)\n\n## SOM\nx';
  if (scriptSpeechWords(md) !== 4) throw new Error('scriptSpeechWords markdown: ' + scriptSpeechWords(md));
  if (scriptSpeechWords('FALAS:\n  ANA: Oi, tudo bem? (2,2–4,0 s)\n') !== 3) throw new Error('scriptSpeechWords simples'); }

{ /* Claude Code headless: com shell liberado pelo app, libera o Bash (revisor medindo com ffprobe/ffmpeg) */
  const a = ["-p", "--permission-mode", "acceptEdits"];
  if (!claudeNeedsShell({ command: "C:\\Users\\x\\.local\\bin\\claude.exe" }, a, true)) throw new Error("claude.exe sem Bash");
  if (!claudeNeedsShell({ command: "claude" }, a, true)) throw new Error("claude sem Bash");
  if (claudeNeedsShell({ command: "claude" }, a, false)) throw new Error("sem allowShell não libera");
  if (claudeNeedsShell({ command: "claude" }, [...a, "--allowedTools", "Read"], true)) throw new Error("respeita --allowedTools do usuário");
  if (claudeNeedsShell({ command: "agy" }, a, true)) throw new Error("só o Claude Code"); }

{ /* remix: falas alongam, o total continua o do original e speechMax é o teto */
  const sc: Array<{ id: string; narration?: string; durationSec?: number; speechMax?: number }> = [{ id: "s01", narration: "uma fala bem comprida que não cabe em dois segundos de jeito nenhum" }, { id: "s02" }, { id: "s03" }, { id: "s04", narration: "oi" }];
  const r = remixDurations(sc, [2, 4, 4, 2], 2.6);
  if (!(r.list[0]!.durationSec! > 4)) throw new Error("fala não alongou");
  if (Math.abs(r.sum - 12) > 0.05) throw new Error("total mudou: " + r.sum);
  if (r.list.some((s) => s.speechMax !== s.durationSec)) throw new Error("speechMax ≠ duração");
  if (r.list[1]!.durationSec! < 1.2) throw new Error("cena muda abaixo de 1,2 s");
  const u = remixDurations([{ id: "s01", durationSec: 9, manualDuration: true }], [2], 2.6);
  if (u.list[0]!.durationSec !== 9) throw new Error("duração do usuário mudou"); }

{ /* leitura da HQ: faixas cortadas nas calhas e nunca no meio de um balão */
  const { stripCuts, rowStdDev, castSoFar } = require('../main/comic-read') as typeof import('../main/comic-read');
  const std = Array.from({ length: 300 }, (_, y) => (y >= 95 && y <= 100) || (y >= 200 && y <= 204) ? 0 : 40);
  const c = stripCuts(std, 80, 40, 160);
  if (c[0] !== 0 || !c.slice(1).every((y) => std[y] === 0)) throw new Error('stripCuts fora da calha: ' + c.join(','));
  const noGutter = Array.from({ length: 300 }, (_, y) => (y === 130 ? 10 : 40));
  if (!stripCuts(noGutter, 80, 40, 160).includes(130)) throw new Error('sem calha: deveria cortar na linha mais lisa');
  const g = Buffer.from([0, 0, 0, 0, 0, 255, 0, 255]);
  const r = rowStdDev(g, 4); if (r[0] !== 0 || !(r[1]! > 100)) throw new Error('rowStdDev');
  if (!castSoFar('PERSONAGENS: Homem loiro de terno; nenhum\nPERSONAGENS: nenhum').includes('Homem loiro')) throw new Error('castSoFar'); }

{ /* cota do Guru: o lote espera a renovação e continua */
  const { quotaWaitMs } = require("../main/batch") as typeof import("../main/batch");
  const { noteGuruQuota, guruQuotaResetAt } = require("../main/guru") as typeof import("../main/guru");
  const now = Date.parse("2026-12-25T15:00:00Z");
  if (quotaWaitMs(now + 3600_000, now) !== 3600_000 + 120_000) throw new Error("quotaWaitMs 1 h");
  if (quotaWaitMs(now + 30 * 3600_000, now) !== undefined) throw new Error("quotaWaitMs longe demais");
  if (quotaWaitMs(undefined, now) !== undefined) throw new Error("quotaWaitMs sem cota");
  noteGuruQuota({ remaining: 0, nextResetAt: "2026-12-26T03:00:00.000Z" }, now);
  if (guruQuotaResetAt(now) !== Date.parse("2026-12-26T03:00:00.000Z")) throw new Error("noteGuruQuota");
  noteGuruQuota({ remaining: 0 }, now);
  if (guruQuotaResetAt(now) !== Date.parse("2026-12-26T03:00:00.000Z")) throw new Error("renovação padrão 03:00 UTC");
  noteGuruQuota({ remaining: 5 }, now);
  if (guruQuotaResetAt(now) !== undefined) throw new Error("cota de volta"); }

{ /* HQ: a bíblia copia a aparência lida, sem inventar traços */
  const { hqFidelityRule } = require("../main/executors") as typeof import("../main/executors");
  const r = hqFidelityRule("asset_design");
  if (!/cicatriz/.test(r) || !/AMBIENTES/.test(r) || !/OBJETOS/.test(r)) throw new Error("hqFidelityRule bíblia");
  if (!hqFidelityRule("scene_plan") || hqFidelityRule("video")) throw new Error("hqFidelityRule etapas"); }

{ /* falas no idioma do projeto: inglês num projeto pt-BR é detectado */
  const { englishShare, speechLinesOf } = require("../main/executors") as typeof import("../main/executors");
  const plan = JSON.stringify([{ narration: "x", shots: [{ line: "YOU ALWAYS SEEM TO BE PASSING ME BY, HAL." }, { line: "OH, HI, BETTY. I'M SORRY! I WAS DEEP IN THOUGHT." }] }, { narration: "Você sempre passa por mim, Hal." }]);
  const l = speechLinesOf("scene_plan", plan);
  if (l.length !== 3) throw new Error("speechLinesOf plano: " + l.length);
  if (Math.abs(englishShare(l) - 2 / 3) > 0.01) throw new Error("englishShare: " + englishShare(l));
  if (englishShare(speechLinesOf("script", "HAL: Eu não consigo dizer o que penso.\nBETTY: Você quer ir ao cinema?")) !== 0) throw new Error("pt-BR marcado como inglês"); }

{ /* H3: o modelo local é obrigado a escrever os planos (quem fala + fala) — rota Wan2GP H3 ref2va também conta */
  const { stepSchema } = require("../shared/strict") as typeof import("../shared/strict");
  const { usesRef2vShots } = require("../main/prompts") as typeof import("../main/prompts");
  const h3 = stepSchema("scene_plan", { h3: true }) as { items: { required: string[]; properties: { shots: { items: { required: string[] } } } } };
  if (!h3.items.required.includes("shots") || !h3.items.properties.shots.items.required.includes("line")) throw new Error("esquema H3 sem planos");
  const route = { steps: [{ id: "video", kind: "video", enabled: true, bindings: [{ type: "wan2gp", template: "wan2gp-h3-ultraframe-ref2va.json" }] }] } as never;
  if (!usesRef2vShots({ route })) throw new Error("Wan2GP H3 ref2va não pede planos"); }

{ /* HQ: bíblia e plano conferidos contra a leitura (mangá de 25/12) */
  const { hqBibleIssues, hqPlanIssues } = require("../main/executors") as typeof import("../main/executors");
  {
    const { pagePrompt } = require("../main/comic-read") as typeof import("../main/comic-read");
    const pp = pagePrompt(1, "português");
    if (!/PÁGINA 1 inteira/.test(pp) || !/TODOS os painéis/.test(pp) || /faixa 1 de 1/.test(pp) || !/rabicho/.test(pp) || !/DIREITA para a esquerda/.test(pp)) throw new Error("pagePrompt: " + pp.slice(0, 200));
  }
  {
    const { speakerIssues, scriptLines } = require("../main/executors") as typeof import("../main/executors");
    const rd = 'PAINEL: 1\nFALAS:\n- fora do quadro (voz de aparelho, TV ou rádio) — "A motivação para os crimes aparenta ser ganho monetário..."\n- garoto — "..."\nPAINEL: 2\nFALAS:\n- garoto (pensamento) — "Devem haver outros..."\n- garoto (pensamento) — "Pessoas como eu, que necessitam de uma mão amiga."\nPAINEL: 3\nFALAS:\n- mãe (lembrança) — "Por isso você precisa fazer boas ações."\nPAINEL: 4\nFALAS:\n- garoto — "Isso mesmo."\n- garoto — "Você tinha razão."\n- garoto — "Mãe..."';
    const sc = 'TAKAHIRO: "A motivação para os crimes aparenta ser ganho monetário..."\nTAKAHIRO: "Devem haver outros..."\nTAKAHIRO: "Pessoas como eu, que necessitam de uma mão amiga."\nSÓFIA: "Por isso você precisa fazer boas ações."\nTAKAHIRO: "Isso mesmo."\nSÓFIA: "Você tinha razão."';
    const si = speakerIssues(scriptLines(sc), rd);
    if (si.length !== 2 || !/aparelho/.test(si[0]!) || !/TAKAHIRO/.test(si[0]!) || !/razão/.test(si[1]!) || !/não de SÓFIA/.test(si[1]!)) throw new Error("speakerIssues: " + JSON.stringify(si));
    const { looksLikeReading } = require("../main/executors") as typeof import("../main/executors");
    if (!looksLikeReading(rd + "\nENQUADRAMENTO: close\nPERSONAGENS: garoto\nAÇÃO: olha") || looksLikeReading(sc)) throw new Error("looksLikeReading");
    if (scriptLines('PERSONAGENS: garoto\nAÇÃO: olha\nHARUTO: "Oi."').length !== 1) throw new Error("scriptLines: leitura contada como fala");
    if (speakerIssues([{ who: "HARUTO (Pensamento)", text: "Devem haver outros..." }, { who: "HARUTO", text: "Isso mesmo." }], rd).length) throw new Error("speakerIssues: (Pensamento) é o mesmo nome");
    if (speakerIssues(scriptLines(sc.replace('TAKAHIRO: "A motivação', 'TV: "A motivação').replace('SÓFIA: "Você', 'TAKAHIRO: "Você')), rd).length) throw new Error("speakerIssues: roteiro certo acusado");
  }
  {
    const { voiceGenderIssues } = require("../main/executors") as typeof import("../main/executors");
    const b = "## Vozes\n- **Sakura**: feminina, 12 anos, voz suave.\n- **Yami**: feminina, 40 anos, calma.\n\n## Relações e arcos\nSakura é o protagonista, um garoto de 12 anos. Yami é sua mãe, que aparece em lembrança.";
    const vi = voiceGenderIssues(b);
    if (vi.length !== 1 || !/Sakura/.test(vi[0]!) || !/garoto/.test(vi[0]!)) throw new Error("voiceGenderIssues: " + JSON.stringify(vi));
    if (voiceGenderIssues(b.replace("Sakura**: feminina", "Sakura**: masculina")).length) throw new Error("voiceGenderIssues: voz certa acusada");
    /* nome com ponto ("MR. OSGOOD"): o escape quebrado gerava regex inválida e derrubava a bíblia da HQ */
    if (voiceGenderIssues("## Vozes\n- **MR. OSGOOD**: masculina, 55 anos.\n\n## Relações e arcos\nMR. OSGOOD é o chefe, um homem de 55 anos.").length) throw new Error("voiceGenderIssues: MR. OSGOOD");
  }
  const reading = "PERSONAGENS: Menino (cabelo preto curto, uniforme escolar). AÇÃO: parado em uma rua com prédios ao fundo. PERSONAGENS: Menina (cabelo preto curto).";
  const bible = "## Época\nPré-história/Idade da Pedra\n\n## Personagens fixos\n- **MÁRCIO**: 15 anos, cabelo preto curto\n- **MARTINHO**: 20 anos, cabelo ruivo curto\n\n## Cenários\n- **Praia ao pôr do sol**: x\n- **Rua com prédios**: y\n";
  const iss = hqBibleIssues(bible, reading);
  if (iss.length !== 3 || !/MARTINHO/.test(iss[0]!) || !/Praia/.test(iss[1]!) || !/época/.test(iss[2]!)) throw new Error("hqBibleIssues: " + JSON.stringify(iss));
  if (hqBibleIssues("## Época\nAtual\n## Personagens fixos\n- **A**: cabelo preto\n## Cenários\n- **Rua**: x\n", reading).length) throw new Error("hqBibleIssues falso positivo");
  const plan = JSON.stringify([{ id: "s01", narration: "", shots: [{ line: "E o suspeito continua foragido.", action: "olha" }, { line: "", action: "" }] }]);
  const script = "MÁRCIO: E o suspeito continua foragido.\nSOFIA: Por isso você precisa fazer boas ações.";
  const pi = hqPlanIssues(plan, script, 40);
  if (pi.length !== 4 || !/4/.test(pi[0]!) || !/speaker/.test(pi[1]!) || !/vazio/.test(pi[2]!) || !/boas/.test(pi[3]!)) throw new Error("hqPlanIssues: " + JSON.stringify(pi)); }

{ /* HQ: correção que apaga os personagens e fala sem quem fala */
  const { hqBibleIssues, hqPlanIssues } = require("../main/executors") as typeof import("../main/executors");
  const r = "PERSONAGENS: Menino (cabelo preto curto). AÇÃO: rua com prédios.";
  if (!hqBibleIssues("## Cenários\n- **Rua com prédios**: x\n## Objetos fixos\n- **Mochila**: branca\n", r).some((x) => /Personagens fixos/.test(x))) throw new Error("bíblia sem personagens");
  const p = JSON.stringify([1, 2, 3, 4].map((i) => ({ id: "s0" + i, shots: [{ line: "Mãe...", speaker: i === 2 ? "" : "MÁRCIO", action: "olha" }] })));
  if (!hqPlanIssues(p, "MÁRCIO: Mãe...", 40).some((x) => /speaker.*s02/.test(x))) throw new Error("fala sem speaker"); }

{ /* HQ: falas na narração com NARRATOR (planos sem fala) e cenários sem personagens no sets.md */
  const { hqBibleIssues, hqPlanIssues } = require("../main/executors") as typeof import("../main/executors");
  const p = JSON.stringify([1, 2, 3, 4].map((i) => ({ id: "s0" + i, narration: "Mãe... você tinha razão.", speaker: "NARRATOR", shots: [{ line: "", speaker: "", action: "olha" }] })));
  if (!hqPlanIssues(p, "MÁRCIO: Mãe... você tinha razão.", 40).some((x) => /sem fala nos planos/.test(x))) throw new Error("narração no lugar dos planos");
  if (hqBibleIssues("## Cenários\n- **Rua com prédios**: x\n", "PERSONAGENS: Menino. rua com prédios", { people: false }).length) throw new Error("sets.md cobrado por personagens"); }

{ /* bíblia refeita: itens da bíblia anterior deste projeto saem das referências */
  const os = require("node:os") as typeof import("node:os"); const fsx = require("node:fs") as typeof import("node:fs"); const px = require("node:path") as typeof import("node:path");
  const ch = require("../main/characters") as typeof import("../main/characters");
  const root = fsx.mkdtempSync(px.join(os.tmpdir(), "bib-"));
  const st = { workspace: root, projectsDir: px.join(root, "projects") } as never;
  const mk = (name: string, tags: string[]) => ch.saveCharacter(st, { name, look: "x", entity: "location", kind: "outro", tags } as never);
  const praia = mk("Praia ao por do sol", ["bíblia", "p1"]); const minha = mk("Minha rua", ["usuario"]);
  const p = { id: "p1", attachments: [{ file: "locations/" + praia.id + ".png", kind: "image", use: "reference" }, { file: "locations/" + minha.id + ".png", kind: "image", use: "reference" }, { file: "pagina-01.webp", kind: "image", use: "scene" }], characters: [{ id: praia.id, name: "Praia" }] } as never as import("../shared/types").Project;
  const n = ch.dropBibleItems(st, p);
  if (n !== 2 || p.attachments!.length !== 2 || p.attachments!.some((a) => a.file.includes(praia.id))) throw new Error("dropBibleItems: " + n + " " + JSON.stringify(p.attachments));
  fsx.rmSync(root, { recursive: true, force: true }); }

{ const { ctxOverflow } = require("../main/harness") as typeof import("../main/harness");
  if (!ctxOverflow(15000, 16384) || ctxOverflow(9000, 16384) || ctxOverflow(15000, 0)) throw new Error("ctxOverflow"); }

{ /* modelo local sem ferramentas: arquivos citados vão por extenso */
  const os = require("node:os") as typeof import("node:os"); const fsx = require("node:fs") as typeof import("node:fs"); const px = require("node:path") as typeof import("node:path");
  const { inlineProjectFiles } = require("../main/executors") as typeof import("../main/executors");
  const d = fsx.mkdtempSync(px.join(os.tmpdir(), "inl-")); fsx.writeFileSync(px.join(d, "script.md"), "MÁRCIO: Mãe..."); fsx.mkdirSync(px.join(d, "assets")); fsx.writeFileSync(px.join(d, "assets", "assets.md"), "## Personagens");
  const out = inlineProjectFiles(`Leia ${px.join(d, "script.md")}. Use assets/assets.md e /etc/passwd.md`, d);
  if (!/MÁRCIO: Mãe/.test(out) || !/## Personagens/.test(out) || /passwd/.test(out)) throw new Error("inlineProjectFiles: " + out);
  fsx.writeFileSync(px.join(d, "review.json"), "{\"score\":4}");
  const out2 = inlineProjectFiles(`Leia script.md e escreva ${px.join(d, "review.json")}`, d, 40000, [px.join(d, "review.json")]);
  if (/score/.test(out2) || !/MÁRCIO/.test(out2)) throw new Error("inlineProjectFiles exclude: " + out2);
  fsx.rmSync(d, { recursive: true, force: true }); }

{ /* indicação de plano no roteiro não é fala; cena repetida volta */
  const { hqPlanIssues } = require("../main/executors") as typeof import("../main/executors");
  const sc = (id: string, l: string) => ({ id, shots: [{ speaker: "MENINO", line: l, action: "x" }] });
  const p = JSON.stringify([sc("s01", "Mãe..."), sc("s02", "Isso mesmo."), sc("s03", "Eu serei aquele."), sc("s04", "Eu serei aquele.")]);
  const r = hqPlanIssues(p, "MÉDIO: MENINO triste, olhando para baixo\nMENINO: Mãe...\nMENINO: Isso mesmo.\nMENINO: Eu serei aquele.", 40);
  if (r.length !== 1 || !/s04/.test(r[0]!)) throw new Error("hqPlanIssues plano/repetida: " + JSON.stringify(r)); }

{ /* revisão local: fatos medidos pelo app em vez de ferramentas */
  const rf = require("../main/review-facts") as typeof import("../main/review-facts");
  const pr = rf.parseProbe(JSON.stringify({ format: { duration: "44.77" }, streams: [{ codec_type: "video", codec_name: "h264", width: 1080, height: 1920, avg_frame_rate: "30/1" }, { codec_type: "audio", codec_name: "aac" }] }));
  if (pr.width !== 1080 || pr.fps !== 30 || !pr.hasAudio || Math.abs(pr.duration - 44.77) > 0.01) throw new Error("parseProbe: " + JSON.stringify(pr));
  const ld = rf.parseLoudness("[silencedetect] silence_start: 3.2\n[silencedetect] silence_end: 4.5 | silence_duration: 1.3\nmean_volume: -20.1 dB\nmax_volume: -1.2 dB\n  Summary:\n  Integrated loudness:\n    I:         -15.8 LUFS\n  True peak:\n    Peak:       -1.1 dBFS");
  if (ld.lufs !== -15.8 || ld.truePeak !== -1.1 || ld.meanDb !== -20.1 || ld.silences.length !== 1 || ld.silences[0]![1] !== 4.5) throw new Error("parseLoudness: " + JSON.stringify(ld));
  const txt = rf.factsText({ ...pr, ...ld, frames: [{ t: 2.5, file: "x.jpg" }] }, { scenes: [{ id: "s01", title: "Rua", durationSec: 8, narration: "", shots: [{ speaker: "MENINO", line: "Mãe..." }] }, { id: "s02", title: "Sala", durationSec: 6, narration: "Era noite." }] } as never, { target: 45, res: "1080x1920" });
  if (!/44,8 s/.test(txt) || !/dentro de ±20%/.test(txt) || !/s02 @8,0 s/.test(txt) || !/MENINO: "Mãe\.\.\."/.test(txt) || !/narração: "Era noite\."/.test(txt) || !/3,2–4,5 s/.test(txt)) throw new Error("factsText: " + txt);
  const { stepSchema } = require("../shared/strict") as typeof import("../shared/strict");
  if (!stepSchema("review", { projectReview: true }) || stepSchema("review")) throw new Error("stepSchema review");
  const fp = rf.framePlan(44.8, [{ id: "s01", durationSec: 8 }, { id: "s02", durationSec: 6 }, { id: "s03", durationSec: 10 }]);
  if (fp.length !== 4 || fp[0]!.scene || fp[1]!.t !== 4 || fp[2]!.scene !== "s02" || fp[2]!.t !== 11 || fp[3]!.t !== 19) throw new Error("framePlan: " + JSON.stringify(fp));
  if (rf.framePlan(30, Array.from({ length: 20 }, (_, i) => ({ id: "s" + i, durationSec: 1.5 }))).length > 10) throw new Error("framePlan máx");
  const t2 = rf.factsText({ ...pr, ...ld, frames: [{ t: 2.5, file: "a" }, { t: 4, file: "b", scene: "s01" }] }, { scenes: [] } as never, { target: 45, res: "1080x1920" });
  if (!/1\) 2,5 s gancho; 2\) 4,0 s meio da cena s01/.test(t2)) throw new Error("factsText quadros: " + t2); }

{ /* regra de fidelidade à HQ respeita o prompt do projeto */
  const { hqFidelityRule } = require("../main/executors") as typeof import("../main/executors");
  for (const k of ["asset_design", "scene_plan"]) if (!/MENOS os pedidos explícitos da "Ideia"/.test(hqFidelityRule(k))) throw new Error("hqFidelityRule ideia: " + k); }

{ /* leitura da HQ pede o cenário; regra da bíblia sem exemplo de cinema */
  const { stripPrompt } = require("../main/comic-read") as typeof import("../main/comic-read");
  const { hqFidelityRule } = require("../main/executors") as typeof import("../main/executors");
  if (!/CENÁRIO:/.test(stripPrompt(1, 1, 2, "português"))) throw new Error("stripPrompt cenário");
  if (/cinema/.test(hqFidelityRule("asset_design"))) throw new Error("hqFidelityRule exemplo de cinema"); }

{ /* etapa sets grava sets.md (não a bíblia) */
  const { buildPrompt } = require("../main/prompts") as typeof import("../main/prompts");
  const ctx = { step: { id: "sets", kind: "asset_design", scope: "project", bindings: [], dependsOn: [] }, projectDir: "/p", outDir: "/p/out", project: { id: "x", name: "x", idea: "i", videoType: "custom", aspect: "9:16", targetDurationSec: 40, language: "pt-BR", scenes: [], memories: [], route: { steps: [] } }, settings: {} } as never;
  const pr = buildPrompt(ctx);
  if (!/Grave o resultado em: [^\n]*sets\.md/.test(pr)) throw new Error("sets grava sets.md: " + (/Grave o resultado em: [^\n]*/.exec(pr)?.[0] ?? pr.slice(0, 200))); }

{ /* recado do modelo não substitui o arquivo */
  const os = require("node:os") as typeof import("node:os"); const fsx = require("node:fs") as typeof import("node:fs"); const px = require("node:path") as typeof import("node:path");
  const { stdoutIsContent } = require("../main/executors") as typeof import("../main/executors");
  const d = fsx.mkdtempSync(px.join(os.tmpdir(), "sic-")); const f = px.join(d, "assets.md"); fsx.writeFileSync(f, "## Personagens fixos"); const old = new Date(Date.now() - 3600000); fsx.utimesSync(f, old, old);
  if (stdoutIsContent("## Personagens fixos\n- **A**: x", f, Date.now() - 60000) !== true) throw new Error("stdoutIsContent velho");
  const now = new Date(); fsx.utimesSync(f, now, now);
  if (stdoutIsContent("## Personagens", f, Date.now() - 1000) !== false) throw new Error("stdoutIsContent gravado agora");
  if (stdoutIsContent("Arquivo `assets/assets.md` atualizado com sucesso.\n**Correções**", f, Date.now() - 60000) !== false) throw new Error("stdoutIsContent recado");
  fsx.rmSync(d, { recursive: true, force: true }); }

{ /* bíblia da HQ: crianças da leitura não viram adultos; "Nenhum objeto" não é item */
  const { hqBibleIssues } = require("../main/executors") as typeof import("../main/executors");
  const { bibleSection } = require("../main/characters") as typeof import("../main/characters");
  const bib = "## Personagens fixos\n- **TOKI**: 25 anos, cabelo preto curto\n- **YAMI**: 28 anos, cabelo preto\n";
  if (!hqBibleIssues(bib, "PERSONAGENS: menino (cabelo preto curto)\nPERSONAGENS: menina").some((x) => /idade/.test(x))) throw new Error("hqBibleIssues idade");
  if (hqBibleIssues(bib.replace("25 anos", "12 anos"), "PERSONAGENS: menino (cabelo preto curto)").some((x) => /idade/.test(x))) throw new Error("hqBibleIssues idade ok");
  const kidsAll = "## Personagens fixos\n- **TOKI**: 12 anos, cabelo preto\n- **SAKURA**: 10 anos, cabelo preto\n";
  if (!hqBibleIssues(kidsAll, "PERSONAGENS: menino", { script: "TOKI: Mãe... Você tinha razão." }).some((x) => /mãe\/pai/.test(x))) throw new Error("hqBibleIssues mãe adulta");
  if (bibleSection("## Objetos fixos\n- **Nenhum objeto**: nada citado\n- **Chave**: chave prateada", /Objetos/).map((x) => x.name).join() !== "Chave") throw new Error("bibleSection nenhum"); }

{ /* revisão local: descrição de cada quadro entra como texto */
  const rf = require("../main/review-facts") as typeof import("../main/review-facts");
  const base = { duration: 44.8, width: 1080, height: 1920, fps: 30, videoCodec: "h264", audioCodec: "aac", hasAudio: true, silences: [] as Array<[number, number]> };
  const t = rf.factsText({ ...base, frames: [{ t: 4, file: "a", scene: "s01", desc: "Homem adulto de costas\n numa sala." }] }, { scenes: [] } as never, { target: 45, res: "1080x1920" });
  if (/quadros anexados/.test(t)) throw new Error("factsText desc: " + t);
  const g = (v: number) => Array(256).fill(v) as number[];
  const fr = [{ t: 2.5, file: "g", desc: "Homem de costas." , thumb: g(50) }, { t: 4, file: "a", scene: "s01", desc: "Homem adulto de costas\n numa sala.", thumb: g(50) }, { t: 13, file: "b", scene: "s02", desc: "Homem de costas.", thumb: g(55) }, { t: 20, file: "c", scene: "s03", desc: "Duas crianças.", thumb: g(140) }];
  const t3 = rf.factsText({ ...base, frames: fr }, { scenes: [{ id: "s01", title: "A", durationSec: 8, narration: "" }, { id: "s02", title: "B", durationSec: 10, narration: "" }, { id: "s03", title: "C", durationSec: 4, narration: "" }] } as never, { target: 45, res: "1080x1920" });
  if (!/s01 @0,0 s .*\|\| TELA: Homem adulto de costas numa sala\./.test(t3) || !/TELA NO GANCHO \(2,5 s\)/.test(t3) || !/s01 e s02 mostram a MESMA imagem/.test(t3) || /s03 mostram/.test(t3)) throw new Error("factsText tela/repetida: " + t3); }

/* editor de storyboard: planos limpos e guia 3D por plano */
{
  const c = cleanShots([{ t: 0, framing: ' close-up ', action: 'HELENA olha', line: '' }, { t: 'x', action: '' }, { t: 1.5, action: 'MARCÃO entra', speaker: 'MARCÃO', line: 'Oi', offscreen: true }], 4);
  assert.equal(c.length, 2); assert.equal(c[0]!.framing, 'close-up'); assert.equal(c[0]!.line, undefined); assert.equal(c[1]!.t, 1.5); assert.equal(c[1]!.offscreen, true);
  const d = cleanShots([{ t: 3, action: 'a' }, { t: 1, action: 'b' }], 4);
  assert.deepEqual(d.map((x) => x.t), [0, 2]);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sbg-'));
  const png = 'data:image/png;base64,' + Buffer.from('89504e470d0a1a0a', 'hex').toString('base64');
  assert.equal(saveGuides(tmp, [{ sceneId: 's01', shot: 1, dataUrl: png }, { sceneId: '../x', dataUrl: 'nada' }]).length, 1);
  assert.ok(sceneGuide3d(tmp, 's01')?.endsWith('guia-3d-1.png'));
  saveGuides(tmp, [{ sceneId: 's03', dataUrl: png, layout: 'HELENA: left of frame,\n facing the camera, talking' }]);
  assert.equal(guideLayout(tmp, 's03'), 'HELENA: left of frame, facing the camera, talking');
  assert.match(guide3dClause(guideLayout(tmp, 's03')), /stands in for the named character.*HELENA: left of frame/);
  assert.doesNotMatch(guide3dClause(''), /named character/);
  assert.equal(sceneGuide3d(tmp, 's02'), undefined);
  assert.equal(removeGuide(tmp, 's01', 1), true); assert.equal(sceneGuide3d(tmp, 's01'), undefined);
  console.log('storyboard editor: OK');
}

/* acabamento de cinema */
{
  assert.equal(cinemaOf({ skillId: 'drama-serie-cinematografica' }).on, true);
  assert.equal(cinemaOf({ skillId: 'remix-video-referencia' }).on, false);
  assert.equal(cinemaOf({ skillId: 'drama-x', videoStyle: 'anime' }).grade, 'none');
  assert.equal(cinemaOf({ skillId: 'drama-x', cinema: { maxShotSec: 2 } }).maxShotSec, 2);
  const st = withCinemaLook('Cinematic live-action film still, photorealistic, low contrast, subtle film grain, muted natural color palette', { skillId: 'drama-x' });
  assert.match(st, /deep rich blacks/); assert.match(st, /faces always clearly lit/); assert.doesNotMatch(st, /low contrast/);
  assert.equal(withCinemaLook('anime style', { skillId: 'drama-x' }), 'anime style');
  assert.match(cinemaPlanText({ skillId: 'drama-x', cinema: { maxShotSec: 2 } }, 'scene_plan'), /passa de 2 s/);
  assert.equal(cinemaPlanText({ skillId: 'remix-x' }, 'scene_plan'), '');
  const r = capShotLengths([{ id: 's01', durationSec: 6, shots: [{ t: 0 }, { t: 1 }] }, { id: 's02', durationSec: 4, shots: [{ t: 0 }, { t: 2 }] }], 2);
  assert.equal(r.scenes[0]!.durationSec, 4); assert.deepEqual(r.scenes[0]!.shots!.map((x) => x.t), [0, 2]); assert.equal(r.fixed.length, 1);
  assert.equal(episodeTitle('TITULO: O Rei do Abacaxi\n', 'x'), 'O Rei do Abacaxi');
  assert.equal(titleCardAt(3, 5), undefined); assert.equal(titleCardAt(3.5, 30)!.start, 3.5);
  assert.ok(gradeFilters('cinema').length >= 3); assert.equal(gradeFilters('none').length, 0);
  assert.equal(exposureFix(78, 75), 1); assert.ok(exposureFix(78, 43) > 1.3); assert.ok(exposureFix(78, 43) <= 1.45);
  assert.ok(!gradeFilters('cinema').some((x) => x.startsWith('vignette')));
  console.log('cinema finish: OK');
  {
    const { continuousJoins } = require('../main/remix-long');
    const { fidelityCorrection, fidelityPrompt } = require('../main/remix-fidelity');
    const { editRhythm } = require('../main/references');
    assert.deepEqual(continuousJoins({ times: [], shots: [15.2] } as never, 15.2), [true, false]);
    assert.deepEqual(continuousJoins({ times: [4] } as never, 9), [false, false]);
    assert.equal(editRhythm([], 15.2, 0)!.transition, 'none');
    assert.match(fidelityCorrection(['t≈1.0s: câmera alta → eye-level static camera']), /CORRECTIONS.*eye-level static camera/);
    assert.equal(fidelityCorrection([]), '');
    assert.match(fidelityPrompt('x.jpg', { mode: 'new-story', similarity: 65 }), /NÃO aponte diferença de conteúdo/);
    console.log('remix fidelity: OK');
  }
  {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const PV = require('../vila/previs.js');
    assert.equal(PV.parseSize('medium close-up'), 'close'); assert.equal(PV.parseSize('close-up'), 'closeUp'); assert.equal(PV.parseSize('wide shot'), 'wide'); assert.equal(PV.parseSize('plano médio'), 'medium');
    assert.equal(PV.parseAngle('low angle'), 'low'); assert.equal(PV.parseMove('pushes in slowly'), 'push'); assert.equal(PV.parseMove('tracks right'), 'follow');
    assert.equal(PV.envFor('Kitchen at night'), 'cozinha'); assert.equal(PV.moodFor('wet avenue at night, neon'), 'noite'); assert.equal(PV.moodFor('sunset traffic'), 'tarde');
    const p = PV.planShot({ framing: 'wide shot', camera: 'static', action: 'TIAGO stands on the left holding a tray while CAMILA drives the sedan on the right.' }, { cast: ['TIAGO', 'CAMILA'], setting: 'avenue at dusk', aspect: 16 / 9 });
    assert.deepEqual(p.actors.map((a: { name: string }) => a.name), ['TIAGO', 'CAMILA']);
    assert.equal(p.actors[0].pose, 'holding'); assert.equal(p.actors[1].pose, 'driving'); assert.ok(p.actors[0].x < 0 && p.actors[1].x > 0);
    assert.equal(p.env, 'rua'); assert.equal(p.mood, 'tarde');
    const rows = PV.shotTableRows([{ shot: 'S01·1', duration: 2000, previs: p, action: 'x' }]);
    assert.match(PV.shotTableCsv(rows), /S01·1;0;2;plano geral/); assert.match(PV.shotTableHtml('T', rows), /tabela de planos/);
    assert.equal(PV.moodFor('Green code rains around him, neon city'), 'noite'); assert.equal(PV.moodFor('heavy rain at night'), 'chuva');
    assert.equal(PV.poseFor('white gloves, stands between'), 'standing'); assert.equal(PV.poseFor('Amy reaches toward him'), 'pointing');
    assert.equal(PV.sizeFor('a little girl'), 0.62); assert.equal(PV.sizeFor('a giant robot'), 2.2); assert.equal(PV.sizeFor('a man'), 1);
    const pg = PV.planShot({ framing: 'wide shot', action: 'LUNA, a little girl, holds the hand of BORG, a giant robot.' }, { cast: ['LUNA', 'BORG'], aspect: 16 / 9 });
    assert.ok(pg.cam.ty > 1.5 && pg.actors[1].size === 2.2);
    console.log('previs 3D: OK');
  }
  {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const lc = require('../main/characters') as typeof import('../main/characters');
    const a = '25-year-old woman, dark brown hair in a sleek 1950s chignon, emerald green satin cocktail dress';
    const b = '23 years old, dark brown eyes, short curled dark-brown 1950s hair, fitted red short-sleeved 1950s dress';
    assert.equal(lc.garmentTone(a), 'green'); assert.equal(lc.garmentTone(b), 'red'); assert.equal(lc.hairShape(a), 'preso'); assert.equal(lc.hairShape(b), 'curto');
    assert.ok(lc.lookConflict(a, b)); assert.ok(!lc.lookConflict(a, a + ', smiling'));
    console.log('biblioteca: roupa/penteado diferentes = outro item: OK');
    const ex = require('../main/executors') as typeof import('../main/executors');
    assert.equal(ex.h3PromptToQwen('Replace the man in <Picture 1> with the person from <Picture 2>.'), 'Replace the man in image 1 with the person from image 2.');
    assert.equal(ex.frameImageModel({ step: { params: { frameImageModel: 'qwen21' } } } as never), 'qwen21');
    assert.equal(ex.frameImageModel({ step: {} } as never), 'h3');
    assert.ok(ex.hasJokeSection('# Análise\n\n## Piada / mecanismo da história\n- x')); assert.ok(!ex.hasJokeSection('# Análise\n## J01 · 0–15 s'));
    const ra = require('../main/remix-analysis') as typeof import('../main/remix-analysis');
    assert.ok(/Piada \/ mecanismo/.test(ra.analysisPrompt('M', 'reference/analysis.md')));
    const rmc = { step: { params: {} }, scene: { id: 's1', shots: [] }, project: { id: 'p', scenes: [], characters: [] }, projectDir: 'Z:/nao-existe', settings: {} } as never;
    assert.deepEqual(ex.h3RefMods(rmc, 'wan_text2video', {}), []);
    assert.deepEqual(ex.h3RefMods({ ...(rmc as object), step: { params: { refMods: 'off' } } } as never, 'minimax_h3_ref2va_pruned_ultraframe', {}), []);
    assert.deepEqual(ex.h3RefMods(rmc, 'minimax_h3_ref2va_pruned_ultraframe', { refMods: false }), []);
    console.log('RefMods: só no H3, desligável: OK');
    {
      const il = require('../shared/image-loras') as typeof import('../shared/image-loras');
      const vs = require('../shared/visual-styles') as typeof import('../shared/visual-styles');
      const sr2 = require('../main/story-refs') as typeof import('../main/story-refs');
      for (const id of ['human-after-all', 'noirven', 'seedraai-2010', 'nexblend', 'nexblend-11', 'porcelain-skin']) {
        const v = vs.visualStyleById(id)!; assert.ok(v, id); const l = il.imageLoraStyle(v.text); assert.equal(l?.id, id, id);
        assert.ok(!/niji|semi.?real/i.test(v.text), 'não vira Niji: ' + id);
        assert.ok(v.previews?.length && v.previews.every((p) => fs.existsSync(path.join(__dirname, '../../src/renderer', p))) && v.engine, 'cartão com imagens: ' + id);
        const img = sr2.storyStyle({ videoStyle: v.text } as never), vid = sr2.storyStyle({ videoStyle: v.text } as never, { video: true });
        assert.ok(img.startsWith(l!.image.slice(0, 30)) && vid.startsWith(l!.video.slice(0, 30)) && !/selfie|snapshot of/i.test(vid), id);
        assert.ok(sr2.liveActionStory({ videoStyle: v.text } as never), 'fotorrealista: ' + id);
        const t = JSON.parse(fs.readFileSync(path.join(__dirname, '../../workflows', l!.template), 'utf8'));
        assert.deepEqual(t.settings.activated_loras, [l!.file]); assert.ok(String(t.settings.prompt).startsWith(l!.trigger ? l!.trigger + ', ' : '{{prompt}}'));
      }
      assert.equal(il.imageLoraStyle(vs.visualStyleById('what-i-like')!.text)?.file, 'what-i-like-krea-2-epoch-10.safetensors');
      { const lj = JSON.parse(fs.readFileSync(path.join(__dirname, '../../models/loras/loras.json'), 'utf8')).loras as Array<{ style: string; file: string; download: string; sha256: string }>;
        for (const l of il.IMAGE_LORA_STYLES) { const e = lj.find((x) => x.style === l.id); assert.ok(e && e.file === l.file && /civitai\.com\/api\/download/.test(e.download) && /^[0-9A-F]{64}$/.test(e.sha256), 'link de instalação: ' + l.id); } }
      assert.equal(il.imageLoraStyle(vs.visualStyleById('realistic-snapshot')!.text)?.trigger, '');
      assert.equal(il.imageLoraStyle('Estilo visual: realista'), undefined);
      const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'w2g-'));
      fs.mkdirSync(path.join(tmp, 'loras', 'krea2'), { recursive: true }); fs.writeFileSync(path.join(tmp, 'loras', 'krea2', 'x.safetensors'), '');
      assert.equal(ex.wan2gpLoraFile(tmp, 'x.safetensors'), path.join(tmp, 'loras', 'krea2', 'x.safetensors'));
      assert.equal(ex.wan2gpLoraFile(tmp, 'nao-existe.safetensors'), undefined);
      fs.rmSync(tmp, { recursive: true, force: true });
      console.log('estilos de imagem com LoRA (Snapshot, Noirven, Digicam 2010): OK');
    }
    const hr = require('../main/h3-ref2v') as typeof import('../main/h3-ref2v');
    assert.deepEqual(hr.partialFigures('LUCAS sits center-right grinning as he speaks to HELENA, whose profile and hand in her dark burgundy skirt suit are visible on the left.', ['HELENA', 'LUCAS']), ['HELENA']);
    assert.deepEqual(hr.partialFigures("Over HELENA's shoulder, LUCAS smiles.", ['HELENA', 'LUCAS']), ['HELENA']);
    assert.deepEqual(hr.partialFigures('HELENA sits on the left and LUCAS on the right.', ['HELENA', 'LUCAS']), []);
    assert.ok(hr.nonEnglishVoice('masculina, 5 anos, voz infantil clara e aguda')); assert.ok(!hr.nonEnglishVoice('young boy, bright high-pitched voice, energetic pace'));
    console.log('H3: figura parcial não duplica, voz só em inglês: OK');
  }
}
