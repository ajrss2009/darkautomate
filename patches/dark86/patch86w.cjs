// Patch 86w: o recorte da fala do H3 silenciava palavras que o Whisper nao reconheceu nas pontas
// (ex.: "Craig, querido..." -> o "Craig" sumia). Agora so corta onde ha fala EXTRA transcrita
// antes/depois da fala esperada; sem fala extra, o audio fica inteiro.
const fs = require('fs');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86w */')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, () => y); };
rep('    const from = Math.max(0, win2.start - 0.35), to = Math.min(total, win2.end + 0.5);\n',
`    /* 86w */
    const before = w.words.filter((x) => x.end <= win2.start - 0.02);
    const after = w.words.filter((x) => x.start >= win2.end + 0.02);
    const from = before.length ? Math.min(win2.start, Math.max(0, before[before.length - 1].end + 0.06)) : 0;
    const to = after.length ? Math.max(win2.end, Math.min(total, after[0].start - 0.06)) : total;
`);
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
