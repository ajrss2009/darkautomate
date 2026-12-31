/**
 * Referências das histórias com MiniMax H3 ref2v (quadrinho, storyboard, dorama):
 *  - library-refs: gera a imagem de referência ÚNICA de cada personagem/cenário/objeto da bíblia (Flow ou ComfyUI),
 *    grava na biblioteca (vira a capa do item) e copia para o projeto;
 *  - ref2vPictures: escolhe as referências de UMA cena (quem aparece nos planos, o cenário, os objetos e o painel de
 *    composição) e o texto de roupa/idade, para o prompt Full-Reference (h3-ref2v.ts).
 * As referências de personagem são de UMA figura (retrato), nunca a folha de várias vistas — com a folha o H3
 * criava clones do personagem na cena.
 */
import { imageLoraStyle } from '../shared/image-loras';
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Binding, Project, Scene, Settings } from '../shared/types';
import type { ExecContext, ExecResult, Executor } from './engine';
import { saveProject } from './engine';
import { GAME_3D, GAME_3D_STYLE, GAME_3D_PEOPLE, nijiPhotoStyle, portraitStyleOf, NIJI_PHOTO, SEMI_REAL, SEMI_REAL_STYLE, STYLE_WORDS, styleKind, type StyleKind, applyCharacters, charDir, charFile, findByName, generateReferenceImage, getCharacter, isRealAnimal, listCharacters, lookSpecies, referenceFile, syncBibleToLibrary } from './characters';
import { createHash } from 'node:crypto';
import { characterSheet } from './prompts';
import { attachmentPath, characterPhoto } from './attachments';
import { portraitFile } from './cast';
import type { RefPicture } from './h3-ref2v';
import { emptyShot, BODY_WORDS, lifelessNames } from './h3-ref2v';
import { projectPeriod } from '../shared/period-style';
import * as os from 'node:os';
import { spawnSync } from 'node:child_process';
import { resolveBin } from './ffmpeg';
import { sceneGuide3d, guideLayout } from './storyboard-guides';
import { withCinemaLook } from './cinema';

const IMG = /\.(png|jpe?g|webp)$/i;
const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const WARDROBE = /dress|suit|shirt|coat|blouse|skirt|hat|cap|tie|jacket|vest|jeans|apron|gown|sweater|uniform|trousers|pants|cardigan|robe|tuxedo|fur|scarf|glove|boots|shoes|blazer|armor|armour|bandana|goggles|helmet|cape|belt|necklace|earring|choker|pearl|tights|stockings|leggings|heels|sneakers|sandals|socks|hoodie|overalls|kimono|hanfu|cloak|corset|bodysuit|shorts|leotard/i;

/**
 * Roupa da folha de corpo: o figurino da cena ou, sem ele (as folhas saem antes do plano de cenas), as peças de roupa da
 * aparência do personagem. Sem isso a folha saía SEM ROUPA (a aparência sem as peças = só corpo; "tights, heels" sobravam).
 * Função pura.
 */
export function sheetWear(look: string, outfit?: string): string {
  const own = look.split(/,\s*|;\s*/).map((x) => x.trim().replace(/\.$/, '')).filter((x) => x && WARDROBE.test(x.replace(/\bfur\b/gi, ''))).join(', ');
  const w = (outfit ?? '').trim() || own;
  return w ? `, fully clothed, wearing ${w}` : ', fully clothed in everyday clothes';
}

/**
 * DENTRO OU FORA: "mansion entrance" sozinho virava o saguão de entrada (s25 ressuscitei, cenário "Entrada e Exterior").
 * Pelo nome e pela descrição do cenário da cena, diz em texto se é externo ou interno. Função pura.
 */
const OUTSIDE = /\b(exterior|externa?s?|fachada|jardi[mn]s?|quintal|p[áa]tio|rua|avenida|cal[çc]ada|pra[çc]a|parque|floresta|bosque|mata|campo|fazenda|praia|estrada|port[ãa]o|varanda externa|telhado|cemit[ée]rio|outdoors?|outside|garden|yard|street|road|courtyard|facade|forest|woods|beach|field|park|rooftop|graveyard|cemetery|driveway|gates?)\b/i;
const INSIDE = /\b(interior|interna?s?|sala|quarto|cozinha|banheiro|escrit[óo]rio|saguão|hall|corredor|por[ãa]o|s[óo]t[ãa]o|oficina|biblioteca|capela|igreja|loja|indoors?|inside|room|bedroom|kitchen|office|corridor|hallway|basement|attic|workshop|library|chapel|church|shop)\b/i;
export function placeHint(location?: string, look?: string, setting?: string): 'outdoors' | 'indoors' | undefined {
  const name = location ?? '';
  if (OUTSIDE.test(name) && !INSIDE.test(name.replace(/\bentrada\b/gi, ''))) return 'outdoors';
  if (INSIDE.test(name) && !OUTSIDE.test(name)) return 'indoors';
  const txt = `${look ?? ''} ${setting ?? ''}`;
  if (OUTSIDE.test(txt) && !INSIDE.test(txt)) return 'outdoors';
  if (INSIDE.test(txt) && !OUTSIDE.test(txt)) return 'indoors';
  return undefined;
}
/** Texto do lugar da cena para o prompt de vídeo, com "do lado de fora / dentro" explícito quando o cenário diz. */
export function sceneSettingText(p: { characters?: Array<{ name?: string; look?: string; entity?: string }> }, s: { setting?: string; location?: string }): string | undefined {
  const loc = (p.characters ?? []).find((x) => x.entity === 'location' && x.name && s.location && x.name.trim().toLowerCase() === s.location.trim().toLowerCase());
  const where = placeHint(s.location, loc?.look, s.setting);
  const base = (s.setting ?? '').trim().replace(/[.\s]+$/, '');
  if (!where) return s.setting;
  const tag = where === 'outdoors' ? 'Outdoors, outside the building under the open sky, never inside' : 'Indoors, inside the room';
  return base ? `${tag}: ${base}.` : `${tag}.`;
}

/** Estilo visual do projeto em inglês (abre o [Shot 1] e as referências). */
export function storyStyle(p: Pick<Project, 'videoStyle' | 'skill' | 'idea'> & Partial<Pick<Project, 'period' | 'scenes' | 'skillId' | 'routeId' | 'nameCards' | 'cinema'>>, o: { video?: boolean } = {}): string {
  /* vídeo com ACABAMENTO DE CINEMA: luz low-key, luz prática, névoa, contraluz, profundidade (cinema.ts) */
  if (o.video) return withCinemaLook(storyStyle0(p, o), p);
  return storyStyle0(p, o);
}
function storyStyle0(p: Pick<Project, 'videoStyle' | 'skill' | 'idea'> & Partial<Pick<Project, 'period' | 'scenes'>>, o: { video?: boolean } = {}): string {
  /* vídeo do H3: estilo curto do The Boss (o texto de época fica só nos retratos) */
  const per = o.video ? undefined : projectPeriod(p);
  const base = storyStyleBase(p, o);
  /* estilo desenhado/estilizado: da época só o figurino (o "film grain, classic film look" puxava foto) */
  if (per && styleKind(base) !== 'photo') return `${base}, period-accurate hairstyles, clothing and props`;
  return per ? `${base}, ${per.prompt}` : base;
}
function storyStyleBase(p: Pick<Project, 'videoStyle' | 'skill' | 'idea'>, o: { video?: boolean } = {}): string {
  const s = `${p.videoStyle ?? ''} ${p.skill?.id ?? ''}`.toLowerCase();
  /* ESTILO COM LoRA DE IMAGEM (Realistic Snapshot, Noirven): o prompt das imagens segue o dos exemplos da LoRA; no vídeo, sem "selfie" */
  { const ls = imageLoraStyle(s); if (ls) return o.video ? ls.video : ls.image; }
  /* Niji realista: vem antes de "anime" (o pedido costuma citar anime junto) */
  if (SEMI_REAL.test(s) && NIJI_PHOTO.test(s)) return `Cinematic ${nijiPhotoStyle(s)}, consistent character faces, short drama framing, lit like a real film set with practical light sources and natural color (never a stylized fantasy glow)`;
  if (SEMI_REAL.test(s)) return `Cinematic ${SEMI_REAL_STYLE}, consistent character design, not a cartoon, no flat cel shading, no line art`;
  if (/\banime\b|\bmanga\b/.test(s)) return 'Cinematic modern 2D anime style, clean line art, cel shading, consistent character design, never photorealistic';
  if (/cartoon|2d/.test(s)) return 'Cinematic 2D cartoon animation style, bold outlines, flat colors, consistent character design, never photorealistic';
  if (/\b3d\b|\bcgi?\b/.test(s) && GAME_3D.test(s)) return `Cinematic ${GAME_3D_STYLE}`;
  if (/\b3d\b|\bcgi?\b/.test(s)) return 'Cinematic 3D CG animation style, stylized characters, soft global illumination, never photorealistic';
  /* CINEMATOGRÁFICO: lente e luz de set de filmagem; a luz segue o LUGAR (citar janela, abajur ou velas — mesmo com "só em interiores" — levava a cena externa para dentro da casa). O antigo "rich color grading" deixava a luz HDR, saturada e com cara de IA (s25 ressuscitei) */
  return 'Cinematic live-action film still, photorealistic, shot on a cinema camera with prime lenses, soft motivated natural light coming from the location itself, with a soft directional key light, gentle falloff and soft shadows, low contrast, subtle film grain, muted natural color palette, realistic skin texture with fine pores, shallow depth of field: the people in sharp focus and the background melting into soft blur with creamy bokeh; never HDR, never oversaturated, never glossy or airbrushed';
}

const fileHash = (f: string) => createHash('sha1').update(fs.readFileSync(f)).digest('hex');

/** Nome de outro item da biblioteca com a MESMA imagem do retrato deste (ou undefined). */
function duplicateOf(s: Settings, item: ReturnType<typeof getCharacter>): string | undefined {
  const mine = charFile(s, item, item.portrait);
  if (!mine || !fs.existsSync(mine)) return undefined;
  const h = fileHash(mine); const size = fs.statSync(mine).size;
  for (const o of listCharacters(s)) {
    if (o.id === item.id) continue;
    for (const rel of [o.portrait, o.sheet, ...(o.images ?? [])]) {
      const f = charFile(s, o, rel);
      try { if (f && fs.existsSync(f) && fs.statSync(f).size === size && fileHash(f) === h) return o.name; } catch { /* ignora */ }
    }
  }
  return undefined;
}

