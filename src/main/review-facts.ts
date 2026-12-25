/**
 * Revisão do vídeo final por MODELO LOCAL (llama.cpp): o Qwen3.5-4B e o qwen3-vl-8b não conseguem revisar com ferramentas
 * (ficavam chamando ffprobe/read_file em laço até estourar a janela e o app cair no Claude). Aqui o próprio app mede o
 * vídeo — duração, resolução, trilhas, volume, silêncios, quadros do início/meio/fim — e monta os fatos em texto; o modelo
 * só lê os fatos e os quadros e escreve o parecer, sem ferramentas.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as ff from './ffmpeg';
import type { Project } from '../shared/types';

export interface FinalFacts {
  duration: number; width: number; height: number; fps: number;
  videoCodec: string; audioCodec: string; hasAudio: boolean;
  lufs?: number; truePeak?: number; meanDb?: number; maxDb?: number;
  silences: Array<[number, number]>;
  frames: Array<{ t: number; file: string; scene?: string; /** o que o modelo de visão viu neste quadro (um quadro por pedido) */ desc?: string; /** miniatura 16x16 em cinza (comparação de quadros) */ thumb?: number[] }>;
}

/** lê o JSON do ffprobe (função pura) */
export function parseProbe(json: string): Pick<FinalFacts, 'duration' | 'width' | 'height' | 'fps' | 'videoCodec' | 'audioCodec' | 'hasAudio'> {
  let j: { format?: { duration?: string }; streams?: Array<Record<string, unknown>> } = {};
  try { j = JSON.parse(json); } catch { /* vazio */ }
  const v = (j.streams ?? []).find((s) => s['codec_type'] === 'video');
  const a = (j.streams ?? []).find((s) => s['codec_type'] === 'audio');
  const [n, d] = String(v?.['avg_frame_rate'] ?? '0/1').split('/').map(Number);
  return {
    duration: Number(j.format?.duration ?? v?.['duration'] ?? 0) || 0,
    width: Number(v?.['width'] ?? 0), height: Number(v?.['height'] ?? 0),
    fps: d ? Math.round(((n ?? 0) / d) * 100) / 100 : 0,
    videoCodec: String(v?.['codec_name'] ?? ''), audioCodec: String(a?.['codec_name'] ?? ''), hasAudio: !!a,
  };
}

/** lê a saída do ffmpeg com ebur128 + volumedetect + silencedetect (função pura) */
export function parseLoudness(log: string): Pick<FinalFacts, 'lufs' | 'truePeak' | 'meanDb' | 'maxDb' | 'silences'> {
  const numIn = (s: string, re: RegExp) => { const m = re.exec(s); return m && Number.isFinite(Number(m[1])) ? Number(m[1]) : undefined; };
  const num = (re: RegExp) => numIn(log, re);
  /* o resumo do ebur128 vem no fim: "I: -16.2 LUFS" … "Peak: -1.4 dBFS" */
  const sum = log.slice(Math.max(0, log.lastIndexOf('Summary:')));
  const silences: Array<[number, number]> = [];
  const re = /silence_start:\s*(-?[\d.]+)[\s\S]*?silence_end:\s*(-?[\d.]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(log))) silences.push([Math.max(0, Number(m[1])), Number(m[2])]);
  return {
    lufs: numIn(sum, /I:\s*(-?[\d.]+)\s*LUFS/),
    truePeak: numIn(sum, /Peak:\s*(-?[\d.]+)\s*dBFS/),
    meanDb: num(/mean_volume:\s*(-?[\d.]+)/), maxDb: num(/max_volume:\s*(-?[\d.]+)/),
    silences,
  };
}

/**
 * Instantes dos quadros da revisão (função pura): o gancho (~2,5 s) e o MEIO de cada cena, com o id dela — com só
 * início/meio/fim o 4B opinava sobre cenas que não viu. No máximo max quadros (cenas demais: as do meio saem).
 */
export function framePlan(duration: number, scenes: Array<{ id: string; durationSec?: number }>, max = 10): Array<{ t: number; scene?: string }> {
  const d = Math.max(0.2, duration);
  const clamp = (t: number) => Math.round(Math.min(Math.max(0, t), Math.max(0, d - 0.1)) * 10) / 10;
  let acc = 0;
  const per = scenes.map((s) => { const a = acc; acc += s.durationSec ?? 0; return { t: clamp(a + (s.durationSec ?? 0) / 2), scene: s.id }; }).filter((x) => (scenes.find((s) => s.id === x.scene)?.durationSec ?? 0) > 0);
  const pick = per.length > max - 1 ? per.filter((_, i) => i % Math.ceil(per.length / (max - 1)) === 0) : per;
  const out: Array<{ t: number; scene?: string }> = [{ t: clamp(Math.min(2.5, d * 0.1)), scene: undefined }, ...(pick.length ? pick : [{ t: clamp(d / 2) }, { t: clamp(d - 1) }])];
  return out.filter((x, i) => out.findIndex((y) => Math.abs(y.t - x.t) < 0.3) === i);
}

