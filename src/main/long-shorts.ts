/*
 * VÍDEO LONGO 16:9 → SHORTS 9:16 (skill "shorts-de-video-longo"): o usuário diz QUANTOS shorts quer; o app transcreve o
 * vídeo, escolhe os N momentos de maior impacto (10–30 s, frase completa, gancho no começo), reenquadra seguindo o
 * rosto e queima a legenda grande. Funções puras aqui (frases, escolha, câmera, legenda); o executor faz ffmpeg/IA.
 */
export interface Word { w: string; start: number; end: number }
export interface Sentence { start: number; end: number; text: string }
export interface Moment { start: number; end: number; title?: string; hook?: string; why?: string; score?: number }

export const SHORT_MIN = 10, SHORT_MAX = 30;

/** Agrupa as palavras em frases (pontuação final ou pausa de 0,7 s; frases com mais de 12 s são quebradas). */
export function sentencesOf(words: Word[]): Sentence[] {
  const out: Sentence[] = [];
  let cur: Word[] = [];
  const flush = () => { if (cur.length) out.push({ start: cur[0]!.start, end: cur[cur.length - 1]!.end, text: cur.map((x) => x.w.trim()).join(' ').replace(/\s+([,.!?;:])/g, '$1') }); cur = []; };
  for (let i = 0; i < words.length; i++) {
    const w = words[i]!;
    if (cur.length && (w.start - cur[cur.length - 1]!.end > 0.7 || w.end - cur[0]!.start > 12)) flush();
    cur.push(w);
    if (/[.!?…]["')\]]?$/.test(w.w.trim())) flush();
  }
  flush();
  return out;
}

const mmss = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;

/** Prompt de escolha dos momentos (a transcrição vai com tempos; a IA devolve JSON). */
export function momentsPrompt(sentences: Sentence[], n: number, o: { language?: string; title?: string; note?: string } = {}): string {
  const lines = sentences.map((s) => `[${mmss(s.start)}–${mmss(s.end)}] ${s.text}`);
  let body = lines.join('\n');
  if (body.length > 60_000) body = lines.filter((_, i) => i % Math.ceil(body.length / 60_000) === 0).join('\n');
  return [
    `Você é editor de cortes virais. Do vídeo longo abaixo${o.title ? ` ("${o.title}")` : ''}, escolha EXATAMENTE ${n} momento(s) para SHORTS verticais que tragam público para o canal.`,
    `Cada momento: entre ${SHORT_MIN} e ${SHORT_MAX} s; começa numa frase que PRENDE sozinha (afirmação forte, pergunta, revelação, número, conflito, humor) e termina numa frase completa (nunca no meio de uma ideia); faz sentido sem o resto do vídeo; sem sobreposição entre momentos.`,
    'Prefira: opinião polêmica, história pessoal com virada, dado surpreendente, dica prática concreta, emoção forte, piada que fecha. Evite: introdução, agradecimentos, "se inscreva", trechos que dependem de contexto.',
    o.note ? `Pedido do usuário: ${o.note}` : '',
    `Responda SÓ com JSON: {"moments":[{"start":segundos,"end":segundos,"title":"título do short em até 60 caracteres, no idioma ${o.language ?? 'pt-BR'}","hook":"frase de gancho em até 6 palavras","why":"por que prende","score":1-10}]} — ordenados do mais forte para o mais fraco.`,
    '', 'TRANSCRIÇÃO (início–fim em minutos:segundos):', body,
  ].filter(Boolean).join('\n');
}

const toSec = (v: unknown): number => {
  if (typeof v === 'number') return v;
  const m = /^(?:(\d+):)?(\d+):(\d+(?:\.\d+)?)$/.exec(String(v ?? '').trim());
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) : Number(v);
};

/**
 * Ajusta os momentos da IA à fala real: começo no início de uma frase, fim no fim de uma frase, entre 10 e 30 s,
 * sem sobreposição, dentro do vídeo; completa com a escolha automática se faltar. Função pura.
 */
export function normalizeMoments(raw: unknown, sentences: Sentence[], n: number, duration: number): Moment[] {
  const list = (Array.isArray(raw) ? raw : Array.isArray((raw as { moments?: unknown })?.moments) ? (raw as { moments: unknown[] }).moments : []) as Array<Record<string, unknown>>;
  const out: Moment[] = [];
  const overlaps = (m: Moment) => out.some((x) => m.start < x.end - 0.5 && m.end > x.start + 0.5);
  const snap = (start: number, end: number): Moment | undefined => {
    if (!sentences.length) {
      const s = Math.max(0, Math.min(start, duration - SHORT_MIN));
      return { start: s, end: Math.min(duration, s + Math.max(SHORT_MIN, Math.min(SHORT_MAX, end - start))) };
    }
    const first = sentences.reduce((b, s) => (Math.abs(s.start - start) < Math.abs(b.start - start) ? s : b), sentences[0]!);
    const i0 = sentences.indexOf(first);
    let i1 = i0;
    while (i1 + 1 < sentences.length && sentences[i1 + 1]!.end - first.start <= SHORT_MAX && (sentences[i1]!.end < end - 0.3 || sentences[i1]!.end - first.start < SHORT_MIN)) i1++;
    let e = sentences[i1]!.end;
    if (e - first.start < SHORT_MIN) e = Math.min(duration, first.start + SHORT_MIN);
    if (e - first.start > SHORT_MAX) e = first.start + SHORT_MAX;
    return { start: Math.max(0, first.start - 0.15), end: Math.min(duration || e + 0.3, e + 0.3) };
  };
  for (const r of list) {
    if (out.length >= n) break;
    const s = toSec(r['start']), e = toSec(r['end']);
    if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s) continue;
    const m = snap(s, e);
    if (!m || overlaps(m)) continue;
    out.push({ ...m, title: typeof r['title'] === 'string' ? r['title'].slice(0, 80) : undefined, hook: typeof r['hook'] === 'string' ? r['hook'].slice(0, 60) : undefined,
      why: typeof r['why'] === 'string' ? r['why'].slice(0, 200) : undefined, score: Number(r['score']) || undefined });
  }
  if (out.length < n) for (const m of fallbackMoments(sentences, n * 3, duration)) { if (out.length >= n) break; if (!overlaps(m)) out.push(m); }
  return out.slice(0, n);
}

