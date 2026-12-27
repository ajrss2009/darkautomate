import * as fs from 'node:fs';
import * as path from 'node:path';
import { Cdp } from './flow';

/*
 * GURU STUDIO (HubGuru) como gerador de vídeo, no navegador da conta de Automações (o LOGIN é feito pelo usuário uma vez;
 * se a página deslogar, o app entra de novo sozinho com a senha que o próprio navegador guardou — guruAutoLogin).
 * O app usa a própria página logada: envia as referências e o pedido pelos mesmos endereços que o botão
 * "Gerar Vídeo" da página usa, acompanha o histórico e baixa o clipe pronto. Um pedido por vez (a página bloqueia dois).
 * Padrão de VÍDEO: Leonardo Motion · MiniMax Hailuo H3 Turbo (hailuo-03) · com áudio · 6/10/15 s · até 3 referências OU
 * quadro de início/fim (não os dois) · prompt de até 1500 caracteres (o limite vem da página e o prompt é encurtado pelo guruFit).
 */
/** modelo de vídeo principal do Guru Studio (id da página); binding.model troca */
export const GURU_VIDEO_DEFAULT = 'hailuo-03';

export const GURU_URL = 'https://hubguru.ferramentasguru.com/guru-studio';
export const GURU_MAX_PROMPT = 5000;
export const GURU_MAX_REFS = 9;

export interface GuruModel { id: string; byte: string; name: string; durations: number[] }
export const GURU_MODELS: Record<string, GuruModel> = {
  'seedance-2-5': { id: 'byte-seedance-2-5', byte: 'seedance-2-5', name: 'Seedance 2.5', durations: [5, 10, 15] },
};
/** Modelo de IMAGEM padrão (PixVerse · Nano Banana 2.1, até 14 referências, 0 créditos) — outro: binding.model = id do Guru Studio */
export const GURU_IMAGE_DEFAULT = 'pv-gemini-nano-banana-2.1';
export const GURU_IMAGE_MAX_REFS = 9;

export interface GuruJob {
  port: number;
  prompt: string;
  images: string[];
  aspect: string;
  seconds?: number;
  model?: string;
  audio?: boolean;
  /** 'image' = imagem (modelo de imagem do Guru Studio); padrão vídeo */
  media?: 'video' | 'image';
  /** id do modelo no Guru Studio (ex.: 'pv-gemini-nano-banana-2.1'); vídeo: chave de GURU_MODELS */
  modelId?: string;
  /** quadros da cena (modo quadros): 1º e, se o modelo aceitar, último */
  frames?: { first: string; last?: string };
  /** ficha do modelo de reserva: durações aceitas e quantas referências leva (0 = só texto) */
  spec?: Pick<GuruPageModel, 'durations' | 'maxRefs' | 'name'>;
  dest: string;
  /** navegador escondido: faz o login numa janela visível (o navegador reabre) — true = logou */
  relogin?: () => Promise<boolean>;
  log: (l: string) => void;
  signal?: AbortSignal;
  timeoutMs?: number;
}

/** Corta o prompt no limite, de preferência no fim de uma frase. */
export function guruPrompt(text: string, max = GURU_MAX_PROMPT): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const dot = cut.lastIndexOf('. ');
  return (dot > max * 0.7 ? cut.slice(0, dot + 1) : cut).trim();
}

/** Cabe o prompt no limite de um modelo SEM perder a cena: primeiro encurta o texto fixo (estilo, regras de identidade,
 *  mapa das referências), depois tira frases do cabeçalho; a ação, as falas (<d>…</d>) e o som ficam sempre. */
