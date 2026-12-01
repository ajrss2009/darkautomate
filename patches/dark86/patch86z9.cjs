// Patch 86z9: a troca de modelo inexistente (86z8) tambem dentro do runHarness, que monta o comando —
// cobre todos os caminhos (etapas de texto chamavam o harness sem passar pelo resolveHarness).
const fs = require('fs');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86z9 */')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, () => y); };
rep('function buildArgs(cfg, prompt, model, effort) {\n  const out = [];\n  const m = model || cfg.defaultModel;\n',
`/* 86z9 */
function harnessModelAlias(cfg, model) {
  if (model && harnessKindOf(cfg) === "antigravity" && /^gemini-(3\.|4-argon)/i.test(model)) return "gemini-4-hydrogen-" + ((/(xhigh|high|medium|low)$/i.exec(model) || [])[1]?.toLowerCase() ?? "low");
  if (model && harnessKindOf(cfg) === "antigravity" && /^gemini-4-hydrogen/i.test(model)) return model;
  const list = Array.isArray(cfg?.models) ? cfg.models.map(String) : [];
  if (!model || !list.length || list.includes(model)) return model;
  const lvl = (/(xhigh|high|medium|low)$/i.exec(model) || [])[1]?.toLowerCase() ?? "low";
  const fam0 = list.filter((x) => x.split("-")[0] === String(model).split("-")[0]);
  const fam = fam0.length ? fam0 : list;
  return fam.find((x) => x.toLowerCase().endsWith("-" + lvl)) ?? fam.find((x) => /-low$/i.test(x)) ?? fam[0] ?? model;
}
function buildArgs(cfg, prompt, model, effort) {
  const out = [];
  const m = harnessModelAlias(cfg, model || cfg.defaultModel);
`);
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
