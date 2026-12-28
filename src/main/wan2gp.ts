import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Wan2gpConfig } from '../shared/types';

const TAG = '@@FORGE@@ ';
type Msg = { id: number | null; ok?: boolean; ready?: boolean; error?: string; errors?: string[]; files?: string[]; unknownKeys?: string[]; notes?: string[]; models?: unknown; defaults?: unknown; cancelled?: boolean };

export interface GenerateResult { files: string[]; unknownKeys: string[] }
export interface Wan2gpAvailable { model_type: string; name: string; status: 'available' | 'partial'; main_output: string[]; inputs: string[]; family: string }

/** Idioma do projeto nos formatos dos modelos de voz: nome (OmniVoice), código (Chatterbox) e rótulo (MiniMax H3 TTS). */
export function wan2gpLanguage(lang: string | undefined): { name: string; code: string; label: string } {
  const code = (lang ?? 'pt-BR').toLowerCase().split(/[-_]/)[0] || 'pt';
  const map: Record<string, [string, string]> = {
    pt: ['portuguese', 'Brazilian Portuguese'], en: ['english', 'English'], es: ['spanish', 'Spanish'], fr: ['french', 'French'], de: ['german', 'German'],
    it: ['italian', 'Italian'], ja: ['japanese', 'Japanese'], ko: ['korean', 'Korean'], zh: ['chinese', 'Chinese'], ar: ['arabic', 'Arabic'], hi: ['hindi', 'Hindi'], ru: ['russian', 'Russian'],
  };
  const m = map[code];
  return { name: m?.[0] ?? 'auto', code, label: code === 'pt' && !/br/i.test(lang ?? 'br') ? 'Portuguese' : m?.[1] ?? 'native language' };
}

/** Duração da fala para os TTS que pedem segundos (2,6 palavras/s + respiro), entre 3 e 120 s. */
export function speechSeconds(text: string): number {
  const words = (text.match(/\S+/g) ?? []).length;
  return Math.max(3, Math.min(120, Math.ceil(words / 2.6 + 1.5)));
}

/** Prompt do MiniMax H3 com referências: "<Subject N> is the person in <Picture N>" para cada retrato, e a cena. */
/**
 * O Wan2GP lê {nome} no prompt como VARIÁVEL de template e recusa a geração ("Unknown variable"): aparências escritas como
 * objeto ({ jacket:"#B91C1C", … }) quebravam a folha. Chaves viram parênteses nos textos de prompt (função pura).
 */
export function wan2gpSafeSettings(settings: Record<string, unknown>): Record<string, unknown> {
  const out = { ...settings };
  for (const k of ['prompt', 'negative_prompt', 'alt_prompt']) if (typeof out[k] === 'string') out[k] = (out[k] as string).replace(/\{/g, '(').replace(/\}/g, ')');
  /* pedido de VÁRIAS linhas (subject_definitions do Ref2VA, planos do H3) é UM vídeo: o Wan2GP novo trata cada linha como
     um pedido separado ('PG') e recusa a tarefa — 'FG' mantém as linhas num pedido só */
  if (typeof out['prompt'] === 'string' && (out['prompt'] as string).includes('\n') && out['multi_prompts_gen_type'] === undefined) out['multi_prompts_gen_type'] = 'FG';
  return out;
}

export function refPrompt(names: string[], prompt: string): string {
  if (!names.length) return prompt;
  return ['subject_definitions:', ...names.map((n, i) => `<Subject ${i + 1}> is ${n}, the person in <Picture ${i + 1}>, preserving their face, hair and outfit.`), '', prompt].join('\n');
}

/** Modalidade do app para um modelo do Wan2GP (pelas saídas e pelo nome); undefined = não usado pelo app (3D etc.). */
export function wan2gpKind(m: Pick<Wan2gpAvailable, 'model_type' | 'name' | 'main_output'>): 'image' | 'video' | 'voice' | 'music' | undefined {
  const out = m.main_output ?? [], id = `${m.model_type} ${m.name}`.toLowerCase();
  if (out.includes('video')) return 'video';
  if (out.includes('image')) return 'image';
  if (out.includes('audio')) return /music|song|yue|ace_step|stable_audio|heartmula/.test(id) ? 'music' : /tts|speech|voice|chatterbox|omnivoice|fish|auk|index_tts|kugel|moss_tts|qwen3_tts/.test(id) ? 'voice' : undefined;
  return undefined;
}

