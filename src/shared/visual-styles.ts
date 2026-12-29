/**
 * ESTILO VISUAL das histórias (quadrinho → vídeo, dorama, microdrama, remix, novela…): escolhido no Novo projeto.
 * O texto vira o começo do "Estilo de vídeo" do projeto — que o roteiro, a bíblia, os retratos (story-refs/characters)
 * e o prompt do MiniMax H3 já seguem e que prevalece sobre a aparência descrita na skill.
 */
/** previews: imagens de exemplo (relativas a dist/renderer) mostradas no cartão do estilo; engine: modelo + LoRA das imagens */
export interface VisualStyle { id: string; label: string; hint: string; text: string; previews?: string[]; engine?: string }

export const VISUAL_STYLES: VisualStyle[] = [
  { id: 'realista', label: '🎥 Realista', hint: 'Live-action cinematográfico, fotorrealista',
    text: 'Estilo visual: realista — live-action cinematográfico, fotorrealista, pele e tecidos com textura real, luz de cinema.' },
  /* ids internos mantidos (projetos e modelos salvos): microdrama-realista = "Niji realista" (foto), niji-realista = "Niji semi-realista" */
  { id: 'microdrama-realista', label: '📱 Niji realista', hint: 'Série curta fotorrealista com estética Niji: atores de rosto idealizado e pele de porcelana, close-ups, luz suave (LoRA CROWN Niji no H3)',
    text: 'Estilo visual: Niji realista — Niji fotográfico (niji photographic): série curta fotorrealista (qualquer proporção), foto realista de atores jovens de rosto idealizado e pele de porcelana lisa e luminosa (o visual da LoRA CROWN Niji), nada de pintura, iluminação realista de fontes reais (janela, abajur, velas), cor natural, sem brilho de fantasia nem luar azul, close-ups e planos médios na altura dos olhos, luz do dia suave e difusa, tons quentes, fundo desfocado (pouca profundidade de campo), cenários do cotidiano (escola, casa, rua), expressões claras e naturais, aparência de câmera de celular de alta qualidade.' },
  { id: 'niji-realista', label: '✨ Niji semi-realista', hint: 'Semi-realista com pele de porcelana (LoRA CROWN Niji no MiniMax H3)',
    text: 'Estilo visual: Niji semi-realista (semi-realistic, porcelain skin) — render realista e cinematográfico com traços de rosto suaves, pele de porcelana luminosa, olhos expressivos, cabelo e tecidos com textura real, luz fotográfica suave. Nada de desenho chapado, traço ou cel shading.' },
  /* estilos com LoRA de imagem (src/shared/image-loras.ts): retratos, cenários e objetos no Wan2GP com a LoRA do estilo */
  { id: 'realistic-snapshot', label: '📸 Realistic Snapshot', hint: 'Foto espontânea fotorrealista, pele real com poros, lente 85mm (Z-Image + LoRA RealisticSnapshot)',
    engine: 'Z-Image Turbo + LoRA RealisticSnapshot v5 · sem gatilho',
    text: 'Estilo visual: Realistic Snapshot — foto espontânea fotorrealista (candid photorealistic), pessoas reais de traços harmoniosos, pele real com poros, mãos naturais, lente 85mm f/2.8, luz natural ou prática do lugar, fundo desfocado, sem retoque.' },
  { id: 'human-after-all', label: '🧑 Human After All', hint: 'Rostos reais e beleza natural: pequenas imperfeições, expressões genuínas, pele real (Krea 2 + LoRA ta86_HAA)',
    engine: 'Krea 2 Turbo + LoRA ta86_HAA "Human After All" a 0,8 · gatilho ta86_haa', previews: ['styles/human-after-all-1.webp', 'styles/human-after-all-2.webp', 'styles/human-after-all-3.webp'],
    text: 'Estilo visual: Human After All — retrato fotorrealista de pessoas reais com personalidade, beleza natural, pequenas imperfeições (sardas, poros, assimetria leve), expressões genuínas e espontâneas, anatomia crível, luz natural ou prática do lugar, sem retoque.' },
  { id: 'noirven', label: '🌙 Noirven', hint: 'Foto íntima e sonhadora: pouca luz, luz quente de cima, tons suaves, grão (Krea 2 + LoRA NOIRVEN)',
    engine: 'Krea 2 Turbo + LoRA NOIRVEN · gatilho noirvenKR', previews: ['styles/noirven-1.webp'],
    text: 'Estilo visual: Noirven — foto fotorrealista íntima e sonhadora (dreamy, soft focus), luz quente de cima, sombras suaves e profundas, pouca luz ambiente, tons suaves, grão visível, pele natural sem retoque.' },
  { id: 'seedraai-2010', label: '📷 Digicam 2010', hint: 'Foto de câmera digital do começo dos anos 2010: flash direto, cores lavadas, grão (Krea 2 + LoRA SEEDRAAI 2010)',
    engine: 'Krea 2 Turbo + LoRA SEEDRAAI 2010 v2 · sem gatilho', previews: ['styles/seedraai-2010-1.webp'],
    text: 'Estilo visual: Digicam 2010 (SEEDRAAI 2010) — foto fotorrealista de câmera digital do começo dos anos 2010 (early-2010s digicam), flash direto na câmera, sombras duras naturais, cores lavadas, nitidez digital suave, grão, enquadramento casual, pele real.' },
  { id: 'what-i-like', label: '✨ What I like', hint: 'Estética cinematográfica do autor da LoRA a partir de prompts curtos: luz dramática, bokeh (Krea 2 + LoRA What I like)',
    engine: 'Krea 2 Turbo + LoRA What I like (epoch 10) · sem gatilho · funciona melhor com prompt curto',
    text: 'Estilo visual: What I like — foto fotorrealista cinematográfica, luz dramática de cinema, bokeh, alta qualidade e detalhe.' },
  { id: 'nexblend', label: '🇰🇷 NexBlend K-drama', hint: 'Retrato fotorrealista com estética de dorama e moda coreana: traços refinados, pele real, luz suave (Krea 2 + LoRA NexBlend 1.2)',
    engine: 'Krea 2 Turbo + LoRA NexBlend 1.2 · sem gatilho', previews: ['styles/nexblend-1.webp'],
    text: 'Estilo visual: NexBlend K-drama — retrato fotorrealista com estética de dorama e de foto de moda coreana, traços refinados e naturais, pele real, luz natural suave ou luzes quentes da cidade, profundidade de campo rasa.' },
  { id: 'nexblend-11', label: '👑 NexBlend 1.1 editorial', hint: 'Retrato fotorrealista editorial coreano: vestidos, joias, luz difusa (Krea 2 + LoRA NexBlend 1.1)',
    engine: 'Krea 2 Turbo + LoRA NexBlend 1.1 · sem gatilho', previews: ['styles/nexblend-11-1.png'],
    text: 'Estilo visual: NexBlend 1.1 editorial — retrato fotorrealista com estética editorial e de dorama coreano, traços refinados e naturais, pele real, luz difusa suave, tecidos e joias detalhados.' },
  { id: 'porcelain-skin', label: '🤍 Porcelain Skin', hint: 'Pele clara, fria e lisa, luz suave e uniforme — clareia a pele de todo o elenco (Krea 2 + LoRA Porcelain Skin a 0,5)',
    engine: 'Krea 2 Turbo + LoRA Porcelain Skin v1 a 0,5 · gatilho porcelain skin', previews: ['styles/porcelain-skin-1.png'],
    text: 'Estilo visual: Porcelain Skin — retrato fotorrealista com pele clara de marfim, tom frio, textura lisa e detalhada, luz suave e uniforme.' },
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
