/**
 * ESTILOS DE IMAGEM COM LoRA (escolhidos no Estilo visual do Novo projeto): retratos, cenários e objetos saem do Wan2GP com a
 * LoRA do estilo e o gatilho dela no começo do prompt; o texto de estilo segue o jeito dos prompts de exemplo de cada LoRA.
 * Os pesos ficam no repositório (models/loras/<família>/) e em <Wan2GP>/loras/<família>/.
 */
export interface ImageLoraStyle {
  id: string; test: RegExp; template: string; family: 'z_image' | 'krea2'; file: string; trigger: string;
  /** estilo das IMAGENS (retratos, cenários, objetos) */
  image: string;
  /** estilo no VÍDEO (sem gatilho nem "selfie": o H3 não usa a LoRA) */
  video: string;
}
export const IMAGE_LORA_STYLES: ImageLoraStyle[] = [
  {
    id: 'realistic-snapshot', test: /realistic\s*snapshot|snapshot realista/i, template: 'wan2gp-image-realistic-snapshot.json',
    family: 'z_image', file: 'RealisticSnapshot-Zimage-Turbov5.safetensors', trigger: '',
    image: 'A candid photorealistic snapshot of naturally attractive real people with harmonious facial proportions, realistic facial anatomy, authentic skin texture with visible pores and subtle color variation, natural hands with natural pressure, a spontaneous relaxed expression, photographed with an 85mm lens at f/2.8 in soft natural or warm practical light motivated by the location, with cool reflections adding contrast to the shadows, shallow depth of field, softly blurred background, unretouched, no text, no watermark',
    video: 'Cinematic live-action film, photorealistic candid look, naturally attractive real people, authentic skin texture, soft natural or warm practical light from the location, shallow depth of field, unretouched',
  },
  {
    /* ta86_HAA "Human After All" (Krea 2): rostos reais, beleza natural, pequenas imperfeições, expressões genuínas; gatilho ta86_haa;
       força 0,5–1,0 → 0,8. Os exemplos do usuário (lanchonete, chifres, rapaz rindo) são dela */
    id: 'human-after-all', test: /human after all|ta86/i, template: 'wan2gp-image-human-after-all.json',
    family: 'krea2', file: 'ta86_haa-human-after-all-krea2-v1.safetensors', trigger: 'ta86_haa',
    image: 'A candid photorealistic portrait of naturally attractive real people with individual character, believable anatomy and natural facial proportions, genuine spontaneous expressions, authentic skin texture with small natural imperfections (freckles, pores, subtle asymmetry), natural hands, soft natural or warm practical light motivated by the location, shallow depth of field, softly blurred background, unretouched, no text, no watermark',
    video: 'Cinematic live-action film, photorealistic, real people with individual character and genuine expressions, authentic skin texture with small natural imperfections, soft natural or practical light, shallow depth of field',
  },
  {
    id: 'noirven', test: /noirven/i, template: 'wan2gp-image-noirven.json',
    family: 'krea2', file: 'noirvenkr-krea-2-base7.safetensors', trigger: 'noirvenKR',
    image: 'Photorealistic photograph with a dreamy, intimate, slightly ethereal soft-focus look: warm light from above, soft shadows, very low ambient light, muted tones, deep shadows, gentle illumination, visible digital noise and grain, slight softness and a little handheld blur, the feel of a nighttime phone snapshot rather than a crisp studio image, natural unretouched skin, intimate casual aesthetic, no text, no watermark',
    video: 'Cinematic live-action film, photorealistic, dreamy intimate soft-focus look, warm light from above, soft shadows, low ambient light, muted tones, deep shadows, visible grain, natural unretouched skin',
  },
  {
    /* SEEDRAAI 2010 v2: sem gatilho; força 1,0 (faixa 0,6–1,3); prompts simples em linguagem natural */
    id: 'seedraai-2010', test: /seedraai|digicam|early.?2010s/i, template: 'wan2gp-image-seedraai-2010.json',
    family: 'krea2', file: 'SEEDRAAI-Early-2010s-Digicam-Photography-Krea2Turbo-v2.safetensors', trigger: '',
    image: 'A candid early-2010s digicam photo, direct on-camera flash with natural hard shadows and slightly imperfect exposure, casual framing, washed-out colors, soft digital sharpness, realistic skin, subtle grain and a little motion blur, vintage Instagram snapshot, spontaneous expression, no text, no watermark',
    video: 'Cinematic live-action film, photorealistic, early-2010s amateur digital camera look, direct flash, washed-out colors, soft digital sharpness, subtle grain, realistic skin, casual handheld framing',
  },
  {
    /* "What I like" (Krea 2): estética do autor a partir de prompts CURTOS (prompt longo perde efeito); força útil -1..2; sem gatilho;
       "amplificador" do autor no fim */
    id: 'what-i-like', test: /what i like/i, template: 'wan2gp-image-what-i-like.json',
    family: 'krea2', file: 'what-i-like-krea-2-epoch-10.safetensors', trigger: '',
    image: 'Photorealistic cinematic photo, masterpiece, best quality, cinematic lighting, dramatic lighting, bokeh, high quality, high detail',
    video: 'Cinematic live-action film, photorealistic, cinematic dramatic lighting, shallow depth of field with bokeh',
  },
  {
    /* NexBlend 1.2 (Krea 2): retrato fotorrealista com estética coreana (K-drama, moda, Seul, hanbok/Joseon); sem gatilho;
       prompts curtos e naturais como os exemplos do autor; a etnia NÃO vai no prompt (vem do elenco do projeto) */
    id: 'nexblend', test: /nexblend/i, template: 'wan2gp-image-nexblend.json',
    family: 'krea2', file: 'NexBlend12kr2.safetensors', trigger: '',
    image: 'high-quality photorealistic portrait in a trendy Korean drama and fashion photography aesthetic, refined natural facial features, realistic skin, soft natural lighting or warm city lights, elegant poised posture, shallow depth of field, no text, no watermark',
    video: 'Cinematic live-action Korean drama look, photorealistic, refined natural features, realistic skin, soft natural lighting or warm city lights, shallow depth of field',
  },
  {
    /* NexBlend 1.1 (Krea 2): versão anterior, mais "fantasia/editorial" (vestidos, castelos, joias) */
    id: 'nexblend-11', test: /nexblend\s*1\.?1/i, template: 'wan2gp-image-nexblend-11.json',
    family: 'krea2', file: 'NexBlend11KR2.safetensors', trigger: '',
    image: 'high-quality photorealistic portrait in an elegant Korean editorial and drama aesthetic, refined natural facial features, realistic skin, soft diffused light, graceful poised posture, detailed fabrics and jewelry, shallow depth of field, no text, no watermark',
    video: 'Cinematic live-action Korean drama look, photorealistic, refined natural features, realistic skin, soft diffused light, shallow depth of field',
  },
  {
    /* Porcelain Skin v1 (Krea 2): pele clara, fria e lisa; gatilho "porcelain skin"; força 0,3–0,6 (≥1 dá ruído de "flocos") → 0,5.
       Clareia a pele de TODO o elenco. No vídeo nada de "porcelain" (desligaria a LoRA de cinema do H3) */
    id: 'porcelain-skin', test: /porcelain skin/i, template: 'wan2gp-image-porcelain-skin.json',
    family: 'krea2', file: 'porcelain-skin-krea2-v1.safetensors', trigger: 'porcelain skin',
    image: 'photorealistic portrait, pale ivory white skin, cool toned skin, fine detailed smooth skin texture, soft even lighting, refined natural features, shallow depth of field, no text, no watermark',
    video: 'Cinematic live-action film, photorealistic, fair luminous skin with fine smooth texture, soft even lighting, shallow depth of field',
  },
];
export const imageLoraStyle = (style = ''): ImageLoraStyle | undefined => IMAGE_LORA_STYLES.find((s) => s.id === 'nexblend-11' && s.test.test(style)) ?? IMAGE_LORA_STYLES.find((s) => s.test.test(style));
