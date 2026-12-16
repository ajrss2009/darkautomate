import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Project, Scene } from '../shared/types';
import * as ff from './ffmpeg';

/*
 * RESUMO DA PARTE ANTERIOR ("Anteriormente…"): uma parte nova (➕ Parte N, `continuationOf`) abre com 10–20 s feitos
 * com os CLIPES REAIS da parte anterior — mesmos rostos, mesmas vozes, mesmas falas. Os momentos são espalhados pela
 * história e o último é sempre o final da parte anterior (o gancho que esta parte continua). Cada trecho leva o nome de
 * quem fala, tirado do elenco da parte anterior; o plano confere que todo nome mostrado é do elenco anterior e que esse
 * personagem segue com o mesmo nome no elenco desta parte. O vídeo entra no começo do final.mp4 (as legendas andam).
 */

export const RECAP_MIN_SEC = 10;
export const RECAP_MAX_SEC = 20;
const RECAP_TARGET_SEC = 16;

export interface RecapShot { sceneId: string; file: string; start: number; seconds: number; name?: string }
export interface RecapPlan { shots: RecapShot[]; total: number; names: string[]; warnings: string[] }
type Clip = { file: string; seconds: number };
type CastSource = Partial<Pick<Project, 'characters' | 'cast'>>;

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toUpperCase();

/** Nomes do elenco (biblioteca + vozes), na grafia original. */
export function castNames(p: CastSource): string[] {
  const out = new Map<string, string>();
  for (const c of p.characters ?? []) if (c?.name?.trim()) out.set(norm(c.name), c.name.trim());
  for (const c of (p.cast ?? []) as Array<{ speaker?: string }>) if (c?.speaker?.trim() && !/^narrador|narrator$/i.test(c.speaker.trim())) out.set(norm(c.speaker), c.speaker.trim());
  return [...out.values()];
}

/**
 * Escolhe os trechos do resumo (função pura). `clips`: clipe de vídeo de cada cena da parte anterior e a duração.
 * 4–5 momentos espalhados (mais perto do fim), cenas com fala de alguém do elenco primeiro, e o último é o final.
 * Total entre 10 e 20 s; sem clipes que somem 10 s, não há resumo (shots vazio + aviso).
 */
