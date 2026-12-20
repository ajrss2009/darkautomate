/* temporário (não commitar): lista os modelos de VÍDEO que a página do Guru Studio oferece (só leitura) */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { defaultSettings } from '../main/settings';
import { ensureFlowBrowser, flowAccount } from '../main/automations';
import { Cdp } from '../main/flow';
import type { Settings } from '../shared/types';

const SETTINGS_FILE = 'C:/Users/ajrss/AppData/Roaming/filmforge/settings.json';
async function main() {
  const raw = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8').replace(/^\uFEFF/, '')) as Partial<Settings>;
  const s = { ...defaultSettings(raw.workspace ?? 'C:/Users/ajrss/OneDrive/Documentos/FilmForge'), ...raw } as Settings;
  const acc = flowAccount(s, process.argv[2]);
  const port = await ensureFlowBrowser(s, acc.id, console.log);
  const cdp = await Cdp.connect(port);
  const { targetInfos } = await cdp.send('Target.getTargets', {}) as { targetInfos: Array<{ targetId: string; type: string; url: string }> };
  const open = targetInfos.find((x) => x.type === 'page' && /hubguru\.ferramentasguru\.com\/guru-studio/.test(x.url));
  const targetId = open?.targetId ?? (await cdp.send('Target.createTarget', { url: 'https://hubguru.ferramentasguru.com/guru-studio' }) as { targetId: string }).targetId;
  const session = (await cdp.send('Target.attachToTarget', { targetId, flatten: true }) as { sessionId: string }).sessionId;
  const ev = async (expression: string) => (await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, session, 60000) as { result?: { value?: unknown } }).result?.value;
  for (let i = 0; i < 40; i++) { const r = await ev('document.readyState'); if (r === 'complete') break; await new Promise((x) => setTimeout(x, 500)); }
  console.log('href', await ev('location.href'));
  console.log('globals', await ev(`Object.keys(window).filter((k) => /model|studio/i.test(k)).slice(0, 60)`));
  console.log('models', JSON.stringify(await ev(`(() => { const c = [window.STUDIO_MODELS, window.studioModels, window.MODELS, window.models, typeof getAllModels === 'function' ? getAllModels() : null].find((x) => x); if (!c) return null;
    const arr = Array.isArray(c) ? c : Object.values(c).flat(); return arr.filter((m) => m && typeof m === 'object').map((m) => { const o = {}; for (const [k, v] of Object.entries(m)) if (typeof v !== 'object' || Array.isArray(v)) o[k] = v; return o; }); })()`), null, 1));
  fs.writeFileSync(path.join(process.env.TEMP ?? '.', 'guru-models.done'), 'ok');
  cdp.close();
}
main().catch((e) => { console.error('ERRO', (e as Error).message); process.exit(1); });
