import { build } from 'esbuild';
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';

/* A pasta dist pode conter arquivos "imutÃƒÂ¡veis" (drive sincronizado/cÃƒÂ³pia somente-leitura
   para delete/rename). Por isso o build NUNCA apaga dist: compila para *.tmp.* e
   sobrescreve o arquivo existente por cÃƒÂ³pia (write in place), que funciona nesses drives. */
try { rmSync('dist', { recursive: true, force: true }); } catch { /* mantÃƒÂ©m os existentes */ }
for (const d of ['dist/main', 'dist/preload', 'dist/renderer', 'dist/test']) mkdirSync(d, { recursive: true });

const common = { bundle: true, sourcemap: true, logLevel: 'info', target: 'es2022' };

async function emit(entry, outfile, extra = {}) {
  const tmp = outfile.replace(/(\.[^.]+)$/, '.tmp$1');
  await build({ ...common, ...extra, entryPoints: [entry], outfile: tmp });
  copyFileSync(tmp, outfile);                       // sobrescreve no lugar (nÃƒÂ£o renomeia)
  const map = `${tmp}.map`;
  if (existsSync(map)) { copyFileSync(map, `${outfile}.map`); rmSync(map, { force: true }); }
  rmSync(tmp, { force: true });
}

await import('./build-cartoon3d.mjs');
await emit('src/main/main.ts', 'dist/main/main.js', { platform: 'node', format: 'cjs', external: ['electron', 'ws', 'sql.js'] });
await emit('src/preload/preload.ts', 'dist/preload/preload.js', { platform: 'node', format: 'cjs', external: ['electron'] });
await emit('src/renderer/renderer.ts', 'dist/renderer/renderer.js', { platform: 'browser', format: 'iife' });
for (const t of ['podcast', 'kits', 'title-thumb', 'engine', 'ops', 'library', 'skills', 'features', 'workflows', 'wan2gp', 'routes', 'automations', 'flow', 'skillgen', 'sfx', 'soundtrack', 'cast', 'attachments', 'compilation', 'resources', 'youtube', 'usage', 'kit', 'e2e', 'folds', 'portable', 'craft', 'adapt', 'plugin-skill', 'catalog-2026', 'clone', 'replan', 'channels', 'contract', 'channel-dna', 'tutorial', 'cartoon3d', 'linksubs', 'timeline', 'titles-score', 'title-ab', 'niche-bench', 'references', 'audio-peaks', 'studio', 'strict', 'shots', 'editorfx', 'wan2gpmodels', 'channel-setup', 'channel-analytics', 'clone-business', 'storyboard', 'dna-checklist', 'social-search', 'exec-names', 'editor-outliers', 'characters', 'channel-products', 'story-library', 'research', 'db', 'ugc-lipsync', 'telegram', 'wan2gp-catalog', 'product-clip', 'media-bank', 'film-fx', 'music-compilation', 'beat-grid', 'media-index', 'catalog-inputs', 'skill-wizard', 'config-backup', 'script-import', 'frames', 'ui-menu', 'remix-analysis', 'series-shorts', 'relpaths', 'music-brief', 'visual-styles', 'community-post', 'drama-extras', 'recap', 'gaze-score', 'series-parts', 'episodes', 'period-wardrobe']) {
  await emit(`src/test/${t}.test.ts`, `dist/test/${t}.test.js`, { platform: 'node', format: 'cjs', external: ['electron', 'ws'] });
}

copyFileSync('src/renderer/index.html', 'dist/renderer/index.html');
copyFileSync('src/renderer/splash.html', 'dist/renderer/splash.html');
copyFileSync('src/renderer/styles.css', 'dist/renderer/styles.css');
copyFileSync('src/renderer/logo.svg', 'dist/renderer/logo.svg');
copyFileSync('src/renderer/interface.js', 'dist/renderer/interface.js');
/* imagens de exemplo dos estilos visuais (cartão do Novo projeto) */
mkdirSync('dist/renderer/styles', { recursive: true });
for (const f of readdirSync('src/renderer/styles')) copyFileSync(`src/renderer/styles/${f}`, `dist/renderer/styles/${f}`);
/* Vila, Storyboard 3D e MCP: páginas e scripts estáticos abertos por janelas próprias.
   Primeiro o editor 3D, depois a Vila (a versão da Vila de storyboard-filter.js é a usada pelo estúdio). */
for (const dir of ['src/storyboard', 'src/vila']) {
  for (const f of readdirSync(dir)) {
    const src = `${dir}/${f}`;
    if (statSync(src).isFile()) copyFileSync(src, `dist/${f}`);
  }
}
console.log('build ok');


