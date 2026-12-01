// Patch 86v: personagem so citado na fala tambem fica fora das IDADES e do bloco "SAME CHARACTERS" do prompt
// (o Flow desenhava o Craig na s05 porque essas duas partes liam a fala).
const fs = require('fs');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86v */')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, () => y); };
rep('    const text2 = `${s3?.visualIntent ?? ""} ${s3?.narration ?? ""}`.toLowerCase();\n',
    '    const text2 = (s3?.visualIntent ? h3StripSpeech(s3.visualIntent) : `${s3?.narration ?? ""}`).toLowerCase(); /* 86v */\n');
rep('    characterLock(c.projectDir, s3?.visualIntent ?? ""),\n',
    '    characterLock(c.projectDir, h3StripSpeech(s3?.visualIntent ?? "")),\n');
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
