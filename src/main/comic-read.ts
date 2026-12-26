/**
 * LEITURA DA HQ PARA MODELO LOCAL (Qwen3.5-4B / Qwen3-VL-8B no llama.cpp): o modelo pequeno se perde numa página inteira
 * de webtoon (tira vertical longa) — trocava quem segura o quê e inventava painéis repetidos. Aqui o app corta cada página
 * em FAIXAS nas calhas entre os painéis (linhas de cor uniforme), o modelo lê UMA faixa por vez e a leitura (painéis,
 * personagens, ação, enquadramento e balões transcritos) vai para reference/leitura-hq.md — o roteiro, a bíblia e o plano
 * de cenas do harness local partem dela. CLIs (Claude, agy…) abrem as páginas sozinhos e não passam por aqui.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { spawn } from 'node:child_process';
import * as ff from './ffmpeg';

/** saída binária do ffmpeg (imagem crua) */
function runBuffer(bin: string, args: string[]): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const p = spawn(bin, args, { windowsHide: true });
    const chunks: Buffer[] = []; let err = '';
    p.stdout.on('data', (b: Buffer) => chunks.push(b));
    p.stderr.on('data', (b: Buffer) => { err = (err + b.toString()).slice(-1000); });
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolve(Buffer.concat(chunks)) : reject(new Error(`ffmpeg ${code}: ${err}`))));
  });
}

/** largura × altura da imagem (linha "Video: …, LxA" do ffmpeg) */
async function imageSize(bin: string, file: string): Promise<{ w: number; h: number }> {
  const r = await ff.run(bin, ['-hide_banner', '-i', file]).catch((e: { stderr?: string; message?: string }) => ({ stderr: String(e.stderr ?? e.message ?? ''), stdout: '' }));
  const m = /Video:.*?(\d{2,5})x(\d{2,5})/.exec(r.stderr);
  if (!m) throw new Error(`leitura da HQ: tamanho da imagem desconhecido (${path.basename(file)})`);
  return { w: Number(m[1]), h: Number(m[2]) };
}

/** largura usada para medir as linhas (o corte é proporcional na página real) */
const PROBE_W = 64;

/**
 * Onde cortar a página: linhas de calha (desvio padrão baixo) mais perto de cada alvo. Faixas entre minH e maxH (em
 * linhas da imagem medida); sem calha no intervalo, corta no alvo. Devolve os inícios das faixas (0 incluso). Função pura.
 */
export function stripCuts(rowStd: number[], target: number, minH: number, maxH: number, flat = 6): number[] {
  const h = rowStd.length, cuts = [0];
  let at = 0;
  while (h - at > maxH) {
    /* calha = linha lisa perto do alvo; sem calha, a linha MAIS lisa da janela (nunca o meio de um balão grande:
       cortar no alvo partia "AGORA IREI ABRIR…" em duas faixas e o modelo inventava o resto da frase) */
    let best = -1, bestScore = Infinity, smooth = -1, smoothStd = Infinity;
    for (let y = at + minH; y <= Math.min(h - minH, at + maxH); y++) {
      const v = rowStd[y]!;
      if (v < smoothStd) { smoothStd = v; smooth = y; }
      if (v > flat) continue;
      const score = Math.abs(y - (at + target)) + v * 4;
      if (score < bestScore) { bestScore = score; best = y; }
    }
    at = best > 0 ? best : smooth > 0 ? smooth : Math.min(h - minH, at + target);
    cuts.push(at);
  }
  return cuts;
}

/** desvio padrão do cinza de cada linha (imagem crua gray8 com largura w). Função pura. */
export function rowStdDev(gray: Buffer, w: number): number[] {
  const h = Math.floor(gray.length / w), out: number[] = [];
  for (let y = 0; y < h; y++) {
    let s = 0, s2 = 0;
    for (let x = 0; x < w; x++) { const v = gray[y * w + x]!; s += v; s2 += v * v; }
    const m = s / w; out.push(Math.sqrt(Math.max(0, s2 / w - m * m)));
  }
  return out;
}

