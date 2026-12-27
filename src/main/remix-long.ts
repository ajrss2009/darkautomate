/**
 * Remix de vídeos curtos e LONGOS (10–30 min): o próprio app calcula os PLANOS-ALVO a partir dos cortes medidos
 * (planos < 2 s juntam com o vizinho; planos > 10 s viram partes iguais ≤ 10 s, o limite do clipe do H3), junta a
 * cada plano as falas da transcrição com tempos e um quadro do original, e divide o vídeo em BLOCOS de ~2,5 min para
 * o plano de cenas (o harness escreve um bloco por vez, com a transcrição completa daquele trecho).
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Project, RefEditRhythm } from '../shared/types';
import * as ff from './ffmpeg';
import { attachmentPath, transcriptsDir } from './attachments';
import { type RefAnalysis, targetLook } from './remix-analysis';

export interface RemixTarget { n: number; start: number; dur: number }
export interface TWord { w: string; start: number; end: number }

const r2 = (x: number) => Math.round(x * 100) / 100;

/** Planos-alvo a partir da medição (função pura). */
/**
 * Ritmo do remix com DURAÇÃO ESCOLHIDA (remixDurationSec, ex.: 12 min de um original de 14): os planos do original
 * encolhem/crescem na mesma proporção — mesmo número de planos, mesma ordem de cortes. 1 = duração do original. Função pura.
 */
export function remixPace(p: { remixDurationSec?: number; refVideo?: { durationSec?: number } }): number {
  const want = Number(p.remixDurationSec), ref = Number(p.refVideo?.durationSec);
  return want > 0 && ref > 0 ? Math.max(0.5, Math.min(1.5, want / ref)) : 1;
}
export function remixTargets(edit: RefEditRhythm | undefined, durationSec: number, minSec = 2, maxSec = 10): RemixTarget[] {
  const total = Number(durationSec) || 0;
  if (!(total > 0)) return [];
  const times = (edit?.times ?? []).filter((t) => t > 0 && t < total);
  const edges = [0, ...times, total];
  let segs = edges.slice(1).map((t, i) => ({ start: edges[i]!, dur: t - edges[i]! })).filter((s) => s.dur > 0.01);
  /* curtos: junta com o próximo (o último junta com o anterior) até passar do mínimo */
  const merged: Array<{ start: number; dur: number }> = [];
  for (const s of segs) {
    const last = merged[merged.length - 1];
    if (last && last.dur < minSec) last.dur += s.dur;
    else merged.push({ ...s });
  }
  if (merged.length > 1 && merged[merged.length - 1]!.dur < minSec) { const z = merged.pop()!; merged[merged.length - 1]!.dur += z.dur; }
  /* longos: partes iguais ≤ maxSec */
  segs = [];
  for (const s of merged) {
    const k = Math.max(1, Math.ceil(s.dur / maxSec - 1e-9));
    for (let j = 0; j < k; j++) segs.push({ start: s.start + (s.dur / k) * j, dur: s.dur / k });
  }
  return segs.map((s, i) => ({ n: i + 1, start: r2(s.start), dur: r2(s.dur) }));
}

/** Palavras com tempos da transcrição do vídeo original (anexo de referência). */
export function remixWords(p: Pick<Project, 'attachments'>, projectDir: string): { words: TWord[]; txt?: string } {
  const vids = (p.attachments ?? []).filter((a) => a.kind === 'video' && fs.existsSync(attachmentPath(projectDir, a)));
  for (const a of vids) {
    const base = path.basename(a.file).replace(/\.[^.]+$/, '');
    const f = path.join(transcriptsDir(projectDir), `${base}.words.json`);
    try {
      const j = JSON.parse(fs.readFileSync(f, 'utf8')) as { words?: TWord[] };
      if (j.words?.length) return { words: j.words, txt: path.join(transcriptsDir(projectDir), `${base}.txt`) };
    } catch { /* sem transcrição deste anexo */ }
  }
  return { words: [] };
}

