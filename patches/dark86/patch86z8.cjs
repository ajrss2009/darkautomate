// Patch 86z8: modelo do harness que nao existe mais (ex.: o Antigravity trocou "gemini-3.8-flash-low" pelos
// "gemini-4-hydrogen-*") -> usa o modelo da lista do harness com o mesmo nivel (low/medium/high/xhigh).
// Rotas, skills e projetos antigos continuam funcionando sem editar cada um.
const fs = require('fs');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86z8 */')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, () => y); };
rep(`  let model = !b.model || b.model === "auto" ? void 0 : b.model;
  if (!model && isHttpHarness(cfg) && !cfg.defaultModel) model = (await httpModels(cfg).catch(() => []))[0];
  return { id, cfg, model };`,
`  let model = !b.model || b.model === "auto" ? void 0 : b.model;
  if (!model && isHttpHarness(cfg) && !cfg.defaultModel) model = (await httpModels(cfg).catch(() => []))[0];
  /* 86z8 */
  const list86 = Array.isArray(cfg.models) ? cfg.models.map(String) : [];
  if (model && list86.length && !list86.includes(model)) {
    const lvl = (/(xhigh|high|medium|low)$/i.exec(model) || [])[1]?.toLowerCase() ?? "low";
    const fam0 = list86.filter((m) => m.split("-")[0] === model.split("-")[0]);
    const fam = fam0.length ? fam0 : list86;
    const pick86 = fam.find((m) => m.toLowerCase().endsWith("-" + lvl)) ?? fam.find((m) => /-low$/i.test(m)) ?? fam[0];
    if (pick86) model = pick86;
  }
  return { id, cfg, model };`);
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
