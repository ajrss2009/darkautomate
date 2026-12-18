import * as fs from 'node:fs';
import * as path from 'node:path';
import * as crypto from 'node:crypto';
import WebSocket from 'ws';
import type { ComfyServer } from '../shared/types';

type Json = Record<string, any>;

/**
 * MEMÓRIA ENTRE MODELOS: o ComfyUI segura o modelo carregado; alternar H3 Image (21 GB) ↔ H3 vídeo (20 GB) a cada cena
 * enchia a RAM (32 GB) e cada troca levava até 10 min só para carregar (aos 52, 18/12). Aqui, por servidor:
 *  - trabalhos do MESMO modelo seguem juntos; um de OUTRO modelo espera os atuais terminarem;
 *  - quem espera há mais de GATE_HOLD_MS passa na frente (novos do modelo atual param de entrar) — nada fica parado;
 *  - na troca, os modelos do anterior são descarregados (/free) antes do próximo carregar.
 */
export const GATE_HOLD_MS = 8 * 60_000;
/** os modelos principais do grafo (difusão/checkpoint): é o que pesa na troca. Sem nenhum → '' (não entra na fila por modelo). Função pura. */
export function modelFamily(workflow: Record<string, any>): string {
  const names = new Set<string>();
  for (const n of Object.values(workflow ?? {})) {
    const inp = (n as { inputs?: Record<string, unknown> })?.inputs ?? {};
    for (const k of ['unet_name', 'ckpt_name', 'model_name', 'model']) {
      const v = inp[k];
      if (typeof v === 'string' && /\.(safetensors|gguf|ckpt|pt|pth)$/i.test(v)) names.add(v);
    }
  }
  return [...names].sort().join('|');
}
interface Gate { key: string; active: Map<string, number>; waiters: Array<{ key: string; since: number }> }
const gates = new Map<string, Gate>();
const gateOf = (url: string): Gate => { let g = gates.get(url); if (!g) { g = { key: '', active: new Map(), waiters: [] }; gates.set(url, g); } return g; };
/** pode entrar agora? (pura, para teste) */
export function gateAdmits(g: { key: string; activeCount: number; waiters: Array<{ key: string; since: number }> }, key: string, now: number, hold = GATE_HOLD_MS): boolean {
  if (!key) return true;
  const starving = g.waiters.some((w) => w.key !== key && now - w.since > hold);
  if (g.activeCount === 0) return !starving || g.waiters.some((w) => w.key === key && now - w.since > hold);
  return g.key === key && !starving;
}
/** log da fila por modelo (o executor liga ao log da etapa) */
export let comfyGateLog: (line: string) => void = () => {};
export function setComfyGateLog(f: (line: string) => void) { comfyGateLog = f; }

export class ComfyClient {
  readonly clientId = crypto.randomUUID();
  constructor(private server: ComfyServer) {}

  private headers(extra: Record<string, string> = {}): Record<string, string> {
    return this.server.token ? { Authorization: `Bearer ${this.server.token}`, ...extra } : extra;
  }
  private url(p: string) { return this.server.url.replace(/\/+$/, '') + p; }

  /** o servidor tem o nó (custom node instalado)? E, com list, o valor existe na lista dele (ex.: arquivo de LoRA)? */
  async hasNode(classType: string, input?: string, value?: string): Promise<boolean> {
    try {
      const r = await fetch(this.url('/object_info/' + encodeURIComponent(classType)), { headers: this.headers(), signal: AbortSignal.timeout(8000) });
      if (!r.ok) return false;
      const j = (await r.json()) as Record<string, { input?: { required?: Record<string, unknown[]> } }>;
      const n = j[classType]; if (!n) return false;
      if (!input) return true;
      const opts = n.input?.required?.[input]?.[0];
      return Array.isArray(opts) && opts.includes(value);
    } catch { return false; }
  }

  async ping(): Promise<{ ok: boolean; info?: Json; error?: string }> {
    try {
      const r = await fetch(this.url('/system_stats'), { headers: this.headers(), signal: AbortSignal.timeout(5000) });
      if (!r.ok) return { ok: false, error: `HTTP ${r.status}` };
      return { ok: true, info: (await r.json()) as Json };
    } catch (e) { return { ok: false, error: (e as Error).message }; }
  }

  async objectInfo(): Promise<Json> {
    const r = await fetch(this.url('/object_info'), { headers: this.headers() });
    if (!r.ok) throw new Error(`object_info HTTP ${r.status}`);
    return (await r.json()) as Json;
  }

