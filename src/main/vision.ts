import * as fs from 'node:fs';

/** Padrão; quem chama passa a Base URL configurada em Provedores → Ollama (porta/host diferentes). */
const OLLAMA_DEFAULT = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';

async function visionModel(OLLAMA: string): Promise<string | undefined> {
  try {
    const r = await fetch(`${OLLAMA}/api/tags`, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) return undefined;
    const j = (await r.json()) as { models?: Array<{ name?: string }> };
    const names = (j.models ?? []).map((m) => m.name ?? '').filter(Boolean);
    return names.find((n) => /qwen3-vl|qwen2\.5-vl|qwen2-vl|llava|minicpm-v|moondream|vision/i.test(n));
  } catch { return undefined; }
}

/** Pergunta livre a um modelo de visão local (Ollama) sobre uma imagem; devolve o texto (ou undefined sem modelo). */
export async function describeImage(file: string, prompt: string, baseUrl?: string, log?: (l: string) => void): Promise<string | undefined> {
  const OLLAMA = (baseUrl || OLLAMA_DEFAULT).replace(/\/+$/, '');
  if (!fs.existsSync(file)) return undefined;
  const model = await visionModel(OLLAMA);
  if (!model) { log?.('visão: nenhum modelo de visão no Ollama (ex.: qwen3-vl:4b)'); return undefined; }
  try {
    const r = await fetch(`${OLLAMA}/api/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, stream: false, keep_alive: '2m', options: { temperature: 0.2, num_predict: 1500 },
        messages: [{ role: 'user', content: prompt, images: [fs.readFileSync(file).toString('base64')] }] }),
      signal: AbortSignal.timeout(240_000),
    });
    if (!r.ok) { log?.(`visão: HTTP ${r.status}`); return undefined; }
    const j = (await r.json()) as { message?: { content?: string; thinking?: string } };
    return (j.message?.content || j.message?.thinking || '').trim() || undefined;
  } catch (e) { log?.(`visão: ${(e as Error).message}`); return undefined; }
}

export interface VisionVerdict { model: string; match: number; hasText: boolean; raw: string }

/**
 * "Vê" um frame com um modelo de visão local (Ollama) e avalia:
 *  - match: 0-10, o quanto a imagem ilustra a narração (relação com o áudio);
 *  - hasText: legendas queimadas, marca d'água, logo ou texto grande.
 * Sem modelo de visão disponível, devolve undefined (o chamador segue sem checagem).
 */
export async function judgeFrame(frame: string, narration: string, log?: (l: string) => void, baseUrl?: string): Promise<VisionVerdict | undefined> {
  const OLLAMA = (baseUrl || OLLAMA_DEFAULT).replace(/\/+$/, '');
  if (!fs.existsSync(frame)) return undefined;
  const model = await visionModel(OLLAMA);
  if (!model) { log?.('visão: nenhum modelo de visão no Ollama (ex.: qwen3-vl:4b) — checagem ignorada'); return undefined; }
  const b64 = fs.readFileSync(frame).toString('base64');
  const prompt = `You are checking stock footage for a narrated video. Narration (audio): "${narration.slice(0, 500)}". ` +
    `Look at the image and answer ONLY JSON: {"match":0-10,"hasText":true/false}. ` +
    `match = how well this image illustrates the narration. ` +
    `hasText = true if there are burned-in subtitles, captions, a watermark, a logo or large overlaid text.`;
  try {
    const r = await fetch(`${OLLAMA}/api/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, stream: false, keep_alive: '2m', options: { temperature: 0, num_predict: 1200 },
        messages: [{ role: 'user', content: prompt, images: [b64] }] }),
      signal: AbortSignal.timeout(180_000),
    });
    if (!r.ok) { log?.(`visão: HTTP ${r.status}`); return undefined; }
    const j = (await r.json()) as { message?: { content?: string; thinking?: string } };
    const content = (j.message?.content ?? '').trim();
    const thinking = (j.message?.thinking ?? '').trim();
    /* qwen3-vl "pensa" antes: o JSON pode vir no content (preferido) ou no fim do thinking */
    const source = /"match"\s*:/.test(content) ? content : thinking;
    const matches = [...source.matchAll(/"match"\s*:\s*(\d{1,2})/g)];
    const ht = /"hasText"\s*:\s*(true|false)/i.exec(source);
    if (!matches.length) { log?.(`visão: resposta inesperada (${(content || thinking).slice(0, 90)})`); return undefined; }
    const match = Number(matches[matches.length - 1]![1]);
    return { model, match: Math.max(0, Math.min(10, match)), hasText: ht ? ht[1]!.toLowerCase() === 'true' : /\b(watermark|subtitle|caption|logo)\b/i.test(source), raw: content || thinking };
  } catch (e) {
    log?.(`visão: ${(e as Error).message}`);
    return undefined;
  }
}

