// Patch 86z6:
//  1) lote das descricoes H3: entrada curta por cena (<=300 chars), lotes de 10 (o prompt vai como argumento
//     de linha de comando e estourava o limite do Windows), leitura tolerante (JSON em ``` ou "s56: texto"),
//     e o comeco da resposta no log quando nada for lido;
//  2) sem descricao em ingles: texto generico em ingles (nunca a rubrica em portugues, que o H3 pode falar);
//  3) prompt com elenco (ref2va): folhas como "<Subject N> is NOME, the person in <Picture N+1>" sem a descricao
//     longa, resumo curto e o texto da cena uma vez so.
const fs = require('fs');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86z6 */')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, () => y); };

// 1a) entrada curta por cena + lotes de 10
rep('  for (let i = 0; i < todo.length; i += 40) {\n    const part = todo.slice(i, i + 40);',
    '  /* 86z6 */\n  const short86 = (s3) => { const v = h3StripSpeech(s3.visualIntent ?? ""); const pick = ["Cinematography", "Action", "Context"].map((k) => (new RegExp(k + ":\\\\s*([^]*?)(?=\\\\b(?:Subject|Action|Context|Style|Sound|Negative|Cinematography):|$)", "i").exec(v) || [])[1] || "").filter(Boolean).join(" ").replace(/\\s+/g, " ").trim(); return (pick || v).slice(0, 300); };\n  for (let i = 0; i < todo.length; i += 10) {\n    const part = todo.slice(i, i + 10);');
rep('      ...part.map((s3) => `${s3.id}: ${[h3StripSpeech(s3.visualIntent ?? ""), s3.camera ? `C\\xE2mera: ${s3.camera}` : ""].filter(Boolean).join(" ")}`),',
    '      ...part.map((s3) => `${s3.id}: ${short86(s3)}`),');
// 1b) leitura tolerante
rep('        const m = /\\{[\\s\\S]*\\}/.exec(String(r.stdout ?? ""));\n        const obj = m ? JSON.parse(m[0]) : {};\n        let n = 0;',
`        const out86 = String(r.stdout ?? "").replace(/\`\`\`(?:json)?/gi, "");
        let obj = {};
        try {
          const m = /\\{[\\s\\S]*\\}/.exec(out86);
          if (m) obj = JSON.parse(m[0]);
        } catch {
        }
        if (!Object.keys(obj).length) for (const mm of out86.matchAll(/^\\s*["']?(s\\d{2,3})["']?\\s*[:=|\\-]+\\s*["']?(.+?)["']?,?\\s*$/gm)) obj[mm[1]] = mm[2];
        let n = 0;`);
rep('        log(`\\u{1F3AC} MiniMax H3: ${n}/${part.length} descri\\xE7\\xF5es prontas`);',
    '        log(`\\u{1F3AC} MiniMax H3: ${n}/${part.length} descri\\xE7\\xF5es prontas${n ? "" : ` \\u2014 resposta: "${out86.replace(/\\s+/g, " ").slice(0, 200)}" ${r.ok === false ? `(erro: ${String(r.stderr ?? "").slice(0, 120)})` : ""}`}`);');

// 2) fallback generico em ingles
rep('  return h3StripSpeech(s3?.visualIntent ?? "") + (s3?.camera ? `. camera: ${s3.camera}` : "");\n',
    '  const who86 = s3?.speaker ? `${s3.speaker} and the other people` : "The people";\n  return `${who86} stay in the setting and positions shown in the reference picture, with subtle, slow natural gestures and calm breathing. The light source and mood of the picture stay the same.`;\n');

// 3) castRefPrompt enxuto
rep('  const subjects = chars.map((ch, i) => `<Subject ${i + 1}> is ${ch.name}, the person in <Picture ${i + 2}> (${ch.look}); preserve face, hair, body and outfit exactly from <Picture ${i + 2}>.`).join("\\n");',
    '  const subjects = chars.map((ch, i) => `<Subject ${i + 1}> is ${ch.name}, the person in <Picture ${i + 2}>; keep the face, hair and outfit of <Picture ${i + 2}>.`).join("\\n");\n  const sum86 = (String(prompt).match(/^[^.]*\\.[^.]*\\./) || [String(prompt).slice(0, 200)])[0];');
rep('[reference generation] ${prompt}\n', '[reference generation] ${sum86}\n');
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