/** Ferramenta interna library-refs (etapa da rota, escopo projeto). */
/** Parte N: o revisor (harness do projeto) compara a aparência herdada com o roteiro desta parte e corrige o estado do corpo. */
export async function continuityLooks(c: ExecContext): Promise<void> {
  let script = ''; try { script = fs.readFileSync(path.join(c.projectDir, 'script.md'), 'utf8'); } catch { return; }
  const cast = (c.project.characters ?? []).filter((x) => (x.entity ?? 'character') === 'character' && x.look);
  if (!cast.length || !script.trim()) return;
  const prev = c.project.continuationOf!;
  const prompt = `This video is PART ${prev.part ?? 2} of a series; it continues "${prev.name}". The cast looks below were written for the PREVIOUS part. Read the script of THIS part and correct ONLY the body state the story changed since then: a pregnancy that ended (the baby was born — no belly any more), a time skip that changes someone's age, an injury that healed or a new one, a haircut the script states. Never change face, eyes, skin, hair color or clothes; keep every other word of the look.\n\nCAST:\n${cast.map((x) => `- ${x.name}: ${x.look}`).join('\n')}\n\nSCRIPT OF THIS PART:\n${script.slice(0, 14000)}\n\nAnswer ONLY JSON: {"changes":[{"name":"exact name","look":"the full corrected look","why":"short"}]} — [] if nothing changed.`;
  const { askProjectHarnessJson } = await import('./executors');
  const ans = await askProjectHarnessJson(c, prompt, [], c.projectDir);
  let changes: Array<{ name?: string; look?: string; why?: string }> = [];
  try { changes = (JSON.parse(ans.slice(ans.indexOf('{'), ans.lastIndexOf('}') + 1)) as { changes?: typeof changes }).changes ?? []; } catch { if (!ans.trim()) throw new Error('o revisor não respondeu'); }
  for (const ch of changes) {
    const pc = cast.find((x) => norm(x.name) === norm(ch.name ?? ''));
    if (!pc || !ch.look || ch.look.trim().length < 20 || ch.look.trim() === pc.look.trim()) continue;
    c.log(`continuidade do elenco: ${pc.name} — ${(ch.why ?? 'mudou desde a parte anterior').slice(0, 120)}`);
    pc.look = ch.look.trim();
    /* figurinos feitos com o corpo antigo: refeitos com o novo */
    const pf = portraitFile(c.projectDir, pc.name), dir = path.dirname(pf), stem = path.basename(pf, '.png');
    try { for (const f of fs.readdirSync(dir)) if (f.startsWith(stem + '--') && !/--(folha|rosto)/.test(f.slice(stem.length))) fs.renameSync(path.join(dir, f), path.join(dir, f + '.parte-anterior')); } catch { /* sem figurinos */ }
  }
  (c.project as { continuityLooksAt?: number }).continuityLooksAt = Date.now();
  saveProject(c.projectDir, c.project);
}
export async function libraryRefsTool(c: ExecContext, executors: Partial<Record<Binding['type'], Executor>>): Promise<ExecResult> {
  const prm = (c.step.params ?? {}) as Record<string, unknown>;
  const KREA_NIJI = { type: 'comfyui', server: 'local', workflow: NIJI_PHOTO.test(c.project.videoStyle ?? '') ? 'krea2-niji-foto-t2i.json' : 'krea2-niji-t2i.json' } as Binding;
  const baseChain: Binding[] = Array.isArray(prm['imageBindings']) && (prm['imageBindings'] as unknown[]).length
    ? prm['imageBindings'] as Binding[]
    : projectPeriod(c.project)?.imageLora
      ? [{ type: 'comfyui', server: 'local', workflow: 'z-image-turbo-t2i.json' } as Binding, { type: 'flow' } as Binding]
      : [{ type: 'flow' } as Binding, { type: 'comfyui', server: 'local', workflow: 'z-image-turbo-t2i.json' } as Binding];
  /* Niji realista: retratos e figurinos no Krea 2 com a LoRA Niji (V1.safetensors, gatilho nk7style) ANTES de tudo,
     mesmo quando a rota fixa outra lista (o Flow saía foto e travava); os da rota ficam de reserva */
  const niji = SEMI_REAL.test(c.project.videoStyle ?? '');
  /* estilo com LoRA de imagem: retratos, cenários e objetos no Wan2GP com a LoRA (os da rota ficam de reserva) */
  const lst = imageLoraStyle(c.project.videoStyle ?? '');
  if (lst) c.log(`estilo ${lst.id}: retratos, cenários e objetos no Wan2GP com a LoRA ${lst.file} ${lst.trigger ? ` (gatilho ${lst.trigger})` : ''}`);
  const chain: Binding[] = lst ? [{ type: 'wan2gp', template: lst.template } as Binding, ...baseChain] : niji ? [KREA_NIJI, ...baseChain.filter((b) => !/^krea2-niji/.test((b as { workflow?: string }).workflow ?? ''))] : baseChain;
  if (niji) c.log(`estilo ${NIJI_PHOTO.test(c.project.videoStyle ?? '') ? 'Niji realista' : 'Niji semi-realista'}: retratos e figurinos no Krea 2 + LoRA Niji (${(KREA_NIJI as { workflow?: string }).workflow})`);
  const style = storyStyle(c.project);
  { const per = projectPeriod(c.project); if (per) c.log(`estilo de época: ${per.label}${per.imageLora ? ` — retratos no Z-Image com a LoRA ${per.imageLora.file}` : ''}${per.videoLora ? `; vídeo com a LoRA ${per.videoLora.file}` : ''}`); }
  /* a bíblia pode ter mudado desde a última ligação (nomes trocados à mão: ep1 Knockout, 30/12 — VANESSA→LARISSA): liga ANTES de gerar,
     senão os ids antigos (pasta movida) eram pulados em silêncio e a LARISSA ficou sem retrato (a atriz original seguiu nos quadros) */
  try { const n = syncBibleToLibrary(c.settings, c.project, c.projectDir, c.log); if (n.created || n.linked) saveProject(c.projectDir, c.project); } catch (e) { c.log(`biblioteca: ligação antes das referências falhou (${(e as Error).message.slice(0, 140)})`); }
  const ids = (c.project.characters ?? []).map((x) => x.id);
  if (!ids.length) { c.log('referências: a bíblia não tem itens ligados à biblioteca — nada a gerar'); return { files: [] }; }
  /* PARTE NOVA: o elenco vem com a aparência da parte anterior ao pé da letra — a Helena seguia GRÁVIDA no ep2 do Knockout, com o
     filho já nascido (27/12). O revisor lê o roteiro desta parte e corrige só o estado do corpo (gravidez, idade, ferimento);
     os retratos de figurino feitos com o corpo antigo são refeitos */
  if (c.project.continuationOf && !(c.project as { continuityLooksAt?: number }).continuityLooksAt) await continuityLooks(c).catch((e: Error) => { if (c.signal.aborted) throw e; c.log(`continuidade do elenco: revisão falhou (${e.message.slice(0, 140)}) — segue com a aparência da parte anterior`); });
  const files: string[] = [];
  let made = 0;
  for (const id of ids) {
    if (c.signal.aborted) break;
    let item; try { item = getCharacter(c.settings, id); } catch { c.log(`referências: item ${id} não está mais na biblioteca — pulado`); continue; }
    const have = item.portrait ? referenceFile(c.settings, item) : undefined;
    /* retrato deste projeto gerado com a regra antiga (bicho de verdade × personagem): refaz */
    const kindNow = isRealAnimal(item.look) ? 'real-animal' : 'character';
    const stale = have && (item.tags ?? []).includes(c.project.id) && lookSpecies(item.look) !== 'human' && item.portraitKind !== kindNow;
    /* retrato feito em OUTRO estilo visual (ex.: Niji realista × Microdrama realista): gera de novo neste estilo */
    const styleNow = portraitStyleOf(style);
    const otherStyle = !!have && !stale && !!item.portraitStyle && item.portraitStyle !== styleNow;
    if (otherStyle) c.log(`referência de ${item.name}: retrato no estilo ${item.portraitStyle}, o projeto é ${styleNow} — gerando de novo`);
    if (stale) c.log(`referência de ${item.name}: retrato no estilo errado (${item.portraitKind ?? 'antigo'} → ${kindNow}) — gerando de novo`);
    if (have && item.portrait && !stale && !otherStyle) { files.push(have); continue; }
    let ok = false;
    for (const b of chain) {
      if (!executors[b.type]) continue;
      try {
        /* Flow: a conta escolhida no projeto (o projeto interno da referência não tem conta e caía na padrão) */
        item = await generateReferenceImage(c.settings, executors, id, b.type === 'flow' && c.project.flowAccount ? { ...b, account: c.project.flowAccount } as Binding : b, style, c.log, c.project.id, projectPeriod(c.project)?.id ?? 'none');
        /* o Flow às vezes devolve uma mídia antiga do projeto (ex.: o retrato de outro personagem):
           imagem idêntica à de outro item da biblioteca é rejeitada e a próxima opção é tentada */
        const dup = duplicateOf(c.settings, item);
        if (dup) {
          try { fs.rmSync(charFile(c.settings, item, item.portrait) ?? '', { force: true }); } catch { /* ignora */ }
          const j = path.join(charDir(c.settings, id), 'character.json');
          try { const o = JSON.parse(fs.readFileSync(j, 'utf8')); delete o.portrait; if (o.thumb === item.portrait) delete o.thumb; fs.writeFileSync(j, JSON.stringify(o, null, 2)); } catch { /* ignora */ }
          throw new Error(`imagem repetida (igual à de ${dup}) — não é uma referência nova`);
        }
        ok = true; made++;
        c.log(`referência de ${item.name} pronta (${b.type === 'comfyui' ? (b as { workflow?: string }).workflow : b.type}) — capa do item na biblioteca`);
        break;
      } catch (e) {
        if (c.signal.aborted) throw e;
        c.log(`referência de ${item.name} com ${b.type} falhou (${(e as Error).message.slice(0, 140)}) — tentando a próxima opção`);
      }
    }
    const f = referenceFile(c.settings, item);
    if (f) files.push(f);
    else if (!ok) c.log(`⚠ ${item.name} ficou sem referência — o vídeo segue sem ela`);
  }
  /* prompts das imagens de referência (personagens, cenários, objetos) em prompts/referencias.txt na pasta do projeto */
  try {
    const parts = ids.map((id) => { try { const it = getCharacter(c.settings, id); const pf = path.join(charDir(c.settings, id), 'ref-prompt.txt'); return fs.existsSync(pf) ? `===== ${it.name} =====\n${fs.readFileSync(pf, 'utf8').trim()}\n` : ''; } catch { return ''; } }).filter(Boolean);
    if (parts.length) { const d = path.join(c.projectDir, 'prompts'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'referencias.txt'), parts.join('\n')); }
  } catch { /* só registro */ }
  /* copia de novo para o projeto (agora o retrato único vem antes da folha) */
  applyCharacters(c.settings, c.project, c.projectDir, ids);
  for (const pc of c.project.characters ?? []) {
    if ((pc.entity ?? 'character') !== 'character') continue;
    try {
      const f = referenceFile(c.settings, getCharacter(c.settings, pc.id));
      const dst = portraitFile(c.projectDir, pc.name);
      if (f && fs.existsSync(f)) { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(f, dst); }
    } catch { /* item removido */ }
  }
  c.log(`referências: ${made} nova(s), ${files.length} no total (personagens, cenários e objetos)`);
  files.push(...await outfitRefs(c, executors, chain, style));
  if (c.project.faceSheets) files.push(...await faceSheetRefs(c, executors, chain, style));
  return { files };
}

