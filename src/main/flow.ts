import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { createHash } from 'node:crypto';
import WebSocket from 'ws';

/*
 * Google Flow como executor de imagem/vídeo, no navegador da conta (Automações).
 * O navegador é aberto normalmente (o login é feito pelo usuário) com a porta de
 * depuração local; o app se conecta por CDP, abre o Flow numa aba, digita o prompt
 * com eventos de teclado reais, envia e baixa a primeira mídia nova que aparecer.
 * Se algo na interface do Flow mudar, o executor grava um diagnóstico
 * (flow-debug.json + flow-debug.png) para ajustar os seletores.
 */

type Json = Record<string, unknown>;

/** Cliente CDP mínimo (WebSocket): comandos com sessão "flatten". */
export class Cdp {
  private id = 0;
  private pending = new Map<number, { res: (v: Json) => void; rej: (e: Error) => void }>();
  /** ouvintes de eventos do CDP (ex.: Page.fileChooserOpened) */
  private listeners = new Set<(method: string, params: Json, sessionId?: string) => void>();
  private constructor(private ws: WebSocket) {
    ws.on('message', (data) => {
      const m = JSON.parse(String(data)) as { id?: number; result?: Json; error?: { message: string }; method?: string; params?: Json; sessionId?: string };
      if (m.id === undefined) { if (m.method) for (const l of this.listeners) { try { l(m.method, m.params ?? {}, m.sessionId); } catch { /* ouvinte com erro */ } } return; }
      const p = this.pending.get(m.id); if (!p) return;
      this.pending.delete(m.id);
      if (m.error) p.rej(new Error(m.error.message)); else p.res(m.result ?? {});
    });
    ws.on('close', () => { for (const p of this.pending.values()) p.rej(new Error('conexão com o navegador fechada')); this.pending.clear(); });
  }
  static async connect(port: number): Promise<Cdp> {
    let info: { webSocketDebuggerUrl?: string };
    try { info = await (await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(5000) })).json() as typeof info; }
    catch { throw new Error(`o navegador da conta não está aberto com a porta de automação (${port}). Feche o navegador da conta e use "Abrir Flow" de novo.`); }
    if (!info.webSocketDebuggerUrl) throw new Error('navegador sem endpoint de automação');
    const ws = new WebSocket(info.webSocketDebuggerUrl, { perMessageDeflate: false, maxPayload: 512 * 1024 * 1024 });
    await new Promise<void>((res, rej) => { ws.once('open', () => res()); ws.once('error', rej); });
    return new Cdp(ws);
  }
  send(method: string, params: Json = {}, sessionId?: string, timeoutMs = 60_000): Promise<Json> {
    const id = ++this.id;
    return new Promise((res, rej) => {
      const t = setTimeout(() => { this.pending.delete(id); rej(new Error(`tempo esgotado em ${method}`)); }, timeoutMs);
      this.pending.set(id, { res: (v) => { clearTimeout(t); res(v); }, rej: (e) => { clearTimeout(t); rej(e); } });
      this.ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  }
  /** espera um evento do CDP (opcionalmente de uma sessão) até `timeoutMs`; undefined se não vier */
  waitEvent(method: string, sessionId: string | undefined, timeoutMs: number): Promise<Json | undefined> {
    return new Promise((res) => {
      const l = (m: string, p: Json, s?: string) => { if (m === method && (!sessionId || s === sessionId)) { clearTimeout(t); this.listeners.delete(l); res(p); } };
      const t = setTimeout(() => { this.listeners.delete(l); res(undefined); }, timeoutMs);
      this.listeners.add(l);
    });
  }
  close() { try { this.ws.close(); } catch { /* já fechado */ } }
}

/** Avalia JS na página e devolve o valor (promessas são aguardadas). */
async function evaluate<T>(cdp: Cdp, session: string, expression: string, timeoutMs = 60_000): Promise<T> {
  const r = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }, session, timeoutMs) as { result?: { value?: T }; exceptionDetails?: { exception?: { description?: string }; text?: string } };
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description?.split('\n')[0] ?? r.exceptionDetails.text ?? 'erro na página');
  return r.result?.value as T;
}

/* ── funções que rodam DENTRO da página do Flow (texto puro, sem dependências) ── */
const PAGE_HELPERS = String.raw`
  const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 4 && r.height > 4 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const txt = (el) => ((el.getAttribute('aria-label') || '') + ' ' + (el.innerText || el.textContent || '') + ' ' + (el.getAttribute('title') || '')).replace(/\s+/g, ' ').trim();
  const clickables = () => [...document.querySelectorAll('button, [role=button], [role=option], [role=menuitem], [role=tab], [role=combobox], a, li')].filter(vis);
  const findBtn = (re) => clickables().find((el) => re.test(txt(el)));
  const editor = () => [...document.querySelectorAll('[contenteditable][role=textbox], .ProseMirror, textarea')].filter(vis)[0];
  const inputs = () => [...document.querySelectorAll('textarea, [contenteditable=true], [contenteditable=""], input[type=text]')].filter(vis);
  const medias = () => [...document.querySelectorAll('video, img')].filter((m) => { const r = m.getBoundingClientRect(); const src = m.currentSrc || m.src || (m.querySelector && m.querySelector('source') && m.querySelector('source').src) || ''; return Math.max(r.width, r.height) >= 120 && Math.min(r.width, r.height) >= 60 && src && !/^data:image\/svg|\.svg(\?|$)|googleusercontent\.com\/a\/|avatar|logo/i.test(src); }).map((m) => ({ tag: m.tagName === 'IMG' && /miniatura do v[ií]deo|video thumbnail|thumbnail of (the )?video|generated video/i.test(m.alt || '') ? 'vthumb' : m.tagName.toLowerCase(), src: m.currentSrc || m.src || (m.querySelector('source') || {}).src, w: m.naturalWidth || m.videoWidth || 0, h: m.naturalHeight || m.videoHeight || 0 }));
`;

/* IMAGENS JÁ BAIXADAS: a grade do Flow recarrega itens antigos aos poucos, às vezes 20 s depois do pedido. O conteúdo
   (sha1) de todo resultado entregue fica guardado; um "resultado" idêntico a um já baixado é item antigo, nunca a geração nova.
   No teste niji o mesmo retrato antigo (rapaz de fones) veio duas vezes, em pedidos de ALBRECHT e de ISOLDE. */
const SEEN_FILE = path.join(os.tmpdir(), 'filmforge-flow-seen.json');
const sha1 = (b: Buffer) => createHash('sha1').update(b).digest('hex');
interface Seen { h: string; s?: number[] }
function seenList(): Seen[] { try { const v = JSON.parse(fs.readFileSync(SEEN_FILE, 'utf8')); return Array.isArray(v) ? v.map((x) => (typeof x === 'string' ? { h: x } : x)) : []; } catch { return []; } }
/** O conteúdo já foi entregue antes? Mesmo arquivo (sha1) ou, no app, a mesma imagem reduzida a 16×16 (outra compressão). */
export function flowSeenBefore(b: Buffer): boolean {
  const h = sha1(b), list = seenList();
  if (list.some((x) => x.h === h)) return true;
  const sig = graySig(b);
  return !!sig && list.some((x) => !!x.s && sameSig(sig, x.s, 6));
}
export function rememberFlowResult(b: Buffer): void {
  const h = sha1(b), sig = graySig(b);
  const all = seenList().filter((x) => x.h !== h); all.push({ h, ...(sig ? { s: sig.map((v) => Math.round(v)) } : {}) });
  try { fs.writeFileSync(SEEN_FILE, JSON.stringify(all.slice(-2000))); } catch { /* sem disco: segue */ }
}

/** Tempo mínimo entre o envio e o resultado: mídia "nova" antes disso não é desta geração. */
export const FLOW_MIN_GEN_MS = 14_000;

/** Estado da página: login, campo de prompt, mídias atuais (para detectar as novas). */
const PROBE = `(() => { ${PAGE_HELPERS}
  const url = location.href;
  const loggedOut = /accounts\\.google\\.com|\\/about(\\b|$)|signin/i.test(url) || !!findBtn(/^(fazer login|sign in|entrar)$/i);
  return { url, loggedOut, hasInput: !!editor(), medias: medias().map((m) => m.src) };
})()`;

/** Abre/cria um projeto se ainda não houver o campo do agente. */
const ENSURE_PROJECT = `(async () => { ${PAGE_HELPERS}
  if (editor()) return 'ok';
  const b = findBtn(/novo projeto|new project|criar projeto|create project|começar|get started|start creating|criar com o flow|create with flow/i);
  if (b) b.click();
  for (let i = 0; i < 20 && !editor(); i++) await new Promise((r) => setTimeout(r, 500));
  return editor() ? 'ok' : 'sem-campo';
})()`;

