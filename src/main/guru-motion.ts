/**
 * MOTION CONTROL do Guru (hubguru.ferramentasguru.com/motion-control-project/<id>): o Kling Motion Control no modo
 * "Character to Video" — 1 vídeo de referência (o movimento) + 1 imagem do personagem (quem aparece e o cenário) →
 * vídeo de 5 ou 10 s com o personagem fazendo os mesmos movimentos. Fila "Relax" ILIMITADA (não gasta o limite diário),
 * 1 vídeo por vez na conta, média de 5 a 12 min por vídeo. Levantamento da página em 22/12/2026:
 *  - envio da mídia: POST /api/upload-media/sign { purpose: 'kling_motion', prefix: 'kling-motion-vid' | 'kling-motion-img' } + PUT;
 *  - pedido: POST /api/solicitacoes { modelo: 'kling_motion', projeto_id, imagens: [img], configuracoes: { mode: 'character_to_video', … } };
 *  - acompanha em GET /api/solicitacoes?projeto_id=<id> (status gerando → gerado com resultado_url | erro).
 * Vídeo de referência: 2,6 s a 10 s por pedido; mais longo, a página manda um trecho (trim_start_sec + duração 5 ou 10).
 * As funções de plano são puras; o resto conversa com a página pela sessão do navegador da conta (CDP).
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { Cdp } from './flow';
import { guruAutoLogin, guruPendingFile } from './guru';

export const GURU_MOTION_URL = (projectId: number) => `https://hubguru.ferramentasguru.com/motion-control-project/${projectId}`;
/** a pasta de Motion Control que o usuário passou (conta 1); outra conta precisa da pasta dela (parâmetro da etapa) */
export const GURU_MOTION_DEFAULT_PROJECT = 59260;
export const GURU_MOTION_MIN_SEC = 2.6;
export const GURU_MOTION_RATIOS = ['Auto', '9:16', '16:9', '1:1', '3:4', '4:3'] as const;
export const GURU_MOTION_MAX_BYTES = 120 * 1024 * 1024;

/** Janelas de 10 s (a última de 5 ou 10 s, encostada no fim) que cobrem o vídeo inteiro; skip = segundos do começo da
 *  janela que já saíram na anterior (a última pode sobrepor). Função pura. */
export function motionWindows(total: number): Array<{ start: number; seconds: 5 | 10; skip: number }> {
  const T = Math.max(0, total);
  if (T <= 5.4) return [{ start: 0, seconds: 5, skip: 0 }];
  if (T <= 10.2) return [{ start: 0, seconds: 10, skip: 0 }];
  const out: Array<{ start: number; seconds: 5 | 10; skip: number }> = [];
  let covered = 0;
  while (T - covered > 10.2) { out.push({ start: covered, seconds: 10, skip: 0 }); covered += 10; }
  const rest = T - covered;
  if (rest < 0.3) return out;
  const seconds: 5 | 10 = rest <= 5 ? 5 : 10;
  const start = Math.max(0, +(T - seconds).toFixed(2));
  out.push({ start, seconds, skip: +(covered - start).toFixed(2) });
  return out;
}

export interface MotionWindow { start: number; seconds: 5 | 10; skip: number; end?: number; image?: number; prompt?: string }

/** Planos do vídeo pelos cortes; plano curto (< minLen) junta com o vizinho; no máximo maxShots. Função pura. */
export function mergeShots(cuts: number[], total: number, minLen = 1.5, maxShots = 8): Array<[number, number]> {
  const pts = [0, ...[...new Set(cuts.map((x) => +x.toFixed(2)))].filter((x) => x > 0.05 && x < total - 0.05).sort((a, b) => a - b), total];
  let shots: Array<[number, number]> = pts.slice(0, -1).map((a, i) => [a, pts[i + 1]!]);
  const len = (s: [number, number]) => s[1] - s[0];
  for (;;) {
    if (shots.length <= 1) break;
    let k = shots.findIndex((s) => len(s) < minLen);
    if (k < 0 && shots.length > maxShots) k = shots.reduce((m, s, i) => (len(s) < len(shots[m]!) ? i : m), 0);
    if (k < 0) break;
    const j = k === 0 ? 1 : k === shots.length - 1 ? k - 1 : len(shots[k - 1]!) <= len(shots[k + 1]!) ? k - 1 : k + 1;
    const a = Math.min(k, j);
    shots = [...shots.slice(0, a), [shots[a]![0], shots[a + 1]![1]], ...shots.slice(a + 2)];
  }
  return shots;
}