/** Nomes da bíblia que aparecem nos planos da cena (quem fala + quem é citado em MAIÚSCULAS na ação). */
export function castInShots(projectDir: string, scene: Pick<Scene, 'shots' | 'speaker'>): Array<{ name: string; look: string; age?: string }> {
  const sheet = characterSheet(projectDir);
  /* plano vazio (insert do cenário): quem fala ali é voz em off — não entra retrato (senão o H3 põe a pessoa no quadro) */
  const shots = (scene.shots ?? []).filter((s) => !emptyShot(s.action));
  const text = shots.map((s) => `${s.speaker ?? ''} ${s.action ?? ''}`).join(' ');
  const out: Array<{ name: string; look: string; age?: string }> = [];
  for (const ch of sheet) {
    const first = ch.name.split(/\s+/).find((w) => w.length > 2) ?? ch.name;
    const re = new RegExp(`(?<![\\p{L}\\p{N}_])${first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}_])`, 'iu');
    /* idade escrita só na aparência ("22-year-old", "52 anos") também fixa a idade no prompt */
    const age = ch.age ?? /\b(\d{1,3})[- ]year[- ]old\b|\b(\d{1,3}) anos\b/i.exec(ch.look)?.slice(1).find(Boolean);
    if (re.test(text) || shots.some((s) => s.speaker && norm(s.speaker) === norm(ch.name))) out.push(age ? { ...ch, age } : ch);
  }
  return out;
}

export function libPortrait(s: Settings, name: string, p?: Project): string | undefined {
  try {
    /* o item LIGADO ao projeto vence: outro item com o mesmo nome pode ser outra pessoa (outro projeto) */
    const own = (p?.characters ?? []).find((c) => norm(c.name) === norm(name));
    if (own) {
      const it = getCharacter(s, own.id);
      const f = it.portrait ? referenceFile(s, it) : undefined;
      return f && fs.existsSync(f) ? f : undefined;
    }
    const it = findByName(listCharacters(s, 'character'), name, 'character');
    const f = it?.portrait ? referenceFile(s, it) : undefined;
    return f && fs.existsSync(f) ? f : undefined;
  } catch { return undefined; }
}

export function libImage(s: Settings, name: string, entity: 'character' | 'location' | 'prop'): string | undefined {
  try { const it = findByName(listCharacters(s, entity), name, entity); return it ? referenceFile(s, it) : undefined; } catch { return undefined; }
}

function projectEntityImage(p: Project, projectDir: string, name: string, entity: 'location' | 'prop'): string | undefined {
  const pc = (p.characters ?? []).find((x) => x.entity === entity && norm(x.name) === norm(name));
  if (!pc) return undefined;
  const folder = entity === 'location' ? 'locations' : 'props';
  return ['.png', '.jpg', '.jpeg', '.webp'].map((e) => path.join(projectDir, 'assets', 'user', folder, `${pc.id}${e}`)).find((f) => fs.existsSync(f));
}

/** Largura × altura de PNG/JPEG/WebP lendo só o cabeçalho (undefined se não reconhecer). */
export function imageDims(file: string): { w: number; h: number } | undefined {
  try {
    const fd = fs.openSync(file, 'r'); const b = Buffer.alloc(256 * 1024); const n = fs.readSync(fd, b, 0, b.length, 0); fs.closeSync(fd);
    if (b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
    if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
      const t = b.toString('ascii', 12, 16);
      if (t === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
      if (t === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
      if (t === 'VP8L') { const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 }; }
    }
    if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i + 9 < n) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1]!; const len = b.readUInt16BE(i + 2);
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
        i += 2 + len;
      }
    }
  } catch { /* sem dimensões */ }
  return undefined;
}

/**
 * A imagem é uma PÁGINA (várias vinhetas) e não um quadro único? Página de HQ como referência do H3 gerava clones
 * (cada personagem aparece várias vezes na página), flocos brancos (balões) e texto/balões no vídeo.
 * Quadro único = proporção perto da do vídeo (±18%).
 */
export function isComicPage(p: Pick<Project, 'aspect'>, file: string): boolean {
  const d = imageDims(file); if (!d || !d.w || !d.h) return true;
  const [aw, ah] = String(p.aspect ?? '16:9').split(':').map(Number) as [number, number];
  const want = aw && ah ? aw / ah : 16 / 9; const got = d.w / d.h;
  return Math.abs(got - want) / want > 0.18;
}

/**
 * Guia de composição do remix: o quadro do original reduzido a 12 px, ampliado e borrado, com só 25% da cor — ficam a posição
 * e o tamanho de cada pessoa, o enquadramento, o ângulo e as manchas de luz e cor; somem rostos, cor de cabelo/pele e detalhes,
 * que o H3 copiava por cima das folhas de personagem. Sem ffmpeg: nada de quadro (as folhas mandam).
 */
export function guideFrame(s: Pick<Settings, 'ffmpeg'>, frame: string): string | undefined {
  const g = frame.replace(/\.jpg$/i, '.guide.jpg');
  if (!fs.existsSync(g)) {
    try { spawnSync(resolveBin(s.ffmpeg), ['-y', '-v', 'error', '-i', frame, '-vf', 'scale=12:-2:flags=area,scale=480:-2:flags=bicubic,gblur=sigma=18,hue=s=0.25', '-q:v', '4', g], { timeout: 20_000, windowsHide: true }); } catch { /* sem guia */ }
  }
  return fs.existsSync(g) ? g : undefined;
}

/** Guia de composição de quadro de GIBI para vídeo realista: reduzido a 24 px, ampliado e borrado, com metade da cor —
 *  ficam onde cada figura está, o tamanho, o ângulo e as manchas de cor; somem contorno, hachura, chuva desenhada e letras. */
/* BALÕES E BORDA: no guia borrado eles ainda eram manchas brancas e o H3 os redesenhava como balão e moldura de gibi
   (s165, 13/12). Antes de borrar, o papel branco (quase branco e sem cor) vira a cor das redondezas: 1º a média do quadro,
   depois a versão borrada dela. */
const GUIDE_WHITE = "255*gte(min(min(r(X,Y),g(X,Y)),b(X,Y)),190)*lte(max(max(r(X,Y),g(X,Y)),b(X,Y))-min(min(r(X,Y),g(X,Y)),b(X,Y)),45)";
export const COMIC_GUIDE_FC = '[0]scale=96:96:force_original_aspect_ratio=decrease:flags=area,format=gbrp,split=4[a][b][c][d];'
  + `[b]geq=r='${GUIDE_WHITE}':g='${GUIDE_WHITE}':b='${GUIDE_WHITE}',dilation,dilation,split=2[m1][m2];`
  + '[c]scale=1:1:flags=area[avg];[avg][d]scale2ref[fill][dd];[dd]nullsink;[a]split[a1][a2];'
  + '[a1][fill][m1]maskedmerge,gblur=sigma=12[f2];[a2][f2][m2]maskedmerge,'
  + 'scale=24:24:force_original_aspect_ratio=decrease:flags=area,scale=480:480:force_original_aspect_ratio=decrease:flags=bicubic,gblur=sigma=10,hue=s=0.5,format=yuv420p';
export function comicGuide(s: Pick<Settings, 'ffmpeg'>, panel: string): string | undefined {
  const g = panel.replace(/\.(png|jpe?g|webp)$/i, '') + '.comicguide2.jpg';
  if (!fs.existsSync(g)) {
    try { spawnSync(resolveBin(s.ffmpeg), ['-y', '-v', 'error', '-i', panel, '-filter_complex', COMIC_GUIDE_FC, '-q:v', '4', g], { timeout: 20_000, windowsHide: true }); } catch { /* sem guia */ }
  }
  return fs.existsSync(g) ? g : undefined;
}

/**
 * "O CORPO" SEM NOME: "eyes on the chest of the body" não levava retrato nenhum e o H3 inventou uma MULHER no altar
 * (ressuscitei s16, o morto é o ERNE). Procura nas cenas vizinhas quem está morto/deitado imóvel e põe o nome no plano.
 */
export function nameTheBody(p: Pick<Project, 'scenes' | 'characters'>, projectDir: string, scene: Pick<Scene, 'id' | 'shots'>): { name: string; shots: NonNullable<Scene['shots']> } | undefined {
  const shots = scene.shots ?? [];
  if (!shots.some((s) => new RegExp(BODY_WORDS.source, 'i').test(s.action ?? ''))) return undefined;
  const names = [...new Set([...characterSheet(projectDir).map((c) => c.name), ...(p.characters ?? []).filter((c) => !(c as { entity?: string }).entity).map((c) => c.name)].map((n) => n.trim().toUpperCase()).filter(Boolean))];
  if (lifelessNames(shots.map((s) => s.action ?? ''), names).length) return undefined;   // já tem nome
  const list = p.scenes ?? [];
  const k = list.findIndex((x) => x.id === scene.id);
  for (const d of [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6, 6]) {
    const sc = list[k + d];
    if (!sc) continue;
    const hit = lifelessNames([sc.visualIntent ?? '', ...(sc.shots ?? []).map((s) => s.action ?? '')], names)[0];
    if (hit) return { name: hit, shots: shots.map((s) => (s.action ? { ...s, action: s.action.replace(new RegExp(BODY_WORDS.source, 'gi'), `${hit}'s lifeless body`) } : s)) };
  }
  return undefined;
}

/** Cabeça e ombros de um retrato de corpo inteiro (parte de cima, ao centro). */
export function headCrop(s: Pick<Settings, 'ffmpeg'>, projectDir: string, file: string): string | undefined {
  try {
    const st = fs.statSync(file);
    const dir = path.join(projectDir, 'cache', 'ref-rosto'); fs.mkdirSync(dir, { recursive: true });
    const out = path.join(dir, `${path.basename(file).replace(/\.[^.]+$/, '')}-${createHash('sha1').update(`${file}|${st.size}|${st.mtimeMs}`).digest('hex').slice(0, 8)}.png`);
    if (!fs.existsSync(out)) spawnSync(resolveBin(s.ffmpeg), ['-y', '-v', 'error', '-i', file, '-vf', "crop='if(gt(ih,iw*1.2),iw*0.6,iw)':'if(gt(ih,iw*1.2),ih*0.26,ih)':'if(gt(ih,iw*1.2),iw*0.2,0)':0", out], { timeout: 20_000, windowsHide: true });
    return fs.existsSync(out) ? out : undefined;
  } catch { return undefined; }
}

/** O vídeo ORIGINAL do remix mostra PESSOAS (pela análise dos quadros)? Bichos no original (gatos, cães…) → false. */
export function originalHasPeople(projectDir: string): boolean {
  let a = '';
  try { a = fs.readFileSync(path.join(projectDir, 'reference', 'analysis.md'), 'utf8'); } catch { return true; }
  const n = (re: RegExp) => (a.match(re) ?? []).length;
  const people = n(/\b(person|people|man|men|woman|women|boy|girl|child|kid|actor|actress|pessoas?|homens?|mulher(?:es)?|menin[oa]s?|crianças?)\b/gi);
  const animals = n(/\b(cats?|kittens?|dogs?|puppy|puppies|animals?|gat[oa]s?|cachorr[oa]s?|bichos?|coelhos?|rabbits?|birds?|pássaros?)\b/gi);
  return people > animals;
}

/** O pedido troca personagens/cenário do gibi ("troque X por Y", "no lugar de", "substitua")? */
export function comicSwap(p: Pick<Project, 'idea'>): boolean {
  return /\b(troque|trocar|troca|substitua|substituir|substitui|no lugar d[eoa]s?|em vez d[eoa]s?|swap|replace)\b/i.test(p.idea ?? '');
}

