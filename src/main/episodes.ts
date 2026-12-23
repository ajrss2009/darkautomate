/**
 * QUADRINHO EM EPISÓDIOS (skill "quadrinho-episodios"): a história é gerada UMA vez (um projeto, 9:16) e entregue como
 *  - episódios de 60 a 180 s para TikTok/Instagram/Facebook (out/episodios/episodio-N.mp4), cada um:
 *      1) GANCHO: 2,5 s do momento mais forte DESTE episódio (prévia), antes de tudo;
 *      2) RECAPITULAÇÃO (do 2º em diante): até 5 s de cenas do episódio anterior com a PROTAGONISTA narrando em
 *         pensamento (voz clonada do próprio clipe, com eco), o som das cenas baixo por baixo;
 *      3) o episódio, que termina na reviravolta;
 *      4) GANCHO DO PRÓXIMO: a prévia (2,5 s) do episódio seguinte com "CONTINUA NO EPISÓDIO N+1" — a mesma prévia
 *         que abre o próximo, então quem viu o fim reconhece o começo;
 *      5) CTA: "Quer ver a reação da <protagonista>? Comenta parte N+1 e segue para não perder" (narrado na voz
 *         dela, texto na tela) — SÓ nos episódios curtos; a compilação 16:9 não leva;
 *  - episódio acima de 180 s é dividido (splitLongParts) logo depois da cena mais intensa perto do meio;
 *  - a compilação 16:9 para o YouTube: os MESMOS clipes (o final.mp4), sem ganchos nem recapitulações entre os
 *    episódios — feita por buildSeries (series-parts.ts).
 * O plano de cenas marca "part" (episódio), "hook": true (a prévia) e "recap" (a frase da recapitulação) nas cenas.
 * As funções de escolha são puras; o ffmpeg fica em buildEpisodes.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as ff from './ffmpeg';
import type { Scene } from '../shared/types';
import { sceneIntensity } from './music-brief';
import type { PartCut } from './series-parts';

export const HOOK_SEC = 2.5;
/** recapitulação: episódio curto (até 5 s) · parte longa (5 a 15 s) */
export const RECAP_SHORT_MAX = 5;
export const RECAP_LONG_MIN = 5;
export const RECAP_LONG_MAX = 15;
/** segundos de vídeo por página da HQ (medido no Ressuscitei: 17 a 35 s, mediana ≈ 25 s) */
export const SEC_PER_PAGE = 25;

/** Vídeos prontos para assistir: os episódios da última montagem (episodios.json) e a compilação do YouTube. */
export function finishedEpisodes(outDir: string): Array<{ label: string; file: string }> {
  const list: Array<{ label: string; file: string }> = [];
  try {
    const dir = path.join(outDir, 'episodios');
    const j = JSON.parse(fs.readFileSync(path.join(dir, 'episodios.json'), 'utf8')) as { episodes?: Array<{ part: number; file: string }> };
    for (const e of j.episodes ?? []) {
      const file = path.join(dir, path.basename(e.file));
      if (fs.existsSync(file)) list.push({ label: `Episódio ${e.part}`, file });
    }
  } catch { /* projeto sem episódios */ }
  const comp = path.join(outDir, 'partes', 'compilado-youtube.mp4');
  if (fs.existsSync(comp)) list.push({ label: 'Compilação 16:9', file: comp });
  return list;
}

/** Duração total da série: TODAS as páginas viram episódios (nada de resumir a HQ). Função pura. */
export function seriesTargetSec(pages: number): number | undefined {
  return pages > 0 ? Math.max(60, Math.round(pages * SEC_PER_PAGE / 10) * 10) : undefined;
}
export const isEpisodesSkill = (p: { skillId?: string; skill?: { id?: string } }) => (p.skillId ?? p.skill?.id) === 'quadrinho-episodios';

type SceneLike = Pick<Scene, 'id'> & Partial<Scene> & { hook?: boolean; recap?: string; part?: number };
type TL = { scenes: Array<{ id: string; start: number; seconds: number }> };

const upper = (s?: string) => String(s ?? '').normalize('NFC').trim().toUpperCase();

