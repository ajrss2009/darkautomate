/**
 * "➕ Parte 2": continuação de um projeto que NÃO é série (ex.: gibi em várias partes). O projeto novo nasce com o mesmo
 * elenco congelado (personagens, cenários e objetos da biblioteca), a mesma rota, vozes, estilo e legendas; o usuário só
 * anexa as páginas novas. Funções puras — o main cria o projeto e copia os campos.
 */
import type { Attachment, Project } from './types';

/** Campos do projeto anterior que a parte nova herda (mesma produção). */
export const NEXT_PART_KEEP = [
  'route', 'characters', 'cast', 'narrationVoice', 'palette', 'styleRef', 'videoStyle', 'subtitles', 'subtitleStyle', 'executorBypass',
  'h3Speech', 'h3SpeechMode', 'variants', 'thumbnailTemplate', 'plugins', 'memories', 'presentation', 'mediaSources', 'audioFirst',
  'disclosure', 'musicVolume', 'sfxVolume', 'musicOff', 'dramaSfx', 'faceSheets', 'fightPiH3', 'period',
  /* mesmo visual e, no remix, o mesmo modo de remix */
  'visualStyle', 'remixMode', 'remixSimilarity', 'remixDurationSec', 'cloneEngine',
  /* todas as configurações de produção (skill congelada, executores, agentes, contas, roteiro, música, efeitos, marca d'água,
     publicação, thumbnail, trilhas da linha do tempo) — fica de fora só o material e o histórico da parte anterior
     (cenas, vídeo/roteiro de referência, storyboard, log, tempo de produção, série, origem) */
  'routeId', 'typeId', 'skill', 'skillMix', 'skillMixSkills', 'params', 'executorProfile', 'autoFixRounds', 'freeEngine', 'agents',
  'pluginStyles', 'agyAccount', 'flowAccount', 'generator_profile', 'prompt_format', 'wan2gpPost', 'titleModel', 'scriptStyle',
  'sceneSec', 'h3NoImageLocations', 'nameCards', 'musicStyle', 'musicMode', 'codeMusic', 'musicMinMin', 'musicMaxMin', 'beatSync',
  'narrationVolume', 'waveform', 'waveformColor', 'tracks', 'finalEffects', 'watermark', 'thumbDesign', 'publishTargets', 'clipCount',
  'avatarPoses',
] as const;

/**
 * Anexos do projeto anterior que a parte nova leva (cópia dos arquivos): retratos dos personagens, cenários, objetos e a
 * imagem de estilo. O material de origem da parte anterior (vídeo original, quadros, transcrições, páginas) fica.
 */
export function nextPartAssets(list: Attachment[] | undefined): Attachment[] {
  return (list ?? []).filter((a) => a.kind === 'image' && !/^(sheets|transcripts)\//i.test(a.file)
    && (a.use === 'character' || /^(characters|locations|props|avatar)\//i.test(a.file) || /^style-reference\./i.test(a.file)));
}

/**
 * Arquivos escolhidos para a parte nova: no remix o 1º vídeo é o original da parte nova (o resto vira anexo); roteiro em
 * texto, páginas de gibi, storyboard e vídeos viram anexos.
 */
export function splitNextPartFiles(files: string[], remix: boolean): { refVideoFile?: string; attachFiles: string[] } {
  const isVideo = (f: string) => /\.(mp4|mov|mkv|webm|m4v)$/i.test(f);
  const v = remix ? files.find(isVideo) : undefined;
  return { refVideoFile: v, attachFiles: files.filter((f) => f !== v).slice(0, 24) };
}

/** Número da parte deste projeto ("Quatro Dedos parte 1" → 1; sem "parte N" → 1). */
export function partNumber(name: string): number {
  const m = /\bparte\s*(\d+)\s*$/i.exec(name.trim());
  return m ? Number(m[1]) : 1;
}

/** Nome da próxima parte: "Quatro Dedos parte 1" → "Quatro Dedos parte 2"; "Quatro Dedos" → "Quatro Dedos parte 2". */
export function nextPartName(name: string): string {
  const t = name.trim();
  const n = partNumber(t) + 1;
  return /\bparte\s*\d+\s*$/i.test(t) ? t.replace(/\bparte\s*\d+\s*$/i, (m) => m.replace(/\d+/, String(n))) : `${t} parte ${n}`;
}

/** Ideia da parte nova: o pedido original (sem a nota de continuação anterior) + continuidade e o final da parte anterior. */
export function nextPartIdea(prev: Pick<Project, 'name' | 'idea' | 'scenes'>): string {
  const base = String(prev.idea ?? '').replace(/\n*CONTINUAÇÃO de "[^\n]*[\s\S]*$/, '').trim();
  const last = (prev.scenes ?? []).slice(-3).map((s) => (s.narration ?? s.title ?? '').trim()).filter(Boolean).join(' / ');
  return [
    base,
    `CONTINUAÇÃO de "${prev.name}": mesmo elenco, mesmos cenários e objetos, mesma época, mesmo visual e mesmas vozes; a história segue exatamente de onde a parte anterior terminou, sem recontar.`,
    'Personagens, cenários ou objetos NOVOS que o roteiro, o gibi ou o storyboard desta parte exigirem entram com nome e aparência próprios (sem copiar o rosto de ninguém do elenco); quem já é do elenco mantém nome, rosto, roupa e voz.',
    last ? `A parte anterior terminou com: ${last.slice(0, 400)}` : '',
  ].filter(Boolean).join('\n');
}
