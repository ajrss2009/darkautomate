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
/** narrada pela protagonista (partes longas): 5 a 15 s, do tamanho da fala */
export const RECAP_VOICE_MIN = 5;
export const RECAP_VOICE_MAX = 15;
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
  o: { target?: number; key?: string[]; /** narrado pela protagonista: 5–15 s */ min?: number; max?: number } = {}): RecapPlan {
  const MIN = o.min ?? RECAP_MIN_SEC, MAX = o.max ?? RECAP_MAX_SEC;
  const warnings: string[] = [];
  const prevNames = castNames(prev), curNames = new Set(castNames(current).map(norm));
  const byNorm = new Map(prevNames.map((n) => [norm(n), n]));
  const cands = (prev.scenes ?? []).map((s, i) => ({ s, i, clip: clips.get(s.id) })).filter((x): x is { s: typeof x.s; i: number; clip: Clip } => !!x.clip && x.clip.seconds >= 1.5);
  if (!cands.length) return { shots: [], total: 0, names: [], warnings: ['a parte anterior não tem clipes de vídeo prontos'] };
  const score = (x: (typeof cands)[number]) => (x.s.speaker && byNorm.has(norm(x.s.speaker)) ? 2 : 0) + (String(x.s.narration ?? '').trim() ? 1 : 0);
  const target = Math.max(MIN, Math.min(MAX, o.target ?? RECAP_TARGET_SEC));
  /* recapitulação curta (narrada): menos trechos, ~2,5 s cada */
  const k = Math.min(cands.length, cands.length >= 8 ? 5 : 4, Math.max(2, Math.round(target / 2.5)));
  const last = cands[cands.length - 1]!;
  const picked: Array<(typeof cands)[number]> = [];
  const fracs = k === 1 ? [] : Array.from({ length: k - 1 }, (_, j) => 0.12 + (0.86 - 0.12) * (j / Math.max(1, k - 2)));
  /* momentos-chave do harness (cenas válidas, sem o final, em ordem); as vagas que faltarem seguem a regra de posição */
  for (const id of o.key ?? []) {
    const x = cands.find((y) => y.s.id === id);
    if (x && x !== last && !picked.includes(x) && picked.length < k - 1) picked.push(x);
  }
  for (const f of picked.length ? fracs.slice(picked.length) : fracs) {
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
    if (total >= MIN) break;
    const c = picked.find((x) => x.s.id === s.sceneId)!.clip.seconds, more = Math.min(c - s.seconds, MIN - total);
    if (more > 0) { s.seconds += more; total += more; }
  }
  /* narrado: o tempo é o da fala (o alvo); sem narração, o teto */
  const cap = o.min !== undefined ? Math.min(MAX, target) : MAX;
  if (total > cap) { const k2 = cap / total; shots = shots.map((s) => ({ ...s, seconds: s.seconds * k2 })); total = cap; }
  if (total < MIN - 0.01) return { shots: [], total: 0, names: [], warnings: [...warnings, `clipes da parte anterior somam só ${total.toFixed(1)} s (mínimo ${MIN} s)`] };
  const names = [...new Set(shots.map((s) => s.name).filter((n): n is string => !!n))];
  for (const n of names) if (!curNames.has(norm(n))) warnings.push(`"${n}" aparece no resumo mas não está no elenco desta parte (nome trocado?)`);
  return { shots, total, names, warnings };
}

/**
 * Pedido ao harness do projeto: das cenas da parte anterior, quais (até `n`, fora a última) mais importam para entender
 * a parte nova. Vai a lista numerada (id, quem fala, fala/título) e o começo da parte nova. Função pura.
 */
