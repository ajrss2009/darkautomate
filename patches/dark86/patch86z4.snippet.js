/* 86z4: descricao visual do H3 vem do plano de cenas ("h3Visual"); para cenas sem ela, UM pedido ao harness para todas */
var h3VisBatch = /* @__PURE__ */ new Map();
var h3VisOk = (s3) => !!s3?.h3Visual && (s3.h3VisualSrc === "plan" || s3.h3VisualSrc === h3VisSrc(s3));
var H3_VIS_RULES = [
  "Para cada cena, escreva em INGLES a descricao VISUAL do plano de video (vai para um modelo de video que tambem gera a fala; QUALQUER texto fora do ingles ou entre aspas ele pode FALAR).",
  "So o que se ve: enquadramento, personagens pelo nome em MAIUSCULAS, posicao, acao, cenario. NADA de dialogo, falas, aspas, idioma, sotaque ou narracao.",
  "CAMERA PARADA no tripe (sem zoom, sem aproximar, sem panoramica). Diga de onde vem a luz (janela, lareira, lampiao, sol) e que ela fica igual o plano todo.",
  "Movimento SIMPLES e LENTO: gestos pequenos, olhar, respiracao; nada de correria, luta, cavalgada ou maos complexas. No maximo 3 pessoas em destaque; figurantes e cavalos parados ao fundo.",
  "Nao descreva roupa nem rosto em detalhe (o quadro inicial ja mostra): so nome, posicao e acao. Ate 70 palavras por cena."
].join("\n");
async function h3VisualEnglish(settings, project, projectDir, scene, signal, log) {
  if (h3VisOk(scene)) return;
  let job = h3VisBatch.get(project.id);
  if (!job) {
    job = h3VisualBatch(settings, project, projectDir, signal, log).catch((e) => log(`\u{1F3AC} MiniMax H3: descri\xE7\xF5es em ingl\xEAs indispon\xEDveis (${String(e?.message ?? e).slice(0, 100)})`)).finally(() => h3VisBatch.delete(project.id));
    h3VisBatch.set(project.id, job);
  }
  await job;
  if (!h3VisOk(scene)) log("\u{1F3AC} MiniMax H3: cena sem descri\xE7\xE3o em ingl\xEAs — uso a rubrica sem a fala e sem aspas");
}
async function h3VisualBatch(settings, project, projectDir, signal, log) {
  const todo = project.scenes.filter((s3) => s3.narration?.trim() && !h3VisOk(s3) && s3.status?.video !== "done");
  if (!todo.length) return;
  log(`\u{1F3AC} MiniMax H3: descri\xE7\xF5es visuais em ingl\xEAs de ${todo.length} cena(s) num \xFAnico pedido ao harness`);
  for (let i = 0; i < todo.length; i += 40) {
    const part = todo.slice(i, i + 40);
    const prompt = [
      H3_VIS_RULES,
      "Cenas:",
      ...part.map((s3) => `${s3.id}: ${[h3StripSpeech(s3.visualIntent ?? ""), s3.camera ? `C\xE2mera: ${s3.camera}` : ""].filter(Boolean).join(" ")}`),
      'Responda SOMENTE com JSON: {"' + part[0].id + '":"...", ...} (uma chave por cena).'
    ].join("\n");
    for (let tent = 1; tent <= 2; tent++) {
      try {
        const { cfg, model } = await resolveHarness(settings, { type: "harness", harness: "antigravity", model: "gemini-3.8-flash-low" });
        const http3 = isHttpHarness(cfg);
        const r = await runHarness(cfg, { cwd: projectDir, prompt, model, signal, timeoutSec: 420, tools: http3 ? void 0 : { roots: [projectDir], allowShell: false } });
        const m = /\{[\s\S]*\}/.exec(String(r.stdout ?? ""));
        const obj = m ? JSON.parse(m[0]) : {};
        let n = 0;
        for (const s3 of part) {
          const v = String(obj[s3.id] ?? "").replace(/["“”]/g, "").replace(/\s+/g, " ").trim();
          if (v && !/[ãõç]/i.test(v)) {
            s3.h3Visual = v;
            s3.h3VisualSrc = h3VisSrc(s3);
            n++;
          }
        }
        log(`\u{1F3AC} MiniMax H3: ${n}/${part.length} descri\xE7\xF5es prontas`);
        if (n) break;
      } catch (e) {
        if (signal?.aborted) return;
        log(`\u{1F3AC} MiniMax H3: pedido das descri\xE7\xF5es falhou (${String(e?.message ?? e).slice(0, 100)})`);
      }
    }
  }
}
