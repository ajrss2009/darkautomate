/**
 * Estilo de ÉPOCA do projeto (drama, quadrinho, storyboard): texto de estilo + LoRAs do ComfyUI.
 *  - imagem (retratos e cenários no Z-Image Turbo): LoRA de época (ex.: 50sPanavisionZ — cabelo, maquiagem, cor Technicolor);
 *  - vídeo (MiniMax H3): LoRA de textura de cinema.
 * project.period: id do estilo, 'none' (desligado) ou ausente/'auto' (detecta pela ideia e pelo "setting" das cenas).
 * Testado em 06/12/2026 (Z-Image): 50sPanavisionZ a 0,8 dá cabelo/maquiagem de época mas TROCA a roupa (camisola → vestido de cinto),
 * o que quebra o figurino; Technicolor style v1.1 (Civitai "1950s Technicolor zit") a 1,0 mantém roupa e rosto, efeito sutil → padrão.
 * CinematicMH3 a 0,5 no H3 Taomate: textura um pouco mais de filme, mas não tira pontos de luz e trouxe uma placa com texto → 0,4.
 */
import type { Project } from './types';

export interface PeriodLora { file: string; strength: number }
export interface PeriodStyle { id: string; label: string; match: RegExp; prompt: string; imageLora?: PeriodLora; videoLora?: PeriodLora }

export const PERIOD_STYLES: PeriodStyle[] = [
  {
    id: 'anos50', label: 'Anos 50 — Technicolor',
    match: /\b19[45]\d\s*s?\b|\bfifties\b|anos\s*50|d[eé]cada\s+de\s+(?:19)?50|technicolor|panavision/i,
    prompt: '1950s period drama, vintage Technicolor film look, rich saturated warm colors, 1950s hairstyles, makeup, clothing and props',
    imageLora: { file: 'Technicolor style v1.1.safetensors', strength: 1.0 },
    videoLora: { file: 'CinematicMH3-V01.safetensors', strength: 0.4 },
  },
  {
    id: 'cinema-classico', label: 'Cinema de época (textura de filme)',
    match: /\b18\d\d\b|\b19[0-3]\d\b|vitorian|victorian|anos\s*(?:20|30)|period drama/i,
    prompt: 'period drama, classic film look, natural film grain, soft period lighting, period-accurate hairstyles, clothing and props',
    videoLora: { file: 'CinematicMH3-V01.safetensors', strength: 0.4 },
  },
];

/** Estilo de época do projeto (undefined = nenhum). */
export function projectPeriod(p: Pick<Project, 'period' | 'idea' | 'videoStyle'> & { scenes?: Array<{ setting?: string }> }): PeriodStyle | undefined {
  const want = String(p.period ?? '').trim();
  if (want === 'none') return undefined;
  if (want && want !== 'auto') return PERIOD_STYLES.find((x) => x.id === want);
  const text = [p.videoStyle, p.idea?.slice(0, 4000), ...(p.scenes ?? []).slice(0, 12).map((s) => s.setting)].filter(Boolean).join(' \n ');
  return PERIOD_STYLES.find((x) => x.match.test(text));
}

type Graph = Record<string, { class_type?: string; inputs?: Record<string, unknown> }>;

/** Família do modelo do workflow: 'zimage' (Z-Image), 'h3' (MiniMax H3) ou undefined. */
export function graphFamily(graph: Graph): 'zimage' | 'h3' | undefined {
  const names = Object.values(graph).filter((n) => /UNETLoader|UnetLoader|DiffusionModelLoader/i.test(n?.class_type ?? '')).map((n) => String(n.inputs?.['unet_name'] ?? n.inputs?.['model_name'] ?? ''));
  if (names.some((x) => /z[_-]?image/i.test(x))) return 'zimage';
  if (names.some((x) => /minimax[_-]?h3|ref2va|fl2va/i.test(x))) return 'h3';
  return undefined;
}

/**
 * Acrescenta uma LoRA (LoraLoaderModelOnly) no FIM da cadeia de modelo de cada UNET do workflow: depois das LoRAs
 * que já existem (ex.: aceleração Taomate), antes de quem usa o modelo. Já presente: não duplica. Devolve se mudou.
 */
export function injectModelLora(graph: Graph, lora: PeriodLora): boolean {
  if (Object.values(graph).some((n) => /LoraLoader/i.test(n?.class_type ?? '') && n.inputs?.['lora_name'] === lora.file)) return false;
  const isLora = (id: string) => /^LoraLoaderModelOnly$/.test(graph[id]?.class_type ?? '');
  const consumers = (id: string) => Object.entries(graph).filter(([, n]) => Object.values(n?.inputs ?? {}).some((v) => Array.isArray(v) && String(v[0]) === id && v[1] === 0));
  const unets = Object.keys(graph).filter((k) => /UNETLoader|UnetLoader/i.test(graph[k]?.class_type ?? ''));
  let changed = false; let seq = 0;
  for (const u of unets) {
    let end = u;
    for (let i = 0; i < 8; i++) { const next = consumers(end).find(([k]) => isLora(k)); if (!next) break; end = next[0]; }
    const users = consumers(end);
    if (!users.length) continue;
    const nid = `period_lora_${seq++}`;
    graph[nid] = { class_type: 'LoraLoaderModelOnly', inputs: { lora_name: lora.file, strength_model: lora.strength, model: [end, 0] } };
    for (const [, n] of users) for (const [k, v] of Object.entries(n.inputs ?? {})) if (Array.isArray(v) && String(v[0]) === end && v[1] === 0) n.inputs![k] = [nid, 0];
    changed = true;
  }
  return changed;
}
