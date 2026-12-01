// Patch 86z: o H3 as vezes so comeca a falar aos 4 s e a fala nao cabe (s22). A linha de fala agora pede
// para comecar no primeiro segundo e terminar antes do fim do clipe.
const fs = require('fs');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86z */')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, () => y); };
rep('Do not invent words or a fake language; pronounce only the words inside <d>. This is the only line; before and after it there is no speech at all, only silence and ambient sound.`;',
    'Do not invent words or a fake language; pronounce only the words inside <d>. The line starts right away, within the first second of the clip, at a natural brisk pace, and is fully finished before the clip ends. This is the only line; before and after it there is no speech at all, only silence and ambient sound.`; /* 86z */');
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
// 86z (2): palavra com 1-2 letras diferentes tambem conta (intrometida = entrometida)
{
  let u = fs.readFileSync(file, 'utf8');
  const a = "  const near86 = (a, b) => a === b || a.length > 3 && b.length > 3 && (a.startsWith(b.slice(0, 4)) || b.startsWith(a.slice(0, 4)));";
  if (!u.includes(a)) throw new Error('near86');
  if (!u.includes('lev86')) {
    u = u.replace(a, "  const lev86 = (a, b) => { const d = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const q = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } } return d[b.length]; };\n" + a.slice(0, -1) + " || a.length > 4 && b.length > 4 && lev86(a, b) <= Math.max(1, Math.floor(Math.min(a.length, b.length) / 4));");
    fs.writeFileSync(file, u);
  }
  console.log('ok (2)');
}