/** Protagonista: quem mais "pensa" (planos thought) e, sem isso, quem mais fala. Função pura. */
export function protagonistOf(scenes: SceneLike[]): string | undefined {
  const think = new Map<string, number>(), talk = new Map<string, number>();
  for (const s of scenes) {
    for (const sh of s.shots ?? []) {
      const who = upper(sh.speaker);
      if (!who) continue;
      (sh.thought ? think : talk).set(who, ((sh.thought ? think : talk).get(who) ?? 0) + 1);
    }
    const sp = upper(s.speaker);
    if (sp && !(s.shots ?? []).length) talk.set(sp, (talk.get(sp) ?? 0) + 1);
  }
  const top = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  return top(think) ?? top(talk);
}

/** Cena da prévia do episódio: a marcada "hook" ou a mais intensa (nunca a última: ela é o gancho final). Função pura. */
export function hookScene(part: PartCut, scenes: SceneLike[]): string | undefined {
  const byId = new Map(scenes.map((s) => [s.id, s]));
  const ids = part.scenes.length > 1 ? part.scenes.slice(0, -1) : part.scenes;
  const marked = ids.find((id) => byId.get(id)?.hook === true);
  if (marked) return marked;
  let best: string | undefined, score = -1;
  for (const [i, id] of ids.entries()) {
    const s = byId.get(id); if (!s) continue;
    /* empate: a mais tardia (a tensão cresce para o fim), mas a 1ª cena só se não houver outra */
    const sc = sceneIntensity(s as Scene) * 10 + i * 0.01 - (i === 0 && ids.length > 1 ? 5 : 0);
    if (sc > score) { score = sc; best = id; }
  }
  return best;
}

/** Frase da recapitulação do episódio (a cena 1 do episódio leva "recap"); sem ela, nada de recapitulação. */
export function recapLine(part: PartCut, scenes: SceneLike[]): string | undefined {
  const byId = new Map(scenes.map((s) => [s.id, s]));
  for (const id of part.scenes) { const r = String(byId.get(id)?.recap ?? '').trim(); if (r) return r; }
  return undefined;
}