export function guruFit(text: string, max = GURU_MAX_PROMPT): string {
  let t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const short: Array<[RegExp, string]> = [
    [/Cinematic realistic photograph[^]*?\(never a stylized fantasy glow\)\./g, 'Cinematic realistic live-action photograph, natural light from the location, shallow depth of field, polished short-drama look.'],
    [/ ?\(fully preserved:[^)]*\)/g, ' (face, body and outfit preserved)'],
    [/ ?\(attribute transfer:[^)]*\)/g, ''],
    [/, a weak reference used only for[^;.]*;[^.]*\./g, ' (framing only).'],
    [/Each character appears exactly once[^.]*\./g, 'Each character appears once, no duplicates.'],
    [/Ages stay fixed:[^.]*\. ?/g, ''],
    [/ ?non_diegetic_music: N\/A\.?/g, ''],
    [/ while the on-screen character's lips remain closed/g, ', lips closed'],
    [/Every shot happens in the same place:[^.]*\./g, 'Same place across the cuts.'],
    [/[A-Z][A-Z' -]+ never looks into the camera lens: while speaking,[^.]*\. ?/g, ''],
    [/([A-Z][A-Z' -]+) is the only person in frame, in three-quarter profile turned (left|right), talking to someone out of the shot to the (?:left|right):[^.]*\./g, '$1 in three-quarter profile turned $2, talking to someone off-screen $2.'],
  ];
  for (const [re, by] of short) { t = t.replace(re, by).replace(/\s+/g, ' ').trim(); if (t.length <= max) return t; }
  /* ainda grande: tira frases do cabeçalho (antes do 1º local/ação), das menos às mais importantes */
  const drop = [/^Wardrobe and colors stay/, /^Identity stays/, /^<Picture \d+> is a blurred/, /^Each character appears/];
  for (const re of drop) {
    const parts = t.split(/(?<=\.) (?=[A-Z<])/);
    const i = parts.findIndex((p) => re.test(p));
    if (i < 0) continue;
    parts.splice(i, 1); t = parts.join(' ');
    if (t.length <= max) return t;
  }
  /* limite curto (MiniMax Hailuo H3 Turbo: 1500): a fala e o som valem mais que a descrição — encurta a voz de quem fala,
     os detalhes de câmera e o layout borrado; depois tira as frases descritivas mais longas, nunca as falas (<d>…</d>),
     o som, as marcas [Shot N] nem o mapa das imagens */
  const tight: Array<[RegExp, string]> = [
    [/(\(S\d+\)),[^<]*?\b(says)\b/g, '$1 $2'],
    [/ with (?:small|medium|large) amplitude at (?:slow|medium|fast) speed/g, ''],
    [/;? ?<Picture \d+> is a blurred layout[^;.]*(?:\(framing only\))?\.?/g, '.'],
    [/, (?:one person|two people|two people's hands|three people) in frame/g, ''],
    [/Only ([A-Z][A-Z' -]+) moves the lips, everyone else stays silent\./g, ''],
  ];
  for (const [re, by] of tight) { t = t.replace(re, by).replace(/\.\s*\./g, '.').replace(/\s+/g, ' ').trim(); if (t.length <= max) return t; }
  const keep = (p: string) => /<d>|overall_soundscape|\[Shot \d+\]|<Picture \d+>/.test(p);
  let parts = t.split(/(?<=\.) (?=[A-Z<\[])/);
  while (parts.join(' ').length > max) {
    const cand = parts.map((p, i) => [p.length, i] as const).filter(([, i]) => !keep(parts[i]!)).sort((a, b) => b[0] - a[0])[0];
    if (!cand) break;
    parts = parts.filter((_, i) => i !== cand[1]);
  }
  t = parts.join(' ');
  return guruPrompt(t, max);
}

/** Proporção aceita pelo modelo (a do projeto; 4:5 e afins viram a mais próxima). */
export function guruAspect(aspect = '16:9'): string {
  const ok = ['16:9', '9:16', '1:1', '4:3', '3:4', '21:9'];
  if (ok.includes(aspect)) return aspect;
  const [w, h] = aspect.split(':').map(Number);
  if (!w || !h) return '16:9';
  const r = w / h;
  return ok.reduce((a, b) => { const ra = a.split(':').map(Number), rb = b.split(':').map(Number); return Math.abs(ra[0]! / ra[1]! - r) <= Math.abs(rb[0]! / rb[1]! - r) ? a : b; });
}

/**
 * Caixa em que a referência cabe ANTES de ir ao Guru: os modelos recusam imagem estreita ou larga demais
 * ("One of your images is too narrow or too wide", proporção aceita ~0,4–2,5) e imagem pequena demais.
 * Devolve null se a imagem já serve; senão a tela (w×h) onde ela vai inteira, centrada, com borda.
 * Função pura e sem dependências: o texto dela roda também dentro da página do Guru.
 */
export function guruFitBox(w: number, h: number, min = 0.5, max = 2, minSide = 360): { w: number; h: number; scale: number } | null {
  if (!(w > 0 && h > 0)) return null;
  const r = w / h;
  let bw = w, bh = h;
  if (r < min) bw = Math.ceil(h * min);
  else if (r > max) bh = Math.ceil(w / max);
  const scale = Math.min(bw, bh) < minSide ? minSide / Math.min(bw, bh) : 1;
  if (bw === w && bh === h && scale === 1) return null;
  return { w: Math.round(bw * scale), h: Math.round(bh * scale), scale };
}

/** Duração aceita mais próxima da pedida. */
export function guruSeconds(want: number | undefined, m: GuruModel): number {
  const w = Number(want) || 10;
  /* a duração que CABE a cena: a menor aceita pelo modelo que não seja menor que a pedida (6 s → 10 s no Seedance; antes ia 5 s e cortava a fala) */
  const ok = [...m.durations].sort((x, y) => x - y);
  return ok.find((d) => d >= w) ?? ok[ok.length - 1]!;
}

export function guruPayload(prompt: string, images: string[], m: GuruModel, aspect: string, seconds: number, audio = true, frames?: { inicio?: string; fim?: string }): Record<string, unknown> {
  const fr = frames?.inicio ? Object.fromEntries(Object.entries(frames).filter(([, v]) => !!v)) : undefined;
  return {
    modelo: 'byte_ai',
    prompt,
    imagens: fr ?? (images.length ? images : null),
    configuracoes: {
      origem: 'guru_studio', studio_model_id: m.id, studio_model_name: m.name, model: m.byte, byte_model: m.byte, submodelo: m.byte,
      media_type: 'video', aspect_ratio: aspect, resolution: '720p', duration: seconds, count: 1, num_videos: 1, quantity: 1,
      generationType: fr ? (fr['fim'] ? 'FIRST_AND_LAST_FRAMES_2_VIDEO' : 'IMAGE_2_VIDEO') : images.length ? 'ELEMENTOS_REFERENCE' : 'TEXT_2_VIDEO', motion_has_audio: audio, quality: '720p',
    },
  };
}

async function evalIn<T>(cdp: Cdp, session: string, expression: string, timeoutMs = 120_000): Promise<T> {
  const r = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, session, timeoutMs) as { result?: { value?: T }; exceptionDetails?: { exception?: { description?: string }; text?: string } };
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description?.split('\n')[0] ?? r.exceptionDetails.text ?? 'erro na página do Guru Studio');
  return r.result?.value as T;
}

const sleep = (ms: number, signal?: AbortSignal) => new Promise<void>((res, rej) => {
  const t = setTimeout(res, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); rej(new Error('cancelado')); }, { once: true });
});

export const GURU_LOGIN_URL = 'https://hubguru.ferramentasguru.com/login';
let guruLoginRun: Promise<boolean> | undefined;

/** Página deslogada: abre o login do HubGuru na aba, clica no e-mail para o navegador preencher a senha que ele guardou
 *  (o app nunca lê nem digita a senha), clica em "Entrar" e volta ao Guru Studio. true = logou. Cenas em paralelo
 *  esperam a mesma tentativa em vez de abrir outra. */
export function guruAutoLogin(cdp: Cdp, session: string, log: (l: string) => void, signal?: AbortSignal): Promise<boolean> {
  guruLoginRun ??= guruAutoLoginOnce(cdp, session, log, signal).finally(() => { guruLoginRun = undefined; });
  return guruLoginRun;
}

async function guruAutoLoginOnce(cdp: Cdp, session: string, log: (l: string) => void, signal?: AbortSignal): Promise<boolean> {
  const where = () => evalIn<{ href: string; ready: string }>(cdp, session, '({ href: location.href, ready: document.readyState })', 10_000).catch(() => undefined);
  const point = (el: string) => evalIn<{ x: number; y: number } | null>(cdp, session, `(() => { const e = ${el}; if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; })()`, 10_000).catch(() => null);
  const click = async (p: { x: number; y: number }) => { for (const type of ['mousePressed', 'mouseReleased']) await cdp.send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 }, session); };
  const key = async (k: string, vk: number) => { for (const type of ['keyDown', 'keyUp']) await cdp.send('Input.dispatchKeyEvent', { type, key: k, code: k, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk }, session); };
  const EMAIL = `document.querySelector('#emailInput, input[name=email], form input[type=email]')`;
  const PASS = `document.querySelector('#senhaInput, input[name=senha], form input[type=password]')`;
  /* só confere se os dois campos têm algo — o valor da senha nunca sai da página. O Chrome preenche a senha guardada sem
     mostrar o valor ao JS até um gesto: o campo marcado como :-webkit-autofill também conta como preenchido */
  const filled = () => evalIn<boolean>(cdp, session, `(() => { const e = ${EMAIL}, p = ${PASS}; if (!e || !p) return false;
    const auto = (x) => { try { return x.matches(':-webkit-autofill') || x.matches(':autofill'); } catch (err) { return false; } };
    return (e.value.length > 0 || auto(e)) && (p.value.length > 0 || auto(p)); })()`, 10_000).catch(() => false);
  const waitFilled = async (ms: number) => { for (let t = 0; t < ms; t += 400) { if (await filled()) return true; await sleep(400, signal); } return filled(); };
  try {
    log('Guru Studio: a conta está deslogada — entrando de novo com a senha guardada no navegador da conta');
    await cdp.send('Page.navigate', { url: GURU_LOGIN_URL }, session);
    for (let i = 0; i < 40; i++) {
      const st = await where();
      if (st?.ready === 'complete' && /hubguru/.test(st.href)) { if (!/\/login/.test(st.href)) return true; break; }
      await sleep(500, signal);
    }
    /* espera o formulário aparecer (a página monta os campos depois do carregamento) */
    let em: { x: number; y: number } | null = null;
    for (let i = 0; i < 25 && !em; i++) { em = await point(EMAIL); if (!em) await sleep(400, signal); }
    if (!em) { log('Guru Studio: a página de login não tem o campo de e-mail esperado — faça o login em Automações → "Abrir Guru Studio"'); return false; }
    await click(em);
    /* o preenchimento pode vir sozinho (uma senha guardada) ou pela lista de sugestões (seta para baixo + Enter) */
    if (!(await waitFilled(2500))) { await key('ArrowDown', 40); await sleep(600, signal); await key('Enter', 13); }
    if (!(await waitFilled(3000))) { const pw = await point(PASS); if (pw) { await click(pw); await waitFilled(2000); } }
    if (!(await filled())) { log('Guru Studio: o navegador da conta não tem a senha do HubGuru guardada — faça o login uma vez em Automações → "Abrir Guru Studio" e deixe o navegador salvar a senha'); return false; }
    const btn = await point(`(${PASS}?.form?.querySelector('[type=submit]') || [...document.querySelectorAll('button[type=submit]')].find((b) => /entrar/i.test(b.innerText || '')))`);
    if (!btn) { log('Guru Studio: botão "Entrar" não encontrado na página de login'); return false; }
    await click(btn);
    for (let i = 0; i < 50; i++) {
      await sleep(500, signal);
      const st = await where();
      if (st?.ready === 'complete' && /hubguru/.test(st.href) && !/\/login/.test(st.href)) {
        await cdp.send('Page.navigate', { url: GURU_URL }, session);
        for (let j = 0; j < 40; j++) { await sleep(500, signal); const s2 = await where(); if (s2?.ready === 'complete' && /guru-studio/.test(s2.href)) break; }
        log('Guru Studio: login feito de novo');
        return true;
      }
    }
    log('Guru Studio: o login automático não passou da página de login (senha errada ou verificação pedida) — faça o login em Automações → "Abrir Guru Studio"');
    return false;
  } catch (e) {
    if (signal?.aborted) throw e;
    log(`Guru Studio: login automático falhou: ${(e as Error).message}`);
    return false;
  }
}

/** um pedido "gerando" há mais que isso está preso no Guru (visto: PixVerse parado ~1 h até dar erro) */
/** COTA: quando o limite diário de vídeos acaba, guarda a hora da renovação (nextResetAt do Guru) — o lote espera até lá
 *  e continua sozinho os projetos que pararam por isso, em vez de terminar com falha */
let quotaResetAt = 0;
export function guruQuotaResetAt(now = Date.now()): number | undefined { return quotaResetAt > now ? quotaResetAt : undefined; }
export function noteGuruQuota(q: { remaining?: number; nextResetAt?: string } | undefined, now = Date.now()): void {
  if (!q || typeof q.remaining !== 'number') return;
  if (q.remaining > 0) { quotaResetAt = 0; return; }
  const t = Date.parse(q.nextResetAt ?? '');
  /* sem a hora no retorno: a renovação é à 00:00 de Brasília (03:00 UTC) */
  const fallback = (() => { const d = new Date(now); d.setUTCHours(3, 0, 0, 0); if (d.getTime() <= now) d.setUTCDate(d.getUTCDate() + 1); return d.getTime(); })();
  quotaResetAt = Number.isFinite(t) && t > now ? t : fallback;
}

export const GURU_STUCK_MIN = 40;
/** pedidos simultâneos que a conta aceita (um gerando + um na fila) */
export const GURU_SLOTS = 2;
/** quanto esperar a vez da conta (um pedido por vez) antes de desistir desta tentativa */
export const GURU_BUSY_WAIT_MS = 30 * 60_000;
/** pedido aceito que não aparece na lista da conta depois disso (e sem nada gerando) = perdido */
export const GURU_LOST_MS = 4 * 60_000;
export function guruStuck(createdAt: string | undefined, now = Date.now()): boolean {
  const t = createdAt ? Date.parse(createdAt) : NaN;
  return Number.isFinite(t) && now - t > GURU_STUCK_MIN * 60_000;
}
/** recusa por já haver um pedido em geração na conta (429 / "já possui … em geração") */
export function guruBusy(r: { ok: boolean; status: number; data: Record<string, unknown> }): boolean {
  if (r.ok && r.data['success'] !== false) return false;
  const msg = String(r.data['error'] ?? r.data['message'] ?? '');
  return r.status === 429 && /em gera|já possui|limite atingido/i.test(msg) && !/di[aá]rio/i.test(msg);
}
/** o SERVIÇO do modelo fora do ar (não a cena): espera o modelo voltar em vez de trocar */
export const GURU_OUTAGE_TRIES = 26;
export function guruProviderOutage(msg: string): boolean { return /cdn byte falhou|upload failed|render is still going/i.test(msg); }
/** erro da CONTA/rede (não do modelo): login, vez da conta, falha de rede, demora — repete o mesmo modelo em vez de trocar */
export function guruAccountError(msg: string): boolean {
  return /envio anterior que expirou|não está logada|já possui|em geração|outra geração da conta|failed to fetch|networkerror|load failed|não ficou pronto a tempo|não apareceu na lista|lista de pedidos da conta não respondeu|lista indisponível|cdn byte falhou|upload failed|render is still going|conexão com o navegador|tempo esgotado em|timeout|econnreset|socket hang up/i.test(msg);
}

interface Sol { id: number; status: string; prompt?: string; resultado_url?: string; erro_mensagem?: string; created_at?: string }
const LIST = `fetch('/api/solicitacoes?limit=30', { cache: 'no-store' }).then((r) => r.json()).then((j) => { if (!Array.isArray(j.solicitacoes)) throw new Error('lista indisponível (conta deslogada?)'); return j.solicitacoes; }).then((l) => l.map((s) => ({ id: s.id, status: s.status, prompt: String(s.prompt || '').slice(0, 200), resultado_url: s.resultado_url, erro_mensagem: s.erro_mensagem, created_at: s.created_at })))`;

const LIST_LONG = LIST.replace('limit=30', 'limit=100');
/** pedido já enviado e pago que ainda não foi baixado (tempo estourado, app fechado): fica ao lado do destino e é recuperado no próximo pedido da cena */
export const guruPendingFile = (dest: string) => `${dest}.guru-pending.json`;

export interface GuruPageModel { id: string; name: string; media: string; audio: boolean; provider?: string; maxRefs?: number; maxFrames?: number; durations?: number[]; blocked?: boolean; needsStartFrame?: boolean }

/**
 * Modelos de VÍDEO COM ÁUDIO do Guru Studio (levantamento de 15/12/2026, registro STUDIO_MODELS da página), na ordem de
 * reserva para cena com fala: primeiro os que aceitam várias referências de personagem (elementos), do que mais aceita
 * ao que menos; depois os que só levam texto (sem referência: o personagem sai pela descrição). Vale quando a página
 * não deixa ler a lista; com a lista da página, os dados dela vencem.
 */
export const GURU_AUDIO_VIDEO: GuruPageModel[] = [
  { id: 'hailuo-03', name: 'MiniMax Hailuo H3 Turbo', provider: 'Leonardo Motion', media: 'video', audio: true, maxRefs: 3, maxFrames: 2, durations: [6, 10, 15] },
  { id: 'byte-seedance-2-5', name: 'Seedance 2.5', provider: 'Byte', media: 'video', audio: true, maxRefs: 9, maxFrames: 2, durations: [5, 10, 15] },
  { id: 'akool-pixverse-v6', name: 'PixVerse V6 (Akool)', provider: 'Akool AI', media: 'video', audio: true, maxRefs: 10, maxFrames: 2, durations: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] },
  { id: 'akool-pixverse-c1-reference', name: 'PixVerse C1 Reference (Akool)', provider: 'Akool AI', media: 'video', audio: true, maxRefs: 7, maxFrames: 0, durations: [5, 8, 10] },
  { id: 'akool-pixverse-v5-6-reference', name: 'PixVerse V5.6 Reference (Akool)', provider: 'Akool AI', media: 'video', audio: true, maxRefs: 7, maxFrames: 0, durations: [5, 8, 10] },
  { id: 'byte-seedance-2-0-mini', name: 'Seedance 2.0 Mini', provider: 'Byte', media: 'video', audio: true, maxRefs: 4, maxFrames: 2, durations: [5] },
  { id: 'ff-kling-3.0-omni', name: 'Kling 3.0 Omni O3 (Firefly)', provider: 'Adobe Firefly', media: 'video', audio: true, maxRefs: 0, maxFrames: 2, durations: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] },
  { id: 'ff-kling-3.0', name: 'Kling 3.0 (Firefly)', provider: 'Adobe Firefly', media: 'video', audio: true, maxRefs: 0, maxFrames: 2, durations: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] },
  { id: 'ff-veo-3.1-fast', name: 'Veo 3.1 Fast (Firefly)', provider: 'Adobe Firefly', media: 'video', audio: true, maxRefs: 0, maxFrames: 2, durations: [4, 6, 8] },
  { id: 'gm-minimax-h3', name: 'MiniMax H3 (GuruMotion)', provider: 'GuruMotion AI', media: 'video', audio: true, maxRefs: 0, maxFrames: 2, durations: [5, 10, 15] },
  { id: 'akool-pixverse-c1', name: 'PixVerse C1 (Akool)', provider: 'Akool AI', media: 'video', audio: true, maxRefs: 0, maxFrames: 2, durations: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] },
  { id: 'dreamina-seedance-2.0-fast', name: 'Dreamina Seedance 2.5', provider: 'Dreamina AI', media: 'video', audio: true, maxRefs: 0, maxFrames: 2, durations: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] },
  { id: 'gm-ltx-2.3', name: 'LTX 2.5 (GuruMotion)', provider: 'GuruMotion AI', media: 'video', audio: true, maxRefs: 0, maxFrames: 1, durations: [5, 8, 10] },
  { id: 'akool-pixverse-v5-6', name: 'PixVerse V5.6 (Akool)', provider: 'Akool AI', media: 'video', audio: true, maxRefs: 0, maxFrames: 2, durations: [5, 8, 10] },
  { id: 'akool-basic', name: 'Akool Basic', provider: 'Akool AI', media: 'video', audio: true, maxRefs: 0, maxFrames: 1, durations: [5, 8, 10] },
];
/** Como a cena vai ao modelo: QUADROS (início/fim), REFERÊNCIAS de personagem (elementos) ou só TEXTO. */
export type GuruMode = 'frames' | 'elements' | 'text';
export interface GuruInputs { first?: string; last?: string; refs: string[]; frame?: string }
export interface GuruPlan { mode: GuruMode; first?: string; last?: string; refs: string[]; why: string }

