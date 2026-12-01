// Patch 86z13: semente fixa nas historias. Projeto com skill/rota de historia (quadrinho, novelinha, drama,
// historia, storyboard, comic) usa a mesma semente em todas as cenas: project.seed, senao
// settings.defaults.storySeed, senao 1916624739. Novas tomadas (fala errada) usam semente+1, +2.
const fs = require('fs');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86z13 */')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, () => y); };
rep('function commonVars(c, side) {\n',
`/* 86z13 */
var STORY_SEED = 1916624739;
var isStoryProject = (p) => /quadrinho|hist[o\\xF3]ria|novel|drama|story|comic|storyboard/i.test(\`\${p?.skillId ?? p?.skill?.id ?? ""} \${p?.routeId ?? p?.route?.id ?? ""}\`);
function projectSeed(p, settings) {
  const own = Number(p?.seed);
  if (Number.isFinite(own) && own > 0) return own % 2147483647;
  if (!isStoryProject(p)) return 0;
  const def = Number(settings?.defaults?.storySeed);
  return (Number.isFinite(def) && def > 0 ? def : STORY_SEED) % 2147483647;
}
function commonVars(c, side) {
`);
rep('    seed: (seedBase + (c.scene?.index ?? 0) + (c.scene?.variation ?? 0) * 1e3) % 2147483647,',
    '    seed: projectSeed(c.project, c.settings) || (seedBase + (c.scene?.index ?? 0) + (c.scene?.variation ?? 0) * 1e3) % 2147483647,');
rep('        const nseed = Math.floor(Math.random() * 2147483646) + 1;',
    '        const nseed = projectSeed(c.project, c.settings) ? (projectSeed(c.project, c.settings) + tent - 1) % 2147483647 : Math.floor(Math.random() * 2147483646) + 1;');
rep('        h3.settings["seed"] = Math.floor(Math.random() * 2147483646) + 1;',
    '        h3.settings["seed"] = projectSeed(c.project, c.settings) ? (projectSeed(c.project, c.settings) + tent - 1) % 2147483647 : Math.floor(Math.random() * 2147483646) + 1;');
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