/** Cliente da ponte Python (processo persistente: o modelo fica carregado entre cenas). */
/** Perfil de memória do Wan2GP usado pelo app: SEMPRE o 4+ (4.5 — o perfil 4 enviando uma parte por vez, ~1 GB a menos de
 * VRAM), a não ser que os argumentos do usuário já tragam um --profile. Vale para imagem, vídeo e áudio (o config do Wan2GP
 * podia ficar com imagem no 4). */
export const WAN2GP_PROFILE = '4.5';
export function wan2gpCliArgs(cliArgs: string[]): string[] {
  return cliArgs.some((x) => /^--profile(=|$)/.test(x)) ? cliArgs : ['--profile', WAN2GP_PROFILE, ...cliArgs];
}

/** SOL ATTENTION (sol3) nas gerações de imagem e vídeo do Wan2GP, pedido a pedido (overrides: attention_mode=...) — o usuário pediu (28/12);
 *  modelos de voz/música/efeito e quem já escolheu a atenção (VEDA, VSA) ficam como estão. Função pura. */
export function withAttention(modelType: string, settings: Record<string, unknown>, mode = 'sol3'): Record<string, unknown> {
  if (!mode || mode === 'auto' || settings['override_attention'] || /attention_mode/.test(String(settings['overrides'] ?? ''))) return settings;
  /* SEMPRE (pedido do usuário, 28/12): todo modelo do Wan2GP; só os que já trazem a própria atenção (VEDA, VSA) ficam como estão */
  if (/veda|vsa/i.test(modelType)) return settings;
  const prev = String(settings['overrides'] ?? '').trim();
  return { ...settings, overrides: prev ? `${prev}, attention_mode='${mode}'` : `attention_mode='${mode}'` };
}
export class Wan2gpClient {
  private static pool = new Map<string, Wan2gpClient>();
  private proc?: ChildProcessWithoutNullStreams;
  private buf = '';
  private nextId = 1;
  private waiting = new Map<number, (m: Msg) => void>();
  private chain: Promise<unknown> = Promise.resolve();   // serializa as requisições (1 GPU)
  private readyP?: Promise<void>;
  private log: (l: string) => void = () => {};
  private errTail: string[] = [];

  private constructor(private cfg: Wan2gpConfig, private bridge: string) {}

  static get(cfg: Wan2gpConfig, bridge: string): Wan2gpClient {
    const key = `${cfg.python}|${cfg.root}|${cfg.cliArgs.join(' ')}`;
    let c = Wan2gpClient.pool.get(key);
    if (!c) { c = new Wan2gpClient(cfg, bridge); Wan2gpClient.pool.set(key, c); }
    return c;
  }
  static shutdownAll() { for (const c of Wan2gpClient.pool.values()) c.stop(); Wan2gpClient.pool.clear(); }

  private start(): Promise<void> {
    if (this.readyP && this.proc && this.proc.exitCode === null) return this.readyP;
    if (!this.cfg.root || !fs.existsSync(this.cfg.root)) return Promise.reject(new Error('pasta do Wan2GP não configurada (Provedores → wan2gp.root)'));
    if (!fs.existsSync(this.bridge)) return Promise.reject(new Error(`ponte não encontrada: ${this.bridge}`));
    const args = [this.bridge, '--root', this.cfg.root, ...wan2gpCliArgs(this.cfg.cliArgs).map((a) => `--cli-arg=${a}`)];
    const proc = spawn(this.cfg.python, args, { cwd: this.cfg.root, env: { ...process.env, PYTHONUNBUFFERED: '1', PYTHONIOENCODING: 'utf-8' } });
    this.proc = proc; this.buf = '';
    /* o Node/Electron saiu sem chamar stop(): não deixa o Python órfão segurando 7–18 GB de RAM (vimos 2 órfãos em 23/12) */
    process.once('exit', () => { try { proc.kill(); } catch { /* ignore */ } });
    this.readyP = new Promise<void>((resolve, reject) => {
      this.waiting.set(0, (m) => (m.ready ? resolve() : reject(new Error(m.error ?? 'Wan2GP não iniciou'))));
      proc.on('error', (e) => reject(new Error(`não foi possível executar "${this.cfg.python}": ${e.message}`)));
    });
    proc.stdout.on('data', (d: Buffer) => this.onData(d.toString('utf8')));
    proc.stderr.on('data', (d: Buffer) => { for (const l of d.toString('utf8').split('\n')) if (l.trim()) { this.log(l.trim().slice(0, 300)); this.errTail = [...this.errTail, l.trim().slice(0, 300)].slice(-5); } });
    proc.on('close', (code) => {
      for (const [, cb] of this.waiting) { const m = `Wan2GP encerrou (código ${code})${this.errTail.length ? ': ' + this.errTail.join(' | ') : ''}`; cb({ id: null, ok: false, errors: [m], error: m }); }
      this.waiting.clear(); this.proc = undefined; this.readyP = undefined;
    });
    return this.readyP;
  }

