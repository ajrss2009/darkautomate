import * as path from 'node:path';
import type { Project, Scene } from '../shared/types';

/*
 * PRIMEIRO / ÚLTIMO QUADRO e CONTINUIDADE:
 * o storyboard escolhe o quadro inicial de cada cena; o editor pode fixar também o último quadro
 * e ligar uma cena à anterior (o quadro final da anterior vira o primeiro desta). Aqui ficam as
 * regras puras de resolução de caminho, usadas pelo motor, pelos executores e pelos testes.
 */

const IMG = /\.(png|jpe?g|webp)$/i;

const absolute = (projectDir: string, file: string): string =>
  path.isAbsolute(file) ? file : path.join(projectDir, file);

/** Imagem já gerada da cena (artefato da etapa de imagem, senão qualquer imagem dos artefatos). */
export function sceneArtifactImage(sc: Scene): string | undefined {
  const own = sc.artifacts?.['image']?.find((f) => IMG.test(f));
  return own ?? Object.values(sc.artifacts ?? {}).flat().find((f) => IMG.test(f));
}

/**
 * Arquivo do primeiro ou do último quadro de uma cena.
 * - primeiro: firstFrame → sketch → (continuidade) quadro final da cena ligada → imagem gerada;
 * - último: lastFrame (undefined quando não há; quem chama decide repetir o primeiro, p.ex. loop).
 * Devolve caminho absoluto ou undefined.
 */
export function sceneFrameFile(
  p: Pick<Project, 'scenes'>,
  sc: Scene,
  projectDir: string,
  which: 'first' | 'last',
  seen = new Set<string>(),
): string | undefined {
  const rel = which === 'first' ? (sc.firstFrame || sc.sketch) : sc.lastFrame;
  if (rel) return absolute(projectDir, rel);
  if (which === 'last') return undefined;

  /* continuidade: o fim da cena anterior abre esta (corte invisível / ação contínua) */
  if (sc.continuityFrom && !seen.has(sc.id)) {
    const from = p.scenes.find((x) => x.id === sc.continuityFrom);
    if (from) {
      seen.add(sc.id);
      const f = sceneFrameFile(p, from, projectDir, 'last', seen) ?? sceneFrameFile(p, from, projectDir, 'first', seen) ?? sceneArtifactImage(from);
      if (f) return absolute(projectDir, f);
    }
  }

  const art = sceneArtifactImage(sc);
  return art ? absolute(projectDir, art) : undefined;
}

/** Nome curto do quadro (para logs). */
export const frameLabel = (file: string): string => path.basename(file);
