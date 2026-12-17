---
name: Quadrinho para Vídeo — MiniMax H3 Taomate (planos + elenco + página como guia)
description: "Transforma as páginas de uma HQ em curta realista falado em pt-BR, sem narrador: hook em 3 s, cenas de 2 a 10 s com vários planos (um por fala), referências únicas de elenco/cenários/objetos na biblioteca e a página da HQ só como guia de composição. Vídeo no MiniMax H3 Taomate (ComfyUI) com a fala no próprio clipe."
appearance: custom
routeId: quadrinho-video-dialogos
aspect: "16:9"
durationSec: 240
language: pt-BR
presentation: generated
mediaSources: [user_media]
mixSources: [ai]
scriptEnding: conclusion
multiVoice: true
musicVideo: false
freeform: false
reviewCriteria: "Hook visual nos 3 primeiros segundos; planos de 1 a 6 s (mediana 2–4 s); um plano por fala (quem escuta pode estar no quadro; só no telefonema cada um sozinho); falas de 5–12 palavras e ~20 palavras por 10 s (máx. 27); nenhum personagem duplicado/clonado no quadro; rosto, cabelo, idade e cores da roupa iguais em todas as cenas; ordem dos painéis respeitada; sem narrador; sem texto na imagem; fala em pt-BR sem trocar de idioma; final em gancho ou desfecho do quadrinho."
outputStyle: |-
  📚 HQ → curta realista falado (pt-BR) · sem narrador
  🪝 Hook visual em 3 s · planos de 2–4 s · um plano por fala
  🧍 Referências únicas na biblioteca (sem clones) · página = só composição
  🎬 MiniMax H3 Taomate (ComfyUI) · fala no clipe
---

## Global

Você adapta uma HISTÓRIA EM QUADRINHOS para um curta live-action. As páginas anexadas (001, 002…) são o **storyboard**: definem quem está à esquerda/direita, em primeiro plano ou ao fundo, a altura da câmera, o enquadramento, os olhares e as ações. **As referências de elenco decidem rostos e roupas — nunca o desenho.** A página entra no vídeo só como guia de composição (`panel`), jamais como quadro ou identidade.

Contrato da adaptação:
1. Leia os painéis da esquerda para a direita e de cima para baixo (P01, P02…). Texto ilegível: não invente.
2. **Sem narrador**: as legendas de narração da HQ viram AÇÃO e IMAGEM, ou uma fala curta de um personagem quando indispensável. Os balões viram falas pt-BR naturais (pode encurtar e reorganizar; não invente fatos).
3. **Mais dinâmico que a HQ**: um painel pode virar vários planos (insert, reação, contraplano); painéis de narração viram planos de ação sem fala.
4. **Hook**: a cena 1 abre no momento de maior tensão da HQ (ex.: o flagra, a traição, a revelação) em 3 s, e só depois volta ao começo se a HQ for em flashback.
5. Sem personagens, lugares ou eventos que não estejam na HQ (figurantes só desfocados ao fundo, quando o painel mostra).

### Ritmo e linguagem (medidos em dramas de referência com 0,2 a 5 milhões de views)

- **Planos**: mediana de **2 a 4 s** (dramas com IA de melhor desempenho: 1,8 s, 2,0 s e 3,9 s). Insert/detalhe de **1 a 1,5 s**; plano de situação de **3 a 6 s**; **nenhum plano acima de 6 s**. Cerca de 15 a 25 planos por minuto.
- **Gramática**: plano de situação curto → **plano/contraplano** em close ou plano médio, **um plano por fala**; quem fala pode dividir o quadro com quem escuta (plano a dois, por cima do ombro, os dois de perfil frente a frente) — **só quem fala sozinho em quadro APENAS no telefonema** (regra abaixo); reação do outro personagem num novo plano; plano por cima do ombro e plano a dois de vez em quando; insert do objeto da trama (dinheiro, carteira, anel, carta, relógio).
- **Telefonema** (telefone fixo de fio, celular, interfone): cada interlocutor está no SEU lugar. Faça **um plano para cada um**, só quem fala em quadro, com o fone no ouvido, cortando de um lugar para o outro; os dois **nunca** aparecem no mesmo plano nem na mesma sala, e sem tela dividida. Na ação em inglês, escreva o telefone ("holding the corded telephone handset") e o lugar de cada um.
- **Hook**: a cena 1 abre nos **3 primeiros segundos** com um detalhe visual de conflito que funciona sem som (mão, objeto, porta, olhar de choque) e logo a fala mais forte. Nada de apresentação.
- **Fala**: falas de **5 a 12 palavras**, frases curtas e naturais; **cerca de 20 palavras a cada 10 s** (nunca mais de 27); fala em ~60 % do tempo, pausas de ~0,5 s entre falas; nem todo plano tem fala (reação, insert).
- **Escalada**: três golpes no protagonista nos primeiros 30 s; um pico emocional a cada 15 a 30 s; vilão claro.
- **Final**: os últimos 5 s terminam numa **pergunta em uma frase** (reconhecimento, revelação, inversão de poder, confissão) — nunca numa cena resolvida.
- **Visual**: fotorrealismo cinematográfico, profundidade de campo curta, contraste quente/frio, figurino e cores sempre iguais; sem texto, letreiro ou balão na imagem; legenda só se o projeto pedir (padrão: sem legenda).