/** Pede a frase da recapitulação de um episódio que nasceu de uma divisão (o plano de cenas não a escreveu). Função pura. */
export function recapLinePrompt(prev: PartCut, scenes: SceneLike[], who: string | undefined, language = 'pt-BR'): string {
  const byId = new Map(scenes.map((s) => [s.id, s]));
  const rows = prev.scenes.map((id) => byId.get(id)).filter((s): s is SceneLike => !!s)
    .map((s) => `${s.id} ${s.title ?? ''}: ${(s.shots ?? []).filter((x) => x.line).map((x) => `${x.speaker ?? '?'}${x.thought ? ' (pensando)' : ''}: "${x.line}"`).join(' ')}`);
  return `Estas são as cenas do episódio anterior de uma série:\n${rows.join('\n')}\n\nEscreva UMA frase em ${language}, de 8 a 14 palavras, em que ${who ?? 'a protagonista'} recapitula em pensamento, na primeira pessoa, o que mais importa desse episódio. Só fatos das cenas acima. Responda SOMENTE com JSON: {"recap":"..."}`;
}
export function parseRecapLine(out: string): string | undefined {
  const m = [...String(out ?? '').matchAll(/"recap"\s*:\s*("(?:[^"\\]|\\.)*")/g)].pop();
  if (!m) return undefined;
  try { const s = String(JSON.parse(m[1]!)).trim(); const n = s.split(/\s+/).length; return n >= 4 && n <= 20 ? s : undefined; } catch { return undefined; }
}

/** Planos da recapitulação: as cenas mais intensas do episódio anterior, em ordem, divididas no tempo dado. Função pura. */
export function recapShots(prev: PartCut, scenes: SceneLike[], timeline: TL, seconds: number, max = 3): Array<{ id: string; start: number; seconds: number }> {
  const byId = new Map(scenes.map((s) => [s.id, s]));
  const rows = timeline.scenes.filter((t) => prev.scenes.includes(t.id));
  if (!rows.length || seconds <= 0) return [];
  const n = Math.max(1, Math.min(max, rows.length, Math.round(seconds / 1.6)));
  const picked = rows.map((r, i) => ({ r, i, sc: sceneIntensity((byId.get(r.id) ?? {}) as Scene) * 10 + i * 0.01 }))
    .sort((a, b) => b.sc - a.sc).slice(0, n).sort((a, b) => a.i - b.i);
  const each = seconds / picked.length;
  /* o miolo de cada cena (o começo costuma ser o plano de entrada) */
  return picked.map(({ r }) => ({ id: r.id, start: r.start + Math.max(0, (r.seconds - each) / 2), seconds: Math.min(each, r.seconds) }));
}

/** Duração da recapitulação: a fala + respiro, dentro dos limites do formato. Função pura. */
export function recapSeconds(voiceSec: number, kind: 'short' | 'long'): number {
  const min = kind === 'short' ? 2.5 : RECAP_LONG_MIN, max = kind === 'short' ? RECAP_SHORT_MAX : RECAP_LONG_MAX;
  return Math.max(min, Math.min(max, (voiceSec || 0) + 0.4));
}

export const EPISODE_MAX_SEC = 180;
export const EPISODE_MIN_SEC = 60;

/** Episódio acima do máximo vira 2+ episódios: cada corte numa troca de cena perto da fração ideal, logo depois da cena
 *  mais intensa (a reviravolta que segura para o próximo). Os episódios são renumerados em ordem. Função pura. */
export function splitLongParts(parts: PartCut[], scenes: SceneLike[], timeline: TL, maxSec = EPISODE_MAX_SEC, minSec = EPISODE_MIN_SEC): { parts: PartCut[]; splits: Array<{ from: number; into: number }> } {
  const byId = new Map(scenes.map((s) => [s.id, s]));
  const tl = new Map(timeline.scenes.map((t) => [t.id, t]));
  const out: PartCut[] = []; const splits: Array<{ from: number; into: number }> = [];
  for (const p of parts) {
    const rows = p.scenes.map((id) => tl.get(id)).filter((t): t is { id: string; start: number; seconds: number } => !!t);
    const dur = p.to - p.from;
    const k = Math.min(rows.length, Math.ceil(dur / maxSec));
    if (k < 2 || rows.length < 2) { out.push({ ...p, scenes: [...p.scenes] }); continue; }
    const cuts: number[] = [];
    for (let j = 1; j < k; j++) {
      const target = p.from + (dur * j) / k, win = (dur / k) * 0.3;
      const prevCut = cuts[cuts.length - 1] ?? 0;
      const prevStart = prevCut ? rows[prevCut]!.start : p.from;
      let best = -1, score = -Infinity;
      for (let i = prevCut + 1; i < rows.length; i++) {
        const b = rows[i]!.start, d = Math.abs(b - target);
        if (d > win) continue;
        /* nenhum pedaço abaixo do mínimo (se der) nem acima do máximo */
        const short = b - prevStart < minSec || p.to - b < minSec ? 20 : 0;
        const sc = sceneIntensity((byId.get(rows[i - 1]!.id) ?? {}) as Scene) * 10 - (d / win) * 10 - short;
        if (sc > score) { score = sc; best = i; }
      }
      if (best < 0) best = rows.findIndex((r, i) => i > prevCut && r.start >= target);
      if (best > 0 && best > prevCut) cuts.push(best);
    }
    const bounds = [0, ...cuts, rows.length];
    for (let b = 0; b < bounds.length - 1; b++) {
      const seg = rows.slice(bounds[b], bounds[b + 1]);
      out.push({ part: 0, from: b === 0 ? p.from : seg[0]!.start, to: b === bounds.length - 2 ? p.to : seg[seg.length - 1]!.start + seg[seg.length - 1]!.seconds, scenes: seg.map((r) => r.id) });
    }
    splits.push({ from: p.part, into: bounds.length - 1 });
  }
  out.forEach((p, i) => { p.part = i + 1; });
  return { parts: out, splits };
}

/** Trecho de referência da voz da protagonista: uma cena em que só ela fala (para clonar a voz). Função pura. */
export function voiceRefScene(scenes: SceneLike[], who: string): string | undefined {
  const W = upper(who);
  const solo = scenes.filter((s) => (s.shots ?? []).length && (s.shots ?? []).every((x) => !x.speaker || upper(x.speaker) === W) && (s.shots ?? []).some((x) => upper(x.speaker) === W));
  return (solo.find((s) => !(s.shots ?? []).some((x) => x.thought)) ?? solo[0] ?? scenes.find((s) => upper(s.speaker) === W))?.id;
}

const L: Record<string, { ep: string; next: string }> = {
  pt: { ep: 'EPISÓDIO', next: 'CONTINUA NO EPISÓDIO' }, en: { ep: 'EPISODE', next: 'TO BE CONTINUED — EPISODE' },
  es: { ep: 'EPISODIO', next: 'CONTINÚA EN EL EPISODIO' }, fr: { ep: 'ÉPISODE', next: 'SUITE DANS L’ÉPISODE' },
};
export const episodeLabels = (language?: string) => L[String(language ?? 'pt').slice(0, 2).toLowerCase()] ?? L.pt!;

/** Gênero pelo texto da descrição/voz do personagem (pt/en). Função pura. */
export function genderOf(text?: string): 'f' | 'm' | undefined {
  const t = String(text ?? '').toLowerCase();
  const f = (t.match(/\b(feminin[ao]|mulher|menina|moça|garota|senhora|rainha|princesa|woman|girl|lady|she|her|queen|princess|gown|dress|vestido)\b/g) ?? []).length;
  const m = (t.match(/\b(masculin[ao]|homem|menino|rapaz|garoto|senhor|rei|príncipe|man|boy|he|his|king|prince|beard|barba)\b/g) ?? []).length;
  return f > m ? 'f' : m > f ? 'm' : undefined;
}

/** "JÚLIA MARIA" → "Júlia Maria". Função pura. */
export const displayName = (who?: string) => String(who ?? '').trim().toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());

