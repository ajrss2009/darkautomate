  async function runScenePipeline(block2, conc) {
    /* 86p: cena que falha n\xE3o para a execu\xE7\xE3o: as outras seguem e as que falharam s\xE3o tentadas de novo no fim */
    const scenes = project.scenes.filter((s3) => !opts.only?.sceneIds || opts.only.sceneIds.includes(s3.id));
    const limit = new Map(block2.map((st) => [st.id, semaphore(Math.max(1, st.concurrency ?? (isLocalGpu(st) ? 1 : conc)))]));
    emit({ t: "log", line: `cenas simult\xE2neas: ${scenes.length} cena(s), at\xE9 ${conc} ao mesmo tempo \xB7 etapas: ${block2.map((b) => b.id).join(" → ")}` });
    let list = scenes;
    let idx = 0;
    let failed = [];
    const worker = async () => {
      while (idx < list.length && !stopping()) {
        const scene = list[idx++];
        const startedScene = Date.now();
        let sceneFail;
        for (const st of block2) {
          if (stopping()) return;
          if (st.onlySceneKinds && !st.onlySceneKinds.includes(scene.kind)) continue;
          emit({ t: "step.queued", stepId: st.id, sceneId: scene.id });
          const r = await limit.get(st.id)(() => runUnit(st, scene));
          markDone(`${st.id} \xB7 ${scene.id}`);
          if (r.ok || st.kind === "video") await afterStep(st, scene);
          if (r.ok) {
          } else if ((st.onFail ?? "stop") === "stop" && !st.optional) {
            sceneFail = `Cena ${scene.index} \xB7 etapa "${st.id}" falhou: ${r.reason}`;
            break;
          }
        }
        if (sceneFail) {
          failed.push({ scene, msg: sceneFail });
          emit({ t: "log", line: `⚠ ${sceneFail} — sigo com as outras cenas e tento esta de novo no fim` });
          saveProject(projectDir, project);
          continue;
        }
        emit({ t: "log", line: `cena ${scene.id} conclu\xEDda em ${((Date.now() - startedScene) / 1e3).toFixed(1)}s (${conc} em paralelo)` });
        saveProject(projectDir, project);
      }
    };
    await Promise.all(Array.from({ length: Math.min(conc, Math.max(1, list.length)) }, worker));
    if (stopping()) throw new Error(stopMessage());
    if (failed.length) {
      list = failed.map((f) => f.scene).sort((x, y) => (x.index ?? 0) - (y.index ?? 0));
      emit({ t: "log", line: `\u{1F501} ${list.length} cena(s) falharam (${list.map((s3) => s3.id).join(", ")}) — tentando de novo em 1 min` });
      await (deps.sleep ?? realSleep)(6e4);
      if (stopping()) throw new Error(stopMessage());
      idx = 0;
      failed = [];
      await Promise.all(Array.from({ length: Math.min(conc, Math.max(1, list.length)) }, worker));
      if (stopping()) throw new Error(stopMessage());
    }
    if (failed.length) throw new Error(failed[0].msg + (failed.length > 1 ? ` (e mais ${failed.length - 1} cena(s): ${failed.slice(1).map((f) => f.scene.id).join(", ")})` : ""));
  }
