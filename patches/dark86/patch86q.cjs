// Patch 86q: o chat do agente do Flow acumula todos os pedidos num projeto só; conversa longa → "Algo deu errado".
// Agora: (1) depois de "Algo deu errado", o próximo pedido abre um projeto NOVO (conversa limpa);
//        (2) a cada 25 pedidos na mesma conta, troca de projeto preventivamente.
const fs = require('fs');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86q: projeto novo no Flow */')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, y); };

rep('var flowLocks = /* @__PURE__ */ new Map();\n',
    'var flowLocks = /* @__PURE__ */ new Map();\n/* 86q: projeto novo no Flow */\nvar flowReqCount = /* @__PURE__ */ new Map();\nvar FLOW_PROJECT_MAX = 25;\n');

rep('        got = await gen(fictional ? FICTIONAL : "");\n        break;\n',
`        got = await gen(fictional ? FICTIONAL : "");
        {
          const n86 = (flowReqCount.get(acc.id) ?? 0) + 1;
          flowReqCount.set(acc.id, n86);
          if (n86 >= FLOW_PROJECT_MAX) {
            flowReqCount.set(acc.id, 0);
            setFlowProject(c.settings, acc.id, "");
            c.log(\`Flow: \${FLOW_PROJECT_MAX} pedidos neste projeto \\u2014 o pr\\xF3ximo abre um projeto novo (conversa curta evita "Algo deu errado")\`);
          }
        }
        break;
`);

rep('        if (c.signal.aborted || tent >= 3 || !pageGlitch(e)) throw e;\n',
`        if (/algo deu errado|something went wrong/i.test(String(e?.message ?? ""))) {
          flowReqCount.set(acc.id, 0);
          setFlowProject(c.settings, acc.id, "");
          c.log('Flow: "Algo deu errado" \\u2014 o pr\\xF3ximo pedido abre um projeto NOVO no Flow (conversa limpa)');
        }
        if (c.signal.aborted || tent >= 3 || !pageGlitch(e)) throw e;
`);
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
