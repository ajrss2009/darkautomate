import * as assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { runRoute, orderSteps, acquireLocalModel, localModelKey, type Executor } from '../main/engine';
import { ROUTES, applyProfile, getRoute } from '../main/presets';
import { abortMessage, buildArgs, DEFAULT_HARNESSES } from '../main/harness';
import { SLOW_STEP_TIMEOUT_SEC, stepTimeoutSec } from '../main/timeouts';
import { applyVariables } from '../main/comfyui';
import { createProject, defaultSettings } from '../main/settings';
import type { EngineEvent, Route } from '../shared/types';

async function main() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), 'forge-test-'));
  const settings = defaultSettings(ws);
  /* o motor pula API sem chave; aqui o executor é simulado */
  for (const p of settings.providers) if (p.id === 'openai') p.apiKey = 'teste';
  // o motor pula provedor cujo comando não existe: aponta o claude para um executável real
  settings.harnesses.claude = { ...settings.harnesses.claude, command: process.execPath };

  // 1. todas as rotas padrão têm ordem topológica válida
  for (const r of ROUTES) orderSteps(r.steps);
  /* prazo efetivo: o mesmo número no cronômetro do motor e no harness (antes: motor 30 min, harness 15) */
  assert.equal(stepTimeoutSec({ id: 'scene-code', kind: 'code_scene', timeoutSec: 900 }), 1800);
  assert.equal(stepTimeoutSec({ id: 'scene-code', kind: 'code_scene', timeoutSec: 2400 }), 2400, 'prazo da rota maior que o piso é respeitado');
  assert.equal(stepTimeoutSec({ id: 'kit_assets', kind: 'asset_design', timeoutSec: 900 }), 1800, 'elenco/cenários do kit');
  assert.equal(stepTimeoutSec({ id: 'motion', kind: 'motion_graphics', timeoutSec: 600 }), SLOW_STEP_TIMEOUT_SEC);
  assert.equal(stepTimeoutSec({ id: 'script', kind: 'script', timeoutSec: 600 }), 600, 'etapa normal mantém o prazo');
  assert.equal(stepTimeoutSec({ id: 'script', kind: 'script' } as never), 900, 'sem prazo na rota: 15 min');
  assert.equal(stepTimeoutSec({ id: 'scene_plan', kind: 'scene_plan', timeoutSec: 900 }, 540), 1980, 'plano de cenas de 9 min ganha prazo maior');
  assert.equal(stepTimeoutSec({ id: 'scene_plan', kind: 'scene_plan', timeoutSec: 900 }, 60), 900, 'vídeo curto mantém 15 min');

  // 2. perfil local remove APIs
  const local = applyProfile(getRoute('shorts-autopilot')!, 'local');
  assert.ok(local.steps.every((s) => s.bindings.every((b) => b.type !== 'api')));

  // 3. argumentos de harness: sem modelo remove o par "--model {model}"
  const a = buildArgs(DEFAULT_HARNESSES.opencode, 'oi');
  assert.deepEqual(a, ['run', '--auto']);
  assert.deepEqual(buildArgs(DEFAULT_HARNESSES.opencode, 'oi', 'ollama/x'), ['run', '--model', 'ollama/x', '--auto']);
  // opencode: prompt por stdin (fora da linha de comando — antivírus corporativo mata o app com prompt grande)
  assert.equal(DEFAULT_HARNESSES.opencode.promptVia, 'stdin');

  // 4. variáveis ComfyUI
  const g = applyVariables({ '6': { inputs: { text: '{{prompt}}', seed: 1 } } }, { prompt: 'gato', seed: 42 }, { '6.inputs.seed': 'seed' });
  assert.equal(g['6'].inputs.text, 'gato'); assert.equal(g['6'].inputs.seed, 42);

  // 5. motor: fan-out por cena, fallback, retry e cache
  const route: Route = {
    id: 't', name: 't', description: '', videoTypes: [],
    steps: [
      { id: 'scene_plan', kind: 'scene_plan', label: 'plan', scope: 'project', dependsOn: [], enabled: true, params: {},
        retry: { max: 1, backoffMs: 0 }, timeoutSec: 5, bindings: [{ type: 'harness', harness: 'claude' }] },
      { id: 'image', kind: 'image', label: 'img', scope: 'scene', dependsOn: ['scene_plan'], enabled: true, params: {},
        retry: { max: 2, backoffMs: 0 }, timeoutSec: 5,
        bindings: [{ type: 'comfyui', server: 'local', workflow: 'x.json' }, { type: 'api', provider: 'openai', model: 'm' }] },
    ],
  };
  const project = createProject(settings, { name: 'Teste', idea: 'ideia', videoType: 'custom', routeId: 'shorts-autopilot' });
  const dir = path.join(ws, 'projects', project.id);
  let comfyCalls = 0, apiCalls = 0, harnessCalls = 0;
  const executors: Partial<Record<string, Executor>> = {
    harness: async (c) => {
      harnessCalls++;
      const f = path.join(c.projectDir, 'scenes.json');
      fs.writeFileSync(f, JSON.stringify([{ title: 'A', narration: 'a', visualIntent: 'a' }, { title: 'B', narration: 'b', visualIntent: 'b' }]));
      return { files: [f] };
    },
    comfyui: async () => { comfyCalls++; throw new Error('OOM'); },
    api: async (c) => { apiCalls++; const f = path.join(c.sceneDir!, 'frame.png'); fs.writeFileSync(f, 'x'); return { files: [f] }; },
  };
  const events: EngineEvent[] = [];
  const mk = () => ({ settings, emit: (e: EngineEvent) => events.push(e), sleep: async () => {}, executors: executors as never });
  const res = await runRoute({ project, route, projectDir: dir, deps: mk(), signal: new AbortController().signal });
  assert.equal(res.ok, true, res.error ?? '');
  assert.equal(project.scenes.length, 2);
  assert.equal(comfyCalls, 4);            // 2 cenas × 2 tentativas
  assert.equal(apiCalls, 2);              // fallback usado nas 2 cenas
  assert.equal(events.filter((e) => e.t === 'step.fallback').length, 2);
  assert.ok(project.scenes.every((s) => s.status['image'] === 'done'));

  // 6. segunda execução usa cache (nenhum executor chamado)
  const before = { comfyCalls, apiCalls, harnessCalls };
  const res2 = await runRoute({ project, route, projectDir: dir, deps: mk(), signal: new AbortController().signal });
  assert.equal(res2.ok, true);
  assert.deepEqual({ comfyCalls, apiCalls, harnessCalls }, before);
  assert.ok(events.some((e) => e.t === 'step.cache_hit'));

  // 7. falha de todos os bindings => run falha
  const bad: Route = JSON.parse(JSON.stringify(route));
  bad.steps[1]!.bindings = [{ type: 'comfyui', server: 'local', workflow: 'x.json' }];
  const res3 = await runRoute({ project, route: bad, projectDir: dir, deps: mk(), signal: new AbortController().signal, noCache: true });
  assert.equal(res3.ok, false);

  // 8. prazo (drain): a cena em andamento termina, nenhuma nova começa, e o motivo aparece no erro
  const onlyImg: Route = JSON.parse(JSON.stringify(route));
  onlyImg.steps[1]!.bindings = [{ type: 'api', provider: 'openai', model: 'm' }];
  onlyImg.steps[1]!.retry = { max: 1, backoffMs: 0 };
  const drain = new AbortController();
  let drainCalls = 0;
  executors.api = async (c) => {
    drainCalls++;
    drain.abort(new Error('tempo máximo de produção (1 min) atingido'));
    const f = path.join(c.sceneDir!, 'frame.png'); fs.writeFileSync(f, 'x'); return { files: [f] };
  };
  const res4 = await runRoute({ project, route: onlyImg, projectDir: dir, deps: mk(), signal: new AbortController().signal, drain: drain.signal, noCache: true, only: { stepIds: ['image'] } });
  assert.equal(res4.ok, false);
  assert.equal(drainCalls, 1);                                  // a 2ª cena não começou
  assert.match(res4.error ?? '', /tempo máximo de produção/);
  assert.equal(project.scenes[0]!.status['image'], 'done');     // a que estava rodando terminou

  // 9. corte com motivo: o harness interrompido mostra o motivo e a cena não fica "running"
  const hard = new AbortController();
  executors.api = (c) => new Promise((_, reject) => {
    c.signal.addEventListener('abort', () => reject(new Error(abortMessage(c.signal, 'abortado (timeout/cancelamento)'))), { once: true });
    setTimeout(() => hard.abort(new Error('tempo máximo de produção (1 min) atingido')), 0);
  });
  events.length = 0;
  const res5 = await runRoute({ project, route: onlyImg, projectDir: dir, deps: mk(), signal: hard.signal, noCache: true, only: { stepIds: ['image'] } });
  assert.equal(res5.ok, false);
  assert.match(res5.error ?? '', /tempo máximo de produção/);
  assert.ok(events.some((e) => e.t === 'log' && /tentativa 1 falhou: tempo máximo de produção/.test(e.line)));
  assert.ok(project.scenes.every((s) => s.status['image'] !== 'running'));
  assert.equal(project.scenes[0]!.status['image'], 'pending');

  // 10. cancelamento manual continua com a mensagem de sempre
  const manual = new AbortController(); manual.abort();
  const res6 = await runRoute({ project, route: onlyImg, projectDir: dir, deps: mk(), signal: manual.signal, noCache: true, only: { stepIds: ['image'] } });
  assert.equal(res6.error, 'Execução cancelada');

  // 11. cena sem fala (dorama: pausa só com imagem) não vai ao TTS e não derruba a execução
  const tts: Route = {
    id: 'tts', name: 'tts', description: '', videoTypes: [],
    steps: [{ id: 'narration', kind: 'narration', label: 'voz', scope: 'scene', dependsOn: [], enabled: true, params: {},
      retry: { max: 1, backoffMs: 0 }, timeoutSec: 5, bindings: [{ type: 'comfyui', server: 'local', workflow: 'tts.json' }] }],
  };
  project.scenes[0]!.narration = '  ';
  const spoken: string[] = [];
  executors.comfyui = async (c) => {
    if (!c.scene!.narration.trim()) throw new Error('Text cannot be empty.');
    spoken.push(c.scene!.id);
    const f = path.join(c.sceneDir!, 'audio', 'narration.mp3'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, 'x');
    return { files: [f] };
  };
  const res7 = await runRoute({ project, route: tts, projectDir: dir, deps: mk(), signal: new AbortController().signal, noCache: true });
  assert.equal(res7.ok, true, res7.error ?? '');
  assert.deepEqual(spoken, [project.scenes[1]!.id]);
  assert.equal(project.scenes[0]!.status['narration'], 'skipped');


  // 12. modelo local (Ollama em localhost): fila única entre projetos; a espera não conta no tempo máximo
  assert.equal(localModelKey('http://127.0.0.1:11434'), '127.0.0.1:11434');
  assert.equal(localModelKey('https://openrouter.ai/api'), undefined);
  assert.equal(localModelKey('opencode'), undefined);
  const order: string[] = []; let waited = 0;
  const free = new AbortController().signal;
  const r1 = await acquireLocalModel('t:1', free, () => waited++);
  const p2 = acquireLocalModel('t:1', free, () => waited++).then((rel) => { order.push('b'); return rel; });
  const gone = new AbortController();
  const p3 = acquireLocalModel('t:1', gone.signal, () => waited++);
  gone.abort();
  await assert.rejects(p3, /cancelado/);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(order.length, 0, 'segundo pedido espera o primeiro');
  order.push('a'); r1(); r1();
  (await p2)();
  assert.deepEqual(order, ['a', 'b']); assert.equal(waited, 2);
  (await acquireLocalModel('t:1', free, () => waited++))();
  assert.equal(waited, 2, 'fila livre não espera');

  // 9. cena refeita (duração mudou) → montagem refeita, mesmo com a chave do projeto igual (antes vinha do cache)
  const asm: Route = {
    id: 'a', name: 'a', description: '', videoTypes: [],
    steps: [
      { id: 'scene_plan', kind: 'scene_plan', label: 'plan', scope: 'project', dependsOn: [], enabled: true, params: {}, retry: { max: 1, backoffMs: 0 }, timeoutSec: 5, bindings: [{ type: 'harness', harness: 'claude' }] },
      { id: 'image', kind: 'image', label: 'img', scope: 'scene', dependsOn: ['scene_plan'], enabled: true, params: {}, retry: { max: 1, backoffMs: 0 }, timeoutSec: 5, bindings: [{ type: 'api', provider: 'openai', model: 'm' }] },
      { id: 'edit', kind: 'edit', label: 'edit', scope: 'project', dependsOn: ['image'], enabled: true, params: {}, retry: { max: 1, backoffMs: 0 }, timeoutSec: 5, bindings: [{ type: 'builtin', tool: 'assemble' }] },
    ],
  };
  const pa = createProject(settings, { name: 'Montagem', idea: 'ideia', videoType: 'custom', routeId: 'shorts-autopilot' });
  const da = path.join(ws, 'projects', pa.id);
  let edits = 0;
  executors.harness = async (c) => { const f = path.join(c.projectDir, 'scenes.json'); fs.writeFileSync(f, JSON.stringify([{ title: 'A', narration: 'a', visualIntent: 'a' }])); return { files: [f] }; };
  executors.api = async (c) => { const f = path.join(c.sceneDir!, 'frame.png'); fs.writeFileSync(f, 'x'); return { files: [f] }; };
  executors.builtin = async (c) => { edits++; const f = path.join(c.outDir, 'final.mp4'); fs.writeFileSync(f, 'v'); return { files: [f] }; };
  assert.equal((await runRoute({ project: pa, route: asm, projectDir: da, deps: mk(), signal: new AbortController().signal })).ok, true);
  assert.equal((await runRoute({ project: pa, route: asm, projectDir: da, deps: mk(), signal: new AbortController().signal })).ok, true);
  assert.equal(edits, 1, 'nada mudou: montagem do cache');
  pa.scenes[0]!.durationSec = 7.25;
  assert.equal((await runRoute({ project: pa, route: asm, projectDir: da, deps: mk(), signal: new AbortController().signal })).ok, true);
  assert.equal(edits, 2, 'imagem refeita → montagem refeita');

  // 10. roteiro refeito numa execução que falhou depois → na próxima, o plano de cenas guardado (mais velho) não vem do cache
  const chain: Route = { id: 'c', name: 'c', description: '', videoTypes: [], steps: [
    { id: 'script', kind: 'script', label: 's', scope: 'project', dependsOn: [], enabled: true, params: {}, retry: { max: 1, backoffMs: 0 }, timeoutSec: 5, bindings: [{ type: 'harness', harness: 'claude' }] },
    { id: 'scene_plan', kind: 'scene_plan', label: 'p', scope: 'project', dependsOn: ['script'], enabled: true, params: {}, retry: { max: 1, backoffMs: 0 }, timeoutSec: 5, bindings: [{ type: 'harness', harness: 'claude' }] },
  ] };
  const pc = createProject(settings, { name: 'Cadeia', idea: 'ideia', videoType: 'custom', routeId: 'shorts-autopilot' });
  const dc = path.join(ws, 'projects', pc.id);
  let plans = 0;
  executors.harness = async (c) => {
    if (c.step.kind === 'script') { const f = path.join(c.projectDir, 'script.md'); fs.writeFileSync(f, 'roteiro'); return { files: [f] }; }
    plans++; const f = path.join(c.projectDir, 'scenes.json'); fs.writeFileSync(f, JSON.stringify([{ title: 'A', narration: 'a', visualIntent: 'a' }])); return { files: [f] };
  };
  assert.equal((await runRoute({ project: pc, route: chain, projectDir: dc, deps: mk(), signal: new AbortController().signal })).ok, true);
  assert.equal((await runRoute({ project: pc, route: chain, projectDir: dc, deps: mk(), signal: new AbortController().signal })).ok, true);
  assert.equal(plans, 1, 'nada mudou: plano do cache');
  const later = new Date(Date.now() + 60_000);
  fs.utimesSync(path.join(dc, 'script.md'), later, later);
  assert.equal((await runRoute({ project: pc, route: chain, projectDir: dc, deps: mk(), signal: new AbortController().signal })).ok, true);
  assert.equal(plans, 2, 'roteiro mais novo que o plano → plano refeito');

  // 11. trilha guardada mais velha que os arquivos das cenas (vídeo refeito mais longo) → trilha refeita
  const mus: Route = { id: 'm', name: 'm', description: '', videoTypes: [], steps: [
    asm.steps[0]!, asm.steps[1]!,
    { id: 'music', kind: 'music', label: 'm', scope: 'project', dependsOn: ['image'], enabled: true, params: {}, retry: { max: 1, backoffMs: 0 }, timeoutSec: 5, bindings: [{ type: 'builtin', tool: 'assemble' }] },
  ] };
  const pm = createProject(settings, { name: 'Trilha', idea: 'ideia', videoType: 'custom', routeId: 'shorts-autopilot' });
  const dm = path.join(ws, 'projects', pm.id);
  let tracks = 0;
  executors.harness = async (c) => { const f = path.join(c.projectDir, 'scenes.json'); fs.writeFileSync(f, JSON.stringify([{ title: 'A', narration: 'a', visualIntent: 'a' }])); return { files: [f] }; };
  executors.builtin = async (c) => { tracks++; const f = path.join(c.outDir, 'music.wav'); fs.writeFileSync(f, 'm'); return { files: [f] }; };
  assert.equal((await runRoute({ project: pm, route: mus, projectDir: dm, deps: mk(), signal: new AbortController().signal })).ok, true);
  assert.equal((await runRoute({ project: pm, route: mus, projectDir: dm, deps: mk(), signal: new AbortController().signal })).ok, true);
  assert.equal(tracks, 1, 'nada mudou: trilha do cache');
  const frame = pm.scenes[0]!.artifacts['image']![0]!;
  fs.utimesSync(frame, later, later);
  assert.equal((await runRoute({ project: pm, route: mus, projectDir: dm, deps: mk(), signal: new AbortController().signal })).ok, true);
  assert.equal(tracks, 2, 'cena mais nova que a trilha → trilha refeita');

  // dark54: cena "stock" com o banco DESLIGADO e etapa de imagem restrita a cenas "image" → vira imagem (antes: cartão de título)
  {
    const r2: Route = JSON.parse(JSON.stringify(route));
    r2.steps[1]!.onlySceneKinds = ['image'];
    r2.steps.push({ id: 'stock', kind: 'stock_media', label: 'banco', scope: 'scene', dependsOn: ['scene_plan'], enabled: false, params: {},
      retry: { max: 1, backoffMs: 0 }, timeoutSec: 5, bindings: [{ type: 'stock' } as never] });
    executors.harness = async (c) => {
      const f = path.join(c.projectDir, 'scenes.json');
      fs.writeFileSync(f, JSON.stringify([{ title: 'S', narration: 's', visualIntent: 'seta laranja', kind: 'stock' }]));
      return { files: [f] };
    };
    const p2 = createProject(settings, { name: 'Stock off', idea: 'x', videoType: 'custom', routeId: 'shorts-autopilot' });
    const res2 = await runRoute({ project: p2, route: r2, projectDir: path.join(ws, 'projects', p2.id), deps: mk(), signal: new AbortController().signal, noCache: true });
    assert.equal(res2.ok, true, res2.error ?? '');
    assert.equal(p2.scenes[0]!.kind, 'image', 'cena stock vira imagem quando o banco está desligado');
    assert.equal(p2.scenes[0]!.status['image'], 'done');
  }

  // dark54: anime 2D sem personagem da biblioteca → cena de vídeo vira imagem com zoom lento (o vídeo IA trocava a protagonista)
  {
    const r3: Route = JSON.parse(JSON.stringify(route));
    r3.steps.push({ id: 'video', kind: 'video', label: 'vid', scope: 'scene', dependsOn: ['image'], enabled: true, params: {},
      retry: { max: 1, backoffMs: 0 }, timeoutSec: 5, bindings: [{ type: 'api', provider: 'openai', model: 'v' }] });
    executors.harness = async (c) => {
      const f = path.join(c.projectDir, 'scenes.json');
      fs.writeFileSync(f, JSON.stringify([{ title: 'A', narration: 'a', visualIntent: 'estudante', kind: 'video' }]));
      return { files: [f] };
    };
    const p3 = createProject(settings, { name: 'Anime', idea: 'x', videoType: 'custom', routeId: 'shorts-autopilot' });
    p3.skill = { ...(p3.skill ?? {}), id: 'anime_2d' } as never;
    const res3 = await runRoute({ project: p3, route: r3, projectDir: path.join(ws, 'projects', p3.id), deps: mk(), signal: new AbortController().signal, noCache: true });
    assert.equal(res3.ok, true, res3.error ?? '');
    assert.equal(p3.scenes[0]!.kind, 'image', 'anime sem elenco: vídeo vira imagem');
    assert.equal(p3.scenes[0]!.effects?.zoom, 'in', 'com zoom lento');
  }

  console.log('engine tests: OK');
}
main().catch((e) => { console.error(e); process.exit(1); });

