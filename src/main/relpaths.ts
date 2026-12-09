import path from 'node:path';

/**
 * Caminhos dentro de um projeto ficam RELATIVOS no disco ("./scenes/s03/clips/clip.mp4"):
 * a pasta de projetos pode mudar de disco/letra (G: → H:) ou de máquina sem quebrar nada.
 * Em memória o app continua usando caminhos absolutos — a conversão acontece só ao ler/gravar.
 *
 *  - toRel: absoluto dentro da pasta do projeto → "./…"; o resto (fora do projeto, URLs, textos) fica igual.
 *  - toAbs: "./…" → absoluto na pasta atual; absoluto ANTIGO que aponta para "<…>/<id-do-projeto>/…"
 *    (projeto que veio de outro disco) é rebaseado para a pasta atual.
 */

const REL = './';
const isAbs = (v: string) => /^[A-Za-z]:[\\/]/.test(v) || v.startsWith('\\\\') || (v.startsWith('/') && !v.startsWith('//'));
const norm = (v: string) => (process.platform === 'win32' ? v.toLowerCase() : v);

function mapStrings<T>(data: T, fn: (s: string) => string): T {
  const walk = (v: unknown): unknown => {
    if (typeof v === 'string') return fn(v);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(v as Record<string, unknown>)) out[k] = walk(x);
      return out;
    }
    return v;
  };
  return walk(data) as T;
}

/** Trecho depois de ".../<id>/" num caminho absoluto antigo (qualquer disco), ou undefined. */
function tailAfterId(v: string, id: string): string | undefined {
  if (!id || !isAbs(v) || v.length > 1024 || /[\r\n]/.test(v)) return undefined;
  const parts = v.split(/[\\/]+/);
  const i = parts.lastIndexOf(id);
  if (i < 1 || i === parts.length - 1) return undefined;
  return parts.slice(i + 1).join('/');
}

export function pathToRel(v: string, projectDir: string): string {
  if (!isAbs(v) || /[\r\n]/.test(v)) return v;
  const dir = path.resolve(projectDir);
  const abs = path.resolve(v);
  if (norm(abs).startsWith(norm(dir) + path.sep)) return REL + path.relative(dir, abs).split(path.sep).join('/');
  const tail = tailAfterId(v, path.basename(dir));
  return tail ? REL + tail : v;
}

export function pathToAbs(v: string, projectDir: string): string {
  if (v.startsWith(REL) && v.length > 2 && !/[\r\n]/.test(v)) return path.join(path.resolve(projectDir), ...v.slice(2).split('/'));
  const tail = tailAfterId(v, path.basename(path.resolve(projectDir)));
  return tail ? path.join(path.resolve(projectDir), ...tail.split('/')) : v;
}

export const toRel = <T>(data: T, projectDir: string): T => mapStrings(data, (s) => pathToRel(s, projectDir));
export const toAbs = <T>(data: T, projectDir: string): T => mapStrings(data, (s) => pathToAbs(s, projectDir));

/**
 * Configurações: caminho absoluto (ffmpeg, python, pastas…) que não existe mais, mas existe igual
 * em outro disco (o disco do app trocou de letra: G: → H:), passa a apontar para lá.
 * `exists` é injetável para teste. Devolve o objeto novo e quantos caminhos foram trocados.
 */
export function remapDrives<T>(data: T, drives: string[], exists: (f: string) => boolean): { data: T; changed: number } {
  const letters = [...new Set(drives.map((d) => /^([A-Za-z]):/.exec(d)?.[1]?.toUpperCase()).filter((x): x is string => !!x))];
  let changed = 0;
  const out = mapStrings(data, (v) => {
    const m = /^([A-Za-z]):([\\/].*)$/.exec(v);
    if (!m || v.length > 1024 || /[\r\n]/.test(v) || exists(v)) return v;
    for (const L of letters) {
      if (L === m[1].toUpperCase()) continue;
      const alt = `${L}:${m[2]}`;
      if (exists(alt)) { changed++; return alt; }
    }
    return v;
  });
  return { data: out, changed };
}
