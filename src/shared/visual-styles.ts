/**
 * ESTILO VISUAL das histórias (quadrinho → vídeo, dorama, microdrama, remix, novela…): escolhido no Novo projeto.
 * O texto vira o começo do "Estilo de vídeo" do projeto — que o roteiro, a bíblia, os retratos (story-refs/characters)
 * e o prompt do MiniMax H3 já seguem e que prevalece sobre a aparência descrita na skill.
 */
export interface VisualStyle { id: string; label: string; hint: string; text: string }

export const VISUAL_STYLES: VisualStyle[] = [
  { id: 'realista', label: '🎥 Realista', hint: 'Live-action cinematográfico, fotorrealista',
    text: 'Estilo visual: realista — live-action cinematográfico, fotorrealista, pele e tecidos com textura real, luz de cinema.' },
  /* ids internos mantidos (projetos e modelos salvos): microdrama-realista = "Niji realista" (foto), niji-realista = "Niji semi-realista" */
  { id: 'microdrama-realista', label: '📱 Niji realista', hint: 'Série curta fotorrealista com estética Niji: atores de rosto idealizado e pele de porcelana, close-ups, luz suave (LoRA CROWN Niji no H3)',
    text: 'Estilo visual: Niji realista — Niji fotográfico (niji photographic): série curta fotorrealista (qualquer proporção), foto realista de atores jovens de rosto idealizado e pele de porcelana lisa e luminosa (o visual da LoRA CROWN Niji), nada de pintura, iluminação realista de fontes reais (janela, abajur, velas), cor natural, sem brilho de fantasia nem luar azul, close-ups e planos médios na altura dos olhos, luz do dia suave e difusa, tons quentes, fundo desfocado (pouca profundidade de campo), cenários do cotidiano (escola, casa, rua), expressões claras e naturais, aparência de câmera de celular de alta qualidade.' },
  { id: 'niji-realista', label: '✨ Niji semi-realista', hint: 'Semi-realista com pele de porcelana (LoRA CROWN Niji no MiniMax H3)',
    text: 'Estilo visual: Niji semi-realista (semi-realistic, porcelain skin) — render realista e cinematográfico com traços de rosto suaves, pele de porcelana luminosa, olhos expressivos, cabelo e tecidos com textura real, luz fotográfica suave. Nada de desenho chapado, traço ou cel shading.' },
  { id: 'anime', label: '🌸 Anime', hint: 'Anime 2D moderno, traço limpo e sombreamento cel',
    text: 'Estilo visual: anime 2D moderno — traço limpo, sombreamento cel, olhos expressivos, paleta saturada, mesma silhueta e figurino em toda cena. Nunca fotorrealista.' },
  { id: 'cartoon', label: '🎨 Cartoon 2D', hint: 'Desenho animado 2D, contornos grossos e cores chapadas',
    text: 'Estilo visual: cartoon 2D — desenho animado com contornos escuros, cores chapadas, formas simples e expressões exageradas. Nunca fotorrealista.' },
  { id: '3d', label: '🧸 Animação 3D', hint: 'Animação 3D CG estilo longa de estúdio',
    text: 'Estilo visual: animação 3D CG estilo longa de estúdio — personagens estilizados, materiais macios, iluminação global suave. Nunca fotorrealista, nunca desenho chapado.' },
];

export const visualStyleById = (id?: string): VisualStyle | undefined => VISUAL_STYLES.find((v) => v.id === id);

/** "Estilo de vídeo" final: texto do estilo escolhido + o que o usuário escreveu (sem repetir o estilo). */
export function composeVideoStyle(visualStyle?: string, free?: string): string | undefined {
  const v = visualStyleById(visualStyle);
  const f = (free ?? '').trim();
  if (!v) return f || undefined;
  if (f.startsWith('Estilo visual:')) return f;
  return [v.text, f].filter(Boolean).join(' ');
}
