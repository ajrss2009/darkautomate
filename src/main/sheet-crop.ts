/**
 * Recorte de UMA vista de uma folha de personagem (sem gerar imagem).
 *
 * Com a folha inteira (frente, perfil, costas, closes) como referência, o MiniMax H3 pode repetir as vistas como
 * várias pessoas na cena (clones). Aqui a folha é lida em tons de cinza pelo ffmpeg, as figuras são separadas do fundo
 * liso, e fica só a vista de corpo inteiro de FRENTE (a figura alta mais à esquerda na parte de cima — o padrão das
 * folhas). Foto comum (uma figura só, ou sem fundo liso) volta sem recorte.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { resolveBin } from './ffmpeg';

const W = 320; // largura da análise

function rawGray(ffmpeg: string, file: string): Promise<{ w: number; h: number; px: Buffer; ow: number; oh: number }> {
  return new Promise((resolve, reject) => {
    /* 1º: tamanho original (ffmpeg -i escreve no stderr) */
    const probe = spawn(ffmpeg, ['-hide_banner', '-i', file], { windowsHide: true });
    let err = '';
    probe.stderr.on('data', (d) => { err += d; });
    probe.on('close', () => {
      const m = /, (\d{2,5})x(\d{2,5})[\s,]/.exec(err);
      if (!m) { reject(new Error('tamanho da imagem não encontrado')); return; }
      const ow = Number(m[1]), oh = Number(m[2]);
      const h = Math.max(2, Math.round((oh / ow) * W));
      const p = spawn(ffmpeg, ['-v', 'error', '-i', file, '-vf', `scale=${W}:${h}:flags=area,format=gray`, '-f', 'rawvideo', '-'], { windowsHide: true });
      const chunks: Buffer[] = [];
      p.stdout.on('data', (d: Buffer) => chunks.push(d));
      p.on('close', (code) => {
        const px = Buffer.concat(chunks);
        if (code !== 0 || px.length < W * h) reject(new Error('ffmpeg não leu a imagem'));
        else resolve({ w: W, h, px, ow, oh });
      });
    });
  });
}

export interface SheetBox { x: number; y: number; w: number; h: number }