/** Pergunta ao modelo de visão local e devolve o ÚLTIMO JSON da resposta que tenha a chave pedida (qwen3-vl pensa antes). */
async function askJson(OLLAMA: string, model: string, file: string, prompt: string, key: string): Promise<Record<string, unknown> | undefined> {
  const r = await fetch(`${OLLAMA}/api/chat`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, stream: false, keep_alive: '20s', options: { temperature: 0, num_predict: 6000 },
      messages: [{ role: 'user', content: prompt, images: [fs.readFileSync(file).toString('base64')] }] }),
    signal: AbortSignal.timeout(240_000),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = (await r.json()) as { message?: { content?: string; thinking?: string } };
  const all = `${j.message?.content ?? ''}\n${j.message?.thinking ?? ''}`;
  const hit = [...all.matchAll(/\{[^{}]*\}/g)].map((m) => m[0]).filter((s) => s.includes(`"${key}"`)).pop();
  if (!hit) return undefined;
  try { return JSON.parse(hit) as Record<string, unknown>; } catch { return undefined; }
}

export interface ClipDefects { particles: boolean; duplicates: boolean; text: boolean; people: number[]; why: string; model: string }
/** Total de defeitos que pedem nova tomada (texto só avisa). */
export const clipDefectScore = (d: ClipDefects | undefined) => (d ? Number(d.particles) + Number(d.duplicates) : 0);

/**
 * Revisão visual de UM clipe gerado: sheet = folha com ~6 quadros do clipe; frames = 3 quadros grandes.
 * - particles: flocos, neve, confete, papel, pontos de luz ou orbes espalhados (artefato do H3);
 * - duplicates: num quadro aparece mais gente que o elenco da cena, ou duas pessoas com o mesmo cabelo e a mesma roupa (clone);
 * - text: letras, placas, rótulos ou balões de HQ.
 * Sem modelo de visão no Ollama: undefined (segue sem revisão).
 */
export async function judgeClip(sheet: string, frames: string[], cast: string[], baseUrl?: string, log?: (l: string) => void): Promise<ClipDefects | undefined> {
  const OLLAMA = (baseUrl || OLLAMA_DEFAULT).replace(/\/+$/, '');
  const model = await visionModel(OLLAMA);
  if (!model) { log?.('revisão visual: nenhum modelo de visão no Ollama (ex.: qwen3-vl:4b) — clipe não revisado'); return undefined; }
  try {
    const s = await askJson(OLLAMA, model, sheet,
      'These 6 frames (3 columns x 2 rows) come from ONE short clip of a live-action scene. Check for generation defects and end with ONLY this JSON: ' +
      '{"floating_particles":true/false,"text_or_balloons":true/false,"why":"short reason"}. ' +
      'floating_particles = white flakes, snow, confetti, paper bits, glowing dots or light orbs scattered over the image or floating in the air (normal lamps and windows do not count). ' +
      'text_or_balloons = readable letters or words, signs with letters, name labels or comic speech balloons.', 'floating_particles');
    const people: number[] = []; let pairs = 0;
    for (const f of frames) {
      const j = await askJson(OLLAMA, model, f,
        'Look carefully at this movie frame. List EVERY visible person (include people partly visible at the edges or in the background), one per line, as: ' +
        'hair color and style | clothing | position (left/center/right). Then on the last line write ONLY JSON: {"people":N,"same_look_pairs":N} where same_look_pairs ' +
        'is how many pairs of people share the same hair AND the same clothing.', 'people');
      if (!j) continue;
      people.push(Number(j['people']) || 0); pairs += Number(j['same_look_pairs']) || 0;
    }
    const max = cast.length ? cast.length : Infinity;
    const crowd = people.some((n) => n > max);
    const duplicates = pairs > 0 || crowd;
    const particles = s?.['floating_particles'] === true;
    const text = s?.['text_or_balloons'] === true;
    const why = [particles ? 'flocos/partículas/pontos de luz' : '', duplicates ? (crowd ? `${Math.max(...people)} pessoas num quadro (elenco: ${cast.length})` : 'duas pessoas iguais no mesmo quadro (clone)') : '', text ? 'texto/balões' : '']
      .filter(Boolean).join('; ');
    return { particles, duplicates, text, people, why: why || 'limpo', model };
  } catch (e) { log?.(`revisão visual: ${(e as Error).message}`); return undefined; }
}