/** O que a cena pede: com 1º quadro (storyboard/escolhido) → quadros; sem quadro e com retratos → referências; nada → texto. Função pura. */
/** Modelos que levam POUCAS referências (Leonardo Motion · MiniMax Hailuo H3 Turbo: 3) mas aceitam quadro de início/fim: para eles
 *  a cena sem quadro ganha um 1º quadro feito no Google Flow com os retratos — rosto e roupa vêm do quadro. Só estes modelos. */
export const GURU_FLOW_FRAME_MODELS = ['hailuo-03'];
/** A cena precisa do quadro do Flow para ESTE modelo? (função pura) */
export function guruNeedsFlowFrame(modelId: string, have: GuruInputs): boolean {
  return GURU_FLOW_FRAME_MODELS.includes(modelId) && !have.first && have.refs.length > 0;
}
export function guruWants(have: GuruInputs): GuruMode { return have.first ? 'frames' : have.refs.length ? 'elements' : 'text'; }

/**
 * Entrada da cena PARA ESTE MODELO (função pura):
 * - cena com 1º/último quadro: quadros, se o modelo aceita quadro (o último só se aceita 2); modelo só de referências →
 *   o 1º quadro vai como 1ª referência, seguido dos retratos;
 * - cena só com retratos: referências (até o limite do modelo); modelo só de quadros → o quadro da cena (imagem gerada)
 *   como 1º quadro, se houver; senão só o texto.
 */