/** Caixa (em pixels da imagem original) da vista de frente de corpo inteiro, ou undefined se não for uma folha. Função pura sobre os pixels. */
export function frontViewBox(px: Uint8Array | Buffer, w: number, h: number, ow: number, oh: number): SheetBox | undefined {
  /* fundo = mediana da borda */
  const border: number[] = [];
  for (let x = 0; x < w; x++) { border.push(px[x]!, px[(h - 1) * w + x]!); }
  for (let y = 0; y < h; y++) { border.push(px[y * w]!, px[y * w + w - 1]!); }
  border.sort((a, b) => a - b);
  const bg = border[Math.floor(border.length / 2)]!;
  /* fundo liso? (a maior parte da borda perto da mediana) — senão é foto comum */
  const flat = border.filter((v) => Math.abs(v - bg) < 14).length / border.length;
  if (flat < 0.6) return undefined;
  const fg = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) fg[i] = Math.abs(px[i]! - bg) > 16 ? 1 : 0;
  /* dilatação 1 px: junta fios de cabelo e partes finas da mesma figura */
  const dil = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!fg[y * w + x]) continue;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const yy = y + dy, xx = x + dx;
      if (yy >= 0 && yy < h && xx >= 0 && xx < w) dil[yy * w + xx] = 1;
    }
  }
  /* componentes conectados */
  const label = new Int32Array(w * h).fill(-1);
  const comps: Array<{ x0: number; y0: number; x1: number; y1: number; n: number }> = [];
  const stack: number[] = [];
  for (let i = 0; i < w * h; i++) {
    if (!dil[i] || label[i]! >= 0) continue;
    const c = { x0: w, y0: h, x1: 0, y1: 0, n: 0 }; const id = comps.length; comps.push(c);
    label[i] = id; stack.push(i);
    while (stack.length) {
      const j = stack.pop()!; const x = j % w, y = (j - x) / w;
      c.n++; if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      for (const k of [j - 1, j + 1, j - w, j + w]) {
        if (k < 0 || k >= w * h) continue;
        if ((k === j - 1 && x === 0) || (k === j + 1 && x === w - 1)) continue;
        if (dil[k] && label[k]! < 0) { label[k] = id; stack.push(k); }
      }
    }
  }
  /* figuras de corpo inteiro: altas (altura ≥ 1,4× largura… ou ≥ 1,15 com cauda), ≥ 22% da altura, não emolduradas (densidade baixa) */
  const figs = comps.filter((c) => {
    const bw = c.x1 - c.x0 + 1, bh = c.y1 - c.y0 + 1;
    const fill = c.n / (bw * bh);
    return bh >= 0.22 * h && bh / bw >= 1.15 && fill < 0.75 && bw < 0.6 * w;
  });
  if (figs.length < 2) return undefined; // uma figura só: já é retrato/foto, sem recorte
  /* a de frente: a mais à esquerda entre as que começam na metade de cima */
  const top = figs.filter((c) => c.y0 < h * 0.5);
  const pick = (top.length ? top : figs).sort((a, b) => a.x0 - b.x0)[0]!;
  const sx = ow / w, sy = oh / h;
  const pad = 0.04;
  const bw = pick.x1 - pick.x0 + 1, bh = pick.y1 - pick.y0 + 1;
  const x = Math.max(0, Math.floor((pick.x0 - bw * pad) * sx));
  const y = Math.max(0, Math.floor((pick.y0 - bh * pad) * sy));
  const x2 = Math.min(ow, Math.ceil((pick.x1 + 1 + bw * pad) * sx));
  const y2 = Math.min(oh, Math.ceil((pick.y1 + 1 + bh * 0.008) * sy)); // embaixo quase sem margem: a linha seguinte da folha começa logo abaixo
  return { x, y, w: x2 - x, h: y2 - y };
}

/**
 * Arquivo com só a vista de frente da folha (cache em `cacheDir`), ou o próprio arquivo se não der para recortar.
 * Nunca gera imagem: só recorta pixels da folha do usuário.
 */
export async function singleViewOf(ffmpegSetting: string, file: string, cacheDir: string, log?: (l: string) => void): Promise<string> {
  const ffmpeg = resolveBin(ffmpegSetting); /* mesma busca do app: cópia embutida, PATH… */
  try {
    const st = fs.statSync(file);
    const key = createHash('sha1').update(`${path.resolve(file)}|${st.size}|${st.mtimeMs}`).digest('hex').slice(0, 12);
    const out = path.join(cacheDir, `${path.basename(file, path.extname(file))}-frente-${key}.png`);
    if (fs.existsSync(out)) return out;
    const { w, h, px, ow, oh } = await rawGray(ffmpeg, file);
    const box = frontViewBox(px, w, h, ow, oh);
    if (!box || box.w < 32 || box.h < 32) { log?.(`referência ${path.basename(file)}: não é folha de várias vistas — vai inteira`); return file; }
    fs.mkdirSync(cacheDir, { recursive: true });
    await new Promise<void>((resolve, reject) => {
      const p = spawn(ffmpeg, ['-v', 'error', '-y', '-i', file, '-vf', `crop=${box.w}:${box.h}:${box.x}:${box.y}`, out], { windowsHide: true });
      p.on('close', (code) => (code === 0 && fs.existsSync(out) ? resolve() : reject(new Error('ffmpeg não recortou'))));
    });
    log?.(`referência ${path.basename(file)}: folha de várias vistas → só a vista de frente (${box.w}×${box.h}) vai para o H3 (evita clones)`);
    return out;
  } catch (e) {
    log?.(`referência ${path.basename(file)}: recorte falhou (${(e as Error).message}) — vai inteira`);
    return file;
  }
}
