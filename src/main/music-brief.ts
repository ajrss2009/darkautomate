/**
 * TRILHA SONORA DE VERDADE para histórias (quadrinho → vídeo, microdrama/dorama, remix): em vez de "música de fundo
 * para um vídeo" + o texto cru da ideia (que levava "use estas imagens como referência…" para o modelo de música),
 * um briefing musical montado do próprio projeto:
 *  - ESTILO: época (anos 50 → orquestra de Hollywood, piano, jazz noir), o pedido de trilha que o usuário escreveu na
 *    ideia ("piano lento e melódico"), o gênero do formato e os climas dominantes das cenas — em tags inglesas, que é o
 *    que YuE / ACE-Step entendem;
 *  - ARCO: as cenas, na ordem e com a duração de cada uma, agrupadas em seções (intro → tensão → clímax → desfecho);
 *    vira a estrutura da letra instrumental ([intro] [verse] [chorus] [bridge] [outro]) — UMA faixa coerente (mesma
 *    instrumentação e tema) que muda com a história, e não clipes de música colados.
 * Volume: com falas, a trilha fica a 2% (projeto/rota) — este módulo só decide O QUE tocar.
 */
import type { Project, Scene } from '../shared/types';
import { projectPeriod } from '../shared/period-style';
import { isStoryProject } from './story-refs';

type Intensity = 0 | 1 | 2 | 3;
interface Feel { tags: string; intensity: Intensity }

/** Clima da cena (emoção em pt-BR do roteiro, título, intenção visual) → cor musical e intensidade. */
const FEELS: Array<[RegExp, Feel]> = [
  [/choc|surpres|revela|reviravolt|flagr|descobr|shock|reveal|twist/i, { tags: 'dramatic swell, sudden stinger', intensity: 3 }],
  [/raiva|furi|[oó]dio|briga|discuss|grit|confront|amea[cç]|viol[eê]n|anger|fight|rage|hate/i, { tags: 'tense, driving low strings, pulsing', intensity: 3 }],
  [/tens|medo|suspens|perig|ass[eé]dio|nervos|fear|tense|danger|threat/i, { tags: 'suspenseful, low strings, uneasy', intensity: 2 }],
  [/trist|chor|dor|perd|solid|saudad|melanc|decep|magoa|sad|grief|lonely|heartbr/i, { tags: 'melancholic, solo piano, sparse', intensity: 1 }],
  [/amor|rom[aâ]nt|paix|carinh|beij|ternur|love|romant|tender/i, { tags: 'romantic, warm strings, tender', intensity: 1 }],
  [/alegr|feliz|divert|festa|dan[cç]|happy|joy|party|dance/i, { tags: 'light, playful, swing', intensity: 1 }],
  [/esperan|vit[oó]ri|supera|triunf|hope|triumph|victory/i, { tags: 'hopeful, uplifting, rising', intensity: 2 }],
  [/mist[eé]r|segred|sombri|mystery|secret|dark/i, { tags: 'mysterious, dark ambience', intensity: 2 }],
];
const feelOf = (s: Pick<Scene, 'emotion' | 'title' | 'visualIntent' | 'delivery' | 'music'>): Feel => {
  /* a emoção da fala manda; título/intenção visual só quando ela não diz nada ("flagra", "descobre" no título não é choque) */
  const first = [s.emotion, s.delivery].filter(Boolean).join(' ');
  const rest = [s.music !== 'N/A' ? s.music : '', s.title, s.visualIntent].filter(Boolean).join(' ');
  return FEELS.find(([re]) => re.test(first))?.[1] ?? FEELS.slice(1).find(([re]) => re.test(rest))?.[1] ?? { tags: 'restrained, subtle underscore', intensity: 1 };
};

