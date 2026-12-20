/* Foto de página HTML no modo headless: usa um Chrome com depuração remota (o do Guru Studio, porta 9311 — FF_CDP_PORT muda)
   no lugar do BrowserWindow do Electron. Abre uma aba temporária, espera o __forge.seek(0), fotografa e fecha a aba. */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { pathToFileURL } from 'node:url';
import WebSocket from 'ws';

export async function cdpSnap(htmlFile: string, out: string, o: { w: number; h: number }): Promise<void> {
  const port = Number(process.env.FF_CDP_PORT ?? 9311);
  const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json() as { id: string; webSocketDebuggerUrl: string };
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise<void>((res, rej) => { ws.once('open', () => res()); ws.once('error', rej); });
  let id = 0; const waits = new Map<number, (v: Record<string, unknown>) => void>(); const events: Array<(m: { method: string }) => void> = [];
  ws.on('message', (d) => { const m = JSON.parse(String(d)); if (m.id && waits.has(m.id)) { waits.get(m.id)!(m); waits.delete(m.id); } else if (m.method) for (const f of events) f(m); });
  const send = (method: string, params: object = {}) => new Promise<Record<string, unknown>>((res, rej) => { const i = ++id; waits.set(i, (m) => (m['error'] ? rej(new Error(JSON.stringify(m['error']))) : res(m['result'] as Record<string, unknown>))); ws.send(JSON.stringify({ id: i, method, params })); });
  try {
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: o.w, height: o.h, deviceScaleFactor: 1, mobile: false });
    const loaded = new Promise<void>((res) => { events.push((m) => { if (m.method === 'Page.loadEventFired') res(); }); setTimeout(res, 20_000); });
    await send('Page.navigate', { url: pathToFileURL(path.resolve(htmlFile)).href });
    await loaded;
    await send('Runtime.evaluate', { expression: `(async()=>{try{await (window.__forge&&window.__forge.seek&&window.__forge.seek(0))}catch(e){};await document.fonts.ready;await new Promise(r=>setTimeout(r,400));return true})()`, awaitPromise: true });
    const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: o.w, height: o.h, scale: 1 } });
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, Buffer.from(String(shot['data']), 'base64'));
  } finally {
    ws.close();
    await fetch(`http://127.0.0.1:${port}/json/close/${t.id}`).catch(() => undefined);
  }
}