export function guruPlan(m: Pick<GuruPageModel, 'maxRefs' | 'maxFrames'>, have: GuruInputs): GuruPlan {
  const refsMax = m.maxRefs ?? 0, framesMax = m.maxFrames ?? 0;
  if (have.first) {
    if (framesMax >= 1) return { mode: 'frames', first: have.first, last: framesMax >= 2 ? have.last : undefined, refs: [], why: framesMax >= 2 && have.last ? '1º e último quadro do storyboard' : '1º quadro do storyboard' };
    if (refsMax > 0) return { mode: 'elements', refs: [have.first, ...have.refs].slice(0, refsMax), why: 'modelo só de referências: o 1º quadro vai como 1ª referência' };
    return { mode: 'text', refs: [], why: 'modelo sem quadro nem referência: só o texto' };
  }
  if (have.refs.length && refsMax > 0) return { mode: 'elements', refs: have.refs.slice(0, refsMax), why: `${Math.min(refsMax, have.refs.length)} referência(s) de personagem/cenário` };
  if (have.frame && framesMax >= 1) return { mode: 'frames', first: have.frame, refs: [], why: 'modelo só de quadros: a imagem da cena vai como 1º quadro' };
  return { mode: 'text', refs: [], why: have.refs.length ? 'modelo não leva referência de personagem: só o texto' : 'só o texto' };
}

/** vídeo com áudio sem botão de áudio na página (o som é nativo do modelo) */
const NATIVE_AUDIO = /^(gm-minimax-h3|gm-ltx|dreamina-seedance)/;

/** Saúde dos modelos nesta sessão do app: falhas seguidas e último sucesso (o modelo que "fica falhando" vai para o fim). */
export interface GuruHealth { fails: number; at: number; ok?: number }
export const guruHealth = new Map<string, GuruHealth>();
export function guruNote(id: string, ok: boolean, now = Date.now()): void {
  const h = guruHealth.get(id) ?? { fails: 0, at: now };
  guruHealth.set(id, ok ? { fails: 0, at: now, ok: now } : { ...h, fails: h.fails + 1, at: now });
}
/** O modelo falhou 2+ vezes seguidas nos últimos 30 min: pula na próxima cena (volta a ser tentado depois). Função pura. */
export function guruSick(h: GuruHealth | undefined, now = Date.now()): boolean { return !!h && h.fails >= 2 && now - h.at < 30 * 60_000; }

const IMAGE_MODEL = /image|imagem|nano|banana|flux|imagen|seedream|gpt-?image|ideogram|recraft|midjourney|upscal/i;
const VIDEO_MODEL = /video|vídeo|seedance|veo|kling|sora|wan|hailuo|minimax|pixverse|vidu|runway|luma|ltx|hunyuan/i;
const AUDIO_MODEL = /audio|áudio|veo[ -]?3|seedance[ -]?2|kling[ -]?(?:2\.6|3)|sora[ -]?2|wan[ -]?2\.[56]|ltx[ -]?2|hailuo|minimax[ -]?h3/i;

/**
 * Ordem de tentativa no Guru Studio: o modelo pedido primeiro, depois os OUTROS modelos de vídeo da página que geram
 * áudio/fala (a cena tem falas: um modelo mudo não serve). Sem lista da página, só o pedido. Função pura.
 */
