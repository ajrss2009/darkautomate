# Rota `drama-ue59-metahuman` — Drama UE 5.9 (MetaHuman + Sequencer)

> **Status: especificação (ainda não implementada).** Este documento descreve a rota para a implementação futura no app (Dark Automate / FilmForge). Arquivo da rota: [`drama-ue59-metahuman.route.json`](drama-ue59-metahuman.route.json). Skill: [`SKILL.md`](SKILL.md). Especificação técnica completa: [`ESPECIFICACAO.md`](ESPECIFICACAO.md) / PDF.

## Visão geral

```
script → bible → sets ─┬─→ ue_cast ─────────────┐
                        └─→ scene_plan ─→ voices ┤
                                       └→ ue_spec ┴→ ue_build ─┬→ ue_face ─┐
                                                               └→ ue_body ─┴→ ue_render → subtitles → edit → review → metadata
                                                                                            music ──┘          ↑   └→ thumbnail
                                                                                                    ue_fixes ──┘ (até 2 rodadas)
```

Texto (harness/LLM) → dados (`ue-spec.json`) → Unreal (Python / Unreal MCP) → render (Movie Render Queue) → o app finaliza (legendas, música, montagem, revisão).

## Requisitos

| Item | Mínimo | Observação |
|---|---|---|
| Unreal Engine | **5.9 Preview** | AnimGenOffline + NVIDIA Kimodo (corpo por IA) são experimentais da 5.9. Na **5.8** a rota roda em **modo degradado**: corpo pela biblioteca de animações (`animate-body-library`). |
| Plugins | Python Editor Script, Movie Render Pipeline, MetaHuman (Creator + Animator), AnimGenOffline, Kimodo, Unreal MCP | O Unreal MCP abre junto com o editor na 5.9. |
| Projeto Unreal | `.uproject` do app (configurado em Configurações → Unreal) | Contém os mapas de cenário (`/Game/Sets/...`), a biblioteca de animações e os MetaHumans. |
| GPU | RTX com VRAM para MetaHuman + render | Kimodo roda local; o render de qualidade leva minutos por plano. |
| Voz | ComfyUI OmniVoice (clonagem) ou Wan2GP TTS | Voz de referência da Biblioteca tem prioridade (como nas histórias H3). |

## Novo tipo de binding: `unreal`

```json
{ "type": "unreal", "tool": "ensure-cast | build-sequence | animate-face | animate-body | animate-body-library | render",
  "project": "<opcional: .uproject; padrão = Configurações>", "editor": "<opcional: UnrealEditor-Cmd.exe>" }
```

O executor `unreal` do app:
1. Garante o editor aberto (sem janela, `UnrealEditor-Cmd.exe <uproject> -ExecutePythonScript=...` ou editor já aberto com Unreal MCP).
2. Envia a operação como **script Python** gerado pelo app (Remote Execution / Unreal MCP), passando o caminho de `ue-spec.json` e da cena.
3. Lê o resultado (`ue-out/<cena>/result.json`) e registra no log da etapa.

## Etapas