/** Agrupa as palavras em FALAS (pausa > 0,7 s ou fim de frase); a fala inteira fica no plano onde começa (função pura). */
export function utterances(words: TWord[]): Array<{ start: number; text: string }> {
  const out: Array<{ start: number; text: string; end: number }> = [];
  for (const w of words) {
    const last = out[out.length - 1];
    if (last && w.start - last.end < 0.7 && !/[.?!…]$/.test(last.text)) { last.text += ` ${w.w}`; last.end = w.end; }
    else out.push({ start: w.start, text: w.w, end: w.end });
  }
  return out.map(({ start, text }) => ({ start, text: text.trim() }));
}

/** Falas que COMEÇAM dentro do plano, inteiras (função pura). */
export function linesIn(words: TWord[], start: number, dur: number): string {
  const end = start + dur;
  return utterances(words).filter((u) => u.start >= start - 0.05 && u.start < end - 0.05).map((u) => u.text).join(' ').trim();
}

/** Um quadro do meio de cada plano-alvo (reference/targets/pNNN.jpg), com cache. */
export async function targetFrames(ffmpeg: string, refFile: string, targets: RemixTarget[], signal?: AbortSignal): Promise<string[]> {
  const dir = path.join(path.dirname(refFile), 'targets');
  fs.mkdirSync(dir, { recursive: true });
  const out: string[] = [];
  for (const t of targets) {
    const f = path.join(dir, `p${String(t.n).padStart(3, '0')}.jpg`);
    if (!fs.existsSync(f)) {
      try { await ff.run(ffmpeg, ['-y', '-ss', (t.start + t.dur / 2).toFixed(2), '-i', refFile, '-frames:v', '1', '-vf', 'scale=480:-2', '-q:v', '4', f], signal); } catch { /* segue sem o quadro */ }
    }
    out.push(fs.existsSync(f) ? f : '');
  }
  return out;
}

/** Blocos de planos consecutivos de ~blockSec segundos (função pura). */
export function remixBlocks(targets: RemixTarget[], blockSec = 150): RemixTarget[][] {
  const blocks: RemixTarget[][] = [];
  let cur: RemixTarget[] = []; let acc = 0;
  for (const t of targets) {
    if (cur.length && acc + t.dur > blockSec) { blocks.push(cur); cur = []; acc = 0; }
    cur.push(t); acc += t.dur;
  }
  if (cur.length) blocks.push(cur);
  return blocks;
}

/**
 * MAPA DE PLANOS: os cortes do original que caem DENTRO de um plano-alvo (planos < 2 s foram juntados num alvo, mas o clipe
 * do H3 faz até 5 planos — reels e microdramas cortam a cada 1–2 s e a junção apagava esse ritmo). t = segundos desde o
 * início da cena. Acima de maxShots, junta o par vizinho mais curto. Função pura.
 */
export interface InnerShot { t: number; dur: number }
export function innerShots(edit: RefEditRhythm | undefined, target: Pick<RemixTarget, 'start' | 'dur'>, maxShots = 5, minShot = 0.6): InnerShot[] {
  const end = target.start + target.dur;
  const cuts = (edit?.times ?? []).filter((x) => x > target.start + 0.15 && x < end - 0.15).sort((p, q) => p - q);
  const edges = [target.start, ...cuts, end];
  const segs = edges.slice(1).map((x, i) => ({ t: edges[i]! - target.start, dur: x - edges[i]! }));
  /* "cortes" de 0,3 s são flash, movimento rápido ou fusão que o detector contou como corte: juntam com o vizinho */
  for (let i = 0; i < segs.length && segs.length > 1;) {
    if (segs[i]!.dur >= minShot) { i++; continue; }
    if (i > 0) { segs[i - 1]!.dur += segs[i]!.dur; segs.splice(i, 1); } else { segs[1]!.t = segs[0]!.t; segs[1]!.dur += segs[0]!.dur; segs.splice(0, 1); }
  }
  while (segs.length > Math.max(1, maxShots)) {
    let k = 0; let best = Infinity;
    for (let i = 0; i < segs.length - 1; i++) { const d = segs[i]!.dur + segs[i + 1]!.dur; if (d < best) { best = d; k = i; } }
    segs.splice(k, 2, { t: segs[k]!.t, dur: segs[k]!.dur + segs[k + 1]!.dur });
  }
  return segs.map((x) => ({ t: r2(x.t), dur: r2(x.dur) }));
}

