/**
 * ANÁLISE DO VÍDEO ORIGINAL do remix, em JANELAS DE 15 s.
 *
 * Antes o remix só tinha 8 quadros do vídeo inteiro, a paleta de UM quadro, os cortes e a transcrição: o modelo não
 * via a luz, o enquadramento nem o som de cada trecho, e o remix saía com outra fotografia e outro clima.
 *
 * Agora o app, com o ffmpeg:
 *  - tira 2 quadros/s e mede em cada um a luz (brilho, contraste, saturação, temperatura de cor) e o movimento;
 *  - monta uma FOLHA de quadros por janela de 15 s (1 quadro/s, reference/analysis/wNN.jpg);
 *  - recorta o ÁUDIO de cada janela (wNN.mp3) e mede volume e silêncio;
 *  - mede fps e resolução do original.
 * Depois o harness OLHA as folhas, OUVE/LÊ o áudio e escreve reference/analysis.md (planos, enquadramento, câmera,
 * luz, cor, ambiente, atuação e som por janela), que segue para o roteiro, o plano de cenas e a revisão.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as ff from './ffmpeg';

export const WINDOW_SEC = 15;
/** Versão das medições (sobe quando o formato muda: o cache antigo é refeito). */
const MEASURE_VERSION = 1;

export interface FrameSample { t: number; y: number; ylow: number; yhigh: number; sat: number; warm: number; scene: number }
export interface WindowMeasure {
  n: number; start: number; end: number;
  sheet?: string; audio?: string;
  light: string; motion: string; sound: string;
  meanDb?: number; maxDb?: number; silencePct?: number;
  cuts: number[];
}
export interface RefAnalysis { version: number; file: string; fps?: number; width?: number; height?: number; durationSec: number; windowSec: number; windows: WindowMeasure[]; samples: FrameSample[] }

const r1 = (x: number) => Math.round(x * 10) / 10;
const r2 = (x: number) => Math.round(x * 100) / 100;
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** Pasta da análise (ao lado do vídeo copiado em reference/). */
export const analysisDir = (refFile: string) => path.join(path.dirname(refFile), 'analysis');
export const analysisMdPath = (refFile: string) => path.join(path.dirname(refFile), 'analysis.md');

/** Janelas de `win` s cobrindo o vídeo; a última, se tiver menos de 4 s, junta com a anterior (função pura). */
export function analysisWindows(durationSec: number, win = WINDOW_SEC): Array<{ n: number; start: number; end: number }> {
  const d = Number(durationSec) || 0;
  if (!(d > 0)) return [];
  const out: Array<{ n: number; start: number; end: number }> = [];
  for (let s = 0; s < d - 0.01; s += win) out.push({ n: out.length + 1, start: r2(s), end: r2(Math.min(d, s + win)) });
  if (out.length > 1 && out[out.length - 1]!.end - out[out.length - 1]!.start < 4) { const z = out.pop()!; out[out.length - 1]!.end = z.end; }
  return out;
}

/** Quadros do filtro metadata=print (scene_score + signalstats). Função pura. */
export function parseFrameSamples(txt: string): FrameSample[] {
  const out: FrameSample[] = [];
  let cur: Partial<FrameSample> & { u?: number; v?: number } | undefined;
  const push = () => { if (cur && cur.t !== undefined && cur.y !== undefined) out.push({ t: cur.t, y: cur.y, ylow: cur.ylow ?? 16, yhigh: cur.yhigh ?? 235, sat: cur.sat ?? 0, warm: (cur.v ?? 128) - (cur.u ?? 128), scene: cur.scene ?? 0 }); };
  for (const line of txt.split(/\r?\n/)) {
    const f = /pts_time:([\d.]+)/.exec(line);
    if (f) { push(); cur = { t: Number(f[1]) }; continue; }
    const m = /lavfi\.(scene_score|signalstats\.(YAVG|YLOW|YHIGH|SATAVG|UAVG|VAVG))=([-\d.]+)/.exec(line);
    if (!m || !cur) continue;
    const v = Number(m[3]);
    switch (m[2] ?? m[1]) {
      case 'scene_score': cur.scene = v; break;
      case 'YAVG': cur.y = v; break;
      case 'YLOW': cur.ylow = v; break;
      case 'YHIGH': cur.yhigh = v; break;
      case 'SATAVG': cur.sat = v; break;
      case 'UAVG': cur.u = v; break;
      case 'VAVG': cur.v = v; break;
    }
  }
  push();
  return out;
}

