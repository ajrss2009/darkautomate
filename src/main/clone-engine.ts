import type { Project, Settings } from '../shared/types';
import type { NewProjectInput } from './settings';
import { getAnyRoute, getSkill } from './library';
import { applyQuality } from './presets';

/* Clonar vídeo: o motor é escolhido no projeto — cada motor tem a sua skill (prompts) e a sua rota (etapas). */
export type CloneEngine = 'viggle' | 'h3' | 'h3swap' | 'guru' | 'guruh3' | 'h3wan' | 'h3trechos' | 'h3pika' | 'h3cont';
export const CLONE_ENGINES: Record<CloneEngine, { label: string; skillId: string; routeId: string }> = {
  viggle: { label: 'Viggle 2 (mantém movimento, câmera e tempo quadro a quadro)', skillId: 'clonar-video-troca', routeId: 'clonar-video-troca' },
  h3: { label: 'MiniMax H3 vídeo-para-vídeo (recria a cena com o vídeo como referência)', skillId: 'clonar-video-h3-v2v', routeId: 'clonar-video-h3-v2v' },
  h3swap: { label: 'MiniMax H3 Character Swap (LoRA de troca: mantém a atuação, troca a pessoa)', skillId: 'clonar-video-h3-v2v', routeId: 'clonar-video-h3-swap' },
  guru: { label: 'Guru Motion Control (Kling Character to Video, ilimitado, sem GPU)', skillId: 'clonar-video-troca', routeId: 'clonar-video-guru-motion' },
  h3wan: { label: 'Só MiniMax H3 (LoRA character swap no Wan2GP direto no vídeo original, sem Guru)', skillId: 'clonar-video-troca', routeId: 'clonar-video-h3-wan2gp' },
  guruh3: { label: 'Guru Motion + troca no MiniMax H3 (movimento pelo Kling, depois a LoRA character swap do H3 no Wan2GP)', skillId: 'clonar-video-troca', routeId: 'clonar-video-guru-h3' },
  h3trechos: { label: 'MiniMax H3 Ref2VA UltraFrame em trechos de 5 s no Wan2GP (todos os personagens de cada trecho no mesmo pedido)', skillId: 'clonar-video-troca', routeId: 'clonar-video-h3-ultraframe-trechos' },
  h3cont: { label: 'MiniMax H3 troca contínua no Wan2GP (Singularity V2 + Character Swap v1.5, 4 passos; janelas que continuam uma da outra, vários personagens de uma vez)', skillId: 'clonar-video-troca', routeId: 'clonar-video-h3-troca-continua' },
  h3pika: { label: 'MiniMax H3 + Pika H3 Flex em trechos de 5 s no Wan2GP (6 passos, mais rápido; todos os personagens de cada trecho no mesmo pedido)', skillId: 'clonar-video-troca', routeId: 'clonar-video-h3-pika-trechos' },
};

export const DEFAULT_CLONE_ENGINE: CloneEngine = 'h3swap';
export const isCloneSkill = (id?: string): boolean => /^clonar-video/.test(id ?? '');
export const cloneEngineOf = (p: Pick<Project, 'cloneEngine' | 'skillId' | 'routeId'>): CloneEngine | undefined =>
  p.cloneEngine ?? (p.routeId === CLONE_ENGINES.h3cont.routeId ? 'h3cont' : p.routeId === CLONE_ENGINES.h3pika.routeId ? 'h3pika' : p.routeId === CLONE_ENGINES.h3trechos.routeId ? 'h3trechos' : p.routeId === CLONE_ENGINES.h3wan.routeId ? 'h3wan' : p.routeId === CLONE_ENGINES.guruh3.routeId ? 'guruh3' : p.routeId === CLONE_ENGINES.guru.routeId ? 'guru' : p.routeId === CLONE_ENGINES.h3swap.routeId ? 'h3swap' : p.routeId === CLONE_ENGINES.h3.routeId ? 'h3' : isCloneSkill(p.skillId) ? 'viggle' : undefined);
export const parseCloneEngine = (v: unknown): CloneEngine | undefined =>
  v === 'h3cont' || v === 'continuo' || v === 'contínuo' || v === 'continuous' || v === 'troca-continua' ? 'h3cont' : v === 'h3pika' || v === 'pika' || v === 'pika-h3' || v === 'h3-pika' || v === 'pika-flex' ? 'h3pika' : v === 'h3trechos' || v === 'ultraframe' || v === 'h3-ultraframe' || v === 'trechos' || v === 'ref2va-ultraframe' ? 'h3trechos' : v === 'viggle' || v === 'viggle2' || v === 'viggle-2' ? 'viggle' : v === 'h3' || v === 'minimax-h3' || v === 'minimax' ? 'h3' : v === 'h3swap' || v === 'swap' || v === 'character-swap' || v === 'h3-swap' ? 'h3swap' : v === 'guruh3' || v === 'guru-h3' || v === 'guru+h3' ? 'guruh3' : v === 'h3wan' || v === 'h3-wan2gp' || v === 'h3-wan' || v === 'so-h3' ? 'h3wan' : v === 'guru' || v === 'guru-motion' || v === 'motion-control' || v === 'kling-motion' ? 'guru' : undefined;

/** Na criação: skill de clone + motor escolhido → skill e rota daquele motor. */
export function withCloneEngine<T extends NewProjectInput & { cloneEngine?: unknown }>(input: T): T {
  if (!isCloneSkill(input.skillId)) return input;
  /* padrão: MiniMax H3 Character Swap (troca de verdade, rápido); a rota escolhida à mão vence quando não veio motor */
  const e = parseCloneEngine(input.cloneEngine) ?? (input.routeId && Object.values(CLONE_ENGINES).some((x) => x.routeId === input.routeId) && input.routeId !== CLONE_ENGINES.viggle.routeId ? undefined : DEFAULT_CLONE_ENGINE);
  if (!e) return input;
  return { ...input, skillId: CLONE_ENGINES[e].skillId, routeId: CLONE_ENGINES[e].routeId };
}

/** Num projeto existente: troca o motor (skill + rota da biblioteca, com a qualidade do projeto). As cenas e anexos ficam. */
export function setCloneEngine(s: Settings, p: Project, engine: CloneEngine): Project {
  const e = CLONE_ENGINES[engine];
  const route = getAnyRoute(s, e.routeId);
  const skill = getSkill(s, e.skillId);
  if (!route || !skill) throw new Error(`motor de clone "${engine}": rota ou skill não encontrada`);
  p.cloneEngine = engine;
  p.skillId = skill.id;
  p.skill = JSON.parse(JSON.stringify(skill));
  p.routeId = route.id;
  p.route = applyQuality(JSON.parse(JSON.stringify(route)), p.quality ?? 'standard');
  return p;
}