/** Pedido de trilha escrito pelo usuário na ideia ("Trilha sonora como um piano lento e melódico.") → tags inglesas. */
const WORDS: Array<[RegExp, string]> = [
  [/piano/i, 'piano'], [/orquestr/i, 'orchestral'], [/cordas|string/i, 'strings'], [/violin/i, 'violin'], [/violonc|cello/i, 'cello'],
  [/viol[aã]o|ac[uú]stic/i, 'acoustic guitar'], [/guitarr/i, 'electric guitar'], [/sax/i, 'saxophone'], [/trompete|trumpet/i, 'muted trumpet'],
  [/jazz/i, 'jazz'], [/blues/i, 'blues'], [/bossa/i, 'bossa nova'], [/samba/i, 'samba'], [/sertanej/i, 'sertanejo'], [/eletr[oô]nic|synth/i, 'synth'],
  [/lento|devagar|slow/i, 'slow tempo'], [/r[aá]pid|agit|fast|upbeat/i, 'fast tempo'], [/mel[oó]dic|melod/i, 'melodic'],
  [/suave|calm|delicad|soft/i, 'soft'], [/[eé]pic/i, 'epic'], [/trist|melanc/i, 'melancholic'], [/rom[aâ]nt/i, 'romantic'],
  [/tens|suspens/i, 'suspenseful'], [/sombri|dark/i, 'dark'], [/noir/i, 'noir'], [/lo-?fi/i, 'lo-fi'], [/ambient/i, 'ambient'],
];
export function userMusicTags(text: string | undefined): string[] {
  /* só as frases que falam de trilha/música — o resto da ideia é instrução de produção */
  const sent = String(text ?? '').split(/(?<=[.!?\n])\s*/).filter((x) => /trilha|m[uú]sica|soundtrack|score|sonoplast|\bmusic\b/i.test(x)).join(' ');
  return sent ? WORDS.filter(([re]) => re.test(sent)).map(([, t]) => t) : [];
}

/** Paleta da época/formato: o "som" do filme. */
/** GÊNERO da história (lido da ideia, das cenas e do elenco): instrumentação no clima dela, não só "orquestral". */
const GENRES: Array<{ re: RegExp; tags: string }> = [
  { re: /feiti[cç]|magia|m[aá]gic|\balmas?\b|esp[ií]rito|ritual|necro|bruxa|\bmagos?\b|feiticeir|maldi[cç]|vampir|sorcer|spell|\bsouls?\b|ghost|witch|curse|g[oó]tic|gothic|fantasia|fantasy|receptáculo|vessel/gi,
    tags: 'gothic fantasy score, dark romantic strings, haunting choir pads, harp and celesta' },
  /* fantasia de época / nobreza (romance de transmigração, mansão, condessa, cavaleiro, império) */
  { re: /mans[aã]o|condess|duquesa|duque\b|cavaleir|imp[eé]rio|imperial|pr[ií]ncipe|princesa|nobre|nobreza|heran[cç]a|t[ií]tulo de nobreza|lorde|\blady\b|consorte|transmigr|countess|duke|knight|empire|noble|heir/gi,
    tags: 'romantic period fantasy drama, sweeping waltz strings, harpsichord, harp' },
  { re: /terror|horror|assombr|dem[oô]ni|possess|haunt|demon|monstro|monster/gi, tags: 'dark horror ambience, dissonant strings, low drones' },
  { re: /\bnaves?\b|espacia|alien|rob[oô]|futur|cyber|android|space ?ship|galax/gi, tags: 'sci-fi atmosphere, analog synths, pulsing arpeggios' },
  { re: /\blutas?\b|tiroteio|persegui|explos|batalha|\bfight|chase|battle|\bguns?\b|espada|sword/gi, tags: 'driving percussion, staccato strings, epic brass hits' },
  { re: /detetive|\bcrimes?\b|assassin|m[aá]fia|investiga|noir|detective|murder/gi, tags: 'noir crime score, brushed drums, muted trumpet, tense bass' },
  { re: /romance|apaixon|beij|namor|casamento|noiva|\blove\b|kiss|wedding/gi, tags: 'romantic piano and warm strings' },
  { re: /com[eé]dia|engra[cç]ad|piada|hil[aá]ri|funny|comedy/gi, tags: 'playful pizzicato, light woodwinds, quirky percussion' },
];
export function genreOf(p: Project): string {
  const text = [p.name, p.idea, p.videoStyle, ...(p.scenes ?? []).flatMap((s) => [s.title, s.narration, (s as { setting?: string }).setting, (s as { location?: string }).location, s.visualIntent]),
    ...(p.characters ?? []).map((c) => `${c.name} ${(c as { look?: string }).look ?? ''}`)].filter(Boolean).join(' ');
  return GENRES.map((g) => ({ g, n: (text.match(g.re) ?? []).length })).filter((x) => x.n >= 2).sort((a, b) => b.n - a.n).slice(0, 2).map((x) => x.g.tags).join(', ');
}