  private onData(chunk: string) {
    this.buf += chunk;
    let i: number;
    while ((i = this.buf.indexOf('\n')) >= 0) {
      const line = this.buf.slice(0, i).replace(/\r$/, ''); this.buf = this.buf.slice(i + 1);
      if (!line.startsWith(TAG)) { if (line.trim()) this.log(line.trim().slice(0, 300)); continue; }
      try {
        const m = JSON.parse(line.slice(TAG.length)) as Msg;
        const key = m.id ?? 0;
        const cb = this.waiting.get(key);
        if (cb) { this.waiting.delete(key); cb(m); }
      } catch { /* linha inválida */ }
    }
  }

  /* log: o da requisição que está NA VEZ (as outras esperam na fila); antes o último a pedir tomava o log
     e as linhas do job de um projeto apareciam no log de outro */
  private request(msg: Record<string, unknown>, signal?: AbortSignal, log?: (l: string) => void): Promise<Msg> {
    const run = async (): Promise<Msg> => {
      if (log) this.log = log;
      await this.start();
      if (signal?.aborted) throw new Error('cancelado');
      const id = this.nextId++;
      return new Promise<Msg>((resolve, reject) => {
        const onAbort = () => { this.proc?.stdin.write(JSON.stringify({ op: 'cancel' }) + '\n'); };
        signal?.addEventListener('abort', onAbort, { once: true });
        this.waiting.set(id, (m) => { signal?.removeEventListener('abort', onAbort); resolve(m); });
        this.proc!.stdin.write(JSON.stringify({ ...msg, id }) + '\n', (e) => { if (e) reject(e); });
      });
    };
    const p = this.chain.then(run, run);
    this.chain = p.catch(() => undefined);
    return p;
  }

