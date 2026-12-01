// Patch 86u:
//  1) backups das tomadas em <cena>/.takes/ (o keepVideoSpeech apagava narration.wav.best);
//  2) sem transcricao nao e "clipe mudo" (nao pede tomada nova inutil);
//  3) ComfyUI grava o prompt final do MiniMax em clips/h3-prompt.txt;
//  4) headless: --scenes s01,s02 (so estas cenas).
const fs = require('fs');
const file = process.argv[2];
let t = fs.readFileSync(file, 'utf8');
const crlf = t.includes('\r\n');
if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('/* 86u */')) { console.log('já aplicado'); process.exit(0); }
const rep = (x, y) => { const k = t.split(x).length - 1; if (k !== 1) throw new Error(`${k}x: ${x.slice(0, 80)}`); t = t.replace(x, () => y); };

// 1) backups das tomadas
rep(`function h3SaveTake(c, video, tag) {
  for (const f of h3TakeFiles(c, video)) {
    try {
      if (fs63.existsSync(f)) fs63.copyFileSync(f, \`\${f}.\${tag}\`);
      else fs63.rmSync(\`\${f}.\${tag}\`, { force: true });
    } catch {
    }
  }
}
function h3RestoreTake(c, video, tag) {
  for (const f of h3TakeFiles(c, video)) {
    try {
      if (fs63.existsSync(\`\${f}.\${tag}\`)) fs63.copyFileSync(\`\${f}.\${tag}\`, f);
      else fs63.rmSync(f, { force: true });
    } catch {
    }
  }
}
function h3DropTake(c, video, tag) {
  for (const f of h3TakeFiles(c, video)) fs63.rmSync(\`\${f}.\${tag}\`, { force: true });
}
`, `/* 86u */
var h3TakeBak = (c, f, tag) => path62.join(c.sceneDir, ".takes", \`\${tag}-\${path62.basename(f)}\`);
function h3SaveTake(c, video, tag) {
  fs63.mkdirSync(path62.join(c.sceneDir, ".takes"), { recursive: true });
  for (const f of h3TakeFiles(c, video)) {
    try {
      if (fs63.existsSync(f)) fs63.copyFileSync(f, h3TakeBak(c, f, tag));
      else fs63.rmSync(h3TakeBak(c, f, tag), { force: true });
    } catch {
    }
  }
}
function h3RestoreTake(c, video, tag) {
  for (const f of h3TakeFiles(c, video)) {
    try {
      if (fs63.existsSync(h3TakeBak(c, f, tag))) fs63.copyFileSync(h3TakeBak(c, f, tag), f);
      else fs63.rmSync(f, { force: true });
    } catch {
    }
  }
}
function h3DropTake(c, video, tag) {
  for (const f of h3TakeFiles(c, video)) fs63.rmSync(h3TakeBak(c, f, tag), { force: true });
}
`);

// 2) sem transcricao = nao da para julgar
rep(`    return { score: 0, why: "sem transcri\\xE7\\xE3o" };`, `    return { score: 1, why: "" };`);

// 3) prompt final do ComfyUI em clips/h3-prompt.txt
rep(`  const t86s = Date.now();\n`, `  if (c.step.kind === "video" && c.sceneDir) try {
    const pn = Object.values(graph).find((n) => /^MiniMaxH3/i.test(n?.class_type ?? "") && typeof n?.inputs?.["prompt"] === "string");
    fs63.mkdirSync(path62.join(c.sceneDir, "clips"), { recursive: true });
    fs63.writeFileSync(path62.join(c.sceneDir, "clips", "h3-prompt.txt"), pn ? String(pn.inputs["prompt"]) : "(nenhum n\\xF3 MiniMaxH3 com prompt de texto: a fala N\\xC3O entrou)");
    if (!pn && h3Talk) c.log("\\u26A0 MiniMax H3: o workflow n\\xE3o tem n\\xF3 MiniMaxH3 com prompt de texto \\u2014 a fala n\\xE3o foi inserida");
  } catch {
  }
  const t86s = Date.now();\n`);

// 4) --scenes
rep(`    const only = stepIds.length ? { stepIds } : void 0;\n`,
`    const scenesAt = process.argv.indexOf("--scenes");
    const sceneIds = scenesAt >= 0 ? (process.argv[scenesAt + 1] ?? "").split(",").map((x) => x.trim()).filter(Boolean) : [];
    const only = stepIds.length || sceneIds.length ? { stepIds: stepIds.length ? stepIds : void 0, sceneIds: sceneIds.length ? sceneIds : void 0 } : void 0;
`);
fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('ok');