/** Luz medida, em inglês (vai para o prompt do vídeo). Função pura. */
export function lightLabel(s: FrameSample[]): string {
  if (!s.length) return '';
  const y = avg(s.map((x) => x.y)), con = avg(s.map((x) => x.yhigh - x.ylow)), sat = avg(s.map((x) => x.sat)), warm = avg(s.map((x) => x.warm));
  const key = y < 55 ? 'dark low-key lighting' : y < 95 ? 'dim moody lighting' : y < 150 ? 'balanced mid-key lighting' : 'bright high-key lighting';
  const contrast = con > 175 ? 'high contrast' : con < 110 ? 'low flat contrast' : 'medium contrast';
  const color = sat < 18 ? 'desaturated muted colors' : sat < 45 ? 'natural saturation' : 'vivid saturated colors';
  const temp = warm > 8 ? 'warm amber color temperature' : warm < -8 ? 'cool bluish color temperature' : 'neutral white balance';
  return `${key}, ${contrast}, ${color}, ${temp} (measured: luma ${Math.round(y)}, range ${Math.round(con)}, sat ${Math.round(sat)}, warmth ${Math.round(warm)})`;
}

/** Movimento medido (variação entre quadros sem contar os cortes). Função pura. */
export function motionLabel(s: FrameSample[]): string {
  const sc = s.map((x) => x.scene).filter((x) => x < 0.3);
  if (!sc.length) return '';
  const m = avg(sc);
  return m < 0.006 ? 'locked-off static camera, little movement'
    : m < 0.02 ? 'subtle movement (slow push-in, gentle handheld or small gestures)'
      : m < 0.05 ? 'moderate camera or subject movement'
        : 'fast energetic movement (handheld, quick pans or big action)';
}

/** Som medido de uma janela. Função pura. */
export function soundLabel(meanDb?: number, silencePct?: number): string {
  if (meanDb === undefined) return 'no audio track';
  const lvl = meanDb > -18 ? 'loud' : meanDb > -28 ? 'medium level' : 'quiet';
  const dens = silencePct === undefined ? '' : silencePct > 60 ? ', mostly silence/pauses' : silencePct > 25 ? ', speech with pauses' : ', continuous sound (speech, music or ambience)';
  return `${lvl} (mean ${r1(meanDb)} dB${silencePct !== undefined ? `, ${Math.round(silencePct)}% silence` : ''})${dens}`;
}

/** volumedetect + silencedetect do stderr do ffmpeg. Função pura. */
export function parseAudioStats(stderr: string, seconds: number): { meanDb?: number; maxDb?: number; silencePct?: number } {
  const mean = /mean_volume:\s*([-\d.]+) dB/.exec(stderr), max = /max_volume:\s*([-\d.]+) dB/.exec(stderr);
  const sil = [...stderr.matchAll(/silence_duration:\s*([\d.]+)/g)].reduce((a, m) => a + Number(m[1]), 0);
  /* silêncio que ainda não terminou no fim da janela */
  const starts = [...stderr.matchAll(/silence_start:\s*([\d.]+)/g)].length, ends = [...stderr.matchAll(/silence_end:/g)].length;
  const open = starts > ends ? (() => { const all = [...stderr.matchAll(/silence_start:\s*([\d.]+)/g)]; return Math.max(0, seconds - Number(all[all.length - 1]![1])); })() : 0;
  return {
    meanDb: mean ? Number(mean[1]) : undefined, maxDb: max ? Number(max[1]) : undefined,
    silencePct: mean && seconds > 0 ? Math.min(100, ((sil + open) / seconds) * 100) : undefined,
  };
}

