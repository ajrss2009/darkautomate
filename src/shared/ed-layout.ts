/**
 * Painéis ajustáveis do editor: medidas válidas para o tamanho atual (função pura).
 * Prévia: 260 px até (largura − 300 px), para o painel lateral não sumir.
 * Área de cima (player): 160 px até (altura − reserva), onde a reserva é a altura REAL da timeline com todas as faixas
 * (medida no editor) + barra e ferramentas: o player cresce até a timeline ficar justa, sem barra de rolagem. 0/ausente = padrão do CSS.
 */
/** Altura reservada à timeline inteira: barra (~36) + ferramentas (~44) + faixas (~262) + divisor. */
export const TL_RESERVE = 360;
/** Escala mínima da altura das faixas quando o player desce (como Premiere/DaVinci: faixas mais baixas, sem rolagem). */
export const TL_K_MIN = 0.55;
export function clampEdLayout(left: number, top: number, box: { width: number; height: number }, reserve = TL_RESERVE): { left?: number; top?: number } {
  const l = left > 0 && box.width > 560 ? Math.round(Math.max(260, Math.min(box.width - 300, left))) : undefined;
  const t = top > 0 && box.height > 340 ? Math.round(Math.max(160, Math.min(box.height - reserve, top))) : undefined;
  return { left: l, top: t };
}

/** "Prévia grande": ≈ 70% da largura para a prévia; a timeline continua com todas as faixas. */
export const bigPreview = (box: { width: number; height: number }, reserve = TL_RESERVE) => clampEdLayout(box.width * 0.7, box.height - reserve, box, reserve);