/**
 * Configurações do projeto (botão "Configurações · tune"): proporção e quantidade x1 da mídia pedida
 * e "Confirmar antes de gerar: Nunca" — a automação já decidiu gerar; com "Sempre" o agente para e pergunta.
 */
const configure = (media: 'image' | 'video', aspect: string, model?: string) => `(async () => { ${PAGE_HELPERS}
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  /* tela nova (nov/2026): chip "Gatilho de configurações" na barra do pedido ("Nano Banana 2.1 ▭ x2") abre um popover
     com Imagem/Vídeo, 16:9·4:3·1:1·3:4·9:16 e x1..x4. O click() simples não abre: precisa da sequência de ponteiro. */
  const press = (el) => { const r = el.getBoundingClientRect(); const o = { bubbles: true, cancelable: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, button: 0, pointerId: 1, pointerType: 'mouse', isPrimary: true };
    for (const t of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) el.dispatchEvent(t.startsWith('pointer') ? new PointerEvent(t, o) : new MouseEvent(t, o)); };
  const trig = [...document.querySelectorAll('button')].filter(vis).find((x) => /Gatilho de configura|settings trigger/i.test(x.getAttribute('aria-label') || '') || /crop_\\d+_\\d+|crop_square|crop_portrait|crop_landscape/.test(x.innerText || ''));
  if (trig) {
    const out = [];
    press(trig); await wait(900);
    const opt = (re) => [...document.querySelectorAll('button, [role=tab], [role=radio], [role=option]')].filter(vis).find((x) => x !== trig && re.test((x.innerText || x.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim()));
    const tab = opt(${media === 'image' ? '/(^|\\s)(Imagem|Image)$/i' : '/(^|\\s)(V[ií]deo|Video)$/i'}); if (tab) { press(tab); await wait(400); out.push(${JSON.stringify(media)}); }
    /* trocar de Vídeo para Imagem (ou o contrário) redesenha e FECHA o popover: sem as opções de proporção visíveis, abre de novo
       (o pedido 9:16 saía em 16:9 e o app esperava até o tempo limite por uma imagem em pé) */
    if (!opt(/(^|\\s)(16:9|9:16|1:1)$/) && !opt(/^x1$/i)) { press(trig); await wait(900); }
    const ar = opt(new RegExp('(^|\\\\s)' + ${JSON.stringify(aspect)}.replace(':', '\\\\:') + '$')); if (ar) { press(ar); await wait(300); out.push(${JSON.stringify(aspect)}); }
    const one = opt(/^x1$/i); if (one) { press(one); await wait(300); out.push('x1'); }
    const modelName = ${JSON.stringify(model || '')};
    if (${JSON.stringify(media)} === 'video' && /lite/i.test(modelName)) {
      const m = clickables().filter((x) => /veo\\s*3/i.test(txt(x)) && /lite/i.test(txt(x)))[0];
      if (m) { press(m); await wait(600); out.push('veo3-lite'); }
    }
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
    await wait(400);
    const now = (trig.innerText || '').replace(/\\s+/g, ' ');
    return (out.join(', ') || 'popover sem opções') + ' → ' + now;
  }
  const b = [...document.querySelectorAll('button')].filter(vis).find((x) => /^Configura|^Settings/i.test(x.getAttribute('aria-label') || '') && /tune/.test(x.innerText || ''));
  if (!b) return 'sem-configurações';
  b.click(); await new Promise((r) => setTimeout(r, 1200));
  const out = [];
  const pick = (re, val) => { const g = [...document.querySelectorAll('[aria-label]')].find((x) => re.test(x.getAttribute('aria-label'))); if (!g) return;
    const r = [...g.querySelectorAll('[role=radio]')].find((x) => (x.innerText || '').replace(/\\s+/g, ' ').includes(val)); if (!r) return;
    if (r.getAttribute('aria-checked') !== 'true') r.click(); out.push(val); };
  ${media === 'image'
    ? `pick(/Propor.*imagens|aspect.*image/i, ${JSON.stringify(aspect)}); pick(/Quantidade.*imagens|number.*images/i, 'x1');`
    : `pick(/Propor.*v[ií]deo|aspect.*video/i, ${JSON.stringify(aspect)}); pick(/Quantidade.*v[ií]deos|number.*videos/i, 'x1');`}
  const modelName = ${JSON.stringify(model || '')};
  if (${JSON.stringify(media)} === 'video' && /lite/i.test(modelName)) {
    const m = [...document.querySelectorAll('button, [role=radio], [role=option], [role=tab], [role=menuitem]')].filter(vis).find((x) => /veo\\s*3/i.test(txt(x)) && /lite/i.test(txt(x)));
    if (m) { if (m.getAttribute('aria-checked') !== 'true') m.click(); out.push('veo3-lite'); }
  }
  const never = [...document.querySelectorAll('mat-radio-button, [role=radio], label')].filter(vis).find((x) => /^(Nunca|Never)\\b/.test((x.innerText || '').trim()));
  if (never) { const inp = never.querySelector('input') || never; if (!(inp.checked || never.getAttribute('aria-checked') === 'true')) inp.click(); out.push('sem confirmação'); }
  /* o painel é uma gaveta com "Salvar": só ao salvar ele fecha e o campo do agente volta */
  const save = [...document.querySelectorAll('button')].filter(vis).find((x) => /^(Salvar|Save)$/i.test((x.innerText || '').trim()));
  if (save) { save.click(); out.push('salvo'); }
  else { const close = [...document.querySelectorAll('button')].filter(vis).find((x) => /^(close|Fechar|Close)$/i.test((x.innerText || x.getAttribute('aria-label') || '').trim())); if (close) close.click(); }
  for (let i = 0; i < 12 && !editor(); i++) await new Promise((r) => setTimeout(r, 250));
  return out.join(', ') || 'nada mudou';
})()`;

/** Centro do campo do agente (o ProseMirror só aceita texto depois de um clique real). */
const EDITOR_POINT = `(() => { ${PAGE_HELPERS}
  const e = editor(); if (!e) return null;
  e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect();
  return { x: r.x + Math.min(40, r.width / 2), y: r.y + r.height / 2 };
})()`;

/** Clica em enviar/gerar (ou devolve false para tentar Enter). */
/** Centro da seta de envio ("Iniciar geração") visível, a mais próxima do campo do agente. */
const SEND_POINT = `(() => { ${PAGE_HELPERS}
  const e = editor(); const er = e ? e.getBoundingClientRect() : null;
  const cands = [...document.querySelectorAll('button')].filter(vis).filter((x) => /Iniciar gera|Start generat|^Enviar|^Send/i.test(x.getAttribute('aria-label') || '') || /^arrow_(forward|upward)$/.test((x.innerText || '').trim()));
  if (!cands.length) return null;
  const dist = (b) => { if (!er) return 0; const r = b.getBoundingClientRect(); return Math.hypot(r.x - er.right, r.y - er.bottom); };
  const b = cands.sort((a, c) => dist(a) - dist(c))[0];
  const r = b.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2, disabled: !!b.disabled || b.getAttribute('aria-disabled') === 'true' };
})()`;

const SUBMIT = `(() => { ${PAGE_HELPERS}
  const go = [...document.querySelectorAll('button')].find((x) => /Iniciar gera|Start generat/i.test(x.getAttribute('aria-label') || ''));
  if (go) { if (go.disabled) return false; go.click(); return true; }
  const b = clickables().filter((el) => !el.disabled && el.getAttribute('aria-disabled') !== 'true')
    .find((el) => /^(arrow_forward|send)$|gerar|generate|criar$|create$|enviar|submit|send/i.test(txt(el)) && txt(el).length < 40);
  if (b) { b.click(); return true; }
  return false;
})()`;

/** Baixa a mídia (http ou blob) pela própria página e devolve base64. */
const fetchMedia = (src: string) => `(async () => {
  const r = await fetch(${JSON.stringify(src)}, { credentials: 'include' });
  if (!r.ok) throw new Error('download HTTP ' + r.status);
  const b = await r.blob();
  const data = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result)); fr.onerror = rej; fr.readAsDataURL(b); });
  return { type: b.type, data: data.slice(data.indexOf(',') + 1) };
})()`;

/** Diagnóstico da interface (para ajustar seletores quando o Flow muda). */
const DIAG = `(() => { ${PAGE_HELPERS}
  return { url: location.href, title: document.title,
    editor: !!editor(), inputs: inputs().map((e) => ({ tag: e.tagName, ph: e.getAttribute('placeholder') || e.getAttribute('aria-label') || '' })),
    buttons: clickables().slice(0, 160).map((e) => ({ tag: e.tagName.toLowerCase(), role: e.getAttribute('role') || '', text: txt(e).slice(0, 80), state: e.getAttribute('aria-selected') || e.getAttribute('data-state') || '' })).filter((b) => b.text),
    medias: medias().slice(0, 20) };
})()`;

