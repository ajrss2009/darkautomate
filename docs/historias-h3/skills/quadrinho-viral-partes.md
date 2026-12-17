---
name: Quadrinho viral em partes — clímax primeiro, 9:16 (TikTok/Reels) + compilado 16:9 (YouTube)
description: "Transforma as páginas de uma HQ numa série realista falada em pt-BR, sem narrador, feita para viralizar: abre pelo clímax da história, amplia o conflito, divide em 2 ou 3 partes verticais de 1 a 3 min que terminam em gancho (TikTok/Reels) e entrega também um compilado horizontal para o YouTube — tudo do mesmo vídeo, sem gerar duas vezes. Elenco, cenários e estilo vêm da HQ; vídeo no MiniMax H3 Taomate (ComfyUI) com a fala no próprio clipe."
appearance: custom
routeId: quadrinho-viral-partes
aspect: "9:16"
durationSec: 300
language: pt-BR
presentation: generated
mediaSources: [user_media]
mixSources: [ai]
scriptEnding: next
multiVoice: true
musicVideo: false
freeform: false
reviewCriteria: "Parte 1 abre com o CLÍMAX da história em 3 s; cada parte de 60 a 180 s, começa com gancho e termina em suspense (a última com o desfecho); conflito mais forte que na HQ, sem trair personagens nem o final; enquadramento vertical com rostos no centro; planos de 1 a 6 s (mediana 2–4 s); um plano por fala (quem escuta pode estar no quadro; só no telefonema cada um sozinho); falas de 5–12 palavras e ~20 palavras por 10 s (máx. 27); nenhum personagem duplicado/clonado no quadro; rosto, cabelo, idade e cores da roupa iguais em todas as cenas; ordem da história respeitada depois da abertura no clímax; sem narrador; sem texto na imagem; fala em pt-BR sem trocar de idioma; fim de cada parte em gancho e desfecho da HQ na última."
outputStyle: |-
  📚 HQ → série realista falada (pt-BR) · sem narrador
  🔥 Abre pelo clímax · conflito ampliado · gancho no fim de cada parte
  📱 2–3 partes 9:16 de 1–3 min (TikTok/Reels) + 🖥 compilado 16:9 (YouTube)
  🎬 MiniMax H3 Taomate (ComfyUI) · fala no clipe · referências únicas
---

## Global

Você adapta uma HISTÓRIA EM QUADRINHOS para uma **série curta live-action vertical (9:16) em 2 ou 3 partes**, feita para TikTok, Reels e Shorts, que vira também um compilado horizontal no YouTube. As páginas anexadas (001, 002…) são o **storyboard**: definem quem está à esquerda/direita, em primeiro plano ou ao fundo, a altura da câmera, o enquadramento, os olhares e as ações. **As referências de elenco decidem rostos e roupas — nunca o desenho.** A página entra no vídeo só como guia de composição (`panel`), jamais como quadro ou identidade.

Contrato da adaptação:
1. Leia os painéis da esquerda para a direita e de cima para baixo (P01, P02…). Texto ilegível: não invente.
2. **Sem narrador**: as legendas de narração da HQ viram AÇÃO e IMAGEM, ou uma fala curta de um personagem. Os balões viram falas pt-BR naturais.
3. **Fiel no essencial**: os mesmos personagens (nome, aparência, figurino e época da HQ), os mesmos lugares, os mesmos acontecimentos-chave e o MESMO desfecho/moral. Pode reordenar, encurtar e cortar o que é morno.
4. **ABRA PELO CLÍMAX**: a Parte 1 começa com o momento mais forte da história INTEIRA (o confronto, a traição, a revelação, a frase que vira o jogo), em 3 a 8 s — e então corta seco para o começo da história, sem letreiro na imagem (o salto no tempo se entende pela cena seguinte ou por uma fala, ex.: "Tudo começou naquela festa"). O espectador fica para saber como se chegou ali.
5. **AMPLIE O CONFLITO**: a HQ antiga é morna para o público de hoje. Deixe o antagonista mais claro e ativo (humilha em público, manipula pelas costas, ameaça), dê ao protagonista golpes que ele sofre e uma virada em que ele reage, e deixe a tensão subir a cada parte. Pode criar falas e pequenos momentos NOVOS coerentes com os personagens, com os lugares da HQ e com a época — nunca personagens novos com fala, nunca um final diferente.
6. **2 OU 3 PARTES** de **60 a 180 s** cada (a história toda com 2 a 9 min): cada parte é um episódio que se assiste sozinho — começa com um gancho nos 3 primeiros segundos e termina num **suspense** (pergunta, ameaça, revelação pela metade, beijo interrompido); só a última parte fecha a história com a virada final. Marque a parte de cada cena (campo "part").
7. **Vertical 9:16**: rostos e mãos no centro do quadro, close e plano médio; plano a dois só com os dois juntos no centro; nada importante nas bordas laterais (o compilado horizontal mantém o vídeo em pé no centro).
8. Sem personagens, lugares ou eventos que não estejam na HQ além do que o item 5 permite (figurantes só desfocados ao fundo, quando o painel mostra).

