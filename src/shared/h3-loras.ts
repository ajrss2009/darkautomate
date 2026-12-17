/*
 * LoRAs ADICIONAIS do MiniMax H3 no ComfyUI (lista do seletor de executor): só as de ESTILO.
 * Fora da lista: aceleração/velocidade (passos, turbo, lightx2v, Acc, adaptador pi-H3) e as de troca de personagem.
 * Em destaque: realismo / cinema (o visual de filme que o usuário quer — pele natural, luz de cena, textura de filme).
 */
export interface StyleLora { file: string; strength: number }

/** LoRA de velocidade (destilação): nunca é "adicional" — o workflow já traz a dele. */
export function isSpeedLora(name: string): boolean {
  return /(\d+)\s*[-_ ]?(?:step|nfe)|lightx2v|turbo|distill|\blcm\b|hyper|[-_]acc[-_]|causvid|fastwan|\brcm\b|\bdmd\b|taomate|pi_h3|dwd_adapter/i.test(name);
}
/** Troca/clone de personagem: muda o que o workflow faz, não o visual. */
export function isSwapLora(name: string): boolean { return /swap|clone|character[_ -]?swap/i.test(name); }
/** Realismo / cinema (nome em inglês ou chinês: 真实 = real, 电影 = filme, 质感 = textura). */
export function isRealCinemaLora(name: string): boolean {
  return /real(?:ism|istic)?|cinem|film|photo|movie|真实|电影|质感|写实/i.test(name);
}
/** A LoRA é do MiniMax H3? (o ComfyUI lista as LoRAs de todos os modelos juntas) */
export function isH3Lora(name: string): boolean { return /h3(?!\d)|minimax/i.test(name); }

/** Lista do seletor: realismo/cinema primeiro, depois as outras de estilo do H3. */
export function h3StyleLoras(names: string[]): { real: string[]; other: string[] } {
  const ok = names.filter((n) => isH3Lora(n) && !isSpeedLora(n) && !isSwapLora(n));
  return { real: ok.filter(isRealCinemaLora).sort(), other: ok.filter((n) => !isRealCinemaLora(n)).sort() };
}
/** Nome legível: sem pasta, extensão e sufixos de treino. */
export function loraLabel(file: string): string {
  return file.replace(/^.*[\\/]/, '').replace(/\.safetensors$/i, '').replace(/[_-]+/g, ' ').trim();
}
