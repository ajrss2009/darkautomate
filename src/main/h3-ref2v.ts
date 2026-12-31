/**
 * MiniMax H3 ref2v — prompt "Full-Reference Mode" em UMA linha.
 *
 * Quem escreve o conteúdo (planos, enquadramento, câmera, ação, falas, vozes, som) é o harness, na etapa de
 * plano de cenas (campo `shots` de cada cena). Este módulo só MONTA o formato exigido pelo modelo:
 *   [alinhamento (I2VA/FL2VA/L2VA; omitido em T2VA/ref)] integrated_multimodal_description: [Shot 1] … At MM:SS.mmm,
 *   the camera cuts to … overall_soundscape: … non_diegetic_music: …
 * Regras do formato:
 *  - texto todo em inglês; só a fala dentro de <d>[Language] …</d> fica no idioma do projeto;
 *  - cada personagem que fala recebe um ID estável (S1), (S2)…, apresentado na 1ª vez com identidade visual e vocal
 *    FORA do <d>;
 *  - cortes com tempo estritamente crescente "At MM:SS.mmm, the camera cuts to …";
 *  - pontuação da fala só , . ? ! (sem reticências, travessões, aspas ou emoji);
 *  - as imagens de referência (<Picture N>) são declaradas no [Shot 1] com o que ancoram e o nível de retenção;
 *    o painel/storyboard é só guia de composição (enquadramento, pose, blocking), nunca identidade.
 */
import { guide3dClause } from './storyboard-guides';

export type RefRetention = 'fully_preserved' | 'partially_preserved' | 'attribute_transfer' | 'weak_reference';
export interface RefPicture {
  /** o que a imagem ancora */
  role: 'character' | 'location' | 'prop' | 'panel' | 'first_frame' | 'last_frame';
  name: string;
  retention: RefRetention;
  /** nota curta (ex.: "face, hair and outfit") */
  note?: string;
  /** guia 3D: posições de cada boneco (do estúdio) */
  layout?: string;
}

/** Um plano dentro do clipe (escrito pelo harness no plano de cenas). */
export interface H3Shot {
  /** início do plano em segundos dentro do clipe (o 1º é 0) */
  t?: number;
  /** enquadramento: extreme close-up, close-up, medium close-up, medium shot, over-the-shoulder, two-shot, wide shot, insert… */
  framing?: string;
  /** movimento: the camera holds a static shot, pushes in with small amplitude at slow speed, arcs around…; */
  camera?: string;
  /** o que acontece no plano (inglês, só o visual) */
  action?: string;
  /** personagem em quadro que fala (nome como na bíblia) */
  speaker?: string;
  /** a fala, no idioma do projeto */
  line?: string;
  /** identidade vocal em inglês (idade, gênero, tom, timbre, ritmo, sotaque) — usada na 1ª fala do personagem */
  voice?: string;
  /** fala fora de quadro (voz em off) */
  offscreen?: boolean;
  /** pensamento do personagem: voz interior, boca fechada */
  thought?: boolean;
  /** com quem fala (preenchido pelo app: vocativo, outro falante da cena ou das vizinhas) */
  to?: string;
  /** para que lado quem fala olha (eixo fixo do par na história) */
  toSide?: 'left' | 'right';
  /** transição pedida (cross-dissolve, fade, wipe) em vez de corte seco */
  transition?: string;
}

export interface H3SceneSpec {
  durationSec: number;
  shots: H3Shot[];
  /** cena sem fala nenhuma (nem dublagem à parte): pede silêncio de boca fechada */
  silent?: boolean;
  /** estilo visual geral do [Shot 1] */
  style: string;
  /** composição inicial / cenário (inglês) */
  setting?: string;
  /** roupas e cores de cada personagem em cena (inglês) */
  wardrobe?: string;
  soundscape?: string;
  music?: string;
  /** idioma da fala para a marca <d>[Language]> */
  language: string;
  pictures: RefPicture[];
  /** idades declaradas (identidade estável) */
  ages?: Array<{ name: string; age: string }>;
  /** quem é cada personagem (espécie, rosto, pele/pelagem), da bíblia */
  identities?: Array<{ name: string; look: string }>;
  /** vídeo-para-vídeo: <Video 1> é o trecho do vídeo original (câmera, movimento, cortes, tempo e som) */
  sourceVideo?: boolean;
  /** referência de voz OPCIONAL: falante → número do <Audio N> (só quem tem áudio cadastrado) */
  voices?: Array<{ name: string; audio: number }>;
}

const LANG: Record<string, string> = { pt: 'Portuguese', en: 'English', es: 'Spanish', fr: 'French', de: 'German', it: 'Italian', ja: 'Japanese', ko: 'Korean', zh: 'Chinese' };
export const h3LanguageName = (code?: string): string => LANG[(code ?? 'pt').slice(0, 2).toLowerCase()] ?? 'Portuguese';
/** Regra de sotaque das falas em português do Brasil. Função pura. */
export const brazilianAccentNote = (): string => 'Every spoken line is Brazilian Portuguese (pt-BR) spoken by native Brazilians with a natural Brazilian accent and Brazilian intonation; never European Portuguese, never Spanish, never an English or foreign accent.';

/** Personagens que o plano mostra só em parte ("HELENA's shoulder in the left foreground", "…, whose profile and hand … are
 *  visible on the left"). Função pura. */
export function partialFigures(action: string, names: string[]): string[] {
  const part = '(?:profile|shoulder|shoulders|back|hand|hands|arm|head|hair|silhouette|sleeve)';
  const out: string[] = [];
  for (const n0 of names) {
    const n = n0.trim().toUpperCase(); if (!n) continue;
    const e = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re1 = new RegExp(`(?<![\\p{L}])${e}(?:'s)?\\s+${part}\\b[^.;]{0,80}\\b(?:visible|foreground|edge|blurred|out of focus)`, 'iu');
    const re2 = new RegExp(`(?<![\\p{L}])${e}\\b[^.;]{0,25}\\bwhose\\s+(?:\\w+\\s+){0,2}${part}\\b[^.;]{0,80}\\b(?:visible|foreground|edge)`, 'iu');
    const re3 = new RegExp(`(?:over|past)\\s+${e}'s\\s+shoulder`, 'iu');
    if (re1.test(action) || re2.test(action) || re3.test(action)) out.push(n);
  }
  return out;
}

