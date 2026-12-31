import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { createHash } from 'node:crypto';
import type { Attachment, Binding, CastMember, CharacterVariant, LibraryCharacter, LibraryEntity, Project, ProjectCharacter, RouteStep, Scene, Settings } from '../shared/types';
import { normalizeRig, saveRigFile, stageRig, type Rig } from './rig';
import type { Executor } from './engine';

/*
 * BIBLIOTECA (workspace/library/characters/<id>/character.json + imagens): PERSONAGENS, CENÁRIOS e OBJETOS.
 * Mesmo método dos doramas feitos com IA: cada item tem uma FOLHA de referência que vai em toda cena —
 *  - personagem: frente, perfil, costas e expressões (fundo neutro);
 *  - objeto: três vistas (frente, lado, cima/trás) + detalhe;
 *  - cenário: plano geral, contraplano e detalhe com a MESMA planta, luz e objetos (o local fica igual em todas as cenas).
 * Personagens podem ter VARIAÇÕES (roupa, idade, ferimento) por episódio, cada uma com a própria folha.
 * Ao criar um projeto com itens da biblioteca, o app:
 *  - copia as folhas para o projeto (personagem = "foto de personagem" do MiniMax H3/Wan2GP/Flow; cenário/objeto = referência);
 *  - preenche o ELENCO (voz de referência para clonagem, voz de API e descrição);
 *  - escreve a bíblia (assets/assets.md: "Personagens fixos", "Cenários fixos", "Objetos fixos" e "Vozes");
 *  - congela uma cópia no projeto (project.characters) para os prompts de roteiro, plano e cenas.
 */

export const charactersRoot = (s: Settings) => path.join(s.workspace, 'library', 'characters');
const SAFE = /^[a-z0-9][a-z0-9-]{0,63}$/;
export const charDir = (s: Settings, id: string) => { if (!SAFE.test(id)) throw new Error(`item inválido: ${id}`); return path.join(charactersRoot(s), id); };
export const slugChar = (name: string) => name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'item';
const KINDS: LibraryCharacter['kind'][] = ['pessoa', 'cartoon', 'codigo', 'animal', 'outro'];
const ENTITIES: LibraryEntity[] = ['character', 'location', 'prop'];
const IMG = /\.(png|jpe?g|webp)$/i;
const MODEL = /\.(glb|gltf|obj|fbx)$/i;
export const entityOf = (c: Pick<LibraryCharacter, 'entity'>): LibraryEntity => c.entity ?? 'character';

export function listCharacters(s: Settings, entity?: LibraryEntity): LibraryCharacter[] {
  const root = charactersRoot(s);
  if (!fs.existsSync(root)) return [];
  return fs.readdirSync(root).filter((d) => SAFE.test(d)).map((d) => readChar(s, d)).filter((x): x is LibraryCharacter => !!x)
    .filter((x) => !entity || entityOf(x) === entity)
    .sort((a, b) => a.name.localeCompare(b.name));
}
function readChar(s: Settings, id: string): LibraryCharacter | undefined {
  try { return JSON.parse(fs.readFileSync(path.join(charDir(s, id), 'character.json'), 'utf8')) as LibraryCharacter; } catch { return undefined; }
}
export function getCharacter(s: Settings, id: string): LibraryCharacter {
  const c = readChar(s, id);
  if (!c) throw new Error(`item da biblioteca não encontrado: ${id}`);
  return c;
}
/** Item pelo nome (ou apelido), sem diferenciar maiúsculas e acentos. */
export function findByName(list: LibraryCharacter[], name: string, entity?: LibraryEntity): LibraryCharacter | undefined {
  const k = slugChar(name);
  return list.find((c) => (!entity || entityOf(c) === entity) && (slugChar(c.name) === k || (c.aliases ?? []).some((a) => slugChar(a) === k)));
}
/** Caminho absoluto de um arquivo do item (ou undefined se não existe). */
export const charFile = (s: Settings, c: Pick<LibraryCharacter, 'id'>, rel?: string) => {
  if (!rel) return undefined;
  const f = path.join(charDir(s, c.id), rel);
  return fs.existsSync(f) ? f : undefined;
};

const str = (v: unknown, n = 600) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : undefined);

/** Variações normalizadas (rótulo + aparência; episódios opcionais). Função pura. */
export function normalizeVariants(raw: unknown, prev?: CharacterVariant[]): CharacterVariant[] | undefined {
  if (!Array.isArray(raw)) return prev;
  const seen = new Set<string>();
  const out: CharacterVariant[] = [];
  for (const x of raw.slice(0, 12)) {
    const r = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
    const label = str(r['label'], 60), look = str(r['look'], 500);
    if (!label || !look) continue;
    const id = slugChar(label);
    if (seen.has(id)) continue;
    seen.add(id);
    const eps = Array.isArray(r['episodes']) ? (r['episodes'] as unknown[]).map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 100) : undefined;
    out.push({ id, label, look, episodes: eps?.length ? eps : undefined, sheet: prev?.find((v) => v.id === id)?.sheet });
  }
  return out.length ? out : undefined;
}

/** Normaliza o que vem da interface (função pura). */
export function normalizeCharacter(raw: Partial<LibraryCharacter>): Omit<LibraryCharacter, 'id' | 'createdAt'> {
  const entity: LibraryEntity = ENTITIES.includes(raw.entity as LibraryEntity) ? raw.entity! : 'character';
  const noun = entity === 'location' ? 'o cenário' : entity === 'prop' ? 'o objeto' : 'o personagem';
  const name = str(raw.name, 60);
  if (!name) throw new Error(`${noun} precisa de um nome`);
  const look = str(raw.look, 700);
  if (!look) throw new Error(entity === 'character' ? 'descreva a aparência fixa do personagem (rosto, cabelo, corpo, roupa)' : `descreva a aparência fixa ${entity === 'location' ? 'do cenário' : 'do objeto'} (formas, materiais, cores, luz)`);
  const v = raw.voice ?? {};
  const voice = { refAudio: str(v.refAudio, 400), apiVoice: str(v.apiVoice, 60), description: str(v.description, 200) };
  return {
    name, look, entity: entity === 'character' ? undefined : entity, kind: KINDS.includes(raw.kind as LibraryCharacter['kind']) ? raw.kind! : entity === 'character' ? 'pessoa' : 'outro',
    description: str(raw.description, 1500), gender: entity === 'character' && (raw.gender === 'f' || raw.gender === 'm') ? raw.gender : undefined, age: entity === 'character' ? str(raw.age, 30) : undefined,
    voice: entity === 'character' && (voice.refAudio || voice.apiVoice || voice.description) ? voice : undefined, code: str(raw.code, 1500),
    sheet: str(raw.sheet, 200), portrait: str(raw.portrait, 200), images: Array.isArray(raw.images) ? raw.images.filter((x) => typeof x === 'string').slice(0, 12) : undefined,
    tags: Array.isArray(raw.tags) ? raw.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 12) : undefined,
    aliases: Array.isArray(raw.aliases) ? raw.aliases.map((t) => String(t).trim()).filter(Boolean).slice(0, 8) : undefined,
    variants: entity === 'character' ? normalizeVariants(raw.variants) : undefined,
    storyId: str(raw.storyId, 64),
    blocky: raw.blocky && typeof raw.blocky === 'object' && typeof raw.blocky.kitId === 'string' ? JSON.parse(JSON.stringify(raw.blocky)) as LibraryCharacter['blocky'] : undefined,
  };
}

/**
 * Avatar visível obrigatório: qualquer item adicionado à Biblioteca recebe uma imagem de avatar.
 * Se o item já trouxer folha/retrato/imagem, usa essa; senão cria um SVG com as iniciais e uma cor
 * derivada do id (determinístico, portátil, sem depender de rede).
 */
