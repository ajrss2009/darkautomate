// Patch 86p: cena que falha NÃO para a execução inteira. As outras cenas seguem; no fim, as cenas que falharam
// são tentadas de novo (após 1 min). Só se ainda falharem a execução para (antes da montagem), como antes.
// O código novo está em patch86p.snippet.js.
const fs = require('fs');
const path = require('path');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86p: cena que falha n')) { console.log('já aplicado'); process.exit(0); }
const head = '  async function runScenePipeline(block2, conc) {\n';
const a = t.indexOf(head);
if (a < 0 || t.indexOf(head, a + 1) >= 0) throw new Error('runScenePipeline não encontrado (ou duplicado)');
const endMark = '    if (failure) throw new Error(failure);\n  }\n';
const b = t.indexOf(endMark, a);
if (b < 0) throw new Error('fim de runScenePipeline não encontrado');
const old = t.slice(a, b + endMark.length);
for (const must of ['let failure;', 'const worker = async () => {', 'falhou: ${r.reason}`;', 'Math.min(conc, Math.max(1, scenes.length)) }, worker));'])
  if (!old.includes(must)) throw new Error('bloco diferente do esperado: ' + must);
if (old.split('\n').length > 45) throw new Error('bloco maior que o esperado: ' + old.split('\n').length + ' linhas');
const neu = fs.readFileSync(path.join(__dirname, 'patch86p.snippet.js'), 'utf8').replace(/\r\n/g, '\n');
t = t.slice(0, a) + neu + t.slice(b + endMark.length);
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