/** A história é filmada em live-action (estilo fotográfico, não desenho/anime/cartoon/3D)? */
export function liveActionStory(p: Parameters<typeof storyStyle>[0]): boolean {
  const st = storyStyle(p, { video: true });
  /* "not a painting, not an illustration" (estilo Niji) NÃO é desenho: tira as negações antes de procurar */
  const pos = st.replace(/\b(?:not|never|no|without|nunca|sem|não)\s+(?:an?\s+|any\s+)?[\w-]+/gi, '');
  /* Niji realista (CROWN: 'Cinematic realistic photograph') também é filmagem real */
  return (styleKind(st) === 'photo' || (styleKind(st) === 'niji' && /realistic photo|photograph|live-action/i.test(pos))) && !/\b(comic|drawn|illustrat\w*|ink|cel[- ]shad\w*|watercolou?r|painted|painting|sketch\w*|quadrinho|desenho|aquarela)\b/i.test(pos);
}

/**
 * Filtro que tira a retícula (pontos Ben-Day) de quadrinho impresso, conforme o tamanho da imagem:
 *  - página/quadro escaneado GRANDE (> 700 px): média de área numa redução funde os pontos em cor chapada;
 *  - quadro PEQUENO (≤ 700 px, recorte de página): a retícula já virou pontinhos de 1–2 px — amplia 4× e uma mediana
 *    apaga os pontinhos soltos sem apagar contorno, rosto e texto (mediana mais forte destruía os rostos).
 */
export const DESCREEN_VF = 'scale=400:-2:flags=area,gblur=sigma=1,scale=1120:-2:flags=lanczos,unsharp=5:5:0.7:5:5:0';
export const DESCREEN_SMALL_VF = 'scale=iw*4:-2:flags=bicubic,median=radius=3,scale=1120:-2:flags=lanczos,unsharp=5:5:0.6:5:5:0';
export const descreenFilter = (width?: number): string => (width && width <= 700 ? DESCREEN_SMALL_VF : DESCREEN_VF);

/**
 * Painel de HQ antiga (anos 1950) para o H3: a retícula impressa — milhares de pontinhos — virava LUZES, brilhos e
 * partículas no vídeo. Vai uma cópia sem retícula (cor chapada, contornos preservados). Não dá para resolver pelo
 * prompt: com CFG 1 o H3 desenha o que a frase cita ("sem pontos de luz" gerava pontos de luz).
 */
export function descreenPanel(s: Pick<Settings, 'ffmpeg'>, file: string): string {
  /* ".descreen2": o filtro mudou (quadro pequeno) — cópias antigas não servem */
  const out = file.replace(/\.[^.\\/]+$/, '') + '.descreen2.jpg';
  try {
    const fresh = fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(file).mtimeMs;
    if (!fresh) spawnSync(resolveBin(s.ffmpeg), ['-y', '-v', 'error', '-i', file, '-vf', descreenFilter(imageDims(file)?.w), '-q:v', '3', out], { timeout: 30_000, windowsHide: true });
  } catch { /* sem ffmpeg: vai o original */ }
  return fs.existsSync(out) ? out : file;
}

/**
 * Quadros de uma página de HQ pelas calhas (faixas só de papel entre os quadros), em ordem de leitura: linhas de cima
 * para baixo, quadros da esquerda para a direita. Recortes estreitos/baixos (legenda solta na calha) são descartados.
 * Frações da página (0–1). Uma imagem que já é um quadro só (nenhuma calha) volta com 1 quadro.
 */
export function comicPanels(s: Pick<Settings, 'ffmpeg'>, page: string): Array<{ x: number; y: number; w: number; h: number }> {
  const W = 300;
  const d = imageDims(page); if (!d?.w || !d.h) return [];
  const H = Math.max(2, Math.round((d.h * W) / d.w / 2) * 2);
  let px: Buffer;
  try {
    const r = spawnSync(resolveBin(s.ffmpeg), ['-v', 'error', '-i', page, '-vf', `scale=${W}:${H}:flags=area,format=gray`, '-frames:v', '1', '-f', 'rawvideo', '-'], { timeout: 20_000, windowsHide: true, maxBuffer: 16 << 20 });
    px = r.stdout as Buffer;
  } catch { return []; }
  if (!px || px.length < W * H) return [];
  /* tinta = contorno preto dos quadros, texto e traço; papel amarelado, balão branco e retícula colorida são claros/médios.
     Calha = fileira/coluna quase sem tinta; toda fileira que atravessa um quadro cruza os contornos laterais dele. */
  const ink = (x: number, y: number) => px[y * W + x]! < 100;
  const runs = (n: number, empty: (i: number) => boolean, minLen: number) => {
    const out: Array<[number, number]> = []; let st = -1;
    for (let i = 0; i <= n; i++) {
      const c = i < n && !empty(i);
      if (c && st < 0) st = i;
      if (!c && st >= 0) { if (i - st >= minLen) out.push([st, i]); st = -1; }
    }
    return out;
  };
  /* 1º: CALHAS DA COR DO PAPEL (HQ sem contorno nos quadros, ex.: Manara — o desenho termina direto no branco):
     papel = mediana da margem da página; calha = fileira/coluna quase toda dessa cor */
  const byPaper: Array<{ x: number; y: number; w: number; h: number }> = [];
  {
    const edge: number[] = [];
    const mx = Math.max(1, Math.round(W * 0.015)), my = Math.max(1, Math.round(H * 0.015));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x < mx || x >= W - mx || y < my || y >= H - my) edge.push(px[y * W + x]!);
    edge.sort((p, q) => p - q);
    const paper = edge[edge.length >> 1] ?? 255;
    if (paper > 150) {
      const blank = (x: number, y: number) => Math.abs(px[y * W + x]! - paper) <= 22;
      const rowBlank = (y: number) => { let k = 0; for (let x = 0; x < W; x++) if (!blank(x, y)) k++; return k <= W * 0.02; };
      for (const [y0, y1] of runs(H, rowBlank, Math.round(H * 0.08))) {
        const colBlank = (x: number) => { let k = 0; for (let y = y0; y < y1; y++) if (!blank(x, y)) k++; return k <= (y1 - y0) * 0.03; };
        for (const [x0, x1] of runs(W, colBlank, Math.round(W * 0.12))) byPaper.push({ x: x0 / W, y: y0 / H, w: (x1 - x0) / W, h: (y1 - y0) / H });
      }
    }
  }
  /* 2º: BORDAS PRETAS (contorno dos quadros sobre papel amarelado/retícula). Vale o método que achar MAIS quadros: calha de
     papel numa página com contorno junta fileiras inteiras (004 de "Uma página de Teste": 2 em vez de 6); borda preta numa
     página sem contorno (Manara) corta o desenho no meio e perde quadros (015: 5 em vez de 6) */
  const rowFull = (y: number) => { let k = 0; for (let x = 0; x < W; x++) if (ink(x, y)) k++; return k <= W * 0.01; };
  const panels: Array<{ x: number; y: number; w: number; h: number }> = [];
  for (const [y0, y1] of runs(H, rowFull, Math.round(H * 0.1))) {
    const colFull = (x: number) => { let k = 0; for (let y = y0; y < y1; y++) if (ink(x, y)) k++; return k <= (y1 - y0) * 0.01; };
    const colInk = (x: number) => { let k = 0; for (let y = y0; y < y1; y++) if (ink(x, y)) k++; return k / (y1 - y0); };
    for (const [x0, x1] of runs(W, colFull, Math.round(W * 0.22))) {
      /* balão que atravessa a calha une dois quadros: calha = coluna clara entre duas bordas verticais (colunas quase todas tinta) */
      const cut: number[] = [x0];
      if (x1 - x0 > W * 0.6) {
        let best = -1, bestInk = 0.15;
        for (let x = x0 + Math.round(W * 0.25); x < x1 - Math.round(W * 0.25); x++) {
          const c = colInk(x); if (c >= bestInk) continue;
          let l = false, r = false;
          for (let k = 1; k <= 6; k++) { if (colInk(x - k) > 0.6) l = true; if (colInk(x + k) > 0.6) r = true; }
          if (l && r) { best = x; bestInk = c; }
        }
        if (best > 0) cut.push(best);
      }
      cut.push(x1);
      for (let i = 0; i + 1 < cut.length; i++) panels.push({ x: cut[i]! / W, y: y0 / H, w: (cut[i + 1]! - cut[i]!) / W, h: (y1 - y0) / H });
    }
  }
  return byPaper.length >= panels.length ? byPaper : panels;
}

/**
 * Só o quadro da cena, recortado da página inteira da HQ. A página inteira (várias vinhetas, balões, papel amarelado)
 * fazia o H3 encher a parede de pontos de luz MESMO sem retícula (Uma página de Teste, s07, 10/12: com a página → flocos;
 * sem ela → limpo). Sem número de quadro ou sem calhas legíveis: a imagem vai como está.
 */
export function panelCrop(s: Pick<Settings, 'ffmpeg'>, page: string, note?: string): string {
  const n = Number(/(\d+)/.exec(note ?? '')?.[1]);
  if (!(n >= 1)) return page;
  const out = page.replace(/\.[^.\\/]+$/, '') + `.panel${n}.png`;
  try {
    if (fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(page).mtimeMs) return out;
    const ps = comicPanels(s, page);
    const b = ps.length >= 2 ? ps[n - 1] : undefined;
    if (!b) return page;
    const m = 0.004;
    const x = Math.max(0, b.x - m), y = Math.max(0, b.y - m), w = Math.min(1 - x, b.w + 2 * m), h = Math.min(1 - y, b.h + 2 * m);
    spawnSync(resolveBin(s.ffmpeg), ['-y', '-v', 'error', '-i', page, '-vf', `crop=trunc(iw*${w.toFixed(4)}):trunc(ih*${h.toFixed(4)}):trunc(iw*${x.toFixed(4)}):trunc(ih*${y.toFixed(4)})`, out], { timeout: 20_000, windowsHide: true });
  } catch { /* vai a página */ }
  return fs.existsSync(out) ? out : page;
}

/** Painel de composição: arquivo anexado citado na cena (página da HQ / quadro do storyboard). */
/** REMIX: o quadro NÍTIDO do plano do original desta cena (reference/targets/pNNN.jpg), para o storyboard do original. */
export function originalShotFrame(p: Project, projectDir: string, scene: Pick<Scene, 'id'>): string | undefined {
  if (!/remix/i.test(p.skillId ?? '') || !p.refVideo?.file) return undefined;
  const i = p.scenes.findIndex((s) => s.id === scene.id);
  if (i < 0) return undefined;
  const f = path.join(path.resolve(projectDir, path.dirname(p.refVideo.file)), 'targets', `p${String(i + 1).padStart(3, '0')}.jpg`);
  return fs.existsSync(f) ? f : undefined;
}
function panelFile(p: Project, projectDir: string, scene: Pick<Scene, 'panel' | 'userMedia'> & { id?: string }): string | undefined {
  const want = (scene.panel ?? scene.userMedia ?? '').trim();
  /* REMIX: o quadro do plano correspondente do vídeo original (reference/targets/pNNN.jpg) guia a composição da cena */
  if (!want && /remix/i.test(p.skillId ?? '') && p.refVideo?.file && scene.id) {
    const i = p.scenes.findIndex((s) => s.id === scene.id);
    const f = i >= 0 ? path.join(path.dirname(p.refVideo.file), 'targets', `p${String(i + 1).padStart(3, '0')}.jpg`) : '';
    if (f && fs.existsSync(f)) return f;
  }
  if (!want) return undefined;
  const a = (p.attachments ?? []).find((x) => x.kind === 'image' && (x.file === want || path.basename(x.file) === path.basename(want)));
  const f = a ? attachmentPath(projectDir, a) : path.isAbsolute(want) ? want : path.join(projectDir, 'assets', 'user', want);
  return f && fs.existsSync(f) && IMG.test(f) ? f : undefined;
}

