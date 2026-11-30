// Patch 86o: conta do Flow no limite (cota, limite diário, créditos) → aviso claro no log com o nome da conta
// e onde trocar (cartão Produção do projeto). O app NÃO troca de conta sozinho.
const fs = require('fs');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86o: aviso de limite do Flow */')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, y); };

rep('var flowExec = (o) => {\n  const one = flowExecFor(o);\n  return async (c) => {\n    const b = c.binding;\n    const fixed = c.project.flowAccount || b.account;\n    if (fixed) return one(c, fixed);\n',
`/* 86o: aviso de limite do Flow */
var FLOW_LIMIT = /daily limit|usage limit|reached your( daily)? limit|limit reached|rate limit|quota|cota|limite di[a\\xE1]rio|limite de uso|atingiu o limite|insufficient credits|not enough credits|out of credits|sem cr[e\\xE9]ditos|cr[e\\xE9]ditos insuficientes/i;
function warnFlowLimit(c, accId, e) {
  const msg = String(e?.message ?? e ?? "");
  if (!FLOW_LIMIT.test(msg)) return;
  let label = accId || "padr\\xE3o";
  try {
    label = flowAccount(c.settings, accId).label || label;
  } catch {
  }
  c.log(\`\\u26A0 a conta do Flow "\${label}" parece ter atingido o limite (\${msg.slice(0, 120)}). O app N\\xC3O troca de conta sozinho: escolha outra conta no cart\\xE3o Produ\\xE7\\xE3o do projeto (\\u{1F30A} Conta do Flow) ou aguarde o limite renovar.\`);
}
var flowExec = (o) => {
  const one0 = flowExecFor(o);
  const one = async (c, id) => {
    try {
      return await one0(c, id);
    } catch (e) {
      warnFlowLimit(c, id, e);
      throw e;
    }
  };
  return async (c) => {
    const b = c.binding;
    const fixed = c.project.flowAccount || b.account;
    if (fixed) return one(c, fixed);
`);
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
