import * as fs from 'node:fs';
import type { EngineEvent } from '../shared/types';

export interface BatchJob { id: string; ok?: boolean; error?: string; tries?: number }

/**
 * Lote gravado em disco: se o computador reiniciar (ou o app fechar) no meio, ao abrir de novo o lote CONTINUA
 * com os projetos que ainda não terminaram bem (cada um retoma do cache, do ponto onde parou).
 */
export interface BatchState { ids: string[]; done: Record<string, boolean>; concurrency: number; only?: unknown; retries: number; startedAt: string; updatedAt?: string; resumes?: number;
  /** "imagens primeiro": 'frames' = 1ª passada (só as etapas de quadro de todos os projetos), 'all' = o resto */
  phase?: 'frames' | 'all' }

/** Etapas da passada de quadros: as marcadas com params.batchPhase = 'frames' (a GPU carrega o modelo de imagem uma vez
 *  para todos os projetos e depois o de vídeo uma vez — sem trocar de modelo a cada projeto). Função pura. */
export function framePhaseSteps(route: { steps: Array<{ id: string; enabled?: boolean; params?: Record<string, unknown> }> } | undefined): string[] {
  return (route?.steps ?? []).filter((st) => st.enabled !== false && st.params?.['batchPhase'] === 'frames').map((st) => st.id);
}

/** Projetos do lote que ainda faltam (não concluídos com sucesso), na ordem original. Função pura. */
export function batchPending(st: Pick<BatchState, 'ids' | 'done'>): string[] {
  return st.ids.filter((id) => st.done[id] !== true);
}

export function readBatchState(file: string): BatchState | undefined {
  try {
    const st = JSON.parse(fs.readFileSync(file, 'utf8')) as BatchState;
    return Array.isArray(st.ids) && st.ids.length ? { ...st, done: st.done ?? {} } : undefined;
  } catch { return undefined; }
}
export function writeBatchState(file: string, st: BatchState | undefined): void {
  try {
    if (!st) { fs.rmSync(file, { force: true }); return; }
    const tmp = file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify({ ...st, updatedAt: new Date().toISOString() }, null, 2));
    fs.renameSync(tmp, file);
  } catch { /* sem disco: o lote segue, só não retoma */ }
}

/**
 * Fila de projetos com concorrência configurável (padrão 1: uma GPU / um harness por vez).
 * `retries`: no fim da fila, refaz os projetos que falharam (retomando do cache: o que já saiu não é refeito),
 * para um lote deixado rodando sozinho não perder vídeos por um erro intermitente do modelo.
 */
export class BatchRunner {
  private cancelled = false;
  private cancelOne?: (id: string) => void;
  /** ids que ESTE lote está executando agora (não os de execuções manuais) */
  private active = new Set<string>();
  constructor(
    private runOne: (id: string) => Promise<{ ok: boolean; error?: string }>,
    private emit: (e: EngineEvent) => void,
    cancelOne?: (id: string) => void,
    /** chamado ao fim de cada projeto (para gravar o andamento do lote) */
    private onJob?: (job: BatchJob) => void,
  ) { this.cancelOne = cancelOne; }
  get isCancelled() { return this.cancelled; }

  async run(ids: string[], concurrency = 1, retries = 0): Promise<BatchJob[]> {
    const jobs: BatchJob[] = ids.map((id) => ({ id }));
    const running = new Set<string>();
    let done = 0, failed = 0;
    this.cancelled = false;
    this.active.clear();
    const update = (finished = false) =>
      this.emit({ t: 'batch.update', total: ids.length, done, failed, running: [...running], finished });
    update();
    const pass = async (queue: BatchJob[]) => {
      let next = 0;
      const worker = async () => {
        while (!this.cancelled && next < queue.length) {
          const job = queue[next++]!;
          this.active.add(job.id); running.add(job.id); update();
          job.tries = (job.tries ?? 0) + 1;
          try {
            const r = await this.runOne(job.id);
            job.ok = r.ok; job.error = r.error;
          } catch (e) { job.ok = false; job.error = (e as Error).message; }
          this.active.delete(job.id); running.delete(job.id);
          try { this.onJob?.(job); } catch { /* só registro */ }
          if (job.tries === 1) done++;
          if (job.ok && job.tries > 1) failed--;
          else if (!job.ok && job.tries === 1) failed++;
          update();
        }
      };
      await Promise.all(Array.from({ length: Math.max(1, Math.min(concurrency, queue.length || 1)) }, worker));
    };
    await pass(jobs);
    for (let r = 1; r <= retries && !this.cancelled; r++) {
      const again = jobs.filter((j) => !j.ok);
      if (!again.length) break;
      this.emit({ t: 'log', line: `lote: refazendo ${again.length} projeto(s) que falharam (rodada ${r}/${retries}, continua de onde parou): ${again.map((j) => j.id).join(', ')}` });
      await pass(again);
    }
    update(true);
    return jobs;
  }

  /**
   * Cancela o lote: interrompe só os projetos que ele mesmo está rodando.
   * `activeIds` existe para o chamador que sabe exatamente quem abortar; sem ele,
   * usa o conjunto interno — nunca o mapa global de execuções (isso derrubaria
   * também um projeto iniciado à mão).
   */
  cancel(activeIds?: string[]) {
    this.cancelled = true;
    for (const id of activeIds ?? [...this.active]) this.cancelOne?.(id);
  }
}
