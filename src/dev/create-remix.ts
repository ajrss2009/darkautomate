/** TEMPORÁRIO: cria um projeto de remix por link, como o "Novo projeto" do app (baixa o original e anexa como referência). */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { defaultSettings, createProject, projectDirOf } from '../main/settings';
import { downloadVideo } from '../main/youtube';
import { addAttachments, updateAttachment } from '../main/attachments';
import { saveProjectFile } from '../main/ops';
import { openPortable } from '../main/portable';
import type { Settings } from '../shared/types';

const ROOT = path.resolve(__dirname, '..', '..');
const SETTINGS_FILE = 'C:/Users/ajrss/AppData/Roaming/filmforge/settings.json';
const DATA_ROOT = path.dirname(SETTINGS_FILE);
const [url, name, idea, flowAcc] = process.argv.slice(2);
function unseal<T>(v: T): T {
  const walk = (x: unknown): unknown => typeof x === 'string' ? (x.startsWith('pk1:') ? openPortable(DATA_ROOT, x) || x : x)
    : Array.isArray(x) ? x.map(walk) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, walk(y)])) : x;
  return walk(v) as T;
}
(async () => {
  const raw = unseal(JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8').replace(/^\uFEFF/, '')) as Partial<Settings>);
  const def = defaultSettings(raw.workspace ?? 'C:/Users/ajrss/OneDrive/Documentos/FilmForge');
  const s = { ...def, ...raw, harnesses: { ...def.harnesses, ...(raw.harnesses ?? {}) }, wan2gp: { ...def.wan2gp!, ...(raw.wan2gp ?? {}) },
    defaults: { ...def.defaults, ...(raw.defaults ?? {}) }, providers: (raw.providers ?? def.providers) as Settings['providers'],
    ffmpeg: path.join(ROOT, 'tools', 'ffmpeg', 'win', 'ffmpeg.exe'), ffprobe: path.join(ROOT, 'tools', 'ffmpeg', 'win', 'ffprobe.exe') } as Settings;
  const file = fs.existsSync(url!) ? url! : await downloadVideo(s, url!, path.join(DATA_ROOT, 'downloads'), undefined, (l) => console.log(l));
  console.log('baixado:', file);
  const p = createProject(s, { name: name!, idea: idea!, skillId: 'remix-video-referencia', routeId: 'remix-video-referencia', videoType: 'custom', aspect: (process.env.RASPECT || '9:16'), language: 'pt-BR', ...(process.env.RSTYLE ? { visualStyle: process.env.RSTYLE } : {}), quality: 'standard' } as never);
  (p as { remixMode?: string }).remixMode = process.env.RMODE || 'same'; (p as { remixSimilarity?: number }).remixSimilarity = Number(process.env.RSIM || 85);
  if (Number(process.env.RDUR) > 0) p.remixDurationSec = Number(process.env.RDUR);
  if (flowAcc) (p as { flowAccount?: string }).flowAccount = flowAcc;
  const [a] = addAttachments(p, projectDirOf(s, p.id), [file]);
  if (a) updateAttachment(p, a.file, { use: 'reference', note: 'vídeo original do remix (falas e ritmo)' });
  saveProjectFile(s, p);
  console.log('PROJETO', p.id, p.route.id, p.route.steps.map((x) => x.id).join(' '));
})().catch((e) => { console.error('ERRO', (e as Error).message); process.exit(1); });