/** Amostras de um trecho [start, start+dur). */
export const samplesIn = (a: Pick<RefAnalysis, 'samples'>, start: number, dur: number) => a.samples.filter((x) => x.t >= start - 0.01 && x.t < start + dur);

/** Luz e movimento medidos de um plano-alvo (função pura). */
export function targetLook(a: RefAnalysis | undefined, start: number, dur: number): string {
  if (!a) return '';
  const s = samplesIn(a, start, dur);
  if (!s.length) return '';
  const w = a.windows.find((x) => start >= x.start - 0.01 && start < x.end);
  return `${w ? `J${String(w.n).padStart(2, '0')} · ` : ''}luz medida: ${lightLabel(s).replace(/ \(measured:.*\)$/, '')} · movimento: ${motionLabel(s)}`;
}

async function probeVideo(ffprobe: string, file: string): Promise<{ fps?: number; width?: number; height?: number }> {
  try {
    const { stdout } = await ff.run(ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=avg_frame_rate,r_frame_rate,width,height', '-of', 'json', file]);
    const s = (JSON.parse(stdout) as { streams?: Array<{ avg_frame_rate?: string; r_frame_rate?: string; width?: number; height?: number }> }).streams?.[0];
    const rate = (x?: string) => { const [a, b] = String(x ?? '').split('/').map(Number); return a && b ? a / b : undefined; };
    const fps = rate(s?.avg_frame_rate) ?? rate(s?.r_frame_rate);
    return { fps: fps ? r2(fps) : undefined, width: s?.width, height: s?.height };
  } catch { return {}; }
}

/** Lê a análise medida (cache em reference/analysis/measure.json). */
export function readAnalysis(refFile: string | undefined): RefAnalysis | undefined {
  if (!refFile) return undefined;
  try {
    const a = JSON.parse(fs.readFileSync(path.join(analysisDir(refFile), 'measure.json'), 'utf8')) as RefAnalysis;
    return a.version === MEASURE_VERSION && a.file === refFile ? a : undefined;
  } catch { return undefined; }
}

/**
 * Mede o vídeo original por janelas de 15 s (com cache). Falha de uma janela não para as outras.
 * `cuts` = tempos dos cortes já medidos (refVideo.edit.times).
 */
export async function measureReference(o: { ffmpeg: string; ffprobe: string }, refFile: string, durationSec: number, cuts: number[], signal?: AbortSignal, log?: (l: string) => void): Promise<RefAnalysis> {
  const cached = readAnalysis(refFile);
  if (cached) return cached;
  const dir = analysisDir(refFile);
  fs.mkdirSync(dir, { recursive: true });
  const info = await probeVideo(o.ffprobe, refFile);
  /* 1) luz e movimento: 2 quadros/s numa passada */
  const meta = path.join(dir, 'samples.txt');
  fs.rmSync(meta, { force: true });
  try {
    await ff.run(o.ffmpeg, ['-hide_banner', '-nostats', '-i', refFile, '-an', '-vf',
      `fps=2,scale=320:-2,select='gte(scene,0)',signalstats,metadata=print:file='${ff.filterPath(meta)}'`, '-f', 'null', '-'], signal);
  } catch (e) { if (signal?.aborted) throw e; log?.(`⚠ análise do original: medição de luz falhou (${(e as Error).message.slice(0, 160)})`); }
  const samples = fs.existsSync(meta) ? parseFrameSamples(fs.readFileSync(meta, 'utf8')) : [];
  /* 2) por janela: folha de quadros (1/s) + áudio recortado e medido */
  const portrait = (info.height ?? 0) > (info.width ?? 0);
  const windows: WindowMeasure[] = [];
  for (const w of analysisWindows(durationSec)) {
    if (signal?.aborted) throw new Error('cancelado');
    const id = `w${String(w.n).padStart(2, '0')}`, len = r2(w.end - w.start);
    const cols = Math.ceil(len) > 15 ? 6 : 5, rows = Math.max(1, Math.ceil(Math.ceil(len) / cols));
    const sheet = path.join(dir, `${id}.jpg`), audio = path.join(dir, `${id}.mp3`);
    try {
      await ff.run(o.ffmpeg, ['-y', '-hide_banner', '-ss', w.start.toFixed(2), '-t', len.toFixed(2), '-i', refFile, '-an', '-vf',
        `fps=1,scale=${portrait ? 216 : 320}:-2,tile=${cols}x${rows}:padding=4:margin=4`, '-frames:v', '1', '-q:v', '4', sheet], signal);
    } catch (e) { if (signal?.aborted) throw e; }
    let st: ReturnType<typeof parseAudioStats> = {};
    try {
      const { stderr } = await ff.run(o.ffmpeg, ['-hide_banner', '-nostats', '-ss', w.start.toFixed(2), '-t', len.toFixed(2), '-i', refFile, '-vn',
        '-af', 'silencedetect=n=-35dB:d=0.3,volumedetect', '-f', 'null', '-'], signal);
      st = parseAudioStats(stderr, len);
      if (st.meanDb !== undefined) await ff.run(o.ffmpeg, ['-y', '-hide_banner', '-ss', w.start.toFixed(2), '-t', len.toFixed(2), '-i', refFile, '-vn', '-ac', '1', '-b:a', '64k', audio], signal);
    } catch (e) { if (signal?.aborted) throw e; }
    const s = samplesIn({ samples }, w.start, len);
    windows.push({
      ...w, sheet: fs.existsSync(sheet) ? sheet : undefined, audio: fs.existsSync(audio) ? audio : undefined,
      light: lightLabel(s), motion: motionLabel(s), sound: soundLabel(st.meanDb, st.silencePct), ...st,
      cuts: cuts.filter((t) => t >= w.start && t < w.end).map(r2),
    });
  }
  const a: RefAnalysis = { version: MEASURE_VERSION, file: refFile, ...info, durationSec: r2(durationSec), windowSec: WINDOW_SEC, windows, samples };
  fs.writeFileSync(path.join(dir, 'measure.json'), JSON.stringify(a, null, 1));
  log?.(`análise do original: ${windows.length} janela(s) de ${WINDOW_SEC} s, ${samples.length} quadros medidos${info.fps ? `, ${info.fps} fps` : ''}${info.width ? `, ${info.width}x${info.height}` : ''}`);
  return a;
}

/** Texto das medições por janela (função pura). `linesOf` devolve as falas do trecho. */
export function measuresText(a: RefAnalysis, linesOf?: (start: number, dur: number) => string, rel: (f: string) => string = (f) => f): string {
  const head = `VÍDEO ORIGINAL: ${a.durationSec} s${a.fps ? ` · ${a.fps} fps` : ''}${a.width ? ` · ${a.width}x${a.height}` : ''} · ${a.windows.length} janela(s) de ${a.windowSec} s.`;
  return [head, ...a.windows.map((w) => {
    const fala = linesOf?.(w.start, w.end - w.start);
    return `J${String(w.n).padStart(2, '0')} | ${w.start.toFixed(1)}–${w.end.toFixed(1)} s` +
      (w.sheet ? ` | folha de quadros (1/s, esquerda→direita, cima→baixo): ${rel(w.sheet)}` : '') +
      (w.audio ? ` | áudio: ${rel(w.audio)}` : '') +
      ` | cortes em: ${w.cuts.length ? w.cuts.map((x) => x.toFixed(1)).join(', ') + ' s' : 'nenhum (plano contínuo)'}` +
      (w.light ? ` | luz medida: ${w.light}` : '') + (w.motion ? ` | movimento medido: ${w.motion}` : '') + ` | som medido: ${w.sound}` +
      (linesOf ? ` | falas: ${fala ? `«${fala}»` : '(sem fala)'}` : '');
  })].join('\n');
}

/** Pedido ao harness: olhar as folhas, ouvir/ler o áudio e escrever reference/analysis.md. */
export function analysisPrompt(measures: string, outRel: string, transcriptRel?: string): string {
  return `ANÁLISE DO VÍDEO ORIGINAL (etapa do remix — só análise, NÃO escreva roteiro). Você é diretor de fotografia, diretor de cena e técnico de som.
O app dividiu o vídeo original em janelas de 15 s, tirou uma FOLHA de quadros por janela (1 quadro por segundo), recortou o áudio e mediu luz, movimento e volume. Para CADA janela: ABRA a folha de quadros (é uma imagem: olhe de verdade), use as medições como fato, leia as falas e, se a sua ferramenta conseguir, OUÇA o áudio da janela.${transcriptRel ? ` Transcrição completa: ${transcriptRel}.` : ''}

${measures}

Grave ${outRel} em Markdown. COMECE pela seção da PIADA (é o que o roteiro do remix precisa preservar), depois UMA seção por janela:
## Piada / mecanismo da história
- **Situação**: quem é quem e o que cada um quer no começo (ex.: o gato laranja faz uma tarefa chata — lavar louça).
- **Significado dos objetos e gestos**: o que cada objeto/ação SIGNIFICA para quem assiste, não só o que é (ex.: caixa de iPhone = promessa de prêmio pelo trabalho; esponja = MAIS da mesma tarefa chata).
- **Expectativa**: o que o público e o personagem esperam que aconteça.
- **Virada**: o que acontece de fato e POR QUE é engraçado/impactante — a ligação lógica entre a virada e a situação inicial (ex.: o "presente" é mais trabalho: ironia/traição).
- **Mecanismo em uma frase genérica** (sem os objetos do original), reaproveitável numa história nova (ex.: "a recompensa prometida pela tarefa chata acaba sendo mais da mesma tarefa").
- **Reação final** e o que ela expressa.
Sem piada (drama, tutorial): descreva o gancho, a virada emocional e o mecanismo do impacto do mesmo jeito.

## J01 · 0,0–15,0 s
- **Planos** (um item por plano, com o tempo de início): enquadramento (extreme close-up / close-up / medium close-up / medium shot / medium wide / wide / two-shot / over-the-shoulder / insert), ângulo (eye level, high, low, dutch), lente aparente (wide, normal, telephoto; profundidade de campo rasa ou profunda), movimento de câmera (static, handheld, push-in, pull-out, pan, tilt, tracking, whip pan) e onde cada personagem está no quadro (esquerda/centro/direita, de frente, de perfil, de costas).
- **Luz**: fonte principal e direção (window side light, overhead fluorescent, practical lamps, backlight…), dureza (hard/soft), chave (high-key/low-key), contraste, temperatura e cor dominante; se a luz muda.
- **Cor e textura**: grade/look (phone footage, TV soap opera, cinematic), saturação, grão, nitidez.
- **Ambiente**: lugar, tipo de estabelecimento, época, cenografia, objetos, hora do dia, figurantes.
- **Atuação**: emoção, gestos, olhares, ritmo das falas e reações de cada personagem.
- **Som**: voz (tom, volume, gritos, sussurros, ironia), ambiente (room tone, rua, loja…), música (tem ou não; gênero, clima, onde entra e sai), efeitos sonoros.
No fim: ## Resumo — look geral em UMA frase em inglês pronta para prompt de vídeo; luz típica; enquadramentos mais usados; ritmo (planos e duração média); som geral.
Descrições visuais e de som em INGLÊS (vão direto para o prompt do vídeo); rótulos em português. Descreva só o que está nos quadros e no áudio — não invente.`;
}
