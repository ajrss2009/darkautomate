/**
 * Post da comunidade do YouTube de um projeto, fora do Electron (teste).
 * Uso: node dist/dev/post-project.js <projectId>
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { toAbs } from '../main/relpaths';
import { defaultSettings, projectDirOf } from '../main/settings';
import { createExecutors } from '../main/executors';
import { generateCommunityPost } from '../main/community-post';
import { writePublishKit } from '../main/publish-kit';
import { openPortable } from '../main/portable';
import type { Project, Route, Settings } from '../shared/types';

const ROOT = path.resolve(__dirname, '..', '..');
const ID = process.argv[2] ?? 'dorama-10s-voz-de-referencia-1d7513';
const SETTINGS_FILE = 'C:/Users/ajrss/AppData/Roaming/filmforge/settings.json';
const DATA_ROOT = path.dirname(SETTINGS_FILE);
const LOG_FILE = path.join('C:/Users/ajrss/AppData/Local/Temp/opencode', `post-${ID}.log`);

/** As chaves de API ficam cifradas ("pk1:…") com o .keyring da pasta de dados: abre para o processo headless. */
function unseal<T>(v: T): T {
  const walk = (x: unknown): unknown => {
    if (typeof x === 'string') {
      if (!x.startsWith('pk1:')) return x;
      const plain = openPortable(DATA_ROOT, x);
      return plain || x;
    }
    if (Array.isArray(x)) return x.map(walk);
    if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, y]) => [k, walk(y)]));
    return x;
  };
  return walk(v) as T;
}

function readSettings(): Settings {
  const raw = unseal(JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8').replace(/^\uFEFF/, '')) as Partial<Settings>);
  const def = defaultSettings(raw.workspace ?? 'C:/Users/ajrss/OneDrive/Documentos/FilmForge');
  return {
    ...def, ...raw,
    harnesses: { ...def.harnesses, ...(raw.harnesses ?? {}) },
    wan2gp: { ...def.wan2gp!, ...(raw.wan2gp ?? {}) },
    whisper: { ...def.whisper!, ...(raw.whisper ?? {}) },
    defaults: { ...def.defaults, ...(raw.defaults ?? {}) },
    providers: (raw.providers ?? def.providers) as Settings['providers'],
    // ffmpeg/ffprobe sempre os do pacote (o PATH deste processo pode não ter)
    ffmpeg: path.join(ROOT, 'tools', 'ffmpeg', 'win', 'ffmpeg.exe'),
    ffprobe: path.join(ROOT, 'tools', 'ffmpeg', 'win', 'ffprobe.exe'),
  } as Settings;
}

const logStream = fs.createWriteStream(LOG_FILE, { flags: 'w' });
function log(line: string) {
  const s = line.replace(/\r?\n/g, ' ');
  console.log(s);
  logStream.write(s + '\n');
}

async function main() {
  const settings = readSettings();
  const dir = projectDirOf(settings, ID);
  const project = toAbs(JSON.parse(fs.readFileSync(path.join(dir, 'project.json'), 'utf8')) as Project, dir);
  process.env.PATH = `${path.join(ROOT, 'tools', 'ffmpeg', 'win')};${process.env.PATH ?? ''}`;
  const executors = createExecutors({
    workflowsDir: path.join(ROOT, 'workflows'), toolsDir: path.join(ROOT, 'tools'),
    renderHtml: (() => { throw new Error('renderHtml indisponível no modo headless'); }) as never,
    snapHtml: (() => { throw new Error('snapHtml indisponível no modo headless'); }) as never,
    kitRender: { host: '', frames: (async () => { throw new Error('kitRender indisponível no modo headless'); }) } as never,
  });
  const post = await generateCommunityPost({ settings, executors, projectDir: dir, project, log });
  writePublishKit(dir, project);
  log(`TEXTO:\n${post.text}`);
  log(`imagem: ${post.image ?? 'nenhuma'} (${post.imageSource ?? '-'})`);
}
main().catch((e) => { log(`ERRO: ${(e as Error).stack ?? e}`); process.exitCode = 1; }).finally(() => logStream.end());
