// Patch 86x: o Flow responde "Voce esta fazendo solicitacoes muito rapido. Diminua o ritmo" e o app ficava
// esperando 720 s / 30 min. Agora: (1) reconhece o aviso na hora; (2) espera 2, 4 e 6 min e tenta de novo;
// (3) intervalo minimo de 25 s entre pedidos na mesma conta.
const fs = require('fs');
const path = require('path');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86x:')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, () => y); };
const snip = fs.readFileSync(path.join(__dirname, 'patch86x.snippet.js'), 'utf8').replace(/\r\n/g, '\n');
const part = (name) => { const m = new RegExp('//@@' + name + '\\n([\\s\\S]*?)(?=//@@|$)').exec(snip); if (!m) throw new Error('snippet ' + name); return m[1]; };

rep('        if (lastErr0) {\n          await dbg("algo deu errado");\n', part('DETECT') + '        if (lastErr0) {\n          await dbg("algo deu errado");\n');
rep('var flowReqCount = /* @__PURE__ */ new Map();\n', 'var flowReqCount = /* @__PURE__ */ new Map();\nvar flowNextAt = /* @__PURE__ */ new Map();\nvar FLOW_GAP_MS = 25e3;\n');
rep('    let got;\n    let fictional = false;\n    for (let tent = 1; ; tent++) {\n      try {\n        got = await gen(fictional ? FICTIONAL : "");\n',
    '    let got;\n    let fictional = false;\n    let slow86 = 0;\n    for (let tent = 1; ; tent++) {\n      try {\n        {\n          const w86 = (flowNextAt.get(acc.id) ?? 0) - Date.now();\n          if (w86 > 0) await new Promise((r) => setTimeout(r, w86));\n          flowNextAt.set(acc.id, Date.now() + FLOW_GAP_MS);\n        }\n        got = await gen(fictional ? FICTIONAL : "");\n');
rep('        if (/algo deu errado|something went wrong/i.test(String(e?.message ?? ""))) {\n          flowReqCount.set(acc.id, 0);\n',
    part('RETRY') + '        if (/algo deu errado|something went wrong/i.test(String(e?.message ?? ""))) {\n          flowReqCount.set(acc.id, 0);\n');
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
