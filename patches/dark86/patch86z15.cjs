// Patch 86z15: cenas com fala do H3/Muse sempre entre 8 e 10 s. Antes, se a fala cabia, a cena mantinha a
// duracao do plano ate 15 s (o THE BOSS saiu com cenas de 11-12 s).
const fs = require('fs');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86z15 */')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, () => y); };
rep('  if (e0 + 0.3 <= dur0 && dur0 <= 15) return;\n',
    '  if (e0 + 0.3 <= dur0 && dur0 >= H3_FIT_MIN && dur0 <= H3_FIT_MAX) return; /* 86z15 */\n');
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
