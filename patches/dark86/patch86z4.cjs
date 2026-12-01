// Patch 86z4: sem pedido ao harness por cena.
//  - o plano de cenas ja escreve "h3Visual" (ingles, so visual, camera parada, luz fixa) quando a fala e do MiniMax H3;
//  - o app guarda esse campo; cenas sem ele recebem a descricao num UNICO pedido para o projeto todo (lotes de 40).
const fs = require('fs');
const path = require('path');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86z4:')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, () => y); };

// 1) troca h3VisualEnglish (ate h3SpeechScore) pela versao em lote
const a = t.indexOf('async function h3VisualEnglish(settings, project, projectDir, scene, signal, log) {\n');
const b = t.indexOf('function h3SpeechScore(c) {\n', a);
if (a < 0 || b < 0 || b - a > 6000) throw new Error('h3VisualEnglish');
t = t.slice(0, a) + fs.readFileSync(path.join(__dirname, 'patch86z4.snippet.js'), 'utf8').replace(/\r\n/g, '\n') + t.slice(b);

// 2) h3VisualFor aceita a descricao do plano
rep('  if (s3?.h3Visual && s3.h3VisualSrc === h3VisSrc(s3)) return s3.h3Visual;\n',
    '  if (s3?.h3Visual && (s3.h3VisualSrc === "plan" || s3.h3VisualSrc === h3VisSrc(s3))) return s3.h3Visual;\n');

// 3) importacao do plano guarda h3Visual
rep('        videoPrompt: s3.videoPrompt,\n        speaker,\n',
    '        videoPrompt: s3.videoPrompt,\n        h3Visual: typeof s3.h3Visual === "string" && s3.h3Visual.trim() ? s3.h3Visual.trim().slice(0, 800) : void 0,\n        h3VisualSrc: typeof s3.h3Visual === "string" && s3.h3Visual.trim() ? "plan" : void 0,\n        speaker,\n');

// 4) plano de cenas pede o campo
rep(`"delivery" curto.'`,
    `"delivery" curto. Inclua tamb\\xE9m em cada cena com fala o campo "h3Visual": em INGL\\xCAS, at\\xE9 70 palavras, s\\xF3 o que se v\\xEA (enquadramento, nomes em MAI\\xDASCULAS, posi\\xE7\\xE3o, a\\xE7\\xE3o simples e lenta, de onde vem a luz, que fica igual), c\\xE2mera parada no trip\\xE9, sem roupa/rosto em detalhe, sem fala, aspas, idioma ou sotaque.'`);
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