/** Descrição de voz que não está em inglês (português: anos, voz, timbre, fala, ritmo, acentos…). Função pura. */
export function nonEnglishVoice(v: string): boolean {
  return /[ãõçáéíóúâêô]|\b(?:anos|voz|timbre|fala|ritmo|feminina|masculina|calma|firme|aguda|grave|rouca|infantil|sotaque)\b/i.test(v);
}

/** MM:SS.mmm */
export function h3Clock(sec: number): string {
  const ms = Math.max(0, Math.round(sec * 1000));
  const m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000), r = ms % 1000;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(r).padStart(3, '0')}`;
}

/** Fala com pontuação padronizada (só , . ? !), sem aspas, travessões, reticências ou emoji. */
export function h3CleanLine(t: string): string {
  let s = String(t ?? '')
    .replace(/[“”"«»'‘’`]/g, '')
    .replace(/\.{2,}|…/g, ',')
    .replace(/[—–]+/g, ',')
    .replace(/[;:]/g, ',')
    .replace(/[¡¿]/g, '')
    .replace(/[^\p{L}\p{N}\s,.?!-]/gu, '')
    .replace(/\s*,\s*([,.?!])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  s = s.replace(/^[,.\s]+/, '').replace(/[,\s]+$/, ''); /* "Ah..." virava "Ah,." */
  if (s && !/[.?!]$/.test(s)) s += '.';
  return s;
}

