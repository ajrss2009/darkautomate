import { test } from 'node:test';
import assert from 'node:assert/strict';
import { graphFamily, injectModelLora, projectPeriod } from '../shared/period-style';
import { outfitFile, outfitNeeded, projectOutfits, sceneOutfit } from '../main/story-refs';

test('estilo de época: detecta pela história, respeita escolha e "none"', () => {
  assert.equal(projectPeriod({ idea: 'Romance de enfermeira nos anos 50', scenes: [] })?.id, 'anos50');
  assert.equal(projectPeriod({ idea: 'x', scenes: [{ setting: 'A 1950s hospital corridor, warm light' }] })?.id, 'anos50');
  assert.equal(projectPeriod({ idea: 'Comédia em escritório moderno', scenes: [] }), undefined);
  assert.equal(projectPeriod({ idea: 'anos 50', period: 'none', scenes: [] }), undefined);
  assert.equal(projectPeriod({ idea: 'moderno', period: 'anos50', scenes: [] })?.id, 'anos50');
});

test('LoRA de época entra no fim da cadeia (depois da Taomate) e não duplica', () => {
  const g: Record<string, { class_type?: string; inputs?: Record<string, unknown> }> = {
    '44': { class_type: 'UNETLoader', inputs: { unet_name: 'Minimax-h3_Singularity_ref2va_Pruned_v1.3_int8.safetensors' } },
    '92': { class_type: 'LoraLoaderModelOnly', inputs: { lora_name: 'taomate.safetensors', strength_model: 1, model: ['44', 0] } },
    '87': { class_type: 'Sampler', inputs: { model: ['92', 0] } },
  };
  assert.equal(graphFamily(g), 'h3');
  assert.ok(injectModelLora(g, { file: 'CinematicMH3-V01.safetensors', strength: 0.5 }));
  assert.deepEqual(g['87']!.inputs!['model'], ['period_lora_0', 0]);
  assert.deepEqual(g['period_lora_0']!.inputs!['model'], ['92', 0]);
  assert.equal(injectModelLora(g, { file: 'CinematicMH3-V01.safetensors', strength: 0.5 }), false);
  /* segunda LoRA (a escolhida pelo usuário, ex.: H3-Icy-real) entra DEPOIS da primeira, sem sobrescrever o nó */
  assert.ok(injectModelLora(g, { file: 'H3-Icy-real-v1_000004200.safetensors', strength: 0.8 }));
  assert.deepEqual(g['period_lora_1']!.inputs!['model'], ['period_lora_0', 0]);
  assert.deepEqual(g['87']!.inputs!['model'], ['period_lora_1', 0]);
  assert.equal(g['period_lora_0']!.inputs!['lora_name'], 'CinematicMH3-V01.safetensors');
});

test('figurino por cena: nome ou primeiro nome; um retrato por figurino distinto', () => {
  const sc = { wardrobe: { SUSAN: 'pale blue hospital gown', 'Dr. Baker': 'white doctor coat over grey suit' } };
  assert.equal(sceneOutfit(sc, 'Susan Page'), 'pale blue hospital gown');
  assert.equal(sceneOutfit(sc, 'Mike'), undefined);
  const p = { characters: [{ id: 'a', name: 'Susan Page', look: '', kind: 'human' }], scenes: [
    { wardrobe: { Susan: 'pale blue hospital gown' } }, { wardrobe: { Susan: 'Pale blue hospital gown' } }, { wardrobe: { Susan: 'white nurse uniform' } }] } as never;
  assert.deepEqual(projectOutfits(p).get('Susan Page'), ['pale blue hospital gown', 'white nurse uniform']);
  assert.notEqual(outfitFile('/p', 'Susan Page', 'a'), outfitFile('/p', 'Susan Page', 'b'));
  assert.equal(outfitFile('/p', 'Susan Page', 'Pale blue  hospital gown'), outfitFile('/p', 'Susan Page', 'pale blue hospital gown'));
});

