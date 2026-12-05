# Especificação — Skill "Drama UE 5.9" (MetaHuman + Sequencer + animação por IA)

**Projeto:** Dark Automate / FilmForge · **Versão do documento:** 1.0 (05/12/2026) · **Status:** especificação para implementação futura

**Arquivos relacionados:** `SKILL.md` (skill do app), `ROTA.md` (documentação da rota), `drama-ue59-metahuman.route.json` (rascunho da rota).

## 1. Objetivo

Produzir **dramas falados em pt-BR com atores 3D** (MetaHumans) encenados no **Unreal Engine 5.9**, a partir do mesmo fluxo de texto que o app já usa nas histórias (roteiro → bíblia → decupagem). Em vez de gerar vídeo por difusão (MiniMax H3), o app **encena**: posiciona atores e câmeras numa Level Sequence, anima rosto e corpo com as ferramentas de IA do Unreal e renderiza no Movie Render Queue.

**Ganhos sobre o vídeo por difusão:** identidade, figurino e cenário idênticos em todos os planos e episódios; nenhum clone; câmera, lente e eixo exatos; reaproveitamento de atores e cenários; correção pontual (só o plano errado é refeito); custo previsível (sem sorteio de semente).

**Fora do escopo (v1):** criação de cenários do zero, simulação de tecido/cabelo complexa, cenas de luta coreografadas, multidões (Collections fica para v2).

## 2. Recursos do Unreal usados

| Recurso | Versão | Status | Uso na skill |
|---|---|---|---|
| **AnimGenOffline** (geração de animação dentro do Sequencer) | 5.9 Preview | Experimental | Corpo de cada ator por plano |
| **NVIDIA Kimodo** (texto + trajetória por spline + poses-chave → animação; retarget para humanoide; salva Animation Sequence) | 5.9 Preview | Experimental | Gerador do AnimGenOffline |
| **MetaHuman Animator — áudio → rosto** (lip sync, parte superior do rosto, emoção detectada do áudio, piscadas) | 5.6+ (emoção automática e piscadas na 5.8) | Estável | Rosto de cada fala |
| **MetaHuman Creator por Python/Blueprint** (edição e montagem em lote) | 5.7+ | Estável | Criar/atualizar o elenco 3D |
| **Mesh to MetaHuman com corpo** | 5.8 | Estável | Converter personagem humano existente em MetaHuman |
| **Animação mista no Sequencer, retarget (Rig Mapper)** | 5.8 | Experimental/estável | Combinar camadas (corpo + gesto) |
| **Unreal MCP** (abre com o editor; ferramentas de render, áudio, níveis, testes) | 5.9 Preview | Experimental | Canal de comando do app → editor |
| **Unreal Assistant** (pode rodar agente externo: Claude Code, Codex) | 5.7+ | Experimental | Opcional: depuração assistida |
| **Unreal Canvas** (imagens, vídeo e malhas 3D por IA) | 5.9 Preview | Experimental | v2: objetos de cena e cenários auxiliares |
| **Movie Render Queue por linha de comando + executor Python** | 5.x | Estável | Render sem janela |

> Itens **experimentais** podem mudar de nome/API. O app isola cada um num adaptador (§6) e oferece **modo degradado** (UE 5.8: corpo pela biblioteca de animações).

## 3. Arquitetura

```
┌──────────── App (Dark Automate) ────────────┐        ┌────────────── Unreal Engine 5.9 ──────────────┐
│ harness/LLM: roteiro, bíblia, sets,          │        │ Unreal MCP / Python Remote Execution           │
│   decupagem, ue-spec.json, revisão           │  JSON  │  ensure-cast   → MetaHuman Creator (Python)    │
│ vozes: OmniVoice / Wan2GP (voz de referência)│ ─────→ │  build-sequence→ Level Sequence, CineCameras   │
│ executor "unreal" (novo)                     │ ←───── │  animate-face  → MetaHuman Animator (áudio)    │
│ legendas, música, montagem, revisão, thumb   │ result │  animate-body  → AnimGenOffline + Kimodo       │
│ Biblioteca: atores 3D, vozes, cenários       │  .json │  render        → Movie Render Queue (CLI)      │
└──────────────────────────────────────────────┘        └────────────────────────────────────────────────┘
```

Princípio: **a LLM nunca escreve código Unreal.** Ela escreve dados (`ue-spec.json`) validados por schema; o app traduz dados em operações conhecidas.