/** Um quadro do MEIO de cada plano interno (p012-1.jpg, p012-2.jpg…): enquadramento, luz e posição de cada plano do original. */
export async function innerFrames(ffmpeg: string, refFile: string, target: RemixTarget, inner: InnerShot[], signal?: AbortSignal): Promise<string[]> {
  if (inner.length < 2) return [];
  const dir = path.join(path.dirname(refFile), 'targets');
  fs.mkdirSync(dir, { recursive: true });
  const out: string[] = [];
  for (const [i, sh] of inner.entries()) {
    const f = path.join(dir, `p${String(target.n).padStart(3, '0')}-${i + 1}.jpg`);
    if (!fs.existsSync(f)) {
      try { await ff.run(ffmpeg, ['-y', '-ss', (target.start + sh.t + sh.dur / 2).toFixed(2), '-i', refFile, '-frames:v', '1', '-vf', 'scale=480:-2', '-q:v', '4', f], signal); } catch { /* segue sem o quadro */ }
    }
    out.push(fs.existsSync(f) ? f : '');
  }
  return out;
}

/**
 * Confere o plano de cenas contra o MAPA DE PLANOS e corrige o que dá para corrigir sem modelo: durationSec = o do alvo
 * (× ritmo escolhido) e, com o mesmo número de planos, cada shots[].t no instante do corte do original. Número de planos
 * diferente ou plano sem enquadramento vira problema para o modelo corrigir. Função pura.
 */
export function snapToShotMap(scenes: Array<Record<string, unknown>>, targets: RemixTarget[], edit: RefEditRhythm | undefined, pace = 1): { scenes: Array<Record<string, unknown>>; issues: string[]; snapped: number } {
  const issues: string[] = [];
  let snapped = 0;
  const out = scenes.map((sc, i) => {
    const tg = targets[i];
    if (!tg) return sc;
    const inner = innerShots(edit, tg);
    const shots = Array.isArray(sc['shots']) ? (sc['shots'] as Array<Record<string, unknown>>).map((x) => ({ ...x })) : undefined;
    const id = String(sc['id'] ?? `cena ${i + 1}`);
    if (shots && shots.length) {
      if (shots.length === inner.length) {
        shots.forEach((x, k) => { const want = r2(inner[k]!.t * pace); if (Math.abs(Number(x['t'] ?? -1) - want) > 0.05) { x['t'] = want; snapped++; } });
      } else if (inner.length > 1 || shots.length > 2) {
        issues.push(`${id}: ${shots.length} plano(s), mas o original tem ${inner.length} nesse trecho (cortes em ${inner.map((x) => (x.t * pace).toFixed(1)).join(' · ')} s) — um shot por plano do original, com o mesmo enquadramento`);
      }
      const noFr = shots.filter((x) => !String(x['framing'] ?? '').trim()).length;
      if (noFr) issues.push(`${id}: ${noFr} plano(s) sem "framing" — copie o enquadramento do quadro do original`);
    }
    return { ...sc, durationSec: r2(tg.dur * pace), ...(shots ? { shots } : {}) };
  });
  return { scenes: out, issues: issues.slice(0, 8), snapped };
}