export function guruVideoCandidates(page: GuruPageModel[], preferred: string, health: Map<string, GuruHealth> = new Map(), now = Date.now(), want: GuruMode = 'elements', needLast = false): GuruPageModel[] {
  const src = page.length ? page : GURU_AUDIO_VIDEO;
  /* LTX fica fora da reserva (só se for o pedido): a cena saía com outra cara e movimento ruim (Knockout ep1 s22, 27/12) */
  const video = src.filter((m) => (m.id === preferred || !/\bltx/i.test(`${m.id} ${m.name}`)) && !m.blocked && !m.needsStartFrame && !IMAGE_MODEL.test(`${m.id} ${m.name}`) && (/video/i.test(m.media) || (!m.media && VIDEO_MODEL.test(`${m.id} ${m.name}`))));
  const talk = video.filter((m) => m.audio || NATIVE_AUDIO.test(m.id) || AUDIO_MODEL.test(`${m.id} ${m.name}`));
  /* ordem: o pedido; os que levam referência de personagem (mais referências primeiro); os de só texto na ordem da ficha */
  const rank = (m: GuruPageModel) => { const i = GURU_AUDIO_VIDEO.findIndex((x) => x.id === m.id); return i < 0 ? 99 : i; };
  /* cena com quadros: primeiro quem aceita os quadros dela (início+fim, depois só início), depois quem só leva referência;
     cena com retratos: primeiro quem leva referência (mais referências antes), depois os de quadro/texto */
  const fits = (m: GuruPageModel) => want === 'frames' ? ((m.maxFrames ?? 0) >= (needLast ? 2 : 1) ? 2 : (m.maxFrames ?? 0) >= 1 ? 1 : 0) : (m.maxRefs ?? 0) > 0 ? 2 : 0;
  const withRefs = want === 'frames' ? talk.filter((m) => fits(m) > 0).sort((a, b) => fits(b) - fits(a) || rank(a) - rank(b))
    : talk.filter((m) => (m.maxRefs ?? 0) > 0).sort((a, b) => (b.maxRefs ?? 0) - (a.maxRefs ?? 0) || rank(a) - rank(b));
  const textOnly = talk.filter((m) => !withRefs.includes(m)).sort((a, b) => (b.maxRefs ?? 0) - (a.maxRefs ?? 0) || rank(a) - rank(b));
  const pref = src.find((m) => m.id === preferred) ?? GURU_AUDIO_VIDEO.find((m) => m.id === preferred) ?? { id: preferred, name: preferred, media: 'video', audio: true };
  const all = [...new Map([pref, ...withRefs, ...textOnly].map((m) => [m.id, m])).values()];
  /* quem anda falhando (2+ falhas seguidas nos últimos 30 min) vai para o fim; quem acabou de gerar vem antes dos outros reservas */
  const sick = all.filter((m) => guruSick(health.get(m.id), now)), well = all.filter((m) => !guruSick(health.get(m.id), now));
  const okFirst = (l: GuruPageModel[]) => l.filter((m) => health.get(m.id)?.ok).concat(l.filter((m) => !health.get(m.id)?.ok));
  const head = well[0]?.id === preferred ? [well[0]] : [];
  return [...head, ...okFirst(well.slice(head.length)), ...sick];
}

/** Confere o clipe que chegou: há modelo da página que ignora a proporção ou entrega sem som (MiniMax só texto: 1280x720 mudo numa
 *  história 9:16 — Ressuscitei s06/s07). Devolve o defeito ou undefined. Função pura. */
export function guruClipDefect(aspect: string | undefined, w: number, h: number, hasAudio: boolean, wantAudio = true): string | undefined {
  const [aw, ah] = String(aspect ?? '16:9').split(':').map(Number);
  if (w && h && aw && ah && aw !== ah && w !== h && (aw > ah) !== (w > h)) return `clipe ${w}x${h} fora da proporção ${aspect}`;
  if (wantAudio && !hasAudio) return 'clipe sem som';
  return undefined;
}

/** Lê da página do Guru Studio os modelos que ela oferece (pelo registro usado por getModelById); [] se não achar. */
export async function guruPageModels(port: number): Promise<GuruPageModel[]> {
  const cdp = await Cdp.connect(port);
  try {
    const { targetInfos } = await cdp.send('Target.getTargets', {}) as { targetInfos: Array<{ targetId: string; type: string; url: string }> };
    const open = targetInfos.find((x) => x.type === 'page' && /hubguru\.ferramentasguru\.com\/guru-studio/.test(x.url));
    if (!open) return [];
    const session = (await cdp.send('Target.attachToTarget', { targetId: open.targetId, flatten: true }) as { sessionId: string }).sessionId;
    const list = await evalIn<GuruPageModel[]>(cdp, session, `(() => {
      const seen = new Map();
      const isModel = (m) => m && typeof m === 'object' && typeof m.id === 'string' && (m.name || m.nome || m.label);
      const scan = (v, d) => { if (!v || d > 3 || typeof v !== 'object') return; for (const x of Array.isArray(v) ? v : Object.values(v)) { if (isModel(x)) seen.set(x.id, x); else scan(x, d + 1); } };
      const names = typeof getModelById === 'function' ? String(getModelById).match(/[A-Za-z_$][\\w$]*/g) || [] : [];
      for (const n of new Set(names)) { try { scan(eval(n), 0); } catch (e) { /* não é variável */ } }
      for (const k of Object.getOwnPropertyNames(window)) { if (/model/i.test(k)) { try { scan(window[k], 0); } catch (e) { /* ignora */ } } }
      try { scan(STUDIO_MODELS, 0); } catch (e) { /* página sem o registro */ }
      const blocked = (m) => { try { return typeof isModelPlatformBlocked === 'function' && !!isModelPlatformBlocked(m); } catch (e) { return false; } };
      return [...seen.values()].map((m) => ({ id: m.id, name: String(m.name || m.nome || m.label), media: String(m.media_type || m.mediaType || m.type || m.category || m.categoria || ''), provider: m.provider,
        audio: !!(m.supportsAudioToggle || m.audio || m.has_audio || m.hasAudio || m.supportsAudio || m.supports_audio || m.motion_has_audio || (m.features && (m.features.audio || m.features.has_audio))),
        maxRefs: Number(m.maxElements) || 0, maxFrames: Number(m.maxFrames) || 0, durations: Array.isArray(m.durations) ? m.durations : undefined, blocked: blocked(m), needsStartFrame: !!(m.requiresStartFrame || m.startFrameRequired) }));
    })()`, 30_000);
    return Array.isArray(list) ? list : [];
  } catch { return []; } finally { cdp.close(); }
}

/** Gera um vídeo no Guru Studio e grava em job.dest. */
/** login numa janela recém-aberta do navegador da conta (porta port): abre o Guru Studio numa aba e entra com a senha guardada */
export async function guruLoginAt(port: number, log: (l: string) => void, signal?: AbortSignal): Promise<boolean> {
  const cdp = await Cdp.connect(port);
  try {
    const { targetId } = await cdp.send('Target.createTarget', { url: GURU_URL }) as { targetId: string };
    const session = (await cdp.send('Target.attachToTarget', { targetId, flatten: true }) as { sessionId: string }).sessionId;
    for (let i = 0; i < 40; i++) {
      const st = await evalIn<{ href: string; ready: string }>(cdp, session, '({ href: location.href, ready: document.readyState })', 10_000).catch(() => undefined);
      if (st?.ready === 'complete' && /hubguru/.test(st.href)) break;
      await sleep(500, signal);
    }
    const ok = await evalIn<{ success?: boolean }>(cdp, session, `fetch('/api/solicitacoes/daily-limits', { cache: 'no-store' }).then((r) => r.ok ? r.json() : { success: false })`, 20_000).catch(() => undefined);
    if (ok?.success) return true;
    return await guruAutoLogin(cdp, session, log, signal);
  } finally { cdp.close(); }
}
let guruTabsInUse = 0;