export interface FlowJob {
  port: number; flowUrl: string; prompt: string; media: 'image' | 'video'; dest: string; timeoutSec: number; signal?: AbortSignal; log: (l: string) => void; debugDir?: string;
  /** pasta de downloads do navegador da conta: no layout novo o vídeo é baixado pelo botão "Baixar mídia" */
  downloadsDir?: string;
  /** proporção do projeto (16:9, 9:16, 1:1, 4:5) e duração do vídeo */
  aspect?: string; seconds?: number;
  /** modelo de vídeo no Flow (ex.: 'veo3-lite' → Veo 3.1 Lite). Selecionado na UI e citado no prompt. */
  model?: string;
  /** projeto do Flow já usado por esta conta (abre direto nele) e aviso do projeto atual para lembrar */
  projectUrl?: string; onProject?: (url: string) => void;
  /** folhas/retratos dos personagens da cena (na ordem em que aparecem): enviadas como referência antes do pedido */
  refs?: Array<{ name: string; file: string }>;
}

/** Com referências, o pedido diz quem é quem (a ordem dos anexos = a ordem dos personagens). Função pura. */
export function flowRefsText(refs: Array<{ name: string }> | undefined): string {
  if (!refs?.length) return '';
  const style = refs.filter((r) => /MODELO DA THUMBNAIL/i.test(r.name)), cast = refs.filter((r) => !/MODELO DA THUMBNAIL/i.test(r.name));
  const idx = (r: { name: string }) => refs.indexOf(r) + 1;
  return (style.length ? ` A imagem ${style.map(idx).join(', ')} anexada é o MODELO DE ESTILO da thumbnail: copie composição, tipografia, cores e acabamento, não o conteúdo nem os textos dela.` : '') +
    (cast.length ? ` Use as imagens anexadas como referência de personagem (mesmo rosto, cabelo, corpo e roupa): ${cast.map((r) => `imagem ${idx(r)} = ${r.name}`).join('; ')}.` : '');
}
/** A mídia tem a orientação pedida? (sem tamanho ainda = aceita; 1:1 aceita qualquer). Função pura. */
export function orientationOk(aspect: string | undefined, w = 0, h = 0): boolean {
  if (!w || !h || !aspect) return true;
  /* só recusa a orientação OPOSTA (deitada num pedido em pé e vice-versa); quadrado passa */
  if (aspect === '9:16' || aspect === '4:5' || aspect === '3:4') return w <= h;
  if (aspect === '16:9' || aspect === '4:3') return h <= w;
  return true;
}

/** Proporções que o Flow oferece: imagem 16:9/4:3/1:1/3:4/9:16; vídeo 16:9/9:16. */
export function flowAspect(media: 'image' | 'video', aspect = '16:9'): string {
  if (media === 'video') return aspect === '9:16' || aspect === '4:5' ? '9:16' : '16:9';
  return aspect === '4:5' ? '3:4' : ['16:9', '9:16', '1:1'].includes(aspect) ? aspect : '16:9';
}
/** O Flow agora é um agente: o pedido diz o que gerar (1 mídia, proporção, duração). */
/** Porta do navegador → até quando o limite diário do modelo de imagem padrão (Nano Banana 3) acabou nessa conta. */
/* guardado em disco: outro processo (o app, uma execução avulsa, a próxima tentativa) também sabe que o limite acabou */
const LIMIT_FILE = path.join(os.tmpdir(), 'filmforge-flow-limites.json');
const imageLimitUntil = new Map<number, number>();
try { for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(LIMIT_FILE, 'utf8')) as Record<string, number>)) imageLimitUntil.set(Number(k), v); } catch { /* sem registro */ }
/** O agente avisou que o limite diário acabou: as próximas imagens desta conta pedem o Nano Banana 2.1 (por 6 h). */
export function markImageLimit(port: number, now = Date.now()): void {
  imageLimitUntil.set(port, now + 6 * 3600_000);
  try { fs.writeFileSync(LIMIT_FILE, JSON.stringify(Object.fromEntries(imageLimitUntil))); } catch { /* só em memória */ }
}
export const imageLimitReached = (port: number | undefined, now = Date.now()): boolean => !!port && (imageLimitUntil.get(port) ?? 0) > now;

export function flowPrompt(job: Pick<FlowJob, 'prompt' | 'media' | 'aspect' | 'seconds' | 'model'> & { port?: number }): string {
  const a = flowAspect(job.media, job.aspect);
  const model = job.media === 'video' && /lite/i.test(job.model || '') ? ' Use o modelo Veo 3.1 Lite (Veo3 Lite) — não use Veo 3.1 Pro nem outro modelo.' : '';
  const imgModel = job.media === 'image' && imageLimitReached(job.port) ? ' Use o modelo Nano Banana 2.1 (o limite diário do Nano Banana 3 acabou) — gere direto, sem perguntar.' : '';
  return job.media === 'image'
    ? `Gere 1 imagem na proporção ${a}, sem texto escrito na imagem:${imgModel} ${job.prompt}`
    : `Gere 1 vídeo de ${Math.max(4, Math.min(10, Math.round(job.seconds ?? 8)))} segundos na proporção ${a}, sem texto na tela:${model} ${job.prompt}`;
}