export function recapPlan(prev: CastSource & { scenes?: Array<Pick<Scene, 'id' | 'speaker' | 'narration'>> }, clips: Map<string, Clip>, current: CastSource,
  o: { target?: number } = {}): RecapPlan {
  const warnings: string[] = [];
  const prevNames = castNames(prev), curNames = new Set(castNames(current).map(norm));
  const byNorm = new Map(prevNames.map((n) => [norm(n), n]));
  const cands = (prev.scenes ?? []).map((s, i) => ({ s, i, clip: clips.get(s.id) })).filter((x): x is { s: typeof x.s; i: number; clip: Clip } => !!x.clip && x.clip.seconds >= 1.5);
  if (!cands.length) return { shots: [], total: 0, names: [], warnings: ['a parte anterior não tem clipes de vídeo prontos'] };
  const score = (x: (typeof cands)[number]) => (x.s.speaker && byNorm.has(norm(x.s.speaker)) ? 2 : 0) + (String(x.s.narration ?? '').trim() ? 1 : 0);
  const k = Math.min(cands.length, cands.length >= 8 ? 5 : 4);
  const target = Math.max(RECAP_MIN_SEC, Math.min(RECAP_MAX_SEC, o.target ?? RECAP_TARGET_SEC));
  const last = cands[cands.length - 1]!;
  const picked: Array<(typeof cands)[number]> = [];
  const fracs = k === 1 ? [] : Array.from({ length: k - 1 }, (_, j) => 0.12 + (0.86 - 0.12) * (j / Math.max(1, k - 2)));
  for (const f of fracs) {
    const at = Math.round(f * (cands.length - 1));
    const win = cands.filter((x, j) => Math.abs(j - at) <= 3 && x !== last && !picked.includes(x));
    const best = win.sort((a, b) => score(b) - score(a) || Math.abs(cands.indexOf(a) - at) - Math.abs(cands.indexOf(b) - at))[0];
    if (best) picked.push(best);
  }
  picked.sort((a, b) => a.i - b.i);
  picked.push(last);
  /* duração: o gancho fica um pouco mais longo; cada trecho cabe no clipe */
  const per = target / picked.length;
  let shots = picked.map((x, j) => {
    const want = j === picked.length - 1 ? Math.min(per * 1.3, 5) : per;
    const seconds = Math.min(x.clip.seconds, Math.max(1.5, want));
    const speaker = x.s.speaker ? byNorm.get(norm(x.s.speaker)) : undefined;
    if (x.s.speaker && !speaker && !/^narrador|narrator$/i.test(x.s.speaker)) warnings.push(`${x.s.id}: "${x.s.speaker}" não é do elenco da parte anterior — o trecho entra sem nome`);
    return { sceneId: x.s.id, file: x.clip.file, start: 0, seconds, name: speaker };
  });
  let total = shots.reduce((a, s) => a + s.seconds, 0);
  /* faltou tempo (clipes curtos): estica os trechos até o tamanho do clipe */
  for (const s of shots) {
    if (total >= RECAP_MIN_SEC) break;
    const c = picked.find((x) => x.s.id === s.sceneId)!.clip.seconds, more = Math.min(c - s.seconds, RECAP_MIN_SEC - total);
    if (more > 0) { s.seconds += more; total += more; }
  }
  if (total > RECAP_MAX_SEC) { const k2 = RECAP_MAX_SEC / total; shots = shots.map((s) => ({ ...s, seconds: s.seconds * k2 })); total = RECAP_MAX_SEC; }
  if (total < RECAP_MIN_SEC - 0.01) return { shots: [], total: 0, names: [], warnings: [...warnings, `clipes da parte anterior somam só ${total.toFixed(1)} s (mínimo ${RECAP_MIN_SEC} s)`] };
  const names = [...new Set(shots.map((s) => s.name).filter((n): n is string => !!n))];
  for (const n of names) if (!curNames.has(norm(n))) warnings.push(`"${n}" aparece no resumo mas não está no elenco desta parte (nome trocado?)`);
  return { shots, total, names, warnings };
}

const HEADER: Record<string, string> = { pt: 'ANTERIORMENTE', es: 'ANTERIORMENTE', en: 'PREVIOUSLY', fr: 'PRÉCÉDEMMENT', de: 'BISHER', it: 'IN PRECEDENZA' };
export const recapHeader = (language?: string) => HEADER[String(language ?? 'pt').slice(0, 2).toLowerCase()] ?? HEADER.pt!;
/** Título da parte anterior sem o "parte N" (vai embaixo do "ANTERIORMENTE"). */
export const recapTitle = (name: string) => name.replace(/\s*\bparte\s*\d+\s*$/i, '').trim();

export const recapInfoFile = (outDir: string) => path.join(outDir, 'recap.json');
export function readRecapInfo(outDir: string): { seconds: number; from?: string } | undefined {
  try { const j = JSON.parse(fs.readFileSync(recapInfoFile(outDir), 'utf8')); return j?.seconds > 0 ? j : undefined; } catch { return undefined; }
}

/** Clipe de vídeo de cada cena (o que a montagem da parte anterior usou), com a duração. */
export async function prevClips(ffprobe: string, prevDir: string, prev: Pick<Project, 'scenes'>): Promise<Map<string, Clip>> {
  const out = new Map<string, Clip>();
  for (const s of prev.scenes ?? []) {
    const dir = path.join(prevDir, 'scenes', s.id);
    const order = s.kind === 'code' || s.kind === 'mixed' ? ['clips/code.mp4', 'clips/clip.mp4', 'clips/motion.mp4'] : s.kind === 'motion' ? ['clips/motion.mp4', 'clips/code.mp4', 'clips/clip.mp4'] : ['clips/clip.mp4', 'clips/code.mp4', 'clips/motion.mp4'];
    const v = order.map((f) => path.join(dir, f)).find((f) => fs.existsSync(f));
    if (!v) continue;
    const d = await ff.duration(ffprobe, v);
    if (d > 0) out.set(s.id, { file: v, seconds: d });
  }
  return out;
}