## 4. Fluxo por etapa

Ver `ROTA.md` (17 etapas). Resumo: `script → bible → sets → ue_cast → scene_plan → voices → ue_spec → ue_build → (ue_face ∥ ue_body) → ue_render → subtitles → music → edit → review (→ ue_fixes) → metadata → thumbnail`.

## 5. Schema `ue-spec@1`

Um arquivo por projeto (`ue-spec.json`), com uma entrada por cena. Todos os nomes de assets/marcas precisam existir na bíblia/biblioteca (o app valida antes de enviar ao Unreal).

```json
{
  "schema": "ue-spec@1",
  "fps": 24,
  "cast": [
    { "name": "HELENA", "metahuman": "/Game/MetaHumans/Helena65/BP_Helena65", "libraryId": "helena-2", "height_cm": 162 },
    { "name": "JOAO",   "metahuman": "/Game/MetaHumans/Joao22/BP_Joao22",     "libraryId": "joao",     "height_cm": 178 }
  ],
  "scenes": [
    {
      "id": "s07",
      "map": "/Game/Sets/FarmYard/FarmYard_Dusk",
      "lighting": "golden_hour",
      "durationSec": 8.5,
      "axis": { "between": ["HELENA", "JOAO"], "side": "left" },
      "start": { "HELENA": "mark_gate", "JOAO": "mark_truck" },
      "shots": [
        {
          "n": 1, "t": 0.0, "dur": 2.5,
          "framing": "medium", "lens_mm": 50,
          "camera": { "target": "HELENA", "height": "eye", "side": "axis", "move": "push_in", "amount": 0.15 },
          "inFrame": ["HELENA"],
          "actors": {
            "HELENA": {
              "action": "opens the brown leather wallet with both hands and looks inside, surprised",
              "path": null, "keyPoses": [{ "t": 2.0, "pose": "hands_at_chest" }],
              "lookAt": "wallet", "emotion": "surprised"
            }
          },
          "line": { "speaker": "HELENA", "audio": "scenes/s07/audio/line-1.wav", "text": "Meu Deus, estão todas as notas aqui?" }
        },
        {
          "n": 2, "t": 2.5, "dur": 3.0,
          "framing": "close", "lens_mm": 85,
          "camera": { "target": "JOAO", "height": "eye", "side": "reverse", "move": "static" },
          "inFrame": ["JOAO"],
          "actors": { "JOAO": { "action": "takes off his straw hat and holds it against his chest", "lookAt": "HELENA", "emotion": "sincere" } },
          "line": { "speaker": "JOAO", "audio": "scenes/s07/audio/line-2.wav", "text": "Dinheiro sem dono tem suor de outra pessoa, dona." }
        }
      ]
    }
  ]
}
```

| Campo | Obrigatório | Regra |
|---|---|---|
| `cast[].metahuman` | sim | Caminho do Blueprint do MetaHuman no projeto (gravado na Biblioteca pelo `ue_cast`). |
| `scenes[].map` | sim | Mapa da biblioteca de cenários do app. |
| `axis` | quando há 2+ atores conversando | Define o lado do eixo de 180°; `side: "reverse"` no contraplano. |
| `start` | sim | Marca inicial de cada ator presente na cena. |
| `shots[].framing` / `lens_mm` | sim | Tabela §7.1 (o app corrige lente fora da faixa). |
| `shots[].camera.move` | sim | `static`, `push_in`, `pull_out`, `pan`, `tilt`, `dolly_left/right`, `orbit`, `handheld`. |
| `actors.<NOME>.action` | sim (pode ser `"idle"`) | Texto curto, físico, em inglês — entrada do Kimodo. |
| `actors.<NOME>.path` | não | `{ "from": "mark_A", "to": "mark_B" }` → spline da trajetória. |
| `actors.<NOME>.keyPoses` | não | Poses nomeadas da biblioteca em tempos do plano (restrições do Kimodo). |
| `lookAt` | sim | Nome de ator, objeto, marca ou `"camera"` (evitar). |
| `line.audio` | quando há fala | WAV gerado pela etapa `voices`. |

## 6. Executor `unreal` — contrato

Entrada (do app): `{ op, projectDir, uproject, sceneId?, specPath, params }`. Saída (gravada pelo script no Unreal): `ue-out/<cena>/result.json` = `{ ok, op, created: [...], warnings: [...], frames?: [...] }`.