/** Gera UMA mídia no Flow e grava em `dest` (extensão ajustada ao tipo baixado). */
export async function flowGenerate(job: FlowJob): Promise<string> {
  const cdp = await Cdp.connect(job.port);
  let session = '';
  let targetId = '';
  const dbg = async (why: string) => {
    if (!job.debugDir || !session) return;
    try {
      fs.mkdirSync(job.debugDir, { recursive: true });
      const d = await evaluate<Json>(cdp, session, DIAG, 15_000);
      fs.writeFileSync(path.join(job.debugDir, 'flow-debug.json'), JSON.stringify({ why, at: new Date().toISOString(), ...d }, null, 2));
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png' }, session, 20_000) as { data?: string };
      if (shot.data) fs.writeFileSync(path.join(job.debugDir, 'flow-debug.png'), Buffer.from(shot.data, 'base64'));
      job.log(`diagnóstico do Flow gravado em ${job.debugDir} (flow-debug.json/.png)`);
    } catch { /* sem diagnóstico */ }
  };
  const abort = () => { void cdp.send('Target.closeTarget', { targetId }).catch(() => {}); cdp.close(); };
  job.signal?.addEventListener('abort', abort, { once: true });
  try {
    const t = await cdp.send('Target.createTarget', { url: job.projectUrl || job.flowUrl }) as { targetId: string };
    targetId = t.targetId;
    /* abas de projeto do Flow que ficaram abertas (pedido interrompido, card aberto) mantinham o foco da janela e a nova ficava
       "sem foco". Fecha as OUTRAS só depois de abrir a nova: fechar antes podia fechar a última aba — e a janela —, e a aba
       nova nascia numa janela sem foco onde os cliques reais não chegavam. Os pedidos desta conta são um por vez. */
    try {
      const { targetInfos } = await cdp.send('Target.getTargets', {}) as { targetInfos: Array<{ targetId: string; type: string; url: string }> };
      for (const ti of targetInfos.filter((x) => x.type === 'page' && x.targetId !== targetId && /flow\.google\.com\/project\/|labs\.google\/fx\/.*\/project\//.test(x.url))) {
        await cdp.send('Target.closeTarget', { targetId: ti.targetId }).catch(() => {});
      }
    } catch { /* sem a lista: segue */ }
    /* janela minimizada não recebe os cliques reais (configurações, foco, envio): restaura */
    try {
      const w = await cdp.send('Browser.getWindowForTarget', { targetId }) as { windowId: number; bounds?: { windowState?: string } };
      if (w.bounds?.windowState === 'minimized') await cdp.send('Browser.setWindowBounds', { windowId: w.windowId, bounds: { windowState: 'normal' } });
    } catch { /* sem a janela: segue */ }
    session = (await cdp.send('Target.attachToTarget', { targetId, flatten: true }) as { sessionId: string }).sessionId;
    await cdp.send('Page.enable', {}, session);
    await cdp.send('Page.bringToFront', {}, session);
    /* a página age como focada e ativa mesmo com a tela travada ou a janela coberta (o Chrome pode ter sido aberto sem as
       opções anti-pausa — ex.: o navegador em que o usuário fez login) */
    await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true }, session).catch(() => {});
    await cdp.send('Page.setWebLifecycleState', { state: 'active' }, session).catch(() => {});
    const deadline = Date.now() + job.timeoutSec * 1000;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    // 1) página carregada e logada
    let probe = { url: '', loggedOut: false, hasInput: false, medias: [] as string[] };
    for (let i = 0; i < 40; i++) {
      await wait(1000);
      try { probe = await evaluate<typeof probe>(cdp, session, PROBE, 10_000); } catch { continue; }
      if (probe.loggedOut || probe.hasInput || i > 12) break;
    }
    if (probe.loggedOut) { await dbg('sem login'); throw new Error('a conta não está logada no Flow: em Automações use "Entrar no Google" e depois abra o Flow uma vez'); }
    if ((await evaluate<string>(cdp, session, ENSURE_PROJECT, 25_000)) !== 'ok') { await dbg('campo de prompt não encontrado'); throw new Error('não encontrei o campo do agente do Flow (diagnóstico gravado)'); }
    const here = await evaluate<string>(cdp, session, 'location.href', 5000);
    if (/\/project\//.test(here)) job.onProject?.(here);
    // 2) configurações: proporção, quantidade x1, sem pedido de confirmação
    /* layout novo (chip de configurações na barra do pedido): cliques REAIS — o clique simulado não troca Vídeo↔Imagem e a
       busca antiga pegava um card da grade ("...thumbnail image") no lugar da aba; layout antigo: o script de sempre */
    const cfgDone = (await configureReal(cdp, session, job.media, flowAspect(job.media, job.aspect), job.model).catch(() => null))
      ?? await evaluate<string>(cdp, session, configure(job.media, flowAspect(job.media, job.aspect), job.model), 15_000).catch((e) => `falhou (${(e as Error).message})`);
    job.log(`Flow: configurações → ${cfgDone}`);
    await wait(500);
    /* personagens: envia as folhas pelo campo de arquivo do Flow (melhor esforço — sem o campo, segue só com o texto) */
    let refsOk = 0;
    if (job.refs?.length) {
      try {
        await cdp.send('DOM.enable', {}, session);
        const doc = await cdp.send('DOM.getDocument', { depth: -1, pierce: true }, session) as { root: { nodeId: number } };
        const q = await cdp.send('DOM.querySelectorAll', { nodeId: doc.root.nodeId, selector: 'input[type=file]' }, session) as { nodeIds: number[] };
        const nodeId = q.nodeIds?.[0];
        const files = job.refs.map((r) => path.resolve(r.file));
        if (nodeId) {
          await cdp.send('DOM.setFileInputFiles', { nodeId, files }, session);
          refsOk = job.refs.length;
        } else {
          /* o campo de arquivo do Flow só existe depois de clicar em "adicionar/anexar": intercepta o seletor de arquivos
             do navegador, clica no botão e entrega as imagens ao seletor que abrir (sem janela do Windows) */
          await cdp.send('Page.enable', {}, session).catch(() => {});
          await cdp.send('Page.setInterceptFileChooserDialog', { enabled: true }, session).catch(() => {});
          for (let i = 0; i < files.length && i < 4; i++) {
            const opened = cdp.waitEvent('Page.fileChooserOpened', session, 9000);
            const at = await evaluate<string>(cdp, session, FLOW_ATTACH_CLICK, 10_000).catch(() => 'none');
            let clicked = 'none';
            if (at && at !== 'none') {
              await realClick(cdp, session, JSON.parse(at) as { x: number; y: number }); clicked = 'ok';
              await wait(800);
              const up = await evaluate<string>(cdp, session, FLOW_UPLOAD_ITEM, 5000).catch(() => '');
              if (up) await realClick(cdp, session, JSON.parse(up) as { x: number; y: number });
            }
            const ev = await opened as { backendNodeId?: number; mode?: string } | undefined;
            if (ev?.backendNodeId) {
              await cdp.send('DOM.setFileInputFiles', { backendNodeId: ev.backendNodeId, files: ev.mode === 'selectMultiple' ? files.slice(i) : [files[i]!] }, session);
              refsOk += ev.mode === 'selectMultiple' ? files.length - i : 1;
              await wait(2500);
              if (ev.mode === 'selectMultiple') break;
            } else {
              /* sem seletor: talvez o clique tenha criado o input — tenta de novo direto */
              const doc2 = await cdp.send('DOM.getDocument', { depth: -1, pierce: true }, session) as { root: { nodeId: number } };
              const q2 = await cdp.send('DOM.querySelectorAll', { nodeId: doc2.root.nodeId, selector: 'input[type=file]' }, session) as { nodeIds: number[] };
              if (q2.nodeIds?.[0]) { await cdp.send('DOM.setFileInputFiles', { nodeId: q2.nodeIds[0], files }, session); refsOk = files.length; }
              else job.log(`Flow: botão de anexo ${clicked === 'ok' ? 'clicado, mas o seletor não abriu' : 'não encontrado'}`);
              break;
            }
          }
          await cdp.send('Page.setInterceptFileChooserDialog', { enabled: false }, session).catch(() => {});
        }
        if (refsOk) {
          job.log(`Flow: ${refsOk} referência(s) enviada(s) (${job.refs.map((r) => r.name).join(', ')})`);
          /* aviso "Direitos de uso desta imagem" (o usuário autorizou o app a aceitar nos envios de referência): "Concordo" */
          for (let i = 0; i < 10; i++) {
            const at = await evaluate<string>(cdp, session, FLOW_RIGHTS_AGREE, 5000).catch(() => '');
            if (at) { await realClick(cdp, session, JSON.parse(at) as { x: number; y: number }); job.log('Flow: aviso de direitos de uso da imagem aceito'); await wait(1500); break; }
            await wait(500);
          }
          await wait(3000);   // o Flow sobe as imagens antes do pedido
          /* ESPERA O ENVIO TERMINAR: com a 2ª referência ainda em 99% a seta ficava desabilitada e o pedido não saía ("a seta não
             respondeu", ep1 microdrama s04/s05, 29/12) — aguarda sumir todo indicador de porcentagem de envio (até 3 min) */
          for (let i = 0; i < 90; i++) {
            const busy = await evaluate<number>(cdp, session, `(() => [...document.querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && /^\\s*\\d{1,3}\\s*%\\s*$/.test(n.textContent || '')) && (e.getBoundingClientRect().width > 0)).length)()`, 5000).catch(() => 0);
            if (!busy) { if (i) job.log(`Flow: envio das referências concluído (${i * 2} s)`); break; }
            if (i === 89) job.log('Flow: o envio das referências ainda mostra porcentagem depois de 3 min — segue mesmo assim');
            await wait(2000);
          }
        }
        else job.log('Flow: campo de anexo não encontrado — o pedido segue só com a descrição');
      } catch (e) { job.log(`Flow: não consegui anexar os personagens (${(e as Error).message.slice(0, 120)}) — segue só com o texto`); }
    }
    if (refsOk) job.prompt = job.prompt + flowRefsText(job.refs);
    const before = new Set((await evaluate<typeof probe>(cdp, session, PROBE, 10_000)).medias);
    // 3) prompt com teclado real e envio
    /* balão de informação de um card (o ponteiro parado em cima abre "Criação: … Nano Banana") cobre a caixa do pedido e
       rouba o foco: afasta o ponteiro para o canto do menu lateral e fecha balões com Esc antes de clicar no campo */
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 8, y: 8 }, session).catch(() => {});
    for (const type of ['keyDown', 'keyUp'] as const) await cdp.send('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }, session).catch(() => {});
    await wait(400);
    const pt = await evaluate<{ x: number; y: number } | null>(cdp, session, EDITOR_POINT, 10_000);
    if (!pt) { await dbg('foco no campo'); throw new Error('não consegui focar o campo do agente'); }
    for (const type of ['mousePressed', 'mouseReleased'] as const) await cdp.send('Input.dispatchMouseEvent', { type, x: pt.x, y: pt.y, button: 'left', clickCount: 1 }, session);
    await wait(250);
    /* SEGURANÇA: Ctrl+A + Backspace fora do campo seleciona e APAGA as mídias do projeto do Flow (aconteceu com um aviso
       aberto por cima: 54 itens foram para a lixeira). Só digita se o foco está num campo de texto e não há diálogo aberto. */
    let focusOk = await evaluate<string>(cdp, session, FLOW_FOCUS_CHECK, 5000).catch(() => 'erro');
    /* o clique não levou o foco (janela em segundo plano): foca a caixa do pedido direto e confere de novo */
    if (focusOk === 'sem foco') {
      await cdp.send('Page.bringToFront', {}, session).catch(() => {});
      await evaluate<boolean>(cdp, session, `(() => { ${PAGE_HELPERS} const e = editor(); if (!e) return false; e.focus(); return true; })()`, 5000).catch(() => false);
      await wait(300);
      focusOk = await evaluate<string>(cdp, session, FLOW_FOCUS_CHECK, 5000).catch(() => 'erro');
      if (focusOk === 'ok') job.log('Flow: foco no campo do pedido recuperado');
    }
    if (focusOk !== 'ok') { await dbg(`foco fora do campo (${focusOk})`); throw new Error(`o campo do agente do Flow não está com o foco (${focusOk}) — nada foi digitado`); }
    // limpa o que houver no campo (Ctrl+A, Backspace) e digita o pedido
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: 2 }, session);
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: 2 }, session);
    for (const type of ['keyDown', 'keyUp'] as const) await cdp.send('Input.dispatchKeyEvent', { type, key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 }, session);
    await cdp.send('Input.insertText', { text: flowPrompt(job).slice(0, 4000) }, session);
    await wait(600);
    /* envio: espera a seta "Iniciar geração" habilitar (o editor demora a avisar que há texto),
       clica com o mouse de verdade e confere que o campo esvaziou; senão, tenta de novo */
    const typed = await evaluate<string>(cdp, session, `(() => { ${PAGE_HELPERS} return (editor()?.innerText || '').trim(); })()`, 5000);
    if (!typed) { await dbg('texto não entrou no campo'); throw new Error('o texto não entrou no campo do agente'); }
    let sent = false;
    for (let attempt = 0; attempt < 3 && !sent; attempt++) {
      let btn: { x: number; y: number; disabled: boolean } | null = null;
      for (let i = 0; i < 24; i++) {
        btn = await evaluate<{ x: number; y: number; disabled: boolean } | null>(cdp, session, SEND_POINT, 5000);
        if (btn && !btn.disabled) break;
        await wait(250);
      }
      if (btn && !btn.disabled) {
        for (const type of ['mousePressed', 'mouseReleased'] as const) await cdp.send('Input.dispatchMouseEvent', { type, x: btn.x, y: btn.y, button: 'left', clickCount: 1 }, session);
      } else if (!(await evaluate<boolean>(cdp, session, SUBMIT, 10_000))) {
        for (const type of ['keyDown', 'keyUp'] as const) await cdp.send('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }, session);
      }
      await wait(1500);
      const left = await evaluate<string>(cdp, session, `(() => { ${PAGE_HELPERS} return (editor()?.innerText || '').trim(); })()`, 5000).catch(() => '');
      sent = !left || left !== typed;
      if (!sent) job.log(`Flow: o pedido ainda está no campo — tentando enviar de novo (${attempt + 2}/3)`);
    }
    if (!sent) { await dbg('pedido não enviado'); throw new Error('o Flow não aceitou o envio do pedido (a seta não respondeu)'); }
    job.log(`Flow: pedido enviado ao agente ("${flowPrompt(job).slice(0, 80)}…") — aguardando a geração…`);
    const sentAt = Date.now();
    /* o balão do pedido mostra as referências anexadas logo após o envio: o que aparece nos primeiros segundos não é o
       resultado (a geração demora mais) — entra na lista do que ignorar */
    if (refsOk) {
      await wait(6000);
      for (const m of await evaluate<typeof probe>(cdp, session, PROBE, 10_000).then((r) => r.medias).catch(() => [] as string[])) before.add(m);
    }
    // 4) espera a primeira mídia nova (imagem ou vídeo, conforme o pedido)
    /* card de FALHA do Flow (ex.: "Esta geração talvez viole nossas políticas"): conta os que já existem; um novo = recusa
       imediata (antes o app esperava até o tempo limite da etapa, 15–40 min, por uma mídia que nunca vinha) */
    const FAILS = `(() => { const t = document.body.innerText || ''; return (t.match(/n[aã]o houve cobran[cç]a por esta gera[cç][aã]o|you (were|have) not (been )?charged|weren.t charged/gi) || []).length; })()`;
    const fails0 = await evaluate<number>(cdp, session, FAILS, 5000).catch(() => 0);
    /* PERGUNTA DO AGENTE com botões de opção ("resta apenas 1 imagem no seu limite diário do Nano Banana 3… Gerar 1 imagem
       com Nano Banana 3 | Usar Nano Banana 2.1"): o app esperava a mídia até o tempo limite. Responde sozinho — a opção que
       gera agora; senão a primeira (outro modelo). Só os botões que surgiram depois do envio. */
    /* LIMITE DIÁRIO sem botões ("…desbloquear mais gerações, ou posso gerar usando um dos outros modelos: Nano Banana 2.1 ou
       2 Lite. Qual você prefere?"): o agente para e espera resposta. Falha já e a próxima tentativa pede o Nano Banana 2.1. */
    const head = flowPrompt(job).slice(0, 80);
    /* só o que o agente respondeu DEPOIS deste pedido (a conversa guarda falhas antigas) e depois da última opção escolhida */
    const LIMIT = (from: number) => `(() => { const t = document.body.innerText || ''; const i = t.lastIndexOf(${JSON.stringify(head)}); if (i < 0) return { hit: false, len: t.length };
      const tail = t.slice(Math.max(i + ${JSON.stringify(head)}.length, ${from})); return { hit: /limite di[aá]rio|cota di[aá]ria|daily (limit|quota)|desbloquear mais gera[cç][oõ]es|unlock more generations|chegou ao limite de uso|reached (your|the) usage limit/i.test(tail), len: t.length }; })()`;
    let limFrom = 0;
    /* botões de opção que vêm DEPOIS do balão deste pedido e ainda não foram clicados (o agente às vezes responde antes
       da primeira contagem — a contagem antiga achava que eram botões velhos) */
    const OPTS = (click: boolean) => `(() => { const H = ${JSON.stringify(head)};
      const anchors = [...document.querySelectorAll('div,p,span')].filter((e) => (e.innerText || '').includes(H)); const a = anchors[anchors.length - 1];
      const bs = [...document.querySelectorAll('button.option-button')].filter((b) => b.offsetParent && !b.disabled && !b.dataset.ffClicked && (!a || (a.compareDocumentPosition(b) & 4)));
      if (!${click}) return String(bs.length);
      const pick = bs.find((b) => /^\\s*(gerar|generate|criar|create|continuar|continue|sim\\b|yes\\b)/i.test(b.innerText || '')) || bs[0];
      if (!pick) return ''; pick.dataset.ffClicked = '1'; pick.click(); return (pick.innerText || '').replace(/prompt_suggestion/g, '').replace(/\\s+/g, ' ').trim(); })()`;
    let src = '';
    let got: { type: string; data: string } | undefined, small: typeof got;
    let lastErr = '';
    /* até 4 escolhas: se a mídia nova for a própria referência anexada (o Flow mostra o anexo na grade), ignora e espera */
    for (let pick = 0; pick < 4; pick++) {
    src = ''; got = undefined; small = undefined;
    while (Date.now() < deadline) {
      if (job.signal?.aborted) throw new Error('cancelado');
      await wait(4000);
      const fails = await evaluate<number>(cdp, session, FAILS, 5000).catch(() => fails0);
      if (fails > fails0) {
        await dbg('recusado pelo Flow');
        /* motivo do card (políticas, "atividade incomum"/extensões…) — todo card de falha traz "Não houve cobrança" */
        const why = await evaluate<string>(cdp, session, `(() => { const m = (document.body.innerText || '').match(/(talvez viole nossas pol[ií]ticas|notamos uma atividade incomum|unusual activity|might violate our policies)[^\\n]{0,60}/i); return m ? m[0] : ''; })()`, 5000).catch(() => '');
        throw new Error(`o Flow recusou este pedido (${why || 'card de falha'}; não houve cobrança)`);
      }
      const nOpts = Number(await evaluate<string>(cdp, session, OPTS(false), 5000).catch(() => '0')) || 0;
      if (nOpts > 0) {
        const chosen = await evaluate<string>(cdp, session, OPTS(true), 5000).catch(() => '');
        if (chosen) job.log(`Flow: o agente perguntou como continuar — escolhido "${chosen}"`);
        /* escolheu outro modelo de imagem: o limite do padrão acabou — as próximas imagens já pedem esse modelo, e o aviso de cota na resposta seguinte não é falha */
        if (job.media === 'image' && /nano banana 2|lite/i.test(chosen)) markImageLimit(job.port);
        limFrom = (await evaluate<{ hit: boolean; len: number }>(cdp, session, LIMIT(0), 5000).catch(() => ({ hit: false, len: limFrom }))).len;
      } else {
        const lim = await evaluate<{ hit: boolean; len: number }>(cdp, session, LIMIT(limFrom), 5000).catch(() => ({ hit: false, len: 0 }));
        if (lim.hit && job.media === 'image' && !imageLimitReached(job.port)) {
          markImageLimit(job.port);
          await dbg('limite diário do modelo de imagem');
          throw new Error('o limite diário do Nano Banana 3 acabou nesta conta do Flow — a próxima tentativa pede o Nano Banana 2.1');
        }
      }
      let ms: Array<{ tag: string; src: string; w?: number; h?: number }> = [];
      try { ms = (await evaluate<{ medias: string[] }>(cdp, session, `(() => { ${PAGE_HELPERS} return { medias: medias() }; })()`, 10_000)).medias as unknown as typeof ms; } catch { continue; }
      /* a grade carrega itens ANTIGOS aos poucos (rolagem/lazy load): eles aparecem "novos" sem ser o resultado. Só vale a
         mídia na orientação pedida (9:16 em pé, 16:9 deitada) — no teste dark54 3 de 5 cenas pegaram imagens antigas deitadas */
      const fresh = ms.find((m) => !before.has(m.src) && (job.media === 'video' ? m.tag === 'video' : m.tag === 'img') && orientationOk(flowAspect(job.media, job.aspect), m.w, m.h));
      /* nenhuma geração fica pronta em menos de ~15 s: o que "aparece" antes disso é item antigo carregado aos poucos ou o
         resultado atrasado do pedido ANTERIOR. No teste niji, ALBRECHT pegou um retrato antigo (11 s) e LORIAN pegou o de
         ALBRECHT (7 s) — os dois em 9:16, então a orientação não filtrava. Entra na lista do que ignorar. */
      if (fresh && Date.now() - sentAt < FLOW_MIN_GEN_MS) {
        for (const m of ms) if (!before.has(m.src)) before.add(m.src);
        job.log('Flow: mídia surgiu cedo demais para ser o resultado (item antigo da grade) — ignorada');
        continue;
      }
      if (fresh) { src = fresh.src; break; }
      /* LAYOUT NOVO: o vídeo pronto aparece só como capa ("Miniatura do vídeo gerada"); o <video> surge ao abrir o card */
      const thumb = job.media === 'video' ? ms.find((m) => m.tag === 'vthumb' && !before.has(m.src)) : undefined;
      if (thumb) {
        before.add(thumb.src);
        const vids0 = new Set(ms.filter((m) => m.tag === 'video').map((m) => m.src));
        await evaluate(cdp, session, `(() => { const i = [...document.querySelectorAll('img')].find((x) => (x.currentSrc || x.src) === ${JSON.stringify(thumb.src)}); if (!i) return false; const t = i.closest('a,button,[role=button]') || i; t.scrollIntoView({ block: 'center' }); for (const ev of ['pointerover', 'mouseover', 'mouseenter']) t.dispatchEvent(new MouseEvent(ev, { bubbles: true })); t.click(); return true; })()`, 8000).catch(() => false);
        job.log('Flow: vídeo pronto na grade — abrindo o card para baixar');
        for (let k = 0; k < 10 && !src; k++) {
          await wait(1500);
          const now = await evaluate<{ medias: Array<{ tag: string; src: string; w?: number; h?: number }> }>(cdp, session, `(() => { ${PAGE_HELPERS} return { medias: medias() }; })()`, 10_000).then((r) => r.medias).catch(() => []);
          const v = now.find((m) => m.tag === 'video' && !vids0.has(m.src) && !before.has(m.src));
          if (v) src = v.src;
        }
        if (src) break;
        /* a página de edição do layout novo não expõe o <video>: baixa pelo botão "Baixar mídia" → 720p (tamanho original) */
        if (job.downloadsDir) {
          const t0 = Date.now();
          fs.mkdirSync(job.downloadsDir, { recursive: true });
          /* o navegador pode ter sido aberto com outro perfil (login feito fora do app): o download vai para a pasta da conta */
          await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: path.resolve(job.downloadsDir), eventsEnabled: false }).catch(() => {});
          const known = new Set(fs.existsSync(job.downloadsDir) ? fs.readdirSync(job.downloadsDir) : []);
          const clicked = await evaluate<string>(cdp, session, `(async () => {
            const b = [...document.querySelectorAll('button')].find((x) => /baixar m[ií]dia|download/i.test((x.getAttribute('aria-label') || '') + ' ' + (x.innerText || '').trim().slice(0, 12)));
            if (!b) return 'sem botão';
            b.click(); await new Promise((r) => setTimeout(r, 1500));
            const items = [...document.querySelectorAll('[role=menuitem], [role=menu] button, .mat-mdc-menu-item')];
            const it = items.find((x) => /720p|tamanho original|original size/i.test(x.innerText || '')) || items.find((x) => /1080p/i.test(x.innerText || ''));
            if (!it) return 'sem opção 720p';
            it.click(); return (it.innerText || '').replace(/\\s+/g, ' ').trim();
          })()`, 15_000).catch((e) => `erro: ${(e as Error).message}`);
          job.log(`Flow: baixando pelo botão "Baixar mídia" (${clicked})`);
          for (let k = 0; k < 90 && !got; k++) {
            await wait(2000);
            let files: string[] = [];
            try { files = fs.readdirSync(job.downloadsDir).filter((f) => !known.has(f) && /\.(mp4|webm|mov)$/i.test(f)); } catch { /* ainda não existe */ }
            const f = files.map((x) => path.join(job.downloadsDir!, x)).find((x) => { try { const st = fs.statSync(x); return st.mtimeMs >= t0 - 5000 && st.size > 100_000; } catch { return false; } });
            if (f) { await wait(1500); got = { type: /webm/i.test(f) ? 'video/webm' : 'video/mp4', data: fs.readFileSync(f).toString('base64') }; src = `download:${f}`; }
          }
          if (got) break;
        }
        job.log('Flow: o card abriu sem <video> — continuo esperando');
      }
    }
    if (!src) { await dbg('nenhuma mídia nova'); throw new Error(`o Flow não entregou ${job.media === 'image' ? 'imagem' : 'vídeo'} em ${job.timeoutSec}s`); }
    await wait(job.media === 'video' ? 3000 : 1500);   // deixa terminar de carregar
    /* baixa: fetch na página; se falhar (CORS/URL assinada) ou vier quase vazio (prévia ainda carregando), espera e tenta
       de novo e, por fim, baixa pelo Node com os cookies da página */
    const minBytes = job.media === 'video' ? 300_000 : 80_000;   // abaixo disso é a prévia, não o arquivo final
    for (let t = 0; t < 6 && !got; t++) {
      if (t) {
        await wait(4000);
        const ms = await evaluate<{ medias: Array<{ tag: string; src: string; w?: number; h?: number }> }>(cdp, session, `(() => { ${PAGE_HELPERS} return { medias: medias() }; })()`, 10_000).then((r) => r.medias).catch(() => [] as Array<{ tag: string; src: string; w?: number; h?: number }>);
        const fresh = ms.find((m) => !before.has(m.src) && (job.media === 'video' ? m.tag === 'video' : m.tag === 'img') && orientationOk(flowAspect(job.media, job.aspect), m.w, m.h));
        if (fresh) src = fresh.src;
      }
      try {
        /* a grade mostra versão reduzida (=s1600-rw, webp): pede o original (=s0) e, se falhar, a URL da grade */
        const full = flowOriginalUrl(src);
        const g = t < 4 ? await evaluate<{ type: string; data: string }>(cdp, session, fetchMedia(full), 180_000).catch(() => evaluate<{ type: string; data: string }>(cdp, session, fetchMedia(src), 180_000)) : await nodeFetchMedia(cdp, session, full).catch(() => nodeFetchMedia(cdp, session, src));
        if (g.data.length * 0.75 < minBytes) { if (!small || g.data.length > small.data.length) small = g; lastErr = `só a prévia (${Math.round(g.data.length * 0.75 / 1024)} KB)`; if (t < 5) await wait(5000); continue; }
        got = g;
      } catch (e) { lastErr = (e as Error).message; }
    }
    if (!got && small && job.debugDir) {
      await dbg('só a prévia');
      const imgs = await evaluate<Json>(cdp, session, `[...document.querySelectorAll('img, video')].filter((i) => i.getBoundingClientRect().width > 100).slice(0, 12).map((i) => ({ tag: i.tagName, src: (i.currentSrc || i.src || '').slice(0, 400), srcset: (i.srcset || '').slice(0, 600), nat: (i.naturalWidth || i.videoWidth) + 'x' + (i.naturalHeight || i.videoHeight), box: Math.round(i.getBoundingClientRect().width) + 'x' + Math.round(i.getBoundingClientRect().height), link: (i.closest('a') || {}).href || '' }))`, 10_000).catch(() => null);
      fs.writeFileSync(path.join(job.debugDir, 'flow-media.json'), JSON.stringify({ src, imgs }, null, 2));
    }
    if (!got && small) { got = small; job.log(`Flow: só veio a prévia (${Math.round(small.data.length * 0.75 / 1024)} KB) — usada assim mesmo`); }
    const gotBuf = got ? Buffer.from(got.data, 'base64') : undefined;
    if (gotBuf && job.media === 'image' && job.refs?.some((r) => sameImage(gotBuf, r.file))) {
      /* parecida com a referência não basta: num figurino cuja roupa já é a do retrato o resultado sai quase igual ao anexo.
         Quem decide é a página — o anexo vem marcado como "Imagem do elemento"; o resultado traz o texto do pedido no alt. */
      const alts = await evaluate<string[]>(cdp, session, `[...document.querySelectorAll('img')].filter((i) => (i.currentSrc || i.src) === ${JSON.stringify(src)}).map((i) => i.alt || '')`, 5000).catch(() => [] as string[]);
      if (flowMediaRole(alts, flowPrompt(job)) !== 'result') {
        job.log('Flow: a imagem nova é a referência anexada, não o resultado — ignorada, aguardando a imagem gerada');
        before.add(src); got = undefined; continue;
      }
      job.log('Flow: o resultado ficou quase igual à referência (a página marca como imagem gerada) — aceito');
    }
    /* o RESULTADO (marcado pela página) é uma imagem já baixada: o modelo devolveu sem mudanças (ex.: edição "V2" igual ao original) — falha já, sem esperar o tempo todo */
    if (gotBuf && job.media === 'image' && flowSeenBefore(gotBuf) && job.refs?.some((r) => sameImage(gotBuf, r.file))) throw new Error('o Flow devolveu a imagem sem mudanças (igual à referência e a um resultado anterior)');
    if (gotBuf && flowSeenBefore(gotBuf)) {
      job.log('Flow: esta imagem já foi baixada antes (item antigo da grade) — ignorada, aguardando a imagem gerada');
      before.add(src); got = undefined; continue;
    }
    break;
    }
    if (!got) throw new Error(`o Flow gerou, mas o download falhou: ${lastErr}`);
    const ext = /png/.test(got.type) ? '.png' : /jpe?g/.test(got.type) ? '.jpg' : /webp/.test(got.type) ? '.webp' : /webm/.test(got.type) ? '.webm' : job.media === 'video' ? '.mp4' : '.png';
    const out = job.dest.replace(/\.\w+$/, ext);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, Buffer.from(got.data, 'base64'));
    rememberFlowResult(Buffer.from(got.data, 'base64'));
    job.log(`Flow: ${(fs.statSync(out).size / 1048576).toFixed(1)} MB baixados (${got.type || ext})`);
    return out;
  } catch (e) {
    if (!/cancelado/.test((e as Error).message)) await dbg((e as Error).message);
    throw e;
  } finally {
    job.signal?.removeEventListener('abort', abort);
    if (targetId) await cdp.send('Target.closeTarget', { targetId }).catch(() => {});
    cdp.close();
  }
}