/* trilha: YuE 2 (ComfyUI) antes do Wan2GP; rota sem YuE ganha o yue2-text2music à frente do Wan2GP */
{
  const { preferComfyMusic } = require('../main/engine') as typeof import('../main/engine');
  const wan = { type: 'wan2gp', template: 'wan2gp-music-ace.json' } as never, yue = { type: 'comfyui', server: 'local', workflow: 'yue2-text2music.json' } as never, code = { type: 'builtin', tool: 'music-code' } as never;
  assert.deepEqual(preferComfyMusic({ kind: 'music' }, [wan, yue, code]), [yue, wan, code]);
  assert.deepEqual(preferComfyMusic({ kind: 'music' }, [wan, code]), [yue, wan, code]);
  assert.deepEqual(preferComfyMusic({ kind: 'video' } as never, [wan, yue]), [wan, yue], 'outras etapas intocadas');
}

/* rota com bíblia e quadros mas sem library-refs: insere "refs" depois da bíblia, com os geradores dos quadros */
{
  const { withRefsStep } = require('../main/engine') as typeof import('../main/engine');
  const st = (id: string, kind: string, bindings: unknown[], dependsOn: string[] = []) => ({ id, kind, enabled: true, dependsOn, bindings, scope: 'project', params: {} });
  const route = { steps: [st('script', 'script', [{ type: 'harness' }]), st('bible', 'asset_design', [{ type: 'harness' }], ['script']), st('sets', 'asset_design', [{ type: 'harness' }], ['script']),
    st('scene_plan', 'scene_plan', [{ type: 'harness' }], ['bible']), st('image', 'image', [{ type: 'comfyui', workflow: 'z-image-movie-50s.json' }, { type: 'flow' }, { type: 'builtin', tool: 'x' }], ['scene_plan'])] } as never as { steps: import('../shared/types').RouteStep[] };
  const r = withRefsStep(route);
  assert.deepEqual(r.steps.map((s) => s.id), ['script', 'bible', 'sets', 'refs', 'scene_plan', 'image']);
  const refs = r.steps[3]!;
  assert.deepEqual(refs.dependsOn, ['bible', 'sets']);
  assert.deepEqual((refs.params as { imageBindings: Array<{ type: string }> }).imageBindings.map((b) => b.type), ['comfyui', 'flow']);
  assert.equal(withRefsStep(r), r, 'já tem refs: não mexe');
  const noBible = { steps: route.steps.filter((s) => s.id !== 'bible') };
  assert.equal(withRefsStep(noBible), noBible, 'sem bíblia: não mexe');
}