function paletteOf(p: Project): string {
  const per = projectPeriod(p);
  if (per?.id === 'anos50') return '1950s Hollywood film score, lush orchestral strings, piano, muted trumpet, noir jazz touches';
  if (per?.id === 'cinema-classico') return 'classic orchestral film score, strings and piano, period drama';
  const kind = `${p.skillId ?? p.skill?.id ?? ''} ${p.routeId ?? p.route?.id ?? ''}`;
  if (/remix/i.test(kind)) return 'modern cinematic score, piano, strings, subtle pulses';
  if (/quadrinho|comic/i.test(kind)) return 'cinematic film score, orchestral strings and piano';
  return 'modern cinematic drama score, piano, strings, soft synth pads, subtle pulses';
}

export interface MusicSection { label: string; from: number; to: number; tags: string; intensity: Intensity; scenes: string[] }
export interface MusicBrief { style: string; lyrics: string; sections: MusicSection[] }

/** A trilha deste projeto deve seguir as cenas? (histórias e remix com cenas planejadas) */
export function wantsScore(p: Project): boolean {
  return (isStoryProject(p) || /remix/i.test(`${p.skillId ?? p.skill?.id ?? ''} ${p.routeId ?? p.route?.id ?? ''}`)) && (p.scenes?.length ?? 0) > 0;
}

/**
 * Briefing musical do projeto: estilo (≤ 600 caracteres) e estrutura instrumental por seções do arco.
 * Cenas vizinhas com o mesmo clima viram uma seção; no máximo 6 seções (YuE/ACE seguem estruturas curtas).
 */
export function musicBrief(p: Project, totalSec?: number): MusicBrief {
  const scenes = (p.scenes ?? []).filter((s) => s.kind !== 'image' || s.durationSec);
  let t = 0;
  const timed = scenes.map((s) => { const d = Math.max(1, Number(s.durationSec) || 6); const r = { s, from: t, to: t + d, feel: feelOf(s) }; t += d; return r; });
  const total = totalSec && totalSec > 0 ? totalSec : t;
  /* seções: junta cenas seguidas com o mesmo clima */
  let secs: MusicSection[] = [];
  for (const x of timed) {
    const last = secs[secs.length - 1];
    if (last && last.tags === x.feel.tags) { last.to = x.to; last.scenes.push(x.s.id); }
    else secs.push({ label: '', from: x.from, to: x.to, tags: x.feel.tags, intensity: x.feel.intensity, scenes: [x.s.id] });
  }
  /* muitas seções: funde a mais curta com a vizinha de clima mais parecido até sobrarem 6 */
  while (secs.length > 6) {
    let i = 0; for (let k = 1; k < secs.length; k++) if (secs[k]!.to - secs[k]!.from < secs[i]!.to - secs[i]!.from) i = k;
    const j = i === 0 ? 1 : i === secs.length - 1 ? i - 1 : Math.abs(secs[i - 1]!.intensity - secs[i]!.intensity) <= Math.abs(secs[i + 1]!.intensity - secs[i]!.intensity) ? i - 1 : i + 1;
    const [a, b] = i < j ? [secs[i]!, secs[j]!] : [secs[j]!, secs[i]!];
    const keep = a.intensity >= b.intensity ? a : b;
    secs.splice(Math.min(i, j), 2, { ...keep, from: a.from, to: b.to, scenes: [...a.scenes, ...b.scenes] });
    /* a fusão pode deixar vizinhas iguais: junta */
    secs = secs.reduce<MusicSection[]>((acc, s) => { const l = acc[acc.length - 1]; if (l && l.tags === s.tags) { l.to = s.to; l.scenes.push(...s.scenes); } else acc.push(s); return acc; }, []);
  }
  /* rótulos de estrutura: começo = intro, fim = outro, o trecho mais intenso do MEIO (o último, se empatar: o clímax
     costuma vir tarde) = chorus; antes dele verse, depois bridge */
  let peak = -1;
  for (let i = 1; i < secs.length - 1; i++) if (peak < 0 || secs[i]!.intensity >= secs[peak]!.intensity) peak = i;
  secs = secs.map((s, i) => ({
    ...s,
    label: secs.length === 1 ? 'verse' : i === 0 ? 'intro' : i === secs.length - 1 ? 'outro' : i === peak ? 'chorus' : i > peak ? 'bridge' : 'verse',
  }));
  if (total > t && secs.length) secs[secs.length - 1]!.to = total;
  const moods = [...new Set(secs.map((s) => s.tags.split(',')[0]!.trim()))].slice(0, 4);
  const user = userMusicTags(p.idea);
  const style = [
    'instrumental film soundtrack, no vocals',
    user.length ? user.join(', ') : '',
    genreOf(p),
    paletteOf(p),
    moods.join(', '),
    'one recurring main theme, sparse arrangement that leaves room for dialogue',
  ].filter(Boolean).join(', ').split(/\s*,\s*/).filter((x, i, a) => x && a.indexOf(x) === i).join(', ').replace(/\s+/g, ' ').slice(0, 600);
  const lyrics = secs.map((s) => `[${s.label}]\n[instrumental]`).join('\n\n');
  return { style, lyrics, sections: secs };
}