/**
 * Lê os créditos mostrados pelo Flow na página da conta (texto "N créditos"/"N credits").
 * Só leitura: não gera nada. Se o número não estiver visível, devolve o trecho encontrado.
 */
export async function flowCredits(port: number, flowUrl: string): Promise<{ value?: number; text: string; loggedOut: boolean }> {
  const cdp = await Cdp.connect(port);
  let targetId = '';
  try {
    targetId = (await cdp.send('Target.createTarget', { url: flowUrl }) as { targetId: string }).targetId;
    const session = (await cdp.send('Target.attachToTarget', { targetId, flatten: true }) as { sessionId: string }).sessionId;
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 1000));
      const r = await evaluate<{ loggedOut: boolean; hit: string | null }>(cdp, session, `(() => { ${PAGE_HELPERS}
        const loggedOut = /accounts\\.google\\.com|\\/about(\\b|$)|signin/i.test(location.href);
        const m = (document.body.innerText || '').match(/(\\d[\\d.,]*)\\s*(créditos|creditos|credits)(\\s+de\\s+IA)?/i);
        return { loggedOut, hit: m ? m[0] : null };
      })()`, 10_000).catch(() => ({ loggedOut: false, hit: null }));
      if (r.loggedOut) return { loggedOut: true, text: 'sem login' };
      if (r.hit) { const n = Number(r.hit.match(/\d[\d.,]*/)![0].replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.')); return { value: Number.isFinite(n) ? n : undefined, text: r.hit, loggedOut: false }; }
    }
    return { text: 'créditos não visíveis na página inicial do Flow', loggedOut: false };
  } finally {
    if (targetId) await cdp.send('Target.closeTarget', { targetId }).catch(() => {});
    cdp.close();
  }
}