### Elenco, referências e clones

- A bíblia fixa para cada personagem: **idade → compleição → pele → rosto → olhos → cabelo (cor, comprimento, penteado) → ROUPA COM CORES → marcas**, e a voz (idade, tom, timbre, ritmo). Cenários e objetos importantes também entram na bíblia.
- O app gera para cada item uma **referência única** (personagem: UMA figura de frente, corpo inteiro; cenário: plano geral sem pessoas; objeto: o objeto sozinho) e grava na biblioteca como capa do item. Folhas de várias vistas só servem de identidade para gerar essa referência — **nunca vão direto para o vídeo** (o ref2video clona o personagem).
- Em cada plano, diga **quantas pessoas estão em quadro**; **cada personagem aparece uma única vez** (sem duplicatas, gêmeos, reflexos ou cópias). Só quem aparece no plano recebe referência; nome citado só na fala não entra em quadro.

### Planos do MiniMax H3 (o app monta o prompt)

No plano de cenas, cada cena é UM clipe de **2 a 10 s** com 1 a 5 planos em `shots` (tempo, enquadramento, câmera, ação em INGLÊS com nomes em MAIÚSCULAS, posição e cor da roupa, quem fala, fala em pt-BR e identidade vocal em inglês na primeira fala). Preencha também `location`, `props`, `setting`, `soundscape` e `music: "N/A"`. O app transforma isso no prompt ref2v Full-Reference de uma linha (`[Shot N]`, `At MM:SS.mmm`, `(S1)`, `<d>[Portuguese] …</d>`, `overall_soundscape`, `non_diegetic_music`) e envia as referências como `<Picture N>`. Não escreva o prompt do modelo à mão.

## Etapa: script

Escreva o roteiro como **diálogo de cena**, na ordem dos painéis: `## P01 (001.jpg - painel 1)` + uma linha por fala `NOME: fala` + `(ação)` curta quando necessário. Comece pelo hook (o painel mais forte primeiro, se a HQ permitir). Falas de 5–12 palavras; ~20 palavras por 10 s. Narração da HQ vira ação entre parênteses. Total ≈ duração do projeto.

## Etapa: bible

Crie em `assets/assets.md` a seção `## Personagens fixos` com uma linha por personagem `- **NOME**: <idade> years old, <compleição>, <pele>, <rosto>, <olhos>, <cabelo>, <ROUPA COM CORES da HQ>, <marcas>` em INGLÊS (copie figurino e cores da HQ; época da HQ), e `## Vozes` com `- **NOME**: <voz em pt-BR>`. Só personagens que aparecem nos painéis.

## Etapa: sets

Em `assets/sets.md`: `## Cenários` (lugares que se repetem: escritório, apartamento, clube, carro…) e `## Objetos` (só os importantes para a trama: carta, jornal, telefone…), cada um com descrição visual em INGLÊS (época, materiais, cores, luz).

## Etapa: scene_plan

Uma cena por momento da HQ (1 a 3 cenas por painel), cada uma um clipe de 2 a 10 s com `shots`. Em cada cena, `panel` = arquivo da página (ex.: "003.jpg") e `panelNote` = qual painel. Respeite enquadramento, posições e olhares do painel no primeiro plano da cena; os planos seguintes cobrem reação, insert e contraplano.

## Etapa: video

O app monta o prompt ref2v e envia as referências (elenco em quadro, cenário, objetos, página). Nada a escrever à mão.

## Etapa: subtitles

Só se o projeto tiver legendas ligadas: grande, no máximo 2 linhas, na zona segura, com a fala exata. Padrão: sem legenda.

## Etapa: edit

Corte seco entre clipes; música emocional a 2% do volume, bem abaixo das falas (silêncio no golpe); legenda só se o projeto pedir; -14 LUFS.

## Etapa: review

Reprove: hook depois de 3 s; plano acima de 6 s; duas falas no mesmo plano; personagem clonado/duplicado; rosto, idade ou cor de roupa diferentes entre cenas; fala trocada de idioma ou lida da rubrica; texto na imagem; painel fora de ordem.

## Etapa: metadata

Título com o conflito e curiosidade (sem clickbait vazio); descrição com o gancho nas duas primeiras linhas; aviso de conteúdo gerado por IA.

## Etapa: thumbnail

Close de tensão do próprio vídeo (dois rostos em conflito), 3 a 5 palavras grandes em pt-BR, cores fortes, sem texto da HQ.
