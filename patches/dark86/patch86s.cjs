// Patch 86s: ComfyUI (MiniMax H3 Taomate etc.) - tempo de cada clipe no log e nova tomada quando a fala sai diferente do roteiro.
const fs = require('fs');
const path = require('path');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86s: mesma checagem')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, () => y); };
const snip = fs.readFileSync(path.join(__dirname, 'patch86s.snippet.js'), 'utf8').replace(/\r\n/g, '\n');
rep('  const pid = await client.submit(graph);\n  c.log(`ComfyUI prompt_id=${pid}`);\n',
    '  const t86s = Date.now();\n  const pid = await client.submit(graph);\n  c.log(`ComfyUI prompt_id=${pid}`);\n');
rep('  if (h3Talk && !dubAudio) await keepVideoSpeech(c, finalDest, o.toolsDir ?? path62.resolve(__dirname, "../../tools"));\n', snip);
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