/** Fecha o navegador da conta (usado depois de uma verificação que o abriu). */
export async function closeBrowser(port: number): Promise<void> {
  try { const cdp = await Cdp.connect(port); await cdp.send('Browser.close', {}, undefined, 5000).catch(() => {}); cdp.close(); } catch { /* já fechado */ }
}

/** Só o diagnóstico (botão "Testar Flow" sem gerar): abre o Flow e grava a estrutura da página. */
export async function flowDiagnose(port: number, flowUrl: string, debugDir: string): Promise<{ url: string; loggedOut: boolean; hasInput: boolean }> {
  const cdp = await Cdp.connect(port);
  let targetId = '';
  try {
    targetId = (await cdp.send('Target.createTarget', { url: flowUrl }) as { targetId: string }).targetId;
    const session = (await cdp.send('Target.attachToTarget', { targetId, flatten: true }) as { sessionId: string }).sessionId;
    await new Promise((r) => setTimeout(r, 8000));
    const probe = await evaluate<{ url: string; loggedOut: boolean; hasInput: boolean }>(cdp, session, PROBE, 15_000);
    if (!probe.loggedOut) { const ok = await evaluate<string>(cdp, session, ENSURE_PROJECT, 25_000).catch(() => ''); probe.hasInput = ok === 'ok'; }
    fs.mkdirSync(debugDir, { recursive: true });
    fs.writeFileSync(path.join(debugDir, 'flow-debug.json'), JSON.stringify({ why: 'diagnóstico', at: new Date().toISOString(), ...(await evaluate<Json>(cdp, session, DIAG, 15_000)) }, null, 2));
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png' }, session, 20_000) as { data?: string };
    if (shot.data) fs.writeFileSync(path.join(debugDir, 'flow-debug.png'), Buffer.from(shot.data, 'base64'));
    return probe;
  } finally {
    if (targetId) await cdp.send('Target.closeTarget', { targetId }).catch(() => {});
    cdp.close();
  }
}

