// Patch 86z14: roupa (cor e tipo) de cada personagem sempre na descricao, junto com o ambiente.
//  - prompt do video H3: linha "Wardrobe" automatica tirada da biblia para quem esta na cena;
//  - plano de cenas e lote de descricoes: pedem a cor/tipo da roupa e o ambiente (antes mandavam omitir).
const fs = require('fs');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86z14 */')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, () => y); };

rep('  if (h3Talk) return h3VisualFor(s3); /* 86z3 */\n',
    '  if (h3Talk) return [h3VisualFor(s3), wardrobeLine(c.projectDir, s3)].filter(Boolean).join(" "); /* 86z3 */\n');

rep('function characterSheet(projectDir) {\n',
`/* 86z14 */
var WARDROBE_RE = /dress|suit|shirt|coat|blouse|skirt|hat|cap|tie|jacket|vest|jeans|apron|gown|sweater|uniform|trousers|pants|cardigan|robe|tuxedo|fur|scarf|glove|boots|shoes|blazer|jodhpurs|overalls|bow tie|pearl|necklace|earring|choker/i;
function wardrobeLine(projectDir, scene) {
  try {
    const parts = charactersInScene(projectDir, scene, 4).map((ch) => {
      const w = String(ch.look ?? "").split(/,\\s*|;\\s*/).filter((x) => WARDROBE_RE.test(x)).map((x) => x.trim().replace(/\\.$/, ""));
      return w.length ? \`\${ch.name} wears \${w.join(", ")}\` : "";
    }).filter(Boolean);
    return parts.length ? \`Wardrobe (exactly these colors and clothes in every shot): \${parts.join("; ")}.\` : "";
  } catch {
    return "";
  }
}
function characterSheet(projectDir) {
`);

rep('Nao descreva roupa nem rosto em detalhe (o quadro inicial ja mostra): so nome, posicao e acao. Ate 70 palavras por cena.',
    'Cite a COR e o tipo da roupa de cada personagem (igual a biblia) e descreva o ambiente (lugar, moveis, luz). Ate 80 palavras por cena.');
rep('sem roupa/rosto em detalhe, sem fala',
    'com a COR e o tipo da roupa de cada personagem (igual \\xE0 b\\xEDblia) e o ambiente (lugar, m\\xF3veis, luz), sem fala');
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
// 86z14 (2): cena SEM fala no video H3 tambem usa h3Visual + roupa (antes caia no prompt antigo em portugues)
{
  let u = fs.readFileSync(file, 'utf8');
  const a = '  if (h3Talk) return [h3VisualFor(s3), wardrobeLine(c.projectDir, s3)].filter(Boolean).join(" "); /* 86z3 */';
  if (!u.includes(a)) throw new Error('86z14 (2) ancora');
  u = u.replace(a, '  if (h3Talk || c.step?.kind === "video" && isH3Video(c.binding) && s3?.h3Visual) return [h3VisualFor(s3), wardrobeLine(c.projectDir, s3)].filter(Boolean).join(" "); /* 86z3 */');
  fs.writeFileSync(file, u);
  console.log('ok (2)');
}
