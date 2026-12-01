// Patch 86z12: modo "so folhas" (project.refsOnly): na etapa de imagem o Flow gera apenas as folhas dos
// personagens da cena (uma vez cada) e NAO gera o quadro da cena — o video usa as folhas como referencia
// (workflow ref2va-elenco). A etapa de imagem fica opcional nesse modo.
const fs = require('fs');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86z12 */')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, () => y); };
rep('    const styleRefImg = k === "thumbnail" ? thumbStyleImage(c.settings, c.project) : void 0;\n',
`    /* 86z12 */
    if (c.scene && k === "image" && c.project.refsOnly) {
      const have = charactersInScene(c.projectDir, c.scene, 4).map((ch) => characterPhoto(c.project, c.projectDir, ch.name) ?? portraitFile(c.projectDir, ch.name)).filter((f) => fs63.existsSync(f));
      c.log(\`modo s\\xF3 folhas: \${have.length} folha(s) de personagem prontas para a cena (sem quadro da cena)\`);
      return { files: [] };
    }
    const styleRefImg = k === "thumbnail" ? thumbStyleImage(c.settings, c.project) : void 0;
`);
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
