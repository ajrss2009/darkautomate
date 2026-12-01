// Patch 86y: placar da fala do H3 mais tolerante (falsos "faltaram palavras" gastavam tomadas):
// numeros por extenso = algarismos, pro/pra = para, siglas (P.D. = PD), palavra quase igual conta.
const fs = require('fs');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86y */')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, () => y); };

// troca a linha "const n = ..." logo depois de "function h3SpeechScore(c) {"
const head = 'function h3SpeechScore(c) {\n';
const a0 = t.indexOf(head);
if (a0 < 0 || t.indexOf(head, a0 + 1) >= 0) throw new Error('h3SpeechScore');
const l0 = a0 + head.length;
const l1 = t.indexOf('  let heard = "";\n', l0);
if (l1 < 0 || l1 - l0 > 300) throw new Error('linha const n');
const neu = [
  '  /* 86y */',
  '  const NUM = { "1": "um", "2": "dois", "3": "tres", "4": "quatro", "5": "cinco", "6": "seis", "7": "sete", "8": "oito", "9": "nove", "10": "dez", "20": "vinte", "30": "trinta", "40": "quarenta", "50": "cinquenta", "100": "cem", "1000": "mil" };',
  '  const SYN = { pro: "para", pra: "para", pros: "para", pras: "para", ta: "esta", to: "estou", ce: "voce", vc: "voce", num: "em", numa: "em", no: "em", na: "em" };',
  '  const n = (t) => String(t ?? "").toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").replace(/\\b([a-z])\\.(?=[a-z]\\.?)/g, "$1").replace(/[^a-z0-9 ]+/g, " ").split(/\\s+/).filter(Boolean).map((w) => NUM[w] ?? SYN[w] ?? w);',
  '  const near86 = (a, b) => a === b || a.length > 3 && b.length > 3 && (a.startsWith(b.slice(0, 4)) || b.startsWith(a.slice(0, 4)));',
  ''
].join('\n');
t = t.slice(0, l0) + neu + t.slice(l1);

rep('  for (const w of exp) if (bag.get(w)) { hit++; bag.set(w, bag.get(w) - 1); }\n',
`  let lastOk = false;
  for (let i = 0; i < exp.length; i++) {
    const w = exp[i];
    let ok = false;
    if (bag.get(w)) { hit++; bag.set(w, bag.get(w) - 1); ok = true; }
    else {
      const k = [...bag.keys()].find((g) => bag.get(g) > 0 && near86(w, g));
      if (k) { hit++; bag.set(k, bag.get(k) - 1); ok = true; }
    }
    if (i === exp.length - 1) lastOk = ok;
  }
`);
rep('  const score = Math.max(0, cover - extra * 0.6);\n  const why = cover < 0.8 ?',
    '  const score = lastOk || exp.length < 3 ? Math.max(0, cover - extra * 0.6) : Math.min(0.7, Math.max(0, cover - extra * 0.6));\n  const why = !lastOk && exp.length >= 3 ? `fim da fala cortado (${Math.round(cover * 100)}% da fala)` : cover < 0.8 ?');
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