export async function guruGenerate(job: GuruJob): Promise<string> {
  const image = job.media === 'image';
  const m = GURU_MODELS[job.model ?? 'seedance-2-5'] ?? GURU_MODELS['seedance-2-5']!;
  const modelId = image ? (job.modelId || GURU_IMAGE_DEFAULT) : (job.modelId || m.id);
  const seconds = guruSeconds(job.seconds, job.spec?.durations?.length ? { ...m, durations: job.spec.durations } : m);
  const aspect = guruAspect(job.aspect);
  let prompt = guruPrompt(job.prompt);
  const cdp = await Cdp.connect(job.port);
  let targetId = '';
  guruTabsInUse++;
  try {
    /* aba do Guru Studio: reaproveita uma aberta; senão abre */
    const { targetInfos } = await cdp.send('Target.getTargets', {}) as { targetInfos: Array<{ targetId: string; type: string; url: string }> };
    /* uma aba TRAVADA do Guru (parte 1, s16: o app ficou 30 min sem resposta da página) não serve: testa cada aba aberta e
       usa a primeira que responde; nenhuma → abre outra */
    let session = '';
    for (const t of targetInfos.filter((x) => x.type === 'page' && /hubguru\.ferramentasguru\.com\/guru-studio/.test(x.url))) {
      try {
        const sid = (await cdp.send('Target.attachToTarget', { targetId: t.targetId, flatten: true }, undefined, 8000) as { sessionId: string }).sessionId;
        if ((await evalIn<number>(cdp, sid, '1', 6000)) === 1) { targetId = t.targetId; session = sid; break; }
      } catch { /* aba travada: tenta a próxima */ }
    }
    /* MEMÓRIA: abas do Guru que sobraram de tentativas anteriores (travadas, painel, duplicadas) são fechadas — chegaram a 10 */
    for (const t of targetInfos.filter((x) => x.type === 'page' && /hubguru\.ferramentasguru\.com\//.test(x.url) && x.targetId !== targetId)) {
      if (session && /guru-studio/.test(t.url) && guruTabsInUse > 1) continue; /* outra geração pode estar usando */
      await cdp.send('Target.closeTarget', { targetId: t.targetId }, undefined, 5000).catch(() => undefined);
    }
    if (!session) {
      targetId = (await cdp.send('Target.createTarget', { url: GURU_URL }) as { targetId: string }).targetId;
      session = (await cdp.send('Target.attachToTarget', { targetId, flatten: true }) as { sessionId: string }).sessionId;
    }
    let onLogin = false;
    for (let i = 0; i < 60; i++) {
      const st = await evalIn<{ href: string; ready: string }>(cdp, session, '({ href: location.href, ready: document.readyState })', 10_000).catch(() => undefined);
      if (st?.ready === 'complete' && /hubguru/.test(st.href)) { onLogin = /\/login/.test(st.href); break; }
      await sleep(500, job.signal);
    }
    type Limits = { success?: boolean; guru_studio_video?: { remaining?: number; limit?: number; nextResetAt?: string } };
    const limits = () => evalIn<Limits>(cdp, session, `fetch('/api/solicitacoes/daily-limits', { cache: 'no-store' }).then((r) => r.ok ? r.json() : { success: false })`);
    let lim = onLogin ? undefined : await limits().catch(() => undefined);
    /* deslogado: entra de novo sozinho com a senha que o navegador guardou; só desiste se não der */
    if (!lim?.success && job.relogin) {
      /* navegador sem janela: o login acontece numa janela visível; o navegador reabre, então esta tentativa recomeça */
      if (!(await job.relogin())) throw new Error('a conta não está logada no Guru Studio: em Automações, use "Abrir Guru Studio" e faça o login');
      throw new Error('Guru Studio: login feito — conexão com o navegador reaberta, repetindo o pedido');
    }
    if (!lim?.success) {
      const NOT_LOGGED = 'a conta não está logada no Guru Studio: em Automações, use "Abrir Guru Studio" e faça o login';
      if (!(await guruAutoLogin(cdp, session, job.log, job.signal))) throw new Error(NOT_LOGGED);
      lim = await limits().catch(() => undefined);
      if (!lim?.success) throw new Error(NOT_LOGGED);
    }
    const q = (lim as Record<string, { remaining?: number; limit?: number; nextResetAt?: string } | undefined>)[image ? 'guru_studio_image' : 'guru_studio_video'];
    if (!image) noteGuruQuota(q);
    if (q && typeof q.remaining === 'number' && q.remaining <= 0) throw new Error(`Guru Studio: limite diário de ${image ? 'imagens' : 'vídeos'} atingido (${q.limit}) — renova às 00:00 de Brasília`);

    /* RECUPERAÇÃO: um pedido desta cena já foi enviado (e gasto) numa tentativa anterior que estourou o tempo ou foi
       interrompida — o Guru terminou (ou termina) de gerar; baixa esse em vez de pedir outro */
    let mine: Sol | undefined;
    const pend = guruPendingFile(job.dest);
    try {
      const pj = JSON.parse(fs.readFileSync(pend, 'utf8')) as { id?: number; at?: number };
      const fresh = pj.id && Date.now() - (pj.at ?? 0) < 48 * 3600_000;
      /* a lista da conta fora do ar (o Guru deixa de responder /api/solicitacoes) NÃO pode apagar o pedido pago: espera e tenta depois */
      const all = fresh ? await evalIn<Sol[]>(cdp, session, LIST_LONG, 60_000).catch(() => undefined) : [];
      if (!all) throw new Error(`Guru Studio: a lista de pedidos da conta não respondeu (o Guru está lento) — o pedido #${pj.id} fica guardado para recuperar depois`);
      const s0 = all.find((x) => x.id === pj.id);
      if (s0 && (s0.status === 'gerado' || s0.status === 'gerando')) {
        job.log(`Guru Studio: o pedido #${s0.id} desta cena (de uma tentativa anterior) ${s0.status === 'gerado' ? 'já está pronto' : 'ainda está gerando'} — recuperando em vez de pedir outro`);
        mine = s0;
        const until = Date.now() + 30 * 60_000;
        while (mine.status === 'gerando' && Date.now() < until) {
          await sleep(8000, job.signal);
          mine = (await evalIn<Sol[]>(cdp, session, LIST_LONG).catch(() => [] as Sol[])).find((x) => x.id === pj.id) ?? mine;
        }
        if (mine.status !== 'gerado' || !mine.resultado_url) { job.log(`Guru Studio: o pedido #${pj.id} não terminou (${mine.status}${mine.erro_mensagem ? ` — ${mine.erro_mensagem.slice(0, 120)}` : ''}) — pedindo de novo`); mine = undefined; }
      }
      if (!mine) fs.rmSync(pend, { force: true });
    } catch (e) { if (/lista de pedidos da conta/.test((e as Error).message)) throw e; /* sem pedido pendente */ }

    if (!mine) {
    /* a página só aceita um pedido em geração por vez: espera o anterior terminar */
    const t0 = Date.now();
    for (;;) {
      const list = await evalIn<Sol[]>(cdp, session, LIST);
      /* a conta aceita GURU_SLOTS pedidos ao mesmo tempo (um gerando e um na fila do Guru); os travados não contam */
      const busy = list.filter((s) => s.status === 'gerando' && !guruStuck(s.created_at));
      if (busy.length < GURU_SLOTS) break;
      if (Date.now() - t0 > GURU_BUSY_WAIT_MS) throw new Error(`Guru Studio: outra geração da conta não terminou em ${Math.round(GURU_BUSY_WAIT_MS / 60_000)} min`);
      if (Date.now() - t0 < 2000) job.log('Guru Studio: já há uma geração em andamento na conta — aguardando terminar…');
      await sleep(10_000, job.signal);
    }

    /* referências: mesma rota de envio da página (assinatura + PUT), com a alternativa por data URL */
    const urls: string[] = [];
    const frameFiles = job.frames ? [job.frames.first, job.frames.last].filter((f): f is string => !!f) : [];
    const toSend = job.frames ? frameFiles : job.images.slice(0, image ? GURU_IMAGE_MAX_REFS : Math.min(GURU_MAX_REFS, job.spec?.maxRefs ?? GURU_MAX_REFS));
    for (const f of toSend) {
      const b64 = fs.readFileSync(f).toString('base64');
      const ext = path.extname(f).slice(1).toLowerCase();
      const type = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
      const url = await evalIn<string>(cdp, session, `(async () => {
        const b64 = ${JSON.stringify(b64)}, type = ${JSON.stringify(type)}, name = ${JSON.stringify(path.basename(f))};
        const bin = atob(b64); const arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        let blob = new Blob([arr], { type }), b64s = b64, typ = type, fixed = '';
        try {
          /* proporção/tamanho fora do que os modelos aceitam: a imagem vai inteira numa tela com borda (sem cortar nada) */
          const fit = ${guruFitBox.toString()};
          const bmp = await createImageBitmap(blob);
          const box = fit(bmp.width, bmp.height);
          if (box) {
            const cv = document.createElement('canvas'); cv.width = box.w; cv.height = box.h;
            const cx = cv.getContext('2d'); cx.fillStyle = '#000'; cx.fillRect(0, 0, box.w, box.h);
            const dw = Math.round(bmp.width * box.scale), dh = Math.round(bmp.height * box.scale);
            cx.drawImage(bmp, Math.round((box.w - dw) / 2), Math.round((box.h - dh) / 2), dw, dh);
            blob = await new Promise((ok) => cv.toBlob(ok, 'image/png')); typ = 'image/png';
            const du = cv.toDataURL('image/png'); b64s = du.slice(du.indexOf(',') + 1);
            fixed = bmp.width + 'x' + bmp.height + '→' + box.w + 'x' + box.h;
          }
        } catch (e) { /* sem decodificar: vai como está */ }
        const fixTag = fixed ? '#fit:' + fixed + '#' : '';
        try {
          const sr = await fetch('/api/upload-media/sign', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ filename: name, contentType: typ, mediaType: 'image', size: blob.size, prefix: 'studio-img' }) });
          const sd = await sr.json();
          if (!sr.ok || !sd.success || !sd.uploadUrl || !sd.publicUrl) throw new Error(sd && sd.error || 'sem assinatura');
          const pr = await fetch(sd.uploadUrl, { method: 'PUT', headers: { 'Content-Type': sd.contentType || typ }, body: blob });
          if (!pr.ok) throw new Error('envio ' + pr.status);
          return fixTag + sd.publicUrl;
        } catch (e) {
          const ur = await fetch('/api/upload-image', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: 'data:' + typ + ';base64,' + b64s, filename: name, prefix: 'studio-img' }) });
          const ud = await ur.json();
          if (ur.ok && ud && ud.url) return fixTag + ud.url;
          throw new Error('referência ' + name + ' não foi enviada: ' + (e && e.message || e));
        }
      })()`, 180_000);
      const fm = /^#fit:([^#]+)#/.exec(url);
      if (fm) job.log(`Guru Studio: ${path.basename(f)} fora da proporção aceita pelos modelos (${fm[1]}) — enviada inteira com borda`);
      urls.push(fm ? url.slice(fm[0].length) : url);
    }
    if (urls.length) job.log(job.frames ? `Guru Studio: ${urls.length === 2 ? '1º e último quadro enviados' : '1º quadro enviado'}` : `Guru Studio: ${urls.length} referência(s) enviada(s)`);
    const frameUrls = job.frames ? { inicio: urls[0], fim: urls[1] } : undefined;

    /* o id do modelo pode mudar de provedor na conta (ex.: akool-pixverse-v6 → byte-pixverse-v6): aceita o outro provedor só se ele
       faz o que a cena pede (nº de referências, duração) — o PixVerse V6 do Byte, p.ex., não aceita referências nem 10 s;
       a página troca um id que não conhece pelo modelo padrão (Kling) sem avisar — isso nunca pode passar */
    const pm = await evalIn<{ id: string | null; max: number } | null>(cdp, session, `(() => { try {
      if (typeof STUDIO_MODELS === 'undefined') return null;
      const want = ${JSON.stringify(modelId)}; const ok = (m) => m && (typeof isModelPlatformBlocked !== 'function' || !isModelPlatformBlocked(m));
      const norm = (typeof LEGACY_MODEL_ID_MAP !== 'undefined' && LEGACY_MODEL_ID_MAP[want]) || want; const tail = (x) => x.replace(/^[a-z]+-/, '');
      const nRefs = ${urls.length}, frames = ${job.frames ? 'true' : 'false'}, secs = ${image ? 0 : seconds};
      const fits = (x) => (frames ? (x.maxFrames ?? 2) >= nRefs : (nRefs === 0 || (x.maxElements ?? 3) >= nRefs)) && (!secs || !Array.isArray(x.durations) || x.durations.includes(secs));
      const m = [STUDIO_MODELS.find((x) => x.id === norm)].filter(ok)[0] || STUDIO_MODELS.find((x) => tail(x.id) === tail(norm) && ok(x) && fits(x));
      return { id: m ? m.id : null, max: m && typeof getModelMaxPromptChars === 'function' ? Number(getModelMaxPromptChars(m)) || 0 : 0 };
    } catch (e) { return null; } })()`).catch(() => null);
    if (pm && !pm.id) throw new Error(`Guru Studio: o modelo ${modelId} não existe mais na conta`);
    const pageId = pm?.id ?? modelId;
    if (pageId !== modelId) job.log(`Guru Studio: ${modelId} não existe mais — usando o mesmo modelo por outro provedor (${pageId})`);
    if (pm?.max && prompt.length > pm.max) { job.log(`Guru Studio: este modelo aceita até ${pm.max} caracteres — prompt de ${prompt.length} cortado`); prompt = guruFit(prompt, pm.max - 20); }
    const before = new Set((await evalIn<Sol[]>(cdp, session, LIST)).map((s) => s.id));
    /* o pedido é montado pela PRÓPRIA página (cada modelo tem campos próprios), com o modelo, as referências, a proporção e a duração;
       sem o montador da página (mudou), vai o formato conhecido do Byte */
    const built = await evalIn<Record<string, unknown> | null>(cdp, session, `(() => {
      try {
        if (typeof buildRequestPayload !== 'function' || typeof getModelById !== 'function' || (getModelById(${JSON.stringify(pageId)}) || {}).id !== ${JSON.stringify(pageId)}) return null;
        const inp = document.getElementById('studioPromptInput'); const old = { id: selectedModelId, v: inp.value, slots: Object.assign({}, refSlots), mode: typeof refMode !== 'undefined' ? refMode : undefined };
        selectedModelId = ${JSON.stringify(pageId)}; inp.value = 'x';
        for (const k of Object.keys(refSlots)) refSlots[k] = null;
        const fr = ${JSON.stringify(frameUrls ?? null)};
        if (fr) { refSlots.inicio = fr.inicio || null; refSlots.fim = fr.fim || null; if (typeof refMode !== 'undefined') refMode = 'frames'; }
        else { ${JSON.stringify(urls)}.forEach((u, i) => { refSlots['elemento' + (i + 1)] = u; }); if (typeof refMode !== 'undefined') refMode = 'elements'; }
        const p = buildRequestPayload();
        selectedModelId = old.id; inp.value = old.v; for (const k of Object.keys(refSlots)) refSlots[k] = old.slots[k] ?? null; if (old.mode !== undefined) refMode = old.mode;
        return p;
      } catch (e) { return null; }
    })()`).catch(() => null);
    let payload = built ?? guruPayload(prompt, urls, m, aspect, seconds, job.audio !== false, frameUrls);
    payload['prompt'] = prompt;
    const cfg = (payload['configuracoes'] ??= {}) as Record<string, unknown>;
    cfg['aspect_ratio'] = aspect;
    if (!image) { cfg['duration'] = seconds; cfg['motion_has_audio'] = job.audio !== false; }
    if (built) job.log(`Guru Studio: pedido montado pela página (${String(cfg['studio_model_name'] ?? modelId)})`);
    if (built && cfg['studio_model_id'] && cfg['studio_model_id'] !== pageId) throw new Error(`Guru Studio: a página montou o pedido em outro modelo (${String(cfg['studio_model_name'])}) em vez de ${pageId} — não enviado`);
    const post = () => evalIn<{ ok: boolean; status: number; data: Record<string, unknown> }>(cdp, session, `fetch('/api/solicitacoes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: ${JSON.stringify(JSON.stringify(payload))} }).then(async (r) => ({ ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) }))`);
    let sent = await post();
    /* a página montou o pedido com uma imagem de um envio anterior que expirou (Knockout ep1 s22): as nossas acabaram de subir —
       reenvia NO MESMO MODELO no formato conhecido, só com elas */
    if (built && !sent.ok && /envio anterior|expirou/i.test(String(sent.data['error'] ?? sent.data['message'] ?? ''))) {
      job.log('Guru Studio: a página usou uma referência expirada — reenviando no mesmo modelo só com as imagens desta cena');
      payload = guruPayload(prompt, urls, m, aspect, seconds, job.audio !== false, frameUrls);
      payload['prompt'] = prompt;
      const c2 = (payload['configuracoes'] ??= {}) as Record<string, unknown>;
      c2['aspect_ratio'] = aspect; if (!image) { c2['duration'] = seconds; c2['motion_has_audio'] = job.audio !== false; }
      c2['studio_model_id'] ??= cfg['studio_model_id']; c2['studio_model_name'] ??= cfg['studio_model_name'];
      sent = await post();
    }
    /* a conta já tem um pedido gerando (às vezes fora da lista): espera a vez e reenvia NO MESMO MODELO, em vez de trocar */
    for (const t1 = Date.now(); guruBusy(sent) && Date.now() - t1 < GURU_BUSY_WAIT_MS;) {
      job.log('Guru Studio: a conta já tem um pedido gerando — esperando a vez para enviar no mesmo modelo…');
      await sleep(30_000, job.signal);
      sent = await post();
    }
    /* o modelo tem limite de caracteres menor que o geral (ex.: PixVerse 2.500): corta no limite dele e reenvia NO MESMO MODELO, sem trocar */
    for (let k = 0; k < 2 && !sent.ok; k++) {
      const lim = /no m[aá]ximo ([\d.]+) caracteres/i.exec(String(sent.data['error'] ?? sent.data['message'] ?? ''));
      const max = lim ? Number(lim[1].replace(/\./g, '')) - 20 : 0;
      if (!max || max >= prompt.length) break;
      job.log(`Guru Studio: este modelo aceita até ${max + 20} caracteres — prompt de ${prompt.length} cortado e reenviado no mesmo modelo`);
      prompt = guruFit(prompt, max);
      payload['prompt'] = prompt;
      sent = await post();
    }
    if (!sent.ok || sent.data['success'] === false) throw new Error(`Guru Studio recusou o pedido (${sent.status}): ${String(sent.data['error'] ?? sent.data['message'] ?? '').slice(0, 200)}`);
    const sentId = Number((sent.data['solicitacao'] as { id?: number } | undefined)?.id ?? sent.data['id']) || undefined;
    job.log(`Guru Studio: pedido enviado (${String(cfg['studio_model_name'] ?? job.spec?.name ?? m.name)}, ${aspect}${image ? '' : `, ${seconds} s`}, ${prompt.length} caracteres${sentId ? `, #${sentId}` : ''}) — gerando…`);
    if (sentId) { try { fs.mkdirSync(path.dirname(job.dest), { recursive: true }); fs.writeFileSync(pend, JSON.stringify({ id: sentId, at: Date.now(), model: modelId })); } catch { /* só a recuperação fica sem o registro */ } }

    /* acompanha o histórico até o clipe ficar pronto */
    const deadline = Date.now() + (job.timeoutMs ?? 30 * 60_000);
    const head = prompt.slice(0, 120);
    const tSent = Date.now();
    while (Date.now() < deadline) {
      await sleep(8000, job.signal);
      const list = await evalIn<Sol[]>(cdp, session, LIST, 30_000).catch(() => undefined);
      if (!list) continue;
      mine = (sentId ? list.find((s) => s.id === sentId) : undefined) ?? list.find((s) => !before.has(s.id) && (s.prompt ?? '').startsWith(head));
      /* o Guru respondeu com um número mas a geração nunca entrou na lista da conta (s14 da parte 1, #920000608: a conta ficou livre
         e o app esperou 30 min por nada) — depois de 4 min sem aparecer e sem nada gerando, o pedido é dado como perdido e vai de novo */
      if (!mine && Date.now() - tSent > GURU_LOST_MS && !list.some((s) => s.status === 'gerando')) {
        fs.rmSync(pend, { force: true });
        throw new Error(`Guru Studio: o pedido${sentId ? ` #${sentId}` : ''} não apareceu na lista da conta — o Guru não criou a geração`);
      }
      if (!mine) continue;
      if (mine.status === 'erro') throw new Error(`Guru Studio: a geração #${mine.id} falhou — ${mine.erro_mensagem || 'sem motivo informado'}`);
      if (mine.status === 'gerado' && mine.resultado_url) break;
    }
    if (!mine?.resultado_url) throw new Error('Guru Studio: o vídeo não ficou pronto a tempo');
    }

    /* baixa pela própria página (mesma sessão) */
    const data = await evalIn<string>(cdp, session, `fetch(${JSON.stringify(mine.resultado_url)}).then((r) => { if (!r.ok) throw new Error('download ' + r.status); return r.arrayBuffer(); }).then((buf) => {
      const u8 = new Uint8Array(buf); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); })`, 300_000);
    const buf = Buffer.from(data, 'base64');
    if (buf.length < (image ? 2000 : 10_000)) throw new Error('Guru Studio: o arquivo baixado veio vazio');
    fs.mkdirSync(path.dirname(job.dest), { recursive: true });
    fs.writeFileSync(job.dest, buf);
    fs.rmSync(pend, { force: true });
    job.log(`Guru Studio: ${image ? 'imagem' : 'clipe'} #${mine.id} baixado (${(buf.length / 1e6).toFixed(1)} MB)`);
    return job.dest;
  } finally {
    guruTabsInUse--;
    cdp.close();
  }
}
