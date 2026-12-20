/** TEMPORÁRIO: ➕ Parte N sem a tela (o mesmo que createNextPart do main.ts): herda tudo do anterior, anexa as páginas e
 *  troca os executores de texto para um modelo (ex.: antigravity/gemini-4-hydrogen-low). Uso: <prevId> <pastaPaginas> [harness/model] */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { defaultSettings, createProject, projectDirOf } from '../main/settings';
import { addAttachments } from '../main/attachments';
import { saveProjectFile, readProject } from '../main/ops';
import { openPortable } from '../main/portable';
import { NEXT_PART_KEEP, nextPartAssets, nextPartIdea, nextPartName, partNumber } from '../shared/next-part';
import type { Project, Settings } from '../shared/types';

const ROOT = path.resolve(__dirname, '..', '..');
const SETTINGS_FILE = 'C:/Users/ajrss/AppData/Roaming/filmforge/settings.json';
const DATA_ROOT = path.dirname(SETTINGS_FILE);
const [prevId, pagesDir, hm] = process.argv.slice(2);
function unseal<T>(v: T): T {
  const walk = (x: unknown): unknown => typeof x === 'string' ? (x.startsWith('pk1:') ? openPortable(DATA_ROOT, x) || x : x)
    : Array.isArray(x) ? x.map(walk) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, walk(y)])) : x;
  return walk(v) as T;
}
(async () => {
  const raw = unseal(JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8').replace(/^\uFEFF/, '')) as Partial<Settings>);
  const def = defaultSettings(raw.workspace ?? 'C:/Users/ajrss/OneDrive/Documentos/FilmForge');
  const s = { ...def, ...raw, harnesses: { ...def.harnesses, ...(raw.harnesses ?? {}) }, defaults: { ...def.defaults, ...(raw.defaults ?? {}) },
    providers: (raw.providers ?? def.providers) as Settings['providers'],
    ffmpeg: path.join(ROOT, 'tools', 'ffmpeg', 'win', 'ffmpeg.exe'), ffprobe: path.join(ROOT, 'tools', 'ffmpeg', 'win', 'ffprobe.exe') } as Settings;
  const prev = readProject(s, prevId!);
  const name = nextPartName(prev.name);
  const p = createProject(s, {
    name, videoType: prev.videoType, skillId: prev.skillId, aspect: prev.aspect, targetDurationSec: prev.targetDurationSec,
    language: prev.language, quality: prev.quality, channelId: prev.channelId, maxProductionMin: prev.maxProductionMin, sceneConcurrency: prev.sceneConcurrency,
    idea: nextPartIdea(prev),
  } as never) as Project;
  const pages = fs.readdirSync(pagesDir!).filter((f) => /\.(webp|png|jpe?g)$/i.test(f)).sort().map((f) => path.join(pagesDir!, f));
  addAttachments(p, projectDirOf(s, p.id), pages);
  const src = prev as unknown as Record<string, unknown>, dst = p as unknown as Record<string, unknown>;
  for (const k of NEXT_PART_KEEP) if (src[k] !== undefined) dst[k] = JSON.parse(JSON.stringify(src[k]));
  p.continuationOf = { id: prev.id, name: prev.name, part: partNumber(p.name) };
  /* cópia dos retratos/cenários/objetos (copyPartAssets do main.ts) */
  const from = projectDirOf(s, prev.id), to = projectDirOf(s, p.id);
  const have = new Set((p.attachments ?? []).map((a) => a.file.toLowerCase()));
  let n = 0;
  for (const a of nextPartAssets(prev.attachments)) {
    const f = path.join(from, 'assets', 'user', a.file);
    if (!fs.existsSync(f) || have.has(a.file.toLowerCase())) continue;
    fs.mkdirSync(path.dirname(path.join(to, 'assets', 'user', a.file)), { recursive: true });
    fs.copyFileSync(f, path.join(to, 'assets', 'user', a.file));
    p.attachments = [...(p.attachments ?? []), { ...a }]; have.add(a.file.toLowerCase()); n++;
  }
  const pc = path.join(from, 'assets', 'characters');
  if (fs.existsSync(pc)) {
    fs.mkdirSync(path.join(to, 'assets', 'characters'), { recursive: true });
    for (const f of fs.readdirSync(pc)) if (/\.(png|jpe?g|webp)$/i.test(f) && !fs.existsSync(path.join(to, 'assets', 'characters', f))) fs.copyFileSync(path.join(pc, f), path.join(to, 'assets', 'characters', f));
  }
  const st = (p.attachments ?? []).find((a) => /^style-reference\./i.test(a.file));
  if (p.styleRef && st) p.styleRef = { ...p.styleRef, file: path.join(to, 'assets', 'user', st.file) };
  /* executores de texto: só o modelo pedido (e o automático de reserva) */
  if (hm) {
    const [harness, model] = hm.split('/');
    for (const step of p.route.steps as Array<{ bindings?: Array<Record<string, unknown>> }>) {
      if (step.bindings?.some((b) => b['type'] === 'harness')) step.bindings = [{ type: 'harness', harness, model }, { type: 'harness', harness: 'auto' }];
    }
  }
  saveProjectFile(s, p);
  console.log('PROJETO', p.id, '|', p.name, '| páginas', pages.length, '| copiados', n, '| elenco', (p.characters ?? []).length);
  for (const st2 of p.route.steps as Array<{ id: string; bindings?: Array<Record<string, unknown>> }>) console.log(' ', st2.id, JSON.stringify(st2.bindings?.[0] ?? {}));
})().catch((e) => { console.error('ERRO', (e as Error).message); process.exit(1); });
