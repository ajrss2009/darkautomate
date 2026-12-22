/**
 * Skills e rotas que o usuário criou na biblioteca e que passaram a ser PADRÃO (vêm com o app, inclusive na
 * cópia portátil e num clone do GitHub): remix, drama, storyboard e quadrinho. Gerado a partir de
 * FilmForgeData/workspace/library em 2026-12-22. Uma skill/rota com o mesmo id de outra padrão
 * substitui a antiga (era a personalização do usuário). Fora da cópia: a reserva Wan2GP wan2gp-h3-flf.json do
 * Quadrinho Frame Inicial + Final (o executor Wan2GP não preenche {{end_image}}; falhava sempre). Editar no app grava uma personalização, como em qualquer padrão.
 */
import type { Route, Skill } from '../shared/types';

export const PORTABLE_SKILLS = ([
 {
  "id": "dorama-h3-taomate",
  "name": "Dorama vertical — MiniMax H3 Taomate (hook, virada e gancho)",
  "description": "Dorama/novelinha vertical 9:16 em pt-BR com IA: nicho com demanda (rural/sertanejo com fé, thriller/máfia localizado, fantasia de lobisomem/vampiro, romance), premissa em uma frase, vilão claro, hook visual em 3 s, três golpes no protagonista, virada e final com gancho para o próximo episódio. Elenco fixo com referências únicas na biblioteca, um plano por fala (plano/contraplano) e fala gerada no clipe pelo MiniMax H3 Taomate.",
  "global": "Episódio de novela vertical (9:16) feito para reter: **premissa em uma frase** que qualquer pessoa repete (\"a faxineira humilhada era a dona de tudo\"), **um vilão odiável** (sogra, ex, madrasta, chefe) e **elenco fixo**.\n\n**Nichos com demanda no Brasil (use o do projeto; se não houver, escolha um):**\n1. Rural/sertanejo com fé e superação (melhor relação demanda/oferta, público fiel).\n2. Thriller, máfia e ação localizados no Brasil (público masculino 25–44, pouca concorrência original).\n3. Fantasia de lobisomem/vampiro em pt-BR original (demanda global, quase sem oferta nacional; efeitos de transformação e noite funcionam bem com IA).\n4. Romance LGBTQ+ leve e natural, com elenco carismático.\n- Tropos saturados (CEO bilionário, vingança, herdeira, bebê secreto) **só como tempero** dentro de um desses nichos (ex.: o peão que é CEO; a vingança no interior).\n\n**Ângulos de episódio (gire entre episódios):** humilhação pública → revelação de identidade; segredo descoberto por um objeto (anel, carta, contrato); inversão de poder (o humilhado vira o dono); confissão no limite; mudança física/sobrenatural; traição em família; prova de caráter (carteira perdida, dívida paga).\n\n**Estrutura do episódio (~2 min 15 s, 10 cenas narrativas):**\n1. Hook visual em 3 s, sem precisar de som (tapa, anel virado, contrato assinado, porta abrindo, dinheiro no chão) + a fala mais forte.\n2–3. Três golpes no protagonista em escalada nos primeiros 30 s.\n4–6. Desenvolvimento com um pico emocional a cada 15–30 s (silêncio na hora do golpe).\n7–8. **Virada**: a revelação que muda quem tem o poder.\n9. Reação/consequência imediata.\n10. Últimos 5 s: **uma pergunta em uma frase** (reconhecimento, exposição, inversão de poder, confissão ou transformação) — nunca cena resolvida nem pergunta genérica.\n\nCada cena narrativa vira 1 a 3 clipes de 2 a 10 s. Vertical: rosto centralizado, close e plano médio, nada importante nas bordas.\n\n### Ritmo e linguagem (medidos em dramas de referência com 0,2 a 5 milhões de views)\n\n- **Planos**: mediana de **2 a 4 s** (dramas com IA de melhor desempenho: 1,8 s, 2,0 s e 3,9 s). Insert/detalhe de **1 a 1,5 s**; plano de situação de **3 a 6 s**; **nenhum plano acima de 6 s**. Cerca de 15 a 25 planos por minuto.\n- **Gramática**: plano de situação curto → **plano/contraplano** em close ou plano médio, **um plano por fala**; quem fala pode dividir o quadro com quem escuta (plano a dois, por cima do ombro, os dois de perfil frente a frente) — **só quem fala sozinho em quadro APENAS no telefonema** (regra abaixo); reação do outro personagem num novo plano; plano por cima do ombro e plano a dois de vez em quando; insert do objeto da trama (dinheiro, carteira, anel, carta, relógio).\n- **Hook**: a cena 1 abre nos **3 primeiros segundos** com um detalhe visual de conflito que funciona sem som (mão, objeto, porta, olhar de choque) e logo a fala mais forte. Nada de apresentação.\n- **Fala**: falas de **5 a 12 palavras**, frases curtas e naturais; **cerca de 20 palavras a cada 10 s** (nunca mais de 27); fala em ~60 % do tempo, pausas de ~0,5 s entre falas; nem todo plano tem fala (reação, insert).\n- **Escalada**: três golpes no protagonista nos primeiros 30 s; um pico emocional a cada 15 a 30 s; vilão claro.\n- **Final**: os últimos 5 s terminam numa **pergunta em uma frase** (reconhecimento, revelação, inversão de poder, confissão) — nunca numa cena resolvida.\n- **Visual**: fotorrealismo cinematográfico, profundidade de campo curta, contraste quente/frio, figurino e cores sempre iguais; sem texto, letreiro ou balão na imagem; legenda grande só na montagem.\n\n### Elenco, referências e clones\n\n- A bíblia fixa para cada personagem: **idade → compleição → pele → rosto → olhos → cabelo (cor, comprimento, penteado) → ROUPA COM CORES → marcas**, e a voz (idade, tom, timbre, ritmo). Cenários e objetos importantes também entram na bíblia.\n- O app gera para cada item uma **referência única** (personagem: UMA figura de frente, corpo inteiro; cenário: plano geral sem pessoas; objeto: o objeto sozinho) e grava na biblioteca como capa do item. Folhas de várias vistas só servem de identidade para gerar essa referência — **nunca vão direto para o vídeo** (o ref2video clona o personagem).\n- Em cada plano, diga **quantas pessoas estão em quadro**; **cada personagem aparece uma única vez** (sem duplicatas, gêmeos, reflexos ou cópias). Só quem aparece no plano recebe referência; nome citado só na fala não entra em quadro.\n\n### Planos do MiniMax H3 (o app monta o prompt)\n\nNo plano de cenas, cada cena é UM clipe de **2 a 10 s** com 1 a 5 planos em `shots` (tempo, enquadramento, câmera, ação em INGLÊS com nomes em MAIÚSCULAS, posição e cor da roupa, quem fala, fala em pt-BR e identidade vocal em inglês na primeira fala). Preencha também `location`, `props`, `setting`, `soundscape` e `music: \"N/A\"`. O app transforma isso no prompt ref2v Full-Reference de uma linha (`[Shot N]`, `At MM:SS.mmm`, `(S1)`, `<d>[Portuguese] …</d>`, `overall_soundscape`, `non_diegetic_music`) e envia as referências como `<Picture N>`. Não escreva o prompt do modelo à mão.",
  "steps": {
   "script": "Escreva primeiro: NICHO, PREMISSA (uma frase), VILÃO, PROMESSA do episódio e a PERGUNTA do gancho final. Depois as 10 cenas narrativas com ação curta e falas `NOME: fala` em pt-BR original (nada de português de Portugal ou tradução literal). Conte as palavras: ~20 por 10 s.",
   "bible": "`## Personagens fixos` (2 a 4 personagens; INGLÊS: idade, compleição, pele, rosto, olhos, cabelo, ROUPA COM CORES, marcas) e `## Vozes` (pt-BR: idade, tom, timbre, ritmo, sotaque regional quando fizer sentido).",
   "sets": "`## Cenários` (no máximo 3 lugares) e `## Objetos` da trama (o objeto do hook e o da virada), em INGLÊS.",
   "scene_plan": "Cenas (clipes) de 2 a 10 s somando a duração do projeto, com `shots` em plano/contraplano, um plano por fala, insert do objeto da trama no hook e na virada; a última cena termina na pergunta do gancho, segurada no rosto de quem reage.",
   "video": "O app monta o prompt ref2v e envia as referências únicas do elenco e do cenário. Nada a escrever à mão.",
   "subtitles": "Legendas grandes e legíveis (muita gente assiste sem som), no máximo 2 linhas, palavra-chave em destaque.",
   "edit": "Corte seco; música emocional brasileira discreta (sertanejo/gospel/cordas, conforme o nicho), silêncio no golpe; -14 LUFS.",
   "review": "Reprove: hook depois de 3 s; menos de 3 golpes em 30 s; sem virada; final resolvido ou sem pergunta; duas falas no mesmo plano; clone; rosto/figurino mudando; fala acima de 27 palavras por 10 s; texto na imagem.",
   "metadata": "Título com a premissa e a curiosidade (\"Ela foi humilhada no casamento… sem saber quem era o noivo\"); descrição com o gancho; hashtags do nicho; aviso de IA.",
   "thumbnail": "Frame real do clipe com o confronto (dois rostos), 3 a 5 palavras grandes; paleta carmim, esmeralda e dourado quente quando o nicho for retrô."
  },
  "appearance": "micro_drama",
  "routeId": "dorama-h3-taomate",
  "aspect": "9:16",
  "durationSec": 135,
  "language": "pt-BR",
  "presentation": "generated",
  "mixSources": [
   "ai"
  ],
  "outputStyle": "📱 Dorama vertical 9:16 · pt-BR original\n🪝 Hook em 3 s · 3 golpes em 30 s · virada · gancho final\n🎭 Vilão claro · plano/contraplano · planos de 2–4 s\n🎬 MiniMax H3 Taomate · fala no clipe · sem clones",
  "scriptEnding": "next",
  "multiVoice": true,
  "reviewCriteria": "Hook visual nos 3 primeiros segundos; três golpes no protagonista nos primeiros 30 s; um pico emocional a cada 15–30 s; virada clara; últimos 5 s com UMA pergunta de gancho; um plano por fala (quem escuta pode estar no quadro; só no telefonema cada um sozinho) (9:16, rosto centralizado); planos de 1 a 6 s; falas de 5–12 palavras (~20 palavras por 10 s, máx. 27); nenhum clone; elenco e figurino iguais em todas as cenas; fala pt-BR natural; sem texto na imagem."
 },
 {
  "id": "microdrama-30s",
  "name": "Microdrama curto — formato Higgsfield (duração livre, em blocos de 30 s)",
  "description": "Short drama no formato do Higgsfield: duração livre (30 s, 60 s, 90 s…), calibrada em blocos de 30 s — 4 a 6 falas e um lugar por bloco, 1 a 2 personagens. Abre com pergunta ou acusação, termina numa virada que inverte a primeira fala (ou cliffhanger). Folhas de personagem e de ambiente como referência, fala no idioma do projeto e elenco com uma voz por personagem.",
  "global": "Formato do **Higgsfield Short Drama**: episódio curto, conflito imediato e virada no fim. Serve para novela/microdrama — **não** para adaptar quadrinho (para isso existe a skill de quadrinho dinâmico).\n\n**Regras do formato**\n- **A duração é livre** (30 s, 60 s, 90 s, 2 min…). O formato se repete em **blocos de 30 s**:\n  - **4 a 6 falas por bloco** (30 s = 4–6; 60 s = 8–12; 90 s = 12–18);\n  - **1 lugar por bloco** (dois blocos podem dividir o mesmo lugar; no máximo 2–3 lugares no total);\n  - **1 a 2 personagens** no episódio inteiro.\n- **Planos de 1 a 2 s**: 30 s ≈ 15–25 planos; 60 s ≈ 30–50; 90 s ≈ 45–75.\n- **Primeira fala = pergunta ou acusação** (\"De quem é esse batom?\"). A **última fala = a virada** que inverte a primeira (ou um cliffhanger).\n- Cada fala em citação, com quem fala; no máximo 8–10 palavras por linha.\n- **Look**: lugar, luz e câmera declarados (\"film look, close-ups, slow push-ins, luz dourada de fim de tarde\").\n- **Planos de 1 a 2 s** (30 s ≈ 15–25 planos), cobrindo: master, close de quem fala, reação de quem ouve, insert do objeto-chave, plano segurado no fim.\n- **Folhas de personagem** (etapa `bible`) e **folha do lugar** (etapa `sets`) como referência de todas as cenas.\n- Fala no **idioma do projeto**; no H3 entra como `(S1) says: <d>[Portuguese] fala</d>`.\n- Sem narração, sem texto na imagem.\n\n**O que o Higgsfield faz e vale copiar**\n- Elenco criado uma vez (folha de personagem) e reusado; locais e objetos como referências, com variações (\"o mesmo lugar à noite\").\n- Estilo cinematográfico realista, 9:16, rascunho antes do final.",
  "steps": {
   "script": "Roteiro de episódio curto, no formato:\n\n```\n[LUGAR: ... | LUZ: ... | LOOK: ...]\nNOME: \"fala (pergunta ou acusação)\"\nNOME: \"fala\"\nNOME: \"fala\"\nNOME: \"fala (a virada)\"\n```\n\n- 4 a 6 falas por bloco de 30 s (60 s = 8–12 falas; 90 s = 12–18), duas pessoas.\n- A primeira pergunta/acusação precisa ser respondida (ou invertida) pela última fala.\n- Nada de narração nem de explicação de contexto.",
   "bible": "Folhas de personagem: um cartão por personagem (frente, 3/4, corpo inteiro, 2 expressões), aparência fixa em inglês, idade, figurino e voz (gênero, timbre, jeito). Salve em `assets/characters` — o H3 usa como `<Picture 2..4>`.",
   "sets": "Folha do **único lugar**: planta, época, materiais, luz e clima (as mesmas palavras em todo prompt). Se houver variação (noite/dia), registre como estado do mesmo lugar, não como um lugar novo.",
   "scene_plan": "Cenas de 2 a 4 s agrupando 2–4 planos; **todo plano de 1 a 2 s** (o número de cenas cresce com a duração). Campos: `id`, `narration` (a fala), `speaker`, `emotion`, `delivery`, `durationSec`, `visualIntent` e `h3Visual` com `[Shot N] ...` na mesma linha, `h3VisualSrc: \"plan\"`. A última cena segura a imagem (2–3 s) para a virada.",
   "image": "Um keyframe por cena, no enquadramento do primeiro plano, com o elenco e o lugar das folhas. Realista, cinematográfico, sem texto.",
   "video": "H3 fala a linha (`<d>[Portuguese] ...</d>`), lábios sincronizados, atuação contida; a câmera muda a cada plano; sem mudar rosto, roupa ou objeto.",
   "subtitles": "Legenda a fala, 2 linhas no máximo, zona segura.",
   "edit": "Corte seco; planos de 1–2 s; a última imagem fica no ar. -14 LUFS.",
   "review": "Reprove se: a contagem de falas não bater com a duração (4–6 por bloco de 30 s); mais de um lugar ou mais de dois personagens; menos de 4 falas; a primeira fala não for pergunta/acusação; não houver virada; rosto/figurino diferentes; texto na imagem; narração.",
   "metadata": "Título com o tropo + a virada (até 60 caracteres), descrição que termina perguntando o que vem depois.",
   "thumbnail": "Close do instante antes da virada, 3 palavras no máximo que abrem uma pergunta."
  },
  "appearance": "micro_drama",
  "routeId": "microdrama-30s",
  "aspect": "9:16",
  "durationSec": 30,
  "language": "pt-BR",
  "presentation": "generated",
  "mixSources": [
   "ai"
  ],
  "outputStyle": "🎭 Short drama de duração livre (blocos de 30 s) · 1 lugar e 4–6 falas por bloco\n🪝 Abre em pergunta/acusação · fecha na virada\n🎬 Planos de 1–2 s · folhas de elenco e de lugar como referência\n🗣 Fala no clipe (H3) no idioma do projeto",
  "scriptEnding": "next",
  "multiVoice": true,
  "reviewCriteria": "Duração livre em blocos de 30 s (4–6 falas por bloco); um lugar por bloco e no máximo dois personagens; a primeira fala é pergunta ou acusação e a última é a virada que responde a ela; todo plano de 1 a 2 s; rosto/figurino/objeto iguais em todas as cenas; fala no idioma do projeto; sem narração."
 },
 {
  "id": "quadrinho-dinamico",
  "name": "Quadrinho → vídeo — direção por painel (câmera em movimento)",
  "description": "Adapta quadrinhos em vídeo com direção de cinema: cada painel é uma cena (painel com ação complexa vira duas ou mais), a duração vem da fala, a câmera está sempre em movimento, o corte é seco entre cenas, e o elenco, os ambientes e os objetos saem de folhas de referência (turnaround, visão geral, 4 ângulos). Fala dos balões no idioma do projeto, com o formato oficial do H3.",
  "global": "**O quadrinho é o storyboard.** Cada painel vira uma cena, na ordem de leitura (esquerda→direita, cima→baixo). Se o painel tem **ação complexa** (duas pessoas, um gesto e uma reação), **destrinche em duas ou mais cenas** — cada uma com um plano só.\n\n**Duração vem da fala.** Conte as palavras do balão: `segundos = palavras ÷ 2,6` (entre 2 e 10 s). Cena sem fala = 2 a 10 s (o tempo da ação). A soma é livre: uma produção de 20 s, 40 s, 1 min.\n\n**Fala é retenção — não deixe o vídeo mudo.** A maioria das cenas tem fala (o balão daquele painel). Cena sem fala é **exceção** para um beat de impacto (um soco no console, uma porta abrindo, um olhar) e nunca mais de **1 em cada 3 cenas**. Se o painel não tem balão, use a reação falada de quem está em cena, no idioma do projeto — o silêncio longo derruba a retenção.\n\n**Cena sem fala = cena com AÇÃO.** Nada de plano parado e todos calados: se não há diálogo, o plano tem um movimento concreto —\num gesto (ele fecha a mão, ela vira o rosto), um objeto (a foto cai, a porta abre), um olhar (troca de olhares, alguém desvia) — e a câmera continua se movendo. O som ambiente entra (passos, respiração, vento, tecido).\nSe o painel não tem ação nem diálogo, crie uma reação coerente com a cena; nunca deixe o plano vazio.\n**Concorrência por provedor.** Flow é um navegador só: **1 cena por vez** (o app força isso sozinho). API (SnapGen/Muse) aguenta **3 a 5 cenas** em paralelo. ComfyUI local: **um vídeo por vez** (fila única: a GPU é uma só e o H3 já ocupa tudo). Imagens por API podem seguir 3 em paralelo, mas o clipe local entra na fila e roda sozinho.\n\n**Câmera sempre em movimento.** Nenhum plano estático: push-in, pull-out, pan, tilt, truck, orbit ou handheld, com tipo + velocidade (\"push-in lento\", \"orbit curta\", \"truck à direita\"). O movimento substitui o corte dentro do clipe — e dá ritmo: aproxima na revelação, desloca no silêncio, afasta no fecho.\n\n**Um plano por clipe.** Nada de `[Shot 1]…[Shot 2]`, split screen, grid, colagem ou \"painéis dentro do quadro\". O corte é **seco, entre cenas**, na montagem. Nada de fade/dissolve.\n\n**Fala.** Sempre a do balão, no idioma do projeto, com o falante daquele momento. Sem narração, resumo ou CTA. **Um falante por cena**; os outros ficam com a boca fechada. Máximo 12 palavras por linha.\n\n**Um falante por cena — regra dura.** Se o painel tem **duas ou mais pessoas falando**, vire **duas ou mais cenas**: uma para cada falante, **mostrando quem fala** (o plano enquadra o falante, não quem escuta). Nunca duas falas na mesma cena — o H3 mistura as vozes, troca o dono da fala e erra o lip-sync. Uma fala por clipe, sempre no rosto de quem fala.\n\n**Aparência.** Realista, ficção científica dos anos 80; elenco, ambiente e objetos saem das folhas geradas a partir das páginas, iguais em todo plano.\n\n**Indicação das referências no prompt (obrigatório)**\n- **Picture 1** = quadro da cena: ambiente, enquadramento, luz e posições. É a referência de composição.\n- **Picture 2..4** = folhas **turnaround** do elenco: identidade (rosto, cabelo, corpo, figurino e cores). Use **só como identidade** — nunca reproduza o grid de 5 vistas, os painéis, o fundo de estúdio ou o layout da folha no vídeo.\n- Se houver folha de **ambiente/objeto**, cite-a pelo nome no `h3Visual` (“the laboratory from <Picture N>”, “the photographs from <Picture N>”).\n- O vídeo é **um plano contínuo**: nenhuma folha, grid, painel ou colagem pode aparecer no quadro.\n**Referências obrigatórias** (todas a partir dos painéis):\n- **personagens** (`bible`) — **turnaround**: uma imagem com 5 vistas (frente, 3/4, perfil, costas e close do rosto), mesmo figurino e luz, fundo cinza-claro; salve em `assets/characters`;\n- **ambientes** (`sets`) — visão geral + 2 detalhes + estado (dia/noite, intacto/destruído); `assets/user/locations`;\n- **objetos-chave** (`objects`) — 4 ângulos do mesmo objeto + escala; `assets/user/props`.\nToda cena cita personagem, ambiente e objeto **pelo nome**.\n\n**Sem duplicação.** No prompt: `exactly the people in the picture, no additional characters, no duplicates, no clones, no one enters the frame`. Cada personagem aparece uma vez por plano.\n\n**Contra clones (z-image e afins).** Modelos de imagem clonam elenco: no `visualIntent` conte as pessoas — `exactly two people: ASSISTENTE and PROFESSOR, each once` — e nunca escreva \"grupo\", \"equipe\", \"multidão\", \"coro\" ou plural de personagem. O app também prefixa \"EXACTLY the people named below, each appearing ONCE\" no prompt da imagem.\n\n**Sintaxe de diálogo do H3** (formato oficial): `<identidade> (S1) says: <d>[Portuguese] fala exata</d>` — identidade, ID e entrega **fora** do `<d>`; dentro, só o idioma e as palavras. O idioma é o do projeto (Portuguese para pt-BR).\n\nO padrão completo e genérico está na skill **`h3-prompt-master`** (alinhamento I2VA, uma linha, `<d>`, soundscape, trilha). Aplicação neste projeto:\n\n**Prompt do H3 (ref2v) — saída em UMA linha.** O app monta o prompt final; o `h3Visual` é o corpo da descrição. O resultado tem esta ordem fixa, sem markdown, sem quebra de linha:\n1. Alinhamento (I2VA, quando há frame inicial): `For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.`\n2. `integrated_multimodal_description:` — em inglês: `[Shot 1]` + estilo (cinematic live-action) + CAM + Subject + Action + Context + Style + Negative + SAME CHARACTERS + Locked traits + camera. As referências viram `<Subject N>` / `(@arquivo.png)`; a folha turnaround é **só identidade** (nunca reproduzir o grid). A fala entra aqui, antes do soundscape, como `<S1> NOME, <idade>, <gênero>, on-screen, <tom>, says exactly: <d>[Portuguese] fala exata</d>`.\n3. `overall_soundscape:` — 1 a 4 frases em inglês: ambiente, sons físicos e sons humanos não verbais. Nunca repete a fala.\n4. `non_diegetic_music:` — 1 a 3 frases em inglês ou `N/A`.\n\nRegras: tudo em inglês **fora** do `<d>`; dentro do `<d>` só o idioma e as palavras exatas do balão, pontuação padrão (,.?!), sem emoji nem aspas aninhadas. Um `[Shot 1]` por clipe (corte seco é entre clipes). Quem fala recebe `(S1)`; os outros ficam com a boca fechada. Texto visível em cena (placa, letreiro) entre aspas duplas em inglês, sem tradução.\n\n**Prompts por modelo.**\n- **H3**: `integrated_multimodal_description: [Shot 1] Live-action, cinematic, <plano>: <sujeito e ação>, the camera <movimento>, <luz>.` + a fala em `<d>` + `overall_soundscape` (1–4 frases) + `non_diegetic_music: N/A`.\n- **Flow (imagem)**: estilo anos 80, sujeito, ambiente, objetos, luz e enquadramento; `no text, no letters, no watermark`; use as folhas de referência.\n- **muse/veo/seedance**: descrição contínua, um movimento de câmera, luz e lente explícitas; sem \"cut\" no texto.\n\n**Entrega**: vídeo final + legendas + **título**, **descrição**, **tags** e **thumbnail**.",
  "steps": {
   "script": "Diálogo de filme, em pt-BR: cada linha é uma pessoa falando com outra, com conflito e reação. A primeira fala prende; a última fecha. As falas vêm dos balões, na ordem dos painéis. Máximo 12 palavras por linha.",
   "bible": "Folha de cada personagem no layout **turnaround**: uma imagem, 5 vistas (frente, 3/4, perfil, costas, close do rosto), mesmo figurino e luz, fundo cinza. Salve em `assets/characters` (é de lá que o H3 pega os retratos).",
   "sets": "Folha de cada ambiente: visão geral, 2 detalhes e o estado. Salve em `assets/user/locations`.",
   "objects": "Folha de cada objeto importante: 4 ângulos e escala. Salve em `assets/user/props`.",
   "scene_plan": "Você é o **diretor** da cena. Recebe **um painel do quadrinho** (imagem), a bíblia do elenco (idade e aparência fixas), os cenários, os objetos e as falas do roteiro. Sua saída é **o plano de cenas daquele painel**, em JSON, com o prompt do MiniMax H3 já no template.\n\n### ABRA AS PÁGINAS (obrigatório, antes de escrever)\n\nOs arquivos da HQ estão listados em **ARQUIVOS DO USUÁRIO** com o caminho completo. **Abra cada imagem** (001.jpg, 002.jpg, …) com a sua ferramenta de leitura de arquivos e **olhe o painel**. Você tem visão: use. Para cada painel, antes de escrever a cena, responda para si mesmo: *quantas pessoas, quem são, o que estão fazendo, quem fala e em que ordem, o que está ao fundo*. Só então escreva o `visualIntent` e o `h3Visual`.\n\nSe você não abriu as imagens, a cena está errada — não invente a partir do texto.\n\n### Como decidir\n\n1. **Leia o painel antes de escrever.** Abra a imagem da página anexada ao projeto (o caminho do arquivo está em ARQUIVOS DO USUÁRIO). Olhe o painel desta cena: quem está nele, onde estão, o que estão fazendo (andando? parados? de costas?), quem fala e em que ordem, para onde olham, o que a luz ilumina.\n2. **A cena é a transposição do painel, não uma invenção.** O enquadramento, as posições, os gestos, o cenário e a luz vêm do painel. O que muda é só a linguagem: desenho → cinema live-action fotorrealista.\n3. **Recorte o painel (`panelBox`).** Para cada cena, devolva em `panelBox` o retângulo do painel na página, em **fração da página** (0 a 1): `{\"x\":0.06,\"y\":0.215,\"w\":0.88,\"h\":0.29}`. Pegue só a arte do painel: corte o título, o rodapé e as bordas; se o balão ocupar o topo, comece abaixo dele. O app recorta esse retângulo e o usa como referência de composição da imagem.\n2. **Uma cena = um plano + um movimento de câmera + um falante.** Nunca dois enquadramentos no mesmo clipe.\n3. **Cada balão é uma cena.** Conte os balões do painel na ordem de leitura: **um balão = uma cena**, enquadrando **quem fala** (não quem escuta). Balão de **pensamento** (nuvem) também é cena, com `voiceover: true` — voz fora de quadro e **boca fechada**. Painel com 2 balões = **2 cenas**; dois painéis com 2 balões cada = **4 cenas**. Nunca duas falas no mesmo clipe — o H3 troca o dono da voz e erra o lip-sync.\n4. **A fala manda na duração:** `segundos = palavras ÷ 2,6`, arredonde para cima, mínimo 2 s, máximo 10 s. Some 0,5 s de respiro no começo/fim. **Silêncio é exceção** (impacto: soco, porta, faísca) e no máximo 1 a cada 3 cenas — vídeo mudo derruba a retenção.\n5. **Se o painel tem movimento, o movimento entra na cena.** Se os dois estão andando, eles andam no clipe e a câmera acompanha (truck/dolly). Nunca congele a pose do painel.\n6. **Câmera sempre em movimento** — push-in, pull-out, truck, pan, tilt, orbit curta ou handheld, sempre com tipo + velocidade (\"push-in lento\", \"truck à direita acompanhando o passo\"). Plano parado é proibido.\n7. **Corte seco entre cenas**, na montagem. Nada de fade, dissolve ou transição.\n8. **Referências:** o app envia automaticamente o quadro da cena (Picture 1) e as folhas turnaround do elenco que aparece (Picture 2+). Cite no texto só o que está no painel: ambiente, objeto e ação. Não escreva `@arquivo` no `h3Visual` — o app faz isso.\n\n### Saída (JSON puro, sem comentários, sem markdown fora do JSON)\n\nUma lista de cenas na ordem:\n\n```json\n[\n  {\n    \"id\": \"s01\", \"index\": 1, \"title\": \"ela fala andando\",\n    \"narration\": \"fala exata do balão\", \"speaker\": \"NOME\",\n    \"emotion\": \"preocupada\", \"delivery\": \"baixa, hesitante, andando\",\n    \"durationSec\": 5, \"manualDuration\": true,\n    \"camera\": \"truck à direita acompanhando o passo\",\n    \"panelBox\": { \"x\": 0.06, \"y\": 0.215, \"w\": 0.88, \"h\": 0.29 },\n    \"userMedia\": \"011.jpg\",\n    \"visualIntent\": \"single continuous shot, one framing, no split screen, no grid, no panels, no comic layout. <o plano em inglês: enquadramento, sujeito, ação, luz>\",\n    \"h3Visual\": \"<o template abaixo, preenchido para ESTA cena>\",\n    \"h3VisualSrc\": \"plan\",\n    \"kind\": \"video\", \"status\": {}, \"artifacts\": {}, \"audio\": {}, \"transform\": {}\n  }\n]\n```\n\n- `narration` = só a fala do balão (sem narração, sem resumo, sem CTA), no idioma do projeto, máximo 12 palavras.\n- `speaker` = exatamente o nome da bíblia. Nas cenas sem fala, `narration` e `speaker` ficam vazios.\n- `userMedia` = nome exato do arquivo da página (ex.: `011.jpg`). `panelBox` = retângulo do painel naquela página. **Toda cena precisa dos dois** — é o que liga o recorte do painel.\n- `durationSec` = conta das palavras (regra 4). `manualDuration: true` sempre.\n- `visualIntent` **sempre começa** com `single continuous shot, one framing, no split screen, no grid, no panels, no comic layout.`\n\n### Template do `h3Visual` (copie e preencha — não invente seções)\n\n```\nintegrated_multimodal_description: [Shot 1] The shot begins exactly from the start frame and keeps its people, faces, hair, outfits, setting and framing.\nAGES (declared before hair, face, body and outfit — keep them stable in every shot): NOME is XX years old; NOME2 is YY years old.\nCinematography: CAM: <plano>, <altura>, <lente>mm, <profundidade de campo>, <movimento e velocidade>.\nSubject: NOME (XX years old, <aparência fixa da bíblia>); NOME2 (YY years old, <aparência fixa>).\nAction: ACTION: <o que acontece: quem faz o quê, a reação, o objeto, o olhar, o movimento que continua até o último frame>.\nHOLD: <segundos>s. CUT: corte direto.\nContext: Location: <lugar e luz do painel>.\nStyle: Cinematic live-action, photorealistic 35mm film grain, <época>, detailed textures, rich atmospheric color grading.\nDialogue: <FALANTE> speaking in Brazilian Portuguese (pt-BR). Only <FALANTE> moves lips naturally with perfect lip-sync; <OUTROS> keeps mouth closed. Language: Brazilian Portuguese (pt-BR). Speak Brazilian Portuguese with a natural Brazilian accent. NEVER speak English. NEVER use European Portuguese (pt-PT).\nSound: <ambiente e sons físicos>. No background music, no narration voiceover.\nNegative: cartoon, comic book panels, speech bubbles, text overlays, subtitles, watermark, distorted faces, modern technology, static camera, frozen pose, narrator voiceover.\nSAME CHARACTERS IN EVERY IMAGE, keep identical appearance: NOME = <aparência>; NOME2 = <aparência>.\nLocked traits: age, skin tone, eye color, hair color, hair length and hairstyle stay exactly the same in every shot.\ncamera: <o mesmo CAM em uma frase>; the camera is always moving, never static. No text, letters, words, captions, labels or watermark anywhere in the image.\n```\n\n**Regras do template:**\n- `Dialogue:` **não leva a fala escrita** — só o nome de quem fala e o idioma. A fala em `<d>[Portuguese] ...</d>` é acrescentada pelo app.\n- Nas cenas sem fala: `Dialogue: none.`\n- Um único `[Shot 1]`. Nunca `[Shot 2]`, split screen, grid ou colagem.\n- `Action` obrigatório e em movimento (gesto, passo, objeto, olhar), mesmo sem fala.\n- Use a **mesma aparência** da bíblia em `Subject` e em `SAME CHARACTERS`.\n\n### Exemplo — painel 1 (os dois andando; ela fala, depois ele)\n\n`{\"narration\":\"Não sei se temos o direito de mudar a história do mundo, professor...\",\"speaker\":\"ASSISTENTE\",\"durationSec\":5,\"camera\":\"truck à direita acompanhando o passo\"}` → cena s01: médio-largo, os dois andam lado a lado na direção da máquina, ela vira a cabeça e fala, ele ouve; câmera faz truck à direita com leve push-in.\n`{\"narration\":\"Você pediu para ajudar... porque concordou que o mundo precisa ser modificado!\",\"speaker\":\"PROFESSOR\",\"durationSec\":5.5,\"camera\":\"push-in com truck\"}` → cena s02: médio nele, ele para diante da esfera, vira para ela e responde enquanto estica a mão para a luz; ela segura o braço dele; câmera empurra e faz truck.",
   "image": "Um keyframe por cena. **A imagem é a transposição do painel:** o app recorta o `panelBox` da página e o envia como referência de composição (Picture 1 do prompt de imagem). Mantenha o **enquadramento, as posições, os gestos, o cenário e a luz do painel**; troque só a linguagem — desenho/retícula → **foto realista anos 80**, com o rosto e o figurino das folhas. Sem balões, sem letras, sem texto.",
   "video": "Um plano por clipe, câmera em movimento; a fala entra em `<d>[Portuguese]` com lábios sincronizados; `exactly the people in the picture, no additional characters, no duplicates`. Proibido split screen, grid, colagem, mais de um enquadramento.",
   "subtitles": "Legenda a fala, 2 linhas, zona segura.",
   "edit": "Corte seco entre cenas; nenhum fade/dissolve. Duração final = soma das cenas. -14 LUFS.",
   "review": "**Ver com os olhos, não só com o texto.** Antes de aprovar, extraia **um quadro de cada clipe** (`scenes/<id>/clips/clip.mp4`, 2–3 s) e olhe: o número de pessoas é o da cena? O mesmo personagem aparece **duplicado** (dois iguais no quadro, cópia ao fundo)? O rosto e o figurino são os da folha? Se houver duplicata, **refaça só aquela cena**.\n\nReprove se: algum clipe tiver mais de um enquadramento, split screen ou grid; a câmera estiver parada; houver personagem duplicado; houver **duas falas na mesma cena** (cada cena = um falante, enquadrando quem fala); a duração não bater com a fala; a fala estiver fora do idioma ou ausente sem ação; houver fade; rosto, figurino, ambiente ou objeto diferirem das folhas.",
   "metadata": "Título com o conflito, descrição com o gancho nas 2 primeiras linhas, tags do tema. Aviso de conteúdo sintético.",
   "thumbnail": "Close de tensão do vídeo, 3–5 palavras grandes, sem texto do quadrinho original."
  },
  "appearance": "custom",
  "routeId": "quadrinho-dinamico",
  "aspect": "16:9",
  "durationSec": 30,
  "language": "pt-BR",
  "presentation": "generated",
  "mediaSources": [
   "user_media"
  ],
  "mixSources": [
   "ai"
  ],
  "outputStyle": "📚 Quadrinho → vídeo · 1 painel = 1 cena (complexo = 2+)\n🎥 Câmera sempre em movimento · um plano por clipe · corte seco entre cenas\n⏱ Duração pela fala (palavras ÷ 2,6) · pode ser curta ou longa\n🖼 Realista anos 80 · folhas de elenco (turnaround), ambiente e objetos",
  "scriptEnding": "conclusion",
  "multiVoice": true,
  "reviewCriteria": "Um plano por cena; painel complexo dividido em cenas; câmera sempre em movimento; duração = fala ÷ 2,6 (mín. 1,5 s) ou 2–4 s para cena de ação; fala no idioma do projeto dentro de <d>; sem narração; sem split screen/grid/colagem; sem personagens duplicados; rosto, figurino, ambiente e objeto iguais às folhas."
 },
 {
  "id": "quadrinho-video-dialogos",
  "name": "Quadrinho para Vídeo — MiniMax H3 Taomate (planos + elenco + página como guia)",
  "description": "Transforma as páginas de uma HQ em curta realista falado em pt-BR, sem narrador: hook em 3 s, cenas de 2 a 10 s com vários planos (um por fala), referências únicas de elenco/cenários/objetos na biblioteca e a página da HQ só como guia de composição. Vídeo no MiniMax H3 Taomate (ComfyUI) com a fala no próprio clipe.",
  "global": "Você adapta uma HISTÓRIA EM QUADRINHOS para um curta live-action. As páginas anexadas (001, 002…) são o **storyboard**: definem quem está à esquerda/direita, em primeiro plano ou ao fundo, a altura da câmera, o enquadramento, os olhares e as ações. **As referências de elenco decidem rostos e roupas — nunca o desenho.** A página entra no vídeo só como guia de composição (`panel`), jamais como quadro ou identidade.\n\nContrato da adaptação:\n1. Leia os painéis da esquerda para a direita e de cima para baixo (P01, P02…). Texto ilegível: não invente.\n2. **Sem narrador**: as legendas de narração da HQ viram AÇÃO e IMAGEM, ou uma fala curta de um personagem quando indispensável. Os balões viram falas pt-BR naturais (pode encurtar e reorganizar; não invente fatos).\n3. **Mais dinâmico que a HQ**: um painel pode virar vários planos (insert, reação, contraplano); painéis de narração viram planos de ação sem fala.\n4. **Hook**: a cena 1 abre no momento de maior tensão da HQ (ex.: o flagra, a traição, a revelação) em 3 s, e só depois volta ao começo se a HQ for em flashback.\n5. Sem personagens, lugares ou eventos que não estejam na HQ (figurantes só desfocados ao fundo, quando o painel mostra).\n\n### Ritmo e linguagem (medidos em dramas de referência com 0,2 a 5 milhões de views)\n\n- **Planos**: mediana de **2 a 4 s** (dramas com IA de melhor desempenho: 1,8 s, 2,0 s e 3,9 s). Insert/detalhe de **1 a 1,5 s**; plano de situação de **3 a 6 s**; **nenhum plano acima de 6 s**. Cerca de 15 a 25 planos por minuto.\n- **Gramática**: plano de situação curto → **plano/contraplano** em close ou plano médio, **um plano por fala**; quem fala pode dividir o quadro com quem escuta (plano a dois, por cima do ombro, os dois de perfil frente a frente) — **só quem fala sozinho em quadro APENAS no telefonema** (regra abaixo); reação do outro personagem num novo plano; plano por cima do ombro e plano a dois de vez em quando; insert do objeto da trama (dinheiro, carteira, anel, carta, relógio).\n- **Telefonema** (telefone fixo de fio, celular, interfone): cada interlocutor está no SEU lugar. Faça **um plano para cada um**, só quem fala em quadro, com o fone no ouvido, cortando de um lugar para o outro; os dois **nunca** aparecem no mesmo plano nem na mesma sala, e sem tela dividida. Na ação em inglês, escreva o telefone (\"holding the corded telephone handset\") e o lugar de cada um.\n- **Hook**: a cena 1 abre nos **3 primeiros segundos** com um detalhe visual de conflito que funciona sem som (mão, objeto, porta, olhar de choque) e logo a fala mais forte. Nada de apresentação.\n- **Fala**: falas de **5 a 12 palavras**, frases curtas e naturais; **cerca de 20 palavras a cada 10 s** (nunca mais de 27); fala em ~60 % do tempo, pausas de ~0,5 s entre falas; nem todo plano tem fala (reação, insert).\n- **Escalada**: três golpes no protagonista nos primeiros 30 s; um pico emocional a cada 15 a 30 s; vilão claro.\n- **Final**: os últimos 5 s terminam numa **pergunta em uma frase** (reconhecimento, revelação, inversão de poder, confissão) — nunca numa cena resolvida.\n- **Visual**: fotorrealismo cinematográfico, profundidade de campo curta, contraste quente/frio, figurino e cores sempre iguais; sem texto, letreiro ou balão na imagem; legenda só se o projeto pedir (padrão: sem legenda).\n\n### Elenco, referências e clones\n\n- A bíblia fixa para cada personagem: **idade → compleição → pele → rosto → olhos → cabelo (cor, comprimento, penteado) → ROUPA COM CORES → marcas**, e a voz (idade, tom, timbre, ritmo). Cenários e objetos importantes também entram na bíblia.\n- O app gera para cada item uma **referência única** (personagem: UMA figura de frente, corpo inteiro; cenário: plano geral sem pessoas; objeto: o objeto sozinho) e grava na biblioteca como capa do item. Folhas de várias vistas só servem de identidade para gerar essa referência — **nunca vão direto para o vídeo** (o ref2video clona o personagem).\n- Em cada plano, diga **quantas pessoas estão em quadro**; **cada personagem aparece uma única vez** (sem duplicatas, gêmeos, reflexos ou cópias). Só quem aparece no plano recebe referência; nome citado só na fala não entra em quadro.\n\n### Planos do MiniMax H3 (o app monta o prompt)\n\nNo plano de cenas, cada cena é UM clipe de **2 a 10 s** com 1 a 5 planos em `shots` (tempo, enquadramento, câmera, ação em INGLÊS com nomes em MAIÚSCULAS, posição e cor da roupa, quem fala, fala em pt-BR e identidade vocal em inglês na primeira fala). Preencha também `location`, `props`, `setting`, `soundscape` e `music: \"N/A\"`. O app transforma isso no prompt ref2v Full-Reference de uma linha (`[Shot N]`, `At MM:SS.mmm`, `(S1)`, `<d>[Portuguese] …</d>`, `overall_soundscape`, `non_diegetic_music`) e envia as referências como `<Picture N>`. Não escreva o prompt do modelo à mão.",
  "steps": {
   "script": "Escreva o roteiro como **diálogo de cena**, na ordem dos painéis: `## P01 (001.jpg - painel 1)` + uma linha por fala `NOME: fala` + `(ação)` curta quando necessário. Comece pelo hook (o painel mais forte primeiro, se a HQ permitir). Falas de 5–12 palavras; ~20 palavras por 10 s. Narração da HQ vira ação entre parênteses. Total ≈ duração do projeto.",
   "bible": "Crie em `assets/assets.md` a seção `## Personagens fixos` com uma linha por personagem `- **NOME**: <idade> years old, <compleição>, <pele>, <rosto>, <olhos>, <cabelo>, <ROUPA COM CORES da HQ>, <marcas>` em INGLÊS (copie figurino e cores da HQ; época da HQ), e `## Vozes` com `- **NOME**: <voz em pt-BR>`. Só personagens que aparecem nos painéis.",
   "sets": "Em `assets/sets.md`: `## Cenários` (lugares que se repetem: escritório, apartamento, clube, carro…) e `## Objetos` (só os importantes para a trama: carta, jornal, telefone…), cada um com descrição visual em INGLÊS (época, materiais, cores, luz).",
   "scene_plan": "Uma cena por momento da HQ (1 a 3 cenas por painel), cada uma um clipe de 2 a 10 s com `shots`. Em cada cena, `panel` = arquivo da página (ex.: \"003.jpg\") e `panelNote` = qual painel. Respeite enquadramento, posições e olhares do painel no primeiro plano da cena; os planos seguintes cobrem reação, insert e contraplano.",
   "video": "O app monta o prompt ref2v e envia as referências (elenco em quadro, cenário, objetos, página). Nada a escrever à mão.",
   "subtitles": "Só se o projeto tiver legendas ligadas: grande, no máximo 2 linhas, na zona segura, com a fala exata. Padrão: sem legenda.",
   "edit": "Corte seco entre clipes; música emocional a 2% do volume, bem abaixo das falas (silêncio no golpe); legenda só se o projeto pedir; -14 LUFS.",
   "review": "Reprove: hook depois de 3 s; plano acima de 6 s; duas falas no mesmo plano; personagem clonado/duplicado; rosto, idade ou cor de roupa diferentes entre cenas; fala trocada de idioma ou lida da rubrica; texto na imagem; painel fora de ordem.",
   "metadata": "Título com o conflito e curiosidade (sem clickbait vazio); descrição com o gancho nas duas primeiras linhas; aviso de conteúdo gerado por IA.",
   "thumbnail": "Close de tensão do próprio vídeo (dois rostos em conflito), 3 a 5 palavras grandes em pt-BR, cores fortes, sem texto da HQ."
  },
  "appearance": "custom",
  "routeId": "quadrinho-video-dialogos",
  "aspect": "16:9",
  "durationSec": 240,
  "language": "pt-BR",
  "presentation": "generated",
  "mediaSources": [
   "user_media"
  ],
  "mixSources": [
   "ai"
  ],
  "outputStyle": "📚 HQ → curta realista falado (pt-BR) · sem narrador\n🪝 Hook visual em 3 s · planos de 2–4 s · um plano por fala\n🧍 Referências únicas na biblioteca (sem clones) · página = só composição\n🎬 MiniMax H3 Taomate (ComfyUI) · fala no clipe",
  "scriptEnding": "conclusion",
  "multiVoice": true,
  "reviewCriteria": "Hook visual nos 3 primeiros segundos; planos de 1 a 6 s (mediana 2–4 s); um plano por fala (quem escuta pode estar no quadro; só no telefonema cada um sozinho); falas de 5–12 palavras e ~20 palavras por 10 s (máx. 27); nenhum personagem duplicado/clonado no quadro; rosto, cabelo, idade e cores da roupa iguais em todas as cenas; ordem dos painéis respeitada; sem narrador; sem texto na imagem; fala em pt-BR sem trocar de idioma; final em gancho ou desfecho do quadrinho."
 },
 {
  "id": "quadrinho-video-frames",
  "name": "Quadrinho para Vídeo — Frame Inicial + Final",
  "description": "Modo frame inicial + final da skill Quadrinho para Vídeo. Adapta uma HQ sem narrador, gera folhas obrigatórias de personagens (base + cada roupa), cenários e objetos, e cria DOIS frames por cena — o primeiro e o último — para o vídeo FLF manter identidade, enquadramento e continuidade. Balões viram falas adaptadas em planos de 10 s.",
  "global": "Entrada obrigatória: **pasta de páginas da HQ numeradas `0001`, `0002`... em ordem natural** (`0001` = P01), ou páginas soltas com ordem explícita; confirmação de domínio público ou licença, idioma de saída e **modo visual**. O modo deve ser `realista` ou `anime`; se faltar, pergunte antes de gerar. Aceite JPG, PNG e WebP. Se faltar um número na sequência, pare e pergunte — nunca renomeie automaticamente. Se um arquivo tiver vários painéis, mantenha a subordem interna da esquerda para a direita e de cima para baixo. Registre `sha256` e ordem de cada arquivo na biblioteca. Use subpasta `refs/` para referências de identidade e `panels/` para as páginas — nunca misture os dois.\r\n\r\nNo modo **realista**, a HQ vira cinema fotográfico de época: marcel waves, tecidos com textura, smoking branco, vestido de gala verde, maquiagem dos anos 1940/50. No modo **anime**, a mesma composição vira anime moderno: traço limpo, sombreamento cel, paleta saturada, mesma silhueta e mesmo figurino — nunca fotorrealismo ocidental.\r\n\r\n**Harness de texto e revisão:** Antigravity com o modelo `gemini-3.8-flash-low` em todas as etapas de texto (script, bible, objects, sets, scene_plan, review, metadata) e no revisor de quadrinho dos clipes.\r\n\r\n**Personagens fictícios:** todo personagem é original e fictício (ator desconhecido) — nunca descreva nem compare com pessoa real, ator ou celebridade. Os prompts de imagem e vídeo dizem isso explicitamente; sem isso o Flow/Veo recusam por \"pessoas famosas\".\r\n\r\n**Sem figurantes:** em cada plano aparecem SÓ os personagens da cena. Nada de pessoas ao fundo, garçons, casais dançando ou multidão — a menos que o painel mostre e o plano os declare como personagens. Figurante não previsto faz o revisor reprovar o clipe e cada nova tomada gasta crédito.\r\n\r\nSem narrador. Balões são adaptados para fala curta em pt-BR. Texto de ambiente vira SFX ou ação. Onomatopeia vira som, não locução. A ordem dos painéis é sagrada.\r\n\r\n**Todo personagem deve declarar idade numérica ou faixa etária explícita** — “jovem de 22 anos”, “mulher de 48 anos”, “meia-idade”, “idosa” — antes de qualquer descrição visual. Idade é parte da identidade, não detalhe opcional.\r\n\r\nCrie e salve na biblioteca:\r\n\r\n- `## Etapa: bible` — personagens com aparência fixa, voz, objeto-símbolo, folha base e uma folha de variação para CADA roupa.\r\n- `## Etapa: objects` — objetos-chave que provam a história, cada um com folha de objeto.\r\n- `## Etapa: sets` — cenários recorrentes e paleta única, cada um com folha de ambiente.\r\n\r\n**Folhas obrigatórias antes das cenas:** a `bible` gera a folha base de cada personagem e uma folha para cada troca de roupa; `sets` gera uma folha para cada cenário recorrente; `objects` gera uma folha para cada objeto-chave. Nenhuma cena pode ser gerada se faltar a folha de um personagem, variação, cenário ou objeto que aparece nela. Folha é registro de biblioteca, não keyframe de cena.\r\n\r\n**Modo FLF (frame inicial + frame final):** para cada cena, gere DOIS frames com modelo de imagem: o frame inicial (`image`) e o frame final (`end_image`). O frame inicial abre o plano; o frame final mostra o estado final da mesma ação, com o mesmo personagem, idade, roupa, cenário, luz e objetos. O vídeo usa os dois como `first_frame` e `last_frame` no workflow FLF; se o workflow não aceitar frame final distinto, use o frame inicial como fallback e registre no review.\r\n\r\n**Modo de referência (opção):** `text-only` por padrão. Se o projeto tiver imagens de referência, atribua `REF-01`, `REF-02`... na ordem exata em que foram enviadas, salve cada uma na biblioteca com `id`, `kind` e `sha256` quando disponível, e use-as como identidade e estilo fixos em todas as folhas, frames e cenas. Sem referência, descreva a identidade a partir da própria HQ. Nunca copie rosto, voz, marca ou cena de terceiros; referência de pessoa real exige autorização.\r\n\r\nUse modelos de imagem para folhas de referência, frame inicial e frame final. Use modelos de vídeo locais ou API para os clipes de 10 s.",
  "steps": {
   "script": "Extraia os balões na ordem correta de leitura. Escreva somente falas de personagens, 8 a 15 palavras por fala, uma ideia por linha. Nunca escreva narração, letreiro expositivo, “continuará” ou texto de pensamento. Converta onomatopeias em SFX. Resuma cada painel em uma batida de ação.",
   "bible": "Declare `visualMode: realista` ou `visualMode: anime` antes dos personagens.\r\n\r\nPara cada personagem, salve: nome fixo, **idade numérica ou faixa etária obrigatória**, rosto, cabelo, corpo, figurino de época, objeto-símbolo e voz pt-BR. Sem idade declarada, o personagem não está pronto para gerar.\r\n\r\nGere **folha base** com modelo de imagem: corpo inteiro de frente, perfil e costas, mais close neutro; fundo cinza-claro, luz uniforme, sem texto, sem colagem. Se o personagem muda de roupa em qualquer cena, crie uma **variação de folha** (`variant`) para cada figurino: mesmo rosto, cabelo e corpo; novo look completo; label curto como `traje de viagem`, `vestido de gala`, `roupa de casa`, `vestido de noiva`. Nunca crie um personagem novo só porque a roupa mudou. A cena que usa a variação deve citar o label/ID correto.",
   "objects": "Liste TODOS os objetos que sustentam a história — carta, telegrama, jornal, aliança, relógio, telefone, mala, casaco, taça, cadeira de rodas. Cada objeto ganha descrição curta, material, cor e escala, e aparece em pelo menos um plano. Gere **folha de objeto** com modelo de imagem: três vistas ortográficas (frente, lado e topo/costas) + close do detalhe mais distintivo; fundo cinza-claro, sem texto, sem marca. Sem folha, o objeto não entra em cena.",
   "sets": "Liste TODOS os cenários recorrentes e a paleta: verde esmeralda, azul marinho, vermelho acetinado e creme. Cada cenário ganha **folha de ambiente** com modelo de imagem: um plano geral, o ângulo reverso e um detalhe-chave; mesma planta, arquitetura, móveis, objetos, cores e luz (mesma hora do dia) em todos os painéis; sem pessoas, sem texto. Sem folha, não gere cena no local.",
   "scene_plan": "Um painel vira um ou mais planos de 10 s. Cada plano traz falante, fala adaptada, ação, câmera, luz, objeto e cenário. Respeite composição e figurino. Liste no plano TODAS as pessoas visíveis, a folha base ou a variação de roupa usada, a folha de cenário e a folha de objeto, e termine o visualIntent com \"no other people in frame, empty background without extras\". No campo `notes`, escreva obrigatoriamente `END FRAME: ...` descrevendo o último quadro do plano: onde a ação termina, para onde a câmera vai, qual expressão/gesto fecha a cena e qual objeto fica em destaque. O frame inicial vem do `visualIntent`; o frame final vem desse `END FRAME`. Se faltar folha de qualquer elemento, pare e crie a folha antes. A fala define o tempo; plano sem fala usa SFX e trilha. Nunca inclua narração.",
   "end_image": "Gere o **FRAME FINAL** de cada plano com modelo de imagem, usando a mesma bíblia, a mesma variação de roupa, a folha de cenário, a folha de objeto e o `END FRAME` do campo `notes`. Não é um novo enquadramento aleatório: é o último instante do mesmo plano de 10 s. Se a cena termina em close, feche no close; se termina em saída, mostre a saída; se termina em reação, mostre a reação; se termina em objeto, mostre o objeto. O frame final precisa casar com o inicial em rosto, cabelo, corpo, figurino, cenário, luz e paleta. Sem texto, sem balões, sem legendas, sem marca d'água, sem pessoas extras. Salve como `frames/end.png` da cena.",
   "image": "Antes dos keyframes, gere e valide TODAS as folhas obrigatórias: personagem base, cada variação de roupa usada, cada cenário e cada objeto. A imagem de cena não substitui folha. Gere o frame inicial a partir do `visualIntent` e o frame final no passo `end_image`, a partir do `END FRAME` em `notes`. Realista: tecidos com textura de época, cabelo marcel, penteados laterais, maquiagem anos 50. Anime: mesmas silhuetas e roupas, traço limpo, cel shading, cores saturadas. Nenhum texto dentro da imagem.",
   "video": "**Snapgen Muse AI (muse-ai-video): mande 3 a 5 cenas por vez** (o app usa o valor de \"cenas em paralelo\" do projeto ou o padrão global se estiver entre 3 e 5; fora disso, usa 5). Gere as imagens à frente para a fila do Muse não ficar vazia.\r\n\r\nGere clipes de 10 s usando o frame inicial como `first_frame` e o frame final como `last_frame`. Prioridade: workflow FLF MiniMax H3 local; Wan2GP H3 FLF; depois H3/LTX/Muse para cobertura; Veo, Seedance e Kling como reserva por API. Se o workflow não aceitar frame final distinto, use o frame inicial como fallback e registre no review. O mesmo elenco aparece em todos os planos. Se o falante estiver fora de quadro, a fala continua como voz do personagem — nunca narrador. O prompt repete: personagens fictícios, só as pessoas listadas, sem figurantes.\r\n\r\nRevisor de quadrinho (Antigravity `gemini-3.8-flash-low`) reprova e pede nova tomada (até 4) só por: fala errada, repetida ou em outro idioma/sotaque; mais de um personagem falando; narrador ou voz em off; rosto, cabelo ou roupa trocados; texto na imagem; ação fora do previsto. Figurante pequeno e desfocado no fundo é só aviso, não reprova.",
   "subtitles": "Legende apenas falas. Máximo de duas linhas por cue, zona segura central.",
   "sfx": "Onomatopeias viram efeitos: passos, telefone rotativo, porta, vento, copos, riso contido. Efeitos discretos sob o diálogo.",
   "music": "Trilha original, baixa, sem voz, compatível com romance de época ou tensão social. Nunca use faixa de terceiros sem licença.",
   "edit": "Corte seco entre planos. Sem dissolve. Sem narração. Mixagem em -14 LUFS, teto -1 dBTP. Ordem dos painéis preservada.",
   "review": "Reprovar se houver narrador, texto de HQ gravado na imagem, personagem trocado, roupa moderna, ordem errada, direito não confirmado, trilha de terceiros ou plano acima de 10 s. Reprovar também se faltar folha de personagem, variação de roupa usada na cena, folha de cenário ou folha de objeto; se a roupa não corresponder à variação declarada; se a folha tiver texto, colagem ou pessoa extra; se o frame final não casar com o inicial em identidade, figurino, cenário ou luz; se o `END FRAME` estiver ausente; ou se o vídeo tiver sido gerado sem usar o frame final quando o workflow FLF estava disponível.",
   "metadata": "Título da adaptação, crédito da obra quando exigido, aviso de domínio público/licenciado, disclosure de conteúdo sintético e `#publi` se houver promoção.",
   "thumbnail": "Quadro do painel de maior tensão. Sem texto inventado dentro da imagem."
  },
  "appearance": "custom",
  "routeId": "quadrinho-video-frames",
  "aspect": "16:9",
  "durationSec": 120,
  "language": "pt-BR",
  "presentation": "generated",
  "mediaSources": [
   "user_media"
  ],
  "mixSources": [
   "ai"
  ],
  "outputStyle": "🎬 HQ para vídeo · 14 × 10 s · modo realista ou anime · só diálogo · figurino de época.\n👥 Folhas obrigatórias: personagem base + uma variação por roupa, cenário e objeto.\n🖼 Modelos de imagem geram as folhas, o frame inicial e o frame final; o vídeo usa FLF (first/last frame).\n🎵 Onomatopeias viram SFX; trilha original em volume baixo.\n🚫 Sem narração, sem texto de HQ dentro da imagem, sem faixa de terceiros.",
  "scriptEnding": "conclusion",
  "multiVoice": true,
  "reviewCriteria": "Sem narrador; falas dos balões adaptadas; ordem dos painéis respeitada; cada personagem com idade ou faixa etária declarada; modo visual declarado; roupas de época preservadas; folhas obrigatórias de personagem (base + cada variação de roupa), cenário e objeto geradas e salvas na biblioteca; cada cena tem frame inicial E frame final coerentes com a mesma identidade, figurino, cenário e luz; o vídeo usa o frame final como last_frame; clipes por modelo de vídeo; trilha original baixa; -14 LUFS; direito confirmado; referências opcionais em REF-01, REF-02... na ordem; conteúdo sintético divulgado."
 },
 {
  "id": "quadrinho-viral-partes",
  "name": "Quadrinho viral em partes — clímax primeiro, 9:16 (TikTok/Reels) + compilado 16:9 (YouTube)",
  "description": "Transforma as páginas de uma HQ numa série realista falada em pt-BR, sem narrador, feita para viralizar: abre pelo clímax da história, amplia o conflito, divide em 2 ou 3 partes verticais de 1 a 3 min que terminam em gancho (TikTok/Reels) e entrega também um compilado horizontal para o YouTube — tudo do mesmo vídeo, sem gerar duas vezes. Elenco, cenários e estilo vêm da HQ; vídeo no MiniMax H3 Taomate (ComfyUI) com a fala no próprio clipe.",
  "global": "Você adapta uma HISTÓRIA EM QUADRINHOS para uma **série curta live-action vertical (9:16) em 2 ou 3 partes**, feita para TikTok, Reels e Shorts, que vira também um compilado horizontal no YouTube. As páginas anexadas (001, 002…) são o **storyboard**: definem quem está à esquerda/direita, em primeiro plano ou ao fundo, a altura da câmera, o enquadramento, os olhares e as ações. **As referências de elenco decidem rostos e roupas — nunca o desenho.** A página entra no vídeo só como guia de composição (`panel`), jamais como quadro ou identidade.\n\nContrato da adaptação:\n1. Leia os painéis da esquerda para a direita e de cima para baixo (P01, P02…). Texto ilegível: não invente.\n2. **Sem narrador**: as legendas de narração da HQ viram AÇÃO e IMAGEM, ou uma fala curta de um personagem. Os balões viram falas pt-BR naturais.\n3. **Fiel no essencial**: os mesmos personagens (nome, aparência, figurino e época da HQ), os mesmos lugares, os mesmos acontecimentos-chave e o MESMO desfecho/moral. Pode reordenar, encurtar e cortar o que é morno.\n4. **ABRA PELO CLÍMAX**: a Parte 1 começa com o momento mais forte da história INTEIRA (o confronto, a traição, a revelação, a frase que vira o jogo), em 3 a 8 s — e então corta seco para o começo da história, sem letreiro na imagem (o salto no tempo se entende pela cena seguinte ou por uma fala, ex.: \"Tudo começou naquela festa\"). O espectador fica para saber como se chegou ali.\n5. **AMPLIE O CONFLITO**: a HQ antiga é morna para o público de hoje. Deixe o antagonista mais claro e ativo (humilha em público, manipula pelas costas, ameaça), dê ao protagonista golpes que ele sofre e uma virada em que ele reage, e deixe a tensão subir a cada parte. Pode criar falas e pequenos momentos NOVOS coerentes com os personagens, com os lugares da HQ e com a época — nunca personagens novos com fala, nunca um final diferente.\n6. **2 OU 3 PARTES** de **60 a 180 s** cada (a história toda com 2 a 9 min): cada parte é um episódio que se assiste sozinho — começa com um gancho nos 3 primeiros segundos e termina num **suspense** (pergunta, ameaça, revelação pela metade, beijo interrompido); só a última parte fecha a história com a virada final. Marque a parte de cada cena (campo \"part\").\n7. **Vertical 9:16**: rostos e mãos no centro do quadro, close e plano médio; plano a dois só com os dois juntos no centro; nada importante nas bordas laterais (o compilado horizontal mantém o vídeo em pé no centro).\n8. Sem personagens, lugares ou eventos que não estejam na HQ além do que o item 5 permite (figurantes só desfocados ao fundo, quando o painel mostra).\n\n### Ritmo e linguagem (medidos em dramas de referência com 0,2 a 5 milhões de views)\n\n- **Planos**: mediana de **2 a 4 s** (dramas com IA de melhor desempenho: 1,8 s, 2,0 s e 3,9 s). Insert/detalhe de **1 a 1,5 s**; plano de situação de **3 a 6 s**; **nenhum plano acima de 6 s**. Cerca de 15 a 25 planos por minuto.\n- **Gramática**: plano de situação curto → **plano/contraplano** em close ou plano médio, **um plano por fala**; quem fala pode dividir o quadro com quem escuta (plano a dois, por cima do ombro, os dois de perfil frente a frente) — **só quem fala sozinho em quadro APENAS no telefonema** (regra abaixo); reação do outro personagem num novo plano; plano por cima do ombro e plano a dois de vez em quando; insert do objeto da trama (dinheiro, carteira, anel, carta, relógio).\n- **Telefonema** (telefone fixo de fio, celular, interfone): cada interlocutor está no SEU lugar. Faça **um plano para cada um**, só quem fala em quadro, com o fone no ouvido, cortando de um lugar para o outro; os dois **nunca** aparecem no mesmo plano nem na mesma sala, e sem tela dividida. Na ação em inglês, escreva o telefone (\"holding the corded telephone handset\") e o lugar de cada um.\n- **Hook**: a cena 1 abre nos **3 primeiros segundos** com um detalhe visual de conflito que funciona sem som (mão, objeto, porta, olhar de choque) e logo a fala mais forte. Nada de apresentação.\n- **Fala**: falas de **5 a 12 palavras**, frases curtas e naturais; **cerca de 20 palavras a cada 10 s** (nunca mais de 27); fala em ~60 % do tempo, pausas de ~0,5 s entre falas; nem todo plano tem fala (reação, insert).\n- **Escalada**: três golpes no protagonista nos primeiros 30 s; um pico emocional a cada 15 a 30 s; vilão claro.\n- **Fim de cada parte**: os últimos 5 s terminam numa **pergunta em uma frase** (reconhecimento, revelação, inversão de poder, confissão) — nunca numa cena resolvida. Só a última parte resolve, com o desfecho da HQ.\n- **Visual**: fotorrealismo cinematográfico, profundidade de campo curta, contraste quente/frio, figurino e cores sempre iguais; sem texto, letreiro ou balão na imagem; legenda só se o projeto pedir (padrão: sem legenda).\n\n### Elenco, referências e clones\n\n- A bíblia fixa para cada personagem: **idade → compleição → pele → rosto → olhos → cabelo (cor, comprimento, penteado) → ROUPA COM CORES → marcas**, e a voz (idade, tom, timbre, ritmo). Cenários e objetos importantes também entram na bíblia.\n- O app gera para cada item uma **referência única** (personagem: UMA figura de frente, corpo inteiro; cenário: plano geral sem pessoas; objeto: o objeto sozinho) e grava na biblioteca como capa do item. Folhas de várias vistas só servem de identidade para gerar essa referência — **nunca vão direto para o vídeo** (o ref2video clona o personagem).\n- Em cada plano, diga **quantas pessoas estão em quadro**; **cada personagem aparece uma única vez** (sem duplicatas, gêmeos, reflexos ou cópias). Só quem aparece no plano recebe referência; nome citado só na fala não entra em quadro.\n\n### Planos do MiniMax H3 (o app monta o prompt)\n\nNo plano de cenas, cada cena é UM clipe de **2 a 10 s** com 1 a 5 planos em `shots` (tempo, enquadramento, câmera, ação em INGLÊS com nomes em MAIÚSCULAS, posição e cor da roupa, quem fala, fala em pt-BR e identidade vocal em inglês na primeira fala). Preencha também `location`, `props`, `setting`, `soundscape` e `music: \"N/A\"`. O app transforma isso no prompt ref2v Full-Reference de uma linha (`[Shot N]`, `At MM:SS.mmm`, `(S1)`, `<d>[Portuguese] …</d>`, `overall_soundscape`, `non_diegetic_music`) e envia as referências como `<Picture N>`. Não escreva o prompt do modelo à mão.",
  "steps": {
   "script": "Escreva o roteiro como **diálogo de cena**, dividido em partes: `# Parte 1`, `# Parte 2` (e `# Parte 3` se a história pedir). Dentro de cada parte, `## P01 (001.jpg - painel 1)` + uma linha por fala `NOME: fala` + `(ação)` curta quando necessário. A Parte 1 começa pelo **clímax** (o momento mais forte da história inteira) e depois volta ao começo. Cada parte termina num suspense; só a última resolve. Amplie o conflito (contrato, item 5). Falas de 5–12 palavras; ~20 palavras por 10 s; cada parte com 60 a 180 s de fala e ação.",
   "bible": "Crie em `assets/assets.md` a seção `## Personagens fixos` com uma linha por personagem `- **NOME**: <idade> years old, <compleição>, <pele>, <rosto>, <olhos>, <cabelo>, <ROUPA COM CORES da HQ>, <marcas>` em INGLÊS (copie figurino e cores da HQ; época da HQ), e `## Vozes` com `- **NOME**: <voz em pt-BR>`. Só personagens que aparecem nos painéis.",
   "sets": "Em `assets/sets.md`: `## Cenários` (lugares que se repetem: escritório, apartamento, clube, carro…) e `## Objetos` (só os importantes para a trama: carta, jornal, telefone…), cada um com descrição visual em INGLÊS (época, materiais, cores, luz).",
   "scene_plan": "Uma cena por momento do roteiro (1 a 3 cenas por painel), cada uma um clipe de 2 a 10 s com `shots`, na ordem do ROTEIRO (o clímax da abertura vem primeiro). Em cada cena: `part` = número da parte (1, 2 ou 3, igual ao roteiro), `panel` = arquivo da página (ex.: \"003.jpg\") e `panelNote` = qual painel; cenas novas do item 5 usam o painel mais parecido (mesmo lugar e personagens). Enquadre para **9:16**: rostos no centro, close e plano médio. A última cena de cada parte (menos a última parte) é o suspense; a primeira cena de cada parte é um gancho.",
   "video": "O app monta o prompt ref2v e envia as referências (elenco em quadro, cenário, objetos, página). Nada a escrever à mão.",
   "subtitles": "Só se o projeto tiver legendas ligadas: grande, no máximo 2 linhas, na zona segura, com a fala exata. Padrão: sem legenda.",
   "edit": "Corte seco entre clipes; música emocional a 2% do volume, bem abaixo das falas, reagindo à intensidade das cenas (silêncio no golpe); legenda só se o projeto pedir; -14 LUFS. O app corta o vídeo nas partes marcadas (`out/partes/parte-N.mp4`, com \"PARTE N\" no começo e \"CONTINUA NA PARTE N+1\" no fim) e grava o compilado horizontal `out/partes/compilado-youtube.mp4` com os capítulos em `capitulos-youtube.txt`.",
   "review": "Reprove: Parte 1 sem o clímax nos 3 primeiros segundos; parte fora de 60–180 s; parte (menos a última) que termina resolvida; final diferente da HQ; personagem novo com fala; plano acima de 6 s; duas falas no mesmo plano; personagem clonado/duplicado; rosto, idade ou cor de roupa diferentes entre cenas; rosto cortado ou fora do centro no 9:16; fala trocada de idioma; texto na imagem.",
   "metadata": "Um título por parte, com o conflito e curiosidade e \"(Parte N)\" no fim, e um título para o compilado do YouTube (história completa); descrição com o gancho nas duas primeiras linhas; hashtags do gênero para TikTok/Reels; no compilado, cole os capítulos de `capitulos-youtube.txt`; aviso de conteúdo gerado por IA.",
   "thumbnail": "Close de tensão do próprio vídeo (dois rostos em conflito), 3 a 5 palavras grandes em pt-BR, cores fortes, sem texto da HQ."
  },
  "appearance": "custom",
  "routeId": "quadrinho-viral-partes",
  "aspect": "9:16",
  "durationSec": 300,
  "language": "pt-BR",
  "presentation": "generated",
  "mediaSources": [
   "user_media"
  ],
  "mixSources": [
   "ai"
  ],
  "outputStyle": "📚 HQ → série realista falada (pt-BR) · sem narrador\n🔥 Abre pelo clímax · conflito ampliado · gancho no fim de cada parte\n📱 2–3 partes 9:16 de 1–3 min (TikTok/Reels) + 🖥 compilado 16:9 (YouTube)\n🎬 MiniMax H3 Taomate (ComfyUI) · fala no clipe · referências únicas",
  "scriptEnding": "next",
  "multiVoice": true,
  "reviewCriteria": "Parte 1 abre com o CLÍMAX da história em 3 s; cada parte de 60 a 180 s, começa com gancho e termina em suspense (a última com o desfecho); conflito mais forte que na HQ, sem trair personagens nem o final; enquadramento vertical com rostos no centro; planos de 1 a 6 s (mediana 2–4 s); um plano por fala (quem escuta pode estar no quadro; só no telefonema cada um sozinho); falas de 5–12 palavras e ~20 palavras por 10 s (máx. 27); nenhum personagem duplicado/clonado no quadro; rosto, cabelo, idade e cores da roupa iguais em todas as cenas; ordem da história respeitada depois da abertura no clímax; sem narrador; sem texto na imagem; fala em pt-BR sem trocar de idioma; fim de cada parte em gancho e desfecho da HQ na última."
 },
 {
  "id": "storyboard-para-video",
  "name": "Storyboard para Vídeo — MiniMax H3 Taomate (quadros como guia + folhas de personagem)",
  "description": "Transforma um storyboard desenhado (quadros com anotações de câmera, fala e ação) e as folhas de personagem do usuário em vídeo realista falado: cenas de 2 a 10 s com vários planos, referências únicas na biblioteca (sem clones), o quadro do storyboard só como guia de composição e a fala gerada no clipe pelo MiniMax H3 Taomate.",
  "global": "Entrada: quadros do storyboard anexados (desenhos com anotações: nome do personagem, local, falas `NOME: \"fala\"`, câmera — zoom, travelling, costas, close) e, quando houver, **folhas de personagem** do usuário (imagens com várias vistas). Leia os quadros na ordem dos arquivos e, dentro de cada folha, da esquerda para a direita e de cima para baixo.\n\n- As **anotações mandam**: local escrito (ex.: \"deserto\"), quem está de costas, o tipo de câmera (\"camera travelling zoom\") e as falas — traduza as falas para o idioma do projeto mantendo o sentido e o tom.\n- As **folhas de personagem do usuário** definem rosto, pele/pelos, roupa, cores, armadura, cauda e acessórios: copie essas características literalmente na bíblia (em inglês). O desenho do storyboard é só composição.\n- Criaturas citadas sem folha (ex.: \"spider monster\") ganham uma descrição na bíblia coerente com o mundo dos personagens.\n- Pode acrescentar planos de reação e inserts curtos para dar ritmo, sem inventar eventos.\n\n### Ritmo e linguagem (medidos em dramas de referência com 0,2 a 5 milhões de views)\n\n- **Planos**: mediana de **2 a 4 s** (dramas com IA de melhor desempenho: 1,8 s, 2,0 s e 3,9 s). Insert/detalhe de **1 a 1,5 s**; plano de situação de **3 a 6 s**; **nenhum plano acima de 6 s**. Cerca de 15 a 25 planos por minuto.\n- **Gramática**: plano de situação curto → **plano/contraplano** em close ou plano médio, **um plano por fala**; quem fala pode dividir o quadro com quem escuta (plano a dois, por cima do ombro, os dois de perfil frente a frente) — **só quem fala sozinho em quadro APENAS no telefonema** (regra abaixo); reação do outro personagem num novo plano; plano por cima do ombro e plano a dois de vez em quando; insert do objeto da trama (dinheiro, carteira, anel, carta, relógio).\n- **Hook**: a cena 1 abre nos **3 primeiros segundos** com um detalhe visual de conflito que funciona sem som (mão, objeto, porta, olhar de choque) e logo a fala mais forte. Nada de apresentação.\n- **Fala**: falas de **5 a 12 palavras**, frases curtas e naturais; **cerca de 20 palavras a cada 10 s** (nunca mais de 27); fala em ~60 % do tempo, pausas de ~0,5 s entre falas; nem todo plano tem fala (reação, insert).\n- **Escalada**: três golpes no protagonista nos primeiros 30 s; um pico emocional a cada 15 a 30 s; vilão claro.\n- **Final**: os últimos 5 s terminam numa **pergunta em uma frase** (reconhecimento, revelação, inversão de poder, confissão) — nunca numa cena resolvida.\n- **Visual**: fotorrealismo cinematográfico, profundidade de campo curta, contraste quente/frio, figurino e cores sempre iguais; sem texto, letreiro ou balão na imagem; legenda grande só na montagem.\n\n### Elenco, referências e clones\n\n- A bíblia fixa para cada personagem: **idade → compleição → pele → rosto → olhos → cabelo (cor, comprimento, penteado) → ROUPA COM CORES → marcas**, e a voz (idade, tom, timbre, ritmo). Cenários e objetos importantes também entram na bíblia.\n- O app gera para cada item uma **referência única** (personagem: UMA figura de frente, corpo inteiro; cenário: plano geral sem pessoas; objeto: o objeto sozinho) e grava na biblioteca como capa do item. Folhas de várias vistas só servem de identidade para gerar essa referência — **nunca vão direto para o vídeo** (o ref2video clona o personagem).\n- Em cada plano, diga **quantas pessoas estão em quadro**; **cada personagem aparece uma única vez** (sem duplicatas, gêmeos, reflexos ou cópias). Só quem aparece no plano recebe referência; nome citado só na fala não entra em quadro.\n\n### Planos do MiniMax H3 (o app monta o prompt)\n\nNo plano de cenas, cada cena é UM clipe de **2 a 10 s** com 1 a 5 planos em `shots` (tempo, enquadramento, câmera, ação em INGLÊS com nomes em MAIÚSCULAS, posição e cor da roupa, quem fala, fala em pt-BR e identidade vocal em inglês na primeira fala). Preencha também `location`, `props`, `setting`, `soundscape` e `music: \"N/A\"`. O app transforma isso no prompt ref2v Full-Reference de uma linha (`[Shot N]`, `At MM:SS.mmm`, `(S1)`, `<d>[Portuguese] …</d>`, `overall_soundscape`, `non_diegetic_music`) e envia as referências como `<Picture N>`. Não escreva o prompt do modelo à mão.",
  "steps": {
   "script": "Roteiro por quadro: `## Q01 (arquivo)` + ação curta + falas `NOME: fala` no idioma do projeto. Comece pelo quadro mais impactante como hook se fizer sentido (ex.: o monstro surgindo), depois o diálogo. Termine com um gancho.",
   "bible": "`## Personagens fixos` em INGLÊS, copiando as folhas do usuário (espécie, idade aparente, pelagem/escamas, olhos, roupa e armadura COM CORES, acessórios, cauda, arma) e `## Vozes` (pt-BR). Use os nomes exatamente como no storyboard (ex.: CAT-GIRL, LIZARD-MAN).",
   "sets": "`## Cenários` (ex.: deserto rochoso ao entardecer) e `## Objetos`/criaturas importantes, em INGLÊS.",
   "scene_plan": "Uma cena (2 a 10 s) por quadro ou grupo de quadros, com `shots`, `panel` = arquivo do quadro e `panelNote` = qual desenho da folha. Câmera anotada vira o `camera` do plano (travelling + zoom → \"the camera tracks forward and pushes in\"). Personagem de costas → plano por trás do ombro.",
   "video": "O app monta o prompt ref2v com as referências únicas do elenco, o cenário e o quadro do storyboard como guia. Nada a escrever à mão.",
   "subtitles": "Legenda grande com a fala exata, no idioma do projeto.",
   "edit": "Corte seco; som ambiente do clipe; música discreta só se combinar; -14 LUFS.",
   "review": "Reprove: personagem diferente da folha do usuário; clone/duplicata; câmera anotada ignorada; fala trocada; plano acima de 6 s; texto na imagem.",
   "metadata": "Título curto com o conflito; descrição com o gancho; aviso de IA.",
   "thumbnail": "Close do personagem mais marcante em tensão, 3 a 5 palavras grandes."
  },
  "appearance": "custom",
  "routeId": "storyboard-para-video",
  "aspect": "16:9",
  "durationSec": 30,
  "language": "pt-BR",
  "presentation": "generated",
  "mediaSources": [
   "user_media"
  ],
  "mixSources": [
   "ai"
  ],
  "outputStyle": "✏️ Storyboard desenhado → vídeo realista falado\n🧍 Folhas do usuário = identidade · quadro = só composição\n🎥 Câmera e falas das anotações · planos de 2–4 s\n🎬 MiniMax H3 Taomate (ComfyUI) · sem clones",
  "scriptEnding": "next",
  "multiVoice": true,
  "reviewCriteria": "Ordem dos quadros respeitada; anotações de câmera (zoom, travelling, costas, close) e falas do storyboard cumpridas; personagens iguais às folhas do usuário (cores, armadura, acessórios); nenhum clone/duplicata; planos de 1 a 6 s; hook nos 3 primeiros segundos; fala no idioma do projeto; sem texto na imagem."
 }
] as unknown as Skill[]);