/** mede o vídeo final e extrai os quadros de framePlan (gancho + meio de cada cena) em dir */
export async function measureFinal(ffmpeg: string, ffprobe: string, video: string, dir: string, signal?: AbortSignal, scenes: Array<{ id: string; durationSec?: number }> = []): Promise<FinalFacts> {
  fs.mkdirSync(dir, { recursive: true });
  for (const n of fs.readdirSync(dir)) if (/^revisao-.*\.jpg$/i.test(n)) fs.rmSync(path.join(dir, n), { force: true });
  const pr = await ff.run(ffprobe, ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,codec_name,width,height,avg_frame_rate,duration', '-of', 'json', video], signal);
  const base = parseProbe(pr.stdout);
  let loud: ReturnType<typeof parseLoudness> = { silences: [] };
  if (base.hasAudio) {
    const r = await ff.run(ffmpeg, ['-hide_banner', '-nostats', '-i', video, '-vn', '-af', 'silencedetect=n=-45dB:d=0.8,volumedetect,ebur128=peak=true', '-f', 'null', '-'], signal).catch((e) => { if (signal?.aborted) throw e; return { stdout: '', stderr: String((e as Error).message) }; });
    loud = parseLoudness(`${r.stderr}\n${r.stdout}`);
  }
  const frames: FinalFacts['frames'] = [];
  for (const [i, { t, scene }] of framePlan(base.duration || 1, scenes).entries()) {
    const file = path.join(dir, `revisao-${String(i + 1).padStart(2, '0')}-${scene ?? 'gancho'}.jpg`);
    try { fs.rmSync(file, { force: true }); await ff.run(ffmpeg, ['-y', '-v', 'error', '-ss', String(t), '-i', video, '-frames:v', '1', '-vf', 'scale=-2:640', '-q:v', '4', file], signal); if (fs.existsSync(file)) frames.push({ t, file, scene, thumb: await grayThumb(ffmpeg, file, signal) }); }
    catch (e) { if (signal?.aborted) throw e; }
  }
  return { ...base, ...loud, frames };
}

/** miniatura 16x16 em tons de cinza (0–255) de uma imagem, para achar quadros iguais */
async function grayThumb(ffmpeg: string, img: string, signal?: AbortSignal): Promise<number[] | undefined> {
  const raw = img.replace(/\.jpg$/i, '.gray');
  try { await ff.run(ffmpeg, ['-y', '-v', 'error', '-i', img, '-vf', 'scale=16:16,format=gray', '-f', 'rawvideo', raw], signal); const b = fs.readFileSync(raw); return [...b.subarray(0, 256)]; }
  catch (e) { if (signal?.aborted) throw e; return undefined; }
  finally { fs.rmSync(raw, { force: true }); }
}

/** pares de cenas cujos quadros são praticamente iguais (diferença média < limite, 0–255). Função pura. */
export function sameFrames(frames: FinalFacts['frames'], limit = 12): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  const sc = frames.filter((x) => x.scene && x.thumb?.length === 256);
  for (let i = 0; i < sc.length; i++) for (let j = i + 1; j < sc.length; j++) {
    const a = sc[i]!.thumb!, b = sc[j]!.thumb!;
    let d = 0; for (let k = 0; k < 256; k++) d += Math.abs(a[k]! - b[k]!);
    if (d / 256 < limit) out.push([sc[i]!.scene!, sc[j]!.scene!]);
  }
  return out;
}

/** pedido de descrição de UM quadro (o 4B ignora as imagens quando recebe várias junto com um pedido longo) */
export const FRAME_DESC_PROMPT = (lang: string) => `Descreva SÓ o que se vê nesta imagem (um quadro de vídeo), em ${lang}, em no máximo 3 frases curtas: quem aparece (adulto/criança, sexo aparente, cabelo, roupa), de frente/costas/perfil, expressão, o que faz, e onde (interior/rua, dia/noite, luz). Não invente nada que não esteja visível; sem nomes de personagens.`;

