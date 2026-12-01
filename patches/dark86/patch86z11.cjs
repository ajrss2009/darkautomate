// Patch 86z11: ref2va so com elenco (sem quadro da cena): as folhas entram como <Picture 1..N> e o prompt
// nao fala de uma "scene composition" que nao existe.
const fs = require('fs');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86z11 */')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, () => y); };
rep('function castRefPrompt(prompt, chars) {\n  const subjects = chars.map((ch, i) => `<Subject ${i + 1}> is ${ch.name}, the person in <Picture ${i + 2}>; keep the face, hair and outfit of <Picture ${i + 2}>.`).join("\\n");',
    'function castRefPrompt(prompt, chars, hasScene = true) {\n  /* 86z11 */\n  const off = hasScene ? 2 : 1;\n  const subjects = chars.map((ch, i) => `<Subject ${i + 1}> is ${ch.name}, the person in <Picture ${i + off}>; keep the face, hair and outfit of <Picture ${i + off}>.`).join("\\n");');
rep('<Picture 1> is the scene composition (setting, framing, light and positions) to follow.\n${subjects}',
    '${hasScene ? "<Picture 1> is the scene composition (setting, framing, light and positions) to follow.\\n" : ""}${subjects}');
rep('  node.inputs.prompt = castRefPrompt(base, chars.slice(0, uploads.length));',
    '  node.inputs.prompt = castRefPrompt(base, chars.slice(0, uploads.length), used > 0);');
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