### Ritmo e linguagem (medidos em dramas de referência com 0,2 a 5 milhões de views)

- **Planos**: mediana de **2 a 4 s** (dramas com IA de melhor desempenho: 1,8 s, 2,0 s e 3,9 s). Insert/detalhe de **1 a 1,5 s**; plano de situação de **3 a 6 s**; **nenhum plano acima de 6 s**. Cerca de 15 a 25 planos por minuto.
- **Gramática**: plano de situação curto → **plano/contraplano** em close ou plano médio, **um plano por fala**; quem fala pode dividir o quadro com quem escuta (plano a dois, por cima do ombro, os dois de perfil frente a frente) — **só quem fala sozinho em quadro APENAS no telefonema** (regra abaixo); reação do outro personagem num novo plano; plano por cima do ombro e plano a dois de vez em quando; insert do objeto da trama (dinheiro, carteira, anel, carta, relógio).
- **Telefonema** (telefone fixo de fio, celular, interfone): cada interlocutor está no SEU lugar. Faça **um plano para cada um**, só quem fala em quadro, com o fone no ouvido, cortando de um lugar para o outro; os dois **nunca** aparecem no mesmo plano nem na mesma sala, e sem tela dividida. Na ação em inglês, escreva o telefone ("holding the corded telephone handset") e o lugar de cada um.
- **Hook**: a cena 1 abre nos **3 primeiros segundos** com um detalhe visual de conflito que funciona sem som (mão, objeto, porta, olhar de choque) e logo a fala mais forte. Nada de apresentação.
- **Fala**: falas de **5 a 12 palavras**, frases curtas e naturais; **cerca de 20 palavras a cada 10 s** (nunca mais de 27); fala em ~60 % do tempo, pausas de ~0,5 s entre falas; nem todo plano tem fala (reação, insert).
- **Escalada**: três golpes no protagonista nos primeiros 30 s; um pico emocional a cada 15 a 30 s; vilão claro.
- **Fim de cada parte**: os últimos 5 s terminam numa **pergunta em uma frase** (reconhecimento, revelação, inversão de poder, confissão) — nunca numa cena resolvida. Só a última parte resolve, com o desfecho da HQ.
- **Visual**: fotorrealismo cinematográfico, profundidade de campo curta, contraste quente/frio, figurino e cores sempre iguais; sem texto, letreiro ou balão na imagem; legenda só se o projeto pedir (padrão: sem legenda).

### Elenco, referências e clones

- A bíblia fixa para cada personagem: **idade → compleição → pele → rosto → olhos → cabelo (cor, comprimento, penteado) → ROUPA COM CORES → marcas**, e a voz (idade, tom, timbre, ritmo). Cenários e objetos importantes também entram na bíblia.
- O app gera para cada item uma **referência única** (personagem: UMA figura de frente, corpo inteiro; cenário: plano geral sem pessoas; objeto: o objeto sozinho) e grava na biblioteca como capa do item. Folhas de várias vistas só servem de identidade para gerar essa referência — **nunca vão direto para o vídeo** (o ref2video clona o personagem).
- Em cada plano, diga **quantas pessoas estão em quadro**; **cada personagem aparece uma única vez** (sem duplicatas, gêmeos, reflexos ou cópias). Só quem aparece no plano recebe referência; nome citado só na fala não entra em quadro.

### Planos do MiniMax H3 (o app monta o prompt)