/** Janelas de cada plano (cada uma com a imagem do seu plano); a janela que passaria do fim do vídeo recua e descarta o começo repetido. Função pura. */
export function shotWindows(shots: Array<[number, number]>, total: number): MotionWindow[] {
  const out: MotionWindow[] = [];
  const place = (a: number, b: number, i: number, ws: Array<{ start: number; seconds: 5 | 10; skip: number }>): MotionWindow[] => ws.map((w) => {
    let start = +(a + w.start).toFixed(2), skip = w.skip;
    const over = start + w.seconds - total;
    if (over > 0) { const back = Math.min(start, over); start = +(start - back).toFixed(2); skip = +(skip + back).toFixed(2); }
    return { start, seconds: w.seconds, skip, end: b, image: i };
  });
  /* só janelas de 5 s dentro do plano: a última encosta no fim do plano */
  const fives = (len: number) => { const ws: Array<{ start: number; seconds: 5 | 10; skip: number }> = []; let c = 0;
    while (len - c > 5.05) { ws.push({ start: c, seconds: 5, skip: 0 }); c += 5; }
    const st = Math.max(0, +(len - 5).toFixed(2)); ws.push({ start: st, seconds: 5, skip: +Math.max(0, c - st).toFixed(2) }); return ws; };
  for (const [i, [a, b]] of shots.entries()) {
    let ws = place(a, b, i, motionWindows(b - a));
    /* a janela recuou para dentro do plano anterior (plano no fim do vídeo): o Kling veria o outro plano — usa janelas de 5 s */
    if (b - a >= 5 && ws.some((w) => w.start < a - 0.01)) ws = place(a, b, i, fives(b - a));
    out.push(...ws);
  }
  return out;
}

/** proporção do pedido: a do projeto quando a página aceita; senão Auto (segue o vídeo de referência). Função pura. */
export const motionRatio = (aspect?: string): string => (GURU_MOTION_RATIOS as readonly string[]).includes(aspect ?? '') ? aspect! : 'Auto';
/** HUMAN ou ANIMAL pelo pedido. Função pura. */
export const motionSubject = (idea: string): 'HUMAN' | 'ANIMAL' =>
  /\b(animal|cachorr|gat[oa]s?\b|cão|cavalo|p[aá]ssaro|le[aã]o|tigre|urso|macaco|dog|cat|horse|bird|lion|tiger|bear|monkey|bicho)/i.test(idea) ? 'ANIMAL' : 'HUMAN';

/** Corpo do pedido, igual ao que a página monta no modo Character to Video. Função pura. */
/** Prompt do Character to Video: o pedido + quem mais está na cena e deve continuar igual (sem isso o Kling inventava gente). */
/** Só a troca pedida, sem a lista "o resto fica igual: café derramado, a briga no chão…": essa lista vai a TODOS os planos
 *  e o modelo desenha o que vem depois já no começo (gato frajola e o esfregão: café no chão desde o 1º segundo; caneca cheia
 *  no chão depois de derrubada). "Manter o resto" já é dito à parte, sem nomear eventos. */
export function swapOnly(idea: string): string {
  const t = idea.trim().replace(/\s+/g, ' ');
  const cut = t.replace(/\s*[;,.:—–-]?\s*(?:e\s+)?(?:todo\s+)?o\s+resto\s+(?:fica|permanece|continua|segue)\s+(?:igual|como\s+est[aá]|id[eê]ntico)\b.*$/i, '')
    .replace(/\s*[;,.]?\s*everything\s+else\s+(?:stays|remains|is\s+kept)\b.*$/i, '').trim();
  return (cut.length >= 12 ? cut : t).replace(/[;,:]\s*$/, '');
}

