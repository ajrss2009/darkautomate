/**
 * Painéis ajustáveis do editor: medidas válidas para o tamanho atual (função pura).
 * Prévia: 260 px até (largura − 300 px), para o painel lateral não sumir; área de cima: 200 px até (altura − 360 px),
 * para a timeline mostrar TODAS as faixas (régua, FX, vídeo, narração, música, efeitos, legendas) + barra e ferramentas. 0/ausente = padrão do CSS.
 */
/** Altura reservada à timeline inteira: barra (~36) + ferramentas (~44) + faixas (~262) + divisor. */
export const TL_RESERVE = 360;
export function clampEdLayout(left: number, top: number, box: { width: number; height: number }): { left?: number; top?: number } {
  const l = left > 0 && box.width > 560 ? Math.round(Math.max(260, Math.min(box.width - 300, left))) : undefined;
  const t = top > 0 && box.height > 340 ? Math.round(Math.max(200, Math.min(box.height - TL_RESERVE, top))) : undefined;
  return { left: l, top: t };
}

/** "Prévia grande": ≈ 70% da largura para a prévia; a timeline continua com todas as faixas. */
export const bigPreview = (box: { width: number; height: number }) => clampEdLayout(box.width * 0.7, box.height - TL_RESERVE, box);