/** Texto dos planos-alvo para o plano de cenas (função pura). */
export function targetsText(targets: RemixTarget[], words: TWord[], frames: string[], analysis?: RefAnalysis, inner?: Map<number, { shots: InnerShot[]; frames: string[] }>): string {
  return targets.map((t) => {
    const iv = inner?.get(t.n);
    const map = iv && iv.shots.length > 1 ? ` | PLANOS DO ORIGINAL nesta cena (um shot para cada, shots[].t = início): ${iv.shots.map((x, k) => `${x.t.toFixed(2)} s por ${x.dur.toFixed(2)} s${iv.frames[k] ? ` (quadro ${iv.frames[k]})` : ''}`).join(' · ')}` : '';
    const fala = linesIn(words, t.start, t.dur);
    const fr = frames[t.n - 1];
    const look = targetLook(analysis, t.start, t.dur);
    return `P${String(t.n).padStart(3, '0')} | ${t.start.toFixed(2)}–${(t.start + t.dur).toFixed(2)} s | durationSec ${t.dur.toFixed(2)}${fr ? ` | quadro do original: ${fr}` : ''}${look ? ` | ${look}` : ''}${map} | falas no trecho: ${fala ? `«${fala}»` : '(sem fala)'}`;
  }).join('\n');
}

/** Remix longo = plano de cenas em blocos. */
export const REMIX_SINGLE_PASS_MAX = 30;

/** Quem o ORIGINAL mostra em cada plano (lido dos quadros pNNN-k.jpg), já com o nome do elenco do remix. */
export interface OnScreenRow { scene: string; shot: number; original?: string; expect: string[] }

const normName = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();
const namesIn = (text: string, cast: string[]) => {
  const t = normName(text);
  return cast.filter((n) => new RegExp(`(^|[^\\p{L}])${normName(n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\p{L}]|$)`, 'u').test(t));
};

/** Confere quem está em quadro em cada shot contra o original (função pura): no remix do Natal, o close do homem
 *  ("Medicine?") virou close da HELENA porque a fala nova era dela — o plano punha QUEM FALA em quadro, não quem o
 *  original mostra. Devolve um problema por shot com pessoa a mais ou a menos. */
export function onScreenIssues(scenes: Array<Record<string, unknown>>, rows: OnScreenRow[], cast: string[]): string[] {
  const out: string[] = [];
  const castN = new Set(cast.map(normName));
  for (const r of rows) {
    const sc = scenes.find((s) => s['id'] === r.scene);
    const shot = (sc?.['shots'] as Array<Record<string, unknown>> | undefined)?.[r.shot - 1];
    if (!shot) continue;
    const seen = namesIn(String(shot['action'] ?? ''), cast).map(normName);
    const expect = (r.expect ?? []).map(normName).filter((n) => castN.has(n));
    const missing = expect.filter((e) => !seen.includes(e)), extra = seen.filter((s) => !expect.includes(s));
    if (!missing.length && !extra.length) continue;
    out.push(`${r.scene} plano ${r.shot}: no original está em quadro ${r.original ? `"${r.original}" → ` : ''}${expect.join(' e ') || 'ninguém do elenco'}, mas o plano mostra ${seen.join(' e ') || 'ninguém do elenco'}`);
  }
  return out;
}

/** Fala de quem NÃO está em quadro vira voz em off sobre a imagem de quem escuta (função pura, no lugar).
 *  Shot cujo action nomeia outro personagem do elenco e não quem fala → offscreen: true. Devolve quantos mudaram. */
export function offscreenSpeakers(scenes: Array<Record<string, unknown>>, cast: string[]): number {
  let n = 0;
  for (const sc of scenes) for (const shot of (sc['shots'] as Array<Record<string, unknown>> | undefined) ?? []) {
    const sp = typeof shot['speaker'] === 'string' ? normName(shot['speaker']) : '';
    if (!sp || shot['offscreen'] === true || !cast.map(normName).includes(sp)) continue;
    const seen = namesIn(String(shot['action'] ?? ''), cast).map(normName);
    if (seen.length && !seen.includes(sp)) { shot['offscreen'] = true; n++; }
  }
  return n;
}

/** Para cada plano-alvo: true se o FIM dele não é um corte do original (o próximo continua o mesmo plano). Função pura. */
export function continuousJoins(edit: RefEditRhythm | undefined, durationSec: number): boolean[] {
  const t = remixTargets(edit, durationSec);
  const cuts = (edit?.times ?? []);
  return t.map((x, i) => i < t.length - 1 && !cuts.some((c) => Math.abs(c - (x.start + x.dur)) < 0.15));
}