/* trilha automática nas rotas de história sem etapa music */
{
  const { withMusicStep } = require('../main/engine') as typeof import('../main/engine');
  const st = (id: string, kind: string, dependsOn: string[] = []) => ({ id, kind, enabled: true, dependsOn, bindings: [] }) as any;
  const route = { id: 'quadrinho-dinamico', steps: [st('script', 'script'), st('scene_plan', 'scene_plan', ['script']), st('video', 'video', ['scene_plan']), st('edit', 'edit', ['video']), st('metadata', 'metadata', ['edit'])] };
  const r = withMusicStep(route, { skillId: 'quadrinho-dinamico' } as any);
  assert.deepEqual(r.steps.map((s) => s.id), ['script', 'scene_plan', 'video', 'music', 'edit', 'metadata']);
  const m = r.steps.find((s) => s.id === 'music')!;
  assert.deepEqual(m.dependsOn, ['scene_plan']);
  assert.equal((m as any).optional, true);
  assert.equal((m.bindings[0] as any).workflow, 'yue2-text2music.json', 'YuE 2 primeiro');
  assert.deepEqual(r.steps.find((s) => s.id === 'edit')!.dependsOn, ['video', 'music'], 'montagem refeita com a trilha');
  assert.equal(withMusicStep(r, { skillId: 'quadrinho-dinamico' } as any), r, 'já tem trilha: não mexe');
  const tut = { ...route, id: 'tutorial-tela' };
  assert.equal(withMusicStep(tut, { skillId: 'tutorial-tela', routeId: 'tutorial-tela' } as any), tut, 'não é história: não mexe');
  console.log('ok   trilha automática em rota de história sem música');
}