test('LoRAs adicionais do H3: realismo/cinema em destaque, sem as de velocidade nem as de troca', async () => {
  const { h3StyleLoras, isSpeedLora } = await import('../shared/h3-loras');
  const names = ['CinematicMH3-V01.safetensors', 'H3-Icy-real-v1_000004200.safetensors', 'MMH3-RealismSlider-V1.safetensors', 'Minimax H3真实电影质感.safetensors',
    'h3-realism-people-t2v-i2v-r2v.safetensors', 'Retro-Cyberpunk-50s-H3.safetensors', 'minimax_h3_taomate_3step_lora_avg_rank_19_bf16.safetensors',
    'MiniMax-H3-Ref2VA-Acc-8Step.safetensors', 'minimax_h3_turbo_v4_step600_ema_pruned_comfyui.safetensors', 'pi_h3_1_5_4step_dwd_adapter_int8_convrot.safetensors',
    'h3_character_swap_v1.5.safetensors', 'flux-realism.safetensors'];
  const r = h3StyleLoras(names);
  assert.deepEqual(r.real, ['CinematicMH3-V01.safetensors', 'H3-Icy-real-v1_000004200.safetensors', 'MMH3-RealismSlider-V1.safetensors', 'Minimax H3真实电影质感.safetensors', 'h3-realism-people-t2v-i2v-r2v.safetensors']);
  assert.deepEqual(r.other, ['Retro-Cyberpunk-50s-H3.safetensors']);
  assert.ok(isSpeedLora('minimax_h3_lightx2v_fl2v_turbo_4step_alpha16_v0.1.safetensors') && !isSpeedLora('CinematicMH3-V01.safetensors'));
});

test('perfil portátil: workflows do ComfyUI + modelos e nós necessários', async () => {
  const fs = await import('node:fs'); const os = await import('node:os'); const path = await import('node:path');
  const { exportComfyWorkflows } = await import('../main/comfy-export');
  const src = fs.mkdtempSync(path.join(os.tmpdir(), 'cw-')), dest = path.join(src, 'out');
  fs.writeFileSync(path.join(src, 'h3.json'), JSON.stringify({ '1': { class_type: 'UNETLoader', inputs: { unet_name: 'h3_int8.safetensors' } }, '2': { class_type: 'LoraLoaderModelOnly', inputs: { lora_name: 'taomate.safetensors', model: ['1', 0] } }, '3': { class_type: 'PrimitiveStringMultiline', inputs: { value: '{{prompt}}' } } }));
  fs.writeFileSync(path.join(src, 'h3.map.json'), JSON.stringify({ outputNode: '5' }));
  fs.writeFileSync(path.join(src, 'wan2gp-x.json'), JSON.stringify({ model_type: 'x', settings: {} }));
  const r = exportComfyWorkflows([src], dest);
  assert.deepEqual(r.workflows, ['h3.json']);
  assert.ok(fs.existsSync(path.join(dest, 'h3.json')) && !fs.existsSync(path.join(dest, 'h3.map.json')) && !fs.existsSync(path.join(dest, 'wan2gp-x.json')));
  const md = fs.readFileSync(path.join(dest, 'LEIA-ME.md'), 'utf8');
  assert.ok(md.includes('h3_int8.safetensors') && md.includes('taomate.safetensors') && md.includes('UNETLoader'));
});

test('lugar da cena: externo/interno explícito no texto (mansion entrance virava saguão)', async () => {
  const { placeHint, sceneSettingText } = await import('../main/story-refs');
  assert.equal(placeHint('Entrada e Exterior da Mansão Rhineland'), 'outdoors');
  assert.equal(placeHint('Sala de Estar da Mansão Rhineland'), 'indoors');
  assert.equal(placeHint('Oficina de Velas'), 'indoors');
  assert.equal(placeHint('Mansão Rhineland', 'Fachada de pedra clara, arbustos e portões'), 'outdoors');
  assert.equal(placeHint('Mansão'), undefined);
  const p = { characters: [{ name: 'Entrada e Exterior da Mansão Rhineland', look: 'Fachada vitoriana', entity: 'location' }] };
  const t = sceneSettingText(p, { location: 'Entrada e Exterior da Mansão Rhineland', setting: 'Light-stone Victorian mansion entrance with soft diffused daylight.' })!;
  assert.match(t, /^Outdoors, outside the building/); assert.match(t, /mansion entrance/);
  assert.equal(sceneSettingText(p, { location: 'Mansão', setting: 'x' }), 'x');
});

