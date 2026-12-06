/**
 * Painéis ajustáveis do editor: medidas válidas para o tamanho atual (função pura).
 * Prévia: 260 px até (largura − 300 px), para o painel lateral não sumir.
 * Área de cima (player): 160 px até (altura − TL_MIN), como no Premiere/DaVinci: o divisor desce até sobrar só a
 * barra, as ferramentas, a régua e uma faixa; as demais faixas rolam dentro da timeline. 0/ausente = padrão do CSS.
 */
/** Altura reservada à timeline inteira: barra (~36) + ferramentas (~44) + faixas (~262) + divisor. */
export const TL_RESERVE = 360;
/** Mínimo da timeline ao arrastar o divisor para baixo: barra + ferramentas + régua + uma faixa. */
export const TL_MIN = 200;
export function clampEdLayout(left: number, top: number, box: { width: number; height: number }): { left?: number; top?: number } {
  const l = left > 0 && box.width > 560 ? Math.round(Math.max(260, Math.min(box.width - 300, left))) : undefined;
  const t = top > 0 && box.height > 340 ? Math.round(Math.max(160, Math.min(box.height - TL_MIN, top))) : undefined;
  return { left: l, top: t };
}

/** "Prévia grande": ≈ 70% da largura para a prévia; a timeline continua com todas as faixas. */
export const bigPreview = (box: { width: number; height: number }) => clampEdLayout(box.width * 0.7, box.height - TL_RESERVE, box);