/** CTA DO FIM DO EPISÓDIO (só nos episódios curtos; a compilação 16:9 não leva): gancho com a protagonista + pede o
 *  comentário "parte N+1" + segue. "say" é a frase narrada; "lines" é o texto na tela (2 linhas). Função pura. */
export function episodeCta(o: { who?: string; gender?: 'f' | 'm'; next: number; language?: string }): { say: string; lines: [string, string] } {
  const name = displayName(o.who), lang = String(o.language ?? 'pt').slice(0, 2).toLowerCase();
  if (lang === 'en') {
    const q = name ? `Want to see ${name}'s reaction?` : 'Want to see what happens next?';
    return { say: `${q} Comment "part ${o.next}" and follow so you don't miss it.`, lines: [q.toUpperCase(), `COMMENT "PART ${o.next}" AND FOLLOW`] };
  }
  if (lang === 'es') {
    const q = name ? `¿Quieres ver la reacción de ${name}?` : '¿Quieres ver qué pasa ahora?';
    return { say: `${q} Comenta "parte ${o.next}" y sígueme para no perdértelo.`, lines: [q.toUpperCase(), `COMENTA "PARTE ${o.next}" Y SIGUE`] };
  }
  const art = o.gender === 'f' ? 'da' : o.gender === 'm' ? 'do' : 'de';
  const q = name ? `Quer ver a reação ${art} ${name}?` : 'Quer ver o que acontece agora?';
  return { say: `${q} Comenta "parte ${o.next}" e segue para não perder.`, lines: [q.toUpperCase(), `COMENTA "PARTE ${o.next}" E SEGUE`] };
}
/** ÁREA SEGURA DO REELS (Instagram; serve para TikTok, Kwai, Shorts e Facebook): o topo tem o cabeçalho, a direita a
 *  coluna de botões e a base a legenda do post + botões. Todo texto dos episódios fica dentro desta caixa (frações da tela). */
export const REELS_SAFE = { top: 0.14, bottom: 0.35, left: 0.06, right: 0.14 } as const;
/** Caixa segura em pixels e as expressões do drawtext (centro horizontal da caixa, não da tela). Função pura. */
export function reelsBox(W: number, H: number) {
  const x0 = Math.round(W * REELS_SAFE.left), x1 = Math.round(W * (1 - REELS_SAFE.right));
  const y0 = Math.round(H * REELS_SAFE.top), y1 = Math.round(H * (1 - REELS_SAFE.bottom));
  return { x0, x1, y0, y1, width: x1 - x0, x: `${x0}+(${x1 - x0}-text_w)/2` };
}
/** Tamanho de fonte que cabe na largura da caixa segura (~0,6 da fonte por letra). Função pura. */
export const fitFont = (text: string, base: number, width: number) => Math.round(Math.min(base, width / Math.max(1, text.length * 0.6)));
export const CTA_MIN_SEC = 2.5;
export const CTA_MAX_SEC = 6;

