/**
 * Cria um projeto "Quadrinho para Vídeo — MiniMax H3" de teste com quadros de HQ (como o filmforge_create_project do MCP).
 * Uso: node dist/dev/comic-test.js <nome> <duraçãoAlvoSeg> <quadro1> [quadro2 ...]   → imprime o id do projeto
 * Depois: node dist/dev/run-project.js <id>
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { createProject, defaultSettings, projectsDir } from '../main/settings';
import * as lib from '../main/library';
import * as attachments from '../main/attachments';
import * as ops from '../main/ops';
import { remapDrives } from '../main/relpaths';
import type { Project, Settings } from '../shared/types';

const SETTINGS_FILE = 'C:/Users/ajrss/AppData/Roaming/filmforge/settings.json';
const [name, dur, ...files] = process.argv.slice(2);
if (!name || !files.length) { console.error('uso: comic-test <nome> <seg> <quadros...>'); process.exit(2); }

const raw = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8').replace(/^\uFEFF/, '')) as Partial<Settings>;
const def = defaultSettings(raw.workspace ?? 'C:/Users/ajrss/OneDrive/Documentos/FilmForge');
let s = { ...def, ...raw, harnesses: { ...def.harnesses, ...(raw.harnesses ?? {}) }, defaults: { ...def.defaults, ...(raw.defaults ?? {}) } } as Settings;
s = remapDrives(s, [process.execPath, projectsDir(s)], (f) => fs.existsSync(f)).data;

const skillId = 'quadrinho-video-dialogos';
const skill = lib.getSkill(s, skillId);
if (!skill) throw new Error(`skill ${skillId} não encontrada`);
const p = createProject(s, {
  name, idea: `Teste: ${files.length} quadro(s) de HQ dos anos 1950 viram vídeo, um plano de 4 a 8 segundos por quadro, com as falas dos balões.`,
  videoType: (skill.appearance ?? 'custom') as Project['videoType'], skillId, routeId: skill.routeId ?? skillId,
  aspect: '16:9', targetDurationSec: Number(dur) || 12, language: 'pt-BR', quality: 'standard',
});
const dir = path.join(projectsDir(s), p.id);
const added = attachments.addAttachments(p, dir, files.filter((f) => fs.existsSync(f)));
for (const a of added) attachments.updateAttachment(p, a.file, { use: 'scene' });
ops.saveProjectFile(s, p);
console.log(p.id);
