// Patch 86z3: prompt do MiniMax H3 enxuto (~120-150 palavras em vez de ~420).
// Sai: idades repetidas, bloco "SAME CHARACTERS", "Locked traits", regras de fala duplicadas, ingles errado ("a excited").
// Fica: descricao visual em ingles (h3VisualFor) + UMA linha de fala + silencio dos outros.
const fs = require('fs');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86z3 */')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, () => y); };

// 1) visual do H3 = so a descricao visual em ingles
rep('  const lib = !h3Talk && (c.project.characters',
    '  if (h3Talk) return h3VisualFor(s3); /* 86z3 */\n  const lib = !h3Talk && (c.project.characters');

// 2) linha de fala curta e em ingles correto
const a = t.indexOf('  return `${who} speaks in a ${how} tone');
if (a < 0) throw new Error('linha de fala');
const b = t.indexOf('\n', a);
t = t.slice(0, a) +
  '  const art86 = /^[aeiou]/i.test(how) ? "an" : "a";\n' +
  '  const pt86 = /Portuguese/.test(said);\n' +
  '  return `${who} speaks in ${art86} ${how} tone${pt86 ? " with a natural Brazilian Portuguese accent" : ""}, lips in sync, and says: ${said} The line starts within the first second and ends before the clip ends. Only ${o.speaker} speaks; everyone else stays silent with closed lips.`;' +
  t.slice(b);

// 3) regra "so <d> e falado" curta
const c0 = t.indexOf('var H3_ONLY_D = ');
const c1 = t.indexOf('\n', c0);
t = t.slice(0, c0) + 'var H3_ONLY_D = "Spoken words: only the text inside <d>; all other text is silent visual direction.";' + t.slice(c1);

fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
// 86z3 (2): traducao da rubrica pede camera parada e luz fixa; versao 2 (retraduz as cenas que faltam)
{
  let u = fs.readFileSync(file, 'utf8');
  if (!u.includes('CAMERA PARADA')) {
    const x1 = 'var H3_VIS_V = 1;';
    const x2 = '"Ate 90 palavras.",';
    if (!u.includes(x1) || !u.includes(x2)) throw new Error('86z3 (2) ancora');
    u = u.replace(x1, 'var H3_VIS_V = 2;').replace(x2, '"CAMERA PARADA no tripe (sem zoom, sem aproximar, sem panoramica). Diga de onde vem a luz (janela, lareira, lampiao, sol) e que ela fica igual o plano todo. Nao descreva roupa nem rosto em detalhe (o quadro inicial ja mostra): so nome, posicao e acao.",\n    "Ate 70 palavras.",');
    fs.writeFileSync(file, u);
  }
  console.log('ok (2)');
}
