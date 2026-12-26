import * as assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { gpuContextBroken, refPrompt, speechSeconds, wan2gpCliArgs, wan2gpKind, wan2gpLanguage, wan2gpSafeSettings, ltxDialogue } from '../main/wan2gp';
import { applyH3Choice, classifyH3Lora, h3Distilled, h3Family, h3Options, ultraFrameSettings } from '../main/h3accel';
import { classifySpecial } from '../main/wan2gp-special';
import { frameEditPrompt, VIGGLE_SECTIONS, viggleInputs, viggleMode, viggleprompt } from '../main/viggle';
import { cleanWan2gpPost } from '../main/ops';
import { placeholders } from '../main/comfyui';
import { pickShowrunnerTemplates, setWanDirector, showrunnerBrief, showrunnerKind, showrunnerShots } from '../main/showrunner';

/** Wan2GP: modelos instalados viram templates; idioma, elenco, voz clonada e pós-processamento. */
function main() {
  /* idioma do projeto nos formatos de cada TTS */
  assert.deepEqual(wan2gpLanguage('pt-BR'), { name: 'portuguese', code: 'pt', label: 'Brazilian Portuguese' });
  assert.deepEqual(wan2gpLanguage('pt-PT'), { name: 'portuguese', code: 'pt', label: 'Portuguese' });
  assert.equal(wan2gpLanguage('en-US').name, 'english');
  assert.equal(wan2gpLanguage('sv-SE').name, 'auto', 'idioma fora da lista do OmniVoice = auto');
  assert.equal(wan2gpLanguage(undefined).code, 'pt');
  /* tempo de fala para os TTS que pedem segundos */
  assert.equal(speechSeconds(''), 3);
  assert.equal(speechSeconds(Array(26).fill('palavra').join(' ')), 12, '26 palavras ≈ 10 s + respiro');
  assert.equal(speechSeconds(Array(1000).fill('x').join(' ')), 120);
  /* MiniMax H3 com elenco: definição de cada pessoa antes da cena */
  assert.equal(refPrompt([], 'cena'), 'cena');
  assert.equal(refPrompt(['Ana', 'Rui'], 'Os dois caminham.'), 'subject_definitions:\n<Subject 1> is Ana, the person in <Picture 1>, preserving their face, hair and outfit.\n<Subject 2> is Rui, the person in <Picture 2>, preserving their face, hair and outfit.\n\nOs dois caminham.');
  /* modalidade do app pelas saídas do Wan2GP */
  assert.equal(wan2gpKind({ model_type: 'z_image', name: 'Z-Image', main_output: ['image'] }), 'image');
  assert.equal(wan2gpKind({ model_type: 'minimax_h3_fl2va_pruned_pdd', name: 'H3', main_output: ['video'] }), 'video');
  assert.equal(wan2gpKind({ model_type: 'ace_step_v1_5_xl', name: 'Music ACE-Step', main_output: ['audio'] }), 'music');
  assert.equal(wan2gpKind({ model_type: 'stable_audio3_medium', name: 'Music Stable Audio 3', main_output: ['audio'] }), 'music');
  assert.equal(wan2gpKind({ model_type: 'minimax_h3_tts_ref2va_pruned', name: 'TTS MiniMax H3 Voice Clone', main_output: ['audio'] }), 'voice');
  assert.equal(wan2gpKind({ model_type: 'chatterbox', name: 'Chatterbox', main_output: ['audio'] }), 'voice');
  assert.equal(wan2gpKind({ model_type: 'da3_points', name: 'Depth Anything 3', main_output: ['3d'] }), undefined, '3D não entra');
  /* pós-processamento: só valores conhecidos */
  assert.deepEqual(cleanWan2gpPost({ spatial: 'flashvsr*2', temporal: 'rife*2' }), { spatial: 'flashvsr*2', temporal: 'rife*2' });
  assert.deepEqual(cleanWan2gpPost({ spatial: 'rm -rf', temporal: '' }), undefined);
  assert.deepEqual(cleanWan2gpPost({ spatial: '', temporal: 'rife*2' }), { temporal: 'rife*2' });
  assert.equal(cleanWan2gpPost(null), undefined);
  /* todos os templates: JSON válido, capability conhecida e só variáveis que o executor preenche */
  const dir = path.resolve(__dirname, '../../workflows');
  const known = new Set(['delivery', 'sfx_prompt', 'sfx_seconds', 'prompt', 'negative', 'text', 'seed', 'width', 'height', 'resolution', 'frames', 'fps', 'seconds', 'seconds_int', 'music_seconds', 'style', 'lyrics',
    'init_image', 'ref_audio', 'ref_images', 'ref_prompt', 'language_name', 'language_code', 'language_label', 'speech_seconds', 'seconds_ceil', 'song_slice']);
  const files = fs.readdirSync(dir).filter((f) => /^wan2gp-.*\.json$/.test(f));
  assert.ok(files.length >= 17, `templates Wan2GP: ${files.length}`);
  for (const f of files) {
    const t = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as { model_type: string; capability: string; settings: Record<string, unknown>; label: string; needsRefs?: boolean; needsRefAudio?: boolean };
    assert.ok(t.model_type && t.label, f);
    assert.ok(['image', 'video', 'voice', 'music', 'sfx'].includes(t.capability), `${f}: capability`);
    for (const v of placeholders(t.settings)) assert.ok(known.has(v), `${f}: variável desconhecida {{${v}}}`);
    if (placeholders(t.settings).includes('ref_images')) assert.ok(t.needsRefs, `${f}: usa o elenco → needsRefs`);
    if (t.settings['audio_guide'] === '{{ref_audio}}') assert.ok(t.needsRefAudio, `${f}: clona voz → needsRefAudio`);
  }
  /* LTX: usa o modelo 2.5 que está no disco (o 2.3 não foi baixado) */
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'wan2gp-ltx2-i2v.json'), 'utf8')).model_type, 'ltx2_25_22B_distilled_nvfp4');
  /* Showrunner: formato, brief a partir do projeto e modelos instalados no lugar dos padrões do Deepy */
  const proj = { name: 'O Farol', idea: 'Um curta sobre um faroleiro solitário', aspect: '16:9' as const, targetDurationSec: 2000, language: 'pt-BR', videoType: 'custom',
    scenes: [{ narration: 'Toda noite ele subia a escada.' }, { narration: ' ' }, { narration: 'E acendia a luz.' }] } as never;
  assert.equal(showrunnerKind(proj), 'short_film');
  assert.equal(showrunnerKind(proj, 'ad'), 'ad', 'parâmetro da etapa vence');
  assert.equal(showrunnerKind({ name: 'x', idea: 'videoclipe da minha música', videoType: 'custom' } as never, 'auto'), 'music_video');
  assert.equal(showrunnerKind({ name: 'x', idea: 'explicar juros compostos', videoType: 'custom' } as never), 'free');
  const sb = showrunnerBrief(proj, 'short_film');
  assert.deepEqual(sb.brief, { text: 'Um curta sobre um faroleiro solitário', script: 'Toda noite ele subia a escada.\n\nE acendia a luz.', duration_s: 600, aspect: '16:9', resolution: '720p', language: 'pt', plan_first: false, review_before_edit: false });
  assert.equal(showrunnerBrief({ ...(proj as object), scenes: [], aspect: '4:5', targetDurationSec: 2 } as never, 'free').brief['aspect'], '16:9');
  const roles = [
    { id: 'images', value: null, auto: 'gen_image/Flux', choices: [{ value: 'gen_image/Flux', label: 'Flux' }, { value: 'gen_image/Z Image Turbo', label: 'Z Image Turbo' }] },
    { id: 'shots_without_cast', value: null, auto: 'gen_video/LTX-2 2.3', choices: [{ value: 'gen_video/LTX-2 2.3', label: 'LTX-2 2.3 Distilled' }, { value: 'gen_video/MiniMax H3 FastH3 Omni', label: 'MiniMax H3 FastH3 Omni 8 Steps' }, { value: 'gen_video/MiniMax H3 FL2VA', label: 'MiniMax H3 FL2VA Pruned PDD 8 Steps' }] },
    { id: 'music', value: 'gen_song/ACE-Step', auto: null, choices: [{ value: 'gen_song/ACE-Step', label: 'ACE-Step 1.5' }] },
    { id: 'voices', value: null, auto: 'x', choices: [{ value: 'gen_speech/Qwen3', label: 'Qwen3 1.7B' }] },
  ];
  assert.deepEqual(pickShowrunnerTemplates(roles), [{ role: 'images', template: 'gen_image/Z Image Turbo' }, { role: 'shots_without_cast', template: 'gen_video/MiniMax H3 FL2VA' }],
    'troca pelos instalados; não repete a escolha atual; sem opção instalada = automático');
  assert.deepEqual(pickShowrunnerTemplates([{ id: 'cast_shots_lip_synced', value: null, auto: 'gen_video_with_speech/Infinitalk', choices: ['Infinitalk', 'MiniMax H3 FL2VA Pruned Turbo Lightx2v 8 Steps With Sound',
    'MiniMax H3 FL2VA Pruned PDD 8 Steps With Sound', 'Pika H3 Flex Ref2VA Pruned 6 Steps With Audio References'].map((l) => ({ value: `gen_video_with_speech/${l}`, label: l })) }]),
  [{ role: 'cast_shots_lip_synced', template: 'gen_video_with_speech/MiniMax H3 FL2VA Pruned PDD 8 Steps With Sound' }], 'fala: H3 PDD com som, não o InfiniTalk (LoRA do Wan 2.1 não baixado)');
  /* modo "o app planeja": cenas → tomadas, com a fala do narrador */
  const shotsOf = showrunnerShots({ scenes: [{ index: 1, title: 'Farol', narration: 'A luz acende.', visualIntent: 'farol', videoPrompt: 'the lamp turns on', camera: 'push-in', durationSec: 22 },
    { index: 2, title: '', narration: '', visualIntent: 'ondas', durationSec: 1 }] } as never, 'Narrator');
  assert.deepEqual(shotsOf, [
    { title: 'Farol', section: '', intent: 'the lamp turns on', camera: 'push-in', duration_s: 15, dialogue: [{ speaker: 'Narrator', line: 'A luz acende.', note: '' }] },
    { title: 'Cena 2', section: '', intent: 'ondas', camera: '', duration_s: 2 }]);
  assert.equal(showrunnerShots({ scenes: [{ index: 1, title: 'x', narration: 'fala', visualIntent: 'v' }] } as never)[0]!['dialogue'], undefined, 'sem narrador: sem fala');
  /* diretor: grava llm_engines.deepy com backup; valor desconhecido não mexe */
  const wroot = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'wanroot-'));
  fs.writeFileSync(path.join(wroot, 'wgp_config.json'), JSON.stringify({ llm_engines: { deepy: 'qwen38_27b', prompt_enhancer: 'same_as_deepy' }, other: 1 }));
  assert.equal(setWanDirector(wroot, 'rm -rf'), false);
  assert.equal(setWanDirector(wroot, 'qwen38_9b'), true);
  assert.equal(setWanDirector(wroot, 'qwen38_9b'), false, 'já é esse');
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(wroot, 'wgp_config.json'), 'utf8')), { llm_engines: { deepy: 'qwen38_9b', prompt_enhancer: 'same_as_deepy' }, other: 1 });
  assert.equal(JSON.parse(fs.readFileSync(path.join(wroot, 'wgp_config.json.filmforge-bak'), 'utf8')).llm_engines.deepy, 'qwen38_27b', 'backup do original');
  fs.rmSync(wroot, { recursive: true, force: true });
  /* MiniMax H3 + LoRAs de aceleração (nomes reais da pasta loras/minimax_h3) */
  {
    const files = ['CinematicMH3-V01.safetensors', 'MiniMax-H3-FL2VA-Acc-8Step.safetensors', 'MiniMax-H3-Ref2VA-Acc-8Step.safetensors', 'minimax_h3_fl2va_pdd_8step_lora_bf16.safetensors',
      'minimax_h3_lightx2v_fl2v_turbo_4step_alpha128_v1.1_768p_bf16.safetensors', 'minimax_h3_lightx2v_ref2v_turbo_4step_alpha8_v0.1_bf16.safetensors', 'minimax_h3_pdmd_2nfe_bf16.safetensors',
      'minimax_h3_taomate_3step_lora_avg_rank_19_bf16.safetensors', 'minimax_h3_turbo_4step_ema_ckpt850.safetensors', 'handfeet-v2-minimax_h3-v3.e045.safetensors'];
    const l = files.map(classifyH3Lora);
    assert.equal(l[0], undefined, 'LoRA de estilo não é aceleração'); assert.equal(l[9], undefined);
    assert.deepEqual([l[1]!.steps, l[1]!.family], [8, 'fl2va']); assert.deepEqual([l[2]!.steps, l[2]!.family], [8, 'ref2va']);
    assert.deepEqual([l[4]!.steps, l[4]!.family], [4, 'fl2va']); assert.deepEqual([l[5]!.steps, l[5]!.family], [4, 'ref2va']);
    assert.deepEqual([l[6]!.steps, l[6]!.family], [2, 'any']); assert.deepEqual([l[7]!.steps, l[7]!.family], [3, 'any']); assert.equal(l[8]!.steps, 4);
    assert.equal(h3Family('minimax_h3_fl2va_pruned'), 'fl2va'); assert.equal(h3Family('minimax_h3_ref2va_pruned'), 'ref2va'); assert.equal(h3Family('minimax_h3_tts_ref2va_pruned'), undefined);
    const ok = l.filter((x): x is NonNullable<typeof x> => !!x);
    const opts = h3Options([{ model_type: 'minimax_h3_fl2va_pruned', name: 'H3 FL2VA Pruned', status: 'available' }, { model_type: 'minimax_h3_fl2va_pruned_pdd', status: 'available' }, { model_type: 'minimax_h3_ref2va_pruned', status: 'available' }], ok);
    assert.ok(opts.some((o) => o.model === 'minimax_h3_fl2va_pruned' && o.steps === 3), 'FL2VA com 3 passos (genérica)');
    assert.ok(!opts.some((o) => o.model === 'minimax_h3_fl2va_pruned' && /ref2v/.test(o.lora ?? '')), 'LoRA Ref2V não vai no FL2VA');
    assert.equal(opts.filter((o) => o.model === 'minimax_h3_fl2va_pruned_pdd').length, 1, 'modelo já destilado só sozinho');
    assert.ok(opts.some((o) => o.family === 'ref2va' && o.steps === 8));
    /* aplicar: troca a LoRA de aceleração do template, mantém a de estilo, ajusta passos e guidance */
    const r = applyH3Choice('minimax_h3_ref2va_pruned', { num_inference_steps: 4, activated_loras: ['minimax_h3_lightx2v_ref2v_turbo_4step_alpha8_v0.1_bf16.safetensors', 'CinematicMH3-V01.safetensors'], loras_multipliers: '1.0 0.6', guidance_scale: 1 },
      { model: 'minimax_h3_ref2va_pruned', lora: 'minimax_h3_taomate_3step_lora_avg_rank_19_bf16.safetensors', steps: 3 });
    assert.deepEqual(r.settings['activated_loras'], ['CinematicMH3-V01.safetensors', 'minimax_h3_taomate_3step_lora_avg_rank_19_bf16.safetensors']);
    assert.equal(r.settings['loras_multipliers'], '0.6 1.0'); assert.equal(r.settings['num_inference_steps'], 3);
    assert.equal(applyH3Choice('minimax_h3_fl2va_pruned', { a: 1 }, { model: 'minimax_h3_ref2va_pruned' }).modelType, 'minimax_h3_fl2va_pruned', 'não troca de família');
    assert.equal(applyH3Choice('z_image', { a: 1 }, { lora: 'x' }).modelType, 'z_image', 'só H3');
  }
  /* LTX 2.3/2.5 e Viggle nas famílias de modelo/aceleração */
  assert.equal(h3Family('ltx2_22B_distilled'), 'ltx23'); assert.equal(h3Family('ltx2_25_22B_distilled_nvfp4'), 'ltx25'); assert.equal(h3Family('ltx2_22B_edit_anything'), undefined);
  assert.equal(h3Family('viggle_remake'), 'viggle_swap'); assert.equal(h3Family('viggle_remake_edit'), 'viggle_edit'); assert.equal(h3Family('viggle_animate'), 'viggle_swap');
  {
    const o = h3Options([{ model_type: 'ltx2_25_22B', status: 'available' }, { model_type: 'ltx2_25_22B_distilled', status: 'partial' }, { model_type: 'viggle_remake', status: 'partial' }],
      [{ file: 'minimax_h3_taomate_3step.safetensors', steps: 3, family: 'any', label: 'Taomate 3 passos', dir: 'minimax_h3' }, { file: 'ltx2-turbo-4step.safetensors', steps: 4, family: 'any', label: 'Turbo 4 passos', dir: 'ltx2' }]);
    assert.ok(o.some((x) => x.model === 'ltx2_25_22B' && x.steps === 4), 'LTX com LoRA da pasta ltx2');
    assert.ok(!o.some((x) => x.model === 'ltx2_25_22B' && x.steps === 3), 'LoRA do H3 não vai no LTX');
    assert.equal(o.filter((x) => x.model === 'viggle_remake').length, 1, 'Viggle sem LoRA extra');
    assert.match(o.find((x) => x.model === 'ltx2_25_22B_distilled')!.label, /já acelerado.*1º uso/);
  }
  /* Viggle: entradas, modo e prompt nas 6 seções */
  {
    const att = { attachments: [{ file: 'dança.mp4', kind: 'video', use: 'scene' }, { file: 'robo.png', kind: 'image', use: 'reference', note: 'robô prateado' }, { file: 'q.png', kind: 'image', use: 'reference', note: 'quadro editado' }] } as never;
    const inp = viggleInputs(att);
    assert.equal(inp.video?.file, 'dança.mp4'); assert.equal(inp.editedFrame?.file, 'q.png'); assert.deepEqual(inp.refs.map((r) => r.file), ['robo.png']);
    assert.equal(viggleMode('Troque o dançarino por um robô prateado (personagem)'), 'swap');
    assert.equal(viggleMode('Deixe a rua coberta de neve à noite'), 'edit');
    assert.equal(viggleMode('Troque o gato laranja que se exercita no aparelho por o gato frajola da foto anexada'), 'swap');
    assert.equal(viggleMode('Troque o husky de camiseta branca pelo gato da foto'), 'swap');
    assert.equal(viggleMode('Troque o sofá cinza por um sofá vermelho'), 'edit');
    assert.equal(viggleMode('qualquer', 'swap'), 'swap');
    const basic = viggleprompt(undefined, 'a silver robot dances', 'swap', 12.5);
    for (const sec of VIGGLE_SECTIONS) assert.ok(basic.includes(sec + ':'), sec);
    assert.match(basic, /00:12\.500/);
    const fromScript = viggleprompt('Aqui está:\n\n' + VIGGLE_SECTIONS.map((x) => x + ':\nX').join('\n\n'), 'idea', 'edit', 5);
    assert.ok(fromScript.startsWith('subject_definitions:'), 'usa o prompt do roteiro');
    assert.match(frameEditPrompt('troque por um robô', 'swap', ['imagem 2 — robô']), /Keep EVERYTHING else/);
  }
  /* modelos especiais: troca de personagem/objeto e 2D → 3D */
  assert.equal(classifySpecial('viggle_remake', {}), 'swap'); assert.equal(classifySpecial('viggle_remake_edit', {}), 'swapEdit'); assert.equal(classifySpecial('viggle_animate', {}), 'swap');
  assert.equal(classifySpecial('qwen_image_21_viggle_image_swap_7B', {}), 'swapImage'); assert.equal(classifySpecial('animate2', { architecture: 'animate2' }), 'swap');
  assert.equal(classifySpecial('hunyuan3d_21_shape', { description: 'one picture of an object to a 3D mesh (GLB)' }), 'shape3d');
  assert.equal(classifySpecial('trellis2_texture', { description: 'PBR textures for a supplied mesh' }), 'texture3d');
  assert.equal(classifySpecial('hi3d', { name: 'Hi3D Mesh Refiner', description: 'coarse 3D mesh' }), 'refine3d');
  assert.equal(classifySpecial('animate_any_mesh', {}), 'animate3d'); assert.equal(classifySpecial('geosam2', { description: '3D Part Segmentation' }), 'parts3d');
  assert.equal(classifySpecial('hunyuan_1_5_i2v', { description: 'video' }), undefined);
  { const st = wan2gpSafeSettings({ prompt: 'homem { jacket:"#B91C1C" }', negative_prompt: '{x}', steps: 4 });
    assert.equal(st['prompt'], 'homem ( jacket:"#B91C1C" )', 'chaves no prompt não viram variável do Wan2GP'); assert.equal(st['negative_prompt'], '(x)'); assert.equal(st['steps'], 4); }
  /* DWD UltraFrame: já acelerado, nas duas famílias, passos 2+1 em duas fases e 720p na orientação do pedido */
  { const UF = 'minimax_h3_ref2va_pruned_ultraframe';
    assert.ok(h3Distilled(UF)); assert.equal(h3Family(UF), 'ref2va');
    const o = h3Options([{ model_type: UF, name: 'UF', status: 'available' }], [{ file: 'minimax_h3_lightx2v_ref2v_turbo_4step_alpha8_v0.1_bf16.safetensors', steps: 4, family: 'ref2va', label: 'x', dir: 'minimax_h3' }]);
    assert.deepEqual(o.map((x) => x.family).sort(), ['fl2va', 'ref2va'], 'sem LoRA de aceleração junto, e também no FL2VA');
    const r = applyH3Choice('minimax_h3_fl2va_pruned', { num_inference_steps: 8, guidance_scale: 5, resolution: '832x480', image_start: 'a.png', image_prompt_type: 'S' }, { model: UF });
    assert.equal(r.modelType, UF, 'FL2VA aceita o UltraFrame');
    assert.equal(r.settings['num_inference_steps'], 2); assert.equal(r.settings['num_inference_steps2'], 1); assert.equal(r.settings['guidance_phases'], 2);
    assert.equal(r.settings['guidance_scale'], undefined); assert.equal(r.settings['resolution'], '1280x720'); assert.equal(r.settings['image_start'], 'a.png');
    assert.equal(ultraFrameSettings({ resolution: '480x832' })['resolution'], '720x1280', 'padrão 720p');
    assert.equal(ultraFrameSettings({ resolution: '480x832' }, '1080p')['resolution'], '1088x1920');
    assert.equal(applyH3Choice('minimax_h3_fl2va_pruned', { a: 1 }, { model: 'minimax_h3_ref2va_pruned' }).modelType, 'minimax_h3_fl2va_pruned', 'outros Ref2VA continuam fora do FL2VA'); }
  assert.equal(wan2gpSafeSettings({ prompt: 'a\nb' })['multi_prompts_gen_type'], 'FG', 'várias linhas = um vídeo');
  assert.equal(wan2gpSafeSettings({ prompt: 'a' })['multi_prompts_gen_type'], undefined);
  assert.equal(wan2gpSafeSettings({ prompt: 'a\nb', multi_prompts_gen_type: 'PG' })['multi_prompts_gen_type'], 'PG');
  /* perfil de memória: sempre o 4+ (4.5), salvo --profile do usuário */
  assert.deepEqual(wan2gpCliArgs([]), ['--profile', '4.5']);
  assert.deepEqual(wan2gpCliArgs(['--attention', 'sage']), ['--profile', '4.5', '--attention', 'sage']);
  assert.deepEqual(wan2gpCliArgs(['--profile', '5']), ['--profile', '5']);
  /* erro interno da GPU → reinicia o processo (Knockout 23/12); erro comum de parâmetro não */
  assert.ok(gpuContextBroken("The generation has encountered an error (RuntimeError in vae_ops.py:68 conv3d): 'cuDNN error: CUDNN_STATUS_INTERNAL_ERROR'."));
  assert.ok(gpuContextBroken('CUDA error: an illegal memory access was encountered'));
  assert.ok(!gpuContextBroken('variável(is) sem valor: ref_images'));
  { const d = ltxDialogue([{ speaker: 'HAL', line: 'Por que você não marca a data?' }, { speaker: 'LENORE', line: 'É isso, Hal.', offscreen: true }], {}, 'Brazilian Portuguese (pt-BR)', (n) => n === 'HAL' ? 'masculina, 26 anos' : undefined);
    assert.match(d, /in Brazilian Portuguese \(pt-BR\) only/); assert.match(d, /HAL \(voice: masculina, 26 anos\) says: "Por que você não marca a data\?"/); assert.match(d, /LENORE \(off-screen\) says/);
    assert.equal(ltxDialogue([], {}, 'x'), '');
    assert.match(ltxDialogue(undefined, { speaker: 'NARRAÇÃO', narration: 'NARRAÇÃO: Na noite seguinte.' }, 'pt'), /narrator's voice-over says: "Na noite seguinte."/); }
  console.log('wan2gp models tests: OK');
}
main();