/** Semente fixa: o projeto (seed) vence; histórias usam defaults.storySeed (padrão 1916624739); o resto, 0 (aleatória). */
export const STORY_SEED = 1916624739;
export function isStoryProject(p: Pick<Project, 'skill' | 'skillId' | 'routeId' | 'route'>): boolean {
  return /quadrinho|hist[oó]ria|novel|drama|dorama|story|comic|storyboard/i.test(`${p.skillId ?? p.skill?.id ?? ''} ${p.routeId ?? p.route?.id ?? ''}`);
}
export function projectSeed(p: Project, s: Settings): number {
  const own = Number((p as { seed?: number }).seed);
  if (Number.isFinite(own) && own > 0) return own % 2147483647;
  if (!isStoryProject(p)) return 0;
  const d = Number(s.defaults?.storySeed);
  return (Number.isFinite(d) && d > 0 ? d : STORY_SEED) % 2147483647;
}

/**
 * Placar da fala gerada no clipe × roteiro (0–1). Tolerante a números por extenso, siglas, "pro/para" e palavras com
 * 1–2 letras trocadas; reprova fala muda, palavras faltando, fala a mais e fim cortado (última palavra de 3+ letras).
 */
export function speechScore(heard: string, expected: string): { score: number; why: string } {
  const U = ['zero', 'um', 'dois', 'tres', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
  const D = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
  const C = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
  const num = (t: string) => t.replace(/\b\d{1,3}\b/g, (d) => { const x = +d; if (x === 100) return 'cem'; const c = Math.floor(x / 100), r = x % 100; const rr = r < 20 ? (r || !c ? U[r]! : '') : D[Math.floor(r / 10)]! + (r % 10 ? ` e ${U[r % 10]}` : ''); return [c ? C[c] : '', rr].filter(Boolean).join(' e '); });
  const SYN: Record<string, string> = { pro: 'para', pra: 'para', pros: 'para', pras: 'para', ta: 'esta', to: 'estou', ce: 'voce', vc: 'voce', num: 'em', numa: 'em', no: 'em', na: 'em' };
  const n = (t: string) => num(String(t ?? '')).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\b([a-z])\.(?=[a-z]\.?)/g, '$1').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean).map((w) => SYN[w] ?? w);
  const lev = (a: string, b: string) => { const d = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let p = d[0]!; d[0] = i; for (let j = 1; j <= b.length; j++) { const q = d[j]!; d[j] = Math.min(d[j]! + 1, d[j - 1]! + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } } return d[b.length]!; };
  const near = (a: string, b: string) => a === b || (a.length > 3 && b.length > 3 && (a.startsWith(b.slice(0, 4)) || b.startsWith(a.slice(0, 4)))) || (a.length > 4 && b.length > 4 && lev(a, b) <= Math.max(1, Math.floor(Math.min(a.length, b.length) / 4)));
  const exp = n(expected), got = n(heard);
  if (!exp.length) return { score: 1, why: '' };
  if (!got.length) return { score: 0, why: 'clipe mudo' };
  const bag = new Map<string, number>(); for (const w of got) bag.set(w, (bag.get(w) ?? 0) + 1);
  let hit = 0, lastOk = false, lastIdx = exp.length - 1;
  while (lastIdx > 0 && exp[lastIdx]!.length < 3) lastIdx--;
  exp.forEach((w, i) => {
    let ok = false;
    if (bag.get(w)) { bag.set(w, bag.get(w)! - 1); ok = true; }
    else { const k = [...bag.keys()].find((g) => bag.get(g)! > 0 && near(w, g)); if (k) { bag.set(k, bag.get(k)! - 1); ok = true; } }
    if (ok) hit++;
    if (i === lastIdx) lastOk = ok;
  });
  const cover = hit / exp.length;
  const extra = Math.max(0, got.length / exp.length - 1.2);
  let score = Math.max(0, cover - extra * 0.6);
  if (!lastOk && exp.length >= 3) score = Math.min(0.7, score);
  const why = !lastOk && exp.length >= 3 ? `fim da fala cortado (${Math.round(cover * 100)}% da fala)` : cover < 0.8 ? `faltaram palavras (${Math.round(cover * 100)}% da fala)` : extra > 0 ? `falou a mais (${got.length} palavras para ${exp.length})` : '';
  return { score, why };
}

/**
 * Clone (troca de personagem): QUEM ENTRA no vídeo, em ordem de prioridade —
 * 1) imagem anexada pelo usuário como personagem; 2) personagem do projeto (escolhido da biblioteca ou criado pela bíblia),
 * pelo retrato do projeto/biblioteca ou pela folha. undefined = nenhum.
 */
export function cloneCharacterRef(s: Settings, p: Project, projectDir: string): { file: string; name: string; look: string; from: string } | undefined {
  const pcs = (p.characters ?? []).filter((c) => (c.entity ?? 'character') === 'character');
  const ua = (p.attachments ?? []).find((a) => a.use === 'character' && a.kind === 'image' && !/[\\/]/.test(a.file) && !/\(biblioteca\)/i.test(a.note ?? '') && fs.existsSync(attachmentPath(projectDir, a)));
  if (ua) {
    const pc = ua.character ? pcs.find((c) => norm(c.name) === norm(ua.character!)) : pcs[0];
    return { file: attachmentPath(projectDir, ua), name: ua.character || pc?.name || 'the new character', look: pc?.look ?? ua.note ?? '', from: `imagem enviada (${ua.file})` };
  }
  for (const pc of pcs) {
    const f = [portraitFile(projectDir, pc.name)].find((x) => fs.existsSync(x)) ?? libPortrait(s, pc.name, p) ?? characterPhoto(p, projectDir, pc.name) ?? libImage(s, pc.name, 'character');
    if (f && fs.existsSync(f)) return { file: f, name: pc.name, look: pc.look, from: `biblioteca/projeto (${pc.name})` };
  }
  return undefined;
}

export interface Ref2vRefs { pictures: RefPicture[]; files: string[]; wardrobe: string; ages: Array<{ name: string; age: string }>; identities: Array<{ name: string; look: string }> }

/** Referências de UMA cena, na ordem: personagens em quadro, cenário, objetos e o painel de composição (máx. 9). */
/** skill "Remix pela descrição": quadros e vídeo gerados pela descrição das cenas, sem imagens do vídeo original */
/** remix de microdrama com quadros PELA DESCRIÇÃO (padrão; frameControl "depth"/"pose" volta ao ControlNet): o guia desfocado do
 *  original também não vai ao vídeo — ele trazia os corpos do original (ombro na borda + pessoa inteira = duplo). Função pura. */
export function microdramaDescribes(p: { skillId?: string; routeId?: string; route?: { steps?: Array<{ id: string; params?: Record<string, unknown> }> } }): boolean {
  if (!/remix-microdrama/.test(`${p.skillId ?? ""} ${p.routeId ?? ""}`)) return false;
  const fc = p.route?.steps?.find((st) => st.id === "storyboard_frames")?.params?.["frameControl"];
  return fc === undefined || fc === "describe";
}
export function remixByDescription(p: Pick<Project, 'skillId' | 'routeId'> & { skill?: { id?: string }; route?: { id?: string } }): boolean {
  return /remix-descricao/.test(`${p.skillId ?? p.skill?.id ?? ''} ${p.routeId ?? p.route?.id ?? ''}`);
}