function ensureAvatar(s: Settings, c: LibraryCharacter): void {
  const hasImage = !!(c.thumb || c.sheet || c.portrait || (c.images?.length ?? 0) > 0 || (c.models?.length ?? 0) > 0 || c.rig);
  if (hasImage) return;
  const dir = charDir(s, c.id);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'avatar.svg');
  if (fs.existsSync(file)) { c.thumb = 'avatar.svg'; return; }
  let hash = 0;
  for (const ch of c.id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const hue = hash % 360;
  const initials = String(c.name || c.id).split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('') || '?';
  const safeName = String(c.name || c.id).replace(/[<>&"']/g, (m) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[m] ?? m).slice(0, 40);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},58%,42%)"/><stop offset="1" stop-color="hsl(${(hue + 40) % 360},64%,26%)"/></linearGradient></defs><rect width="256" height="256" rx="48" fill="url(#g)"/><circle cx="128" cy="100" r="46" fill="rgba(255,255,255,.18)"/><text x="128" y="126" text-anchor="middle" font-family="Arial,sans-serif" font-size="62" font-weight="bold" fill="#fff">${initials}</text><text x="128" y="218" text-anchor="middle" font-family="Arial,sans-serif" font-size="20" fill="#fff" opacity=".92">${safeName}</text></svg>`;
  fs.writeFileSync(file, svg, 'utf8');
  c.thumb = 'avatar.svg';
}

/** Cria (sem id) ou atualiza (com id) um item. */
export function saveCharacter(s: Settings, raw: Partial<LibraryCharacter>): LibraryCharacter {
  const n = normalizeCharacter(raw);
  let id = raw.id && SAFE.test(raw.id) && readChar(s, raw.id) ? raw.id : '';
  const prev = id ? readChar(s, id) : undefined;
  if (!id) { const base = slugChar(n.name); id = base; for (let k = 2; fs.existsSync(path.join(charactersRoot(s), id)); k++) id = `${base}-${k}`; }
  const c: LibraryCharacter = { ...prev, ...n, id, createdAt: prev?.createdAt ?? new Date().toISOString(), updatedAt: prev ? new Date().toISOString() : undefined,
    /* arquivos só mudam por addCharacterImage (a interface não manda caminhos arbitrários) */
    sheet: prev?.sheet, portrait: prev?.portrait, images: prev?.images, models: prev?.models, rig: prev?.rig, thumb: prev?.thumb,
    prefer3d: raw.prefer3d === undefined ? prev?.prefer3d : raw.prefer3d === true || undefined,
    variants: raw.variants === undefined ? prev?.variants : normalizeVariants(raw.variants, prev?.variants),
    storyId: n.storyId ?? prev?.storyId };
  if (!c.variants) delete c.variants;
  fs.mkdirSync(charDir(s, id), { recursive: true });
  /* Regra do app: TODO item adicionado à Biblioteca tem avatar visível.
     Se não veio nenhuma imagem, cria um avatar em SVG (imagem) com as iniciais e a cor do item. */
  ensureAvatar(s, c);
  adoptVoice(s, c);
  fs.writeFileSync(path.join(charDir(s, id), 'character.json'), JSON.stringify(c, null, 2));
  return c;
}

const AUDIO = /\.(wav|mp3|m4a|flac|ogg)$/i;
/**
 * Biblioteca portátil: a voz de referência que aponta para fora da pasta do item (Downloads, OneDrive…)
 * é copiada para dentro dela (voice.<ext>) e o item guarda só o nome relativo — mover a pasta de
 * dados ou abrir em outro PC não perde a voz. Voz que não existe neste PC fica como está.
 */
function adoptVoice(s: Settings, c: LibraryCharacter): boolean {
  const ref = c.voice?.refAudio;
  if (!ref || !path.isAbsolute(ref) || !AUDIO.test(ref) || !fs.existsSync(ref)) return false;
  const dir = charDir(s, c.id);
  if (path.resolve(path.dirname(ref)).toLowerCase() === path.resolve(dir).toLowerCase()) { c.voice!.refAudio = path.basename(ref); return true; }
  const name = `voice${path.extname(ref).toLowerCase()}`;
  fs.copyFileSync(ref, path.join(dir, name));
  c.voice!.refAudio = name;
  return true;
}

/** Caminho absoluto da voz de referência do item (relativa à pasta dele ou absoluta antiga). */
export function voiceFile(s: Settings, c: Pick<LibraryCharacter, 'id' | 'voice'>): string | undefined {
  const ref = c.voice?.refAudio;
  if (!ref) return undefined;
  return path.isAbsolute(ref) ? ref : charFile(s, c, ref) ?? path.join(charDir(s, c.id), ref);
}

/** Migração: traz para dentro da biblioteca as vozes que ainda apontam para fora (roda na abertura). */
export function portabilizeLibrary(s: Settings): number {
  let n = 0;
  for (const c of listCharacters(s)) {
    try {
      if (!adoptVoice(s, c)) continue;
      fs.writeFileSync(path.join(charDir(s, c.id), 'character.json'), JSON.stringify(c, null, 2));
      n++;
    } catch { /* item ilegível: fica como está */ }
  }
  return n;
}

/** Copia um arquivo para o item: imagem vira "extra" (referência) e modelo 3D entra em models. */
export function addCharacterFile(s: Settings, id: string, file: string): LibraryCharacter | undefined {
  if (IMG.test(file)) return addCharacterImage(s, id, file, 'extra');
  if (MODEL.test(file)) return addCharacterModel(s, id, file);
  return undefined;
}

/** Importa uma pasta inteira (imagens e modelos 3D, recursivo) para o item da biblioteca. */
export function addCharacterFolder(s: Settings, id: string, dir: string, limit = 24): { files: number; skipped: number } {
  let files = 0, skipped = 0;
  const walk = (d: string) => {
    let entries: fs.Dirent[] = [];
    try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (files >= limit) return;
      const p = path.join(d, e.name);
      if (e.isDirectory()) { walk(p); continue; }
      if (addCharacterFile(s, id, p)) files++; else skipped++;
    }
  };
  walk(dir);
  return { files, skipped };
}

/** Copia um modelo 3D (GLB/GLTF/OBJ/FBX) para a pasta do item — usado pelas cenas feitas por código (Three.js). */
export function addCharacterModel(s: Settings, id: string, file: string): LibraryCharacter {
  const c = getCharacter(s, id);
  if (!MODEL.test(file) || !fs.existsSync(file)) throw new Error('use um modelo 3D GLB, GLTF, OBJ ou FBX');
  const name = `model-${slugChar(path.basename(file, path.extname(file)))}${path.extname(file).toLowerCase()}`;
  fs.copyFileSync(file, path.join(charDir(s, id), name));
  /* .gltf com .bin/texturas ao lado: copia os arquivos que ele cita */
  if (/\.gltf$/i.test(file)) {
    try {
      const j = JSON.parse(fs.readFileSync(file, 'utf8')) as { buffers?: Array<{ uri?: string }>; images?: Array<{ uri?: string }> };
      for (const u of [...(j.buffers ?? []), ...(j.images ?? [])].map((x) => x.uri).filter((x): x is string => !!x && !x.startsWith('data:') && !x.includes('..'))) {
        const src = path.join(path.dirname(file), u);
        if (fs.existsSync(src)) { fs.mkdirSync(path.dirname(path.join(charDir(s, id), u)), { recursive: true }); fs.copyFileSync(src, path.join(charDir(s, id), u)); }
      }
    } catch { /* gltf ilegível: copia só ele */ }
  }
  c.models = [...new Set([...(c.models ?? []), name])].slice(-6);
  c.updatedAt = new Date().toISOString();
  fs.writeFileSync(path.join(charDir(s, id), 'character.json'), JSON.stringify(c, null, 2));
  return c;
}
export function removeCharacterModel(s: Settings, id: string, name: string): LibraryCharacter {
  const c = getCharacter(s, id);
  if (!(c.models ?? []).includes(name)) throw new Error('modelo não encontrado');
  fs.rmSync(path.join(charDir(s, id), name), { force: true });
  c.models = (c.models ?? []).filter((x) => x !== name);
  if (!c.models.length) delete c.models;
  fs.writeFileSync(path.join(charDir(s, id), 'character.json'), JSON.stringify(c, null, 2));
  return c;
}

export function deleteCharacter(s: Settings, id: string): void { fs.rmSync(charDir(s, id), { recursive: true, force: true }); }

/**
 * A referência que vai de fato para o vídeo (ex.: vista de frente recortada da folha do usuário) vira o RETRATO e a
 * CAPA do item — é o que aparece para escolher na Biblioteca. O retrato anterior não é apagado: vai para as imagens
 * extras do item. Mesma imagem de antes: nada muda.
 */
export function adoptReferencePortrait(s: Settings, id: string, file: string): LibraryCharacter | undefined {
  if (!IMG.test(file) || !fs.existsSync(file)) return undefined;
  const c = getCharacter(s, id);
  const sha = (f: string) => createHash('sha1').update(fs.readFileSync(f)).digest('hex');
  const cur = charFile(s, c, c.portrait);
  const h = sha(file);
  if (cur && fs.existsSync(cur) && sha(cur) === h) {
    if (c.thumb !== c.portrait) { c.thumb = c.portrait; fs.writeFileSync(path.join(charDir(s, id), 'character.json'), JSON.stringify(c, null, 2)); }
    return c;
  }
  if (cur && fs.existsSync(cur)) {
    const keep = `extra-${Date.now()}${path.extname(cur).toLowerCase()}`;
    fs.copyFileSync(cur, path.join(charDir(s, id), keep));
    c.images = [...(c.images ?? []), keep].slice(-12);
    fs.writeFileSync(path.join(charDir(s, id), 'character.json'), JSON.stringify(c, null, 2));
  }
  const out = addCharacterImage(s, id, file, 'portrait');
  out.thumb = out.portrait;
  fs.writeFileSync(path.join(charDir(s, id), 'character.json'), JSON.stringify(out, null, 2));
  return out;
}

/** Copia um áudio de VOZ de referência (opcional) para a pasta do item e grava em voice.refAudio. */
export function setCharacterVoiceRef(s: Settings, id: string, file: string, description?: string): LibraryCharacter {
  const c = getCharacter(s, id);
  if (!/\.(mp3|wav|m4a|ogg|flac|aac)$/i.test(file) || !fs.existsSync(file)) throw new Error('use um áudio MP3, WAV, M4A, OGG, FLAC ou AAC');
  const name = `voz-referencia${path.extname(file).toLowerCase()}`;
  for (const f of fs.readdirSync(charDir(s, id))) if (f.startsWith('voz-referencia.')) fs.rmSync(path.join(charDir(s, id), f), { force: true });
  fs.copyFileSync(file, path.join(charDir(s, id), name));
  c.voice = { ...(c.voice ?? {}), refAudio: name, ...(description?.trim() ? { description: description.trim() } : {}) };
  c.updatedAt = new Date().toISOString();
  fs.writeFileSync(path.join(charDir(s, id), 'character.json'), JSON.stringify(c, null, 2));
  return c;
}

/** Copia uma imagem para a pasta do item como folha, retrato, extra ou folha de uma variação (`variant:<id>`). */
export function addCharacterImage(s: Settings, id: string, file: string, role: 'sheet' | 'portrait' | 'extra' | `variant:${string}`): LibraryCharacter {
  const c = getCharacter(s, id);
  if (!IMG.test(file) || !fs.existsSync(file)) throw new Error('use uma imagem PNG, JPG ou WEBP');
  const ext = path.extname(file).toLowerCase();
  const variant = role.startsWith('variant:') ? c.variants?.find((v) => v.id === role.slice(8)) : undefined;
  if (role.startsWith('variant:') && !variant) throw new Error('variação não encontrada');
  const base = variant ? `variant-${variant.id}` : role;
  const name = role === 'extra' ? `extra-${Date.now()}${ext}` : `${base}${ext}`;
  if (role !== 'extra') for (const f of fs.readdirSync(charDir(s, id))) if (f.startsWith(`${base}.`)) fs.rmSync(path.join(charDir(s, id), f), { force: true });
  fs.copyFileSync(file, path.join(charDir(s, id), name));
  if (variant) variant.sheet = name;
  else if (role === 'sheet') c.sheet = name; else if (role === 'portrait') c.portrait = name; else c.images = [...(c.images ?? []), name].slice(-12);
  /* imagem real adicionada vira avatar visível (substitui o avatar provisório) */
  if (role === 'sheet' || role === 'portrait') c.thumb = name;
  c.updatedAt = new Date().toISOString();
  fs.writeFileSync(path.join(charDir(s, id), 'character.json'), JSON.stringify(c, null, 2));
  return c;
}

/**
 * Pedido da FOLHA de referência (função pura):
 *  - personagem: frente, perfil e costas em corpo inteiro + 3 expressões, sem lembrar ninguém famoso
 *    (o Google Flow recusa rostos parecidos com celebridades);
 *  - objeto: três vistas ortográficas + detalhe, escala clara;
 *  - cenário: plano geral, contraplano e detalhe do MESMO lugar (mesma planta, luz e objetos).
 */
/** Niji realista (LoRA "CROWN Niji Semi-Realistic Aesthetic & Porcelain Skin" do MiniMax H3): render realista com traços
 *  de rosto suaves inspirados em anime e pele de porcelana — nem desenho chapado, nem foto crua. */
export const SEMI_REAL = /niji|semi.?real/i;
export const SEMI_REAL_STYLE = 'semi-realistic CG portrait art in the Niji aesthetic: doll-like flawless porcelain skin with smooth airbrushed texture, delicate idealized features, large luminous expressive eyes, glossy fine hair strands, refined beauty-filter look between a 3D render and a digital painting, soft glowing cinematic light, not a raw photograph, not flat anime';
/** LoRA de vídeo do estilo Niji realista no ComfyUI (nome do arquivo varia conforme o download). */
export const NIJI_LORA = /crown.*niji|niji.*(semi|real|porcel)|porcelain/i;
/** Tipo de estilo visual do projeto (texto de storyStyle/Estilo de vídeo): decide o desenho dos retratos. */
export type StyleKind = 'photo' | 'niji' | 'anime' | 'cartoon' | '3d';
export function styleKind(style = ''): StyleKind {
  if (SEMI_REAL.test(style)) return 'niji';
  if (/\banime\b|\bmanga\b/i.test(style)) return 'anime';
  if (/\bcartoon\b|\b2d\b/i.test(style)) return 'cartoon';
  if (/\b3d\b|\bcgi?\b/i.test(style)) return '3d';
  return 'photo';
}
/* NIJI FOTOGRÁFICO (Microdrama realista): foto de ator de verdade com a estética Niji — rosto idealizado, pele de porcelana —
   sem cara de pintura. O vídeo usa a mesma LoRA CROWN Niji; os retratos, o Krea 2 com a LoRA Niji mais fraca. */
/* também o texto já montado pelo storyStyle ("Niji realistic aesthetic"): sem isso o retrato voltava às palavras de pintura */
export const NIJI_PHOTO = /microdrama|niji\s+(?:fotogr|photo)|niji realistic aesthetic/i;
export const NIJI_PHOTO_STYLE = 'realistic photograph in the Niji realistic aesthetic (CROWN look): real young actor with idealized flawless refined features, smooth luminous porcelain skin, sharp clear eyes, glossy natural hair, polished slightly airbrushed AI short-drama look, REALISTIC NATURAL LIGHTING: soft natural light coming only from the location itself (daylight outdoors, the light of the room itself indoors), true-to-life exposure and neutral color, soft natural shadows, no fantasy glow, no bloom, no blue moonlight tint, no rim-light halo, shallow depth of field: the people in sharp focus and the background melting into soft blur with creamy bokeh, realistic photo, not a painting, not an illustration, not anime, not 3D';
/* PELE REALISTA (com poros) no Niji realista: mesma estética, mas pele de verdade em vez de porcelana; a LoRA CROWN
   (que alisa a pele) entra mais fraca */
export const NIJI_PORES = /\bporos\b|\bpores\b|pele realista|realistic skin/i;
export function nijiPhotoStyle(style = ''): string {
  return NIJI_PORES.test(style) ? NIJI_PHOTO_STYLE.replace('smooth luminous porcelain skin', 'realistic skin with visible pores, fine natural texture and subtle imperfections (not porcelain, not airbrushed)').replace('polished slightly airbrushed AI short-drama look', 'polished AI short-drama look') : NIJI_PHOTO_STYLE;
}
/** Palavras de estilo do retrato humano conforme o estilo do projeto (realista → as de sempre). */
export const STYLE_WORDS: Record<Exclude<StyleKind, 'photo'>, string> = {
  niji: SEMI_REAL_STYLE,
  anime: 'modern 2D anime illustration, clean line art, cel shading, expressive eyes',
  cartoon: 'clean 2D cartoon style, bold dark outlines, flat colors',
  '3d': 'stylized 3D CG animated feature film character render, soft global illumination',
};

/** Rótulo do estilo do retrato (niji-foto separado do niji pintado). */
export const portraitStyleOf = (style = ''): string => (styleKind(style) === 'niji' && NIJI_PHOTO.test(style) ? 'niji-foto' : styleKind(style));
/* 3D DE GAME (cinemática AAA, Tifa × Lara 31/12): "3D" com videogame/cutscene/AAA/Unreal é render realista e detalhado, não desenho animado estilo Pixar */
export const GAME_3D = /video\s?game|videogame|\bgames?\b|cutscene|\baaa\b|unreal/i;
/* sem a palavra c-a-r-t-o-o-n: styleKind leria o estilo como 2D */
export const GAME_3D_STYLE = 'hyper-detailed 3D AAA video game cinematic render (Unreal Engine 5 cutscene quality), photoreal materials and textures, volumetric light, depth of field, game-engine realism (not a stylized animated feature)';
/* só no RETRATO de pessoa: no cenário estas palavras punham um homem no salão vazio (Tifa × Lara, 31/12) */
export const GAME_3D_PEOPLE = 'realistic adult proportions, realistic skin with pores and sweat, strand-level hair, detailed fabric and leather, no oversized eyes';
export function styleWords(style = ''): string {
  const k = styleKind(style);
  if (k === '3d' && GAME_3D.test(style)) return GAME_3D_STYLE;
  if (k === 'photo') return 'photorealistic, cinematic';
  return k === 'niji' && NIJI_PHOTO.test(style) ? nijiPhotoStyle(style) : STYLE_WORDS[k];
}

export function sheetPrompt(c: Pick<LibraryCharacter, 'name' | 'look' | 'kind' | 'age' | 'gender' | 'entity'>, style = '', variant?: Pick<CharacterVariant, 'label' | 'look'>): string {
  const kindStyle = c.kind === 'cartoon' ? 'clean 2D cartoon style, consistent line art and flat colors' : c.kind === 'animal' ? 'consistent creature design' : c.kind === 'codigo' ? 'simple flat vector shapes, bold outlines, limited palette' : styleKind(style) !== 'photo' ? styleWords(style) : 'photorealistic';
  const tail = 'No text, no labels, no watermark.' + (style ? ` Style: ${style}` : '');
  const e = entityOf(c);
  if (e === 'prop') {
    return `Prop reference sheet of "${c.name}": ${c.look}. Three orthographic views of the SAME object — FRONT view, SIDE view and TOP (or back) view — plus one close-up of its most distinctive detail. ` +
      `Identical shape, materials, colors and wear in every view; a small human hand silhouette for scale. Plain light grey background, even studio light, sharp focus, ${kindStyle === 'photorealistic' ? 'photorealistic product render' : kindStyle}. ${tail}`;
  }
  if (e === 'location') {
    return `Location reference sheet of "${c.name}": ${c.look}. The SAME place shown in three panels: a WIDE establishing shot, the REVERSE angle from the opposite side, and a close DETAIL of a key element. ` +
      `Identical layout, architecture, furniture, props, colors and lighting (same time of day) in every panel, no people. ${kindStyle === 'photorealistic' ? 'cinematic photorealistic' : kindStyle}. ${tail}`;
  }
  const look = variant ? `${variant.look} (variation "${variant.label}" of the same person: same face and body as always — ${c.look})` : c.look;
  return `Character reference sheet of ${c.name}: ${look}${c.age && !variant ? `, age ${c.age}` : ''}. ` +
    'Same character shown as: full body FRONT view, full body SIDE view, full body BACK view, and three close-up headshots with neutral, happy and sad expressions. ' +
    `Identical face, hair, body proportions and outfit in every view. Plain light grey background, soft even studio light, sharp focus, ${kindStyle === 'photorealistic' ? 'photorealistic, natural beauty, ordinary real person' : kindStyle}. ` +
    `${tail} The character must NOT resemble any real celebrity or famous person.`;
}

/**
 * Gera a FOLHA com um executor de imagem real (ComfyUI, Wan2GP, API ou Google Flow), como a prévia de voz faz com a
 * narração: um projeto/cena descartáveis cujo visual é o pedido da folha. A imagem vira o `sheet` (ou a folha da variação).
 */
export async function generateCharacterSheet(s: Settings, executors: Partial<Record<Binding['type'], Executor>>, id: string, binding: Binding, log: (l: string) => void = () => {}, variantId?: string): Promise<LibraryCharacter> {
  const c = getCharacter(s, id);
  const variant = variantId ? c.variants?.find((v) => v.id === variantId) : undefined;
  if (variantId && !variant) throw new Error('variação não encontrada');
  const exec = executors[binding.type];
  if (!exec || !['comfyui', 'wan2gp', 'api', 'flow'].includes(binding.type)) throw new Error('a folha é gerada com ComfyUI, Wan2GP, API de imagem ou Google Flow');
  const dir = path.join(os.tmpdir(), 'filmforge-ref', `${id}-${Date.now()}`); /* fora do OneDrive: a sincronização travava arquivos (EPERM) */
  fs.mkdirSync(dir, { recursive: true });
  const prompt = sheetPrompt(c, '', variant);
  const project = { id: `char-${id}`, name: c.name, idea: prompt, videoType: 'custom', aspect: '16:9', targetDurationSec: 8, language: 'pt-BR', quality: 'standard', memories: [], scenes: [], createdAt: new Date().toISOString() } as unknown as Project;
  const scene = { id: 'c01', index: 1, title: c.name, narration: '', visualIntent: prompt, kind: 'image', durationSec: 4, status: {}, artifacts: {} } as Project['scenes'][number];
  project.scenes = [scene];
  const step: RouteStep = { id: 'image', kind: 'image', label: 'folha de referência', scope: 'scene', dependsOn: [], enabled: true, params: {}, retry: { max: 1, backoffMs: 0 }, timeoutSec: 900, bindings: [binding] };
  const ac = new AbortController(); const timer = setTimeout(() => ac.abort(), 900_000);
  try {
    log(`folha de ${c.name}${variant ? ` (${variant.label})` : ''}…`);
    const r = await exec({ project, projectDir: dir, step, binding, scene, sceneDir: dir, outDir: dir, settings: s, signal: ac.signal, log });
    const img = r.files.find((f) => IMG.test(f) && fs.existsSync(f));
    if (!img) throw new Error('o executor não devolveu imagem');
    return addCharacterImage(s, id, img, variant ? `variant:${variant.id}` : 'sheet');
  } finally { clearTimeout(timer); fs.rmSync(dir, { recursive: true, force: true }); }
}

/**
 * Pedido da IMAGEM DE REFERÊNCIA ÚNICA (função pura) — a que o vídeo usa: uma figura só, sem várias vistas, para o
 * MiniMax H3 ref2video não clonar o personagem. Cenário: plano geral sem pessoas. Objeto: o objeto sozinho.
 */
/** Aparência de um ANIMAL DE VERDADE (não antropomórfico): gato, cachorro, cavalo… */
/* só com marca EXPLÍCITA de bicho de verdade (quatro patas…); "gato hiper-realista" sozinho = personagem animal com roupa, em pé */
export const isRealAnimal = (look?: string): boolean => !!look && /four-legged|quadruped|on (?:all )?four (?:legs|paws)|natural (?:cat|feline|dog|canine|animal) body|\breal (?:cat|kitten|dog|puppy|animal)s?\b/i.test(look) && !/anthropomorphic|humanoid|human body|bipedal|standing upright/i.test(look);

export function referencePrompt(c: Pick<LibraryCharacter, 'name' | 'look' | 'kind' | 'age' | 'entity'>, style = '', fromSheet = false, textOnly = false): string {
  const kindStyle = c.kind === 'cartoon' ? 'clean 2D cartoon style' : c.kind === 'animal' ? 'consistent creature design, photorealistic textures' : c.kind === 'codigo' ? 'simple flat vector shapes' : styleKind(style) !== 'photo' ? styleWords(style) : 'photorealistic, cinematic';
  const sk = styleKind(style), semi = sk !== 'photo' && !NIJI_PHOTO.test(style), drawnStyle = sk === 'anime' || sk === 'cartoon';
  const tail = ` No text, no labels, no watermark.${style ? ` Style: ${style}.` : ''}`;
  const e = entityOf(c);
  if (e === 'prop') return `Single product ${semi ? 'cinematic still' : 'photo'} of "${c.name}": ${c.look}. ONE object only, centered, plain light grey background, soft even studio light, sharp focus, ${kindStyle}.${tail}`;
  if (e === 'location') return `Wide establishing shot of the place "${c.name}": ${c.look}. One single ${semi ? 'cinematic still' : 'photograph'} (not a collage, not panels), no people, natural cinematic light, ${kindStyle}.${tail}`;
  /* PERSONAGEM ANIMAL com roupa (padrão do remix "com gatos"): em pé como um ator, cabeça/pelagem/patas do bicho, roupa completa */
  if (e === 'character' && lookSpecies(c.look) !== 'human' && !isRealAnimal(c.look)) return `Full-body cinematic studio photograph of ${c.name}, a hyper-realistic animal character: ${c.look}${c.age ? `, age ${c.age}` : ''}. ` +
    `One single character alone in the center of the frame, standing upright like an actor in a natural pose, real animal head and face with photorealistic fur, whiskers and eyes, furry animal paws instead of hands, wearing the complete outfit described, whole figure visible from ears to shoes, ` +
    `plain empty light grey backdrop, soft even studio light, sharp focus, ultra-realistic.${style ? ` Style: ${style}.` : ''}${textOnly ? '' : ' No text, no labels, no watermark.'}`;
  /* ANIMAL DE VERDADE (novela de bichos): "standing… head to feet" puxava gato em pé como gente → pose natural do bicho */
  if (isRealAnimal(c.look)) return `Full-body photograph of ${c.name}, a real animal: ${c.look}. One single ultra-realistic animal alone in the center of the frame, natural animal anatomy and posture ` +
    `(on its four paws or sitting like a real animal, never standing upright like a person, no human body or hands), whole body visible from ears to tail, ` +
    `plain empty light grey backdrop, soft even studio light, sharp focus, photorealistic fur and eyes.${style ? ` Style: ${style}.` : ''}${textOnly ? '' : ' No text, no labels, no watermark.'}`;
  /* PERSONAGEM DESENHADO (2D, cartoon, anime, HQ): ilustração 2D chapada — "studio photograph, photorealistic" fazia um meio-termo 3D */
  if (e === 'character' && (c.kind === 'cartoon' || isDrawnLook(c.look) || drawnStyle)) return `${sk === 'anime' ? 'Modern 2D anime illustration' : 'Flat 2D cartoon illustration'} of ${c.name} standing alone in the center of the frame: ${c.look}${c.age ? `, age ${c.age}` : ''}. ` +
    `A single front-facing full-body figure from head to feet, hand-drawn 2D animation style with clean dark outlines, flat solid colors and simple cel shading, like a frame of a 2D animated series, plain empty light grey backdrop, neutral expression.` +
    `${style ? ` Style: ${style}.` : ''}${textOnly ? '' : ' One single figure, not a 3D render, not a photograph. No text, no labels, no watermark.'}`;
  /* gerador só de texto (Z-Image etc.): negações ("no multiple views", "sheet") puxavam justamente uma folha com
     rostos extras no canto → frase positiva, sem citar folha */
  if (textOnly) return `Full-body studio ${semi ? 'portrait render' : 'photograph'} of ${c.name} standing alone in the center of the frame: ${c.look}${c.age ? `, age ${c.age}` : ''}. ` +
    `A single front-facing full-body figure filling the frame from head to feet, neutral expression, plain empty light grey backdrop around the figure, soft even studio light, sharp focus, ${kindStyle}.${style ? ` Style: ${style}.` : ''}`;
  return `Reference portrait of ${c.name}: ${c.look}${c.age ? `, age ${c.age}` : ''}. EXACTLY ONE single figure, full body, front view, standing, neutral expression, ` +
    `plain light grey background, soft even studio light, sharp focus, ${kindStyle}. One person only: no multiple views, no turnaround, no duplicates, no reflections, no collage.` +
    (fromSheet ? ' The attached character sheet is ONLY the identity reference (face, fur/skin, hair, outfit, colors); draw a single new figure, not the sheet.' : '') +
    `${tail} The character must NOT resemble any real celebrity or famous person.`;
}

/**
 * Gera a imagem de referência ÚNICA do item (retrato de personagem, plano geral de cenário, foto de objeto) com um
 * executor de imagem e grava como `portrait` — vira a capa do item na biblioteca. Se o item já tem uma folha de várias
 * vistas (ex.: enviada pelo usuário), ela entra como referência de identidade.
 */
export async function generateReferenceImage(s: Settings, executors: Partial<Record<Binding['type'], Executor>>, id: string, binding: Binding, style = '', log: (l: string) => void = () => {}, flowKey = 'biblioteca', period?: string): Promise<LibraryCharacter> {
  const c = getCharacter(s, id);
  const exec = executors[binding.type];
  if (!exec || !['comfyui', 'wan2gp', 'api', 'flow'].includes(binding.type)) throw new Error('a referência é gerada com ComfyUI, Wan2GP, API de imagem ou Google Flow');
  const dir = path.join(os.tmpdir(), 'filmforge-ref', `${id}-${Date.now()}`); /* fora do OneDrive: a sincronização travava arquivos (EPERM) */
  fs.mkdirSync(path.join(dir, 'assets', 'user'), { recursive: true });
  const sheet = entityOf(c) === 'character' ? charFile(s, c, c.sheet) : undefined;
  /* só o Flow recebe a folha como imagem; ComfyUI/Wan2GP/API de imagem aqui são texto→imagem */
  const textOnly = binding.type !== 'flow';
  const prompt = referencePrompt(c, style, !!sheet && !textOnly, textOnly);
  /* o prompt fica gravado junto do item (o projeto junta em prompts/referencias.txt) */
  try { fs.writeFileSync(path.join(charDir(s, id), 'ref-prompt.txt'), `# referência · ${binding.type}${(binding as { workflow?: string }).workflow ? ' ' + (binding as { workflow?: string }).workflow : ''} · ${new Date().toISOString()}\n${prompt}\n`); } catch { /* só registro */ }
  const attachments: Attachment[] = [];
  if (sheet) {
    const rel = `sheet${path.extname(sheet).toLowerCase()}`;
    fs.copyFileSync(sheet, path.join(dir, 'assets', 'user', rel));
    attachments.push({ file: rel, kind: 'image', use: 'character', character: c.name, note: `folha de ${c.name} (só identidade)` });
    /* bíblia mínima: os executores (Flow, ref de elenco) só enviam a foto do personagem que está na bíblia */
    fs.writeFileSync(path.join(dir, 'assets', 'assets.md'), `## Personagens fixos\n- **${c.name}**: ${c.look}\n`);
  }
  /* flowKey: as referências usam o projeto do Flow da HISTÓRIA (um por história), não um novo por item */
  /* period: a época JÁ DECIDIDA no projeto ('none' = sem LoRA de época). Sem ela, o projeto temporário redetectava "anos 50" pelo
     texto do pedido (roupas de época) e punha a LoRA mesmo com a época desligada */
  const project = { id: `ref-${id}`, flowKey, ...(period ? { period } : {}), name: c.name, idea: prompt, videoType: 'custom', aspect: entityOf(c) === 'character' ? '9:16' : '16:9', targetDurationSec: 8, language: 'pt-BR', quality: 'standard', memories: [], scenes: [], attachments, createdAt: new Date().toISOString() } as unknown as Project;
  const scene = { id: 'r01', index: 1, title: c.name, narration: '', visualIntent: prompt, kind: 'image', durationSec: 4, status: {}, artifacts: {} } as Project['scenes'][number];
  project.scenes = [scene];
  const step: RouteStep = { id: 'image', kind: 'image', label: 'referência única', scope: 'scene', dependsOn: [], enabled: true, params: {}, retry: { max: 1, backoffMs: 0 }, timeoutSec: 420, bindings: [binding] };
  const ac = new AbortController(); const timer = setTimeout(() => ac.abort(), 900_000);
  try {
    log(`referência de ${c.name}${sheet ? ' (a partir da folha)' : ''}…`);
    const r = await exec({ project, projectDir: dir, step, binding, scene, sceneDir: dir, outDir: dir, settings: s, signal: ac.signal, log });
    const img = r.files.find((f) => IMG.test(f) && fs.existsSync(f));
    if (!img) throw new Error('o executor não devolveu imagem');
    const done = addCharacterImage(s, id, img, 'portrait');
    /* tipo do retrato (bicho de verdade × personagem): se a regra mudar, a etapa de referências refaz o retrato do projeto */
    done.portraitKind = isRealAnimal(c.look) ? 'real-animal' : 'character';
    done.portraitStyle = portraitStyleOf(style);
    fs.writeFileSync(path.join(charDir(s, id), 'character.json'), JSON.stringify(done, null, 2));
    return done;
  } finally { clearTimeout(timer); fs.rmSync(dir, { recursive: true, force: true }); }
}

/** Arquivo absoluto da referência única do item (retrato), senão da folha. */
export function referenceFile(s: Settings, c: LibraryCharacter): string | undefined {
  return charFile(s, c, c.portrait) ?? charFile(s, c, c.sheet);
}

/** Cópia congelada para o projeto (função pura); com variação, a aparência dela vence a padrão. */
export const toProjectCharacter = (c: LibraryCharacter, variantId?: string): ProjectCharacter => {
  const v = variantId ? c.variants?.find((x) => x.id === variantId || slugChar(x.label) === slugChar(variantId)) : undefined;
  return { id: c.id, name: c.name, look: v ? `${v.look} (variação "${v.label}"; rosto e corpo de sempre: ${c.look})` : c.look, kind: c.kind, voice: c.voice, code: c.code, description: c.description,
    entity: c.entity, variant: v?.label, prefer3d: c.prefer3d && c.models?.length ? true : undefined };
};

/** Grava o rig articulado (já validado) no item da biblioteca. */
export function setCharacterRig(s: Settings, id: string, rig: Rig | null): LibraryCharacter {
  const c = getCharacter(s, id);
  const f = path.join(charDir(s, id), 'rig.json');
  if (rig) { saveRigFile(charDir(s, id), rig); c.rig = 'rig.json'; }
  else { try { fs.rmSync(f, { force: true }); } catch { /* sem arquivo */ } delete c.rig; }
  c.updatedAt = new Date().toISOString();
  fs.writeFileSync(path.join(charDir(s, id), 'character.json'), JSON.stringify(c, null, 2));
  return c;
}

/** Grava a miniatura automática do item (thumb.png). */
export function setCharacterThumb(s: Settings, id: string, png: string): LibraryCharacter {
  const c = getCharacter(s, id);
  fs.copyFileSync(png, path.join(charDir(s, id), 'thumb.png'));
  c.thumb = 'thumb.png';
  fs.writeFileSync(path.join(charDir(s, id), 'character.json'), JSON.stringify(c, null, 2));
  return c;
}

/** O item tem alguma imagem para mostrar (folha, retrato, referência ou miniatura)? */
export const hasPicture = (s: Settings, c: LibraryCharacter) => !!(charFile(s, c, c.sheet) || charFile(s, c, c.portrait) || (c.images ?? []).some((f) => charFile(s, c, f)) || charFile(s, c, c.thumb));

/** Rig do item (ou undefined). */
export function readCharacterRig(s: Settings, c: Pick<LibraryCharacter, 'id' | 'rig' | 'name'>): Rig | undefined {
  const f = charFile(s, c, c.rig);
  if (!f) return undefined;
  try { return normalizeRig(JSON.parse(fs.readFileSync(f, 'utf8')), c.name); } catch { return undefined; }
}

/** Membro do elenco a partir do personagem (voz de referência, voz de API e descrição). */
export function castFromCharacter(c: Pick<LibraryCharacter, 'name' | 'look' | 'voice'>): CastMember {
  return { speaker: c.name, refAudio: c.voice?.refAudio, voice: c.voice?.apiVoice, description: [c.look, c.voice?.description && `voz: ${c.voice.description}`].filter(Boolean).join(' — ') || undefined };
}

/**
 * Bíblia do projeto (assets/assets.md) com os itens da biblioteca: "Personagens fixos", "Cenários fixos",
 * "Objetos fixos" e "Vozes". Mantém o que já existe e acrescenta só quem falta (função pura sobre o texto).
 */
export function mergeBible(md: string, chars: Array<Pick<ProjectCharacter, 'name' | 'look' | 'voice' | 'entity'>>): string {
  let out = md.trim() ? md.replace(/\s+$/, '') + '\n' : '# Bíblia do projeto\n';
  const section = (title: string, lines: string[]) => {
    if (!lines.length) return;
    const re = new RegExp(`^#+\\s*${title}[^\\n]*$`, 'im');
    const m = re.exec(out);
    if (!m) { out += `\n## ${title}\n${lines.join('\n')}\n`; return; }
    const start = m.index + m[0].length;
    const rest = out.slice(start);
    const end = rest.search(/\n#+\s/);
    const body = end < 0 ? rest : rest.slice(0, end);
    const add = lines.filter((l) => { const name = /\*\*([^*]+)\*\*/.exec(l)?.[1]?.toLowerCase(); return name && !body.toLowerCase().includes(`**${name}**`); });
    if (!add.length) return;
    const insertAt = start + (end < 0 ? rest.length : end);
    out = out.slice(0, insertAt).replace(/\s+$/, '') + '\n' + add.join('\n') + '\n' + out.slice(insertAt);
  };
  const of = (e: LibraryEntity) => chars.filter((c) => (c.entity ?? 'character') === e);
  section('Personagens fixos', of('character').map((c) => `- **${c.name}**: ${c.look}`));
  section('Cenários fixos', of('location').map((c) => `- **${c.name}**: ${c.look}`));
  section('Objetos fixos', of('prop').map((c) => `- **${c.name}**: ${c.look}`));
  section('Vozes', of('character').filter((c) => c.voice?.description).map((c) => `- **${c.name}**: ${c.voice!.description}`));
  return out;
}

/**
 * Aplica os itens da biblioteca a um projeto recém-criado (antes de gravar o project.json):
 * copia folhas como referência, completa elenco e bíblia e congela a lista.
 * `variants`: nome ou id do personagem → id/rótulo da variação usada neste projeto (episódio).
 */
/**
 * Bíblia refeita do zero: tira do projeto os itens que a bíblia ANTERIOR deste projeto criou na biblioteca (tag 'bíblia' +
 * id do projeto) — a folha da "praia ao pôr do sol" que o 4B inventou no 1º teste do mangá ficava como anexo de referência e
 * todo modelo, a cada nova tentativa, copiava a praia de volta. Os itens continuam na biblioteca; só deixam o projeto.
 * Itens escolhidos pelo usuário (sem essas tags) ficam. Devolve quantos saíram.
 */
export function dropBibleItems(s: Settings, p: Project): number {
  const mine = new Set(listCharacters(s).filter((c) => (c.tags ?? []).includes('bíblia') && (c.tags ?? []).includes(p.id)).map((c) => c.id));
  if (!mine.size) return 0;
  const before = (p.attachments?.length ?? 0) + (p.characters?.length ?? 0);
  const ownFile = (file: string) => { const m = /^(?:characters|locations|props)\/([^/.]+)\.[a-z0-9]+$/i.exec(file); return !!m && mine.has(m[1]!); };
  if (p.attachments) p.attachments = p.attachments.filter((a) => !ownFile(a.file));
  if (p.characters) p.characters = p.characters.filter((x) => !mine.has(x.id));
  return before - ((p.attachments?.length ?? 0) + (p.characters?.length ?? 0));
}

/** Máximo de itens da biblioteca ligados a um projeto. */
export const MAX_PROJECT_ITEMS = 40;
/** Ordem estável: personagens, depois cenários, depois objetos (função pura). */
export function byEntityPriority<T extends Pick<LibraryCharacter, 'entity'>>(items: T[]): T[] {
  const rank = (x: T) => { const e = x.entity ?? 'character'; return e === 'character' ? 0 : e === 'location' ? 1 : 2; };
  return items.map((x, i) => [x, i] as const).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([x]) => x);
}
export function applyCharacters(s: Settings, p: Project, projectDir: string, ids: string[], variants: Record<string, string> = {}): { warnings: string[] } {
  const warnings: string[] = [];
  const chars: LibraryCharacter[] = [];
  /* personagens antes de cenários/objetos e teto de MAX_PROJECT_ITEMS: com o teto antigo de 24 na ordem de chegada, a parte 2
     (13 personagens + 3 cenários + 8 objetos da parte 1) cortava os personagens NOVOS (Marcão, Sérgio, Otávio) — sem retrato, o Guru inventava outro rosto */
  const all: LibraryCharacter[] = [];
  for (const id of [...new Set(ids)]) { try { all.push(getCharacter(s, id)); } catch { warnings.push(`item da biblioteca não encontrado: ${id}`); } }
  /* mesmo nome duas vezes (a parte 2 criou HELENA-6 ao lado da HELENA da parte 1, cada uma com um retrato): vale a PRIMEIRA —
     o retrato do projeto é por nome e a última sobrescrevia o rosto da parte 1 */
  const seen = new Set<string>();
  const uniq = byEntityPriority(all).filter((c) => { const k = `${entityOf(c)}:${normName(c.name)}`; if (seen.has(k)) { warnings.push(`${c.name} repetido na biblioteca (${c.id}) — usando o primeiro`); return false; } seen.add(k); return true; });
  chars.push(...uniq.slice(0, MAX_PROJECT_ITEMS));
  if (uniq.length > MAX_PROJECT_ITEMS) warnings.push(`${uniq.length - MAX_PROJECT_ITEMS} item(ns) da biblioteca ficaram de fora (máximo ${MAX_PROJECT_ITEMS})`);
  if (!chars.length) return { warnings };
  const atts: Attachment[] = [...(p.attachments ?? [])];
  const cast: CastMember[] = [...(p.cast ?? [])];
  const frozen: ProjectCharacter[] = [];
  for (const c of chars) {
    const e = entityOf(c);
    const vKey = variants[c.id] ?? variants[c.name] ?? Object.entries(variants).find(([k]) => slugChar(k) === slugChar(c.name))?.[1];
    const pc = toProjectCharacter(c, vKey);
    if (vKey && !pc.variant) warnings.push(`${c.name}: variação "${vKey}" não existe na biblioteca — usando a aparência padrão`);
    frozen.push(pc);
    const v = pc.variant ? c.variants?.find((x) => x.label === pc.variant) : undefined;
    /* personagem: o RETRATO de pessoa única vem antes da folha de várias vistas — com a folha (frente/perfil/costas) como
       referência, o MiniMax H3 ref2video criava CLONES do personagem na cena */
    const img = (v ? charFile(s, c, v.sheet) : undefined)
      ?? (e === 'character' ? charFile(s, c, c.portrait) ?? charFile(s, c, c.sheet) : charFile(s, c, c.sheet) ?? charFile(s, c, c.portrait));
    if (img) {
      const folder = e === 'character' ? 'characters' : e === 'location' ? 'locations' : 'props';
      fs.mkdirSync(path.join(projectDir, 'assets', 'user', folder), { recursive: true });
      const rel = `${folder}/${c.id}${path.extname(img).toLowerCase()}`;
      fs.copyFileSync(img, path.join(projectDir, 'assets', 'user', rel));
      const label = e === 'character' ? `${c.sheet || v?.sheet ? 'Folha de personagem' : 'Retrato'} de ${c.name}${pc.variant ? ` (${pc.variant})` : ''}` : e === 'location' ? `Folha do cenário "${c.name}" (mesmo lugar em todas as cenas)` : `Folha do objeto "${c.name}" (três vistas)`;
      if (!atts.some((a) => a.file === rel)) atts.push(e === 'character'
        ? { file: rel, kind: 'image', use: 'character', character: c.name, note: `${label} (biblioteca): ${pc.look}` }
        : { file: rel, kind: 'image', use: 'reference', note: `${label} (biblioteca): ${pc.look}` });
    } else if (e === 'character' && !c.models?.length) warnings.push(`${c.name} ainda não tem folha de personagem — o app gera um retrato na primeira cena`);
    /* modelos 3D: vão para assets/user/models/<id>/ e entram como referência das cenas por código */
    const models: string[] = [];
    for (const m of c.models ?? []) {
      const src = charFile(s, c, m); if (!src) continue;
      const dst = path.join(projectDir, 'assets', 'user', 'models', c.id);
      fs.mkdirSync(dst, { recursive: true });
      fs.copyFileSync(src, path.join(dst, m));
      if (/\.gltf$/i.test(m)) for (const f of fs.readdirSync(path.dirname(src))) if (/\.(bin|png|jpe?g|webp|ktx2)$/i.test(f) && !/^(sheet|portrait|variant-|extra-)/.test(f)) fs.copyFileSync(path.join(path.dirname(src), f), path.join(dst, f));
      const rel = `models/${c.id}/${m}`;
      models.push(`assets/user/${rel}`);
      if (!atts.some((a) => a.file === rel)) atts.push({ file: rel, kind: 'other', use: 'reference', note: `Modelo 3D de "${c.name}" (biblioteca) para cenas por código: carregue com Three.js (GLTFLoader para .glb/.gltf, OBJLoader ou FBXLoader) e use sempre este modelo para ${c.name}` });
    }
    if (models.length) pc.models = models;
    const rig = readCharacterRig(s, c);
    if (rig) {
      const st = stageRig(projectDir, c.id, rig, c.name);
      pc.rig = st.script;
    }
    if (e === 'character' && !cast.some((m) => m.speaker.toLowerCase() === c.name.toLowerCase())) cast.push(castFromCharacter({ ...c, look: pc.look, voice: c.voice && { ...c.voice, refAudio: voiceFile(s, c) } }));
  }
  p.attachments = atts.length ? atts : undefined;
  p.cast = cast.length ? cast : undefined;
  p.characters = frozen;
  const bibleFile = path.join(projectDir, 'assets', 'assets.md');
  fs.mkdirSync(path.dirname(bibleFile), { recursive: true });
  /* grava SÓ se mudou: regravar igual deixava a bíblia "mais nova" que o plano de cenas e, ao retomar, o motor
     refazia refs + plano de cenas (cenas novas = todos os clipes prontos perdiam o cache) */
  const before = fs.existsSync(bibleFile) ? fs.readFileSync(bibleFile, 'utf8') : '';
  const merged = mergeBible(before, p.characters);
  if (merged !== before) fs.writeFileSync(bibleFile, merged);
  return { warnings };
}

/* ───────── bíblia → biblioteca (agentes criam personagens/cenários e eles ficam para reutilizar) ───────── */

/** Linhas "- **Nome**: texto" de TODAS as seções com esse título (função pura). */
export function bibleSection(md: string, titles: RegExp): Array<{ name: string; look: string }> {
  const out: Array<{ name: string; look: string }> = [];
  const seen = new Set<string>();
  const heads = new RegExp(`^#+\\s*(?:${titles.source})[^\\n]*$`, 'gim');
  for (const m of md.matchAll(heads)) {
    const lineEnd = md.indexOf('\n', m.index!);
    if (lineEnd < 0) continue;
    const rest = md.slice(lineEnd + 1).split('\n');
    const end = rest.findIndex((l) => /^#+\s/.test(l));
    for (const l of end < 0 ? rest : rest.slice(0, end)) {
      const item = /^\s*[-*]\s*\*\*([^*]+)\*\*\s*[:—-]\s*(.+)$/.exec(l);
      if (!item) continue;
      const name = item[1]!.trim().replace(/:$/, '');
      /* "- **Nenhum objeto**: nenhuma referência…" não é item (virava objeto na biblioteca) */
      if (!name || !item[2]!.trim() || seen.has(name.toLowerCase()) || /^(nenhum|nenhuma|none|n\/a|sem\s)/i.test(name)) continue;
      seen.add(name.toLowerCase());
      out.push({ name, look: item[2]!.trim() });
    }
  }
  return out;
}

/** Blocos de "## Desenho em código": "- **Nome**: …" ou "### Nome" + parágrafo (função pura). */
export function bibleCodeBlocks(md: string): Map<string, string> {
  const out = new Map<string, string>();
  const at = md.search(/^#+\s*Desenho em c[óo]digo/im);
  if (at < 0) return out;
  const rest = md.slice(at).split('\n').slice(1);
  let cur: string | undefined;
  let buf: string[] = [];
  const flush = () => { if (cur && buf.length) { const t = buf.join('\n').trim(); if (t) out.set(cur, t.slice(0, 1400)); } cur = undefined; buf = []; };
  for (const line of rest) {
    if (/^#+\s/.test(line) && !/^#+\s*Desenho em c[óo]digo/i.test(line)) { flush(); continue; }
    const item = /^\s*[-*]\s*\*\*([^*]+)\*\*\s*[:—-]\s*(.+)$/.exec(line);
    if (item) { flush(); out.set(item[1]!.trim().replace(/:$/, ''), item[2]!.trim()); continue; }
    const sub = /^###\s+(.+)$/.exec(line);
    if (sub) { flush(); cur = sub[1]!.trim(); continue; }
    if (cur) buf.push(line);
  }
  flush();
  return out;
}

const normName = (s: string) => s.trim().toLowerCase();
const portraitOf = (projectDir: string, name: string) =>
  path.join(projectDir, 'assets', 'characters', `${name.normalize('NFD').replace(/['-?]/g, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'personagem'}.png`);

/**
 * Depois da bíblia (asset_design), salva na BIBLIOTECA os personagens, cenários e objetos que o agente criou
 * (com voz e desenho em código), liga os itens ao projeto e congela a lista — o próximo vídeo reaproveita.
 * Idempotente: procura por nome + tipo antes de criar; não sobrescreve o que o usuário editou.
 */
export function syncBibleToLibrary(s: Settings, p: Project, projectDir: string, log: (l: string) => void = () => {}): { created: number; linked: number; characters: number; locations: number; props: number; warnings: string[] } {
  const file = path.join(projectDir, 'assets', 'assets.md');
  const setsFile = path.join(projectDir, 'assets', 'sets.md');
  const empty = { created: 0, linked: 0, characters: 0, locations: 0, props: 0, warnings: [] as string[] };
  if (!fs.existsSync(file) && !fs.existsSync(setsFile)) return empty;
  const parts = [file, setsFile].filter((f) => fs.existsSync(f)).map((f) => fs.readFileSync(f, 'utf8'));
  const sectionAll = (re: RegExp) => {
    const seen = new Set<string>();
    return parts.flatMap((text) => bibleSection(text, re)).filter((x) => (seen.has(normName(x.name)) ? false : (seen.add(normName(x.name)), true)));
  };
  const voices = new Map(sectionAll(/Vozes/).map((x) => [normName(x.name), x.look]));
  const codes = new Map<string, string>();
  for (const text of parts) for (const [k, v] of bibleCodeBlocks(text)) if (!codes.has(normName(k))) codes.set(normName(k), v);
  const groups: Array<[LibraryEntity, RegExp, string]> = [
    ['character', /Personagens fixos/, 'personagem'],
    ['location', /Cen[áa]rios(?: fixos)?|Locais/, 'cenário'],
    ['prop', /Objetos(?: fixos)?|Props/, 'objeto'],
  ];
  const ids = new Set<string>((p.characters ?? []).map((c) => c.id));
  let created = 0;
  for (const [entity, re, noun] of groups) {
    for (const item of sectionAll(re)) {
      const all = listCharacters(s, entity);
      const found = findByName(all.filter((x) => (x.tags ?? []).includes(p.id)), item.name, entity) ?? findByName(all, item.name, entity);
      /* mesmo nome, outra pessoa (ex.: "Helena" arquiteta de 29 anos × "Helena" fazendeira de 65): não reaproveita
         o item de outro projeto — senão o retrato dele entrava como referência e a idade/rosto saíam errados */
      const lib = found && !(found.tags ?? []).includes(p.id) && lookConflict(found.look, item.look, entity) ? undefined : found;
      if (found && !lib) { log(`biblioteca: "${item.name}" já existe com outra aparência — criado um item novo para este projeto`); ids.delete(found.id); if (p.characters) p.characters = p.characters.filter((x) => x.id !== found.id);
        /* o retrato e as fotos do outro item que já estavam no projeto saem junto — senão o item novo herdava o rosto antigo */
        if (entity === 'character') {
          const old = portraitOf(projectDir, item.name);
          try { if (fs.existsSync(old)) fs.renameSync(old, old.replace(/\.png$/i, `.${found.id}-outro.png`)); } catch { /* opcional */ }
          if (p.attachments) p.attachments = p.attachments.filter((x) => !(x.use === 'character' && x.character && normName(x.character) === normName(item.name)));
        }
      }
      if (lib) {
        ids.add(lib.id);
        /* completa voz/desenho que faltavam, sem tocar no que já existe */
        const voice = entity === 'character' ? (lib.voice?.description ? undefined : voices.get(normName(item.name))) : undefined;
        const code = lib.code ? undefined : codes.get(normName(item.name));
        if (voice || code) {
          saveCharacter(s, { ...lib, voice: voice ? { ...lib.voice, description: voice } : lib.voice, code: code ?? lib.code });
          log(`biblioteca: ${noun} "${item.name}" atualizado com ${voice ? 'voz' : 'desenho em código'}`);
        }
        continue;
      }
      const code = codes.get(normName(item.name));
      const c = saveCharacter(s, {
        name: item.name, look: item.look, entity,
        kind: entity === 'character' ? (code ? 'codigo' : 'pessoa') : 'outro',
        code, voice: entity === 'character' && voices.get(normName(item.name)) ? { description: voices.get(normName(item.name)) } : undefined,
        tags: ['bíblia', p.id],
      });
      ids.add(c.id); created++;
      log(`biblioteca: ${noun} "${item.name}" salvo${code ? ' (desenho em código)' : ''}${voices.get(normName(item.name)) ? ' com voz' : ''}`);
    }
  }
  const counts = { characters: 0, locations: 0, props: 0 };
  for (const id of ids) { try { const c = getCharacter(s, id); if (entityOf(c) === 'character') counts.characters++; else if (entityOf(c) === 'location') counts.locations++; else counts.props++; } catch { /* item removido */ } }
  if (!ids.size) return { ...empty, ...counts };
  /* congela no projeto, copia folhas/modelos e completa elenco/bíblia (rotina que já existe) */
  const res = applyCharacters(s, p, projectDir, [...ids], {});
  /* retratos gerados durante a produção ficam na biblioteca para o próximo projeto */
  for (const pc of p.characters ?? []) {
    if ((pc.entity ?? 'character') !== 'character') continue;
    const lib = findByName(listCharacters(s, 'character'), pc.name, 'character');
    if (lib && !lib.portrait) {
      const portrait = portraitOf(projectDir, pc.name);
      if (fs.existsSync(portrait)) { try { addCharacterImage(s, lib.id, portrait, 'portrait'); } catch { /* opcional */ } }
    }
  }
  return { created, linked: ids.size, ...counts, warnings: res.warnings.filter((w) => !/ainda não tem folha/.test(w)) };
}

/** Época da roupa descrita: "modern" (terno, blazer, relógio de pulso, jeans, tênis, celular), "period" (faroeste,
 *  uniforme antigo, medieval, vitoriano…) ou undefined quando o texto não diz ou diz as duas coisas. Função pura. */
export function lookEra(t: string): 'modern' | 'period' | undefined {
  const s = t.toLowerCase();
  const modern = /\b(suits?|blazers?|necktie|neck tie|tie|wristwatch|watch|jeans|sneakers?|hoodie|t-shirt|tee|smartphone|cell ?phone|sunglasses|terno|gravata|rel[oó]gio de pulso|t[eê]nis|celular|business|office)\b/.test(s);
  const period = /\b(frock coat|waistcoat|vest|duster coat|cowboy|wide-brimmed|stetson|riding boots|spurs|buckskin|moccasins|bonnet|corset|petticoat|hoop skirt|cavalry|uniform coat|epaulets?|revolver|holster|cartridge belt|musket|toga|armou?r|chainmail|cloak|tunic|victorian|colonial|medieval|frontier|western|19th[- ]century|18th[- ]century|1[5-8]\d\ds|sobrecasaca|colete|espartilho|faroeste|armadura)\b/.test(s);
  return modern === period ? undefined : modern ? 'modern' : 'period';
}

/** A aparência da bíblia descreve OUTRA pessoa/coisa que o item da biblioteca? (idades distantes ou quase nenhuma palavra em comum) */
/** Espécie de uma aparência: "human", "cat", "anthro-cat", "dog"… (função pura). */
export function lookSpecies(t: string): string {
  const s = t.toLowerCase();
  const groups: Array<[string, RegExp]> = [['cat', /\b(cats?|kittens?|feline|tabby|abyssinian|siamese|persian|shorthair|maine coon)\b/], ['dog', /\b(dogs?|pupp(y|ies)|canine|retriever|terrier|poodle|bulldog)\b/],
    ['horse', /\b(horses?|pony|ponies|equine)\b/], ['rabbit', /\b(rabbits?|bunn(y|ies))\b/], ['bird', /\b(birds?|parrots?|owls?|eagles?)\b/], ['fox', /\b(fox|foxes)\b/], ['wolf', /\b(wol(f|ves)|werewol(f|ves))\b/],
    ['lizard', /\b(lizards?|reptil(e|ian)|scaled)\b/], ['spider', /\b(spiders?|arachnid)\b/], ['robot', /\b(robots?|android|cyborg)\b/]];
  const hit = groups.find(([, re]) => re.test(s));
  if (!hit) return 'human';
  return (/anthropomorphic|humanoid|bipedal/.test(s) ? 'anthro-' : '') + hit[0];
}

/** Tom do cabelo descrito (preto, loiro, castanho, ruivo, grisalho…), em grupos — undefined quando o texto não diz. */
/** A aparência descreve um personagem DESENHADO (2D, cartoon, anime, HQ)? */
export function isDrawnLook(t: string): boolean {
  return /\b(2d|flat|cartoon|anime|manga|cel[- ]shad\w*|comic|hand[- ]drawn|animated|illustrat\w*|desenho|animação)\b/i.test(t) && !/\b3d\b|pixar|cgi/i.test(t);
}

const TONE_WORDS: Array<[RegExp, string]> = [
  [/\b(red|crimson|scarlet|burgundy|vermelh\w*|carmim|bord[oô])\b/, 'red'], [/\b(green|emerald|olive|verde|esmeralda)\b/, 'green'],
  [/\b(blue|navy|teal|azul|marinho)\b/, 'blue'], [/\b(black|preto|preta|negro)\b/, 'black'], [/\b(white|ivory|cream|branc\w*|creme|marfim)\b/, 'white'],
  [/\b(pink|rosa)\b/, 'pink'], [/\b(yellow|mustard|amarel\w*|mostarda)\b/, 'yellow'], [/\b(purple|violet|lilac|roxo|roxa|lil[aá]s)\b/, 'purple'],
  [/\b(brown|tan|beige|marrom|bege|caramelo)\b/, 'brown'], [/\b(gr[ae]y|cinza|grafite)\b/, 'grey'], [/\b(orange|laranja)\b/, 'orange'],
];
/** cor da PEÇA PRINCIPAL (vestido/terno/jaqueta/casaco…): a palavra de cor logo antes da peça (função pura) */
export function garmentTone(t: string): string | undefined {
  const low = t.toLowerCase();
  const m = /((?:[\wà-ÿ-]+\s+){0,4})(dress|gown|suit|jacket|coat|blazer|cardigan|sweater|vestido|terno|jaqueta|casaco|palet[oó])\b/.exec(low)
    ?? /(vestido|terno|jaqueta|casaco|palet[oó])((?:\s+[\wà-ÿ-]+){0,4})/.exec(low);
  if (!m) return undefined;
  const near = (m[1] ?? '') + ' ' + (m[2] ?? '');
  return TONE_WORDS.find(([re]) => re.test(near))?.[1];
}
/** tipo de penteado: preso (coque/rabo) × curto × longo solto (função pura) */
export function hairShape(t: string): string | undefined {
  const low = t.toLowerCase();
  if (/\b(chignon|bun|updo|coque|rabo de cavalo|ponytail|topknot)\b/.test(low)) return 'preso';
  if (/\b(short|curto|curta|pixie|bob|cropped|buzz)\b[^.,;]{0,30}\b(hair|cabelo)|\b(hair|cabelo)\b[^.,;]{0,20}\b(short|curto|curta)\b/.test(low)) return 'curto';
  if (/\b(long|longo|longa|waist-length|shoulder-length)\b[^.,;]{0,30}\b(hair|cabelo)|\b(hair|cabelo)\b[^.,;]{0,20}\b(long|longo|longa)\b/.test(low)) return 'longo';
  return undefined;
}
export function hairTone(t: string): string | undefined {
  const m = /\b([a-z-]+(?:\s+[a-z-]+){0,3})\s+hair\b/i.exec(t) ?? /\bcabelos?\s+([a-zà-ú\s-]{3,40})/i.exec(t);
  if (!m) return undefined;
  const s = m[1]!.toLowerCase();
  const tones: Array<[string, RegExp]> = [
    ['blonde', /blond|golden|platinum|loir/], ['red', /\bred\b|ginger|auburn|copper|ruiv/], ['white', /white|grey|gray|silver|grisalh|branc/],
    ['brown', /brown|chestnut|brunette|castanh/], ['black', /black|\bjet\b|dark|pret|escur/], ['pink', /\bpink\b|\brosa\b/], ['blue', /\bblue\b|\bazul\b/],
  ];
  for (const [k, re] of tones) if (re.test(s)) return k;
  return undefined;
}

/** cor dos olhos pela descrição (azul, verde, mel, cinza, castanho); undefined = não diz. Função pura. */
export function eyeTone(t: string): string | undefined {
  const m = /\b([a-z-]+(?:\s+[a-z-]+){0,3})\s+eyes\b/i.exec(t) ?? /\bolhos\s+([a-zà-ú\s-]{3,30})/i.exec(t);
  if (!m) return undefined;
  const w = m[1]!.toLowerCase();
  const tones: Array<[string, RegExp]> = [['blue', /blue|azu/], ['green', /green|emerald|verde/], ['hazel', /hazel|amber|honey|\bmel\b/], ['gray', /gr[ae]y|steel|cinz/], ['brown', /brown|dark|black|castanh|escur|pret/]];
  for (const [k, re] of tones) if (re.test(w)) return k;
  return undefined;
}
/** tom de pele pela descrição: 'light' (clara), 'medium' (morena, oliva, bronzeada), 'dark' (negra); undefined = não diz. Função pura. */
export function skinTone(t: string): string | undefined {
  if (/\b(fair|pale|porcelain|light)(?:[- ]skinned|\s+(?:\w+\s+)?skin)|\bcaucasian\b|pele (?:clara|branca)/i.test(t)) return 'light';
  if (/\b(dark|deep|ebony|black)(?:[- ]skinned|\s+(?:\w+\s+)?skin)|\bpele (?:negra|escura)/i.test(t)) return 'dark';
  if (/\b(olive|tan|tanned|light-tan|bronze|brown|caramel)(?:[- ]skinned|\s+(?:\w+\s+)?skin)|\bpele (?:morena|bronzeada|parda)/i.test(t)) return 'medium';
  return undefined;
}
/** físico pela descrição: 'slim' (magra, esguia) × 'muscular' (musculosa, forte, corpulenta); undefined = não diz */
export function lookBuild(t: string): 'slim' | 'muscular' | undefined {
  const s = t.toLowerCase();
  if (/\b(very |extremely |highly )?(muscular|muscled|bodybuilder|ripped|brawny|burly|heavily built|heavy[- ]set|powerfully built|massive (arms|shoulders)|musculos[oa]|marombad[oa]|bombad[oa])\b/.test(s)) return 'muscular';
  if (/\b(slender|slim|skinny|thin|petite|willowy|delicate build|magr[oa]|esgui[oa]|franzin[oa])\b/.test(s)) return 'slim';
  return undefined;
}

export function lookConflict(a: string | undefined, b: string | undefined, entity: LibraryEntity = 'character'): boolean {
  if (!a?.trim() || !b?.trim()) return false;
  /* espécie diferente (mulher × gata; gato antropomórfico × gato de verdade) = outro personagem */
  if (entity === 'character' && lookSpecies(a) !== lookSpecies(b)) return true;
  const age = (t: string) => { const m = /\b(\d{1,3})[- ]year[- ]old\b|\b(\d{1,3}) (?:anos|years old)\b/i.exec(t); return m ? Number(m[1] ?? m[2]) : undefined; };
  const x = age(a), y = age(b);
  /* 32 × 40 anos passava como a mesma pessoa (o RAFAEL pai de 40 herdou o Rafael de 32 de outro projeto, com retrato de adolescente) */
  if (x !== undefined && y !== undefined && Math.abs(x - y) > 5) return true;
  if (entity === 'character') {
    /* cabelo de outra cor (preto × loiro…) = outro personagem: a "Clara" loira de outro projeto não pode virar a CLARA de cabelo preto */
    const x1 = hairTone(a), y1 = hairTone(b);
    if (x1 && y1 && x1 !== y1) return true;
    /* olhos e pele de outra cor = outra pessoa (a SOFIA de olhos cor de mel e pele clara virou a Sofia morena de olhos escuros de outro projeto) */
    const e1 = eyeTone(a), e2 = eyeTone(b);
    if (e1 && e2 && e1 !== e2) return true;
    const s1 = skinTone(a), s2 = skinTone(b);
    if (s1 && s2 && s1 !== s2) return true;
    /* estilo de arte: personagem desenhado (2D, cartoon, anime, HQ) × personagem fotográfico */
    const drawn = isDrawnLook;
    if (drawn(a) !== drawn(b)) return true;
    /* época da roupa: o LUCAS de terno de um drama de hoje não pode virar o LUCAS de colete e chapéu do faroeste */
    const ea = lookEra(a), eb = lookEra(b);
    if (ea && eb && ea !== eb) return true;
    /* físico oposto: a LOIRA magra de moletom de outro projeto não pode virar a LOIRA "bem musculosa" lutadora */
    const ba = lookBuild(a), bb = lookBuild(b);
    if (ba && bb && ba !== bb) return true;
    /* roupa principal de outra cor e penteado de outro tipo: a LENORE de vestido verde e coque (outro projeto) entrava como
       retrato da LENORE de vestido vermelho e cabelo curto cacheado — o LTX MSR alternava as duas roupas entre as cenas */
    const ga = garmentTone(a), gb = garmentTone(b);
    if (ga && gb && ga !== gb) return true;
    const ha = hairShape(a), hb = hairShape(b);
    if (ha && hb && ha !== hb) return true;
  }
  const words = (t: string) => new Set(t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/).filter((w) => w.length > 3));
  const A = words(a), B = words(b);
  if (A.size < 4 || B.size < 4) return false;
  let both = 0; for (const w of A) if (B.has(w)) both++;
  return both / Math.min(A.size, B.size) < 0.15;
}

const PLAN = new Set(['brief', 'script', 'scene_plan', 'asset_design', 'ideation']);const CODE = new Set(['code_scene', 'motion_graphics', 'free']);
const VISUAL = new Set(['image', 'video', 'thumbnail']);

/** O item é citado na cena? (nome ou palavra do nome com 3+ letras no título, visual, narração ou fala) */
export function inScene(name: string, scene?: Pick<Scene, 'title' | 'visualIntent' | 'narration' | 'speaker'>): boolean {
  if (!scene) return false;
  const text = slugChar([scene.title, scene.visualIntent, scene.narration, scene.speaker].filter(Boolean).join(' '));
  const full = slugChar(name);
  if (text.includes(full)) return true;
  return full.split('-').some((w) => w.length > 3 && text.split('-').includes(w));
}

/** Bloco da biblioteca para o prompt de cada etapa (função pura). Cenários/objetos só entram nas cenas que os citam. */
export function charactersPrompt(p: Pick<Project, 'characters'> & Partial<Pick<Project, 'continuationOf'>>, stepKind: string, scene?: Pick<Scene, 'title' | 'visualIntent' | 'narration' | 'speaker'>): string {
  const all = p.characters ?? [];
  if (!all.length) return '';
  const cs = all.filter((c) => (c.entity ?? 'character') === 'character');
  const locs = all.filter((c) => c.entity === 'location');
  const props = all.filter((c) => c.entity === 'prop');
  if (PLAN.has(stepKind)) {
    const parts: string[] = [];
    if (cs.length) {
      const lines = cs.map((c) => `- **${c.name}** (${c.kind}${c.variant ? `, variação "${c.variant}"` : ''}): ${c.look}${c.voice?.description ? ` · voz: ${c.voice.description}` : ''}${c.description ? ` · ${c.description.slice(0, 200)}` : ''}`);
      parts.push(`PERSONAGENS DA BIBLIOTECA (são o elenco deste vídeo: use EXATAMENTE estes nomes e aparências; não troque roupa, cabelo nem idade; ${p.continuationOf ? `elenco de "${p.continuationOf.name}" — personagens NOVOS só se o roteiro, o gibi ou o storyboard desta parte exigirem, com nome e aparência próprios` : 'não invente outros protagonistas'})${stepKind === 'asset_design' ? ` — na bíblia (assets.md) mantenha estas linhas em "## Personagens fixos" e "## Vozes"${p.continuationOf ? ' e ACRESCENTE nelas os personagens, cenários e objetos novos desta parte' : ''}` : ''}${stepKind === 'scene_plan' ? ' — cada cena com fala indica o "speaker" pelo nome exato' : ''}:\n${lines.join('\n')}`);
    }
    if (locs.length) parts.push(`CENÁRIOS FIXOS (o mesmo lugar sempre igual — planta, luz, móveis; cite o NOME do cenário no "visualIntent" da cena que se passa nele):\n${locs.map((c) => `- **${c.name}**: ${c.look}`).join('\n')}`);
    if (props.length) parts.push(`OBJETOS FIXOS (sempre com a mesma forma, cor e material; cite o NOME quando aparecer):\n${props.map((c) => `- **${c.name}**: ${c.look}`).join('\n')}`);
    return parts.join('\n');
  }
  const near = (list: ProjectCharacter[]) => scene ? list.filter((c) => inScene(c.name, scene)) : list;
  if (CODE.has(stepKind)) {
    const m3d = (c: ProjectCharacter) => (c.models?.length ? ` [modelo 3D: ${c.models.join(', ')} — relativo à pasta do projeto; ${c.prefer3d ? 'USE ESTE MODELO 3D COMO O PERSONAGEM nesta cena (Three.js + GLTFLoader/OBJLoader), não desenhe em 2D' : 'em cenas 3D carregue ESTE modelo em vez de modelar à mão'}]` : '')
      + (c.rig && !c.prefer3d ? ' [RIG ARTICULADO pronto: anime com ForgeRig — ver "PERSONAGENS ARTICULADOS"]' : '');
    const parts = [cs.length && `PERSONAGENS (desenhe sempre do mesmo jeito em todas as cenas):\n${cs.map((c) => `- ${c.name}: ${c.code || c.look}${m3d(c)}`).join('\n')}`,
      near(locs).length && `CENÁRIO desta cena (sempre igual): ${near(locs).map((c) => `${c.name}: ${c.code || c.look}${m3d(c)}`).join('; ')}`,
      near(props).length && `OBJETOS (sempre iguais): ${near(props).map((c) => `${c.name}: ${c.code || c.look}${m3d(c)}`).join('; ')}`].filter(Boolean);
    return parts.join('\n');
  }
  if (VISUAL.has(stepKind)) {
    const parts = [cs.length && `SAME CHARACTERS, identical look in every shot: ${cs.map((c) => `${c.name} = ${c.look}`).join('; ')}`,
      near(locs).length && `SAME LOCATION as always (identical layout, furniture and lighting): ${near(locs).map((c) => `${c.name} = ${c.look}`).join('; ')}`,
      near(props).length && `SAME PROPS (identical shape, color, material): ${near(props).map((c) => `${c.name} = ${c.look}`).join('; ')}`].filter(Boolean);
    return parts.join('. ');
  }
  return '';
}
