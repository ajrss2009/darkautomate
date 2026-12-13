import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import type { Binding, Project, RouteStep, Settings } from '../shared/types';
import type { Executor } from './engine';
import { llmJson } from './editor';
import * as ff from './ffmpeg';
import { projectPeriod } from '../shared/period-style';

/*
 * POST DA COMUNIDADE DO YOUTUBE (aba "Comunidade"/"Posts" do canal) para divulgar o vídeo do projeto:
 *   out/post-comunidade.json  — texto, enquete e o pedido da imagem (fica fora de out/publicar, que é recriada)
 *   out/post-comunidade.png   — imagem QUADRADA 1:1 (1080×1080), sem texto escrito
 * A pasta out/publicar recebe "post-comunidade.txt" e "post-comunidade.png".
 * Texto: a IA de texto da rota (etapa de metadados), NA LÍNGUA DO PROJETO. Imagem: o gerador da thumbnail/das imagens
 * da rota (Flow, ComfyUI, API, Wan2GP) e, sem nenhum, um recorte quadrado da thumbnail ou do primeiro quadro.
 */

export const POST_JSON = 'post-comunidade.json';
export const POST_IMAGE = 'post-comunidade.png';
/** Marca do link do vídeo no texto: o kit troca pelo link quando ele é conhecido. */
export const LINK_MARK = '{link}';

export interface CommunityPost {
  text: string;
  poll?: string[];
  imagePrompt: string;
  language: string;
  image?: string;
  imageSource?: string;
  createdAt: string;
}

interface Meta { title?: string; description?: string; tags?: string[] | string; hashtags?: string[] }

/** Pedido à IA (função pura). As regras ficam em português; o texto do post sai na língua do projeto. */
export function communityPostPrompt(p: Pick<Project, 'name' | 'idea' | 'language'>, meta: Meta = {}, durationSec = 0): string {
  const lang = p.language || 'pt-BR';
  const desc = String(meta.description ?? '').split(/\n\s*\n/).slice(0, 3).join('\n\n').slice(0, 1500);
  return [
    `Você escreve o POST DA COMUNIDADE do YouTube que divulga um vídeo novo do canal.`,
    `IDIOMA: escreva o texto do post e as opções da enquete em ${lang} (língua do vídeo), com naturalidade de quem fala essa língua.`,
    ``,
    `Vídeo: "${meta.title?.trim() || p.name}"${durationSec > 0 ? ` (${Math.round(durationSec / 60)} min)` : ''}`,
    `Ideia: ${String(p.idea ?? '').slice(0, 800)}`,
    desc ? `Descrição do vídeo:\n${desc}` : '',
    ``,
    `Regras do texto:`,
    `- 1ª linha = gancho forte (curiosidade ou conflito da história), sem entregar o final;`,
    `- depois 2 a 4 linhas curtas; até 600 caracteres no total; no máximo 2 emojis;`,
    `- termine com uma pergunta que puxe comentários e uma linha "▶ ${LINK_MARK}" (exatamente ${LINK_MARK}: o app troca pelo link do vídeo);`,
    `- no fim, até 3 hashtags na língua do vídeo;`,
    `- nada de "clique aqui", nada de promessas falsas, sem citar IA.`,
    `Enquete (opcional): 2 a 4 opções curtas (até 30 caracteres cada) ligadas à pergunta.`,
    `Imagem: "imagePrompt" EM INGLÊS — uma única cena marcante da história (o momento de maior tensão), composição QUADRADA,`,
    `personagens e cenário como no vídeo, iluminação cinematográfica, SEM nenhum texto, letra, logo ou marca d'água.`,
    ``,
    `Responda só JSON: {"text": "...", "poll": ["...", "..."], "imagePrompt": "..."}`,
  ].filter((l) => l !== '').join('\n');
}

