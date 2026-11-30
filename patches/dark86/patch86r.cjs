// Patch 86r (pi-H3 e elenco):
//  1) pi-H3: a rubrica em portugues e a fala entre aspas saem do prompt visual (o modelo LIA a rubrica: s12, s55, s75);
//     antes do video a rubrica vira ingles so visual, com movimento simples (menos deformacao). Voz do elenco em portugues sai do prompt.
//  2) pi-H3: se a fala transcrita sai diferente do roteiro (muda, faltando ou falando a mais), nova tomada com outra semente (ate 3), fica a melhor.
//  3) Quadros (imagem) de todas as cenas antes dos videos (project.imagesFirst === false desliga).
//  4) Personagem so MENCIONADO na fala nao entra mais na cena (s05: Craig) - nem como referencia nem no prompt da imagem.
const fs = require('fs');
const path = require('path');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86r: pi-H3')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, () => y); };
const snip = fs.readFileSync(path.join(__dirname, 'patch86r.snippet.js'), 'utf8').replace(/\r\n/g, '\n');
const part = (name) => { const m = new RegExp('//@@' + name + '\\n([\\s\\S]*?)(?=//@@|$)').exec(snip); if (!m) throw new Error('snippet ' + name); return m[1]; };

// helpers
rep('async function keepVideoSpeech(c, video, toolsDir2) {\n', part('HELPERS') + 'async function keepVideoSpeech(c, video, toolsDir2) {\n');

// 1) prompt visual do H3 / imagem sem fala
rep('    ageLine + (s3?.visualIntent ?? c.project.idea),\n',
    '    ageLine + (h3Talk ? h3VisualFor(s3) : (c.step?.kind === "image" || c.step?.kind === "thumbnail") && s3?.visualIntent ? h3StripSpeech(s3.visualIntent) : s3?.visualIntent ?? c.project.idea),\n');
rep('    s3?.camera ? `camera: ${s3.camera}` : ""\n',
    '    s3?.camera && !h3Talk ? `camera: ${s3.camera}` : ""\n');
rep('  const voice = m?.description?.split(/voz:\\s*/i)[1]?.split(/[—;]/)[0]?.trim();\n',
    '  const voice0 = m?.description?.split(/voz:\\s*/i)[1]?.split(/[—;]/)[0]?.trim();\n  const voice = voice0 && !h3NotEnglish(voice0) ? voice0 : void 0;\n');
rep('    if (step2.kind === "video" && scene && speechInVideo() && scene.narration?.trim() && !scene.manualDuration) {\n',
    '    if (step2.kind === "video" && scene && speechInVideo() && scene.narration?.trim() && (step2.bindings ?? []).some((b) => isH3Video(b))) {\n      await h3VisualEnglish(deps.settings, project, projectDir, scene, signal, (line) => emit({ t: "log", stepId: step2.id, sceneId, line }));\n    }\n' +
    '    if (step2.kind === "video" && scene && speechInVideo() && scene.narration?.trim() && !scene.manualDuration) {\n');

// 2) nova tomada
rep('  if (h3Talk && !dubAudio) await keepVideoSpeech(c, dest, o.toolsDir ?? path62.resolve(__dirname, "../../tools"));\n', part('RETAKE'));

// 3) imagens antes dos videos
rep('  async function runScenePipeline(block2, conc) {\n', part('PIPE'));

// 4) elenco pelo visual, sem a fala
rep('  const visual = `${scene.videoPrompt ?? ""} ${scene.visualIntent ?? ""}`.trim();\n',
    '  const visual = h3StripSpeech(`${scene.videoPrompt ?? ""} ${scene.visualIntent ?? ""}`); /* 86r: nome citado so na fala nao entra */\n');

fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