/**
 * REVISOR com o HARNESS/LLM DO PROJETO (pedido do usuário, 14/12: nada de Ollama). ask = uma pergunta com as imagens anexadas,
 * devolve o texto da resposta. Uma chamada só: folha de 6 quadros + 3 quadros grandes. O corpo de um morto conta como pessoa;
 * o mesmo personagem deitado E em pé no mesmo quadro é clone.
 */
export async function judgeClipWith(ask: (prompt: string, images: string[]) => Promise<string | undefined>, sheet: string, frames: string[], cast: string[], log?: (l: string) => void, model = 'harness', opts: { extrasOk?: boolean } = {}): Promise<ClipDefects | undefined> {
  const names = (f: string) => f.split(/[\\/]/).pop()!;
  const prompt = `Você é o REVISOR de vídeo deste projeto. Abra estas imagens de UM clipe live-action gerado por IA: ${names(sheet)} (6 quadros do clipe em 3 colunas x 2 linhas) e ${frames.map(names).join(', ')} (3 quadros grandes). ` +
    `Elenco da cena: ${cast.length ? cast.join(', ') : '(não informado)'}. Procure defeitos de geração:\n` +
    '- floating_particles: flocos, neve, confete, pedaços de papel, pontos ou orbes de luz espalhados ou flutuando (luminárias e janelas normais não contam);\n' +
    '- text_or_balloons: letras ou palavras legíveis, placas com letras, rótulos ou balões de HQ;\n' +
    '- clones: a MESMA pessoa duas vezes no mesmo quadro (mesmo rosto, cabelo E roupa) — inclusive alguém deitado/morto E a mesma pessoa em pé ao lado; ' + (opts.extrasOk ? 'Figurantes ao fundo (gente desfocada ou pequena que não é do elenco) são NORMAIS neste clipe e não contam como defeito.\n' : 'ou mais pessoas no quadro do que o elenco.\n') +
    'Para cada quadro grande conte as pessoas visíveis (um corpo deitado conta como pessoa). Responda SOMENTE com este JSON, sem texto antes ou depois: ' +
    '{"floating_particles":false,"text_or_balloons":false,"people":[0,0,0],"same_look_pairs":0,"why":"motivo curto em português"}';
  try {
    const raw = await ask(prompt, [sheet, ...frames]);
    const m = raw && /\{[\s\S]*\}/.exec(raw.replace(/```(?:json)?/g, ''));
    if (!m) { log?.('revisor: a resposta não trouxe o JSON — clipe não revisado'); return undefined; }
    const j = JSON.parse(m[0]) as Record<string, unknown>;
    const people = Array.isArray(j['people']) ? (j['people'] as unknown[]).map((n) => Number(n) || 0) : [];
    const pairs = Number(j['same_look_pairs']) || 0;
    /* storyboard do original: os figurantes do vídeo original estão no quadro-chave — contar gente a mais reprovava toda tomada (lutadoras s01) */
    const crowd = !opts.extrasOk && cast.length > 0 && people.some((n) => n > cast.length);
    const duplicates = pairs > 0 || crowd;
    const particles = j['floating_particles'] === true;
    const text = j['text_or_balloons'] === true;
    const why = [particles ? 'flocos/partículas/pontos de luz' : '', duplicates ? (crowd ? `${Math.max(...people)} pessoas num quadro (elenco: ${cast.length})` : 'duas pessoas iguais no mesmo quadro (clone)') : '', text ? 'texto/balões' : '']
      .filter(Boolean).join('; ') || 'limpo';
    return { particles, duplicates, text, people, why: typeof j['why'] === 'string' && j['why'] && why !== 'limpo' ? `${why} — ${j['why']}` : why, model };
  } catch (e) { log?.(`revisor: ${(e as Error).message.slice(0, 160)}`); return undefined; }
}
