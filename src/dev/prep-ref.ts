/** TEMPORÁRIO: prepara a referência (copia, mede, transcreve, quadros) de um projeto já criado, como o app faz na criação. */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { defaultSettings, projectDirOf } from '../main/settings';
import { prepareReferences } from '../main/references';
import { saveProjectFile } from '../main/ops';
import { openPortable } from '../main/portable';
import { toAbs } from '../main/relpaths';
import type { Project, Settings } from '../shared/types';
const ROOT = path.resolve(__dirname, '..', '..');
const SETTINGS_FILE = 'C:/Users/ajrss/AppData/Roaming/filmforge/settings.json';
const DATA_ROOT = path.dirname(SETTINGS_FILE);
const [id, video] = process.argv.slice(2);
function unseal<T>(v: T): T {
  const walk = (x: unknown): unknown => typeof x === 'string' ? (x.startsWith('pk1:') ? openPortable(DATA_ROOT, x) || x : x)
    : Array.isArray(x) ? x.map(walk) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, walk(y)])) : x;
  return walk(v) as T;
}
(async () => {
  const raw = unseal(JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8').replace(/^\uFEFF/, '')) as Partial<Settings>);
  const def = defaultSettings(raw.workspace ?? 'C:/Users/ajrss/OneDrive/Documentos/FilmForge');
  const s = { ...def, ...raw, harnesses: { ...def.harnesses, ...(raw.harnesses ?? {}) }, wan2gp: { ...def.wan2gp!, ...(raw.wan2gp ?? {}) }, whisper: { ...def.whisper!, ...(raw.whisper ?? {}) },
    defaults: { ...def.defaults, ...(raw.defaults ?? {}) }, providers: (raw.providers ?? def.providers) as Settings['providers'],
    ffmpeg: path.join(ROOT, 'tools', 'ffmpeg', 'win', 'ffmpeg.exe'), ffprobe: path.join(ROOT, 'tools', 'ffmpeg', 'win', 'ffprobe.exe') } as Settings;
  const dir = projectDirOf(s, id!);
  const p = toAbs(JSON.parse(fs.readFileSync(path.join(dir, 'project.json'), 'utf8')) as Project, dir);
  await prepareReferences(s, p, dir, { videoFile: video }, path.join(ROOT, 'tools'), AbortSignal.timeout(20 * 60_000));
  saveProjectFile(s, p);
  console.log('ok', JSON.stringify(p.refVideo).slice(0, 300), (p as { refScript?: { note?: string } }).refScript?.note ?? '');
})().catch((e) => { console.error('ERRO', (e as Error).message); process.exit(1); });