  /**
   * Envia um arquivo para a pasta input do ComfyUI com nome ÚNICO pelo conteúdo (nome-<hash>.ext): o mesmo nome de
   * arquivo vindo de cenas/projetos diferentes (h3-ref-narration.wav, retrato "martha.png"…) não sobrescreve mais o
   * do job que ainda espera na fila — antes o job de uma cena podia rodar com a voz/imagem de outra.
   */
  async upload(file: string): Promise<string> {
    const data = fs.readFileSync(file);
    const fd = new FormData();
    fd.append('image', new Blob([data]), uploadName(file, data));
    fd.append('overwrite', 'true');
    const r = await fetch(this.url('/upload/image'), { method: 'POST', body: fd, headers: this.headers() });
    if (!r.ok) throw new Error(`upload HTTP ${r.status}: ${await r.text()}`);
    const j = (await r.json()) as Json;
    return j.subfolder ? `${j.subfolder}/${j.name}` : String(j.name);
  }

  /** Fila do servidor: ids rodando e pendentes (de qualquer cliente). */
  async queue(): Promise<{ running: string[]; pending: string[] }> {
    const r = await fetch(this.url('/queue'), { headers: this.headers(), signal: AbortSignal.timeout(5000) });
    if (!r.ok) throw new Error(`queue HTTP ${r.status}`);
    const j = (await r.json()) as Json;
    const ids = (a: unknown) => (Array.isArray(a) ? a : []).map((e) => String((e as unknown[])?.[1] ?? ''));
    return { running: ids(j.queue_running), pending: ids(j.queue_pending) };
  }
  /**
   * Cancela SÓ este job: pendente → sai da fila; rodando → interrupção. O /interrupt sem alvo parava o que estivesse
   * rodando no ComfyUI — com dois projetos ao mesmo tempo, cancelar (ou estourar o prazo de) um derrubava a cena do outro.
   */
  async cancel(promptId: string) {
    try {
      const q = await this.queue();
      if (q.running.includes(promptId)) {
        await fetch(this.url('/interrupt'), { method: 'POST', body: JSON.stringify({ prompt_id: promptId }), headers: this.headers({ 'Content-Type': 'application/json' }) });
      } else if (q.pending.includes(promptId)) {
        await fetch(this.url('/queue'), { method: 'POST', body: JSON.stringify({ delete: [promptId] }), headers: this.headers({ 'Content-Type': 'application/json' }) });
      }
    } catch { /* servidor fora: nada a cancelar */ }
  }
  /** Descarrega os modelos só com a fila VAZIA: outro projeto com job na fila não paga o recarregamento. */
  async freeMemory() {
    try {
      const q = await this.queue();
      if (q.running.length || q.pending.length) return;
    } catch { return; }
    try {
      await fetch(this.url('/free'), { method: 'POST', body: JSON.stringify({ unload_models: true, free_memory: true }),
        headers: this.headers({ 'Content-Type': 'application/json' }) });
    } catch { /* ignore */ }
  }

  async submit(workflow: Json): Promise<string> {
    const key = modelFamily(workflow);
    const g = gateOf(this.server.url);
    const stale = Date.now() - 3 * 3600_000;
    for (const [id, t] of g.active) if (t < stale) g.active.delete(id); /* job esquecido (sem waitFor) não trava a fila */
    if (key) {
      const me = { key, since: Date.now() };
      let told = false;
      g.waiters.push(me);
      try {
        while (!gateAdmits({ key: g.key, activeCount: g.active.size, waiters: g.waiters.filter((w) => w !== me) }, key, Date.now())) {
          if (!told) { comfyGateLog(`ComfyUI: esperando terminar os trabalhos de outro modelo (${g.key.split('|')[0]}) antes de carregar ${key.split('|')[0]} — evita trocar de modelo a cada cena`); told = true; }
          await new Promise((res) => setTimeout(res, 2000));
        }
      } finally { g.waiters.splice(g.waiters.indexOf(me), 1); }
      if (g.key && g.key !== key && g.active.size === 0) {
        await this.freeMemory();
        comfyGateLog(`ComfyUI: troca de modelo (${g.key.split('|')[0]} → ${key.split('|')[0]}) — memória liberada antes de carregar`);
      }
      g.key = key;
    }
    const r = await fetch(this.url('/prompt'), {
      method: 'POST', headers: this.headers({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ prompt: workflow, client_id: this.clientId }),
    });
    const j = (await r.json().catch(() => ({}))) as Json;
    if (!r.ok) {
      /* inclui os erros por nó (seed acima do máximo, modelo inexistente, input faltando…):
         sem isso o 400 vira só "Prompt outputs failed validation". */
      const details = j.node_errors && Object.keys(j.node_errors).length ? j.node_errors : (j.error ?? j);
      throw new Error(`ComfyUI /prompt HTTP ${r.status}: ${JSON.stringify(details).slice(0, 1200)}`);
    }
    const id = String(j.prompt_id);
    if (key) g.active.set(id, Date.now());
    return id;
  }
  /** fim de um trabalho (o waitFor chama): libera a vez do modelo */
  release(promptId: string) { gateOf(this.server.url).active.delete(promptId); }

