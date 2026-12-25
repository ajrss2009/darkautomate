/* teste: leitura da HQ por faixas com o llama.cpp gerenciado (node dist-dev/hq-read-test.js <modelo> <pasta-saida> <paginas...>) */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { runHarness } from '../main/harness';
import { readComicPages } from '../main/comic-read';
import type { HarnessConfig } from '../shared/types';

const [model, outDir, ...pages] = process.argv.slice(2);
const base = process.env.FORGE_BASE!;
const cfg: HarnessConfig = { command: 'http://127.0.0.1:8091', args: [], promptVia: 'stdin', protocol: 'openai', tools: false, models: [], ffmpegPath: process.env.FFMPEG,
  serve: { exe: 'local-llm/llama.cpp/llama-server.exe', base, idleSec: 5, models: {
    'qwen3.5-4b': { model: 'local-llm/models/qwen3.5-4b/Qwen3.5-4B-Q4_K_M.gguf', mmproj: 'local-llm/models/qwen3.5-4b/mmproj-F16.gguf', ctx: 32768, sampling: { temperature: 0.7, top_p: 0.8, top_k: 20, presence_penalty: 1.5 } },
    'qwen3-vl-8b': { model: 'local-llm/models/qwen3-vl-8b/Qwen3-VL-8B-Instruct-Q4_K_M.gguf', mmproj: 'local-llm/models/qwen3-vl-8b/mmproj-F16.gguf', ctx: 16384, sampling: { temperature: 0.7, top_p: 0.8, top_k: 20, presence_penalty: 1.5 } } } } };
(async () => {
  fs.mkdirSync(outDir!, { recursive: true });
  const t0 = Date.now();
  const text = await readComicPages(outDir!, pages, model!, 'português do Brasil', { ffmpeg: process.env.FFMPEG!, log: (l) => console.log(l),
    ask: async (prompt, image) => { const r = await runHarness(cfg, { cwd: outDir!, prompt, model, signal: new AbortController().signal, timeoutSec: 600, images: [image], onLine: (l) => console.log('  ' + l) }); if (!r.ok) throw new Error(r.stderr); return r.stdout; } });
  console.log(`--- ${((Date.now() - t0) / 1000).toFixed(0)} s, ${text.length} caracteres`);
  setTimeout(() => process.exit(0), 7000);
})().catch((e) => { console.error(e); process.exit(1); });