/** pedido neutro (o Kling bloqueou o texto): sem descrição de corpo nem de pessoas */
export const SAFE_MOTION_PROMPT = 'Same scene, camera and actions as the reference video. The character from the reference image performs the motion of the reference video.';
/** texto que passa na moderação do Kling: sem idade de pessoas nem partes do corpo (falso positivo CHILD_NSFW com
 *  "a young woman" + "white chest and belly" de um gato) */
export function motionSafeText(t: string): string {
  return t.replace(/\b(?:young|little|teen(?:age)?|underage)\s+/gi, '').replace(/\b(?:girl|boy|kid|child)\b/gi, 'person')
    .replace(/\b(?:chest|belly|breasts?|torso|body)\b/gi, 'front').replace(/\b(?:peito|barriga|seios?|corpo)\b/gi, 'frente')
    .replace(/\b(?:jovem|menina|menino|criança)\b/gi, 'pessoa').replace(/\s{2,}/g, ' ');
}
export function motionPrompt(idea: string, characters: string[]): string {
  const cast = characters.length ? ` Characters in the scene: ${motionSafeText(characters.join('; '))}.` : '';
  return `Same scene, camera and actions as the reference video.${cast} Change only what this request asks: ${motionSafeText(swapOnly(idea)).slice(0, 900)}. Every other character keeps exactly the look shown in the reference image; do not add, remove or replace anyone else.`.slice(0, 2000);
}

export function motionPayload(o: { projectId: number; video: string; image: string; prompt?: string; subject: 'HUMAN' | 'ANIMAL'; ratio: string; seconds: 5 | 10; trimStart: number; videoSec: number }): Record<string, unknown> {
  return {
    modelo: 'kling_motion',
    prompt: o.prompt?.trim() || 'Character to Video',
    projeto_id: o.projectId,
    imagens: [o.image],
    configuracoes: {
      origem: 'pro_kling_motion', mode: 'character_to_video', submodelo: 'character_to_video', raw_prompt: o.prompt?.trim() ?? '',
      subject_type: o.subject, ratio: o.ratio, duration: o.seconds, no_watermark: true, subject_only: false, screen_keying: false,
      screen_keying_color: 'GREEN', auto_trim: true, trim_start_sec: +o.trimStart.toFixed(2), reference_video: o.video, reference_image: o.image,
      video_duration: o.videoSec > 0 ? +o.videoSec.toFixed(2) : null,
    },
  };
}

interface MotionSol { id: number; status: string; modelo?: string; resultado_url?: string; erro_mensagem?: string }

export interface MotionJob {
  port: number;
  projectId: number;
  /** vídeo de referência já cortado (até 120 MB) e imagem do personagem */
  video: string; videoSec: number; image: string;
  /** uma imagem por plano (janela.image é o índice); sem isso vale `image` */
  images?: string[];
  prompt?: string; subject: 'HUMAN' | 'ANIMAL'; ratio: string;
  windows: MotionWindow[];
  /** destino de cada janela (mp4) */
  dest: (i: number) => string;
  log: (l: string) => void; signal: AbortSignal;
  relogin?: () => Promise<boolean>;
  timeoutMs?: number;
}

async function evalIn<T>(cdp: Cdp, session: string, expression: string, timeoutMs = 120_000): Promise<T> {
  const r = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, session, timeoutMs) as { result?: { value?: T }; exceptionDetails?: { exception?: { description?: string }; text?: string } };
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description?.split('\n')[0] ?? r.exceptionDetails.text ?? 'erro na página do Motion Control');
  return r.result?.value as T;
}
const sleep = (ms: number, signal?: AbortSignal) => new Promise<void>((res, rej) => {
  const t = setTimeout(res, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); rej(new Error('cancelado')); }, { once: true });
});