export interface EpisodeOpts {
  ffmpeg: string; ffprobe: string; final: string; outDir: string; parts: PartCut[]; scenes: SceneLike[]; timeline: TL;
  language?: string; offset?: number; signal?: AbortSignal; log?: (s: string) => void;
  /** narra a frase com a voz da protagonista; devolve o arquivo de áudio (ou undefined: sem recapitulação) */
  narrate?: (text: string, dest: string) => Promise<string | undefined>;
  /** CTA no fim de cada episódio (protagonista + gênero); false = sem CTA */
  cta?: { who?: string; gender?: 'f' | 'm' } | false;
}

/** Episódios verticais: gancho + recapitulação narrada + episódio. */
export async function buildEpisodes(o: EpisodeOpts): Promise<string[]> {
  const dir = path.join(o.outDir, 'episodios');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const tmp = path.join(dir, '.tmp'); fs.mkdirSync(tmp, { recursive: true });
  const r0 = await ff.run(o.ffprobe, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0:s=x', o.final], o.signal);
  const [w, h] = r0.stdout.trim().split('x').map(Number) as [number, number];
  const W = w || 1080, H = h || 1920, off = o.offset ?? 0, total = await ff.duration(o.ffprobe, o.final);
  const lab = episodeLabels(o.language);
  const f1 = Math.round(Math.min(W, H) * 0.075), f2 = Math.round(Math.min(W, H) * 0.05);
  const box = reelsBox(W, H);
  const txt = (name: string, s: string) => { const f = path.join(tmp, name); fs.writeFileSync(f, s); return ff.filterPath(f); };
  const norm = `scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30`;
  const enc = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-ar', '44100', '-ac', '2', '-b:a', '192k'];
  const cut = async (from: number, dur: number, out: string, vfExtra: string[] = [], af = 'anull') => {
    await ff.run(o.ffmpeg, ['-y', '-v', 'error', '-ss', from.toFixed(3), '-i', o.final, '-t', dur.toFixed(3), '-vf', [norm, ...vfExtra, 'format=yuv420p'].join(','), '-af', af, ...enc, out], o.signal);
    return out;
  };
  const files: string[] = [];
  for (const [i, p] of o.parts.entries()) {
    const pieces: string[] = [];
    /* 1) GANCHO: prévia do momento mais forte do episódio */
    const hid = hookScene(p, o.scenes);
    const ht = o.timeline.scenes.find((t) => t.id === hid);
    if (ht) {
      const hs = Math.min(HOOK_SEC, ht.seconds), from = ht.start + off + Math.max(0, (ht.seconds - hs) / 2);
      pieces.push(await cut(from, hs, path.join(tmp, `e${p.part}-gancho.mp4`), [], `afade=t=in:d=0.05,afade=t=out:st=${(hs - 0.15).toFixed(2)}:d=0.15`));
    }
    /* 2) RECAPITULAÇÃO narrada (do 2º episódio em diante) */
    const line = i > 0 ? recapLine(p, o.scenes) : undefined;
    if (line && o.narrate) {
      try {
        const raw = await o.narrate(line, path.join(tmp, `e${p.part}-recap-voz.mp3`));
        if (raw && fs.existsSync(raw)) {
          const voice = path.join(tmp, `e${p.part}-recap-voz.wav`);
          await ff.thoughtVoice(o.ffmpeg, raw, voice, [[0, 60]], o.signal);
          let vs = await ff.duration(o.ffprobe, voice);
          /* fala maior que o limite do episódio curto: acelera até 1,4× (nunca corta a frase no meio) */
          if (vs > RECAP_SHORT_MAX - 0.4) {
            const k = Math.min(1.4, vs / (RECAP_SHORT_MAX - 0.4)), fast = voice.replace(/\.wav$/, '.rapida.wav');
            await ff.run(o.ffmpeg, ['-y', '-v', 'error', '-i', voice, '-af', `atempo=${k.toFixed(3)}`, fast], o.signal);
            fs.renameSync(fast, voice); vs = await ff.duration(o.ffprobe, voice);
            if (vs > RECAP_SHORT_MAX - 0.2) o.log?.(`⚠ episódio ${p.part}: frase da recapitulação longa demais (${vs.toFixed(1)} s mesmo acelerada) — use 8 a 14 palavras`);
          }
          const rs = recapSeconds(vs, 'short');
          const shots = recapShots(o.parts[i - 1]!, o.scenes, o.timeline, rs);
          const bits: string[] = [];
          for (const [k, s] of shots.entries()) bits.push(await cut(s.start + off, s.seconds, path.join(tmp, `e${p.part}-r${k}.mp4`), ['eq=saturation=0.75:brightness=-0.03']));
          if (bits.length) {
            const joined = path.join(tmp, `e${p.part}-recap-img.mp4`);
            await ff.run(o.ffmpeg, ['-y', '-v', 'error', ...bits.flatMap((b) => ['-i', b]), '-filter_complex',
              `${bits.map((_, k) => `[${k}:v][${k}:a]`).join('')}concat=n=${bits.length}:v=1:a=1[v][a]`, '-map', '[v]', '-map', '[a]', ...enc, joined], o.signal);
            const rec = path.join(tmp, `e${p.part}-recap.mp4`);
            /* a voz dela por cima; o som das cenas a 12% por baixo */
            await ff.run(o.ffmpeg, ['-y', '-v', 'error', '-i', joined, '-i', voice, '-filter_complex',
              `[0:a]volume=0.12[b];[1:a]adelay=200|200,apad[n];[b][n]amix=inputs=2:duration=first:normalize=0[a]`, '-map', '0:v', '-map', '[a]', ...enc, rec], o.signal);
            pieces.push(rec);
            o.log?.(`episódio ${p.part}: recapitulação de ${rs.toFixed(1)} s narrada em pensamento — "${line.slice(0, 80)}"`);
          }
        }
      } catch (e) { if (o.signal?.aborted) throw e; o.log?.(`⚠ episódio ${p.part}: recapitulação não feita (${(e as Error).message.slice(0, 140)})`); }
    }
    /* 3) o episódio: título no começo e "continua" no fim */
    const from = p.from + off, to = i === o.parts.length - 1 ? total : p.to + off, dur = Math.max(1, to - from);
    const body = path.join(tmp, `e${p.part}-corpo.mp4`);
    pieces.push(await cut(from, dur, body, [
      `drawtext=${ff.fontArg()}textfile='${txt(`t${p.part}.txt`, `${lab.ep} ${p.part}`)}':expansion=none:fontsize=${fitFont(`${lab.ep} ${p.part}`, f1, box.width)}:fontcolor=white:borderw=4:bordercolor=black@0.7:x=${box.x}:y=${box.y0 + Math.round(H * 0.01)}:enable='lt(t,2.2)'`,
    ], `afade=t=in:d=0.1,afade=t=out:st=${Math.max(0, dur - 0.4).toFixed(2)}:d=0.4`));
    /* 4) GANCHO DO PRÓXIMO: a prévia do episódio seguinte, com "CONTINUA NO EPISÓDIO N+1" */
    const nxt = o.parts[i + 1];
    let teaser: string | undefined;
    if (nxt) {
      const nid = hookScene(nxt, o.scenes), nt = o.timeline.scenes.find((t) => t.id === nid);
      if (nt) {
        const hs = Math.min(HOOK_SEC, nt.seconds), nf = nt.start + off + Math.max(0, (nt.seconds - hs) / 2);
        pieces.push(await cut(nf, hs, path.join(tmp, `e${p.part}-proximo.mp4`), [
          `drawtext=${ff.fontArg()}textfile='${txt(`n${p.part}.txt`, `${lab.next} ${nxt.part}`)}':expansion=none:fontsize=${fitFont(`${lab.next} ${nxt.part}`, f2, box.width)}:fontcolor=0xF5C518:borderw=3:bordercolor=black@0.7:x=${box.x}:y=${box.y1}-text_h`,
        ], `afade=t=in:d=0.1,afade=t=out:st=${(hs - 0.3).toFixed(2)}:d=0.3`));
        teaser = nid;
      }
    }
    /* 5) CTA: último quadro escurecido + "Quer ver a reação da X? Comenta 'parte N+1' e segue" (narrado) */
    let ctaOk = false;
    if (o.cta !== false) {
      try {
        const c = episodeCta({ who: o.cta?.who, gender: o.cta?.gender, next: p.part + 1, language: o.language });
        const last = body, frame = path.join(tmp, `e${p.part}-cta.png`);
        await ff.run(o.ffmpeg, ['-y', '-v', 'error', '-sseof', '-0.2', '-i', last, '-frames:v', '1', '-update', '1', frame], o.signal);
        let voice: string | undefined;
        if (o.narrate) {
          try {
            const raw = await o.narrate(c.say, path.join(tmp, `e${p.part}-cta-voz.mp3`));
            if (raw && fs.existsSync(raw)) { voice = path.join(tmp, `e${p.part}-cta-voz.wav`); await ff.run(o.ffmpeg, ['-y', '-v', 'error', '-i', raw, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '44100', '-ac', '2', voice], o.signal); }
          } catch (e) { if (o.signal?.aborted) throw e; o.log?.(`⚠ episódio ${p.part}: CTA sem narração (${(e as Error).message.slice(0, 120)})`); }
        }
        const vs = voice ? await ff.duration(o.ffprobe, voice) : 0;
        const cs = Math.max(CTA_MIN_SEC, Math.min(CTA_MAX_SEC, vs + 0.6));
        const out = path.join(tmp, `e${p.part}-cta.mp4`);
        /* dentro da área segura do Reels: largura da caixa e as duas linhas no meio dela */
        const fa = fitFont(c.lines[0], Math.min(W, H) * 0.06, box.width), fb = fitFont(c.lines[1], Math.min(W, H) * 0.068, box.width);
        const ya = Math.round((box.y0 + box.y1) / 2 - fa * 1.4);
        const vf = [norm, 'eq=brightness=-0.18:saturation=0.7', 'gblur=sigma=6',
          `drawtext=${ff.fontArg()}textfile='${txt(`c${p.part}a.txt`, c.lines[0])}':expansion=none:fontsize=${fa}:fontcolor=white:borderw=4:bordercolor=black@0.8:x=${box.x}:y=${ya}`,
          `drawtext=${ff.fontArg()}textfile='${txt(`c${p.part}b.txt`, c.lines[1])}':expansion=none:fontsize=${fb}:fontcolor=0xF5C518:borderw=4:bordercolor=black@0.8:x=${box.x}:y=${ya + Math.round(fa * 1.8)}`,
          'format=yuv420p'].join(',');
        await ff.run(o.ffmpeg, ['-y', '-v', 'error', '-loop', '1', '-framerate', '30', '-t', cs.toFixed(3), '-i', frame,
          ...(voice ? ['-i', voice] : ['-f', 'lavfi', '-t', cs.toFixed(3), '-i', 'anullsrc=r=44100:cl=stereo']),
          '-vf', vf, '-af', voice ? `adelay=150|150,apad,atrim=0:${cs.toFixed(3)}` : 'anull', '-map', '0:v', '-map', '1:a', '-t', cs.toFixed(3), ...enc, out], o.signal);
        pieces.push(out); ctaOk = true;
        o.log?.(`episódio ${p.part}: CTA de ${cs.toFixed(1)} s${voice ? ' narrado' : ' (só texto)'} — "${c.say}"`);
      } catch (e) { if (o.signal?.aborted) throw e; o.log?.(`⚠ episódio ${p.part}: CTA não feito (${(e as Error).message.slice(0, 140)})`); }
    }
    const file = path.join(dir, `episodio-${p.part}.mp4`);
    if (pieces.length === 1) fs.copyFileSync(pieces[0]!, file);
    else await ff.run(o.ffmpeg, ['-y', '-v', 'error', ...pieces.flatMap((x) => ['-i', x]), '-filter_complex',
      `${pieces.map((_, k) => `[${k}:v][${k}:a]`).join('')}concat=n=${pieces.length}:v=1:a=1[v][a]`, '-map', '[v]', '-map', '[a]', ...enc, '-movflags', '+faststart', file], o.signal);
    files.push(file);
    o.log?.(`🎬 episódio ${p.part}: ${Math.round(await ff.duration(o.ffprobe, file))} s (${hid ? `prévia ${hid}` : 'sem prévia'}${line ? ' · recapitulação' : ''}${teaser ? ` · gancho do próximo ${teaser}` : ''}${ctaOk ? ' · CTA' : ''} · ${p.scenes[0]}–${p.scenes[p.scenes.length - 1]})`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.writeFileSync(path.join(dir, 'episodios.json'), JSON.stringify({ episodes: o.parts.map((p, i) => ({ ...p, file: path.basename(files[i]!), hook: hookScene(p, o.scenes), recap: i > 0 ? recapLine(p, o.scenes) : undefined })) }, null, 1));
  return files;
}