/** Clica no botão de anexar/adicionar imagem do Flow (perto do campo do agente). 'ok' se clicou. */
const FLOW_ATTACH_CLICK = `(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(el).visibility !== 'hidden'; };
  const label = (el) => ((el.getAttribute('aria-label') || '') + ' ' + (el.getAttribute('title') || '') + ' ' + (el.textContent || '')).toLowerCase();
  const btns = [...document.querySelectorAll('button, [role=button]')].filter(vis);
  /* Flow (nov/2026): "Menu para adicionar arquivos" (ícone add, no topo do projeto) → item de menu "Enviar" (upload) */
  const aria = (b) => (b.getAttribute('aria-label') || '').toLowerCase();
  const hit = btns.find((b) => /adicionar arquivos|add files|add media|adicionar mídia/.test(aria(b)))
    /* página inicial (dez/2026): o botão "+" da caixa do pedido chama-se só "Enviar" e abre o seletor de arquivos direto */
    || btns.find((b) => /^(enviar|upload|carregar|fazer upload)$/.test(aria(b).trim()))
    /* "+" da caixa do pedido no projeto: "Adicionar elementos à caixa de comando" → item "Fazer upload de mídia" */
    || btns.find((b) => /adicionar elementos|add elements|add to prompt/.test(aria(b)))
    || btns.find((b) => /add_photo|attach|anexar|upload|ingredient|ingrediente/.test(label(b)) && !/imagens$|^image imagens/.test(label(b).trim()));
  if (!hit) return 'none';
  /* o seletor de arquivos só abre com gesto REAL do usuário: devolve o ponto e o app clica com o mouse (CDP) */
  const r = hit.getBoundingClientRect();
  return JSON.stringify({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
})()`;
/** Ponto do item "Enviar/Upload" do menu aberto (ou ''). */
const FLOW_UPLOAD_ITEM = `(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4; };
  const label = (el) => ((el.getAttribute('aria-label') || '') + ' ' + (el.textContent || '')).toLowerCase();
  const opt = [...document.querySelectorAll('[role=menuitem], .cdk-overlay-container button')].filter(vis).find((e) => /upload|enviar|carregar|do computador|from computer|from device/.test(label(e)));
  if (!opt) return '';
  const r = opt.getBoundingClientRect();
  return JSON.stringify({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
})()`;
/** Clique de mouse real (gesto do usuário) num ponto da página. */
/* busca dentro do popover de configurações: controles (radio/tab/option) antes de botões, só o que está na tela */
const CFG_HELP = String.raw`const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.y >= 0 && r.y < innerHeight; };
  const trig = [...document.querySelectorAll('button')].filter(vis).find((x) => /Gatilho de configura|settings trigger/i.test(x.getAttribute('aria-label') || '') || /crop_\d+_\d+|crop_square|crop_portrait|crop_landscape/.test(x.innerText || ''));
  const find = (sel, re) => [...document.querySelectorAll(sel)].filter(vis).find((x) => x !== trig && re.test((x.innerText || x.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim()));
  const opt = (re) => find('[role=radio], [role=tab], [role=option]', re) || find('button', re);
  const at = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, checked: el.getAttribute('aria-checked') }; };`;
