/* VILA UI polish: ícones SVG inline, texto UTF-8 e remoção de emojis/símbolos quebrados. */
(function () {
  "use strict";
  var ICO = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><rect x="14" y="14" width="7" height="7" rx="1.2"/>',
    play: '<path d="M8 5.5v13l10-6.5z"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    alert: '<path d="M12 3 22 21H2z"/><path d="M12 9v5"/><path d="M12 17.5h.01"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    doublecheck: '<path d="M2 12l4 4L16 6"/><path d="M10 16l2 2L22 6"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-.9.7-1.5 1.2-1.5 2.3"/><path d="M12 17.5h.01"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/>',
    monitor: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    plane: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>',
    plug: '<path d="M9 2v6M15 2v6M6 8h12v3a6 6 0 0 1-12 0z"/><path d="M12 17v5"/>',
    clap: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M3 8 6 4h13l3 4"/><path d="M8 8v12M16 8v12"/>',
    board: '<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M9 4V2h6v2M8 10h8M8 14h8M8 18h5"/>',
    robot: '<rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4M8 12h.01M16 12h.01M9 16h6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    building: '<path d="M4 21V5l8-3v19"/><path d="M12 8h8v13"/><path d="M8 7h.01M8 11h.01M8 15h.01M16 12h.01M16 16h.01"/>',
    tool: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-3-3z"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    envelope: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    box: '<path d="m12 3 8 4v10l-8 4-8-4V7z"/><path d="m4 7 8 4 8-4M12 11v10"/>',
    route: '<circle cx="5" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="M7 6h6a4 4 0 0 1 0 8h-2a4 4 0 0 0 0 8h6"/>',
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>',
    books: '<path d="M4 4h5v16H4zM9 4h5v16H9zM14 4h6v16h-6z"/>',
    server: '<rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/><path d="M7 7h.01M7 17h.01"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2 3.4-.2-.1a1.7 1.7 0 0 0-2 .3 1.7 1.7 0 0 0-.8 1.5V22h-4v-.1a1.7 1.7 0 0 0-.8-1.5 1.7 1.7 0 0 0-2-.3l-.2.1-2-3.4.1-.1A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.5-.8H3v-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.9L4.2 7l2-3.4.2.1a1.7 1.7 0 0 0 2-.3A1.7 1.7 0 0 0 9.2 2H9v4h.2a1.7 1.7 0 0 0 1.5-.8 1.7 1.7 0 0 0 2 .3l.2-.1 2 3.4-.1.1A1.7 1.7 0 0 0 19.4 9a1.7 1.7 0 0 0 1.5.8h.1v4h-.1a1.7 1.7 0 0 0-1.5.8z"/>',
    telescope: '<path d="m3 14 9-6 4 6-9 6z"/><path d="m12 8 3-2M8 18l-2 3M14 21l-2-4"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 21h16"/>',
    refresh: '<path d="M20 7v5h-5"/><path d="M4 17v-5h5"/><path d="M6.1 9A7 7 0 0 1 19 8M17.9 15A7 7 0 0 1 5 16"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>'
  };
  function ico(name, cls) {
    var p = ICO[name] || ICO.grid;
    return '<svg class="vico ' + (cls || "") + '" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>";
  }
  window.ico = ico;
  var MAP = [
    [/VILA DARKAUTOMATE\s+FilmForge/g, "VILA DARKAUTOMATE — FilmForge"],
    [/\bEM PRODU[^\s]*O\b/g, "EM PRODUÇÃO"],
    [/produ[^\sA-Za-z]{0,4}o/g, "produção"],
    [/Produ[^\sA-Za-z]{0,4}o/g, "Produção"],
    [/\bvdeo\b/gi, "vídeo"], [/\bVdeo\b/g, "Vídeo"],
    [/\bdurao\b/gi, "duração"], [/\bDurao\b/g, "Duração"],
    [/\bavanado\b/gi, "avançado"],
    [/\bFunes\b/g, "Funções"], [/\bfunes\b/g, "funções"],
    [/\bprdio\b/gi, "prédio"],
    [/\bmsica\b/gi, "música"],
    [/\bConfiguraes\b/g, "Configurações"],
    [/\bInformaes\b/g, "Informações"],
    [/\bObservatrio\b/g, "Observatório"],
    [/\bAnlise\b/g, "Análise"],
    [/\bRelatrio\b/g, "Relatório"],
    [/\bAjuda \/ atalhos\b/g, "Ajuda / atalhos"]
  ];
  function repair(s) {
    s = String(s == null ? "" : s);
    s = s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
    s = s.replace(/[\uFFFD\u25A0-\u25FF\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u200D\u{1F000}-\u{1FAFF}]/gu, "");
    for (var i = 0; i < MAP.length; i++) s = s.replace(MAP[i][0], MAP[i][1]);
    s = s.replace(/(\d)(projetos|em produção|finalizados|falhas|ordens ativas|apr|post|clipes|na cena)/g, "$1 $2");
    s = s.replace(/([^\s(])\(/g, "$1 (");
    return s;
  }
  window.repairVilaText = repair;
  function repairText(root) {
    if (!root) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode;
        if (!p || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(p.tagName)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var n;
    while ((n = w.nextNode())) {
      var v = repair(n.nodeValue);
      if (v !== n.nodeValue) n.nodeValue = v;
    }
  }
  function prepend(el, name) {
    if (!el || el.querySelector(":scope > .vico-wrap")) return;
    var s = document.createElement("span");
    s.className = "vico-wrap";
    s.innerHTML = ico(name);
    el.insertBefore(s, el.firstChild);
  }
  function setLi(id, icon, label, emId) {
    var el = document.getElementById(id); if (!el) return;
    var old = el.querySelector("em"); var val = old ? old.textContent : "";
    el.innerHTML = '<span class="vico-wrap">' + ico(icon) + '</span><span class="vli-label">' + label + '</span><span class="sp"></span>' + (emId ? '<em id="' + emId + '">' + val + '</em>' : '');
  }
  var FUN_ICO = { observatorio: "telescope", prefeitura: "building", oficina: "tool", analise: "chart", correio: "envelope", arquivo: "box", rotas: "route", skills: "star", biblioteca: "books", provedores: "server", "agentes-app": "robot", mcp: "plug", telegram: "plane", config: "gear", novoprojeto: "plus", lote: "layers", projetos: "grid" };
  function decorate() {
    repairText(document.body);
    var brand = document.querySelector("#top .brand");
    if (brand) brand.innerHTML = ico("monitor") + "VILA DARKAUTOMATE — <span>FilmForge</span>";
    var hud = document.getElementById("hud");
    if (hud) {
      hud.querySelectorAll(".pill").forEach(function (p) {
        if (p.querySelector(":scope > svg.vico, :scope > .vico-wrap")) return;
        var t = repair(p.textContent).toLowerCase();
        var ic = /projetos/.test(t) ? "grid" : /produção/.test(t) ? "play" : /finalizados/.test(t) ? "check" : /falhas/.test(t) ? "alert" : /ordens/.test(t) ? "list" : /apr|post/.test(t) ? "doublecheck" : /operário/.test(t) ? "gear" : "list";
        var html = p.innerHTML.replace(/<\/b>\s*/g, "</b> ");
        p.innerHTML = ico(ic) + html;
      });
      var en = hud.querySelector(".energy");
      if (en && !en.querySelector(":scope > svg.vico, :scope > .vico-wrap")) {
        var pct = en.querySelector("b") ? en.querySelector("b").textContent : "100%";
        en.title = "Energia da vila";
        en.innerHTML = ico("bolt") + '<span>energia</span><b>' + pct + "</b>";
      }
    }
    setLi("liAgentes", "robot", "Agentes", "emAgentes");
    setLi("liFila", "list", "Fila de ordens", "emFila");
    setLi("liPiloto", "play", "Piloto automático", "emPiloto");
    setLi("liAprov", "check", "Prontos p/ postar", "emAprov");
    setLi("liPasta", "box", "Pasta de artefatos");
    setLi("liExport", "download", "Exportar vila (.json)");
    setLi("liImport", "upload", "Importar vila (.json)");
    setLi("liAjuda", "help", "Ajuda / atalhos");
    ["funcoes", "funcoesApp"].forEach(function (id) {
      var box = document.getElementById(id); if (!box) return;
      box.querySelectorAll(".li[data-fn]").forEach(function (el) { prepend(el, FUN_ICO[el.dataset.fn] || "grid"); });
    });
    var filt = document.getElementById("filtros");
    if (filt) filt.querySelectorAll("button[data-filtro]").forEach(function (b) {
      if (b.querySelector(":scope > .vico-wrap")) return;
      var ic = b.dataset.filtro === "producao" ? "play" : b.dataset.filtro === "finalizado" ? "check" : "grid";
      b.innerHTML = '<span class="vico-wrap">' + ico(ic) + "</span>" + b.innerHTML;
    });
    ["btnRel", "btnCasa", "btnGuia"].forEach(function (id) {
      var b = document.getElementById(id); if (!b) return;
      var ic = id === "btnRel" ? "list" : id === "btnCasa" ? "plus" : "help";
      b.innerHTML = ico(ic) + (id === "btnRel" ? "Relatório" : id === "btnCasa" ? "Casa" : "Guia");
    });
    var bf = document.getElementById("barraFixa");
    if (bf) bf.querySelectorAll("button").forEach(function (b, i) {
      var ic = i === 0 ? "plus" : i === 1 ? "help" : i === 2 ? "layers" : "monitor";
      var label = i === 0 ? "Novo projeto" : i === 1 ? "Ajuda" : i === 2 ? "Lote" : "Interface clássica";
      b.innerHTML = ico(ic) + " " + label;
    });
    var ta = document.getElementById("topActions");
    if (ta) ta.querySelectorAll("button").forEach(function (b) {
      var ic = b.id === "btnNovoTop" ? "plus" : "help";
      b.innerHTML = ico(ic) + (b.id === "btnNovoTop" ? " Novo projeto" : " Ajuda");
    });
    document.querySelectorAll(".bstatus span, .pbadge").forEach(function (el) {
      var v = repair(el.textContent).trim().toUpperCase();
      if (v) el.textContent = v;
    });
    document.title = "VILA DARKAUTOMATE — FilmForge";
  }
  var style = document.createElement("style");
  style.textContent = ".vico{width:16px;height:16px;vertical-align:-3px;flex:none;margin-right:5px;color:currentColor}" +
    "#top .brand .vico{width:19px;height:19px;margin-right:7px;color:#38bdf8}" +
    "#hud .pill .vico{width:12px;height:12px;margin-right:3px;vertical-align:-2px}" +
    "#hud{gap:4px!important}#hud .pill{padding:3px 6px!important;font-size:9px!important}" +
    "#hud .energy{padding:3px 5px!important;font-size:9px!important}#hud .energy span{font-size:8px}" +
    "#barraFixa button,#topActions button{padding:5px 9px!important;font-size:11px!important}" +
    "#btnRel,#btnCasa,#btnGuia{display:none!important}" +
    "#left .li .vico-wrap{display:inline-flex;align-items:center;justify-content:center;width:19px;flex:none;margin-right:6px;color:#7dd3fc}" +
    "#left .li > canvas.pxspr{display:none!important}" +
    "#left .li{display:flex;align-items:center;gap:2px}" +
    "#filtros button .vico-wrap{display:inline-flex;margin-right:4px;vertical-align:-3px}" +
    ".bstatus span .vico{width:11px;height:11px;margin-right:3px;vertical-align:-1px}" +
    "#barraFixa button,#topActions button{display:inline-flex;align-items:center;gap:2px}" +
    "#barraFixa .vico,#topActions .vico{width:14px;height:14px;margin-right:2px}";
  document.head.appendChild(style);
  function schedule() { if (schedule._r) return; schedule._r = requestAnimationFrame(function () { schedule._r = 0; try { decorate(); } catch (e) {} }); }
  decorate();
  setTimeout(function () { try { decorate(); } catch (e) {} }, 700);
  var obs = new MutationObserver(schedule);
  ["top", "hud", "left", "filtros", "ticker", "toast", "modal"].forEach(function (id) { var el = document.getElementById(id); if (el) obs.observe(el, { childList: true, subtree: true, characterData: true }); });
  setInterval(function () { repairText(document.getElementById("ticker")); repairText(document.getElementById("toast")); }, 1200);
})();