  /** Aguarda via polling de /history (+ WebSocket opcional só para progresso). */
  async waitFor(promptId: string, signal: AbortSignal, onProgress?: (pct: number) => void): Promise<Json> {
    let ws: WebSocket | undefined;
    try {
      ws = new WebSocket(this.url('/ws').replace(/^http/, 'ws') + `?clientId=${this.clientId}`,
        { headers: this.headers() });
      ws.on('message', (data, isBinary) => {
        if (isBinary) return;
        try {
          const m = JSON.parse(data.toString()) as Json;
          if (m.type === 'progress' && m.data?.max) onProgress?.(Math.round((m.data.value / m.data.max) * 100));
        } catch { /* ignore */ }
      });
      ws.on('error', () => { /* progresso é opcional */ });
    } catch { /* sem ws */ }
    const onAbort = () => { void this.cancel(promptId); };
    signal.addEventListener('abort', onAbort, { once: true });
    try {
      for (;;) {
        if (signal.aborted) throw new Error('abortado');
        const r = await fetch(this.url(`/history/${promptId}`), { headers: this.headers(), signal });
        if (r.ok) {
          const h = (await r.json()) as Json;
          const entry = h[promptId];
          if (entry) {
            const st = entry.status;
            if (st?.status_str === 'error') {
              const msg = (st.messages as any[] | undefined)?.find((m) => m[0] === 'execution_error')?.[1];
              throw new Error(`ComfyUI execution_error: ${msg?.exception_message ?? 'desconhecido'}`);
            }
            if (st?.completed || entry.outputs) return entry;
          }
        }
        await new Promise((res) => setTimeout(res, 1000));
      }
    } finally {
      this.release(promptId);
      signal.removeEventListener('abort', onAbort);
      try { ws?.close(); } catch { /* ignore */ }
    }
  }

  async download(f: { filename: string; subfolder?: string; type?: string }, dest: string) {
    const q = new URLSearchParams({ filename: f.filename, subfolder: f.subfolder ?? '', type: f.type ?? 'output' });
    const r = await fetch(this.url('/view?' + q.toString()), { headers: this.headers() });
    if (!r.ok) throw new Error(`view HTTP ${r.status}`);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, Buffer.from(await r.arrayBuffer()));
  }
}

/** Nome do arquivo no ComfyUI: nome original + hash do conteúdo (conteúdo igual = mesmo nome; diferente = outro). Função pura. */
export function uploadName(file: string, data: Buffer): string {
  const ext = path.extname(file);
  const stem = path.basename(file, ext).replace(/[^\w.-]+/g, '_').slice(0, 60) || 'arquivo';
  return `${stem}-${crypto.createHash('sha1').update(data).digest('hex').slice(0, 12)}${ext}`;
}

/** Substitui {{var}} em strings e aplica mapping "nodeId.inputs.campo" -> variável. */
export function applyVariables(workflow: Json, vars: Record<string, string | number>, mapping?: Record<string, string>): Json {
  const wf = JSON.parse(JSON.stringify(workflow)) as Json;
  const sub = (v: unknown): unknown => {
    if (typeof v === 'string') {
      const whole = /^\{\{(\w+)\}\}$/.exec(v);
      if (whole && whole[1]! in vars) return vars[whole[1]!];
      return v.replace(/\{\{(\w+)\}\}/g, (_m, k: string) => (k in vars ? String(vars[k]) : _m));
    }
    if (Array.isArray(v)) return v.map(sub);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sub(x)]));
    return v;
  };
  const out = sub(wf) as Json;
  for (const [pathStr, varName] of Object.entries(mapping ?? {})) {
    if (!(varName in vars)) continue;
    const parts = pathStr.split('.');
    let cur: any = out;
    for (let i = 0; i < parts.length - 1; i++) { cur = cur?.[parts[i]!]; if (!cur) break; }
    if (cur) cur[parts[parts.length - 1]!] = vars[varName];
  }
  return out;
}

export interface ComfyOutputFile { filename: string; subfolder?: string; type?: string; kind: string }

export function collectOutputs(entry: Json, outputNode?: string): ComfyOutputFile[] {
  const files: ComfyOutputFile[] = [];
  const outputs = (entry.outputs ?? {}) as Json;
  for (const [nodeId, o] of Object.entries(outputs)) {
    if (outputNode && nodeId !== outputNode) continue;
    for (const kind of ['images', 'gifs', 'videos', 'audio']) {
      for (const f of ((o as Json)[kind] ?? []) as Json[]) {
        if (f.type === 'temp') continue;
        files.push({ filename: f.filename, subfolder: f.subfolder, type: f.type, kind });
      }
    }
  }
  return files;
}

/** Nomes de {{variáveis}} usadas no workflow. */
export function placeholders(workflow: unknown): string[] {
  const found = new Set<string>();
  const walk = (v: unknown) => {
    if (typeof v === 'string') for (const m of v.matchAll(/\{\{(\w+)\}\}/g)) found.add(m[1]!);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(workflow);
  return [...found];
}

/** Workflows exportados no formato de interface (com "nodes") não podem ser enviados à API /prompt. */
export function isUiFormat(workflow: unknown): boolean {
  return !!workflow && typeof workflow === 'object' && Array.isArray((workflow as Json).nodes);
}
