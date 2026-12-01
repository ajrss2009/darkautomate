// Patch 86z5:
//  1) folhas dos personagens como referencia no ref2va: entram DEPOIS do quadro da cena (antes a 1a folha
//     substituia o ref_image_1 = quadro) e o prompt mantem o texto fixo do workflow (camera parada, luz constante);
//  2) descricoes visuais do H3: um lote para TODAS as cenas que nao tem (antes saia 1 pedido por cena ja pronta).
const fs = require('fs');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86z5 */')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, () => y); };

rep(`  uploads.forEach((file, i) => {
    const nid = String(900 + i);
    graph[nid] = { class_type: "LoadImage", inputs: { image: file } };
    node.inputs[\`ref_images.ref_image_\${i + 1}\`] = [nid, 0];
  });
  node.inputs.prompt = castRefPrompt(prompt, chars.slice(0, uploads.length));`,
`  /* 86z5 */
  const used = Object.keys(node.inputs).filter((k) => /^ref_images\\.ref_image_\\d+$/.test(k)).length;
  uploads.forEach((file, i) => {
    const nid = String(900 + i);
    graph[nid] = { class_type: "LoadImage", inputs: { image: file } };
    node.inputs[\`ref_images.ref_image_\${used + i + 1}\`] = [nid, 0];
  });
  const base = typeof node.inputs.prompt === "string" ? node.inputs.prompt.replace(/^integrated_multimodal_description:\\s*(\\[Shot 1\\]\\s*)?/i, "") : prompt;
  node.inputs.prompt = castRefPrompt(base, chars.slice(0, uploads.length));`);

rep('  const todo = project.scenes.filter((s3) => s3.narration?.trim() && !h3VisOk(s3) && s3.status?.video !== "done");',
    '  const todo = project.scenes.filter((s3) => s3.narration?.trim() && !h3VisOk(s3));');
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
