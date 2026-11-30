//@@HELPERS
/* 86r: pi-H3 - prompt visual so em ingles e sem a fala; tomada nova quando a fala sai diferente; imagens antes dos videos */
var H3_VIS_V = 1;
var h3VisSrc = (s3) => `${H3_VIS_V}|${s3?.visualIntent ?? ""}|${s3?.camera ?? ""}`;
function h3StripSpeech(t) {
  return String(t ?? "").replace(/Dialogue:[\s\S]*?(?=Sound:|Negative:|$)/gi, " ").replace(/Language:[\s\S]*?(?=Sound:|Negative:|$)/gi, " ").replace(/"[^"]*"|“[^”]*”|«[^»]*»/g, " ").replace(/\b(HOLD|CUT):[^.]*\./gi, " ").replace(/\s+/g, " ").trim();
}
function h3VisualFor(s3) {
  if (s3?.h3Visual && s3.h3VisualSrc === h3VisSrc(s3)) return s3.h3Visual;
  return h3StripSpeech(s3?.visualIntent ?? "") + (s3?.camera ? `. camera: ${s3.camera}` : "");
}
var h3NotEnglish = (t) => /[ãõçáéíóúâêôà]/i.test(t) || /\b(voz|anos|feminina|feminino|masculina|masculino|jovem|grave|doce|firme|sotaque|com|uma|para|ele|ela)\b/i.test(t);
async function h3VisualEnglish(settings, project, projectDir, scene, signal, log) {
  if (scene.h3Visual && scene.h3VisualSrc === h3VisSrc(scene)) return;
  const src = [h3StripSpeech(scene.visualIntent ?? ""), scene.camera ? `C\xE2mera: ${scene.camera}` : ""].filter(Boolean).join("\n");
  if (!src.trim()) return;
  const prompt = [
    "Reescreva em INGLES a descricao VISUAL deste plano de video (vai para um modelo de video que tambem gera a fala; QUALQUER texto fora do ingles ou entre aspas ele pode FALAR, por isso nada de portugues).",
    "Regras: so o que se ve (enquadramento, personagens pelo nome em MAIUSCULAS, acao, cenario, luz, estilo). NADA de dialogo, falas, aspas, citacoes, idioma, sotaque ou narracao.",
    "Movimento SIMPLES e LENTO para nao deformar: gestos pequenos, olhar, respiracao, um passo; nada de correria, luta, cavalgada ou maos complexas. No maximo 3 pessoas em destaque; figurantes, cavalos e multidao ficam parados e desfocados ao fundo.",
    "Ate 90 palavras.",
    "Descricao original:\n" + src,
    'Responda SOMENTE com JSON: {"visual":"..."}'
  ].join("\n");
  for (let tent = 1; tent <= 2; tent++) {
    try {
      const { cfg, model } = await resolveHarness(settings, { type: "harness", harness: "antigravity", model: "gemini-3.8-flash-low" });
      const http3 = isHttpHarness(cfg);
      const r = await runHarness(cfg, { cwd: projectDir, prompt, model, signal, timeoutSec: 180, tools: http3 ? void 0 : { roots: [projectDir], allowShell: false } });
      const m = /\{[\s\S]*"visual"[\s\S]*\}/.exec(String(r.stdout ?? ""));
      const v = m ? String(JSON.parse(m[0]).visual ?? "").replace(/["“”]/g, "").replace(/\s+/g, " ").trim() : "";
      if (v && !/[ãõç]/i.test(v)) {
        scene.h3Visual = v;
        scene.h3VisualSrc = h3VisSrc(scene);
        log(`\u{1F3AC} pi-H3: descri\xE7\xE3o visual em ingl\xEAs, sem fala (evita o modelo ler a rubrica): "${v.slice(0, 100)}..."`);
        return;
      }
    } catch (e) {
      if (signal?.aborted) return;
      log(`\u{1F3AC} pi-H3: tradu\xE7\xE3o da rubrica falhou (${String(e.message).slice(0, 100)})`);
    }
  }
  log("\u{1F3AC} pi-H3: sem tradu\xE7\xE3o — uso a rubrica sem a fala e sem aspas");
}
function h3SpeechScore(c) {
  const n = (t) => String(t ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter(Boolean);
  let heard = "";
  try {
    heard = JSON.parse(fs63.readFileSync(wordsPath(c.sceneDir), "utf8")).text ?? "";
  } catch {
    return { score: 0, why: "sem transcri\xE7\xE3o" };
  }
  const exp = n(c.scene?.narration), got = n(heard);
  if (!exp.length) return { score: 1, why: "" };
  if (!got.length) return { score: 0, why: "clipe mudo" };
  const bag = new Map();
  for (const w of got) bag.set(w, (bag.get(w) ?? 0) + 1);
  let hit = 0;
  for (const w of exp) if (bag.get(w)) { hit++; bag.set(w, bag.get(w) - 1); }
  const cover = hit / exp.length;
  const extra = Math.max(0, got.length / exp.length - 1.2);
  const score = Math.max(0, cover - extra * 0.6);
  const why = cover < 0.8 ? `faltaram palavras (${Math.round(cover * 100)}% da fala)` : extra > 0 ? `falou a mais (${got.length} palavras para ${exp.length})` : "";
  return { score, why };
}
function h3TakeFiles(c, video) {
  return [video, path62.join(c.sceneDir, "audio", "narration.wav"), wordsPath(c.sceneDir), path62.join(c.sceneDir, "audio", ".from-video")];
}
function h3SaveTake(c, video, tag) {
  for (const f of h3TakeFiles(c, video)) {
    try {
      if (fs63.existsSync(f)) fs63.copyFileSync(f, `${f}.${tag}`);
      else fs63.rmSync(`${f}.${tag}`, { force: true });
    } catch {
    }
  }
}
function h3RestoreTake(c, video, tag) {
  for (const f of h3TakeFiles(c, video)) {
    try {
      if (fs63.existsSync(`${f}.${tag}`)) fs63.copyFileSync(`${f}.${tag}`, f);
      else fs63.rmSync(f, { force: true });
    } catch {
    }
  }
}
function h3DropTake(c, video, tag) {
  for (const f of h3TakeFiles(c, video)) fs63.rmSync(`${f}.${tag}`, { force: true });
}
//@@RETAKE
  if (h3Talk && !dubAudio) await keepVideoSpeech(c, dest, o.toolsDir ?? path62.resolve(__dirname, "../../tools"));
  if (h3Talk && !dubAudio && c.sceneDir && c.scene?.narration?.trim()) {
    /* 86r: fala diferente do roteiro (leu rubrica, repetiu, ficou muda) -> nova tomada com outra semente; fica a melhor */
    let best = h3SpeechScore(c);
    const H3_TAKES = 3;
    for (let tent = 2; tent <= H3_TAKES && best.score < 0.8 && !c.signal.aborted; tent++) {
      c.log(`MiniMax H3: cena ${c.scene.id} — ${best.why || "fala diferente do roteiro"} — nova tomada ${tent}/${H3_TAKES} com outra semente`);
      h3SaveTake(c, dest, "best");
      try {
        h3.settings["seed"] = Math.floor(Math.random() * 2147483646) + 1;
        const r2 = await client.generate(h3.modelType, h3.settings, c.signal, c.log);
        const p2 = r2.files.find((f) => wantExt.test(f) && fs63.existsSync(f));
        if (!p2) throw new Error("sem arquivo de v\xEDdeo");
        fs63.copyFileSync(p2, dest);
        await keepVideoSpeech(c, dest, o.toolsDir ?? path62.resolve(__dirname, "../../tools"));
        const sc = h3SpeechScore(c);
        if (sc.score > best.score) {
          c.log(`MiniMax H3: tomada ${tent} melhor (${Math.round(sc.score * 100)} contra ${Math.round(best.score * 100)})`);
          best = sc;
        } else {
          h3RestoreTake(c, dest, "best");
          c.log(`MiniMax H3: tomada ${tent} n\xE3o ficou melhor — mantida a anterior`);
        }
      } catch (e) {
        h3RestoreTake(c, dest, "best");
        if (c.signal.aborted) throw e;
        c.log(`MiniMax H3: nova tomada falhou (${String(e.message).slice(0, 120)}) — mantida a anterior`);
      }
      h3DropTake(c, dest, "best");
    }
    if (best.score < 0.8) c.log(`⚠ MiniMax H3: cena ${c.scene.id} ficou com a fala imperfeita (${best.why}) — confira na revis\xE3o`);
  }
//@@PIPE
  async function runScenePipeline(block2, conc) {
    /* 86r: imagens de todas as cenas antes dos v\xEDdeos */
    const iv = block2.findIndex((st) => st.kind === "video");
    let lastImg = -1;
    for (let i = 0; i < iv; i++) if (block2[i].kind === "image") lastImg = i;
    if (project.imagesFirst === false || iv < 0 || lastImg < 0) return runScenePipelineOne(block2, conc);
    const a = block2.slice(0, lastImg + 1), b = block2.slice(lastImg + 1);
    emit({ t: "log", line: `\u{1F5BC} primeiro os quadros de todas as cenas (${a.map((st) => st.id).join(" + ")}), depois ${b.map((st) => st.id).join(" → ")}` });
    await runScenePipelineOne(a, conc);
    emit({ t: "log", line: "\u{1F5BC} quadros de todas as cenas prontos — come\xE7ando os v\xEDdeos" });
    return runScenePipelineOne(b, conc);
  }
  async function runScenePipelineOne(block2, conc) {
