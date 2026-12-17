/**
 * DESFOQUE DO FUNDO PELA PROFUNDIDADE (opção do executor ComfyUI · MiniMax H3): o H3 ignora "fundo desfocado" no prompt
 * e entrega a fachada nítida atrás das pessoas. Depois da geração, o Depth Anything 3 (nó nativo do ComfyUI) calcula a
 * profundidade de cada quadro; o ffmpeg desfoca o que está longe e mantém nítido quem está perto, com transição suave —
 * o efeito da lente aberta do Seedance/Guru. Teste s25 ressuscitei: 226 quadros em 86 s (modelo small), bordas limpas.
 * O clipe original fica em clips/clip.nitido.mp4. Sem o modelo/nós no ComfyUI, avisa no log e segue com o clipe original.
 */
import fs from 'node:fs';
import path from 'node:path';
import { ComfyClient, collectOutputs } from './comfyui';
import * as ff from './ffmpeg';

/** Níveis da opção (sigma do desfoque num vídeo de 1376 px de largura; escala com a largura real). */
export const DEPTH_BLUR_LEVELS: Record<string, number> = { suave: 6, medio: 9, forte: 14 };

/** Valor da opção → sigma (0 = desligado). Aceita true, número, 'suave' | 'medio' | 'forte'. */
export function depthBlurSigma(v: unknown): number {
  if (v === true) return DEPTH_BLUR_LEVELS['medio']!;
  if (typeof v === 'number') return v > 0 ? Math.min(30, v) : 0;
  if (typeof v === 'string') return DEPTH_BLUR_LEVELS[v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()] ?? (Number(v) > 0 ? Math.min(30, Number(v)) : 0);
  return 0;
}

/** Modelo Depth Anything 3 instalado (prefere o small, mais rápido), ou undefined. */
export function pickDepthModel(names: string[]): string | undefined {
  const da3 = names.filter((n) => /depth[_-]?anything[_-]?3/i.test(n));
  return da3.find((n) => /small/i.test(n)) ?? da3.find((n) => /base/i.test(n)) ?? da3.find((n) => /mono/i.test(n)) ?? da3[0];
}

/** Grafo do ComfyUI: lê o clipe do disco, roda o DA3 e salva a profundidade (perto = claro) como vídeo. */
export function depthGraph(video: string, model: string, fps: number): Record<string, unknown> {
  return {
    1: { class_type: 'VHS_LoadVideoPath', inputs: { video, force_rate: 0, custom_width: 0, custom_height: 0, frame_load_cap: 0, skip_first_frames: 0, select_every_nth: 1, format: 'None' } },
    2: { class_type: 'LoadDA3Model', inputs: { model_name: model, weight_dtype: 'default' } },
    3: { class_type: 'DA3Inference', inputs: { da3_model: ['2', 0], image: ['1', 0], resolution: 504, resize_method: 'upper_bound_resize', mode: 'mono' } },
    4: { class_type: 'DA3Render', inputs: { da3_geometry: ['3', 0], output: 'depth', 'output.normalization': 'min_max', 'output.apply_sky_clip': false } },
    5: { class_type: 'VHS_VideoCombine', inputs: { images: ['4', 0], frame_rate: fps, loop_count: 0, filename_prefix: 'filmforge_depth', format: 'video/h264-mp4', pingpong: false, save_output: true, crf: 12, pix_fmt: 'yuv420p', save_metadata: false, trim_to_audio: false } },
  };
}

/** Filtro do ffmpeg: [0] clipe, [1] profundidade → fundo desfocado (perto nítido, longe desfocado, transição suave). */
export function depthBlurFilter(w: number, h: number, sigma: number): string {
  const s = Math.max(1, Math.round(sigma * w / 1376 * 10) / 10);
  return `[1:v]scale=${w}:${h},format=gray,lut=y='clip((val-90)*255/(170-90)\\,0\\,255)',gblur=sigma=3[m];[0:v]split[a][b];[b]gblur=sigma=${s}[bl];[bl][a][m]maskedmerge[o]`;
}

export async function depthBlurClip(o: {
  client: ComfyClient; serverUrl: string; clip: string; sigma: number; ffmpeg: string; ffprobe: string;
  signal: AbortSignal; log: (m: string) => void;
}): Promise<boolean> {
  const { client, clip, log } = o;
  /* o ComfyUI lê o clipe pelo caminho: só no servidor desta máquina */
  if (!/^https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?/i.test(o.serverUrl)) { log('Desfoque do fundo: só com o ComfyUI desta máquina — segue sem desfoque'); return false; }
  let model: string | undefined;
  try {
    const info = await client.objectInfo() as Record<string, { input?: { required?: { model_name?: unknown[] } } }>;
    if (!info['DA3Inference'] || !info['VHS_LoadVideoPath'] || !info['VHS_VideoCombine']) { log('Desfoque do fundo: faltam nós no ComfyUI (Depth Anything 3 nativo ou Video Helper Suite) — segue sem desfoque'); return false; }
    const opt = info['LoadDA3Model']?.input?.required?.model_name?.[1] as { options?: string[] } | undefined;
    const list = Array.isArray(info['LoadDA3Model']?.input?.required?.model_name?.[0]) ? info['LoadDA3Model']!.input!.required!.model_name![0] as string[] : opt?.options ?? [];
    model = pickDepthModel(list);
  } catch (e) { log(`Desfoque do fundo: ComfyUI não respondeu (${(e as Error).message.slice(0, 100)}) — segue sem desfoque`); return false; }
  if (!model) { log('Desfoque do fundo: nenhum modelo Depth Anything 3 em models/geometry_estimation (ex.: depth_anything_3_small.safetensors) — segue sem desfoque'); return false; }
  try {
    const { stdout } = await ff.run(o.ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate', '-of', 'csv=p=0', clip], o.signal);
    const [w, h, rate] = stdout.trim().split(',');
    const [n, d] = String(rate ?? '24/1').split('/').map(Number);
    const fps = n && d ? n / d : 24;
    const t0 = Date.now();
    const pid = await client.submit(depthGraph(path.resolve(clip), model, fps));
    const entry = await client.waitFor(pid, o.signal);
    const out = collectOutputs(entry, '5').find((f) => f.kind !== 'audio');
    if (!out) throw new Error('o ComfyUI não devolveu a profundidade');
    const depth = clip.replace(/\.mp4$/i, '.profundidade.mp4');
    await client.download(out, depth);
    const sharp = clip.replace(/\.mp4$/i, '.nitido.mp4');
    fs.copyFileSync(clip, sharp);
    const tmp = clip.replace(/\.mp4$/i, '.desfoque.mp4');
    await ff.run(o.ffmpeg, ['-y', '-v', 'error', '-i', sharp, '-i', depth, '-filter_complex', depthBlurFilter(Number(w) || 1376, Number(h) || 768, o.sigma),
      '-map', '[o]', '-map', '0:a?', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'copy', tmp], o.signal);
    if (!fs.existsSync(tmp) || fs.statSync(tmp).size < 10000) throw new Error('o ffmpeg não gerou o vídeo desfocado');
    fs.renameSync(tmp, clip);
    log(`Desfoque do fundo: ${model} (${((Date.now() - t0) / 1000).toFixed(0)} s) — fundo desfocado, pessoas nítidas; o original ficou em clips/${path.basename(sharp)}`);
    return true;
  } catch (e) {
    if (o.signal.aborted) throw e;
    log(`Desfoque do fundo falhou (${(e as Error).message.slice(0, 140)}) — segue com o clipe original`);
    return false;
  }
}
