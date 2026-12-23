/**
 * Remonta SÓ os episódios (prévia, recapitulação, episódio, gancho do próximo, CTA) e a compilação 16:9 de um projeto
 * "quadrinho-episodios" a partir do out/final.mp4 já pronto — sem refazer cenas nem a montagem.
 * Uso: node dist/dev/rebuild-episodes.js <projectId> [pasta-de-saída relativa ao projeto, padrão out/teste-episodios]
 * A saída padrão é uma pasta de teste: os episódios do projeto (out/episodios) não são tocados.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { toAbs } from '../main/relpaths';
import { defaultSettings, projectDirOf } from '../main/settings';
import { assembleEpisodes } from '../main/executors';
import { openPortable } from '../main/portable';
import type { Project, Settings } from '../shared/types';

const ROOT = path.resolve(__dirname, '..', '..');
const ID = process.argv[2];
if (!ID) { console.error('uso: rebuild-episodes <projectId> [pasta de saída]'); process.exit(2); }
const DATA_ROOT = process.env.FILMFORGE_DATA?.trim() || path.join(process.env.APPDATA ?? '', 'filmforge');
const SETTINGS_FILE = path.join(DATA_ROOT, 'settings.json');

function unseal<T>(v: T): T {
  const walk = (x: unknown): unknown => {
    if (typeof x === 'string') return x.startsWith('pk1:') ? (openPortable(DATA_ROOT, x) || x) : x;
    if (Array.isArray(x)) return x.map(walk);
    if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, y]) => [k, walk(y)]));
    return x;
  };
  return walk(v) as T;
}

function readSettings(): Settings {
  const raw = unseal(JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8').replace(/^\uFEFF/, '')) as Partial<Settings>);
  const def = defaultSettings(raw.workspace ?? path.join(process.env.USERPROFILE ?? '', 'Documents', 'FilmForge'));
  return {
    ...def, ...raw,
    harnesses: { ...def.harnesses, ...(raw.harnesses ?? {}) },
    wan2gp: { ...def.wan2gp!, ...(raw.wan2gp ?? {}) },
    defaults: { ...def.defaults, ...(raw.defaults ?? {}) },
    providers: (raw.providers ?? def.providers) as Settings['providers'],
    ffmpeg: path.join(ROOT, 'tools', 'ffmpeg', 'win', 'ffmpeg.exe'),
    ffprobe: path.join(ROOT, 'tools', 'ffmpeg', 'win', 'ffprobe.exe'),
  } as Settings;
}

async function main() {
  const settings = readSettings();
  const dir = projectDirOf(settings, ID!);
  const project = toAbs(JSON.parse(fs.readFileSync(path.join(dir, 'project.json'), 'utf8')) as Project, dir);
  const srcOut = path.join(dir, 'out');
  const final = path.join(srcOut, 'final.mp4');
  if (!fs.existsSync(final)) throw new Error(`sem ${path.relative(dir, final)}: monte o projeto antes`);
  const timeline = JSON.parse(fs.readFileSync(path.join(srcOut, 'timeline.json'), 'utf8')) as { scenes: Array<{ id: string; start: number; seconds: number }> };
  const outDir = path.resolve(dir, process.argv[3] ?? path.join('out', 'teste-episodios'));
  fs.mkdirSync(outDir, { recursive: true });
  /* o que a montagem já guardou (recapitulação inicial, frases e vozes clonadas) vale para a pasta de teste: nada volta para a GPU à toa */
  if (path.resolve(outDir) !== path.resolve(srcOut)) {
    for (const n of ['recap.json', 'recap-episodios.json', 'voz-protagonista-ref.wav', 'recap-voz-clonada']) {
      const from = path.join(srcOut, n);
      if (fs.existsSync(from)) fs.cpSync(from, path.join(outDir, n), { recursive: true, force: true });
    }
  }
  const steps = project.route?.steps ?? [];
  const step = steps.find((s) => s.id === 'edit') ?? steps.find((s) => s.kind === 'edit');
  if (!step) throw new Error('a rota não tem etapa de montagem');
  const params = { ...(step.params ?? {}), episodes: true } as Record<string, unknown>;
  const log = (l: string) => console.log(l.replace(/\r?\n/g, ' '));
  const ac = new AbortController();
  process.on('SIGINT', () => ac.abort());
  log(`projeto: ${project.name} (${ID}) → ${path.relative(dir, outDir)}`);
  await assembleEpisodes({ project, projectDir: dir, step, binding: step.bindings[0]!, outDir, settings, signal: ac.signal, log },
    { workflowsDir: path.join(ROOT, 'workflows'), toolsDir: path.join(ROOT, 'tools') }, final, timeline, params);
  log(`pronto: ${path.relative(dir, path.join(outDir, 'episodios'))}`);
}

/* sai ao terminar: o Wan2GP/navegador abertos seguravam o processo vivo (Asuras: "pronto" e o processo seguiu aberto a noite toda) */
main().then(() => process.exit(0), (e) => { console.error(`ERRO: ${(e as Error).stack ?? e}`); process.exit(1); });