| Operação | O que faz no Unreal | Falha → |
|---|---|---|
| `ensure-cast` | Para cada personagem: abre o MetaHuman da Biblioteca ou cria pelo MetaHuman Creator (Python) a partir do preset da bíblia; grava caminho do asset + render de rosto (capa) + altura na Biblioteca. | etapa falha (sem elenco não há cena) |
| `build-sequence` | Cria/atualiza a Level Sequence da cena: spawnables dos MetaHumans nas marcas, objetos, uma CineCameraActor por plano (lente, foco no alvo, posição pelo eixo e enquadramento), Camera Cut Track com os tempos, trilha de áudio com as falas. | refaz 1 vez; depois falha a cena |
| `animate-face` | Para cada fala: MetaHuman Animator com entrada de áudio (SoundWave) → trilhas do Facial Rig no Sequencer; emoção `auto` ou a do plano; piscadas procedurais. | cena segue sem lip sync + aviso |
| `animate-body` | Para cada ator/plano: AnimGenOffline com gerador Kimodo — texto da ação, spline da trajetória (`path`), poses-chave; resultado salvo como Animation Sequence e colocado na trilha do ator; blend entre planos. **Interface exata do plugin a confirmar na 5.9** (experimental). | `animate-body-library` |
| `animate-body-library` | Mapeia a ação para clipes da biblioteca de animações do projeto (idle, gestos, andar até a marca, apontar, cruzar braços, virar, sentar/levantar). | `idle` + aviso |
| `render` | Movie Render Queue sem janela com a config salva (`preset`), por cena; exporta MP4 (ou EXR + encode pelo ffmpeg do app); grava 3 quadros por plano em `ue-out/<cena>/frames`. | refaz 1 vez |

Forma de render por linha de comando (documentada pela Epic; conferir argumentos na 5.9):

```
UnrealEditor-Cmd.exe "<Projeto>.uproject" <Mapa> -game -LevelSequence="/Game/FilmForge/<proj>/<cena>"
  -MoviePipelineConfig="/Game/FilmForge/MRQ/drama-hq" -windowed -resx=1920 -resy=1080 -log
```

Canal de comando: **Unreal MCP** (preferido na 5.9, já abre com o editor) ou **Python Remote Execution** (`unreal` module) com o editor aberto; sem editor, `UnrealEditor-Cmd -ExecutePythonScript`.

## 7. Mapeamentos

### 7.1 Enquadramento → lente e distância (sensor S35)

| Enquadramento | Lente | Distância ao alvo | Altura |
|---|---|---|---|
| insert / detalhe | 85–100 mm | 0,4–0,8 m do objeto | do objeto |
| close (rosto) | 85 mm | 1,0–1,4 m | olhos |
| plano médio (cintura) | 50 mm | 1,8–2,5 m | olhos |
| americano (joelho) | 35–50 mm | 2,5–3,5 m | olhos |
| plano a dois | 35 mm | 3–4 m | olhos |
| plano geral / situação | 24–35 mm | 6–15 m | olhos ou alta |
| por cima do ombro | 50–85 mm | 1,2–2 m atrás do ombro | olhos do ator de costas |

### 7.2 Movimento de câmera

`push_in` / `pull_out`: dolly de 10–20 % da distância no plano; `pan`/`tilt`: até 15°; `orbit`: até 20° mantendo o eixo; `handheld`: ruído leve de câmera (Camera Shake suave). Foco sempre no olho do alvo (focus tracking).

### 7.3 Emoção

`emotion` do plano (neutral, happy, sad, angry, surprised, afraid, disgusted, sincere, contemptuous) → reforço da emoção detectada pelo MetaHuman Animator e postura do corpo no texto da ação.

## 8. Biblioteca do app (extensões)

- **Personagem**: além de aparência, folha, retrato/capa e **voz de referência** (já existe), ganha `metahuman: { asset, preset, height_cm }`. A capa passa a ser o render do rosto do MetaHuman.
- **Cenário**: `map`, hora/luz, **marcações** (nome, posição, orientação) e foto de capa (render do mapa).
- **Animações**: catálogo dos clipes do projeto Unreal (para o modo degradado e poses-chave).
- Itens homônimos de outro projeto não são reaproveitados se a aparência for diferente (regra já existente).

## 9. Revisão e correção