export function ref2vPictures(s: Settings, p: Project, projectDir: string, scene: Scene, opts: { direct?: boolean; noSet?: boolean; storyboard?: boolean } = {}): Ref2vRefs {
  const pictures: RefPicture[] = []; const files: string[] = [];
  const cast = castInShots(projectDir, scene).slice(0, 4);
  for (const ch of cast) {
    if (opts.direct) {
      /* referência DIRETA (rota sem gerador de imagem): a folha/foto que o usuário anexou vai como está para o H3 */
      /* só o que o USUÁRIO anexou: cópias que o app traz da biblioteca (characters/…, nota "(biblioteca)") podem ser imagens geradas */
      const ua = (p.attachments ?? []).find((a) => a.use === 'character' && a.kind === 'image' && a.character && norm(a.character) === norm(ch.name) && !/[\\/]/.test(a.file) && !/\(biblioteca\)/i.test(a.note ?? ''));
      const f = ua ? attachmentPath(projectDir, ua) : undefined;
      if (!f || !fs.existsSync(f)) continue;
      pictures.push({ role: 'character', name: ch.name, retention: 'fully_preserved', note: 'face, body, skin or fur, outfit and colors; this single figure appears only once in the video, never duplicated' });
      files.push(f);
      continue;
    }
    /* figurino da cena: retrato da MESMA pessoa com a roupa desta cena (gerado na etapa de referências) */
    const outfit = projectSceneOutfit(p, scene, ch.name);
    /* ROSTO EM CLOSE + CORPO 3/4: o rosto vem só do close (o mesmo em todas as roupas); a folha dá corpo, roupa e cabelo (rosto borrado).
       Cabe no limite de 9 do H3 deixando lugar para cenário e painel e 1 imagem para cada personagem que falta */
    if (p.faceSheets) {
      /* da folha vai UMA vista só (as duas juntas viravam 2 pessoas no H3 — teste Manara s09): costas se o personagem
         aparece de costas nos planos da cena, senão 3/4 de frente */
      const fromBack = (scene.shots ?? []).filter((x) => !x.speaker || norm(x.speaker) === norm(ch.name) || (x.action ?? '').toUpperCase().includes(ch.name.toUpperCase()))
        .some((x) => /from behind|from the back|back (?:view|to (?:the )?camera)|seen from the back|de costas/i.test(`${x.framing ?? ''} ${x.action ?? ''}`));
      const face = faceFile(projectDir, ch.name), sheet = sheetView(s, sheetFile(projectDir, ch.name, outfit), fromBack ? 'back' : 'front');
      const left = cast.length - cast.indexOf(ch) - 1;
      if (fs.existsSync(face) && fs.existsSync(sheet) && files.length + 2 + left + 2 <= 9) {
        pictures.push({ role: 'character', name: ch.name, retention: 'fully_preserved', note: `FACE close-up of ${ch.name}: the only source of ${ch.name}'s face, eyes, skin and age` });
        files.push(face);
        pictures.push({ role: 'character', name: ch.name, retention: 'fully_preserved', note: `body, outfit, colors and hairstyle of ${ch.name}, ${fromBack ? 'seen from behind at three-quarter' : 'three-quarter front view'}; the face here is blurred on purpose, take the face only from the close-up; ${ch.name} appears only once in the video, never duplicated` });
        files.push(sheet);
        continue;
      }
    }
    const of = outfit ? outfitFile(projectDir, ch.name, outfit) : undefined;
    if (of && fs.existsSync(of)) {
      pictures.push({ role: 'character', name: ch.name, retention: 'fully_preserved', note: 'face, head, body and the outfit of this scene; this single figure appears only once in the video, never duplicated' });
      files.push(of);
      continue;
    }
    /* retrato ÚNICO primeiro (gerado pela etapa de referências); a foto anexada pode ser uma folha de várias vistas (clones) */
    const f = [portraitFile(projectDir, ch.name)].find((x) => fs.existsSync(x)) ?? libPortrait(s, ch.name, p) ?? characterPhoto(p, projectDir, ch.name) ?? libImage(s, ch.name, 'character');
    if (!f || !fs.existsSync(f)) continue;
    pictures.push({ role: 'character', name: ch.name, retention: 'fully_preserved', note: 'face, head, skin or fur, body and outfit; this single figure appears only once in the video, never duplicated' });
    files.push(f);
  }
  /* direto: cenário e objetos só pelo texto + quadro do storyboard (nenhuma imagem gerada entra) */
  /* cenário cuja imagem gerou partículas no H3 (revisão visual): só por texto */
  if (scene.location && !opts.direct && !opts.noSet && !(p.h3NoImageLocations ?? []).some((x) => norm(x) === norm(scene.location!))) {
    const f = projectEntityImage(p, projectDir, scene.location, 'location') ?? libImage(s, scene.location, 'location');
    if (f) { pictures.push({ role: 'location', name: scene.location, retention: 'attribute_transfer' }); files.push(f); }
  }
  for (const pr of opts.direct || opts.noSet ? [] : (scene.props ?? []).slice(0, 2)) {
    const f = projectEntityImage(p, projectDir, pr, 'prop') ?? libImage(s, pr, 'prop');
    if (f) { pictures.push({ role: 'prop', name: pr, retention: 'attribute_transfer' }); files.push(f); }
  }
  /* cena DIRIGIDA pelo usuário (useOriginal: false): o plano do original não entra (nem guia, nem storyboard) — ex.: o mercador virou orc e os planos mudam a cada 1–1,5 s */
  let pf = scene.useOriginal === false ? undefined : panelFile(p, projectDir, scene);
  /* quadro do ORIGINAL com pessoas + elenco de OUTRA espécie (gatos…): o H3 copiava mão/corpo humano e colava a cabeça do bicho — sem ele */
  /* …mas se o ORIGINAL já é de bichos (gatos → gatos), o quadro dele fica: é o que dá o MESMO enquadramento (gatos-sapecas, 14/12) */
  /* STORYBOARD (Qwen troca o personagem no quadro e o H3 começa nele): o quadro fica — o lobisomem vira o KAELOR no próprio quadro (moeda s002) */
  if (pf && !opts.storyboard && /[\\/]targets[\\/]p\d+\.jpg$/i.test(pf) && cast.some((ch) => isRealAnimal(ch.look) || lookSpecies(ch.look) !== 'human') && originalHasPeople(projectDir)) pf = undefined;
  /* página inteira da HQ (várias vinhetas, balões): só guia o roteiro/plano — no vídeo virava clones, flocos e balões */
  /* página da HQ como guia de composição VOLTA: no The Boss (05/12) ela ia junto e o resultado ficou bom */
  /* quadro do ORIGINAL nítido: com 3 pessoas o H3 copiou os ROSTOS das atrizes do original em vez das folhas do elenco
     (test-remix-3, s01). Vai um GUIA DESFOCADO: posições, distância, ângulo, luz e cor — sem rosto nenhum. */
  const isOrig = !!pf && /[\\/]targets[\\/]p\d+\.jpg$/i.test(pf);
  /* REMIX PELA DESCRIÇÃO: nenhuma imagem do vídeo original vai ao gerador (nem guia desfocado) — o quadro sai do texto da cena */
  if (isOrig && (remixByDescription(p) || microdramaDescribes(p))) pf = undefined;
  if (pf && isOrig) pf = guideFrame(s, pf);
  else if (pf) pf = descreenPanel(s, panelCrop(s, pf, scene.panelNote));
  /* quadro de GIBI num vídeo REALISTA: nítido, o H3 copiava os traços — chuva em riscos, balões, árvore e gente desenhada
     coladas na cena (Quatro Dedos, s160–s164). Vai um GUIA DESFOCADO como no remix: posição, tamanho, ângulo e cor de cada figura. */
  /* algum plano vazio (insert/abertura): o quadro do storyboard vale para um plano só e puxava o clipe inteiro para ele (niji s05) */
  if (pf && (scene.shots ?? []).length && (scene.shots ?? []).some((x) => emptyShot(x.action))) pf = undefined;
  /* MORTO EM CENA: a figura em pé do quadrinho virava o morto em pé (ressuscitei s16, 4 tentativas) — sem quadro */
  if (pf && lifelessNames((scene.shots ?? []).map((x) => x.action ?? ''), cast.map((c) => c.name.trim().toUpperCase())).length) pf = undefined;
  let comic = false;
  /* GIBI COM TROCA DE ELENCO/CENÁRIO ("troque CONAN por MARLOCK…"): nítido, o quadro levava o rosto, o corpo e o lugar do original —
     vai o mesmo guia desfocado, em qualquer estilo (desenhado também) */
  const swap = comicSwap(p);
  let swapGuide = false;
  if (pf && !isOrig && liveActionStory(p)) { const g = comicGuide(s, pf); if (g) { pf = g; comic = true; } }
  else if (pf && !isOrig && swap) { const g = comicGuide(s, pf); if (g) { pf = g; swapGuide = true; } }
  /* GUIA 3D do editor de storyboard (o diretor montou câmera e posições): vence o painel/quadro do original */
  const g3d = sceneGuide3d(projectDir, scene.id);
  if (g3d && files.length < 9) { pictures.push({ role: 'panel', name: '3D blocking guide', retention: 'weak_reference', note: '3d-guide', layout: guideLayout(projectDir, scene.id!) }); files.push(g3d); pf = undefined; }
  if (pf && files.length < 9) { pictures.push({ role: 'panel', name: scene.panelNote ?? 'panel', retention: isOrig || comic || swapGuide ? 'weak_reference' : 'partially_preserved', ...(isOrig ? { note: 'original-frame' } : comic ? { note: 'comic-guide' } : swapGuide ? { note: 'comic-swap' } : {}) }); files.push(pf); }
  const wardrobe = cast.map((ch) => {
    const sw = projectSceneOutfit(p, scene, ch.name);
    if (sw) return `${ch.name} wears ${sw.replace(/\.$/, '')}`;
    const w = ch.look.split(/,\s*|;\s*/).filter((x) => WARDROBE.test(x)).map((x) => x.trim().replace(/\.$/, '').replace(/^(?:is\s+)?(?:wearing|wears|dressed in)\s+/i, ''));
    return w.length ? `${ch.name} wears ${w.join(', ')}` : '';
  }).filter(Boolean).join('; ');
  const ages = cast.filter((ch) => ch.age).map((ch) => ({ name: ch.name, age: String(ch.age) }));
  /* identidade (espécie, rosto, pele/pelagem) — sem ela o H3 trocava um gato antropomórfico por um homem */
  const identities = cast.map((ch) => ({ name: ch.name, look: ch.look.split(/,\s*|;\s*/).filter((x) => x.trim() && !WARDROBE.test(x) || /\bfur\b/i.test(x)).slice(0, 4).join(', ').replace(/\.$/, '') })).filter((x) => x.look);
  /* MORTO EM CENA: o retrato de corpo inteiro EM PÉ fazia o H3 pôr um ERNE em pé ao lado do corpo. Dele vai só o ROSTO
     (cabeça e ombros) — sem foto nenhuma o corpo perdia a identidade (ressuscitei s16 v7: ERNE moreno). A roupa vem do texto. */
  const deadNow = lifelessNames((scene.shots ?? []).map((x) => x.action ?? ''), cast.map((c) => c.name.trim().toUpperCase()));
  pictures.forEach((pic, i) => {
    if (pic.role !== 'character' || !deadNow.includes(pic.name.trim().toUpperCase()) || !files[i]) return;
    const head = headCrop(s, projectDir, files[i]!);
    if (head) { files[i] = head; pictures[i] = { ...pic, note: 'face' }; }
  });
  /* e vai por ÚLTIMO: a Picture 1 é a que o H3 mais põe em cena (em pé) */
  for (const n of deadNow) {
    const k = pictures.findIndex((x) => x.role === 'character' && x.name.trim().toUpperCase() === n);
    if (k >= 0) { pictures.push(pictures.splice(k, 1)[0]!); files.push(files.splice(k, 1)[0]!); }
  }
  return { pictures, files, wardrobe, ages, identities };
}

/**
 * Áudio de referência de voz (OPCIONAL) do falante — só o que o usuário indicou: anexo de áudio do projeto marcado
 * com o personagem → VOZ DO ITEM DA BIBLIOTECA (voice.refAudio). O elenco do projeto (cast) NÃO entra: ele recebe
 * vozes padrão automáticas (TTS de narração) que não são a voz do personagem — com elas o H3 copiava a voz errada.
 * Caminho absoluto ou relativo à pasta do item. Sem áudio: undefined (voz descrita no texto).
 */
export function voiceRefFile(s: Settings, p: Project, name: string, projectDir?: string): string | undefined {
  const ok = (f?: string, base?: string) => { if (!f?.trim()) return undefined; const abs = path.isAbsolute(f) ? f : base ? path.join(base, f) : f; return fs.existsSync(abs) ? abs : undefined; };
  const att = projectDir ? (p.attachments ?? []).find((x) => x.kind === 'audio' && x.use === 'character' && x.character && norm(x.character) === norm(name)) : undefined;
  if (att && projectDir) { const f = ok(attachmentPath(projectDir, att)); if (f) return f; }
  const pc = (p.characters ?? []).find((c) => norm(c.name) === norm(name));
  /* biblioteca: o item ligado ao projeto; senão o item com o mesmo nome */
  try {
    const it = pc ? getCharacter(s, pc.id) : findByName(listCharacters(s, 'character'), name, 'character');
    const d = it ? ok(it.voice?.refAudio, charDir(s, it.id)) : undefined;
    if (d) return d;
  } catch { /* item removido */ }
  return ok(pc?.voice?.refAudio);
}

/* ───────── guarda-roupa: um retrato por figurino ───────── */
/** Figurino da cena para o personagem (chave do plano pelo nome completo ou primeiro nome, sem acento). */
export function sceneOutfit(scene: Pick<Scene, 'wardrobe'>, name: string): string | undefined {
  const w = scene.wardrobe; if (!w) return undefined;
  const first = norm(name).split(' ')[0] ?? '';
  const hit = Object.entries(w).find(([k]) => norm(k) === norm(name)) ?? Object.entries(w).find(([k]) => { const nk = norm(k); return !!first && (nk === first || nk.split(' ')[0] === first); });
  const v = hit?.[1]?.trim();
  return v ? v : undefined;
}
const outfitKey = (outfit: string) => createHash('sha1').update(norm(outfit)).digest('hex').slice(0, 10);
/** Retrato do personagem com o figurino (assets/characters/<nome>--<hash do figurino>.png). */
export function outfitFile(projectDir: string, name: string, outfit: string): string {
  return portraitFile(projectDir, name).replace(/\.png$/i, `--${outfitKey(outfit)}.png`);
}

/**
 * A MESMA roupa escrita com outras palavras ("cream felt hat, off-white linen shirt" × "wide-brimmed cream felt hat,
 * open-collared off-white linen shirt, faded blue jeans"): a descrição menor quase toda contida na maior, ou a maioria das
 * palavras em comum. O plano nem sempre repete o texto igual e cada variação virava um retrato novo (Manara: 14 para 3). Função pura.
 */
