/**
 * "➕ Parte 2": continuação de um projeto que NÃO é série (ex.: gibi em várias partes). O projeto novo nasce com o mesmo
 * elenco congelado (personagens, cenários e objetos da biblioteca), a mesma rota, vozes, estilo e legendas; o usuário só
 * anexa as páginas novas. Funções puras — o main cria o projeto e copia os campos.
 */
import type { Project } from './types';

/** Campos do projeto anterior que a parte nova herda (mesma produção). */
export const NEXT_PART_KEEP = [
  'route', 'characters', 'cast', 'narrationVoice', 'palette', 'styleRef', 'videoStyle', 'subtitles', 'subtitleStyle', 'executorBypass',
  'h3Speech', 'h3SpeechMode', 'variants', 'thumbnailTemplate', 'plugins', 'memories', 'presentation', 'mediaSources', 'audioFirst',
  'disclosure', 'musicVolume', 'sfxVolume', 'musicOff', 'dramaSfx', 'faceSheets', 'period',
] as const;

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
    last ? `A parte anterior terminou com: ${last.slice(0, 400)}` : '',
  ].filter(Boolean).join('\n');
}
