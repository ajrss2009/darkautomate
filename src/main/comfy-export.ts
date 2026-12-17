import * as fs from 'node:fs';
import * as path from 'node:path';

/*
 * WORKFLOWS DO COMFYUI NO PERFIL PORTÁTIL: a pasta `comfyui-workflows` do FilmForgeData leva os workflows que o app usa
 * (os do app e os importados pelo usuário) e uma lista do que o ComfyUI do outro PC precisa ter: modelos (por pasta do
 * ComfyUI) e tipos de nó (para o ComfyUI Manager instalar os nós extras). Os .map.json são do app e não vão.
 */
type Node = { class_type?: string; inputs?: Record<string, unknown> };
const MODEL_FIELDS: Record<string, string> = {
  unet_name: 'diffusion_models (ou unet)', ckpt_name: 'checkpoints', clip_name: 'text_encoders (ou clip)', clip_name1: 'text_encoders (ou clip)',
  clip_name2: 'text_encoders (ou clip)', vae_name: 'vae', lora_name: 'loras', adapter_name: 'loras', control_net_name: 'controlnet',
  upscale_model: 'upscale_models', model_name: 'conforme o nó', audio_encoder_name: 'audio_encoders', clip_vision_name: 'clip_vision',
};

export interface ComfyExport { dir: string; workflows: string[]; models: Record<string, Record<string, string[]>>; nodes: string[] }

/** Lê um workflow (formato API) e devolve os modelos e os tipos de nó. Função pura sobre o grafo. */
export function workflowNeeds(graph: Record<string, Node>): { models: Array<{ folder: string; file: string }>; nodes: string[] } {
  const models: Array<{ folder: string; file: string }> = [];
  const nodes = new Set<string>();
  for (const n of Object.values(graph ?? {})) {
    if (!n || typeof n !== 'object' || !n.class_type) continue;
    nodes.add(n.class_type);
    for (const [k, v] of Object.entries(n.inputs ?? {})) {
      if (typeof v !== 'string' || !MODEL_FIELDS[k] || v.includes('{{') || !/\.(safetensors|ckpt|pt|pth|bin|gguf|onnx)$/i.test(v)) continue;
      models.push({ folder: MODEL_FIELDS[k]!, file: v });
    }
  }
  return { models, nodes: [...nodes].sort() };
}

/** Copia os workflows (app + importados) para `dest` e grava LEIA-ME.md com modelos e nós necessários. */
export function exportComfyWorkflows(dirs: string[], dest: string): ComfyExport {
  fs.mkdirSync(dest, { recursive: true });
  const workflows: string[] = [];
  const models: Record<string, Record<string, string[]>> = {};
  const nodes = new Set<string>();
  for (const d of dirs) {
    let files: string[] = [];
    try { files = fs.readdirSync(d).filter((f) => /\.json$/i.test(f) && !/\.map\.json$/i.test(f)); } catch { continue; }
    for (const f of files) {
      let g: Record<string, Node>;
      try { g = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')); } catch { continue; }
      if (!g || typeof g !== 'object' || !Object.values(g).some((n) => (n as Node)?.class_type)) continue;   /* só grafos do ComfyUI (Wan2GP e outros ficam fora) */
      fs.copyFileSync(path.join(d, f), path.join(dest, f));
      if (!workflows.includes(f)) workflows.push(f);
      const need = workflowNeeds(g);
      need.nodes.forEach((n) => nodes.add(n));
      for (const m of need.models) ((models[m.folder] ??= {})[m.file] ??= []).includes(f) || models[m.folder]![m.file]!.push(f);
    }
  }
  workflows.sort();
  const md = [
    '# Workflows do ComfyUI usados pelo Dark Automate',
    '',
    `${workflows.length} workflows (formato API do ComfyUI). Valores como \`{{prompt}}\`, \`{{width}}\` e \`{{seed}}\` são preenchidos pelo app em cada cena.`,
    'Para abrir um no ComfyUI, arraste o .json para a tela. O app usa os da própria instalação; esta pasta serve para conferir e montar o ComfyUI do outro PC.',
    '',
    '## Modelos que o ComfyUI precisa ter (pasta em ComfyUI/models)',
    ...Object.keys(models).sort().flatMap((folder) => ['', `### ${folder}`, ...Object.keys(models[folder]!).sort().map((file) => `- \`${file}\` — usado em ${models[folder]![file]!.length} workflow(s): ${models[folder]![file]!.slice(0, 4).join(', ')}${models[folder]![file]!.length > 4 ? '…' : ''}`)]),
    '',
    '## Tipos de nó usados',
    'Os que não vêm com o ComfyUI são nós extras: abra o workflow no ComfyUI e use o ComfyUI Manager → "Install Missing Custom Nodes".',
    '',
    ...[...nodes].sort().map((n) => `- ${n}`),
    '',
    '## Workflows',
    ...workflows.map((w) => `- ${w}`),
    '',
  ].join('\n');
  fs.writeFileSync(path.join(dest, 'LEIA-ME.md'), md);
  return { dir: dest, workflows, models, nodes: [...nodes].sort() };
}