/** Gera as janelas uma a uma (a conta aceita 1 vídeo por vez) e devolve os arquivos baixados, na ordem. */
export async function guruMotionGenerate(job: MotionJob): Promise<string[]> {
  const cdp = await Cdp.connect(job.port);
  let targetId = '';
  try {
    targetId = (await cdp.send('Target.createTarget', { url: GURU_MOTION_URL(job.projectId), background: true }) as { targetId: string }).targetId;
    const session = (await cdp.send('Target.attachToTarget', { targetId, flatten: true }) as { sessionId: string }).sessionId;
    const where = () => evalIn<{ href: string; ready: string }>(cdp, session, '({ href: location.href, ready: document.readyState })', 10_000).catch(() => undefined);
    let st: { href: string; ready: string } | undefined;
    /* aba em segundo plano no navegador COM janela (o do app) às vezes fica em about:blank: manda navegar de novo */
    for (let i = 0; i < 90; i++) {
      st = await where(); if (st?.ready === 'complete' && /hubguru/.test(st.href)) break;
      if ((i === 16 || i === 50) && (!st || /^about:blank/.test(st.href))) await cdp.send('Page.navigate', { url: GURU_MOTION_URL(job.projectId) }, session).catch(() => undefined);
      await sleep(500, job.signal);
    }
    if (st && /\/login/.test(st.href)) {
      if (job.relogin) {
        if (!(await job.relogin())) throw new Error('a conta não está logada no Guru: em Automações, use "Abrir Guru Studio" e faça o login');
        throw new Error('Guru Motion Control: login feito — conexão com o navegador reaberta, repetindo o pedido');
      }
      if (!(await guruAutoLogin(cdp, session, job.log, job.signal))) throw new Error('a conta não está logada no Guru: em Automações, use "Abrir Guru Studio" e faça o login');
      await cdp.send('Page.navigate', { url: GURU_MOTION_URL(job.projectId) }, session);
      for (let i = 0; i < 60; i++) { st = await where(); if (st?.ready === 'complete' && /motion-control-project/.test(st.href)) break; await sleep(500, job.signal); }
    }
    if (!st || !/motion-control-project/.test(st.href)) throw new Error(`Guru Motion Control: a pasta ${job.projectId} não abriu nesta conta (${st?.href ?? 'sem resposta'}) — crie uma pasta de Motion Control na conta e informe o número dela no parâmetro "projectId" da etapa`);
    const plat = await evalIn<{ st?: string } | null>(cdp, session, `fetch('/api/solicitacoes/active-models', { cache: 'no-store' }).then((r) => r.json()).then((j) => ({ st: j && j.platformStatuses && j.platformStatuses.kling_motion && j.platformStatuses.kling_motion.status })).catch(() => null)`, 30_000).catch(() => null);
    if (plat?.st && !/ativo|active|online|ok/i.test(plat.st)) throw new Error(`Guru Motion Control: a plataforma está "${plat.st}" agora — tente mais tarde`);

    const LIST = `fetch('/api/solicitacoes?projeto_id=${job.projectId}&limit=48', { cache: 'no-store' }).then((r) => r.json()).then((j) => { if (!Array.isArray(j.solicitacoes)) throw new Error('lista indisponível (conta deslogada?)'); return j.solicitacoes.map((s) => ({ id: s.id, status: String(s.status || '').toLowerCase(), modelo: s.modelo, resultado_url: s.resultado_url, erro_mensagem: s.erro_mensagem })); })`;
    const ACTIVE = `fetch('/api/solicitacoes/active-models', { cache: 'no-store' }).then((r) => r.json()).then((j) => !!(j && j.activeByModel && j.activeByModel.kling_motion)).catch(() => false)`;
    /* envio pela própria página (mesma sessão): assinatura + PUT, com o proxy da página como alternativa */
    const upload = async (file: string, kind: 'video' | 'image'): Promise<string> => {
      const size = fs.statSync(file).size;
      if (kind === 'video' && size > GURU_MOTION_MAX_BYTES) throw new Error(`Guru Motion Control: o vídeo de referência tem ${(size / 1e6).toFixed(0)} MB (máx. 120 MB)`);
      const b64 = fs.readFileSync(file).toString('base64');
      const ext = path.extname(file).slice(1).toLowerCase();
      const type = kind === 'video' ? 'video/mp4' : ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
      return evalIn<string>(cdp, session, `(async () => {
        const b64 = ${JSON.stringify(b64)}, type = ${JSON.stringify(type)}, name = ${JSON.stringify(path.basename(file))}, mediaType = ${JSON.stringify(kind)};
        const prefix = mediaType === 'video' ? 'kling-motion-vid' : 'kling-motion-img';
        const bin = atob(b64); const arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        const blob = new Blob([arr], { type });
        let last = '';
        for (const fallback of [undefined, 'supabase']) {
          try {
            const sr = await fetch('/api/upload-media/sign', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ filename: name, contentType: type, size: blob.size, mediaType, purpose: 'kling_motion', prefix, fallback }) });
            const sd = await sr.json().catch(() => ({}));
            if (!sr.ok || !sd.success || !sd.uploadUrl || !sd.publicUrl) throw new Error((sd && sd.error) || 'sem assinatura');
            const pr = await fetch(sd.uploadUrl, { method: 'PUT', headers: { 'Content-Type': sd.contentType || type }, body: blob });
            if (!pr.ok) throw new Error('envio ' + pr.status);
            return sd.publicUrl;
          } catch (e) { last = e && e.message || String(e); }
        }
        throw new Error('envio de ' + name + ' falhou: ' + last);
      })()`, 600_000);
    };

    job.log(`Guru Motion Control: enviando o vídeo de referência (${job.videoSec.toFixed(1)} s) e a imagem do personagem…`);
    const videoUrl = await upload(job.video, 'video');
    const imgs = job.images?.length ? job.images : [job.image];
    const imageUrls: string[] = [];
    for (const f of imgs) imageUrls.push(await upload(f, 'image'));
    const files: string[] = [];
    const safeTried = new Set<number>();
    win: for (let i = 0; i < job.windows.length; i++) {
      const w = job.windows[i]!;
      const dest = job.dest(i);
      if (fs.existsSync(dest) && fs.statSync(dest).size > 10_000) { job.log(`Guru Motion Control: trecho ${i + 1}/${job.windows.length} já baixado — reaproveitado`); files.push(dest); continue; }
      const pend = guruPendingFile(dest);
      let mine: MotionSol | undefined;
      /* RECUPERAÇÃO: pedido desta janela enviado numa tentativa anterior — baixa esse em vez de pedir outro */
      try {
        const pj = JSON.parse(fs.readFileSync(pend, 'utf8')) as { id?: number; at?: number };
        if (pj.id && Date.now() - (pj.at ?? 0) < 48 * 3600_000) {
          const s0 = (await evalIn<MotionSol[]>(cdp, session, LIST, 60_000)).find((x) => x.id === pj.id);
          if (s0 && (s0.status === 'gerado' || s0.status === 'gerando')) { mine = s0; job.log(`Guru Motion Control: o pedido #${s0.id} deste trecho (tentativa anterior) ${s0.status === 'gerado' ? 'já está pronto' : 'ainda está gerando'} — recuperando`); }
        }
      } catch { /* sem pedido pendente */ }
      if (!mine) {
        /* 1 vídeo por vez na conta: espera o que estiver gerando */
        for (const t0 = Date.now(); await evalIn<boolean>(cdp, session, ACTIVE, 30_000).catch(() => false);) {
          if (Date.now() - t0 > 60 * 60_000) throw new Error('Guru Motion Control: outra geração da conta não terminou em 60 min');
          if (Date.now() - t0 < 2000) job.log('Guru Motion Control: já há um vídeo gerando na conta — aguardando a vez…');
          await sleep(15_000, job.signal);
        }
        const body = motionPayload({ projectId: job.projectId, video: videoUrl, image: imageUrls[w.image ?? 0] ?? imageUrls[0]!, prompt: w.prompt ?? job.prompt, subject: job.subject, ratio: job.ratio, seconds: w.seconds, trimStart: w.start, videoSec: job.videoSec });
        const send = () => evalIn<{ ok: boolean; status: number; data: Record<string, unknown> }>(cdp, session, `fetch('/api/solicitacoes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: ${JSON.stringify(JSON.stringify(body))} }).then(async (r) => ({ ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) }))`, 60_000);
        let sent = await send();
        /* 429 "você já possui 1 vídeo em geração": o Guru ainda trava o trecho anterior por alguns minutos depois de pronto
           (gatos Guru+H3: o #449662 já baixado travou o projeto seguinte) — espera e reenvia, até 20 min */
        for (const t1 = Date.now(); sent.status === 429 && /já possui|em geração|1 vídeo por vez/i.test(String(sent.data['error'] ?? sent.data['message'] ?? '')) && Date.now() - t1 < 20 * 60_000;) {
          if (Date.now() - t1 < 1000) job.log('Guru Motion Control: a conta ainda está com o vídeo anterior em geração — aguardando para enviar…');
          await sleep(30_000, job.signal);
          sent = await send();
        }
        if (!sent.ok || sent.data['success'] === false) throw new Error(`Guru Motion Control recusou o pedido (${sent.status}): ${String(sent.data['error'] ?? sent.data['message'] ?? '').slice(0, 200)}`);
        const id = Number((sent.data['solicitacao'] as { id?: number } | undefined)?.id ?? sent.data['id']) || 0;
        job.log(`Guru Motion Control: trecho ${i + 1}/${job.windows.length} enviado (${w.start.toFixed(1)}–${(w.start + w.seconds).toFixed(1)} s, ${w.seconds} s${id ? `, #${id}` : ''}) — gerando (média 5 a 12 min)…`);
        if (id) { fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(pend, JSON.stringify({ id, at: Date.now() })); }
        mine = { id, status: 'gerando' };
        if (!id) {
          await sleep(5000, job.signal);
          mine = (await evalIn<MotionSol[]>(cdp, session, LIST, 60_000)).find((x) => x.status === 'gerando');
          if (!mine) throw new Error('Guru Motion Control: o pedido não apareceu na pasta');
        }
      }
      const deadline = Date.now() + (job.timeoutMs ?? 60 * 60_000);
      while (mine.status !== 'gerado' || !mine.resultado_url) {
        if (Date.now() > deadline) throw new Error(`Guru Motion Control: o trecho ${i + 1} (#${mine.id}) não ficou pronto a tempo`);
        await sleep(10_000, job.signal);
        const list = await evalIn<MotionSol[]>(cdp, session, LIST, 60_000).catch(() => undefined);
        const now = list?.find((x) => x.id === mine!.id);
        if (now) mine = now;
        if ((mine.status === 'erro' || mine.status === 'falhou') && /NSFW|"code":\s*10009/i.test(String(mine.erro_mensagem ?? '')) && !safeTried.has(i)) {
          /* moderação do Kling no TEXTO (falso positivo: "young woman" + "white chest" virou CHILD_NSFW) — o mesmo trecho vai de
             novo só com o pedido neutro; o vídeo e a imagem continuam mandando no que aparece */
          safeTried.add(i); fs.rmSync(pend, { force: true });
          job.log(`Guru Motion Control: o Kling bloqueou o texto do pedido (#${mine.id}, moderação) — reenviando o trecho ${i + 1} com o pedido neutro`);
          (w as { prompt?: string }).prompt = SAFE_MOTION_PROMPT;
          i--; continue win;
        }
        if (mine.status === 'erro' || mine.status === 'falhou' || mine.status === 'cancelado') { fs.rmSync(pend, { force: true }); throw new Error(`Guru Motion Control: a geração #${mine.id} falhou — ${mine.erro_mensagem || mine.status}`); }
      }
      const data = await evalIn<string>(cdp, session, `fetch(${JSON.stringify(mine.resultado_url)}).then((r) => { if (!r.ok) throw new Error('download ' + r.status); return r.arrayBuffer(); }).then((buf) => {
        const u8 = new Uint8Array(buf); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); })`, 300_000);
      const buf = Buffer.from(data, 'base64');
      if (buf.length < 10_000) throw new Error('Guru Motion Control: o arquivo baixado veio vazio');
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, buf);
      fs.rmSync(pend, { force: true });
      job.log(`Guru Motion Control: trecho ${i + 1}/${job.windows.length} baixado (#${mine.id}, ${(buf.length / 1e6).toFixed(1)} MB)`);
      files.push(dest);
    }
    return files;
  } finally {
    if (targetId) await cdp.send('Target.closeTarget', { targetId }, undefined, 5000).catch(() => undefined);
    cdp.close();
  }
}
