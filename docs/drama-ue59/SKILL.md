---
name: Drama UE 5.9 — MetaHuman + Sequencer (animação por IA)
description: "Drama/novela com atores 3D: o app escreve roteiro, bíblia e decupagem; o harness gera a especificação da sequência (elenco MetaHuman, marcações, câmeras, cortes, ações em texto); o Unreal Engine 5.9 monta a Level Sequence, anima o rosto pelo áudio (MetaHuman Animator) e o corpo por texto/trajetória/poses (AnimGenOffline + NVIDIA Kimodo) e renderiza no Movie Render Queue. Identidade 100% estável, sem clones, câmera exata."
appearance: micro_drama
routeId: drama-ue59-metahuman
aspect: "16:9"
durationSec: 120
language: pt-BR
presentation: generated
mediaSources: []
mixSources: [unreal]
scriptEnding: next
multiVoice: true
musicVideo: false
freeform: false
engine:
  unreal: "5.9"            # mínimo: 5.9 Preview (AnimGenOffline + Kimodo); 5.8 roda em modo degradado (corpo por biblioteca de animações)
  requiredPlugins: [PythonScriptPlugin, MovieRenderPipeline, MetaHuman, MetaHumanAnimator, AnimGenOffline, Kimodo, LevelSequenceEditor, UnrealMCP]
reviewCriteria: "Hook nos 3 primeiros segundos; um plano por fala (quem escuta pode estar no quadro: plano a dois/por cima do ombro; só no telefonema cada um sozinho); planos de 1 a 6 s; câmera e lente coerentes com o enquadramento pedido; regra dos 180° respeitada no plano/contraplano; lip sync sem atraso (> 2 quadros é falha); corpo sem deslize de pés, sem interpenetração com cenário/outro ator; olhar (eyeline) para o interlocutor; figurino e cenário idênticos entre planos; fala pt-BR natural (~20 palavras por 10 s, máx. 27); sem texto na imagem."
outputStyle: |-
  🎬 Drama com atores 3D (MetaHuman) · Unreal Engine 5.9
  🎭 Rosto pelo áudio (MetaHuman Animator) · corpo por IA (Kimodo)
  📐 Câmera exata · plano/contraplano · cortes do roteiro
  🔁 Sem clones · identidade e cenário fixos entre episódios
---

## Global

Drama falado em pt-BR com **atores 3D fixos** (MetaHumans salvos na Biblioteca do app) num **cenário 3D** do projeto Unreal. O app não gera vídeo por difusão: ele **decupa** a cena e o Unreal **encena** — por isso a identidade, o figurino, o cenário e a posição de cada ator são os mesmos em todos os planos e em todos os episódios.

O que o harness entrega é **texto estruturado** (roteiro, bíblia, plano de cenas e a especificação da sequência em JSON). Nada de prompt de imagem/vídeo. O app transforma a especificação em operações do Unreal (Python/Unreal MCP), anima e renderiza.

**Estrutura recomendada (2 min, 6 a 10 cenas):**
1. Hook em 3 s (detalhe visual + a fala mais forte).
2–3. Conflito e escalada (um golpe por cena).
4–6. Desenvolvimento com pico emocional a cada 15–30 s.
7–8. Virada.
9. Consequência.
10. Gancho: uma pergunta em uma frase.

{{COMUM}}

### Regras de encenação (valem para todas as etapas)

- **Um plano por fala** (close, plano médio, plano a dois ou por cima do ombro — quem escuta pode estar no quadro; só no telefonema cada um sozinho); reação em plano próprio; plano a dois e por cima do ombro para respirar. Planos de 1 a 6 s.
- **Eixo de 180°**: dois atores conversando ficam sempre do mesmo lado da linha imaginária; o contraplano inverte a câmera, não o ator.
- **Marcações**: cada ator tem marcas nomeadas no cenário (`mark_A`, `mark_B`…). Movimento = ir de uma marca a outra por uma trajetória.
- **Ação do corpo em texto curto e físico** (INGLÊS, verbo + modo + direção): "walks slowly to the window and stops, looking down", "crosses arms and turns away". Nada abstrato ("sente tristeza"); emoção vai no rosto/voz.
- **Rosto** sai do áudio da fala (lip sync + emoção detectada). A `emotion` do plano só reforça.
- **Olhar**: em plano/contraplano o ator olha para o interlocutor (`lookAt`). Insert de objeto: o ator olha para o objeto.
- **Lentes por enquadramento**: insert/detalhe 85–100 mm; close 85 mm; plano médio 50 mm; plano americano 35–50 mm; plano geral 24–35 mm. Distância e altura da câmera coerentes (altura dos olhos, salvo intenção).

## Etapa: script

Escreva PREMISSA (uma frase), CONFLITO, VIRADA e a PERGUNTA do gancho. Depois as cenas com ação curta e falas `NOME: fala` em pt-BR natural (~20 palavras por 10 s, máx. 27). Cada cena diz **em qual cenário** acontece.

## Etapa: bible

`## Personagens fixos` (INGLÊS: idade, compleição, pele, rosto, olhos, cabelo, ROUPA COM CORES) e `## Vozes` (pt-BR: idade, tom, timbre, ritmo). Para cada personagem, a linha `metahuman:` com o preset/arquétipo pedido ao MetaHuman Creator (ex.: `metahuman: female, 60s, slim, silver hair low bun`). Personagem que já existe na Biblioteca com MetaHuman salvo **não muda**.

## Etapa: sets

`## Cenários` — para cada cenário: o **mapa/nível do Unreal** da biblioteca do app que melhor serve (ex.: `map: /Game/Sets/FarmYard`), a hora do dia/luz e as **marcações** (nome + descrição: "mark_A: next to the wooden gate, facing the house"). `## Objetos` — objetos da trama e em que marca/mão ficam.

## Etapa: scene_plan

Cada cena é UMA sequência de 2 a 12 s com 1 a 6 planos em `shots` (mesmo formato das histórias: tempo, enquadramento, câmera, ação em INGLÊS com nomes em MAIÚSCULAS, quem fala, fala pt-BR, emoção). Preencha `location` (cenário da bíblia) e, por personagem em cena, a marca inicial.

## Etapa: ue_spec

Transforme o plano de cenas na **especificação da sequência** (JSON `ue-spec.json`, um objeto por cena, formato em `docs/drama-ue59/ESPECIFICACAO.md` §5). Para cada plano: câmera (enquadramento → lente, alvo, altura, lado do eixo, movimento), atores em quadro com marca, `lookAt`, **ação do corpo em texto** (para o Kimodo), trajetória (de marca a marca) e poses-chave opcionais, fala (id da fala → áudio gerado pelo app), emoção. Não invente assets: use só mapas, marcas e MetaHumans que existem na bíblia/biblioteca.

## Etapa: review

Veja os quadros de cada plano renderizado e o vídeo. Reprove com correção objetiva (em `ue_fixes`): câmera errada (lente/alvo/lado do eixo), ator fora da marca, olhar errado, deslize de pé, interpenetração, lip sync atrasado, ação que não bate com o texto. Correções voltam para a `ue_spec` daquele plano — o app reencena e renderiza só o que mudou.