/** O pedido de leitura de UMA faixa. Função pura. */
export function stripPrompt(page: number, strip: number, total: number, language: string, prev?: string): string {
  return `Você lê quadrinhos para um roteirista. Esta imagem é a faixa ${strip} de ${total} da PÁGINA ${page} (leitura de cima para baixo).\n` +
    (prev ? `Personagens já identificados nas faixas anteriores (use os MESMOS rótulos quando forem as mesmas pessoas): ${prev}\n` : '') +
    `Liste SÓ os painéis que aparecem nesta faixa, na ordem. Para cada painel escreva exatamente:\n` +
    `PAINEL: <número na faixa>\nENQUADRAMENTO: <plano: geral, médio, close…>\nPERSONAGENS: <cada um com rótulo curto e aparência: cabelo, roupa, cor; ou "nenhum">\n` +
    /* sem CENÁRIO a leitura voltava sem lugar nenhum e a bíblia inventava (escola à noite, cinema) */
    `CENÁRIO: <onde se passa, só o que se vê: rua, prédios, céu, sala, escola…, dia/noite, luz; ou "fundo liso/efeito">\n` +
    `AÇÃO: <quem faz o quê; diga QUEM segura cada objeto>\nFALAS: <cada balão: quem fala (rótulo ou "fora do quadro") — "texto exato do balão"; ou "nenhuma">\n\n` +
    /* o 8B dava "Mãe… você tinha razão" à garota do painel anterior e lia as caixas de narração como fala de outra pessoa */
    `QUEM FALA: o rabicho do balão aponta para quem fala (mesmo que só apareça um ombro); caixa RETANGULAR sem rabicho é narração/pensamento — diga de quem (ex.: "garoto (pensamento)"); ` +
    `balão de borda serrilhada/espinhos é voz de aparelho (TV, rádio, telefone); rosto com outro traço/retícula no meio do presente pode ser LEMBRANÇA — diga "(lembrança)" e quem parece ser (mãe, pai…) pelo que as falas seguintes indicam.\n` +
    `Regras: não invente painéis nem falas; balão cortado na borda da faixa: transcreva só se der para ler inteiro; ignore marcas d'água, logos e retratos de crédito; ` +
    `responda em ${language}; nada além da lista.`;
}

export interface ComicReadDeps {
  ffmpeg: string;
  /** pergunta ao modelo de visão (o harness local da etapa) com UMA imagem */
  ask: (prompt: string, image: string) => Promise<string>;
  log: (l: string) => void;
  signal?: AbortSignal;
  /** modelo grande (CLI na nuvem): a página INTEIRA de uma vez — ele entende a ordem dos balões e quem fala no conjunto */
  wholePage?: boolean;
}

/** pedido de leitura da página inteira (modelo grande). Função pura. */
export function pagePrompt(page: number, language: string, prev?: string): string {
  return stripPrompt(page, 1, 1, language, prev)
    .replace(/Esta imagem é a faixa 1 de 1 da PÁGINA (\d+)[^\n]*/, 'Esta imagem é a PÁGINA $1 inteira (leia na ordem do quadrinho).')
    .replace('Liste SÓ os painéis que aparecem nesta faixa', 'Liste TODOS os painéis da página')
    /* o Claude leu a edição brasileira (espelhada, esquerda→direita) como mangá japonês: "Isso mesmo… Você tinha razão… Mãe…" */
    .replace('QUEM FALA:', 'ORDEM: descubra o sentido de leitura pela LÍNGUA e pelo texto — edição traduzida/ocidental lê da ESQUERDA para a direita (painéis e balões); só o original japonês lê da direita para a esquerda. Confira: frase que começa com "..." continua a anterior, e a conversa tem que fazer sentido na ordem listada.\nQUEM FALA:')
    .replace('balão cortado na borda da faixa: transcreva só se der para ler inteiro; ', '');
}

/** rótulos "PERSONAGENS:" vistos até aqui (para a próxima faixa usar os mesmos). Função pura. */
export function castSoFar(text: string): string {
  const seen = new Set<string>();
  for (const m of text.matchAll(/^PERSONAGENS:\s*(.+)$/gim)) for (const p of m[1]!.split(/;|\n/)) { const t = p.trim(); if (t && !/^nenhum/i.test(t)) seen.add(t.slice(0, 80)); }
  return [...seen].slice(-8).join('; ');
}

