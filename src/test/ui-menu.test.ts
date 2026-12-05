import * as assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';

/* Trava de regressão do menu: a Vila, o Roteiro e o Storyboard entram, mas NENHUM menu antigo pode sumir.
   Também confere as chaves de ícone que o renderer injeta em cada botão do menu. */
const root = path.resolve(__dirname, '..', '..');
const html = fs.readFileSync(path.join(root, 'src', 'renderer', 'index.html'), 'utf8');
const icons = fs.readFileSync(path.join(root, 'src', 'renderer', 'icons.ts'), 'utf8');

const tabs = ['projects', 'vila', 'new', 'batch', 'editor', 'script', 'storyboard3d', 'run', 'routes', 'skills',
  'characters', 'providers', 'agents', 'videos', 'channels', 'automations', 'telegram', 'plugins', 'settings'];
for (const t of tabs) assert.match(html, new RegExp(`data-tab="${t}"`), `menu "${t}" presente`);
for (const i of ['vila', 'script', 'storyboard3d', 'telegram', 'mcp']) assert.match(icons, new RegExp(`\\b${i}: \\[`), `ícone "${i}" presente`);
assert.match(html, /interface\.js/, 'seletor de interface carregado');

console.log('ui-menu tests: OK');