/** Linha de log do arco (mostra no painel o que a trilha vai fazer em cada trecho). */
export function briefLog(b: MusicBrief): string {
  const mmss = (x: number) => `${Math.floor(x / 60)}:${String(Math.round(x % 60)).padStart(2, '0')}`;
  return b.sections.map((s) => `${mmss(s.from)}–${mmss(s.to)} ${s.label} (${s.tags.split(',')[0]})`).join(' · ');
}

/** Palavras do briefing para escolher na biblioteca de músicas pelo nome do arquivo (em vez de sorteio). */
export function briefKeywords(b: MusicBrief): string[] {
  return [...new Set(b.style.toLowerCase().split(/[^a-z0-9-]+/).filter((w) => w.length > 3 && !['instrumental', 'film', 'soundtrack', 'vocals', 'arrangement', 'leaves', 'room', 'dialogue', 'recurring', 'main', 'theme', 'sparse', 'touches', 'that', 'with', 'tempo'].includes(w)))];
}

/** Intensidade da cena (0–3) pelo clima da fala/título — a mesma régua do briefing. */
export const sceneIntensity = (s: Scene): Intensity => feelOf(s).intensity;

/** Ganho da trilha por intensidade: calma baixa, confronto/revelação sobe. */
const GAIN: Record<Intensity, number> = { 0: 0.55, 1: 0.75, 2: 1.1, 3: 1.6 };

/**
 * TRILHA REATIVA: a trilha gerada segue o arco em seções, mas entrava no vídeo com volume fixo — a briga e a conversa
 * calma soavam iguais. Aqui o volume acompanha a intensidade de cada cena na timeline REAL da montagem (início e duração
 * de cada cena): rampa de 1,5 s entre climas, 0,4 s quando entra uma revelação/choque (stinger). O ducking sob a fala
 * continua por cima. Devolve a expressão do filtro `volume` (t em segundos) ou undefined se a trilha ficaria plana.
 * Função pura.
 */
export function scoreEnvelope(p: Pick<Project, 'scenes'>, timeline: { scenes: Array<{ id: string; start: number; seconds: number }> }): { expr: string; changes: number; peaks: number } | undefined {
  const byId = new Map((p.scenes ?? []).map((s) => [s.id, s]));
  const segs: Array<{ at: number; g: number; i: Intensity }> = [];
  for (const t of timeline.scenes) {
    const s = byId.get(t.id); if (!s) continue;
    const i = sceneIntensity(s);
    if (!segs.length || segs[segs.length - 1]!.i !== i) segs.push({ at: Math.max(0, t.start), g: GAIN[i], i });
  }
  if (segs.length < 2) return undefined;
  const f = (x: number) => String(Math.round(x * 1000) / 1000);
  let expr = f(segs[0]!.g);
  for (let k = 1; k < segs.length; k++) {
    const d = segs[k]!.g - segs[k - 1]!.g;
    const ramp = segs[k]!.i === 3 ? 0.4 : 1.5;
    expr += `${d >= 0 ? '+' : '-'}${f(Math.abs(d))}*clip((t-${f(segs[k]!.at - ramp / 2)})/${f(ramp)},0,1)`;
  }
  return { expr, changes: segs.length - 1, peaks: segs.filter((x) => x.i === 3).length };
}