/** Sem IA: janelas de frases completas com mais "energia" (pergunta, exclamação, números, fala densa). Função pura. */
export function fallbackMoments(sentences: Sentence[], n: number, duration: number): Moment[] {
  const cands: Moment[] = [];
  for (let i = 0; i < sentences.length; i++) {
    let j = i;
    while (j + 1 < sentences.length && sentences[j + 1]!.end - sentences[i]!.start <= SHORT_MAX && sentences[j]!.end - sentences[i]!.start < 20) j++;
    const start = sentences[i]!.start, end = sentences[j]!.end;
    if (end - start < SHORT_MIN) continue;
    const text = sentences.slice(i, j + 1).map((s) => s.text).join(' ');
    const words = text.split(/\s+/).length;
    const score = words / (end - start) + 2 * (text.match(/[?!]/g)?.length ?? 0) + (text.match(/\d/g)?.length ?? 0) * 0.3 + (/^(e se|imagina|sabe|o segredo|ningu[eé]m|nunca|por que|why|what if|nobody|never)/i.test(sentences[i]!.text) ? 3 : 0);
    cands.push({ start: Math.max(0, start - 0.15), end: Math.min(duration || end + 0.3, end + 0.3), score, hook: sentences[i]!.text.split(/\s+/).slice(0, 6).join(' ') });
  }
  cands.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const out: Moment[] = [];
  for (const m of cands) { if (out.length >= n) break; if (!out.some((x) => m.start < x.end && m.end > x.start)) out.push(m); }
  if (!out.length && duration >= SHORT_MIN) for (let k = 0; k < n; k++) {
    const len = Math.min(SHORT_MAX, Math.max(SHORT_MIN, duration / n));
    const s = (duration / n) * k; if (s + SHORT_MIN > duration) break;
    out.push({ start: s, end: Math.min(duration, s + len) });
  }
  return out;
}

/**
 * Caminho da câmera (centro x normalizado 0..1) a partir dos rostos detectados: zona morta (só mexe quando o rosto
 * sai 8% do centro do quadro), mudança de pessoa vira corte seco e o resto é suave. Sem rosto: centro. Função pura.
 */
export function cameraPath(points: Array<{ t: number; cx: number }>, duration: number, o: { deadZone?: number; step?: number; centerUntilFirst?: boolean } = {}): Array<{ t: number; x: number }> {
  const dz = o.deadZone ?? 0.08, step = o.step ?? 0.5;
  const keys: Array<{ t: number; x: number }> = [];
  /* centerUntilFirst: antes do 1º rosto a câmera fica no centro (o 1º rosto pode só aparecer no fim do plano) */
  let x = points.length && !(o.centerUntilFirst && points[0]!.t > step) ? points[0]!.cx : 0.5;
  let pi = 0;
  for (let t = 0; t <= duration + 1e-6; t += step) {
    const near = points.filter((p) => Math.abs(p.t - t) <= step * 0.75);
    if (near.length) {
      const target = near.reduce((a, p) => a + p.cx, 0) / near.length;
      if (Math.abs(target - x) > 0.25) x = target;                         // outra pessoa: corte seco
      else if (Math.abs(target - x) > dz) x = x + (target - x) * 0.6;       // segue, suave
      pi++;
    }
    keys.push({ t: +t.toFixed(3), x: +x.toFixed(4) });
  }
  void pi;
  return keys;
}