No plano de cenas, cada cena é UM clipe de **2 a 10 s** com 1 a 5 planos em `shots` (tempo, enquadramento, câmera, ação em INGLÊS com nomes em MAIÚSCULAS, posição e cor da roupa, quem fala, fala em pt-BR e identidade vocal em inglês na primeira fala). Preencha também `location`, `props`, `setting`, `soundscape` e `music: "N/A"`. O app transforma isso no prompt ref2v Full-Reference de uma linha (`[Shot N]`, `At MM:SS.mmm`, `(S1)`, `<d>[Portuguese] …</d>`, `overall_soundscape`, `non_diegetic_music`) e envia as referências como `<Picture N>`. Não escreva o prompt do modelo à mão.

## Etapa: script

Escreva o roteiro como **diálogo de cena**, dividido em partes: `# Parte 1`, `# Parte 2` (e `# Parte 3` se a história pedir). Dentro de cada parte, `## P01 (001.jpg - painel 1)` + uma linha por fala `NOME: fala` + `(ação)` curta quando necessário. A Parte 1 começa pelo **clímax** (o momento mais forte da história inteira) e depois volta ao começo. Cada parte termina num suspense; só a última resolve. Amplie o conflito (contrato, item 5). Falas de 5–12 palavras; ~20 palavras por 10 s; cada parte com 60 a 180 s de fala e ação.

## Etapa: bible

Crie em `assets/assets.md` a seção `## Personagens fixos` com uma linha por personagem `- **NOME**: <idade> years old, <compleição>, <pele>, <rosto>, <olhos>, <cabelo>, <ROUPA COM CORES da HQ>, <marcas>` em INGLÊS (copie figurino e cores da HQ; época da HQ), e `## Vozes` com `- **NOME**: <voz em pt-BR>`. Só personagens que aparecem nos painéis.

## Etapa: sets

Em `assets/sets.md`: `## Cenários` (lugares que se repetem: escritório, apartamento, clube, carro…) e `## Objetos` (só os importantes para a trama: carta, jornal, telefone…), cada um com descrição visual em INGLÊS (época, materiais, cores, luz).

## Etapa: scene_plan

Uma cena por momento do roteiro (1 a 3 cenas por painel), cada uma um clipe de 2 a 10 s com `shots`, na ordem do ROTEIRO (o clímax da abertura vem primeiro). Em cada cena: `part` = número da parte (1, 2 ou 3, igual ao roteiro), `panel` = arquivo da página (ex.: "003.jpg") e `panelNote` = qual painel; cenas novas do item 5 usam o painel mais parecido (mesmo lugar e personagens). Enquadre para **9:16**: rostos no centro, close e plano médio. A última cena de cada parte (menos a última parte) é o suspense; a primeira cena de cada parte é um gancho.

## Etapa: video

O app monta o prompt ref2v e envia as referências (elenco em quadro, cenário, objetos, página). Nada a escrever à mão.

## Etapa: subtitles

Só se o projeto tiver legendas ligadas: grande, no máximo 2 linhas, na zona segura, com a fala exata. Padrão: sem legenda.

## Etapa: edit

Corte seco entre clipes; música emocional a 2% do volume, bem abaixo das falas, reagindo à intensidade das cenas (silêncio no golpe); legenda só se o projeto pedir; -14 LUFS. O app corta o vídeo nas partes marcadas (`out/partes/parte-N.mp4`, com "PARTE N" no começo e "CONTINUA NA PARTE N+1" no fim) e grava o compilado horizontal `out/partes/compilado-youtube.mp4` com os capítulos em `capitulos-youtube.txt`.

## Etapa: review

Reprove: Parte 1 sem o clímax nos 3 primeiros segundos; parte fora de 60–180 s; parte (menos a última) que termina resolvida; final diferente da HQ; personagem novo com fala; plano acima de 6 s; duas falas no mesmo plano; personagem clonado/duplicado; rosto, idade ou cor de roupa diferentes entre cenas; rosto cortado ou fora do centro no 9:16; fala trocada de idioma; texto na imagem.

## Etapa: metadata

Um título por parte, com o conflito e curiosidade e "(Parte N)" no fim, e um título para o compilado do YouTube (história completa); descrição com o gancho nas duas primeiras linhas; hashtags do gênero para TikTok/Reels; no compilado, cole os capítulos de `capitulos-youtube.txt`; aviso de conteúdo gerado por IA.

## Etapa: thumbnail

Close de tensão do próprio vídeo (dois rostos em conflito), 3 a 5 palavras grandes em pt-BR, cores fortes, sem texto da HQ.
