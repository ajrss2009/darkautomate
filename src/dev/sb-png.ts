/* temporário (não commitar): storyboard das primeiras N cenas em imagem (out/storyboard-print.html → PNG pelo Edge headless) */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildStoryboard, storyboardImageHtml } from '../main/project-storyboard';
import type { Project } from '../shared/types';

const dir = path.resolve(process.argv[2]!);
const n = Number(process.argv[3]) || 29;
const p = JSON.parse(fs.readFileSync(path.join(dir, 'project.json'), 'utf8')) as Project;
const board = buildStoryboard({ ...p, scenes: p.scenes.slice(0, n) });
const { html, w, h } = storyboardImageHtml(board, p.aspect ?? '16:9', dir);
fs.mkdirSync(path.join(dir, 'out'), { recursive: true });
const page = path.join(dir, 'out', 'storyboard-print.html');
fs.writeFileSync(page, html);
const png = path.join(dir, 'storyboard', 'storyboard.png');
execFileSync('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', `--window-size=${w},${h}`, `--screenshot=${png}`, `file:///${page.replace(/\\/g, '/')}`], { stdio: 'ignore', timeout: 120000 });
console.log(png, w, h);