const s1 = (n: number | undefined) => n === undefined ? '?' : n.toFixed(1).replace('.', ',');

/**
 * Fatos medidos + lista de cenas com as falas, em texto para o pedido do modelo local. Função pura.
 * res: resolução esperada ("1080x1920"); target: duração alvo (s).
 */
export function factsText(f: FinalFacts, p: Pick<Project, 'scenes'>, o: { target: number; res: string }): string {
  const lines: string[] = [];
  const dev = o.target ? Math.round(((f.duration - o.target) / o.target) * 100) : 0;
  lines.push('FATOS DO VÍDEO FINAL (medidos pelo app com ffprobe/ffmpeg — confie neles; você NÃO tem ferramentas, não peça arquivos):');
  lines.push(`- duração: ${s1(f.duration)} s (alvo ${o.target} s; ${dev >= 0 ? '+' : ''}${dev}%${Math.abs(dev) <= 20 ? ', dentro de ±20%' : ', FORA de ±20%'})`);
  lines.push(`- resolução: ${f.width}x${f.height} (esperada ${o.res}${`${f.width}x${f.height}` === o.res ? ', ok' : ', DIFERENTE'}); ${s1(f.fps)} fps; vídeo ${f.videoCodec || '?'}`);
  if (!f.hasAudio) lines.push('- áudio: SEM trilha de áudio');
  else {
    lines.push(`- áudio: ${f.audioCodec}; loudness integrado ${s1(f.lufs)} LUFS; pico real ${s1(f.truePeak)} dBFS${f.truePeak !== undefined && f.truePeak > -0.5 ? ' (RISCO DE CLIPPING)' : ''}; volume médio ${s1(f.meanDb)} dB, máximo ${s1(f.maxDb)} dB`);
    const long = f.silences.filter(([a, b]) => b - a >= 0.8);
    lines.push(long.length ? `- silêncios ≥0,8 s: ${long.slice(0, 12).map(([a, b]) => `${s1(a)}–${s1(b)} s`).join(', ')}${long.length > 12 ? ` (+${long.length - 12})` : ''}` : '- silêncios ≥0,8 s: nenhum');
  }
  const descOf = (id: string) => f.frames.find((x) => x.scene === id)?.desc?.replace(/\s+/g, ' ').trim();
  const hook = f.frames.find((x) => !x.scene)?.desc;
  if (f.frames.some((x) => x.desc)) {
    if (hook) lines.push(`- TELA NO GANCHO (${s1(f.frames.find((x) => !x.scene)!.t)} s): ${hook.replace(/\s+/g, ' ').trim()}`);
    lines.push('Cada cena abaixo traz "TELA:" = o que o vídeo MOSTRA no meio dela (descrito sozinho pelo modelo de visão). Julgue a imagem de cada cena SÓ pela TELA da própria linha.');
  } else if (f.frames.length) lines.push(`- quadros anexados (na ordem): ${f.frames.map((x, i) => `${i + 1}) ${s1(x.t)} s ${x.scene ? `meio da cena ${x.scene}` : 'gancho'}`).join('; ')}. Julgue a imagem de uma cena SÓ pelo quadro dela; cena sem quadro: não opine sobre a imagem dela.`);
  let t = 0;
  lines.push('CENAS NA ORDEM (início no vídeo, duração, falas planejadas):');
  for (const s of p.scenes) {
    const dur = s.durationSec ?? 0;
    const said = (s.shots ?? []).filter((x) => x.line?.trim()).map((x) => `${(x.speaker || '?').trim()}${x.thought ? ' (pensa)' : ''}: "${x.line!.trim()}"`);
    const narr = !said.length && s.narration?.trim() ? [`narração: "${s.narration.trim()}"`] : [];
    const tela = descOf(s.id);
    lines.push(`- ${s.id} @${s1(t)} s (${s1(dur)} s) ${s.title}${[...said, ...narr].length ? ' — ' + [...said, ...narr].join(' | ') : ' — sem fala'}${tela ? ` || TELA: ${tela}` : ''}`);
    t += dur;
  }
  const dup = sameFrames(f.frames);
  if (dup.length) lines.push(`AVISO DO APP (comparação de imagens): ${dup.map(([a, b]) => `${a} e ${b} mostram a MESMA imagem`).join('; ')} — cena repetida; nenhuma outra cena é repetida.`);
  else if (f.frames.filter((x) => x.thumb).length > 1) lines.push('AVISO DO APP (comparação de imagens): nenhuma cena repete a imagem de outra.');
  return lines.join('\n');
}
