import { test } from 'node:test';
import assert from 'node:assert/strict';
import { graphFamily, injectModelLora, projectPeriod } from '../shared/period-style';
import { outfitFile, projectOutfits, sceneOutfit } from '../main/story-refs';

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
