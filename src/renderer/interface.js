/* Seletor de interface: Clássica | VILA. Persistido em settings (uiMode). */
(function () {
  function init() {
    var aside = document.querySelector("aside");
    var nav = document.getElementById("nav");
    if (!aside || !nav) return;
    function ensureTab(id, label) {
      if (nav.querySelector('[data-tab="' + id + '"]')) return;
      var b = document.createElement("button");
      b.dataset.tab = id;
      b.textContent = label;
      var after = nav.querySelector('[data-tab="projects"]') || nav.lastElementChild;
      if (after && after.parentNode === nav) nav.insertBefore(b, after.nextSibling);
      else nav.appendChild(b);
    }
    ensureTab("projects", "Projetos");
    ensureTab("vila", "Vila");
    var box = document.createElement("div");
    box.id = "iface-box";
    box.style.cssText = "margin:8px 10px 4px;padding:7px 8px;border:1px solid #2b3a5a;border-radius:7px;background:#0b1526;color:#cbd5e1;font-size:10px";
    box.innerHTML = '<div style="font-size:8px;letter-spacing:.08em;color:#7d8bab;text-transform:uppercase;margin-bottom:3px">Interface</div>' +
      '<select id="iface-select" style="width:100%;background:#111c30;color:#e2e8f0;border:1px solid #334155;border-radius:5px;padding:4px 6px;font-size:11px">' +
      '<option value="classic">Clássica</option><option value="vila">VILA</option></select>';
    var theme = document.getElementById("theme-toggle");
    var navEl = document.getElementById("nav");
    if (navEl && navEl.parentNode === aside) aside.insertBefore(box, navEl);
    else if (theme && theme.parentNode === aside) aside.insertBefore(box, theme);
    else aside.appendChild(box);
    var sel = document.getElementById("iface-select");
    var savedLocal = "classic";
    try { savedLocal = localStorage.getItem("filmforge.interface") || "classic"; } catch (e) {}
    if (savedLocal === "vila") sel.value = "vila";
    (async function () {
      try {
        if (window.forge && typeof window.forge.uiGet === "function") {
          var cur = await window.forge.uiGet();
          if (cur === "vila" || cur === "classic") { sel.value = cur; try { localStorage.setItem("filmforge.interface", cur); } catch (e) {} }
        }
      } catch (e) {}
    })();
    sel.onchange = async function () {
      var mode = sel.value === "vila" ? "vila" : "classic";
      try { localStorage.setItem("filmforge.interface", mode); } catch (e) {}
      try {
        if (window.forge && typeof window.forge.uiSet === "function") await window.forge.uiSet(mode);
        if (mode === "vila" && window.forge && typeof window.forge.vilaOpen === "function") await window.forge.vilaOpen();
      } catch (e) {
        var el = document.createElement("div");
        el.textContent = "Não foi possível trocar a interface: " + (e && e.message ? e.message : e);
        el.style.cssText = "position:fixed;left:16px;bottom:16px;z-index:9999;background:#3b0a0a;color:#fecaca;border:1px solid #ef4444;border-radius:7px;padding:8px 12px;font-size:11px";
        document.body.appendChild(el);
        setTimeout(function () { el.remove(); }, 6000);
      }
    };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