export function recapPickPrompt(prev: { name: string; scenes?: Array<Pick<Scene, 'id' | 'title' | 'speaker' | 'narration'>> }, next: { name: string; idea?: string; scenes?: Array<Pick<Scene, 'title' | 'narration'>> }, n = 4, narrator?: string): string {
  const sc = prev.scenes ?? [];
  const line = (s: (typeof sc)[number]) => `${s.id} | ${s.speaker || '—'} | ${String(s.narration || s.title || '').replace(/\s+/g, ' ').trim().slice(0, 160)}`;
  const start = (next.scenes ?? []).slice(0, 6).map((s) => String(s.narration || s.title || '').replace(/\s+/g, ' ').trim()).filter(Boolean).join(' / ');
  return [
    `Você vai montar o "ANTERIORMENTE" (10–20 s) que abre "${next.name}", continuação de "${prev.name}".`,
    `Das cenas da parte anterior abaixo, escolha as ${n} que MAIS importam para quem vai assistir à parte nova entender a história: a virada principal, a revelação, o conflito central e o que prepara o começo da parte nova. A ÚLTIMA cena (${sc.at(-1)?.id ?? ''}) já entra sozinha como gancho — não a escolha.`,
    'Prefira cenas em que um personagem do elenco fala uma frase forte e curta. Não invente cenas nem nomes: use só os ids da lista.',
    start ? `COMEÇO DA PARTE NOVA: ${start.slice(0, 900)}` : next.idea ? `IDEIA DA PARTE NOVA: ${String(next.idea).slice(0, 900)}` : '',
    '',
    'CENAS DA PARTE ANTERIOR (id | quem fala | fala ou título):',
    ...sc.map(line),
    '',
    ...(narrator ? [`NARRAÇÃO: escreva também "line" = o PENSAMENTO de ${narrator} (a protagonista) em primeira pessoa, em pt-BR, de 15 a 30 palavras, resumindo com ironia ou tensão o que importa da parte anterior para entender a nova (ela narra por cima dos trechos). Sem nomes que não estejam na lista.`] : []),
    narrator ? `Responda SÓ com JSON, sem texto em volta: {"key":["sNN", ...], "line":"pensamento dela", "why":"uma frase"} — exatamente ${n} ids, em ordem da história.`
      : `Responda SÓ com JSON, sem texto em volta: {"key":["sNN", ...], "why":"uma frase"} — exatamente ${n} ids, em ordem da história.`,
  ].filter((x) => x !== '').join('\n');
}

/** Resposta do harness → ids válidos (da parte anterior, sem a última, sem repetir) e o motivo. Função pura. */
export function parseRecapPick(out: string, validIds: string[]): { key: string[]; why?: string; line?: string } {
  const m = /\{[\s\S]*"key"[\s\S]*\}/.exec(out ?? '');
  if (!m) return { key: [] };
  try {
    const j = JSON.parse(m[0]) as { key?: unknown; why?: unknown; line?: unknown };
    const valid = new Set(validIds.slice(0, -1));
    const key = [...new Set((Array.isArray(j.key) ? j.key : []).map((x) => String(x).trim()).filter((x) => valid.has(x)))];
    key.sort((a, b) => validIds.indexOf(a) - validIds.indexOf(b));
    const line = typeof j.line === 'string' && j.line.trim() ? j.line.replace(/\s+/g, ' ').trim().slice(0, 300) : undefined;
    return { key, why: typeof j.why === 'string' ? j.why.slice(0, 300) : undefined, ...(line ? { line } : {}) };
  } catch { return { key: [] }; }
}

/** out/recap-pick.json: a escolha do harness fica guardada (montar de novo não pergunta outra vez). */
export const recapPickFile = (outDir: string) => path.join(outDir, 'recap-pick.json');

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
  outDir: string; signal?: AbortSignal; /** pensamento da protagonista (já com eco): vai por cima, o som dos trechos a 12% */ voice?: string }): Promise<{ file: string; seconds: number }> {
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
  const voiced = !!o.voice && fs.existsSync(o.voice);
  await ff.run(o.ffmpeg, ['-y', ...segs.flatMap((f) => ['-i', f]), ...(voiced ? ['-i', o.voice!] : []), '-filter_complex',
    voiced ? `${graph.replace('[v][a]', '[v][ca]')};[ca]volume=0.12[b];[${segs.length}:a]aresample=48000,adelay=250|250,apad[n];[b][n]amix=inputs=2:duration=first:normalize=0[a]` : graph,
    '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', file], o.signal);
  fs.rmSync(dir, { recursive: true, force: true });
  return { file, seconds: (await ff.duration(o.ffprobe, file)) || o.plan.total };
}