export function sameOutfit(a: string, b: string): boolean {
  const words = (x: string) => new Set(norm(x).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !/^(and|with|the|her|his|its|wears|wearing)$/.test(w)));
  const A = words(a), B = words(b);
  if (!A.size || !B.size) return norm(a) === norm(b);
  /* PEÇA QUE MUDA O VISUAL (máscara, véu, capacete, óculos, luvas, avental, curativo) só numa das duas: é OUTRO figurino. Antes o
     "vestido azul + máscara e luvas" da oficina de velas contava como o vestido azul (75% das palavras) e, por ser a
     descrição maior, a máscara ia para TODAS as cenas com o vestido (ressuscitei parte 2, s04/s05/s09/s11). */
  const KEY = /^(masks?|masked|veils?|veiled|helmets?|goggles|glasses|sunglasses|spectacles|eyepatch|blindfold(?:ed)?|respirator|visor|balaclava|niqab|burqa|gloves?|gloved|apron|bandages?|bandaged)$/;
  const keys = (x: Set<string>) => [...x].filter((w) => KEY.test(w)).sort().join(' ');
  if (keys(A) !== keys(B)) return false;
  let inter = 0; for (const w of A) if (B.has(w)) inter++;
  return inter / Math.min(A.size, B.size) >= 0.75 || inter / (A.size + B.size - inter) >= 0.5;
}

/** Todos os figurinos do projeto: personagem → figurinos distintos (descrição mais completa de cada grupo, na ordem em que aparecem). */
export function projectOutfits(p: Pick<Project, 'scenes' | 'characters'>): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const names = (p.characters ?? []).filter((c) => (c.entity ?? 'character') === 'character').map((c) => c.name);
  for (const s of p.scenes ?? []) for (const n of names) {
    const o = sceneOutfit(s, n); if (!o) continue;
    const list = out.get(n) ?? [];
    const i = list.findIndex((x) => sameOutfit(x, o));
    if (i < 0) list.push(o); else if (o.length > list[i]!.length) list[i] = o;
    out.set(n, list);
  }
  return out;
}

/** Figurino desta cena já unificado com as variações do projeto (o mesmo retrato para a mesma roupa). */
export function projectSceneOutfit(p: Pick<Project, 'scenes' | 'characters'>, scene: Pick<Scene, 'wardrobe'>, name: string): string | undefined {
  const o = sceneOutfit(scene, name); if (!o) return undefined;
  const list = projectOutfits(p).get(name) ?? [];
  return list.find((x) => sameOutfit(x, o)) ?? o;
}

/** Alguma cena com esta roupa deste personagem ainda precisa de vídeo? (cena sem roupa descrita não conta) Função pura. */
export function outfitNeeded(p: Pick<Project, 'scenes' | 'characters'>, name: string, outfit: string): boolean {
  return (p.scenes ?? []).some((s) => {
    const o = sceneOutfit(s, name);
    if (!o || !sameOutfit(projectSceneOutfit(p, s, name) ?? o, outfit)) return false;
    const st = (s as { status?: Record<string, string> }).status ?? {};
    return st.video !== 'done';
  });
}

/**
 * Etapa de referências: retrato de cada FIGURINO do roteiro (a mesma pessoa com outra roupa). O Flow recebe o retrato
 * base como identidade (rosto igual); sem Flow, o Z-Image desenha pelo texto (com a LoRA de época, se houver).
 */
async function outfitRefs(c: ExecContext, executors: Partial<Record<Binding['type'], Executor>>, chain: Binding[], style: string): Promise<string[]> {
  const all = projectOutfits(c.project); const files: string[] = [];
  if (!all.size) return files;
  let made = 0, skipped = 0;
  for (const [name, outfits] of all) {
    const pc = (c.project.characters ?? []).find((x) => norm(x.name) === norm(name)); if (!pc) continue;
    const base = [portraitFile(c.projectDir, name)].find((x) => fs.existsSync(x)) ?? libPortrait(c.settings, name, c.project);
    const identity = pc.look.split(/,\s*|;\s*/).filter((x) => x.trim() && (!WARDROBE.test(x) || /\bfur\b/i.test(x))).join(', ').replace(/\.$/, '');
    for (const outfit of outfits.slice(0, 6)) {
      if (c.signal.aborted) return files;
      const dst = outfitFile(c.projectDir, name, outfit);
      if (fs.existsSync(dst)) { files.push(dst); continue; }
      /* todas as cenas com esta roupa já têm vídeo pronto: o retrato não serviria a nenhuma — não gasta Flow nem tempo */
      if (!outfitNeeded(c.project, name, outfit)) { skipped++; continue; }
      /* com retrato base: Flow primeiro (mantém o rosto); sem base, a ordem normal */
      const order = base ? [...chain.filter((b) => b.type === 'flow'), ...chain.filter((b) => b.type !== 'flow')] : chain;
      let ok = false;
      for (const b of order) {
        const exec = executors[b.type]; if (!exec) continue;
        const withRef = b.type === 'flow' && !!base;
        const prompt = withRef
          ? `The SAME person as in the attached reference picture (${name}: identical face, hair, skin and age; body exactly as described: ${identity}), now wearing ${outfit}. One single full-body figure, front view, standing, neutral expression, plain light grey studio background, soft even light, sharp focus, ${styleKind(style) === 'photo' ? 'photorealistic' : (styleKind(style) === '3d' && GAME_3D.test(style) ? `${GAME_3D_STYLE}, ${GAME_3D_PEOPLE}` : STYLE_WORDS[styleKind(style) as Exclude<StyleKind, 'photo'>])}. Only the clothing changes. Style: ${style}.`
          : `Full-body studio ${styleKind(style) === 'photo' ? 'photograph' : 'portrait'} of ${name} standing alone in the center of the frame: ${identity}, wearing ${outfit}${pc.look && /\b\d{1,3}[- ]year[- ]old\b/i.test(pc.look) ? '' : ''}. A single front-facing full-body figure filling the frame from head to feet, neutral expression, plain empty light grey backdrop around the figure, soft even studio light, sharp focus, ${styleKind(style) === 'photo' ? 'photorealistic, cinematic' : (styleKind(style) === '3d' && GAME_3D.test(style) ? `${GAME_3D_STYLE}, ${GAME_3D_PEOPLE}` : STYLE_WORDS[styleKind(style) as Exclude<StyleKind, 'photo'>])}. Style: ${style}.`;
        try {
          const img = await genOutfitImage(c, exec, b, prompt, name, withRef ? base : undefined);
          fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(img, dst);
          files.push(dst); made++; ok = true;
          c.log(`figurino de ${name} pronto (${b.type === 'comfyui' ? (b as { workflow?: string }).workflow : b.type}${withRef ? ', mesmo rosto do retrato' : ''}): ${outfit.slice(0, 80)}`);
          break;
        } catch (e) {
          if (c.signal.aborted) throw e;
          c.log(`figurino de ${name} com ${b.type} falhou (${(e as Error).message.slice(0, 140)}) — tentando a próxima opção`);
        }
      }
      if (!ok) c.log(`⚠ figurino de ${name} sem retrato (${outfit.slice(0, 60)}) — a cena usa o retrato padrão com a roupa descrita no texto`);
    }
  }
  if (skipped) c.log(`guarda-roupa: ${skipped} figurino(s) sem retrato novo — as cenas com essas roupas já estão prontas`);
  if (made) c.log(`guarda-roupa: ${made} retrato(s) de figurino novo(s) (${[...all].map(([n, o]) => `${n}: ${o.length}`).join(', ')})`);
  return files;
}