A revisão recebe 3 quadros por plano + o vídeo e verifica: lente/enquadramento pedido, lado do eixo, ator na marca, olhar, pés sem deslizar, interpenetração, lip sync (atraso > 2 quadros reprova), ação compatível com o texto, continuidade de figurino/luz. Saída: `ue_fixes` por plano → o app altera a `ue-spec.json` e refaz só os planos afetados (máx. 2 rodadas).

## 10. Personagens não humanos

Kimodo faz retarget para **esqueletos humanoides** — personagens como Lizard-Man e Cat-Girl funcionam no corpo se tiverem esqueleto humanoide com rig. O **rosto pelo áudio é exclusivo do rig facial MetaHuman**: para não humanos, opções (v2): rig facial próprio + lip sync por plugin de terceiros, ou máscara/capacete sem boca animada. Mesh to MetaHuman só converte malhas humanas.

## 11. Riscos e limitações

| Risco | Mitigação |
|---|---|
| AnimGenOffline/Kimodo são experimentais (API pode mudar) | Adaptador `animate-body` isolado + modo degradado (biblioteca) |
| Animação de ação intensa (luta, corrida) fraca | v1 foca em diálogo e gesto; ação vira insert/corte |
| Cenários precisam existir | Biblioteca de mapas (Fab/Quixel) com marcações; v2: Unreal Canvas para objetos |
| Render lento | Render por cena em fila; preview rápido (MRQ baixo) antes do final |
| Lip sync com TTS fraco | Voz de referência + WAV limpo por fala (sem música) |
| GPU/VRAM | Fila única de GPU (o app já serializa ComfyUI/Wan2GP); render fora do horário |

## 12. Plano de implementação

1. **Fundação**: configurações do Unreal no app (caminho do editor e do `.uproject`); executor `unreal` com canal Unreal MCP/Python; operação de teste "abrir mapa e tirar um quadro".
2. **MVP de diálogo** (1 cenário, 2 MetaHumans, 1 cena de 10–20 s): `ue_spec` + `build-sequence` + `animate-face` + `render`; corpo `idle`.
3. **Corpo por IA**: `animate-body` com Kimodo (texto + trajetória + poses-chave); modo degradado pela biblioteca.
4. **Revisão e `ue_fixes`**: quadros por plano, correção pontual.
5. **Biblioteca**: atores 3D, cenários com marcações, catálogo de animações; capas.
6. **Skill completa**: rota `drama-ue59-metahuman` + `SKILL.md` instaladas; documentação e README.

## 13. Critérios de aceite (MVP)

- Uma cena de diálogo de 10–20 s gerada **só pelo app** (MCP/CLI), sem passo manual no editor.
- Planos e cortes nos tempos do plano de cenas (±1 quadro); eixo respeitado.
- Lip sync em pt-BR sem atraso perceptível; emoção coerente.
- Mesmo ator idêntico em todos os planos; nenhuma pessoa extra.
- Vídeo final com legendas, revisão com nota ≥ 8.

## 14. Fontes (consultadas em 05/12/2026)

- Unreal Engine 5.9 Preview Release Notes — dev.epicgames.com/documentation/unreal-engine/unreal-engine-5-9-preview-release-notes
- Unreal Engine (X) — AnimGenOffline + Kimodo na 5.9 Preview 2 — x.com/UnrealEngine/status/2123431363403829356
- NVIDIA Developer — What's New for Game Developers: AI Animation — developer.nvidia.com/blog/whats-new-for-game-developers-ai-animation-and-rtx-tools-2/
- Unreal 5.9 — AnimGenOffline — Kimodo — loopscreativestudio.com/labs/unreal-5-9-animgenoffline-kimodo/
- Unreal Engine 5.8 is now available — unrealengine.com/news/unreal-engine-5-8-is-now-available
- MetaHuman 5.8 Release Notes — dev.epicgames.com/documentation/metahuman/metahuman-5-8-release-notes-in-unreal-engine
- MetaHuman — Audio Driven Animation — dev.epicgames.com/documentation/metahuman/audio-driven-animation
- Unreal Engine 5.7 Released — forums.unrealengine.com/t/unreal-engine-5-7-released/2673913
- Run external AI agents in the Unreal Assistant panel — dev.epicgames.com/documentation/unreal-engine/run-external-ai-agents-in-the-unreal-assistant-panel-in-unreal-engine
- Command line rendering with Movie Render Queue — dev.epicgames.com/documentation/unreal-engine/using-command-line-rendering-with-move-render-queue-in-unreal-engine
