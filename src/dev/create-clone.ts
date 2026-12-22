/**
 * Cria um projeto de CLONE (skill clonar-video-troca) com o vídeo anexado e o motor escolhido — o mesmo caminho do
 * "Novo projeto" do app (withCloneEngine + createProject + anexo). Uso: node dist/dev/create-clone.js <video> <motor> "<pedido>" [nome] [imagem::nota ...]
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { createProject, defaultSettings, projectDirOf } from '../main/settings';
import { withCloneEngine } from '../main/clone-engine';
import * as attachments from '../main/attachments';
import * as ops from '../main/ops';
import type { Settings } from '../shared/types';

const SETTINGS_FILE = 'C:/Users/ajrss/AppData/Roaming/filmforge/settings.json';
const [video, engine, idea, name, ...refArgs] = process.argv.slice(2);
if (!video || !fs.existsSync(video) || !engine || !idea) { console.error('uso: create-clone <video> <motor> "<pedido>" [nome]'); process.exit(2); }
const raw = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8').replace(/^\uFEFF/, '')) as Partial<Settings>;
const s = { ...defaultSettings(raw.workspace ?? ''), ...raw } as Settings;
const input = withCloneEngine({ name: name || 'Clone de teste', idea, videoType: 'custom', aspect: '9:16', targetDurationSec: 60, language: 'pt-BR', skillId: 'clonar-video-troca', cloneEngine: engine } as never) as never;
const p = createProject(s, input);
(p as { cloneEngine?: string }).cloneEngine = engine;
const [a] = attachments.addAttachments(p, projectDirOf(s, p.id), [path.resolve(video)]);
if (a) attachments.updateAttachment(p, a.file, { note: 'vídeo original do clone' });
for (const r of refArgs) {
  const [file, note] = r.split('::');
  const [b] = attachments.addAttachments(p, projectDirOf(s, p.id), [path.resolve(file!)]);
  if (b && note) attachments.updateAttachment(p, b.file, { note });
}
ops.saveProjectFile(s, p);
console.log(JSON.stringify({ id: p.id, route: p.routeId, skill: p.skillId, steps: p.route?.steps.map((x) => x.id), attachments: p.attachments }));