| # | id | kind (novo?) | escopo | entrada | saída | executor |
|---|---|---|---|---|---|---|
| 1 | `script` | script | projeto | ideia | `script.md` | harness |
| 2 | `bible` | asset_design | projeto | roteiro | `assets/assets.md` (Personagens fixos + linha `metahuman:`; Vozes) | harness |
| 3 | `sets` | asset_design | projeto | roteiro + bíblia | `assets/sets.md` (Cenários com `map:`, luz e marcações; Objetos) | harness |
| 4 | `ue_cast` | **ue_assets** (novo) | projeto | bíblia, sets, Biblioteca | MetaHumans prontos no projeto Unreal e salvos na Biblioteca (capa = render do rosto) | unreal `ensure-cast` |
| 5 | `scene_plan` | scene_plan | projeto | roteiro, bíblia, sets | `scenes.json` com `shots` | harness |
| 6 | `voices` | narration | cena | falas dos `shots` | um WAV por fala (`scenes/<id>/audio/line-<n>.wav`) | OmniVoice / Wan2GP |
| 7 | `ue_spec` | **ue_spec** (novo) | projeto | plano de cenas, elenco 3D, marcas | `ue-spec.json` (schema `ue-spec@1`) | harness |
| 8 | `ue_build` | **ue_sequence** (novo) | cena | `ue-spec.json`, WAVs | Level Sequence `/Game/FilmForge/<projeto>/<cena>` com atores, câmeras, Camera Cuts e áudio | unreal `build-sequence` |
| 9 | `ue_face` | **ue_animation** (novo) | cena | sequência + áudio | trilhas faciais (MetaHuman Animator, áudio → rosto, emoção automática, piscadas) | unreal `animate-face` |
| 10 | `ue_body` | **ue_animation** (novo) | cena | sequência + ações em texto, trajetórias, poses | Animation Sequences por plano (AnimGenOffline + Kimodo) na trilha de cada ator | unreal `animate-body` → `animate-body-library` |
| 11 | `ue_render` | video | cena | sequência animada | `scenes/<id>/clips/clip.mp4` | unreal `render` (Movie Render Queue em linha de comando) |
| 12 | `subtitles` | subtitles | projeto | falas + tempos | legendas gravadas | builtin |
| 13 | `music` | music (opcional) | projeto | clima | trilha | Wan2GP / código |
| 14 | `edit` | edit | projeto | clipes, legendas, trilha | `out/final.mp4` | builtin assemble |
| 15 | `review` | review | projeto | quadros + vídeo | `review.json` + `ue_fixes` (por plano) | harness |
| 16 | `metadata` | metadata | projeto | vídeo | título, descrição, tags | harness |
| 17 | `thumbnail` | thumbnail | projeto | vídeo | quadro real + texto | builtin |

### Parâmetros principais

- `ue_cast.params`: `createMissing` (cria MetaHuman pelo preset da bíblia quando não existe na Biblioteca), `saveToLibrary`.
- `voices.params`: `perLine` (um áudio por fala — necessário para o rosto e para o corte), `voiceRefs` (usa o arquivo de voz da Biblioteca).
- `ue_build.params`: `fps` (24), `resolution`.
- `ue_face.params`: `mode` (`offline` | `realtime`), `emotion` (`auto` = detectada do áudio; ou a `emotion` do plano).
- `ue_body.params`: `generator` (`kimodo`), `fallback` (`anim-library`).
- `ue_render.params`: `preset` (config do MRQ salva no projeto Unreal), `antiAliasingSamples`, `motionBlur`, `format`.
- `review.params`: `emitUeFixes`, `maxFixRounds` (2).

### Laço de correção

A revisão devolve `ue_fixes` por plano (ex.: `{ "scene": "s03", "shot": 2, "fix": "camera on wrong side of the 180° axis" }`). O app aplica na `ue-spec.json`, refaz só `ue_build → ue_face/ue_body → ue_render` dos planos afetados e remonta. Máximo de 2 rodadas.

### Modo degradado (UE 5.8)

`ue_body` usa `animate-body-library`: a ação em texto é mapeada (pelo harness) para animações da biblioteca do projeto Unreal (`idle`, `talk_gesture`, `walk_to`, `point`, `cross_arms`, `turn_away`, `sit`, `stand_up`…), com Motion Matching/blend para trajetórias. Rosto continua pelo MetaHuman Animator (áudio).

## Arquivos produzidos por projeto

```
<projeto>/
  script.md  assets/assets.md  assets/sets.md  scenes.json
  ue-spec.json                      # especificação da sequência (fonte da verdade da encenação)
  scenes/<id>/audio/line-<n>.wav    # falas
  scenes/<id>/clips/clip.mp4        # render da cena
  ue-out/<id>/result.json           # o que o Unreal fez (assets criados, avisos)
  ue-out/<id>/frames/*.png          # quadros para a revisão
  out/final.mp4  review.json
```

## Fontes consultadas (dez/2026)

- Unreal Engine 5.9 Preview Release Notes — AnimGenOffline, Kimodo, Unreal MCP, Unreal Assistant, Unreal Canvas.
- MetaHuman 5.8 Release Notes — animação pelo áudio com emoção automática e piscadas; captura de corpo com uma câmera; Mesh to MetaHuman com corpo; Collections.
- MetaHuman — Audio Driven Animation; Unreal Engine 5.7 — automação do MetaHuman Creator por Python/Blueprint.
- Movie Render Queue — renderização por linha de comando e executores Python.
