---
name: Storyboard para Vídeo — MiniMax H3 Taomate (quadros como guia + folhas de personagem)
description: "Transforma um storyboard desenhado (quadros com anotações de câmera, fala e ação) e as folhas de personagem do usuário em vídeo realista falado: cenas de 2 a 10 s com vários planos, referências únicas na biblioteca (sem clones), o quadro do storyboard só como guia de composição e a fala gerada no clipe pelo MiniMax H3 Taomate."
appearance: custom
routeId: storyboard-para-video
aspect: "16:9"
durationSec: 30
language: pt-BR
presentation: generated
mediaSources: [user_media]
mixSources: [ai]
scriptEnding: next
multiVoice: true
musicVideo: false
freeform: false
reviewCriteria: "Ordem dos quadros respeitada; anotações de câmera (zoom, travelling, costas, close) e falas do storyboard cumpridas; personagens iguais às folhas do usuário (cores, armadura, acessórios); nenhum clone/duplicata; planos de 1 a 6 s; hook nos 3 primeiros segundos; fala no idioma do projeto; sem texto na imagem."
outputStyle: |-
  ✏️ Storyboard desenhado → vídeo realista falado
  🧍 Folhas do usuário = identidade · quadro = só composição
  🎥 Câmera e falas das anotações · planos de 2–4 s
  🎬 MiniMax H3 Taomate (ComfyUI) · sem clones
---

## Global

Entrada: quadros do storyboard anexados (desenhos com anotações: nome do personagem, local, falas `NOME: "fala"`, câmera — zoom, travelling, costas, close) e, quando houver, **folhas de personagem** do usuário (imagens com várias vistas). Leia os quadros na ordem dos arquivos e, dentro de cada folha, da esquerda para a direita e de cima para baixo.

- As **anotações mandam**: local escrito (ex.: "deserto"), quem está de costas, o tipo de câmera ("camera travelling zoom") e as falas — traduza as falas para o idioma do projeto mantendo o sentido e o tom.
- As **folhas de personagem do usuário** definem rosto, pele/pelos, roupa, cores, armadura, cauda e acessórios: copie essas características literalmente na bíblia (em inglês). O desenho do storyboard é só composição.
- Criaturas citadas sem folha (ex.: "spider monster") ganham uma descrição na bíblia coerente com o mundo dos personagens.
- Pode acrescentar planos de reação e inserts curtos para dar ritmo, sem inventar eventos.

{{COMUM}}

## Etapa: script

Roteiro por quadro: `## Q01 (arquivo)` + ação curta + falas `NOME: fala` no idioma do projeto. Comece pelo quadro mais impactante como hook se fizer sentido (ex.: o monstro surgindo), depois o diálogo. Termine com um gancho.

## Etapa: bible

`## Personagens fixos` em INGLÊS, copiando as folhas do usuário (espécie, idade aparente, pelagem/escamas, olhos, roupa e armadura COM CORES, acessórios, cauda, arma) e `## Vozes` (pt-BR). Use os nomes exatamente como no storyboard (ex.: CAT-GIRL, LIZARD-MAN).

## Etapa: sets

`## Cenários` (ex.: deserto rochoso ao entardecer) e `## Objetos`/criaturas importantes, em INGLÊS.

## Etapa: scene_plan

Uma cena (2 a 10 s) por quadro ou grupo de quadros, com `shots`, `panel` = arquivo do quadro e `panelNote` = qual desenho da folha. Câmera anotada vira o `camera` do plano (travelling + zoom → "the camera tracks forward and pushes in"). Personagem de costas → plano por trás do ombro.

## Etapa: video

O app monta o prompt ref2v com as referências únicas do elenco, o cenário e o quadro do storyboard como guia. Nada a escrever à mão.

## Etapa: subtitles

Legenda grande com a fala exata, no idioma do projeto.

## Etapa: edit

Corte seco; som ambiente do clipe; música discreta só se combinar; -14 LUFS.

## Etapa: review

Reprove: personagem diferente da folha do usuário; clone/duplicata; câmera anotada ignorada; fala trocada; plano acima de 6 s; texto na imagem.

## Etapa: metadata

Título curto com o conflito; descrição com o gancho; aviso de IA.

## Etapa: thumbnail

Close do personagem mais marcante em tensão, 3 a 5 palavras grandes.
