// Patch 86n: Snapgen "high traffic / try again / 429 / 503" no vídeo → espera e tenta de novo no MESMO modelo
// (1, 3 e 5 min) antes de cair para a reserva da etapa.
const fs = require('fs');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86n: Snapgen ocupado */')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, y); };
rep('async function snapgenVideo(p, model, prompt, o) {\n',
`/* 86n: Snapgen ocupado */
async function snapgenVideo(p, model, prompt, o) {
  const waits = [60, 180, 300];
  for (let i = 0; ; i++) {
    try {
      return await snapgenVideoOnce(p, model, prompt, o);
    } catch (e) {
      const msg = String(e?.message ?? e);
      if (o.signal?.aborted || i >= waits.length || !/high traffic|try again|too many|busy|overload|\\b429\\b|\\b503\\b|\\b502\\b/i.test(msg)) throw e;
      o.log?.(\`Snapgen ocupado (\${msg.slice(0, 90)}) \\u2014 esperando \${waits[i] / 60} min e tentando de novo no \${model} (\${i + 1}/\${waits.length})\`);
      await snapSleep(waits[i] * 1e3, o.signal);
    }
  }
}
async function snapgenVideoOnce(p, model, prompt, o) {
`);
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