/** Normaliza a resposta da IA (função pura): texto com o link, enquete de 2–4 opções curtas, pedido da imagem. */
export function parseCommunityPost(json: unknown, language: string): Omit<CommunityPost, 'createdAt'> {
  const j = (json && typeof json === 'object' ? json : {}) as Record<string, unknown>;
  let text = String(j['text'] ?? j['post'] ?? '').replace(/\r\n/g, '\n').trim();
  if (!text) throw new Error('a IA não escreveu o texto do post');
  if (!text.includes(LINK_MARK)) {
    /* sem a marca: o link entra antes das hashtags (ou no fim) */
    const lines = text.split('\n');
    let at = lines.length;
    while (at > 0 && /^\s*(#\S+\s*)+$/.test(lines[at - 1]!)) at--;
    lines.splice(at, 0, `▶ ${LINK_MARK}`);
    text = lines.join('\n');
  }
  const poll = (Array.isArray(j['poll']) ? j['poll'] : []).map((x) => String(x ?? '').trim().slice(0, 65)).filter(Boolean).slice(0, 4);
  return {
    text,
    poll: poll.length >= 2 ? poll : undefined,
    imagePrompt: String(j['imagePrompt'] ?? j['image'] ?? '').trim(),
    language,
  };
}

/** Texto final do post (função pura): troca a marca pelo link, ou por um aviso para colar o link. */
export function postText(post: Pick<CommunityPost, 'text' | 'poll'>, link?: string): string {
  const body = post.text.split(LINK_MARK).join(link?.trim() || '[link do vídeo]');
  const poll = post.poll?.length ? `\n\n— Enquete (opcional) —\n${post.poll.map((o, i) => `${i + 1}. ${o}`).join('\n')}` : '';
  return `${body}${poll}\n`;
}

export function readCommunityPost(projectDir: string): CommunityPost | undefined {
  try { return JSON.parse(fs.readFileSync(path.join(projectDir, 'out', POST_JSON), 'utf8')) as CommunityPost; } catch { return undefined; }
}

/** Precisa (re)fazer? Sem post, ou o SEO (metadata.json) mudou depois dele. */
export function communityPostStale(projectDir: string): boolean {
  const out = path.join(projectDir, 'out'), j = path.join(out, POST_JSON);
  if (!fs.existsSync(j)) return true;
  try {
    const m = path.join(out, 'metadata.json');
    return fs.existsSync(m) && fs.statSync(m).mtimeMs > fs.statSync(j).mtimeMs + 1000;
  } catch { return true; }
}

const IMG_TYPES = new Set<Binding['type']>(['flow', 'comfyui', 'api', 'wan2gp']);

/** Geradores de imagem para o post (função pura): os da thumbnail, depois os das imagens das cenas, sem repetir. */
export function postImageChain(p: Pick<Project, 'route'>): Binding[] {
  const steps = (p.route?.steps ?? []).filter((s) => s.enabled !== false);
  const out: Binding[] = [];
  for (const kind of ['thumbnail', 'image'] as const) {
    for (const s of steps.filter((x) => x.kind === kind)) {
      for (const b of s.bindings ?? []) {
        if (!IMG_TYPES.has(b.type)) continue;
        const key = JSON.stringify(b);
        if (!out.some((x) => JSON.stringify(x) === key)) out.push(b);
      }
    }
  }
  return out;
}

/** IA de texto para o post (função pura): a dos metadados, senão a do roteiro. */
export function postTextChain(p: Pick<Project, 'route'>): Binding[] {
  const steps = (p.route?.steps ?? []).filter((s) => s.enabled !== false);
  for (const kind of ['metadata', 'script'] as const) {
    const b = steps.filter((s) => s.kind === kind).flatMap((s) => s.bindings ?? []).filter((x) => x.type === 'harness' || x.type === 'api');
    if (b.length) return b;
  }
  return [];
}

const IMG_RE = /\.(png|jpe?g|webp)$/i;

/** Área útil sem moldura lisa (cropdetect; `negate` = moldura branca). Função pura sobre a saída do ffmpeg. */
export function parseCropDetect(stderr: string): { w: number; h: number; x: number; y: number } | undefined {
  const all = [...stderr.matchAll(/crop=(\d+):(\d+):(\d+):(\d+)/g)];
  const m = all[all.length - 1];
  return m ? { w: +m[1]!, h: +m[2]!, x: +m[3]!, y: +m[4]! } : undefined;
}

/** Quadrado 1080×1080 a partir de uma imagem: tira moldura branca/preta (o Flow às vezes devolve com borda) e recorta no centro. */
async function toSquare(ffmpeg: string, src: string, dest: string): Promise<void> {
  let crop = '';
  try {
    const probe = await ff.run(ffmpeg, ['-i', src, '-vf', 'scale=iw:ih', '-frames:v', '1', '-f', 'null', '-']).catch((e: { stderr?: string }) => ({ stderr: e?.stderr ?? '' }));
    const size = /, (\d{2,5})x(\d{2,5})/.exec(probe.stderr ?? '');
    const W = size ? +size[1]! : 0, H = size ? +size[2]! : 0;
    let best: { w: number; h: number; x: number; y: number } | undefined;
    for (const pre of ['negate,', '']) {
      const r = await ff.run(ffmpeg, ['-i', src, '-vf', `${pre}cropdetect=limit=0.09:round=2:reset=0:skip=0`, '-f', 'null', '-']).catch((e: { stderr?: string }) => ({ stderr: e?.stderr ?? '' }));
      const c = parseCropDetect(r.stderr ?? '');
      /* só aceita moldura fina (até 12% de cada lado) e que de fato corte algo */
      if (c && W && H && c.w <= W && c.h <= H && (c.w < W || c.h < H) && c.w >= W * 0.76 && c.h >= H * 0.76 && (!best || c.w * c.h < best.w * best.h)) best = c;
    }
    if (best) crop = `crop=${best.w}:${best.h}:${best.x}:${best.y},`;
  } catch { /* sem detecção: só o recorte central */ }
  await ff.run(ffmpeg, ['-y', '-i', src, '-vf', `${crop}crop=min(iw\\,ih):min(iw\\,ih),scale=1080:1080:flags=lanczos`, '-frames:v', '1', dest]);
}

export interface PostDeps {
  settings: Settings;
  executors: Partial<Record<Binding['type'], Executor>>;
  projectDir: string;
  project: Project;
  durationSec?: number;
  log: (l: string) => void;
  signal?: AbortSignal;
}

/** Gera (ou refaz) o post da comunidade do projeto. Lança erro só se nem o texto sair. */
/** só para teste */
export const squareImageForTest = toSquare;

export async function generateCommunityPost(d: PostDeps): Promise<CommunityPost> {
  const out = path.join(d.projectDir, 'out');
  fs.mkdirSync(out, { recursive: true });
  const ac = new AbortController();
  const stop = () => ac.abort();
  d.signal?.addEventListener('abort', stop, { once: true });
  const timer = setTimeout(stop, 20 * 60_000);
  try {
    let meta: Meta = {};
    try { meta = JSON.parse(fs.readFileSync(path.join(out, 'metadata.json'), 'utf8')) as Meta; } catch { /* sem SEO: usa nome e ideia */ }
    const language = d.project.language || 'pt-BR';
    const chain = postTextChain(d.project);
    if (!chain.length) throw new Error('a rota não tem IA de texto (etapa de metadados ou roteiro) para escrever o post');
    const thumb = ['thumbnail.png', 'thumbnail.jpg', 'thumbnail.webp'].map((f) => path.join(out, f)).find((f) => fs.existsSync(f));
    d.log(`📣 post da comunidade: escrevendo o texto em ${language}…`);
    const work = path.join(d.projectDir, 'cache', 'post-comunidade');
    const r = await llmJson(chain, d.settings, work, communityPostPrompt(d.project, meta, d.durationSec), ac.signal, d.log, thumb ? [thumb] : []);
    const post: CommunityPost = { ...parseCommunityPost(r.json, language), createdAt: new Date().toISOString() };

    /* imagem: gerador da rota em 1:1; sem gerador (ou falhou), recorte quadrado da thumbnail / primeiro quadro */
    const dest = path.join(out, POST_IMAGE);
    const prompt = post.imagePrompt || `${meta.title ?? d.project.name}: the most dramatic moment of the story, cinematic still, no text`;
    for (const b of postImageChain(d.project)) {
      const exec = d.executors[b.type];
      if (!exec || ac.signal.aborted) continue;
      const tmp = path.join(os.tmpdir(), 'filmforge-post', `${d.project.id}-${Date.now()}`);
      try {
        fs.mkdirSync(tmp, { recursive: true });
        const scene = { id: 'post', index: 1, title: 'Post da comunidade', narration: '', visualIntent: `${prompt}. Square 1:1 composition. No text, no letters, no logo, no watermark.`, kind: 'image', durationSec: 4, status: {}, artifacts: {} } as Project['scenes'][number];
        /* o projeto de verdade (estilo, elenco, flowKey), mas quadrado e com uma cena só */
        /* época (LoRA do Z-Image) decidida com as cenas do projeto: a cena única do post não tem os cenários de onde ela também é detectada */
        const project = { ...d.project, period: projectPeriod(d.project)?.id ?? 'none', aspect: '1:1', scenes: [scene] } as Project;
        const step: RouteStep = { id: 'post_image', kind: 'image', label: 'post da comunidade', scope: 'scene', dependsOn: [], enabled: true, params: {}, retry: { max: 1, backoffMs: 0 }, timeoutSec: 600, bindings: [b] };
        d.log(`📣 post da comunidade: imagem com ${b.type}${(b as { workflow?: string }).workflow ? ` (${(b as { workflow?: string }).workflow})` : ''}…`);
        const res = await exec({ project, projectDir: d.projectDir, step, binding: b, scene, sceneDir: tmp, outDir: tmp, settings: d.settings, signal: ac.signal, log: d.log });
        const img = res.files.find((f) => IMG_RE.test(f) && fs.existsSync(f));
        if (!img) throw new Error('o gerador não devolveu imagem');
        await toSquare(d.settings.ffmpeg, img, dest);
        post.image = POST_IMAGE; post.imageSource = b.type;
        break;
      } catch (e) {
        if (ac.signal.aborted) break;
        d.log(`📣 post da comunidade: ${b.type} falhou (${(e as Error).message.slice(0, 160)}) — tentando o próximo`);
      } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
    }
    if (!post.image) {
      const frame = thumb ?? path.join(out, 'first-frame.jpg');
      if (fs.existsSync(frame)) {
        try { await toSquare(d.settings.ffmpeg, frame, dest); post.image = POST_IMAGE; post.imageSource = thumb ? 'thumbnail' : 'quadro'; d.log('📣 post da comunidade: imagem = recorte quadrado da thumbnail'); }
        catch (e) { d.log(`📣 post da comunidade: sem imagem (${(e as Error).message.slice(0, 120)})`); }
      }
    }
    if (!post.image) fs.rmSync(dest, { force: true });
    fs.writeFileSync(path.join(out, POST_JSON), JSON.stringify(post, null, 2));
    d.log(`📣 post da comunidade pronto (${post.text.length} caracteres${post.image ? ', imagem 1080×1080' : ', sem imagem'})`);
    return post;
  } finally {
    clearTimeout(timer);
    d.signal?.removeEventListener('abort', stop);
  }
}
