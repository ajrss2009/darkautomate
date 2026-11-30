  if (h3Talk && !dubAudio) await keepVideoSpeech(c, finalDest, o.toolsDir ?? path62.resolve(__dirname, "../../tools"));
  if (c.step.kind === "video") c.log(`⏱ ComfyUI ${path62.basename(String(b.workflow))}: clipe de ${c.scene?.durationSec ?? "?"} s pronto em ${((Date.now() - t86s) / 1e3).toFixed(0)} s`);
  if (h3Talk && !dubAudio && c.sceneDir && c.scene?.narration?.trim()) {
    /* 86s: mesma checagem de fala do 86r no ComfyUI: nova tomada com outra semente (ate 3), fica a melhor */
    let best = h3SpeechScore(c);
    for (let tent = 2; tent <= 3 && best.score < 0.8 && !c.signal.aborted; tent++) {
      c.log(`MiniMax H3: cena ${c.scene.id} — ${best.why || "fala diferente do roteiro"} — nova tomada ${tent}/3 com outra semente`);
      h3SaveTake(c, finalDest, "best");
      try {
        const nseed = Math.floor(Math.random() * 2147483646) + 1;
        for (const n of Object.values(graph)) {
          if (n?.inputs && typeof n.inputs["noise_seed"] === "number") n.inputs["noise_seed"] = nseed;
          if (n?.inputs && typeof n.inputs["seed"] === "number") n.inputs["seed"] = nseed;
        }
        const t1 = Date.now();
        const pid2 = await client.submit(graph);
        const e2 = await client.waitFor(pid2, c.signal, (pct3) => c.log(`ComfyUI ${pct3}%`));
        const o2 = collectOutputs(e2, outputNode);
        const k2 = o2.find((f) => f.kind !== "audio") ?? o2[0];
        if (!k2) throw new Error("sem arquivo de v\xEDdeo");
        await client.download(k2, finalDest);
        await keepVideoSpeech(c, finalDest, o.toolsDir ?? path62.resolve(__dirname, "../../tools"));
        c.log(`⏱ ComfyUI: nova tomada pronta em ${((Date.now() - t1) / 1e3).toFixed(0)} s`);
        const sc = h3SpeechScore(c);
        if (sc.score > best.score) {
          c.log(`MiniMax H3: tomada ${tent} melhor (${Math.round(sc.score * 100)} contra ${Math.round(best.score * 100)})`);
          best = sc;
        } else {
          h3RestoreTake(c, finalDest, "best");
          c.log(`MiniMax H3: tomada ${tent} n\xE3o ficou melhor — mantida a anterior`);
        }
      } catch (e) {
        h3RestoreTake(c, finalDest, "best");
        if (c.signal.aborted) throw e;
        c.log(`MiniMax H3: nova tomada falhou (${String(e.message).slice(0, 120)}) — mantida a anterior`);
      }
      h3DropTake(c, finalDest, "best");
    }
    if (best.score < 0.8) c.log(`⚠ MiniMax H3: cena ${c.scene.id} ficou com a fala imperfeita (${best.why}) — confira na revis\xE3o`);
  }