/**
 * Lê as páginas e grava reference/leitura-hq.md (guardada pela assinatura das páginas e do modelo: rodar de novo não
 * relê). Devolve o texto.
 */
export async function readComicPages(projectDir: string, pages: string[], model: string, language: string, d: ComicReadDeps): Promise<string> {
  const out = path.join(projectDir, 'reference', 'leitura-hq.md');
  const sig = `<!-- leitura v2: ${model} · ${pages.map((p) => { try { const st = fs.statSync(p); return `${path.basename(p)}:${st.size}`; } catch { return path.basename(p); } }).join(',')} -->`;
  try { const old = fs.readFileSync(out, 'utf8'); if (old.startsWith(sig)) { d.log(`leitura da HQ: já feita (${path.relative(projectDir, out)})`); return old; } } catch { /* primeira vez */ }
  const dir = path.join(projectDir, 'reference', 'hq-faixas');
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const parts: string[] = [sig, `# Leitura das páginas (${model})`, ''];
  for (const [pi, page] of pages.entries()) {
    if (d.signal?.aborted) throw new Error('cancelado');
    if (d.wholePage) {
      const img = path.join(dir, `p${String(pi + 1).padStart(2, '0')}.png`);
      await ff.run(d.ffmpeg, ['-y', '-v', 'error', '-i', page, '-vf', `scale='min(1600,iw)':-2`, '-frames:v', '1', img], d.signal);
      d.log(`leitura da HQ: página ${pi + 1} inteira (${model})`);
      const ans = (await d.ask(pagePrompt(pi + 1, language, castSoFar(parts.join('\n'))), img)).trim();
      parts.push(`## Página ${pi + 1} (${path.basename(page)})`, '', ans || '(sem leitura)', '');
      continue;
    }
    /* tamanho real e linhas medidas numa cópia de 64 px de largura */
    const { w: W, h: H } = await imageSize(d.ffmpeg, page);
    const ph = Math.max(1, Math.round(H * PROBE_W / W));
    const raw = await runBuffer(d.ffmpeg, ['-v', 'error', '-i', page, '-vf', `scale=${PROBE_W}:${ph},format=gray`, '-f', 'rawvideo', '-']);
    const std = rowStdDev(raw, PROBE_W);
    /* faixa ~1,3× a largura (entre 0,6× e 2×): o modelo vê o painel grande o bastante para ler os balões */
    const cuts = stripCuts(std, Math.round(PROBE_W * 1.3), Math.round(PROBE_W * 0.6), Math.round(PROBE_W * 2.5));
    const bounds = cuts.map((c, i) => [c, i + 1 < cuts.length ? cuts[i + 1]! : std.length] as const).filter(([a, b]) => b - a > 4);
    d.log(`leitura da HQ: página ${pi + 1} em ${bounds.length} faixa(s)`);
    parts.push(`## Página ${pi + 1} (${path.basename(page)})`, '');
    for (const [si, [a, b]] of bounds.entries()) {
      const y = Math.round(a * H / ph), hh = Math.min(H - y, Math.round((b - a) * H / ph));
      /* faixa toda lisa (fundo vazio entre painéis): nada a ler */
      const flat = std.slice(a, b).every((v) => v < 3);
      if (flat || hh < 16) continue;
      const img = path.join(dir, `p${String(pi + 1).padStart(2, '0')}-${String(si + 1).padStart(2, '0')}.png`);
      await ff.run(d.ffmpeg, ['-y', '-v', 'error', '-i', page, '-vf', `crop=${W}:${hh}:0:${y},scale='min(1024,iw)':-2`, '-frames:v', '1', img], d.signal);
      const ans = (await d.ask(stripPrompt(pi + 1, si + 1, bounds.length, language, castSoFar(parts.join('\n'))), img)).trim();
      parts.push(`### Faixa ${si + 1}`, ans || '(sem leitura)', '');
    }
  }
  const text = parts.join('\n');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, text);
  d.log(`leitura da HQ gravada em ${path.relative(projectDir, out)}`);
  return text;
}