/* história: clipes de 2 a 10 s */
{
  const { clampStoryScenes } = require('../main/engine') as typeof import('../main/engine');
  const { storyClipRule, isStoryTagged } = require('../main/prompts') as typeof import('../main/prompts');
  const sc = [{ id: 's01', durationSec: 14 }, { id: 's02', durationSec: 1 }, { id: 's03', durationSec: 6 }, { id: 's04', durationSec: 15, manualDuration: true }];
  const ch = clampStoryScenes(sc as never);
  assert.deepEqual(sc.map((s) => s.durationSec), [10, 2, 6, 15]);
  assert.equal(ch.length, 2);
  assert.ok(isStoryTagged({ skillId: 'quadrinho-dinamico' } as never) && !isStoryTagged({ skillId: 'tutorial-tela' } as never));
  assert.ok(/de 2 a 10 s/.test(storyClipRule({ skillId: 'drama-episodios' } as never)) && storyClipRule({ skillId: 'tutorial-tela' } as never) === '');
  const r = [{ id: 's01', durationSec: 14 }]; clampStoryScenes(r as never, 15); assert.equal(r[0]!.durationSec, 14);
  assert.ok(/de 2 a 15 s/.test(storyClipRule({ skillId: 'remix-microdrama' } as never)));
  console.log('ok   história: clipes de 2 a 10 s (remix até 15 s)');
}

/* quadrinho: as cenas extras sem fala voltam para junto da sua página */
{
  const e = require('../main/engine') as typeof import('../main/engine');
  assert.equal(e.panelPageOf('pagina-07.panel1.jpg'), 7);
  assert.equal(e.panelPageOf('assets/user/page_12.png'), 12);
  const l = [{ id: 's1', panel: 'pagina-01.webp' }, { id: 's2', panel: 'pagina-02.webp' }, { id: 's3', panel: 'pagina-03.webp' }, { id: 's4', panel: 'pagina-01.webp' }, { id: 's5', panel: 'pagina-02.webp' }];
  assert.deepEqual(e.orderByPanelPage(l).map((x) => x.id), ['s1', 's4', 's2', 's5', 's3']);
  const sem = [{ id: 'a', panel: undefined }, { id: 'b', panel: 'pagina-02.webp' }, { id: 'c', panel: undefined }];
  assert.deepEqual(e.orderByPanelPage(sem).map((x) => x.id), ['a', 'b', 'c'], 'sem páginas suficientes: não mexe');
  console.log('ok   quadrinho: cenas extras sem fala ficam junto da sua página');
}
