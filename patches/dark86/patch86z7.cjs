// Patch 86z7:
//  1) workflow do usuario como esta: quando o prompt do no MiniMaxH3 vem de um no separado (ex.: "Prompt" /
//     PrimitiveStringMultiline), o texto e copiado para dentro do no MiniMax — assim a fala (<d>) e o elenco
//     (folhas como referencia) entram, e o resto do workflow fica identico ao do usuario;
//  2) personagem na cena pelo PRIMEIRO nome (a palavra "arena" na rubrica puxava o "LOCUTOR DA ARENA").
const fs = require('fs');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86z7 */')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, () => y); };

rep('  const graph = applyVariables(wf, vars, mapping);\n  const castNames = [];\n',
`  const graph = applyVariables(wf, vars, mapping);
  /* 86z7 */
  for (const n of Object.values(graph)) {
    if (!/^MiniMaxH3/i.test(n?.class_type ?? "") || !Array.isArray(n?.inputs?.["prompt"])) continue;
    const src = graph[String(n.inputs["prompt"][0])];
    const v = src?.inputs?.["value"] ?? src?.inputs?.["text"] ?? src?.inputs?.["string"];
    if (typeof v === "string") n.inputs["prompt"] = v;
  }
  const castNames = [];
`);
rep('    if (ch.name.split(/\\s+/).some((w) => w.length > 2 && word(w.toLowerCase().replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&")).test(text))) out.push(ch);',
    '    if (ch.name.split(/\\s+/).filter((w) => w.length > 2).slice(0, 1).some((w) => word(w.toLowerCase().replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&")).test(text))) out.push(ch);');
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