  async generate(modelType: string, settings0: Record<string, unknown>, signal: AbortSignal, log: (l: string) => void): Promise<GenerateResult> {
    const settings = withAttention(modelType, settings0, this.cfg.attention);
    let r = await this.request({ op: 'generate', model_type: modelType, settings: wan2gpSafeSettings(settings) }, signal, log);
    /* modelo que não aceita a atenção pedida: tenta de novo com a dele (só nesse caso) */
    if (!r.ok && !r.cancelled && !signal.aborted && settings !== settings0 && /attention|sol3|sparse/i.test([...(r.errors ?? []), r.error ?? ''].join(' '))) {
      log(`Wan2GP: ${modelType} não aceitou a Sol attention — tentando com a atenção padrão do modelo`);
      r = await this.request({ op: 'generate', model_type: modelType, settings: wan2gpSafeSettings(settings0) }, signal, log);
    }
    /* erro interno da GPU (cuDNN/CUDA): o processo fica com o contexto quebrado e TODA geração seguinte falha do mesmo jeito
       (Knockout 23/12: UltraFrame, depois HyperFlow, tudo "CUDNN_STATUS_INTERNAL_ERROR"). Reinicia o Wan2GP e tenta 1 vez. */
    if (!r.ok && !r.cancelled && !signal.aborted && gpuContextBroken([...(r.errors ?? []), r.error ?? ''].join(' '))) {
      log('Wan2GP: erro interno da GPU (cuDNN/CUDA) — reiniciando o Wan2GP e tentando de novo');
      await this.restart();
      r = await this.request({ op: 'generate', model_type: modelType, settings: wan2gpSafeSettings(settings) }, signal, log);
    }
    for (const n of r.notes ?? []) log(`Wan2GP: ${n}`);
    if (r.cancelled || signal.aborted) throw new Error('cancelado');
    if (!r.ok || !r.files?.length) throw new Error(`Wan2GP: ${(r.errors?.length ? r.errors : [r.error ?? 'sem arquivos gerados']).join('; ')}`);
    return { files: r.files, unknownKeys: r.unknownKeys ?? [] };
  }
  /** Modelos com pesos no disco (status available = completo, partial = baixa o que falta no 1º uso). */
  async availability(): Promise<Wan2gpAvailable[]> { const r = await this.request({ op: 'availability' }); if (!r.ok) throw new Error((r.errors ?? [r.error]).join('; ')); return (r.models ?? []) as Wan2gpAvailable[]; }
  /** Upscale (spatial: flashvsr*2, seedvr2*2, lanczos*2) e/ou fluidez (temporal: rife*2) de um vídeo pronto. */
  async postprocess(source: string, o: { spatial?: string; temporal?: string }, signal: AbortSignal, log: (l: string) => void): Promise<string> {
    const r = await this.request({ op: 'postprocess', source, spatial: o.spatial ?? '', temporal: o.temporal ?? '' }, signal, log);
    if (r.cancelled || signal.aborted) throw new Error('cancelado');
    const f = r.files?.find((x) => /\.(mp4|mov|mkv|webm)$/i.test(x));
    if (!r.ok || !f) throw new Error(`Wan2GP pós-processamento: ${(r.errors?.length ? r.errors : [r.error ?? 'sem arquivo gerado']).join('; ')}`);
    return f;
  }
  async models(): Promise<unknown> { const r = await this.request({ op: 'models' }); if (!r.ok) throw new Error((r.errors ?? [r.error]).join('; ')); return r.models; }
  async defaults(modelType: string): Promise<unknown> { const r = await this.request({ op: 'defaults', model_type: modelType }); if (!r.ok) throw new Error((r.errors ?? [r.error]).join('; ')); return r.defaults; }
  stop() { try { this.proc?.stdin.write(JSON.stringify({ op: 'quit' }) + '\n'); this.proc?.kill(); } catch { /* ignore */ } }
  /** Encerra o processo (espera fechar) para a próxima requisição abrir um novo — libera a VRAM/RAM do contexto quebrado. */
  private async restart(): Promise<void> {
    const p = this.proc;
    if (!p || p.exitCode !== null) return;
    const closed = new Promise<void>((res) => { p.once('close', () => res()); setTimeout(res, 30000); });
    try { p.kill(); } catch { /* ignore */ }
    await closed;
    this.proc = undefined; this.readyP = undefined;
  }
}

/** Mensagem de erro de GPU que deixa o processo inutilizável (precisa reiniciar). Função pura. */
export const gpuContextBroken = (msg: string) => /CUDNN_STATUS_INTERNAL_ERROR|cuDNN error|CUDA error|CUBLAS_STATUS|illegal memory access|device-side assert/i.test(msg);

export const bridgePath = (toolsDir: string) => path.join(toolsDir, 'wan2gp_bridge.py');

/** LTX 2.x gera o som junto com a imagem a partir do prompt: sem as falas, o clipe saía mudo ou com fala inventada
 *  (HQ Love for Granted, 26/12 — o app mandava só a descrição visual). Monta a fala de cada plano, literal, no idioma
 *  do projeto, com a voz de cada personagem. Função pura; '' quando a cena não tem fala. */
export function ltxDialogue(
  shots: Array<{ speaker?: string; line?: string; offscreen?: boolean; voice?: string }> | undefined,
  fallback: { speaker?: string; narration?: string },
  lang: string,
  voiceOf: (name: string) => string | undefined = () => undefined,
): string {
  const lines = (shots ?? []).filter((s) => s.line?.trim() && s.speaker?.trim());
  const items = lines.length ? lines.map((s) => ({ who: s.speaker!.trim(), text: s.line!.trim(), off: !!s.offscreen, voice: s.voice }))
    : fallback.narration?.trim() && fallback.speaker?.trim() ? [{ who: fallback.speaker.trim(), text: fallback.narration.trim().replace(/^[A-ZÀ-Ý .]+:\s*/, ''), off: false, voice: undefined }] : [];
  if (!items.length) return '';
  const said = items.map((x) => {
    const narr = /^narra/i.test(x.who);
    const v = x.voice ?? (narr ? undefined : voiceOf(x.who));
    return narr ? `A narrator's voice-over says: "${x.text}"` : `${x.who}${x.off ? ' (off-screen)' : ''}${v ? ` (voice: ${v})` : ''} says: "${x.text}"`;
  });
  return `Spoken dialogue, in ${lang} only, with natural lip-sync and clear voices, in this order: ${said.join(' Then ')} No other speech, no English.`;
}