/** Gera UMA imagem com um executor de imagem num projeto temporário (fora do OneDrive). */
async function genOutfitImage(c: ExecContext, exec: Executor, binding: Binding, prompt: string, name: string, ref?: string, aspect = '9:16'): Promise<string> {
  const dir = path.join(os.tmpdir(), 'filmforge-ref', `outfit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  fs.mkdirSync(path.join(dir, 'assets', 'user'), { recursive: true });
  const attachments: NonNullable<Project['attachments']> = [];
  if (ref) {
    const rel = `base${path.extname(ref).toLowerCase() || '.png'}`;
    fs.copyFileSync(ref, path.join(dir, 'assets', 'user', rel));
    attachments.push({ file: rel, kind: 'image', use: 'character', character: name, note: `retrato de ${name} (só identidade)` });
    fs.writeFileSync(path.join(dir, 'assets', 'assets.md'), `## Personagens fixos\n- **${name}**: same person as the reference picture\n`);
  }
  const project = { id: `outfit-${c.project.id}`, flowAccount: c.project.flowAccount, name, idea: prompt, period: projectPeriod(c.project)?.id ?? 'none', videoType: 'custom', aspect, targetDurationSec: 8, language: 'pt-BR', quality: 'standard', memories: [], scenes: [], attachments, createdAt: new Date().toISOString() } as unknown as Project;
  const scene = { id: 'r01', index: 1, title: name, narration: '', visualIntent: prompt, kind: 'image', durationSec: 4, status: {}, artifacts: {} } as unknown as Scene;
  project.scenes = [scene];
  const step = { id: 'image', kind: 'image', label: 'figurino', scope: 'scene', dependsOn: [], enabled: true, params: {}, retry: { max: 1, backoffMs: 0 }, timeoutSec: 420, bindings: [binding] } as unknown as ExecContext['step'];
  try {
    const r = await exec({ ...c, project, projectDir: dir, step, binding, scene, sceneDir: dir, outDir: dir } as ExecContext);
    const img = r.files.find((f) => IMG.test(f) && fs.existsSync(f));
    if (!img) throw new Error('o executor não devolveu imagem');
    const keep = path.join(os.tmpdir(), 'filmforge-ref', `outfit-${Date.now()}${path.extname(img)}`);
    fs.copyFileSync(img, keep);
    return keep;
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

/* ───────── rosto em close + corpo 3/4 (opção faceSheets) ───────── */
/**
 * Uma vista da folha 3/4 (esquerda = 3/4 de frente, direita = 3/4 de costas), recortada pelas figuras achadas (ou pela metade).
 * Arquivo ao lado: --folha--frente.png / --folha--costas.png (feito uma vez). Sem a folha: devolve o caminho da folha (não existe).
 */
export function sheetView(s: Pick<Settings, 'ffmpeg'>, sheet: string, view: 'front' | 'back'): string {
  if (!fs.existsSync(sheet)) return sheet;
  const out = sheet.replace(/\.png$/i, view === 'front' ? '--frente.png' : '--costas.png');
  if (fs.existsSync(out)) return out;
  const d = imageDims(sheet); if (!d?.w || !d.h) return sheet;
  let x0 = view === 'front' ? 0 : Math.round(d.w / 2), x1 = view === 'front' ? Math.round(d.w / 2) : d.w;
  /* corte no vão entre as duas figuras (as cabeças achadas dão o meio de cada uma) */
  try {
    const W = 400, H = Math.max(2, Math.round((d.h * W) / d.w));
    const r = spawnSync(resolveBin(s.ffmpeg), ['-v', 'error', '-i', sheet, '-vf', `scale=${W}:${H}:flags=area,format=gray`, '-frames:v', '1', '-f', 'rawvideo', '-'], { timeout: 20_000, windowsHide: true, maxBuffer: 16 << 20 });
    const hs = r.stdout && r.stdout.length >= W * H ? sheetHeads(r.stdout as Buffer, W, H) : [];
    if (hs.length === 2) {
      const k = d.w / W, mid = Math.round(((hs[0]!.x + hs[0]!.w / 2 + hs[1]!.x + hs[1]!.w / 2) / 2) * k);
      if (mid > d.w * 0.25 && mid < d.w * 0.75) { if (view === 'front') x1 = mid; else x0 = mid; }
    }
  } catch { /* metade */ }
  const w = (x1 - x0) & ~1;
  const run = spawnSync(resolveBin(s.ffmpeg), ['-y', '-v', 'error', '-i', sheet, '-vf', `crop=${w}:${d.h & ~1}:${x0}:0`, '-frames:v', '1', out], { timeout: 30_000, windowsHide: true });
  return run.status === 0 && fs.existsSync(out) ? out : sheet;
}

/** Close do rosto do personagem (o mesmo para todas as roupas). */
export function faceFile(projectDir: string, name: string): string { return portraitFile(projectDir, name).replace(/\.png$/i, '--rosto.png'); }
/** Folha de corpo 3/4 frente + 3/4 costas (rosto borrado) do figurino (ou da aparência padrão). */
export function sheetFile(projectDir: string, name: string, outfit?: string): string {
  return (outfit ? outfitFile(projectDir, name, outfit) : portraitFile(projectDir, name)).replace(/\.png$/i, '--folha.png');
}

/**
 * Cabeças das figuras da folha (fundo claro liso): a figura da esquerda e a da direita, cada uma do 1º ao último pixel que
 * difere do fundo; cabeça = faixa de cima (15% da altura da figura). Retângulos em pixels da imagem. Função pura sobre os pixels.
 */
export function sheetHeads(px: Uint8Array | Buffer, W: number, H: number): Array<{ x: number; y: number; w: number; h: number }> {
  const border: number[] = [];
  for (let x = 0; x < W; x++) { border.push(px[x]!, px[(H - 1) * W + x]!); }
  for (let y = 0; y < H; y++) { border.push(px[y * W]!, px[y * W + W - 1]!); }
  border.sort((a, b) => a - b);
  const bg = border[border.length >> 1]!;
  const fg = (x: number, y: number) => Math.abs(px[y * W + x]! - bg) > 28;
  const out: Array<{ x: number; y: number; w: number; h: number }> = [];
  /* figuras = faixas de colunas com figura (vãos menores que 2% da largura emendados); as 2 mais largas, da esquerda para a direita.
     Uma faixa só (figuras encostadas): parte ao meio dela */
  const colHas = (x: number) => { let n = 0; for (let y = 0; y < H; y++) if (fg(x, y)) n++; return n >= Math.max(2, H * 0.01); };
  let runs: Array<[number, number]> = []; let st = -1, gap = 0;
  for (let x = 0; x <= W; x++) {
    const on = x < W && colHas(x);
    if (on) { if (st < 0) st = x; gap = 0; }
    else if (st >= 0 && (++gap > W * 0.02 || x === W)) { runs.push([st, x - gap + 1]); st = -1; gap = 0; }
  }
  runs = runs.filter(([a, b]) => b - a >= W * 0.05).sort((p, q) => (q[1] - q[0]) - (p[1] - p[0])).slice(0, 2).sort((p, q) => p[0] - q[0]);
  if (runs.length === 1) { const [a, b] = runs[0]!; const m = (a + b) >> 1; runs = [[a, m], [m, b]]; }
  for (const [x0, x1] of runs) {
    const rowHas = (y: number) => { let n = 0; for (let x = x0; x < x1; x++) if (fg(x, y)) n++; return n >= 2; };
    let top = -1, bot = -1;
    for (let y = 0; y < H; y++) if (rowHas(y)) { if (top < 0) top = y; bot = y; }
    if (top < 0 || bot - top < H * 0.3) continue;
    const band = Math.max(4, Math.round((bot - top) * 0.15));
    let l = x1, r = x0;
    for (let y = top; y < top + band; y++) for (let x = x0; x < x1; x++) if (fg(x, y)) { if (x < l) l = x; if (x > r) r = x; }
    if (r <= l) continue;
    const padX = Math.round((r - l) * 0.18), padY = Math.round(band * 0.12);
    const x = Math.max(x0, l - padX), y = Math.max(0, top - padY);
    out.push({ x, y, w: Math.min(x1, r + padX) - x, h: Math.min(H, top + band + padY) - y });
  }
  return out;
}

/** Borra os rostos da folha 3/4 (as duas figuras), no próprio arquivo. Sem figura achada: devolve false e não mexe. */
export async function blurSheetFaces(s: Pick<Settings, 'ffmpeg'>, file: string): Promise<boolean> {
  const d = imageDims(file); if (!d?.w || !d.h) return false;
  const W = 400, H = Math.max(2, Math.round((d.h * W) / d.w));
  const r = spawnSync(resolveBin(s.ffmpeg), ['-v', 'error', '-i', file, '-vf', `scale=${W}:${H}:flags=area,format=gray`, '-frames:v', '1', '-f', 'rawvideo', '-'], { timeout: 20_000, windowsHide: true, maxBuffer: 16 << 20 });
  const px = r.stdout as Buffer;
  if (!px || px.length < W * H) return false;
  const heads = sheetHeads(px, W, H); if (!heads.length) return false;
  const k = d.w / W;
  const box = heads.map((b) => ({ x: Math.round(b.x * k), y: Math.round(b.y * k), w: Math.max(8, Math.round(b.w * k) & ~1), h: Math.max(8, Math.round(b.h * k) & ~1) }));
  /* raio ≤ 1/4 do menor lado da caixa (no yuv420 o plano de cor tem metade do tamanho; raio maior o boxblur recusa) */
  const rad = Math.max(2, Math.floor(Math.min(...box.map((b) => Math.min(b.w, b.h))) / 4) - 1);
  let g = '[0:v]split=' + (box.length + 1) + box.map((_, i) => `[c${i}]`).join('') + '[base];';
  g += box.map((b, i) => `[c${i}]crop=${b.w}:${b.h}:${b.x}:${b.y},boxblur=${rad}:3[b${i}]`).join(';') + ';';
  let last = 'base';
  box.forEach((b, i) => { g += `[${last}][b${i}]overlay=${b.x}:${b.y}${i === box.length - 1 ? '' : `[o${i}]`}`; if (i < box.length - 1) g += ';'; last = `o${i}`; });
  const tmp = file.replace(/(\.\w+)$/, '.tmp$1');
  const run = spawnSync(resolveBin(s.ffmpeg), ['-y', '-v', 'error', '-i', file, '-filter_complex', g, '-frames:v', '1', tmp], { timeout: 30_000, windowsHide: true });
  if (run.status !== 0 || !fs.existsSync(tmp)) return false;
  fs.renameSync(tmp, file);
  return true;
}

/**
 * Etapa de referências com faceSheets: 1 close do rosto por personagem (vale para todas as roupas) e 1 folha de corpo 3/4 frente
 * + 3/4 costas por figurino (ou pela aparência padrão), com os rostos borrados — no H3 o rosto vem SÓ do close.
 */
async function faceSheetRefs(c: ExecContext, executors: Partial<Record<Binding['type'], Executor>>, chain: Binding[], style: string): Promise<string[]> {
  const files: string[] = []; let made = 0;
  const outfits = projectOutfits(c.project);
  /* o Flow também faz as folhas (o rosto é borrado depois, aqui no app): projetos sem GPU local (remix no Guru Studio) */
  const order = chain;
  const gen = async (dst: string, prompt: string, name: string, what: string, aspect: string): Promise<boolean> => {
    if (fs.existsSync(dst)) { files.push(dst); return true; }
    for (const b of order) {
      const exec = executors[b.type]; if (!exec) continue;
      try {
        const img = await genOutfitImage(c, exec, b, prompt, name, undefined, aspect);
        fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(img, dst);
        files.push(dst); made++;
        c.log(`${what} de ${name} pronto (${b.type === 'comfyui' ? (b as { workflow?: string }).workflow : b.type})`);
        return true;
      } catch (e) { if (c.signal.aborted) throw e; c.log(`${what} de ${name} com ${b.type} falhou (${(e as Error).message.slice(0, 120)}) — próxima opção`); }
    }
    c.log(`⚠ ${what} de ${name} não saiu — a cena usa o retrato de sempre`);
    return false;
  };
  const photo = styleKind(style) === 'photo';
  for (const pc of c.project.characters ?? []) {
    if ((pc.entity ?? 'character') !== 'character' || c.signal.aborted) continue;
    const name = pc.name;
    const identity = pc.look.split(/,\s*|;\s*/).filter((x) => x.trim() && (!WARDROBE.test(x) || /\bfur\b/i.test(x))).join(', ').replace(/\.$/, '');
    await gen(faceFile(c.projectDir, name),
      `Extreme close-up ${photo ? 'photograph' : 'portrait'} of the face of ${name}: ${identity}. Head and top of the shoulders only, facing the camera, neutral expression, eyes open, sharp focus on the face, soft even studio light, plain light grey background. ${style}`,
      name, 'rosto em close', '1:1');
    const list = outfits.get(name) ?? [];
    const looks = list.length ? list.slice(0, 6) : [undefined];
    for (const outfit of looks) {
      if (c.signal.aborted) break;
      const wear = sheetWear(pc.look, outfit);
      const dst = sheetFile(c.projectDir, name, outfit);
      const fresh = !fs.existsSync(dst);
      const ok = await gen(dst,
        `Character turnaround sheet on a plain white background: the same single person shown twice side by side, both full body from head to toe at the same size, standing. Left: three-quarter front view, the body turned 45 degrees to the side (not facing the camera straight on). Right: three-quarter back view, seen from behind and turned 45 degrees. The whole figure fits in the frame with empty space above the head and below the feet. ${name}: ${identity}${wear}. Same clothes in both views, never nude or topless. Clean even studio light, no text, no labels. ${style}`,
        name, outfit ? 'folha 3/4 do figurino' : 'folha 3/4', '16:9');
      if (ok && fresh) {
        const b = await blurSheetFaces(c.settings, dst);
        c.log(b ? `folha 3/4 de ${name}: rostos borrados` : `⚠ folha 3/4 de ${name}: não achei as figuras para borrar o rosto — a folha não vai ao vídeo (fica como --folha-sem-borrar.png)`);
        if (!b) { try { fs.renameSync(dst, dst.replace(/\.png$/i, '-sem-borrar.png')); } catch { fs.rmSync(dst, { force: true }); } const i = files.indexOf(dst); if (i >= 0) files.splice(i, 1); }
      }
    }
  }
  if (made) c.log(`rosto em close + corpo 3/4: ${made} imagem(ns) nova(s)`);
  return files;
}

/** IMAGEM LIMPA no vídeo a partir do quadro-chave: o Taomate de 3 passos transformava o brilho de lustres de cristal e luzes
 *  desfocadas em estrelas/flocos espalhados ("Aos 52", s008 — duas sementes, as duas com brilhos). Entra antes da trilha sonora. Função pura. */
/* sem citar objetos: o vídeo desenha o que o prompt nomeia, mesmo negado ("no sparkles… crystal chandeliers" gerava brilhos e lustres) */
export const CLEAN_FRAME = 'The image stays clean and steady for the whole clip, lit only by the light already visible in the first frame.';
export function cleanFrameClause(prompt: string): string {
  if (prompt.includes(CLEAN_FRAME)) return prompt;
  const i = prompt.indexOf('overall_soundscape:');
  return i > 0 ? prompt.slice(0, i) + CLEAN_FRAME + ' ' + prompt.slice(i) : prompt + ' ' + CLEAN_FRAME;
}