/**
 * Configura o pedido no LAYOUT NOVO com cliques reais: mídia (Imagem/Vídeo), proporção, x1 e o modelo de vídeo pedido.
 * Devolve null quando não há o chip de configurações (layout antigo) — aí vale o script `configure`.
 */
async function configureReal(cdp: Cdp, session: string, media: 'image' | 'video', aspect: string, model?: string): Promise<string | null> {
  type Pt = { x: number; y: number; checked?: string | null } | null;
  const q = (expr: string) => evaluate<Pt | string>(cdp, session, `(() => { ${CFG_HELP} return ${expr}; })()`, 8000);
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const trig = await q('at(trig)') as Pt;
  if (!trig) return null;
  const out: string[] = [];
  const open = async () => { if (!(await q('at(opt(/^x1$/i))'))) { const t = await q('at(trig)') as Pt; if (t) { await realClick(cdp, session, t); await wait(900); } } };
  const TAB = media === 'image' ? String.raw`/^(image\s+)?(Imagem|Image)$/i` : String.raw`/^(videocam\s+)?(V[ií]deo|Video)$/i`;
  await open();
  const tab = await q(`at(opt(${TAB}))`) as Pt;
  if (tab && tab.checked !== 'true') { await realClick(cdp, session, tab); await wait(900); }
  if (tab) out.push(media);
  await open();   // trocar de mídia redesenha e fecha o popover
  const ar = await q(`at(opt(new RegExp('(^|\\\\s)' + ${JSON.stringify(aspect)}.replace(':', '\\\\:') + '$')))`) as Pt;
  if (ar) { if (ar.checked !== 'true') { await realClick(cdp, session, ar); await wait(400); } out.push(aspect); }
  const one = await q('at(opt(/^x1$/i))') as Pt;
  if (one) { if (one.checked !== 'true') { await realClick(cdp, session, one); await wait(300); } out.push('x1'); }
  if (media === 'video' && /lite/i.test(model || '')) {
    const m = await q(String.raw`at([...document.querySelectorAll('button, [role=radio], [role=option], [role=menuitem]')].filter(vis).find((x) => /veo\s*3/i.test(x.innerText || '') && /lite/i.test(x.innerText || '')))`) as Pt;
    if (m) { await realClick(cdp, session, m); await wait(600); out.push('veo3-lite'); }
  }
  for (const type of ['keyDown', 'keyUp'] as const) await cdp.send('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }, session).catch(() => {});
  await wait(400);
  const chip = String(await q('(trig && trig.innerText) || ""') ?? '').replace(/\s+/g, ' ');
  return `${out.join(', ') || 'popover sem opções'} → ${chip}`;
}

async function realClick(cdp: Cdp, session: string, pt: { x: number; y: number }): Promise<void> {
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased'] as const) await cdp.send('Input.dispatchMouseEvent', { type, x: pt.x, y: pt.y, button: 'left', clickCount: 1 }, session);
}

/** O foco está num campo de texto (o editor do agente) e não há diálogo/modal aberto? 'ok' ou o motivo. */
const FLOW_FOCUS_CHECK = `(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(el).visibility !== 'hidden'; };
  const dlg = [...document.querySelectorAll('[role=dialog], [role=alertdialog], dialog[open], [aria-modal=true]')].filter(vis);
  if (dlg.length) return 'diálogo aberto: ' + (dlg[0].textContent || '').trim().slice(0, 60);
  const a = document.activeElement;
  if (!a || a === document.body) return 'sem foco';
  const editable = a.isContentEditable || a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && /text|search/.test(a.type || 'text'));
  return editable ? 'ok' : 'foco em ' + a.tagName.toLowerCase();
})()`;

/** Ponto do botão "Concordo" do aviso "Direitos de uso desta imagem" (ou ''). */
const FLOW_RIGHTS_AGREE = `(() => {
  const dlg = [...document.querySelectorAll('[role=dialog], [role=alertdialog], [aria-modal=true]')].find((d) => /direitos de uso|usage rights|rights to use/i.test(d.textContent || ''));
  if (!dlg) return '';
  const b = [...dlg.querySelectorAll('button')].find((x) => /^(concordo|i agree|agree|aceito)$/i.test((x.textContent || '').trim()));
  if (!b) return '';
  const r = b.getBoundingClientRect();
  return JSON.stringify({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
})()`;

/** Baixa a mídia pelo Node (fora da página) com os cookies que o navegador tem para a URL — para quando o fetch da página falha. */
async function nodeFetchMedia(cdp: { send: (m: string, p?: Record<string, unknown>, s?: string) => Promise<unknown> }, session: string, src: string): Promise<{ type: string; data: string }> {
  if (src.startsWith('blob:') || src.startsWith('data:')) throw new Error('mídia só existe dentro da página');
  const ck = await cdp.send('Network.getCookies', { urls: [src] }, session).catch(() => ({ cookies: [] })) as { cookies?: Array<{ name: string; value: string }> };
  const cookie = (ck.cookies ?? []).map((c) => `${c.name}=${c.value}`).join('; ');
  const r = await fetch(src, { headers: cookie ? { cookie } : {} });
  if (!r.ok) throw new Error('download HTTP ' + r.status);
  const buf = Buffer.from(await r.arrayBuffer());
  return { type: r.headers.get('content-type') ?? '', data: buf.toString('base64') };
}

/** URL do arquivo original de uma mídia do Flow (a grade usa "=s1600-rw", reduzida em webp). Função pura. */
export const flowOriginalUrl = (src: string) => /\/asb\/[^?#]+=s\d+(-[a-z]+)*$/i.test(src) ? src.replace(/=s\d+(-[a-z]+)*$/i, '=s0') : src;

/** Assinatura 16×16 em tons de cinza (Electron nativeImage: PNG/JPEG); undefined fora do Electron ou formato não lido. */
function graySig(img: Buffer): number[] | undefined {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { nativeImage } = require('electron') as typeof import('electron');
    if (!nativeImage?.createFromBuffer) return undefined;
    const ni = nativeImage.createFromBuffer(img);
    if (ni.isEmpty()) return undefined;
    const bmp = ni.resize({ width: 16, height: 16, quality: 'good' }).toBitmap();   // BGRA
    const out: number[] = [];
    for (let i = 0; i + 3 < bmp.length; i += 4) out.push(0.114 * bmp[i]! + 0.587 * bmp[i + 1]! + 0.299 * bmp[i + 2]!);
    return out.length === 256 ? out : undefined;
  } catch { return undefined; }
}

/** As duas imagens são a mesma (a baixada é a referência anexada)? Diferença média de cinza normalizada. Função pura sobre as assinaturas. */
export function sameSig(a: number[], b: number[], limit = 14): boolean {
  if (a.length !== b.length || !a.length) return false;
  const norm = (v: number[]) => { const m = v.reduce((s, x) => s + x, 0) / v.length; return v.map((x) => x - m); };
  const x = norm(a), y = norm(b);
  return x.reduce((s, v, i) => s + Math.abs(v - y[i]!), 0) / x.length < limit;
}

/**
 * Papel de uma imagem da página do Flow pelos textos alternativos de onde ela aparece: 'ref' (anexo do pedido —
 * "Imagem do elemento"), 'result' (o alt traz um trecho do pedido enviado) ou '' (não dá para dizer). Função pura.
 */
export function flowMediaRole(alts: string[], prompt: string): 'ref' | 'result' | '' {
  if (alts.some((a) => /imagem do elemento|element image|imagem anexada|attached image/i.test(a))) return 'ref';
  const p = prompt.replace(/\s+/g, ' ').toLowerCase();
  if (alts.some((a) => { const t = a.replace(/\s+/g, ' ').trim().toLowerCase(); return t.length >= 15 && p.includes(t.slice(0, 60)); })) return 'result';
  return '';
}

function sameImage(got: Buffer, refFile: string): boolean {
  try {
    const a = graySig(got), b = graySig(fs.readFileSync(refFile));
    return !!a && !!b && sameSig(a, b);
  } catch { return false; }
}