/** Monta out/recap.mp4 (trechos com fade, "ANTERIORMENTE" + título no topo, nome de quem fala). */
export async function buildRecap(o: { ffmpeg: string; ffprobe: string; plan: RecapPlan; prevName: string; language?: string; w: number; h: number; fps: number;
  outDir: string; signal?: AbortSignal }): Promise<{ file: string; seconds: number }> {
  const dir = path.join(o.outDir, 'recap');
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const head = path.join(dir, 'header.txt'), sub = path.join(dir, 'title.txt');
  fs.writeFileSync(head, recapHeader(o.language)); fs.writeFileSync(sub, recapTitle(o.prevName));
  const size = Math.round(o.h * (o.h > o.w ? 0.034 : 0.05));
  const segs: string[] = [];
  for (const [j, s] of o.plan.shots.entries()) {
    const t = s.seconds, fo = Math.max(0, t - 0.3);
    const vf = [`scale=${o.w}:${o.h}:force_original_aspect_ratio=decrease,pad=${o.w}:${o.h}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=${o.fps}`,
      `fade=t=in:st=0:d=0.25,fade=t=out:st=${fo.toFixed(3)}:d=0.3`,
      `drawtext=${ff.fontArg()}textfile='${ff.filterPath(head)}':expansion=none:fontsize=${size}:fontcolor=white:borderw=3:bordercolor=black@0.6:x=(w-text_w)/2:y=${Math.round(o.h * 0.05)}`,
      `drawtext=${ff.fontArg()}textfile='${ff.filterPath(sub)}':expansion=none:fontsize=${Math.round(size * 0.55)}:fontcolor=0xF5C518:borderw=2:bordercolor=black@0.6:x=(w-text_w)/2:y=${Math.round(o.h * 0.05 + size * 1.2)}`];
    if (s.name) {
      const nf = path.join(dir, `name-${j}.txt`); fs.writeFileSync(nf, s.name.toUpperCase());
      vf.push(...ff.nameCardFilters({ file: nf }, t, o.w, o.h));
    }
    vf.push('format=yuv420p');
    const out = path.join(dir, `${String(j).padStart(2, '0')}.mp4`);
    const audio = await ff.hasAudioStream(o.ffprobe, s.file);
    await ff.run(o.ffmpeg, ['-y', '-ss', s.start.toFixed(3), '-t', t.toFixed(3), '-i', s.file, ...(audio ? [] : ['-f', 'lavfi', '-t', t.toFixed(3), '-i', 'anullsrc=r=48000:cl=stereo']),
      '-map', '0:v:0', '-map', audio ? '0:a:0' : '1:a:0', '-vf', vf.join(','),
      '-af', `aresample=48000,afade=t=in:st=0:d=0.1,afade=t=out:st=${fo.toFixed(3)}:d=0.3`, '-t', t.toFixed(3),
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-ar', '48000', '-ac', '2', '-c:a', 'aac', '-b:a', '192k', out], o.signal);
    segs.push(out);
  }
  const file = path.join(o.outDir, 'recap.mp4');
  const graph = `${segs.map((_, j) => `[${j}:v][${j}:a]`).join('')}concat=n=${segs.length}:v=1:a=1[v][a]`;
  await ff.run(o.ffmpeg, ['-y', ...segs.flatMap((f) => ['-i', f]), '-filter_complex', graph, '-map', '[v]', '-map', '[a]',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', file], o.signal);
  fs.rmSync(dir, { recursive: true, force: true });
  return { file, seconds: (await ff.duration(o.ffprobe, file)) || o.plan.total };
}
