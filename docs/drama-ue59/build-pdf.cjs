// Gera ESPECIFICACAO-drama-ue59.pdf a partir dos .md desta pasta (HTML → PDF pelo Edge sem janela).
// uso: node build-pdf.cjs   (Windows; usa o msedge.exe instalado)
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const dir = __dirname;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s) => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/(^|[\s(])\*([^*\s][^*]*)\*(?=[\s).,;:]|$)/g, '$1<em>$2</em>')
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<span class="link">$1</span>');

function md(src) {
  const lines = src.replace(/\r/g, '').split('\n');
  const out = []; let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (/^```/.test(l)) { const buf = []; i++; while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]); i++; out.push(`<pre>${esc(buf.join('\n'))}</pre>`); continue; }
    const h = /^(#{1,4})\s+(.*)$/.exec(l);
    if (h) { out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); i++; continue; }
    if (/^\|/.test(l)) {
      const rows = []; while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = (r) => r.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const head = cells(rows[0]); const body = rows.slice(2).map(cells);
      out.push(`<table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
      continue;
    }
    if (/^>\s?/.test(l)) { const buf = []; while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, '')); out.push(`<blockquote>${inline(buf.join(' '))}</blockquote>`); continue; }
    if (/^\s*([-*]|\d+[.)])\s+/.test(l)) {
      const ordered = /^\s*\d+[.)]\s+/.test(l); const items = [];
      while (i < lines.length && /^\s*([-*]|\d+[.)])\s+/.test(lines[i])) {
        let t = lines[i++].replace(/^\s*([-*]|\d+[.)])\s+/, '');
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*([-*]|\d+[.)])\s+/.test(lines[i])) t += ' ' + lines[i++].trim();
        items.push(`<li>${inline(t)}</li>`);
      }
      out.push(ordered ? `<ol>${items.join('')}</ol>` : `<ul>${items.join('')}</ul>`); continue;
    }
    if (!l.trim()) { i++; continue; }
    const buf = [l]; i++;
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|\||>|\s*([-*]|\d+[.)])\s)/.test(lines[i])) buf.push(lines[i++]);
    out.push(`<p>${inline(buf.join(' '))}</p>`);
  }
  return out.join('\n');
}

const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const skill = read('SKILL.md');
const fm = /^---\n([\s\S]*?)\n---\n/.exec(skill.replace(/\r/g, ''));
const skillBody = fm ? skill.replace(/\r/g, '').slice(fm[0].length) : skill;
const routeJson = read('drama-ue59-metahuman.route.json');

const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Especificação — Skill Drama UE 5.9</title><style>
@page { size: A4; margin: 18mm 16mm 18mm 16mm; }
body { font-family: Arial, 'Segoe UI', sans-serif; font-size: 10.2pt; line-height: 1.45; color: #1d1d1f; }
h1 { font-size: 19pt; color: #0b3d6b; border-bottom: 2px solid #0b3d6b; padding-bottom: 4px; margin-top: 0; }
h2 { font-size: 14pt; color: #0b3d6b; margin-top: 18px; border-bottom: 1px solid #c9d6e3; padding-bottom: 2px; page-break-after: avoid; }
h3 { font-size: 11.5pt; color: #24507a; margin-top: 14px; page-break-after: avoid; }
h4 { font-size: 10.5pt; margin-top: 10px; }
p { margin: 5px 0 7px; }
code { font-family: Consolas, monospace; font-size: 9pt; background: #f1f4f8; padding: 0 3px; border-radius: 3px; }
pre { font-family: Consolas, monospace; font-size: 8.2pt; line-height: 1.3; background: #f6f8fb; border: 1px solid #dde4ec; border-radius: 4px; padding: 8px 10px; white-space: pre-wrap; word-break: break-word; page-break-inside: avoid; }
table { border-collapse: collapse; width: 100%; margin: 8px 0 10px; font-size: 8.8pt; page-break-inside: auto; }
th { background: #0b3d6b; color: #fff; text-align: left; padding: 4px 6px; }
td { border-bottom: 1px solid #dde4ec; padding: 4px 6px; vertical-align: top; }
tr:nth-child(even) td { background: #f8fafc; }
blockquote { margin: 8px 0; padding: 6px 10px; background: #fff7e6; border-left: 4px solid #e0a100; font-size: 9.5pt; }
ul, ol { margin: 4px 0 8px 18px; padding: 0; } li { margin: 2px 0; }
.link { color: #0b5cad; }
.cover { height: 250mm; display: flex; flex-direction: column; justify-content: center; page-break-after: always; }
.cover .kicker { color: #24507a; font-size: 12pt; letter-spacing: 1px; text-transform: uppercase; }
.cover h1 { font-size: 30pt; border: none; margin: 6px 0 4px; }
.cover .sub { font-size: 14pt; color: #444; margin-bottom: 26px; }
.cover .meta td { border: none; padding: 2px 10px 2px 0; font-size: 10.5pt; background: none !important; }
.annex { page-break-before: always; }
</style></head><body>
<section class="cover">
  <div class="kicker">Dark Automate · FilmForge — Especificação de skill</div>
  <h1>Drama UE 5.9</h1>
  <div class="sub">MetaHuman + Sequencer + animação por IA (AnimGenOffline / NVIDIA Kimodo)</div>
  <table class="meta"><tbody>
    <tr><td><strong>Skill</strong></td><td>drama-ue59 (SKILL.md)</td></tr>
    <tr><td><strong>Rota</strong></td><td>drama-ue59-metahuman</td></tr>
    <tr><td><strong>Unreal Engine</strong></td><td>5.9 Preview (modo degradado: 5.8)</td></tr>
    <tr><td><strong>Versão</strong></td><td>1.0 — 05/12/2026</td></tr>
    <tr><td><strong>Status</strong></td><td>Especificação para implementação futura</td></tr>
  </tbody></table>
</section>
${md(read('ESPECIFICACAO.md'))}
<section class="annex">${md(read('ROTA.md').replace(/^# /, '# Anexo A — '))}</section>
<section class="annex"><h1>Anexo B — SKILL.md</h1><h3>Cabeçalho (frontmatter)</h3><pre>${esc(fm ? fm[1] : '')}</pre>${md(skillBody.replace(/^## /gm, '### '))}</section>
<section class="annex"><h1>Anexo C — drama-ue59-metahuman.route.json</h1><pre>${esc(routeJson)}</pre></section>
</body></html>`;

const htmlFile = path.join(dir, 'ESPECIFICACAO-drama-ue59.html');
const pdfFile = path.join(dir, 'ESPECIFICACAO-drama-ue59.pdf');
fs.writeFileSync(htmlFile, html);
const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const prof = path.join(require('os').tmpdir(), 'ff-edge-pdf');
execFileSync(edge, ['--headless=new', '--disable-gpu', `--user-data-dir=${prof}`, '--no-pdf-header-footer', `--print-to-pdf=${pdfFile}`, require('url').pathToFileURL(htmlFile).href], { stdio: 'ignore', timeout: 120000 });
console.log(fs.existsSync(pdfFile) ? `PDF: ${pdfFile} (${fs.statSync(pdfFile).size} bytes)` : 'PDF não gerado');