test('LoRA de cinema padrão (H3电影感V2.0) só nos projetos realistas', async () => {
  const { defaultCineLora, photoRealStyle, CINE_LORA_STRENGTH } = await import('../shared/h3-loras');
  const { storyStyle } = await import('../main/story-refs');
  assert.equal(defaultCineLora(['minimax_h3_taomate_3step_lora_avg_rank_19_bf16.safetensors', 'H3电影感V2.0.safetensors', 'Minimax H3真实电影质感.safetensors']), 'H3电影感V2.0.safetensors');
  assert.equal(defaultCineLora(['Minimax H3真实电影质感.safetensors']), undefined);
  assert.equal(CINE_LORA_STRENGTH, 0.85);
  assert.ok(photoRealStyle(storyStyle({ videoStyle: 'Estilo visual: Realista cinematográfico' } as never, { video: true })), 'realista liga');
  assert.ok(!photoRealStyle(storyStyle({ videoStyle: 'Estilo visual: Niji realista — Niji fotográfico (niji photographic)' } as never, { video: true })), 'o estilo Niji não é foto pura (o executor liga a de cinema no Niji realista à parte)');
  const ch = await import('../main/characters');
  const niji = 'Estilo visual: Niji realista — Niji fotográfico (niji photographic): série curta fotorrealista';
  assert.ok(ch.SEMI_REAL.test(niji) && ch.NIJI_PHOTO.test(niji), 'Niji realista é reconhecido para ligar a LoRA de cinema');
  assert.ok(!photoRealStyle(storyStyle({ videoStyle: 'anime' } as never, { video: true })), 'anime não liga');
});

test('fundo desfocado: lentes abertas e o fundo dito fora de foco', async () => {
  const { shotLens } = await import('../main/h3-ref2v');
  assert.match(shotLens('two-shot'), /50mm lens at f\/1\.4[\s\S]*background softly out of focus/);
  assert.match(shotLens('close-up'), /85mm lens at f\/1\.4/);
  assert.match(shotLens('wide shot'), /35mm lens at f\/2/);
});

test('opção desfoque do fundo: níveis, modelo e filtro', async () => {
  const { depthBlurSigma, pickDepthModel, depthBlurFilter, depthGraph } = await import('../main/depth-blur');
  assert.equal(depthBlurSigma(undefined), 0);
  assert.equal(depthBlurSigma('médio'), 9);
  assert.equal(depthBlurSigma('forte'), 14);
  assert.equal(depthBlurSigma(true), 9);
  assert.equal(pickDepthModel(['depth_anything_3_mono_large.safetensors', 'depth_anything_3_small.safetensors']), 'depth_anything_3_small.safetensors');
  assert.equal(pickDepthModel(['outro.safetensors']), undefined);
  assert.match(depthBlurFilter(1376, 768, 9), /gblur=sigma=9\[bl\];\[bl\]\[a\]\[m\]maskedmerge/);
  assert.match(depthBlurFilter(688, 384, 9), /sigma=4\.5\[bl\]/);
  const g = depthGraph('C:/x/clip.mp4', 'depth_anything_3_small.safetensors', 24) as Record<string, { class_type: string }>;
  assert.deepEqual(Object.values(g).map((n) => n.class_type), ['VHS_LoadVideoPath', 'LoadDA3Model', 'DA3Inference', 'DA3Render', 'VHS_VideoCombine']);
});

test('FocusSlider: aparece entre as de cinema', async () => {
  const { h3StyleLoras } = await import('../shared/h3-loras');
  assert.ok(h3StyleLoras(['MMH3-FocusSlider-V1.safetensors']).real.includes('MMH3-FocusSlider-V1.safetensors'));
});

test('figurino: sem retrato novo quando todas as cenas com a roupa já têm vídeo', () => {
  const p = { characters: [{ id: 'a', name: 'Henry', look: '', kind: 'human' }], scenes: [
    { wardrobe: { Henry: 'tailored pale-beige suit' }, status: { video: 'done' } },
    { wardrobe: { Henry: 'dark wool coat' }, status: { video: 'done' } },
    { wardrobe: { Henry: 'dark wool coat' }, status: {} }] } as never;
  assert.equal(outfitNeeded(p, 'Henry', 'tailored pale-beige suit'), false);
  assert.equal(outfitNeeded(p, 'Henry', 'dark wool coat'), true);
  assert.equal(outfitNeeded(p, 'Henry', 'red cape'), false);
});