export const PORTABLE_ROUTES = ([
 {
  "id": "dorama-h3-taomate",
  "name": "Dorama vertical — MiniMax H3 Taomate ref2v (hook, virada, gancho)",
  "description": "Dorama/novelinha 9:16: hook visual em 3 s, golpes no protagonista, virada e final com gancho para o próximo episódio. Elenco fixo com referências únicas na biblioteca, cenas de 2 a 10 s com plano/contraplano (um plano por fala) e fala pt-BR gerada no clipe pelo MiniMax H3 Taomate.",
  "videoTypes": [
   "custom",
   "micro_drama",
   "interactive_story"
  ],
  "steps": [
   {
    "dependsOn": [],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "script",
    "kind": "script",
    "label": "Episódio: hook, 3 golpes, virada e gancho",
    "scope": "project",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "script"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "bible",
    "kind": "asset_design",
    "label": "Bíblia: personagens (idade, aparência, roupa com cores, voz)",
    "scope": "project",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "bible"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 900,
    "id": "sets",
    "kind": "asset_design",
    "label": "Cenários e objetos importantes (biblioteca)",
    "scope": "project",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ],
    "onFail": "skip"
   },
   {
    "dependsOn": [
     "bible",
     "sets"
    ],
    "enabled": true,
    "params": {
     "imageBindings": [
      {
       "type": "flow"
      },
      {
       "type": "comfyui",
       "server": "local",
       "workflow": "z-image-turbo-t2i.json"
      }
     ]
    },
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 3600,
    "id": "refs",
    "kind": "asset_design",
    "optional": true,
    "onFail": "skip",
    "label": "Referências únicas na biblioteca (retrato, cenário, objeto) — Flow / Z-Image",
    "scope": "project",
    "bindings": [
     {
      "type": "builtin",
      "tool": "library-refs"
     }
    ]
   },
   {
    "dependsOn": [
     "script",
     "bible",
     "sets"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "scene_plan",
    "kind": "scene_plan",
    "label": "Cenas de 2 a 10 s com planos (shots), hook e virada",
    "scope": "project",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "scene_plan",
     "refs"
    ],
    "enabled": true,
    "params": {
     "maxClipSec": 10
    },
    "retry": {
     "max": 2,
     "backoffMs": 3000
    },
    "timeoutSec": 2400,
    "id": "video",
    "kind": "video",
    "label": "Clipe com fala — MiniMax H3 Taomate ref2v (elenco + cenário + painel)",
    "scope": "scene",
    "onlySceneKinds": [
     "video"
    ],
    "onFail": "skip",
    "bindings": [
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "minimax-h3-taomate-ref2v.json"
     },
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "minimax-h3-taomate-ref2va-elenco.json"
     },
     {
      "type": "wan2gp",
      "template": "wan2gp-h3-ref2va-hyperflow.json"
     }
    ]
   },
   {
    "dependsOn": [
     "video"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 500
    },
    "timeoutSec": 600,
    "id": "subtitles",
    "kind": "subtitles",
    "label": "Legendas grandes da fala",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "builtin",
      "tool": "subtitles"
     }
    ]
   },
   {
    "dependsOn": [
     "scene_plan"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "music",
    "kind": "music",
    "label": "Trilha emocional discreta (abaixo da voz)",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "wan2gp",
      "template": "wan2gp-music-ace.json"
     },
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "yue2-text2music.json"
     },
     {
      "type": "builtin",
      "tool": "music-code"
     }
    ]
   },
   {
    "dependsOn": [
     "video",
     "subtitles",
     "music"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "edit",
    "kind": "edit",
    "label": "Montagem (corte seco, -14 LUFS)",
    "scope": "project",
    "bindings": [
     {
      "type": "builtin",
      "tool": "assemble"
     }
    ]
   },
   {
    "dependsOn": [
     "edit"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "review",
    "kind": "review",
    "label": "Revisão (hook, ritmo, fala, clones, identidade)",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "edit"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "metadata",
    "kind": "metadata",
    "label": "Título, descrição e tags",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "edit"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "thumbnail",
    "kind": "thumbnail",
    "label": "Thumbnail (quadro real + texto)",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "flow"
     },
     {
      "type": "builtin",
      "tool": "frame-thumbnail"
     }
    ]
   }
  ]
 },
 {
  "id": "microdrama-30s",
  "name": "Microdrama 30s — formato Higgsfield (Flow + Taomate H3)",
  "description": "Short drama de ~30 s: um lugar, dois personagens, 4 a 6 falas, abre em pergunta/acusação e fecha na virada. Folhas de elenco e de lugar como referência; imagens no Flow, vídeo no Taomate H3 com a fala no clipe.",
  "videoTypes": [
   "custom"
  ],
  "steps": [
   {
    "id": "script",
    "kind": "script",
    "label": "Roteiro curto (pergunta → virada, 4–6 falas)",
    "scope": "project",
    "dependsOn": [],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1200,
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-3.8-flash-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "id": "bible",
    "kind": "asset_design",
    "label": "Folhas de personagem (2 personagens)",
    "scope": "project",
    "dependsOn": [
     "script"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1200,
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-3.8-flash-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "id": "sets",
    "kind": "asset_design",
    "label": "Folha do lugar (1 cenário)",
    "scope": "project",
    "dependsOn": [
     "bible"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 1500
    },
    "timeoutSec": 1200,
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-3.8-flash-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "id": "scene_plan",
    "kind": "scene_plan",
    "label": "Cenas com planos de 1–2 s",
    "scope": "project",
    "dependsOn": [
     "script",
     "bible",
     "sets"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1200,
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-3.8-flash-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "id": "image",
    "kind": "image",
    "label": "Keyframe do primeiro plano",
    "scope": "scene",
    "dependsOn": [
     "scene_plan"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "onlySceneKinds": [
     "image",
     "video"
    ],
    "bindings": [
     {
      "type": "flow"
     },
     {
      "type": "api",
      "provider": "snapgen",
      "model": "nano-banana-2"
     },
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "krea2-turbo-t2i.json"
     },
     {
      "type": "wan2gp",
      "template": "wan2gp-image.json"
     }
    ]
   },
   {
    "id": "video",
    "kind": "video",
    "label": "Clipe com fala (Taomate H3)",
    "scope": "scene",
    "dependsOn": [
     "image"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 2000
    },
    "timeoutSec": 2400,
    "onlySceneKinds": [
     "video"
    ],
    "onFail": "skip",
    "bindings": [
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "minimax-h3-taomate-ref2va.json"
     },
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "minimax-h3-taomate-fl2va.json"
     },
     {
      "type": "api",
      "provider": "snapgen",
      "model": "muse-ai-video"
     },
     {
      "type": "api",
      "provider": "snapgen",
      "model": "veo-3.1"
     }
    ]
   },
   {
    "id": "subtitles",
    "kind": "subtitles",
    "label": "Legendas da fala",
    "scope": "project",
    "dependsOn": [
     "scene_plan"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 500
    },
    "timeoutSec": 600,
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "builtin",
      "tool": "subtitles"
     }
    ]
   },
   {
    "id": "edit",
    "kind": "edit",
    "label": "Montagem com cortes secos",
    "scope": "project",
    "dependsOn": [
     "image",
     "video",
     "subtitles"
    ],
    "enabled": true,
    "params": {
     "defaultTransition": "none",
     "lufs": -14
    },
    "retry": {
     "max": 1,
     "backoffMs": 1500
    },
    "timeoutSec": 2400,
    "bindings": [
     {
      "type": "builtin",
      "tool": "assemble"
     }
    ]
   },
   {
    "id": "review",
    "kind": "review",
    "label": "QA do formato (30 s, 2 personagens, virada)",
    "scope": "project",
    "dependsOn": [
     "edit"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 1000
    },
    "timeoutSec": 900,
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-3.8-flash-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "id": "metadata",
    "kind": "metadata",
    "label": "Título, descrição e tags",
    "scope": "project",
    "dependsOn": [
     "edit"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 1000
    },
    "timeoutSec": 900,
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-3.8-flash-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "id": "thumbnail",
    "kind": "thumbnail",
    "label": "Thumbnail do instante da virada",
    "scope": "project",
    "dependsOn": [
     "edit",
     "metadata"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 1000
    },
    "timeoutSec": 900,
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "builtin",
      "tool": "frame-thumbnail"
     },
     {
      "type": "flow"
     }
    ]
   }
  ]
 },
 {
  "id": "quadrinho-dinamico",
  "name": "Quadrinho dinâmico — vídeo que prende (multi-shot, Flow + Taomate)",
  "description": "Quadrinho para vídeo com retenção: folhas de personagem, corte a cada ~1,5 s, gancho em 3 s, fala de 25–27 palavras por 10 s. Imagens no Flow AI (realista, ficção científica anos 80) e vídeo no MiniMax H3 do ComfyUI com o workflow Taomate.",
  "videoTypes": [
   "custom"
  ],
  "steps": [
   {
    "id": "script",
    "kind": "script",
    "label": "Diálogo com densidade de fala (25–27/10 s)",
    "scope": "project",
    "dependsOn": [],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     }
    ]
   },
   {
    "id": "bible",
    "kind": "asset_design",
    "label": "Folhas de personagem (frente, 3/4, expressões)",
    "scope": "project",
    "dependsOn": [
     "script"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     }
    ]
   },
   {
    "id": "sets",
    "kind": "asset_design",
    "label": "Folhas de ambiente (sets) a partir dos painéis",
    "scope": "project",
    "dependsOn": [
     "script",
     "bible"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     }
    ]
   },
   {
    "id": "objects",
    "kind": "asset_design",
    "label": "Folhas dos objetos-chave (props)",
    "scope": "project",
    "dependsOn": [
     "script",
     "bible"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1200,
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     }
    ]
   },
   {
    "id": "scene_plan",
    "kind": "scene_plan",
    "label": "Cenas com 2–4 shots (corte a cada ~1,5 s)",
    "scope": "project",
    "dependsOn": [
     "script",
     "bible",
     "sets",
     "objects"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     }
    ]
   },
   {
    "id": "image",
    "kind": "image",
    "label": "Keyframe do primeiro shot (Flow AI, anos 80)",
    "scope": "scene",
    "dependsOn": [
     "scene_plan"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 2400,
    "onlySceneKinds": [
     "image",
     "video"
    ],
    "bindings": [
     {
      "type": "flow"
     },
     {
      "type": "api",
      "provider": "snapgen",
      "model": "nano-banana-2"
     },
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "krea2-turbo-t2i.json"
     },
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "z-image-turbo-t2i.json"
     },
     {
      "type": "wan2gp",
      "template": "wan2gp-image.json"
     },
     {
      "type": "api",
      "provider": "openai",
      "model": "gpt-image-1"
     }
    ]
   },
   {
    "id": "video",
    "kind": "video",
    "label": "MiniMax H3 Taomate (multi-shot)",
    "scope": "scene",
    "dependsOn": [
     "image"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 2000
    },
    "timeoutSec": 3000,
    "onlySceneKinds": [
     "video"
    ],
    "onFail": "skip",
    "bindings": [
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "minimax-h3-taomate-ref2va.json"
     },
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "minimax-h3-taomate-fl2va.json"
     },
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "minimax-h3-ref2v.json"
     },
     {
      "type": "wan2gp",
      "template": "wan2gp-h3-i2v.json"
     },
     {
      "type": "api",
      "provider": "snapgen",
      "model": "muse-ai-video"
     },
     {
      "type": "api",
      "provider": "snapgen",
      "model": "veo-3.1"
     }
    ]
   },
   {
    "id": "subtitles",
    "kind": "subtitles",
    "label": "Legendas da fala",
    "scope": "project",
    "dependsOn": [
     "scene_plan"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 500
    },
    "timeoutSec": 600,
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "builtin",
      "tool": "subtitles"
     }
    ]
   },
   {
    "id": "edit",
    "kind": "edit",
    "label": "Montagem com cortes secos",
    "scope": "project",
    "dependsOn": [
     "image",
     "video",
     "subtitles"
    ],
    "enabled": true,
    "params": {
     "defaultTransition": "none",
     "lufs": -14
    },
    "retry": {
     "max": 1,
     "backoffMs": 1500
    },
    "timeoutSec": 3600,
    "bindings": [
     {
      "type": "builtin",
      "tool": "assemble"
     }
    ]
   },
   {
    "id": "review",
    "kind": "review",
    "label": "QA de retenção (cortes e palavras)",
    "scope": "project",
    "dependsOn": [
     "edit"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 1000
    },
    "timeoutSec": 1200,
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     }
    ]
   },
   {
    "id": "metadata",
    "kind": "metadata",
    "label": "Título, descrição e tags",
    "scope": "project",
    "dependsOn": [
     "edit"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 1000
    },
    "timeoutSec": 900,
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     }
    ]
   },
   {
    "id": "thumbnail",
    "kind": "thumbnail",
    "label": "Thumbnail de tensão",
    "scope": "project",
    "dependsOn": [
     "edit",
     "metadata"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 1000
    },
    "timeoutSec": 900,
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "builtin",
      "tool": "frame-thumbnail"
     },
     {
      "type": "flow"
     }
    ]
   }
  ]
 },
 {
  "id": "quadrinho-dinamico-snapgen",
  "name": "Quadrinho dinâmico — SnapGen (nano-banana-2 + muse.ai/veo)",
  "description": "Mesma skill de quadrinho dinâmico, mas com SnapGen.AI em tudo: imagens no nano-banana-2 e vídeo no muse-ai-video, com veo-3.1, seedance-2-5 e kling-4-r2v como reserva. Taomate H3 entra só se o SnapGen falhar.",
  "videoTypes": [
   "custom"
  ],
  "steps": [
   {
    "id": "script",
    "kind": "script",
    "label": "Diálogo com densidade de fala (25–27/10 s)",
    "scope": "project",
    "dependsOn": [],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     }
    ]
   },
   {
    "id": "bible",
    "kind": "asset_design",
    "label": "Folhas de personagem (SnapGen nano-banana-2)",
    "scope": "project",
    "dependsOn": [
     "script"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     }
    ]
   },
   {
    "id": "sets",
    "kind": "asset_design",
    "label": "Folhas de ambiente (sets) a partir dos painéis",
    "scope": "project",
    "dependsOn": [
     "script",
     "bible"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     }
    ]
   },
   {
    "id": "objects",
    "kind": "asset_design",
    "label": "Folhas dos objetos-chave (props)",
    "scope": "project",
    "dependsOn": [
     "script",
     "bible"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1200,
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     }
    ]
   },
   {
    "id": "scene_plan",
    "kind": "scene_plan",
    "label": "Cenas com 2–4 shots (corte a cada ~1,5 s)",
    "scope": "project",
    "dependsOn": [
     "script",
     "bible",
     "sets",
     "objects"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     }
    ]
   },
   {
    "id": "image",
    "kind": "image",
    "label": "Keyframe do primeiro shot (SnapGen nano-banana-2)",
    "scope": "scene",
    "dependsOn": [
     "scene_plan"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 2400,
    "onlySceneKinds": [
     "image",
     "video"
    ],
    "bindings": [
     {
      "type": "api",
      "provider": "snapgen",
      "model": "nano-banana-2"
     },
     {
      "type": "flow"
     },
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "krea2-turbo-t2i.json"
     },
     {
      "type": "api",
      "provider": "openai",
      "model": "gpt-image-1"
     }
    ]
   },
   {
    "id": "video",
    "kind": "video",
    "label": "Clipe SnapGen (muse.ai primeiro)",
    "scope": "scene",
    "dependsOn": [
     "image"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 2000
    },
    "timeoutSec": 3000,
    "onlySceneKinds": [
     "video"
    ],
    "onFail": "skip",
    "bindings": [
     {
      "type": "api",
      "provider": "snapgen",
      "model": "muse-ai-video"
     },
     {
      "type": "api",
      "provider": "snapgen",
      "model": "veo-3.1"
     },
     {
      "type": "api",
      "provider": "snapgen",
      "model": "seedance-2-5-260628"
     },
     {
      "type": "api",
      "provider": "snapgen",
      "model": "kling-4-r2v"
     },
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "minimax-h3-taomate-ref2va.json"
     },
     {
      "type": "wan2gp",
      "template": "wan2gp-h3-i2v.json"
     }
    ]
   },
   {
    "id": "subtitles",
    "kind": "subtitles",
    "label": "Legendas da fala",
    "scope": "project",
    "dependsOn": [
     "scene_plan"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 500
    },
    "timeoutSec": 600,
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "builtin",
      "tool": "subtitles"
     }
    ]
   },
   {
    "id": "edit",
    "kind": "edit",
    "label": "Montagem com cortes secos",
    "scope": "project",
    "dependsOn": [
     "image",
     "video",
     "subtitles"
    ],
    "enabled": true,
    "params": {
     "defaultTransition": "none",
     "lufs": -14
    },
    "retry": {
     "max": 1,
     "backoffMs": 1500
    },
    "timeoutSec": 3600,
    "bindings": [
     {
      "type": "builtin",
      "tool": "assemble"
     }
    ]
   },
   {
    "id": "review",
    "kind": "review",
    "label": "QA de retenção (cortes e palavras)",
    "scope": "project",
    "dependsOn": [
     "edit"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 1000
    },
    "timeoutSec": 1200,
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     }
    ]
   },
   {
    "id": "metadata",
    "kind": "metadata",
    "label": "Título, descrição e tags",
    "scope": "project",
    "dependsOn": [
     "edit"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 1000
    },
    "timeoutSec": 900,
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     }
    ]
   },
   {
    "id": "thumbnail",
    "kind": "thumbnail",
    "label": "Thumbnail de tensão",
    "scope": "project",
    "dependsOn": [
     "edit",
     "metadata"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 1000
    },
    "timeoutSec": 900,
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "builtin",
      "tool": "frame-thumbnail"
     },
     {
      "type": "flow"
     }
    ]
   }
  ]
 },
 {
  "id": "quadrinho-video-dialogos",
  "name": "Quadrinho para Vídeo — MiniMax H3 Taomate ref2v (planos + elenco + página como guia)",
  "description": "Lê as páginas da HQ (anexos 001, 002…) como storyboard, adapta os balões em falas curtas pt-BR, abre com hook, cria referências únicas de elenco/cenários/objetos na biblioteca (Flow ou Z-Image) e gera cada cena de 2 a 10 s no MiniMax H3 Taomate (ComfyUI) com vários planos por clipe, a página como guia de composição e a fala no próprio clipe.",
  "videoTypes": [
   "custom",
   "micro_drama",
   "interactive_story"
  ],
  "steps": [
   {
    "dependsOn": [],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "script",
    "kind": "script",
    "label": "Leitura dos painéis → falas adaptadas + hook",
    "scope": "project",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "script"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "bible",
    "kind": "asset_design",
    "label": "Bíblia: personagens (idade, aparência, roupa com cores, voz)",
    "scope": "project",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "bible"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 900,
    "id": "sets",
    "kind": "asset_design",
    "label": "Cenários e objetos importantes (biblioteca)",
    "scope": "project",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ],
    "onFail": "skip"
   },
   {
    "dependsOn": [
     "bible",
     "sets"
    ],
    "enabled": true,
    "params": {
     "imageBindings": [
      {
       "type": "flow"
      },
      {
       "type": "comfyui",
       "server": "local",
       "workflow": "z-image-turbo-t2i.json"
      }
     ]
    },
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 3600,
    "id": "refs",
    "kind": "asset_design",
    "optional": true,
    "onFail": "skip",
    "label": "Referências únicas na biblioteca (retrato, cenário, objeto) — Flow / Z-Image",
    "scope": "project",
    "bindings": [
     {
      "type": "builtin",
      "tool": "library-refs"
     }
    ]
   },
   {
    "dependsOn": [
     "script",
     "bible",
     "sets"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "scene_plan",
    "kind": "scene_plan",
    "label": "Cenas de 2 a 10 s com planos (shots), hook e virada",
    "scope": "project",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "scene_plan",
     "refs"
    ],
    "enabled": true,
    "params": {
     "maxClipSec": 10
    },
    "retry": {
     "max": 2,
     "backoffMs": 3000
    },
    "timeoutSec": 2400,
    "id": "video",
    "kind": "video",
    "label": "Clipe com fala — MiniMax H3 Taomate ref2v (elenco + cenário + painel)",
    "scope": "scene",
    "onlySceneKinds": [
     "video"
    ],
    "onFail": "skip",
    "bindings": [
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "minimax-h3-taomate-ref2v.json"
     },
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "minimax-h3-taomate-ref2va-elenco.json"
     },
     {
      "type": "wan2gp",
      "template": "wan2gp-h3-ref2va-hyperflow.json"
     }
    ]
   },
   {
    "dependsOn": [
     "video"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 500
    },
    "timeoutSec": 600,
    "id": "subtitles",
    "kind": "subtitles",
    "label": "Legendas — só se ligadas no projeto (padrão: sem legenda)",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "builtin",
      "tool": "subtitles"
     }
    ]
   },
   {
    "dependsOn": [
     "scene_plan"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "music",
    "kind": "music",
    "label": "Trilha emocional discreta (2% do volume, bem abaixo das falas)",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "wan2gp",
      "template": "wan2gp-music-ace.json"
     },
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "yue2-text2music.json"
     },
     {
      "type": "builtin",
      "tool": "music-code"
     }
    ]
   },
   {
    "dependsOn": [
     "video",
     "music",
     "subtitles"
    ],
    "enabled": true,
    "params": {
     "musicVolume": 0.02
    },
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "edit",
    "kind": "edit",
    "label": "Montagem (corte seco, -14 LUFS)",
    "scope": "project",
    "bindings": [
     {
      "type": "builtin",
      "tool": "assemble"
     }
    ]
   },
   {
    "dependsOn": [
     "edit"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "review",
    "kind": "review",
    "label": "Revisão (hook, ritmo, fala, clones, identidade)",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "edit"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "metadata",
    "kind": "metadata",
    "label": "Título, descrição e tags",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "edit"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "thumbnail",
    "kind": "thumbnail",
    "label": "Thumbnail (quadro real + texto)",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "flow"
     },
     {
      "type": "builtin",
      "tool": "frame-thumbnail"
     }
    ]
   }
  ]
 },
 {
  "id": "quadrinho-video-frames",
  "name": "Quadrinho para Vídeo — Frame Inicial + Final",
  "description": "Modo FLF: folhas obrigatórias, frame inicial e frame final por cena, vídeo first/last frame, com referência opcional (text-only por padrão).",
  "videoTypes": [
   "custom"
  ],
  "steps": [
   {
    "id": "script",
    "kind": "script",
    "label": "Balões adaptados",
    "scope": "project",
    "dependsOn": [],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-3.8-flash-low"
     }
    ]
   },
   {
    "id": "bible",
    "kind": "asset_design",
    "label": "Personagens + folhas (base e cada roupa)",
    "scope": "project",
    "dependsOn": [
     "script"
    ],
    "enabled": true,
    "params": {
     "visualMode": "realista|anime",
     "referenceMode": "text-only|reference"
    },
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-3.8-flash-low"
     }
    ]
   },
   {
    "id": "objects",
    "kind": "asset_design",
    "label": "Objetos + folhas",
    "scope": "project",
    "dependsOn": [
     "bible"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 1000
    },
    "timeoutSec": 900,
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-3.8-flash-low"
     }
    ]
   },
   {
    "id": "sets",
    "kind": "asset_design",
    "label": "Cenários + folhas",
    "scope": "project",
    "dependsOn": [
     "bible"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 1000
    },
    "timeoutSec": 900,
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-3.8-flash-low"
     }
    ]
   },
   {
    "id": "scene_plan",
    "kind": "scene_plan",
    "label": "Planos de 10 s",
    "scope": "project",
    "dependsOn": [
     "script",
     "bible",
     "objects",
     "sets"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-3.8-flash-low"
     }
    ]
   },
   {
    "id": "image",
    "kind": "image",
    "label": "Folhas + frame inicial",
    "scope": "scene",
    "dependsOn": [
     "bible",
     "objects",
     "sets"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "onlySceneKinds": [
     "image",
     "video"
    ],
    "bindings": [
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "krea2-turbo-t2i.json"
     },
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "z-image-turbo-t2i.json"
     },
     {
      "type": "api",
      "provider": "openai",
      "model": "gpt-image-1"
     }
    ]
   },
   {
    "id": "end_image",
    "kind": "image",
    "label": "Frame final (end_image)",
    "scope": "scene",
    "dependsOn": [
     "scene_plan",
     "bible",
     "objects",
     "sets"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "onlySceneKinds": [
     "image",
     "video"
    ],
    "bindings": [
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "krea2-turbo-t2i.json"
     },
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "z-image-turbo-t2i.json"
     },
     {
      "type": "api",
      "provider": "openai",
      "model": "gpt-image-1"
     }
    ]
   },
   {
    "id": "video",
    "kind": "video",
    "label": "Vídeo 10 s (FLF primeiro/último frame)",
    "scope": "scene",
    "dependsOn": [
     "image",
     "end_image"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 2000
    },
    "timeoutSec": 2400,
    "onlySceneKinds": [
     "video"
    ],
    "onFail": "skip",
    "bindings": [
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "minimax-h3-flf.json"
     },
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "minimax-h3-ref2v.json"
     },
     {
      "type": "wan2gp",
      "template": "wan2gp-h3-ref2va-hyperflow.json"
     },
     {
      "type": "api",
      "provider": "snapgen",
      "model": "muse-ai-video"
     },
     {
      "type": "api",
      "provider": "snapgen",
      "model": "veo-3.1"
     },
     {
      "type": "api",
      "provider": "snapgen",
      "model": "seedance-2-0"
     },
     {
      "type": "api",
      "provider": "snapgen",
      "model": "kling-4-r2v"
     }
    ]
   },
   {
    "id": "subtitles",
    "kind": "subtitles",
    "label": "Legendas",
    "scope": "project",
    "dependsOn": [
     "scene_plan"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 500
    },
    "timeoutSec": 600,
    "bindings": [
     {
      "type": "builtin",
      "tool": "subtitles"
     }
    ]
   },
   {
    "id": "sfx",
    "kind": "sfx",
    "label": "SFX",
    "scope": "scene",
    "dependsOn": [
     "scene_plan"
    ],
    "enabled": true,
    "params": {
     "auto": true
    },
    "retry": {
     "max": 1,
     "backoffMs": 300
    },
    "timeoutSec": 300,
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "builtin",
      "tool": "sfx-code"
     }
    ]
   },
   {
    "id": "music",
    "kind": "music",
    "label": "Trilha original",
    "scope": "project",
    "dependsOn": [
     "scene_plan"
    ],
    "enabled": true,
    "params": {
     "musicVolume": 0.2
    },
    "retry": {
     "max": 1,
     "backoffMs": 1000
    },
    "timeoutSec": 1800,
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "yue2-text2music.json"
     },
     {
      "type": "wan2gp",
      "template": "wan2gp-music-ace.json"
     },
     {
      "type": "builtin",
      "tool": "music-code"
     }
    ]
   },
   {
    "id": "edit",
    "kind": "edit",
    "label": "Montagem sem narração",
    "scope": "project",
    "dependsOn": [
     "image",
     "video",
     "subtitles",
     "sfx",
     "music"
    ],
    "enabled": true,
    "params": {
     "defaultTransition": "none",
     "lufs": -14
    },
    "retry": {
     "max": 1,
     "backoffMs": 1500
    },
    "timeoutSec": 3600,
    "bindings": [
     {
      "type": "builtin",
      "tool": "assemble"
     }
    ]
   },
   {
    "id": "review",
    "kind": "review",
    "label": "QA",
    "scope": "project",
    "dependsOn": [
     "edit"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 1000
    },
    "timeoutSec": 1200,
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-3.8-flash-low"
     }
    ]
   },
   {
    "id": "metadata",
    "kind": "metadata",
    "label": "Créditos",
    "scope": "project",
    "dependsOn": [
     "edit"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 1000
    },
    "timeoutSec": 900,
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-3.8-flash-low"
     }
    ]
   },
   {
    "id": "thumbnail",
    "kind": "thumbnail",
    "label": "Thumbnail",
    "scope": "project",
    "dependsOn": [
     "edit",
     "metadata"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 1000
    },
    "timeoutSec": 900,
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "builtin",
      "tool": "frame-thumbnail"
     }
    ]
   }
  ]
 },
 {
  "id": "quadrinho-viral-partes",
  "name": "Quadrinho viral em partes — clímax primeiro, 9:16 + compilado 16:9",
  "description": "HQ → série realista falada (MiniMax H3): abre pelo clímax, conflito ampliado, 2–3 partes verticais de 1–3 min (TikTok/Reels) e compilado horizontal para o YouTube, do mesmo vídeo.",
  "videoTypes": [
   "custom",
   "micro_drama",
   "interactive_story"
  ],
  "steps": [
   {
    "dependsOn": [],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "script",
    "kind": "script",
    "label": "Leitura dos painéis → falas adaptadas + hook",
    "scope": "project",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "script"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "bible",
    "kind": "asset_design",
    "label": "Bíblia: personagens (idade, aparência, roupa com cores, voz)",
    "scope": "project",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "bible"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 900,
    "id": "sets",
    "kind": "asset_design",
    "label": "Cenários e objetos importantes (biblioteca)",
    "scope": "project",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ],
    "onFail": "skip"
   },
   {
    "dependsOn": [
     "bible",
     "sets"
    ],
    "enabled": true,
    "params": {
     "imageBindings": [
      {
       "type": "flow"
      },
      {
       "type": "comfyui",
       "server": "local",
       "workflow": "z-image-turbo-t2i.json"
      }
     ]
    },
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 3600,
    "id": "refs",
    "kind": "asset_design",
    "optional": true,
    "onFail": "skip",
    "label": "Referências únicas na biblioteca (retrato, cenário, objeto) — Flow / Z-Image",
    "scope": "project",
    "bindings": [
     {
      "type": "builtin",
      "tool": "library-refs"
     }
    ]
   },
   {
    "dependsOn": [
     "script",
     "bible",
     "sets"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "scene_plan",
    "kind": "scene_plan",
    "label": "Cenas de 2 a 10 s com planos (shots), hook e virada",
    "scope": "project",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "scene_plan",
     "refs"
    ],
    "enabled": true,
    "params": {
     "maxClipSec": 10
    },
    "retry": {
     "max": 2,
     "backoffMs": 3000
    },
    "timeoutSec": 2400,
    "id": "video",
    "kind": "video",
    "label": "Clipe com fala — MiniMax H3 Taomate ref2v (elenco + cenário + painel)",
    "scope": "scene",
    "onlySceneKinds": [
     "video"
    ],
    "onFail": "skip",
    "bindings": [
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "minimax-h3-taomate-ref2v.json"
     },
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "minimax-h3-taomate-ref2va-elenco.json"
     },
     {
      "type": "wan2gp",
      "template": "wan2gp-h3-ref2va-hyperflow.json"
     }
    ]
   },
   {
    "dependsOn": [
     "video"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 500
    },
    "timeoutSec": 600,
    "id": "subtitles",
    "kind": "subtitles",
    "label": "Legendas — só se ligadas no projeto (padrão: sem legenda)",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "builtin",
      "tool": "subtitles"
     }
    ]
   },
   {
    "dependsOn": [
     "scene_plan"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "music",
    "kind": "music",
    "label": "Trilha emocional discreta (2% do volume, bem abaixo das falas)",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "wan2gp",
      "template": "wan2gp-music-ace.json"
     },
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "yue2-text2music.json"
     },
     {
      "type": "builtin",
      "tool": "music-code"
     }
    ]
   },
   {
    "dependsOn": [
     "video",
     "music",
     "subtitles"
    ],
    "enabled": true,
    "params": {
     "musicVolume": 0.02,
     "splitParts": true,
     "compilation16x9": true,
     "maxParts": 3
    },
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "edit",
    "kind": "edit",
    "label": "Montagem (corte seco, -14 LUFS)",
    "scope": "project",
    "bindings": [
     {
      "type": "builtin",
      "tool": "assemble"
     }
    ]
   },
   {
    "dependsOn": [
     "edit"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "review",
    "kind": "review",
    "label": "Revisão (hook, ritmo, fala, clones, identidade)",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "edit"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "metadata",
    "kind": "metadata",
    "label": "Título, descrição e tags",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "edit"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "thumbnail",
    "kind": "thumbnail",
    "label": "Thumbnail (quadro real + texto)",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "flow"
     },
     {
      "type": "builtin",
      "tool": "frame-thumbnail"
     }
    ]
   }
  ]
 },
 {
  "id": "storyboard-h3-ref-direto",
  "name": "Storyboard para Vídeo — H3 Taomate com referência direta (sem gerador de imagem)",
  "description": "O app cria as cenas a partir dos quadros do storyboard; as folhas de personagem anexadas e os quadros vão DIRETO como referência para o MiniMax H3 Taomate ref2v. Nenhuma imagem é gerada (sem Flow, sem Z-Image).",
  "videoTypes": [
   "custom",
   "micro_drama",
   "interactive_story"
  ],
  "steps": [
   {
    "dependsOn": [],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "script",
    "kind": "script",
    "label": "Leitura dos quadros → falas e ação",
    "scope": "project",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "script"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "bible",
    "kind": "asset_design",
    "label": "Bíblia: personagens (idade, aparência, roupa com cores, voz)",
    "scope": "project",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "bible"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 900,
    "id": "sets",
    "kind": "asset_design",
    "label": "Cenários e objetos importantes (biblioteca)",
    "scope": "project",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ],
    "onFail": "skip"
   },
   {
    "dependsOn": [
     "bible",
     "sets"
    ],
    "enabled": false,
    "params": {
     "imageBindings": [
      {
       "type": "flow"
      },
      {
       "type": "comfyui",
       "server": "local",
       "workflow": "z-image-turbo-t2i.json"
      }
     ]
    },
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 3600,
    "id": "refs",
    "kind": "asset_design",
    "optional": true,
    "onFail": "skip",
    "label": "Referências únicas na biblioteca (retrato, cenário, objeto) — Flow / Z-Image",
    "scope": "project",
    "bindings": [
     {
      "type": "builtin",
      "tool": "library-refs"
     }
    ]
   },
   {
    "dependsOn": [
     "script",
     "bible",
     "sets"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "scene_plan",
    "kind": "scene_plan",
    "label": "Cenas de 2 a 10 s com planos (shots), hook e virada",
    "scope": "project",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "scene_plan"
    ],
    "enabled": true,
    "params": {
     "maxClipSec": 10,
     "refsDirect": true
    },
    "retry": {
     "max": 2,
     "backoffMs": 3000
    },
    "timeoutSec": 2400,
    "id": "video",
    "kind": "video",
    "label": "Clipe com fala — MiniMax H3 Taomate ref2v (folhas e quadros anexados, direto)",
    "scope": "scene",
    "onlySceneKinds": [
     "video"
    ],
    "onFail": "skip",
    "bindings": [
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "minimax-h3-taomate-ref2v.json"
     }
    ]
   },
   {
    "dependsOn": [
     "video"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 500
    },
    "timeoutSec": 600,
    "id": "subtitles",
    "kind": "subtitles",
    "label": "Legendas grandes da fala",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "builtin",
      "tool": "subtitles"
     }
    ]
   },
   {
    "dependsOn": [
     "scene_plan"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "music",
    "kind": "music",
    "label": "Trilha emocional discreta (abaixo da voz)",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "wan2gp",
      "template": "wan2gp-music-ace.json"
     },
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "yue2-text2music.json"
     },
     {
      "type": "builtin",
      "tool": "music-code"
     }
    ]
   },
   {
    "dependsOn": [
     "video",
     "subtitles",
     "music"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "edit",
    "kind": "edit",
    "label": "Montagem (corte seco, -14 LUFS)",
    "scope": "project",
    "bindings": [
     {
      "type": "builtin",
      "tool": "assemble"
     }
    ]
   },
   {
    "dependsOn": [
     "edit"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "review",
    "kind": "review",
    "label": "Revisão (hook, ritmo, fala, clones, identidade)",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "edit"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "metadata",
    "kind": "metadata",
    "label": "Título, descrição e tags",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "edit"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "thumbnail",
    "kind": "thumbnail",
    "label": "Thumbnail (quadro real do vídeo + texto)",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "builtin",
      "tool": "frame-thumbnail"
     }
    ]
   }
  ]
 },
 {
  "id": "storyboard-para-video",
  "name": "Storyboard para Vídeo — MiniMax H3 Taomate ref2v (quadros do storyboard como guia)",
  "description": "Lê os quadros do storyboard anexado (desenhos e folhas de personagem do usuário), escreve as falas e a ação, cria referências únicas na biblioteca e gera cada cena de 2 a 10 s no MiniMax H3 Taomate com o quadro do storyboard como guia de composição (enquadramento, pose, câmera) e as folhas como identidade.",
  "videoTypes": [
   "custom",
   "micro_drama",
   "interactive_story"
  ],
  "steps": [
   {
    "dependsOn": [],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "script",
    "kind": "script",
    "label": "Leitura dos quadros → falas e ação",
    "scope": "project",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "script"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "bible",
    "kind": "asset_design",
    "label": "Bíblia: personagens (idade, aparência, roupa com cores, voz)",
    "scope": "project",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "bible"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 900,
    "id": "sets",
    "kind": "asset_design",
    "label": "Cenários e objetos importantes (biblioteca)",
    "scope": "project",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ],
    "onFail": "skip"
   },
   {
    "dependsOn": [
     "bible",
     "sets"
    ],
    "enabled": true,
    "params": {
     "imageBindings": [
      {
       "type": "flow"
      },
      {
       "type": "comfyui",
       "server": "local",
       "workflow": "z-image-turbo-t2i.json"
      }
     ]
    },
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 3600,
    "id": "refs",
    "kind": "asset_design",
    "optional": true,
    "onFail": "skip",
    "label": "Referências únicas na biblioteca (retrato, cenário, objeto) — Flow / Z-Image",
    "scope": "project",
    "bindings": [
     {
      "type": "builtin",
      "tool": "library-refs"
     }
    ]
   },
   {
    "dependsOn": [
     "script",
     "bible",
     "sets"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "scene_plan",
    "kind": "scene_plan",
    "label": "Cenas de 2 a 10 s com planos (shots), hook e virada",
    "scope": "project",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "scene_plan",
     "refs"
    ],
    "enabled": true,
    "params": {
     "maxClipSec": 10
    },
    "retry": {
     "max": 2,
     "backoffMs": 3000
    },
    "timeoutSec": 2400,
    "id": "video",
    "kind": "video",
    "label": "Clipe com fala — MiniMax H3 Taomate ref2v (elenco + cenário + painel)",
    "scope": "scene",
    "onlySceneKinds": [
     "video"
    ],
    "onFail": "skip",
    "bindings": [
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "minimax-h3-taomate-ref2v.json"
     },
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "minimax-h3-taomate-ref2va-elenco.json"
     },
     {
      "type": "wan2gp",
      "template": "wan2gp-h3-ref2va-hyperflow.json"
     }
    ]
   },
   {
    "dependsOn": [
     "video"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 1,
     "backoffMs": 500
    },
    "timeoutSec": 600,
    "id": "subtitles",
    "kind": "subtitles",
    "label": "Legendas grandes da fala",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "builtin",
      "tool": "subtitles"
     }
    ]
   },
   {
    "dependsOn": [
     "scene_plan"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "music",
    "kind": "music",
    "label": "Trilha emocional discreta (abaixo da voz)",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "wan2gp",
      "template": "wan2gp-music-ace.json"
     },
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "yue2-text2music.json"
     },
     {
      "type": "builtin",
      "tool": "music-code"
     }
    ]
   },
   {
    "dependsOn": [
     "video",
     "subtitles",
     "music"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "edit",
    "kind": "edit",
    "label": "Montagem (corte seco, -14 LUFS)",
    "scope": "project",
    "bindings": [
     {
      "type": "builtin",
      "tool": "assemble"
     }
    ]
   },
   {
    "dependsOn": [
     "edit"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "review",
    "kind": "review",
    "label": "Revisão (hook, ritmo, fala, clones, identidade)",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "edit"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "metadata",
    "kind": "metadata",
    "label": "Título, descrição e tags",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-medium"
     },
     {
      "type": "harness",
      "harness": "antigravity",
      "model": "gemini-4-hydrogen-low"
     },
     {
      "type": "harness",
      "harness": "auto"
     }
    ]
   },
   {
    "dependsOn": [
     "edit"
    ],
    "enabled": true,
    "params": {},
    "retry": {
     "max": 2,
     "backoffMs": 1500
    },
    "timeoutSec": 1800,
    "id": "thumbnail",
    "kind": "thumbnail",
    "label": "Thumbnail (quadro real + texto)",
    "scope": "project",
    "optional": true,
    "onFail": "skip",
    "bindings": [
     {
      "type": "flow"
     },
     {
      "type": "builtin",
      "tool": "frame-thumbnail"
     }
    ]
   }
  ]
 }
] as unknown as Route[]);

/** Lista padrão com as portáteis no lugar das de mesmo id (função pura). */
export function withPortable<T extends { id: string }>(base: T[], extra: T[]): T[] {
  const ids = new Set(extra.map((x) => x.id));
  return [...base.filter((x) => !ids.has(x.id)), ...extra];
}
