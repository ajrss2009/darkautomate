//@@DETECT
        /* 86x: "Você está fazendo solicitações muito rápido" depois do último pedido */
        const SLOW86 = `(() => { const t = document.body.innerText || ''; const k = t.lastIndexOf(${JSON.stringify(flowPrompt(job).slice(0, 60))}); if (k < 0) return false; return /solicita[cç][oõ]es muito r[aá]pido|diminua o ritmo|too many requests|too quickly|slow down/i.test(t.slice(k)); })()`;
        if (await evaluate(cdp, session4, SLOW86, 5e3).catch(() => false)) {
          await dbg("ritmo do Flow");
          throw new Error("o Flow pediu para diminuir o ritmo (solicita\xE7\xF5es muito r\xE1pido)");
        }
//@@RETRY
        if (!c.signal.aborted && /diminuir o ritmo|muito r[a\xE1]pido|too many requests/i.test(String(e?.message ?? "")) && slow86 < 3) {
          slow86++;
          const ms86 = [12e4, 24e4, 36e4][slow86 - 1];
          flowNextAt.set(acc.id, Date.now() + ms86);
          setFlowProject(c.settings, acc.id, "");
          c.log(`⏸ Flow (conta "${acc.label ?? acc.id}"): pediu para diminuir o ritmo — esperando ${ms86 / 6e4} min e tento de novo (${slow86}/3)`);
          await new Promise((r) => setTimeout(r, ms86));
          tent--;
          continue;
        }
