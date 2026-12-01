// Patch 86z10: "fim da fala cortado" so olha a ultima palavra com 3+ letras
// (s76 terminava em "Rocking H" — o "H" e dito "aga" e o placar reprovava a cena).
const fs = require('fs');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86z10 */')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, () => y); };
rep('  let lastOk = false;\n  for (let i = 0; i < exp.length; i++) {\n',
    '  let lastOk = false;\n  /* 86z10 */\n  let lastIdx = exp.length - 1;\n  while (lastIdx > 0 && exp[lastIdx].length < 3) lastIdx--;\n  for (let i = 0; i < exp.length; i++) {\n');
rep('    if (i === exp.length - 1) lastOk = ok;\n', '    if (i === lastIdx) lastOk = ok;\n');
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
// 86z10 (2): numeros por extenso compostos ("oitenta e oito" = 88): algarismos viram palavras antes de comparar
{
  let u = fs.readFileSync(file, 'utf8');
  const a = '  const n = (t) => String(t ?? "").toLowerCase().normalize("NFD")';
  const k = u.indexOf(a, u.indexOf('/* 86y */'));
  if (k < 0) throw new Error('86z10 (2) ancora');
  if (!u.includes('num86')) {
    const fn = '  const num86 = (s) => String(s).replace(/\\b\\d{1,3}\\b/g, (d) => { const x = +d; const U = ["zero","um","dois","tres","quatro","cinco","seis","sete","oito","nove","dez","onze","doze","treze","quatorze","quinze","dezesseis","dezessete","dezoito","dezenove"]; const D = ["","","vinte","trinta","quarenta","cinquenta","sessenta","setenta","oitenta","noventa"]; const C = ["","cento","duzentos","trezentos","quatrocentos","quinhentos","seiscentos","setecentos","oitocentos","novecentos"]; if (x === 100) return "cem"; const c = Math.floor(x / 100), r = x % 100; const rr = r < 20 ? (r || c ? (r ? U[r] : "") : "zero") : D[Math.floor(r / 10)] + (r % 10 ? " e " + U[r % 10] : ""); return [c ? C[c] : "", rr].filter(Boolean).join(" e "); });\n';
    u = u.slice(0, k) + fn + u.slice(k).replace('  const n = (t) => String(t ?? "")', '  const n = (t) => num86(String(t ?? ""))');
    fs.writeFileSync(file, u);
  }
  console.log('ok (2)');
}