/** Texto sem quebras de linha, sem marcação (o formato exige uma linha contínua). */
const flat = (t?: string): string => String(t ?? '').replace(/[\r\n]+/g, ' ').replace(/[*#`]/g, '').replace(/\s+/g, ' ').trim();
const sentence = (t?: string): string => { const s = flat(t); return s && !/[.?!]$/.test(s) ? `${s}.` : s; };

const RET_TEXT: Record<RefRetention, string> = {
  fully_preserved: 'fully preserved',
  partially_preserved: 'partially preserved',
  attribute_transfer: 'attribute transfer',
  weak_reference: 'weak reference',
};

function pictureClause(p: RefPicture, i: number): string {
  const tag = `<Picture ${i + 1}>`;
  /* remix: quadro do vídeo original — só composição; quem aparece nele vira o elenco do remix (nunca copiar rosto/corpo) */
  if (p.role === 'panel' && p.note === 'original-frame') return `${tag} is a blurred layout of the ORIGINAL shot, a ${RET_TEXT[p.retention]} used only for camera angle, framing, distance, where each figure stands and the light and color layout; faces, hair, bodies and clothes come only from the character pictures`;
  /* gibi em vídeo realista: o quadro vai DESFOCADO (guia), como o do remix — só posição, tamanho, ângulo e cor */
  /* gibi com troca de elenco/cenário: só composição — quem e onde vêm das fotos e do texto */
  if (p.role === 'panel' && p.note === 'comic-swap') return `${tag} is a blurred layout of the original comic panel, a ${RET_TEXT[p.retention]} used only for camera angle, framing, distance and where each figure stands; the people, their bodies, clothes and the place come only from the character pictures, the environment picture and this description, never from this layout`;
  /* guia 3D do editor de storyboard: bonecos cinza só para câmera e posições */
  if (p.role === 'panel' && p.note === '3d-guide') return `${tag} ${guide3dClause(p.layout)}`;
  if (p.role === 'panel' && p.note === 'comic-guide') return `${tag} is a blurred layout of the comic panel, a ${RET_TEXT[p.retention]} used only for camera angle, framing, distance and the light and color layout; the scene itself is real photographed live-action footage and the people in it are only the characters named in this description`;
  if (p.role === 'panel') return `${tag} is a storyboard/comic panel used only as a ${RET_TEXT[p.retention]} composition guide for camera framing, pose and blocking, never as a character or environment identity source${p.note === 'live-action' ? '; everything drawn in it is rendered as real photographed footage: its weather and motion become real falling rain, real wind and real dust, with natural motion blur' : ''}`;
  /* sem o nome do item (em português ele aparecia escrito no objeto, ex.: 'Caderno de anotações e caneta') */
  if (p.role === 'location') return `${tag} is the environment of the scene (${RET_TEXT[p.retention]}: ${p.note ?? 'architecture, set dressing, light and palette'})`;
  if (p.role === 'prop') return `${tag} is a story object (${RET_TEXT[p.retention]}: ${p.note ?? 'shape, material and color; no writing on it'})`;
  if (p.role === 'first_frame' || p.role === 'last_frame') return `${tag} is the ${p.role === 'first_frame' ? 'opening' : 'closing'} frame (${RET_TEXT[p.retention]})`;
  return `${tag} is ${p.name} (${RET_TEXT[p.retention]}: ${p.note ?? 'face, head, skin or fur, body and outfit'})`;
}

/** Plano de longe ou de costas: extreme wide/establishing, ou wide com figuras pequenas/vistas de costas (função pura). */
export function distantShot(s: { framing?: string; action?: string }): boolean {
  const f = String(s.framing ?? ''), a = String(s.action ?? '');
  if (/extreme wide|very wide|establishing|aerial/i.test(f)) return true;
  if (/seen from behind|from the back|backs? (?:to|turned)|walking away from (?:the )?camera|faces not visible/i.test(a)) return true;
  return /wide|long shot/i.test(f) && /\b(small|tiny|distant|far away|dwarf(?:ed|ing)?|silhouett)/i.test(a);
}

/** A cena pede fala PARA a câmera (vlog, quebra da quarta parede)? Só então quem fala olha para a lente. */
export const LENS = /\b(?:speaks?|speaking|talks?|talking|says?|addresses|addressing|looks?|looking|stares?|staring|glances?)\b[^.]{0,30}\b(?:into|at|to) (?:the )?(?:camera|lens|viewer|audience)\b|fourth wall|to-camera|piece to camera|direct address/i;

/** "facing forward"/"facing the camera" no plano virava olhar para a lente: vira três quartos (função pura). */
export const unfront = (a: string): string =>
  a.replace(/\b(?:facing|faces|looking|looks)\s+(?:straight\s+)?(?:forward|front|ahead|frontally|(?:the\s+)?camera)(?:\s+and\s+slightly\s+(left|right))?/gi, (_m, side: string | undefined) => `in three-quarter view${side ? ` turned ${side}` : ''}`);

/** Para onde o plano manda olhar: "looking down at X", "staring at the X", "eyes fixed on X", "glances at X" → "X" (função pura). */
/** Criatura HUMANOIDE (não humana, mas de pé como gente: orc, draconiano, demônio, homem-lagarto…)? Função pura. */
export function humanoidCreature(look: string): boolean {
  if (/four-legged|quadruped|centaur|on (?:all )?four (?:legs|paws)|\breal (?:cat|kitten|dog|puppy|animal)s?\b/i.test(look)) return false;
  return /\b(humanoid|bipedal|anthropomorphic|antropom[oó]rfic\w*|orcs?|goblins?|trolls?|ogres?|demons?|dem[oô]nios?|drake-kin|dragonborn|lizard-?folk|lizardm[ae]n|minotaurs?|werewolf|lobisomem|beast-?man|homem-\w+)\b/i.test(look);
}

export function gazeTarget(action: string, speaker?: string): string | undefined {
  const m = /\b(?:look(?:s|ing)?|star(?:es|ing)|gaz(?:es|ing)|glanc(?:es|ing)|glar(?:es|ing)|peer(?:s|ing)|watch(?:es|ing)|eyes (?:fixed |locked |glued )?on)\s+(?:(?:down|up|over|back|straight|intently|coldly|angrily)\s+)*(?:at|on|toward|towards|into)?\s*((?:the |her |his |their |a |an )?[A-Za-zÀ-ÿ0-9_' -]{2,140}?)(?=[,.;:!?]| while | as | and | with |$)/i.exec(action);
  if (!m) return undefined;
  /* só o alvo: 'LOIRA in an oversized black hoodie crouching on the floor' → 'LOIRA' (o resto já está na ação) */
  const x = m[1]!.trim().split(/\s+(?:in an?|in her|in his|wearing|who|that|crouching|sitting|standing|lying|kneeling|on the|at the|from the)\s+/i)[0]!.trim().replace(/^(?:the )?(?:camera|lens|viewer|audience)$/i, '');
  if (!x || /^(?:at|on|to|the|her|his|it|them|someone|something|around|away|down|up)$/i.test(x)) return undefined;
  /* direção não é alvo: "looks right", "looks slightly aside", "looking straight ahead", "glances to the left" */
  if (/^(?:(?:slightly|straight|briefly|quickly|just|far|off|over|back|to|the|her|his|its|their)\s+)*(?:left|right|aside|ahead|away|forward|front|down|up|around|back|sideways|off-screen(?:\s+(?:left|right))?)\b/i.test(x)) return undefined;
  if (speaker && x.toUpperCase() === speaker.trim().toUpperCase()) return undefined;
  return x;
}

/** Olhar de quem fala: nunca para a lente; para quem escuta. Quem mais está no quadro olha para quem fala (função pura). */
export function gazeLine(speaker: string, castNames: string[], action: string, to?: string, toSide?: 'left' | 'right'): string {
  const me = speaker.trim().toUpperCase();
  const side = /(?:facing|off-screen|toward|towards|looks?|looking|turned|to the)\s+(left|right)\b/i.exec(action)?.[1]?.toLowerCase()
    ?? (/\b(?:on|at|in) the (?:center-)?left\b/i.test(action) ? 'right' : /\b(?:on|at|in) the (?:center-)?right\b/i.test(action) ? 'left' : undefined) ?? (to ? toSide : undefined);
  const others = castNames.filter((n) => n !== me && new RegExp(`(?<![\\p{L}\\p{N}_])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}_])`, 'iu').test(action));
  /* PONTO DE INTERESSE: se o plano diz para onde ela olha ("looking down at LOIRA", "staring at the phone"), os olhos ficam LÁ */
  const target = gazeTarget(action, speaker);
  /* COM QUEM FALA: o painel do quadrinho mostra quem fala olhando para o outro; sozinho no quadro, o H3 punha de frente para a câmera */
  const inShot = (n: string) => action.toUpperCase().includes(n.trim().toUpperCase());
  /* SEM o nome de quem está fora: citar "ERNE, just outside the frame" fazia o H3 pôr um homem cortado na borda (parte 2 s04, 3 tomadas reprovadas) — só a direção */
  if (!target && to && !inShot(to)) return `${speaker} is the only person in frame, in three-quarter profile${side ? ` turned ${side}` : ''}, talking to someone out of the shot${side ? ` to the ${side}` : ''}: ${speaker}'s head and eyes stay turned ${side ? `${side} ` : ''}toward that unseen listener the whole time, never looking into the camera lens.`;
  const poi = target ?? (to && inShot(to) ? to : undefined);
  return `${speaker} never looks into the camera lens: while speaking, ${speaker}'s head is turned toward ${poi ?? `the person ${speaker} is talking to`} and ${speaker}'s eyes stay on ${poi ?? 'them'}${side ? `, looking ${side}` : ''}, never at the viewer` +
    (others.length ? `, and ${others.join(' and ')} ${others.length > 1 ? 'look' : 'looks'} at ${speaker}, not at the camera.` : '.');
}

/** Plano SEM gente (insert do cenário, vozes em off)? Aí não vai retrato, guia de pose nem regra de olhar (niji s05). */
export const EMPTY_SHOT = /\b(?:empty (?:frame|room|shot)|no (?:people|one|person|characters?) (?:in|on) (?:the )?(?:frame|shot|screen)|no people|nobody (?:in|on) (?:the )?(?:frame|shot)|unpopulated|quadro vazio|sem (?:ningu[eé]m|pessoas)|ningu[eé]m (?:em|no) (?:cena|quadro))\b/i;
export const emptyShot = (action?: string): boolean => EMPTY_SHOT.test(action ?? '');

/** "o corpo / o morto" sem nome no plano */
export const BODY_WORDS = /\b(?:(?:the|his|her|a)\s+(?:dead\s+|lifeless\s+)?(?:body|corpse)|the dead (?:man|woman|husband|wife|boy|girl)|the deceased|o morto|a morta|o corpo|o cad[áa]ver)\b/gi;
const esc = (v: string) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Quem do elenco é um CORPO (morto, desacordado, deitado imóvel) nos planos? (função pura) */
export function lifelessNames(actions: string[], names: string[]): string[] {
  const text = actions.join(' ');
  return names.filter((n) => {
    const N = `(?<![\\p{L}\\p{N}_])${esc(n)}(?![\\p{L}\\p{N}_])`;
    return new RegExp(`${N}'s (?:lifeless |dead )?(?:body|corpse)|(?:body|corpse) of ${N}|${N}[^.]{0,50}\\b(?:lies|lying|laid|lay)\\b[^.]{0,50}\\b(?:still|motionless|dead|lifeless|unconscious|on (?:the|a|an) (?:altar|bier|bed|table|slab)|in (?:the|a) coffin)`, 'iu').test(text);
  });
}

/**
 * CORPO EM CENA + CLONE (revisor): no plano médio/aberto o H3 punha o morto EM PÉ ao lado do próprio corpo (ressuscitei s16,
 * 8 tentativas). Só quando o revisor acha clone: todo plano vira close/médio-close com UMA pessoa viva (quem fala, senão a
 * 1ª citada), olhando para o corpo. Perde o plano geral, mas sai certo. Devolve undefined se não há corpo na cena. (função pura)
 */
export function closeShotsForBody(shots: H3Shot[], cast: string[]): H3Shot[] | undefined {
  const up = cast.map((n) => n.trim().toUpperCase());
  const dead = lifelessNames(shots.map((s) => s.action ?? ''), up);
  if (!dead.length) return undefined;
  const d = dead[0]!;
  const living = up.filter((n) => !dead.includes(n));
  const named = (a: string) => living.filter((n) => new RegExp(`(?<![\\p{L}\\p{N}_])${esc(n)}(?![\\p{L}\\p{N}_])`, 'iu').test(a));
  /* o 1º PLANO apresenta quem está nas referências: até num médio-close só do padre o H3 pôs o ERNE em pé (s16, revisor).
     O 1º plano passa a ser o CORPO em close; a fala dele vai em off. */
  return shots.map((s, i) => {
    if (i === 0) return { ...s, framing: 'close-up', offscreen: s.speaker ? true : s.offscreen, action: `${d}'s lifeless body lying still on the altar, eyes closed, seen up close; nobody else in frame.` };
    if (/close-?up/i.test(s.framing ?? '') && named(s.action ?? '').length <= 1) return s;
    const who = s.speaker && !s.offscreen ? s.speaker.trim().toUpperCase() : named(s.action ?? '')[0];
    if (!who) return { ...s, framing: 'close-up', action: `${d}'s lifeless body lying still on the altar, eyes closed, seen up close.` };
    return { ...s, framing: 'medium close-up', action: `${who}, the only living person in frame, beside ${d}'s lifeless body lying at the lower edge of the frame, eyes on ${d}'s body.` };
  });
}

const CUT_PHRASES = ['the camera cuts to', 'the shot cuts to', 'the camera cuts to', 'the shot switches to'];

/**
 * Monta o prompt em UMA linha. A fala e as vozes vêm dos `shots`; os IDs (S1), (S2)… são estáveis dentro do clipe.
 */
export function buildRef2vPrompt(spec: H3SceneSpec): string {
  const lang = h3LanguageName(spec.language);
  const dur = Math.max(1, spec.durationSec);
  const shots = (spec.shots ?? []).filter((s) => s && (s.action || s.line || s.framing));
  if (!shots.length) shots.push({ t: 0, framing: 'medium shot', camera: 'the camera holds a static shot', action: spec.setting });
  /* tempos estritamente crescentes, dentro da duração */
  const times: number[] = [];
  shots.forEach((s, i) => {
    let t = i === 0 ? 0 : Number(s.t);
    if (!Number.isFinite(t) || t <= (times[i - 1] ?? -1)) t = i === 0 ? 0 : (times[i - 1]! + Math.max(0.8, (dur - times[i - 1]!) / (shots.length - i + 1)));
    times.push(Math.min(t, Math.max(0, dur - 0.5)));
  });
  for (let i = 1; i < times.length; i++) if (times[i]! <= times[i - 1]!) times[i] = Math.min(dur - 0.2, times[i - 1]! + 0.3);

  const ids = new Map<string, string>();
  const voiceOf = (name: string) => spec.voices?.find((v) => v.name.trim().toUpperCase() === name.trim().toUpperCase())?.audio;
  const idOf = (name: string): string => { const k = name.trim().toUpperCase(); if (!ids.has(k)) ids.set(k, `S${ids.size + 1}`); return ids.get(k)!; };

  const pics = spec.pictures ?? [];
  const head: string[] = [];
  head.push(sentence(spec.style || 'Cinematic live-action, photorealistic, natural film grain'));
  /* SOTAQUE: só "[Portuguese]" na fala fazia o H3 falar com sotaque estrangeiro/europeu (ep2 s01) */
  if (/^pt/i.test(spec.language ?? 'pt') && (spec.shots ?? []).some((x) => !!x.line)) head.push(brazilianAccentNote());
  /* vídeo-para-vídeo: o trecho original manda em tudo, menos no personagem trocado */
  if (spec.sourceVideo) head.push('<Video 1> is the source video: the result follows its exact camera, shots, cuts, motion, timing, poses, the other characters, background, art style and soundtrack, frame by frame; ONLY the main character changes into the new character shown in the pictures, everywhere it appears. The video starts exactly on the opening frame picture.');
  /* remix com storyboard do original: o quadro-chave refeito com o elenco novo abre o vídeo — enquadramento do original */
  else if (pics.some((p) => p.role === 'first_frame')) head.push('The video starts exactly on the opening frame picture: the same framing, camera angle, distance, character positions and set; then the action follows the shots below with the camera kept as in that frame unless a shot says otherwise.');
  /* página de gibi num vídeo realista: o H3 copiava os traços (chuva desenhada em riscos) — dizer em termos POSITIVOS que vira filmagem real */
  const live = !/\b(2d|cartoon|anime|manga|comic|drawn|illustrat\w*|ink|cel[- ]shad\w*|watercolou?r|painted|pixar|3d animation)\b/i.test(spec.style || '');
  /* quem está morto pode ir SEM foto (só texto): procura também nas descrições e idades */
  const allCast = [...new Set([...pics.filter((p) => p.role === 'character').map((p) => p.name), ...(spec.identities ?? []).map((x) => x.name), ...(spec.ages ?? []).map((x) => x.name)].map((n) => n.trim().toUpperCase()))];
  const dead = lifelessNames(shots.map((s) => s.action ?? ''), allCast);
  /* retrato EM PÉ de quem é um corpo na cena: o H3 punha esse ERNE em pé ao lado do ERNE deitado (ressuscitei s05/s16) */
  if (pics.length) head.push(sentence(`${pics.map((p, i) => p.role === 'character' && dead.includes(p.name.trim().toUpperCase())
    ? `<Picture ${i + 1}> is ${p.name.trim().toUpperCase()} (only the face, hair and outfit come from it; in the video ${p.name.trim().toUpperCase()} is only the lifeless body lying flat with eyes closed, never standing as in this picture)`
    : pictureClause(p.role === 'panel' && !p.note && live ? { ...p, note: 'live-action' } : p, i)).join('; ')}`));
  /* ref2video com retratos: sem esta regra o modelo repetia o personagem (clones) no mesmo quadro */
  /* PROMPT CURTO como no THE BOSS (05/12, o que ficou bom): as frases acrescentadas depois (elenco fechado, 'nomes não aparecem
     escritos', 'sem texto legível', 'sem fotos/reflexos', identidade repetida) citavam o que não devia aparecer — com CFG 1 o H3
     desenhava (placa 'SUSAN', clones, pontos de luz). */
  if (pics.some((p) => p.role === 'character')) head.push('Each character appears exactly once in the whole video and never more than once in the same frame: no duplicates, twins, clones, mirrored copies or extra people who were not described.');
  /* NÃO citar flocos/neve/partículas/luzes: com CFG 1 o H3 não tem prompt negativo e a frase 'no flakes, snow…' DESENHAVA os flocos (teste s01 06/12) */
  /* voz de referência (opcional): o timbre vem do áudio, a fala continua sendo a do roteiro */
  for (const v of spec.voices ?? []) head.push(`<Audio ${v.audio}> is only the voice-timbre reference for ${v.name}: copy the voice, never the words or the background sound of the audio.`);
  /* elenco de animais com roupa (padrão do remix "com gatos"): nada de pele, mão ou rosto humano — ninguém volta a ser gente */
  if (spec.identities?.some((x) => /\b(cat|kitten|feline|tabby|dog|puppy|canine|fox|rabbit|wolf)s?\b/i.test(x.look) && !/four-legged|quadruped|on (?:all )?four (?:legs|paws)|natural (?:cat|feline|dog|canine|animal) body|\breal (?:cat|kitten|dog|puppy|animal)s?\b/i.test(x.look)))
  {
    /* no prompt do VÍDEO o termo é "anthropomorphic <bicho>" (pedido do usuário), não "hyper-realistic" */
    const sp = (/\b(cat|dog|fox|rabbit|wolf)\b/i.exec(spec.identities.map((x) => x.look).join(' ').replace(/kittens?|feline|tabby/gi, 'cat').replace(/pupp(?:y|ies)|canine/gi, 'dog'))?.[1] ?? 'animal').toLowerCase();
    head.push(`Every character is an anthropomorphic ${sp}: ${sp} head, face, fur, ears, whiskers and furry paws, wearing the described clothes; never human skin, human hands, human face or a human body part anywhere, and no character turns into a person.`);
  }
  /* novela de bichos: animais DE VERDADE (sem corpo humano), falando com a boca do próprio animal */
  if (spec.identities?.some((x) => /four-legged|quadruped|on (?:all )?four (?:legs|paws)|natural (?:cat|feline|dog|canine|animal) body|\breal (?:cat|kitten|dog|puppy|animal)s?\b/i.test(x.look) && !/anthropomorphic|humanoid|bipedal/i.test(x.look)))
    head.push('The characters are REAL animals with natural animal anatomy, size, posture and movement (four paws, tails, ears; they sit, walk, jump and touch noses like real animals), never human bodies, human hands or standing upright like people; when they talk, the animal mouth moves naturally with the line.');
  /* CRIATURA HUMANOIDE (orc, draconiano, demônio…): sempre bípede — o H3 punha o draconiano de quatro como um bicho (moeda s002, 15/12) */
  const biped = (spec.identities ?? []).filter((x) => humanoidCreature(x.look)).map((x) => x.name);
  if (biped.length) head.push(`${biped.join(' and ')} ${biped.length > 1 ? 'are bipedal humanoids' : 'is a bipedal humanoid'}: always on two legs — standing, walking, sitting and kneeling like a person, with hands (not paws); never on all fours, never crawling or moving like an animal.`);
  /* personagem animal com roupa: "hyper/ultra-realistic" da bíblia vira "anthropomorphic" no vídeo */
  const vidLook = (l: string) => /\b(cat|kitten|feline|tabby|dog|puppy|canine|fox|rabbit|wolf)s?\b/i.test(l) && !/four-legged|quadruped|\breal (?:cat|kitten|dog|puppy|animal)s?\b/i.test(l)
    ? (/anthropomorphic/i.test(l) ? l.replace(/\b(?:hyper|ultra)[- ]?realistic\s*/gi, '') : l.replace(/\b(?:hyper|ultra)[- ]?realistic\b/i, 'anthropomorphic').replace(/\b(?:hyper|ultra)[- ]?realistic\s*/gi, ''))
    : l;
  /* identidade repetida só para elenco de ANIMAIS (gato não vira gente); com pessoas o retrato basta (como no The Boss) */
  /* DESCRIÇÃO PESSOAL SEMPRE para todo personagem em quadro (pedido do usuário, 14/12) */ if (spec.identities?.length) head.push(sentence(`Identity stays exactly the same in every shot: ${spec.identities.map((x) => `${x.name} is ${flat(vidLook(x.look))}`).join('; ')}`));
  if (spec.ages?.length) head.push(sentence(`Ages stay fixed: ${spec.ages.map((a) => `${a.name} is ${a.age} years old`).join(', ')}`));
  if (spec.wardrobe) head.push(sentence(`Wardrobe and colors stay exactly the same in every shot: ${flat(spec.wardrobe)}`));
  if (spec.setting) head.push(sentence(spec.setting));
  /* gibi com quadro desfocado: a chuva vinha dos riscos do quadro nítido — agora o texto precisa MOSTRAR o tempo, com o que se vê */
  if (spec.setting && pics.some((p) => p.role === 'panel' && p.note === 'comic-guide')) {
    /* "post-storm clearing"/"depois da chuva" é tempo SECO: a regra fez chover na s189 */
    const after = /\b(post[- ]?(storm|rain)|after the (storm|rain)|rain[- ]?(soaked|washed)|depois da (chuva|tempestade)|p[óo]s[- ]?(chuva|tempestade))\b/i.test(spec.setting);
    if (!after && /\b(rain\w*|storm\w*|downpour|chuva|tempestade)\b/i.test(spec.setting)) head.push('Heavy real rain pours down through the whole shot, drops falling across the frame and splashing on the ground, hair and clothes soaked and dripping.');
    else if (/\b(snow\w*|blizzard|neve|nevasca)\b/i.test(spec.setting)) head.push('Real snow falls through the whole shot, settling on hair, shoulders and the ground.');
  }

  /* CORTE dentro do clipe: no novo ângulo o H3 redesenhava a sala (outra parede, outra janela — niji s05) */
  /* MORTO EM CENA: a regra de olhar ("os dois conversam", "olhos em quem escuta") fazia o H3 criar um ERNE vivo, em pé,
     ao lado do ERNE no altar (ressuscitei s05). O corpo fica imóvel, uma vez só, e quem fala olha para ele. */
  for (const n of dead) head.push(`${n} is a lifeless body in the whole video: lying flat and motionless with eyes closed; ${n} never stands up, never moves and never talks, and appears only once, as that body.`);
  /* TELEFONEMA: na HQ cada um está num lugar, cada um com o seu telefone de fio. Com a regra de "mesmo lugar" e o olhar
     para o parceiro, o H3 punha os dois lado a lado na mesma sala, falando ao telefone um com o outro. Agora: um plano
     para cada interlocutor, sozinho no lugar dele, e os dois nunca no mesmo quadro. */
  const phone = phoneCallSpeakers(shots);
  if (phone.length) head.push(`This is a telephone call: ${phone.join(' and ')} are in different places, far apart, each holding the handset of a corded landline telephone to the ear. Every shot shows ONLY the person who is talking, alone in their own place; ${phone.join(' and ')} are never in the same frame or the same room, never side by side, and there is no split screen. The cuts go back and forth between the two places.`);
  else if (shots.length > 1) head.push('Every shot happens in the same place: the same walls, windows, furniture, decoration and light continue across the cuts, only seen from a new angle.');

  const photoStyle = /photoreal|live-action/i.test(String(spec.style ?? ''));
  const parts: string[] = [];
  shots.forEach((s, i) => {
    const bits: string[] = [];
    const fr = flat(s.framing);
    const framing = fr && !/^(a|an|the)\s/i.test(fr) ? `${/^[aeiou]/i.test(fr) ? 'an' : 'a'} ${fr}` : fr;
    const cam = flat(s.camera);
    /* LENTE por enquadramento (só no estilo fotográfico): close 85 mm, plano médio-fechado 50 mm, plano médio/a dois 35 mm, geral 24 mm */
    const lens = photoStyle ? shotLens(s.framing) : '';
    const frame = [framing && lens ? `${framing} on ${lens}` : framing, cam && !/^the camera/i.test(cam) ? `the camera ${cam}` : cam].filter(Boolean).join(', ');
    if (i === 0) bits.push(`[Shot 1] ${head.join(' ')} ${frame ? sentence(frame.charAt(0).toUpperCase() + frame.slice(1)) : ''}`.trim());
    else {
      const how = s.transition && /dissolve|fade|wipe/i.test(s.transition) ? `the shot transitions with a ${flat(s.transition)} to` : CUT_PHRASES[i % CUT_PHRASES.length];
      bits.push(`[Shot ${i + 1}] At ${h3Clock(times[i]!)}, ${how} ${frame || 'a new angle'}.`);
    }
    const talksToLens = LENS.test(`${s.action ?? ''} ${s.framing ?? ''}`);
    /* PLANO DE LONGE OU DE COSTAS (painel de HQ): sem regra de olhar/conversa — ela puxava o trio para um plano médio frontal */
    const far = distantShot(s);
    const empty = emptyShot(s.action);
    if (s.action) bits.push(sentence(talksToLens ? s.action : unfront(s.action)));
    /* plano que não cita o morto (o padre apontando para o altar): onde está o corpo, para o retrato não virar gente em pé */
    for (const n of dead) if (!lifelessNames([s.action ?? ''], [n]).length) bits.push(`${n} is visible only as the lifeless body lying flat and still, never standing.`);
    /* QUEM APARECE SÓ EM PARTE (ombro, perfil, mão na borda — plano por cima do ombro): o H3 desenhava o ombro E a pessoa
       inteira de novo no meio (ep2 s01/s06: duas HELENAS na limusine) */
    for (const n of partialFigures(s.action ?? '', pics.filter((p) => p.role === 'character').map((p) => p.name))) bits.push(`${n} is ONLY that partial figure at the edge of the frame (over-the-shoulder): ${n} is NOT shown a second time anywhere else in this shot — one ${n} only.`);
    /* CAVALEIRO: "LUCAS rides into the clearing" + "os dois se olham" fazia o H3 pôr um LUCAS montado e OUTRO em pé (s189) */
    {
      const rider = /(?<![\p{L}\p{N}_])([\p{Lu}][\p{Lu}\p{N}_-]+)(?:\s+\p{Ll}+)?\s+(?:rides?|riding|rode|is on horseback|sits in the saddle|is mounted)(?![\p{L}])/u.exec(s.action ?? '');
      const rn = rider?.[1];
      if (rn && pics.some((p) => p.role === 'character' && p.name.trim().toUpperCase() === rn)) bits.push(`${rn} is the rider and stays in the saddle on the horse the whole shot; there is only one ${rn}, the one on the horse.`);
    }

    /* OLHAR: sem direção escrita, o H3 punha quem fala de frente para a câmera (retratos de estúdio são frontais).
       Eixo fixo: 1º personagem à esquerda olhando para a direita; o outro à direita olhando para a esquerda. */
    if (phone.length && s.speaker && !s.thought) {
      const me = s.speaker.trim().toUpperCase();
      bits.push(`${me} is the only person in this shot, alone in ${me}'s own place, holding the corded telephone handset to the ear and speaking into it, eyes slightly down or into the distance, never into the camera lens; ${phone.filter((n) => n !== me).join(' and ')} is somewhere else and does not appear in this shot.`);
    } else {
      /* um nome por personagem: close do rosto + folha de corpo contavam como DUAS pessoas e o plano solo ganhava
         "The two face each other…" — saía uma gêmea (Tifa × Lara s25, 31/12) */
      const castNames = [...new Set(pics.filter((p) => p.role === 'character').map((p) => p.name.trim().toUpperCase()).filter((n) => !dead.includes(n)))];
      const gaze = /toward|towards|looks? at|look(?:s|ing)? (?:left|right)|facing|profile|across|turns? to|off-screen|face each other|to each other|eyes on/i;
      if (far) bits.push(/behind|from the back|backs?\b|walking away/i.test(s.action ?? '') ? 'They are seen from behind, faces not visible.' : 'The figures stay small and far away, faces not visible; the landscape fills most of the frame.');
      else if (!empty && !s.thought && castNames.length >= 2 && !gaze.test(s.action ?? '')) {
        if (/two-?shot|wide/i.test(s.framing ?? '')) bits.push('The two face each other in three-quarter profile and talk to each other, eye to eye.');
        else if (s.speaker && !s.offscreen && !s.to) {
          const left = castNames.indexOf(s.speaker.trim().toUpperCase()) <= 0;
          bits.push(`${s.speaker} is in three-quarter profile facing ${left ? 'right' : 'left'}, talking to someone just off-screen ${left ? 'right' : 'left'} with eyes on them.`);
        }
      }
      /* NUNCA PARA A LENTE (só se a cena pedir): quem fala olha para quem escuta — no quadro ou fora dele — e quem escuta
         olha para quem fala. Antes a regra só valia com 2+ retratos: sozinha no quadro, a EVELYN falava para a câmera
         (test-remix-3, s02), e "facing forward" no plano levava a CLAIRE a encarar a lente (s03). */
      /* fala PARA o corpo (altar, peito, caixão): olhos no corpo — nunca "a pessoa com quem fala", que virava gente inventada */
      const toBody = dead.length && /\b(altar|body|corpse|chest|coffin|bier|dead|lifeless)\b/i.test(s.action ?? '') && !castNames.some((n) => n !== s.speaker?.trim().toUpperCase() && new RegExp(`(?<![\\p{L}\\p{N}_])${esc(n)}(?![\\p{L}\\p{N}_])`, 'iu').test(s.action ?? ''));
      if (!far && !empty && !s.thought && s.speaker && !s.offscreen && !talksToLens) bits.push(toBody ? `${s.speaker} never looks into the camera lens: ${s.speaker}'s eyes stay on ${dead[0]}'s lifeless body.` : gazeLine(s.speaker, castNames, s.action ?? '', s.to && !dead.includes(s.to.trim().toUpperCase()) ? s.to : undefined, s.toSide));
    }
    if (s.line && s.speaker) {
      const first = !ids.has(s.speaker.trim().toUpperCase());
      const id = idOf(s.speaker);
      const va = voiceOf(s.speaker);
      /* descrição da voz SÓ em inglês: em português o H3 a LIA em voz alta ("voz infantil clara e aguda" no lugar da fala — ep2 s01/s06/s09) */
      const desc = s.voice && !nonEnglishVoice(s.voice) ? `, ${flat(s.voice).replace(/[\s.,;:!?]+$/, '')}` : '';
      const who = first ? `${s.speaker} (${id})${va ? `, speaking with the exact voice timbre of <Audio ${va}>` : ''}${desc}${va || desc ? ',' : ''}` : `${s.speaker} (${id})`;
      const said = `<d>[${lang}] ${h3CleanLine(s.line)}</d>`;
      /* PENSAMENTO: a voz interior do personagem, boca fechada (fórmula do voiceover do H3) e olhar perdido */
      if (s.thought) bits.push(`${s.speaker} stays silent, lost in thought, mouth closed. ${who} is heard thinking, as an inner-voice off-screen voiceover ${said} while ${s.speaker}'s lips remain completely closed the whole time.`);
      else if (s.offscreen || far) bits.push(`${who} says in an off-screen voiceover ${said} while the on-screen character's lips remain closed.`);
      else {
        /* o olhar DENTRO da fala: só a regra separada não bastava — a RUIVA falava encarando a lente (lutadoras s01) */
        const poi = !talksToLens ? gazeTarget(s.action ?? '', s.speaker) ?? pics.filter((p) => p.role === 'character').map((p) => p.name.trim().toUpperCase()).find((n) => n !== s.speaker!.trim().toUpperCase() && new RegExp(`(?<![\\p{L}\\p{N}_])${esc(n)}(?![\\p{L}\\p{N}_])`, 'iu').test(s.action ?? '')) ?? (s.to && !dead.includes(s.to.trim().toUpperCase()) && (s.action ?? '').toUpperCase().includes(s.to.trim().toUpperCase()) ? s.to : undefined) : undefined;
        bits.push(`${who}${poi && !phone.length ? ` looking at ${poi}, not at the camera,` : phone.length ? ' into the telephone handset' : ''} says ${said} Only ${s.speaker} moves the lips, everyone else stays silent.`);
      }
    }
    parts.push(bits.join(' '));
  });

  /* cena SEM fala: o H3 inventava uma (em inglês ou numa língua inexistente) — Tifa × Lara s34, 31/12 */
  const sound = sentence(spec.soundscape || 'Natural room tone, soft footsteps, fabric movement and breathing') + (!spec.silent ? '' : ' No dialogue: nobody says any words, in any language; every mouth stays closed.');
  const music = spec.music === 'N/A' ? 'N/A' : sentence(spec.music || 'N/A');
  const out = flat(`integrated_multimodal_description: ${parts.join(' ')} overall_soundscape: ${sound} non_diegetic_music: ${music}`);
  /* elenco de animais com roupa: no vídeo nada de "hyper-realistic" (vira "anthropomorphic", pedido do usuário) */
  const dressedAnimals = spec.identities?.some((x) => /\b(cat|kitten|feline|tabby|dog|puppy|canine|fox|rabbit|wolf)s?\b/i.test(x.look) && !/four-legged|quadruped|\breal (?:cat|kitten|dog|puppy|animal)s?\b/i.test(x.look));
  return dressedAnimals ? out.replace(/\b(?:hyper|ultra)[- ]?realistic\b/gi, 'anthropomorphic').replace(/\banthropomorphic(\s+anthropomorphic)+\b/gi, 'anthropomorphic') : out;
}

/** Palavras faladas no clipe (para o limite de 27 palavras por 10 s). */
export function h3WordCount(shots: H3Shot[]): number {
  return (shots ?? []).reduce((n, s) => n + (s.line ? h3CleanLine(s.line).split(/\s+/).filter(Boolean).length : 0), 0);
}

/** Normaliza os shots vindos do plano de cenas (JSON do harness). */
export function normalizeShots(raw: unknown): H3Shot[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const str = (v: unknown, n = 400) => (typeof v === 'string' && v.trim() ? v.trim().replace(/\s+/g, ' ').slice(0, n) : undefined);
  const out = raw.map((x) => {
    const o = (x ?? {}) as Record<string, unknown>;
    const t = Number(o.t ?? o.start ?? o.at);
    return {
      t: Number.isFinite(t) && t >= 0 ? Math.round(t * 1000) / 1000 : undefined,
      framing: str(o.framing ?? o.type ?? o.shot, 80),
      camera: str(o.camera ?? o.move, 160),
      action: str(o.action ?? o.visual, 1000),
      speaker: str(o.speaker, 60),
      line: str(o.line ?? o.dialogue ?? o.fala, 300),
      voice: str(o.voice, 200),
      offscreen: o.offscreen === true || undefined,
      thought: o.thought === true || o.pensamento === true || undefined,
      transition: str(o.transition, 40),
    } as H3Shot;
  }).filter((s) => s.action || s.line || s.framing);
  return out.length ? fuseEmptyDialogue(out.slice(0, 12)) : undefined;
}

/**
 * QUADRINHO SÓ DE CENÁRIO COM BALÕES (webtoon: a janela vazia e as falas de quem está fora do quadro): copiado ao pé da letra,
 * o clipe inteiro era cortina com vozes em off (niji s05, "ficou um lixo"). Ao fundir os quadrinhos, o cenário vazio vira só
 * a ABERTURA (1º plano, a 1ª fala por cima) e os planos seguintes mostram QUEM FALA, em cena, falando com o outro.
 */
export function fuseEmptyDialogue(shots: H3Shot[]): H3Shot[] {
  const talkers = [...new Set(shots.filter((s) => s.speaker && s.line).map((s) => s.speaker!.trim()))];
  if (!talkers.length || !shots.every((s) => emptyShot(s.action))) return shots;
  const other = (sp: string) => talkers.find((n) => n.toUpperCase() !== sp.toUpperCase());
  const onScreen = (s: H3Shot, sp: string): H3Shot => {
    const o = other(sp);
    return { ...s, framing: /close/i.test(s.framing ?? '') ? s.framing : 'medium two-shot', offscreen: undefined,
      action: o ? `${sp} and ${o} stand close together in this same room, ${sp} speaking to ${o}, who listens.` : `${sp} stands in this same room, speaking.` };
  };
  /* um plano só: abre no cenário vazio e corta para quem fala aos 2 s */
  if (shots.length === 1) {
    const s = shots[0]!;
    return [{ ...s, speaker: undefined, line: undefined, voice: undefined, offscreen: undefined }, onScreen({ ...s, t: Math.max(2, s.t ?? 0) }, s.speaker!.trim())];
  }
  return shots.map((s, i) => (i === 0 || !s.speaker || !s.line ? s : onScreen(s, s.speaker.trim())));
}

/**
 * COM QUEM CADA PLANO FALA (quadrinho → vídeo, drama em plano e contraplano). O painel mostra quem fala olhando para o
 * outro; no plano "one person in frame" o prompt não dizia quem era o outro e o H3 punha quem fala de frente para a
 * câmera (ressuscitei parte 2, s04/s09/s11). Ordem: vocativo na fala ("Judith, ...") → quem a ação cita → o outro
 * falante da cena → o falante das cenas vizinhas. Lado: eixo fixo do par na história — quem fala primeiro na história
 * fica à esquerda e olha para a direita. Função pura.
 */
/** Lente de cinema para o enquadramento do plano (função pura). */
export function shotLens(framing?: string): string {
  const f = String(framing ?? '').toLowerCase();
  if (!f) return '';
  if (/extreme close|insert|detail|macro/.test(f)) return 'a 100mm macro lens at f/2.8';
  /* fundo desfocado como no Guru (pedido do usuário): lentes abertas e o fundo dito fora de foco — f/2.8 no plano a dois deixava a fachada nítida */
  const soft = ', the background softly out of focus';
  if (/medium close|mcu/.test(f)) return 'a 50mm lens at f/1.4' + soft;
  if (/close/.test(f)) return 'an 85mm lens at f/1.4' + soft;
  if (/wide|establishing|long shot|full shot|extreme long/.test(f)) return 'a 35mm lens at f/2, the far background gently soft';
  if (/medium|two-?shot|over.?the.?shoulder|cowboy|waist/.test(f)) return 'a 50mm lens at f/1.4, the people sharp' + soft;
  return '';
}

/** TELEFONEMA (telefone fixo de fio da HQ): duas ou mais pessoas falando ao telefone na mesma cena. */
const PHONE = /\b(?:tele?phones?|phones?|handsets?|receivers?|rotary|landline|dial(?:s|ing|ed)?|on the line|phone call|calls? on the)\b/i;
export function phoneCallSpeakers(shots: H3Shot[]): string[] {
  const who = [...new Set(shots.map((s) => (s.speaker ?? '').trim().toUpperCase()).filter(Boolean))];
  return who.length >= 2 && shots.some((s) => PHONE.test(s.action ?? '')) ? who : [];
}

export function shotAddressees(scenes: Array<{ id: string; speaker?: string; shots?: H3Shot[] }>, sceneId: string, cast: string[]): H3Shot[] {
  const up = (v?: string) => (v ?? '').normalize('NFC').trim().toUpperCase();
  const k = scenes.findIndex((x) => x.id === sceneId);
  const shots = scenes[k]?.shots ?? [];
  const names = [...new Set(cast.map(up).filter(Boolean))];
  const word = (n: string) => `(?<![\\p{L}\\p{N}_])${esc(n)}(?![\\p{L}\\p{N}_])`;
  const order: string[] = [];
  for (const s of scenes) for (const x of [s.speaker, ...(s.shots ?? []).map((h) => h.speaker)]) { const n = up(x); if (n && names.includes(n) && !order.includes(n)) order.push(n); }
  const around = [k - 1, k + 1, k - 2, k + 2].flatMap((i) => { const s = scenes[i]; return s ? [s.speaker, ...(s.shots ?? []).map((h) => h.speaker)] : []; }).map(up);
  return shots.map((sh, i) => {
    const me = up(sh.speaker);
    if (!me || sh.thought || sh.to) return sh;
    const other = (n: string) => !!n && n !== me && names.includes(n);
    const line = sh.line ?? '';
    const voc = names.find((n) => other(n) && (new RegExp(`^\\s*${word(n)}\\s*[,!?]`, 'iu').test(line) || new RegExp(`,\\s*${word(n)}\\s*[.!?]*\\s*$`, 'iu').test(line)));
    const inAction = names.find((n) => other(n) && new RegExp(word(n), 'iu').test(sh.action ?? ''));
    const inScene = [...shots.slice(0, i).reverse(), ...shots.slice(i + 1)].map((h) => up(h.speaker)).find(other);
    const to = voc ?? inAction ?? inScene ?? around.find(other);
    if (!to) return sh;
    const a = order.indexOf(me), b = order.indexOf(to);
    return { ...sh, to, toSide: a >= 0 && b >= 0 ? (a < b ? 'right' : 'left') : undefined };
  });
}
