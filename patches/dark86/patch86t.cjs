// Patch 86t: modo intercalado (project.imagesFirst === false): quadros e videos em DUAS filas ao mesmo tempo.
// A fila de quadros (Flow) segue sem esperar a GPU; a fila de videos pega cada cena assim que o quadro dela fica pronto.
// Sem a opcao (padrao): continua "todos os quadros antes dos videos" (86r).
const fs = require('fs');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86t: duas filas */')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, () => y); };

rep('    if (project.imagesFirst === false || iv < 0 || lastImg < 0) return runScenePipelineOne(block2, conc);\n',
`    if (iv < 0 || lastImg < 0) return runScenePipelineOne(block2, conc);
    if (project.imagesFirst === false) {
      /* 86t: duas filas */
      const a0 = block2.slice(0, lastImg + 1), b0 = block2.slice(lastImg + 1);
      const imgId = block2[lastImg].id;
      let aEnd = false;
      const ready = (s3) => ["done", "skipped", "failed"].includes(String(s3.status?.[imgId] ?? ""));
      const waitImg = async (s3) => {
        while (!aEnd && !ready(s3) && !stopping()) await (deps.sleep ?? realSleep)(4e3);
      };
      emit({ t: "log", line: \`\\u{1F500} intercalado: quadros (\${a0.map((st) => st.id).join(" + ")}) e \${b0.map((st) => st.id).join(" \\u2192 ")} ao mesmo tempo \\u2014 cada v\\xEDdeo come\\xE7a assim que o quadro da cena fica pronto\` });
      const pa = runScenePipelineOne(a0, conc).finally(() => { aEnd = true; });
      const pb = runScenePipelineOne(b0, conc, waitImg);
      const r = await Promise.allSettled([pa, pb]);
      const bad = r.find((x) => x.status === "rejected");
      if (bad) throw bad.reason;
      return;
    }
`);
rep('  async function runScenePipelineOne(block2, conc) {\n', '  async function runScenePipelineOne(block2, conc, waitFor) {\n');
rep('        const scene = list[idx++];\n        const startedScene = Date.now();\n',
    '        const scene = list[idx++];\n        if (waitFor) await waitFor(scene);\n        const startedScene = Date.now();\n');
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