/** Expressão do x do crop do ffmpeg (por partes, linear entre as chaves). Função pura. */
export function cropXExpr(keys: Array<{ t: number; x: number }>, srcW: number, cropW: number): string {
  const px = (x: number) => Math.round(Math.max(0, Math.min(srcW - cropW, x * srcW - cropW / 2)));
  if (!keys.length) return String(px(0.5));
  /* agrupa trechos parados (mesmo x) para a expressão ficar curta */
  const k: Array<{ t: number; v: number }> = [];
  for (const key of keys) { const v = px(key.x); if (!k.length || k[k.length - 1]!.v !== v || key === keys[keys.length - 1]) k.push({ t: key.t, v }); }
  let expr = String(k[k.length - 1]!.v);
  for (let i = k.length - 2; i >= 0; i--) {
    const a = k[i]!, b = k[i + 1]!;
    const seg = a.v === b.v || b.t - a.t <= 0 ? `${a.v}` : `${a.v}+(${b.v - a.v})*(t-${a.t})/${+(b.t - a.t).toFixed(3)}`;
    expr = `if(lt(t,${b.t}),${seg},${expr})`;
  }
  return expr;
}

const assTime = (t: number) => { const cs = Math.max(0, Math.round(t * 100)); const h = Math.floor(cs / 360000), m = Math.floor(cs / 6000) % 60, s = Math.floor(cs / 100) % 60; return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`; };

/** Legenda ASS grande (3 palavras por vez, MAIÚSCULAS, contorno grosso, no terço de baixo) para o trecho. Função pura. */
export function shortCaptions(words: Word[], start: number, end: number, o: { w?: number; h?: number; perLine?: number; hook?: string } = {}): string {
  const W = o.w ?? 1080, H = o.h ?? 1920, per = o.perLine ?? 3;
  const ws = words.filter((x) => x.end > start && x.start < end);
  const esc = (t: string) => t.replace(/[{}\\]/g, '').replace(/\n/g, ' ');
  const ev: string[] = [];
  if (o.hook) ev.push(`Dialogue: 1,${assTime(0)},${assTime(Math.min(2.6, end - start))},Hook,,0,0,0,,${esc(o.hook.toUpperCase())}`);
  for (let i = 0; i < ws.length; i += per) {
    const g = ws.slice(i, i + per);
    const a = Math.max(0, g[0]!.start - start), b = Math.min(end - start, (ws[i + per]?.start ?? g[g.length - 1]!.end + 0.25) - start);
    if (b <= a) continue;
    ev.push(`Dialogue: 0,${assTime(a)},${assTime(b)},Cap,,0,0,0,,${esc(g.map((x) => x.w.trim()).join(' ').toUpperCase())}`);
  }
  return [
    '[Script Info]', 'ScriptType: v4.00+', `PlayResX: ${W}`, `PlayResY: ${H}`, 'WrapStyle: 0', '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    `Style: Cap,Arial Black,${Math.round(H * 0.045)},&H00FFFFFF,&H0000FFFF,&H00000000,&H64000000,-1,0,0,0,100,100,0,0,1,${Math.round(H * 0.004)},2,2,60,60,${Math.round(H * 0.24)},1`,
    `Style: Hook,Arial Black,${Math.round(H * 0.04)},&H0000E5FF,&H0000FFFF,&H00000000,&H96000000,-1,0,0,0,100,100,0,0,3,${Math.round(H * 0.012)},0,8,60,60,${Math.round(H * 0.12)},1`,
    '', '[Events]', 'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text', ...ev, '',
  ].join('\n');
}

/** Quantos shorts: o número do projeto (1–30) ou o que a ideia pede ("8 shorts"), padrão 5. Função pura. */
export function shortsCount(clipCount: number | undefined, idea: string): number {
  const m = /(\d{1,2})\s*(shorts?|cortes?|v[ií]deos?|clipes?)/i.exec(idea ?? '');
  const n = Number(clipCount) > 1 ? Number(clipCount) : m ? Number(m[1]) : 5;
  return Math.max(1, Math.min(30, Math.round(n)));
}
