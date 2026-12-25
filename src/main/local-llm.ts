/**
 * MODELO LOCAL GERENCIADO PELO APP (llama.cpp): o harness HTTP "llamacpp" com `serve` não precisa do servidor ligado à
 * mão — o app sobe o llama-server com o modelo da etapa (Qwen3.5-4B, Qwen3-VL-8B…), um modelo por vez, e derruba o
 * servidor quando a etapa acaba (ocioso) ou quando uma etapa de imagem/vídeo vai usar a GPU. Assim a VRAM (12 GB) fica
 * livre para o Z-Image e o Wan2GP: "uma etapa por vez".
 *
 * Caminhos relativos (exe, modelos) valem a partir da pasta-base do app (a pasta que contém a pasta de projetos).
 */
import { spawn, type ChildProcess } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { HarnessConfig } from '../shared/types';

export interface LocalServeModel { model: string; mmproj?: string; ctx?: number; args?: string[]; /** temperatura, top_p, presence_penalty… do modelo */ sampling?: Record<string, number> }
export interface LocalServe { exe: string; models: Record<string, LocalServeModel>; idleSec?: number; base?: string; args?: string[] }

let cur: { key: string; port: number; proc: ChildProcess } | undefined;
let busy = 0;
let idleTimer: NodeJS.Timeout | undefined;
let starting: Promise<void> | undefined;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Caminho do arquivo: absoluto como está; relativo a partir da pasta-base. Função pura. */
export function serveResolve(p: string, base?: string): string {
  return path.isAbsolute(p) || !base ? p : path.resolve(base, p);
}

/** Argumentos do llama-server para um modelo. Função pura. */
export function serveArgs(serve: LocalServe, m: LocalServeModel, port: number): string[] {
  const a = ['-m', serveResolve(m.model, serve.base), '--host', '127.0.0.1', '--port', String(port), '-ngl', '99', '-c', String(m.ctx ?? 32768), '--jinja', '-fa', 'on'];
  if (m.mmproj) a.push('--mmproj', serveResolve(m.mmproj, serve.base));
  return [...a, ...(serve.args ?? []), ...(m.args ?? [])];
}

const portOf = (cfg: HarnessConfig) => { try { return Number(new URL(cfg.command.trim()).port) || 8080; } catch { return 8080; } };

async function healthy(port: number): Promise<boolean> {
  try { const r = await fetch(`http://127.0.0.1:${port}/health`, { signal: AbortSignal.timeout(2000) }); return r.ok; } catch { return false; }
}

/** Nome dos modelos que o app sabe subir (para a lista do harness quando o servidor está desligado). */
export const serveModels = (cfg: HarnessConfig): string[] => Object.keys((cfg.serve as LocalServe | undefined)?.models ?? {});

/** O harness tem o servidor gerenciado e o executável existe? */
export function serveReady(cfg: HarnessConfig): boolean {
  const s = cfg.serve as LocalServe | undefined;
  return !!s?.exe && fs.existsSync(serveResolve(s.exe, s.base)) && Object.keys(s.models ?? {}).length > 0;
}

/** Garante o llama-server com ESTE modelo (troca de modelo = derruba o anterior). Marca uma requisição em andamento. */
export async function acquireLocalModel(cfg: HarnessConfig, model: string, log?: (l: string) => void, signal?: AbortSignal): Promise<void> {
  const serve = cfg.serve as LocalServe | undefined;
  if (!serve) return;
  const m = serve.models[model];
  if (!m) throw new Error(`llama.cpp: o modelo "${model}" não está em serve.models (${Object.keys(serve.models).join(', ')})`);
  busy++;
  if (idleTimer) { clearTimeout(idleTimer); idleTimer = undefined; }
  try {
    while (starting) await starting;
    const port = portOf(cfg);
    if (cur && cur.key === model && cur.port === port && cur.proc.exitCode === null && await healthy(port)) return;
    starting = (async () => {
      if (cur) { log?.(`llama.cpp: trocando ${cur.key} → ${model} (um modelo por vez na GPU)`); await stopNow(); }
      const exe = serveResolve(serve.exe, serve.base);
      if (!fs.existsSync(exe)) throw new Error(`llama.cpp: llama-server não encontrado em ${exe}`);
      for (const f of [m.model, m.mmproj].filter(Boolean) as string[]) if (!fs.existsSync(serveResolve(f, serve.base))) throw new Error(`llama.cpp: arquivo do modelo não encontrado: ${serveResolve(f, serve.base)}`);
      if (await healthy(port)) throw new Error(`llama.cpp: a porta ${port} já tem um servidor que o app não iniciou — feche-o ou mude a porta do harness`);
      const t0 = Date.now();
      log?.(`llama.cpp: carregando ${model} na GPU…`);
      const proc = spawn(exe, serveArgs(serve, m, port), { cwd: path.dirname(exe), windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
      let tail = '';
      proc.stderr?.on('data', (d: Buffer) => { tail = (tail + d.toString()).slice(-2000); });
      cur = { key: model, port, proc };
      for (;;) {
        if (signal?.aborted) { await stopNow(); throw new Error('cancelado'); }
        if (proc.exitCode !== null) { cur = undefined; throw new Error(`llama.cpp: o servidor fechou ao carregar ${model} — ${tail.split(/\r?\n/).filter(Boolean).slice(-3).join(' | ')}`); }
        if (await healthy(port)) break;
        if (Date.now() - t0 > 300_000) { await stopNow(); throw new Error(`llama.cpp: ${model} não carregou em 5 min`); }
        await sleep(700);
      }
      log?.(`llama.cpp: ${model} pronto em ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    })();
    try { await starting; } finally { starting = undefined; }
  } catch (e) { busy = Math.max(0, busy - 1); throw e; }
}

/** Fim da requisição: sem outra em andamento, o servidor fecha depois de idleSec (padrão 20 s) e a VRAM volta. */
export function releaseLocalModel(cfg: HarnessConfig): void {
  const serve = cfg.serve as LocalServe | undefined;
  if (!serve) return;
  busy = Math.max(0, busy - 1);
  if (busy > 0 || !cur) return;
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { idleTimer = undefined; if (busy === 0) void stopNow(); }, Math.max(1, serve.idleSec ?? 20) * 1000);
  idleTimer.unref?.();
}

/** Etapa de imagem/vídeo na GPU vai começar: fecha o modelo local já (se nada estiver usando). */
export async function freeGpuFromLocalLlm(log?: (l: string) => void): Promise<void> {
  if (!cur || busy > 0) return;
  log?.(`llama.cpp: liberando a GPU (${cur.key} fechado) para a etapa de imagem/vídeo`);
  await stopNow();
}

async function stopNow(): Promise<void> {
  if (idleTimer) { clearTimeout(idleTimer); idleTimer = undefined; }
  const c = cur; cur = undefined;
  if (!c || c.proc.exitCode !== null) return;
  c.proc.kill();
  for (let i = 0; i < 30 && c.proc.exitCode === null; i++) await sleep(200);
  if (c.proc.exitCode === null) { try { process.kill(c.proc.pid!, 'SIGKILL'); } catch { /* já saiu */ } }
}

/** Ao fechar o app: nada de llama-server órfão segurando a VRAM. */
process.once('exit', () => { try { cur?.proc.kill(); } catch { /* nada */ } });
