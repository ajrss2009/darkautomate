import type { Route, Skill } from '../shared/types';
import { PORTABLE_SKILLS } from './portable-builtin';

/* Skills e rotas padrão (embutidas): remix de vídeo, clonar vídeo (Viggle/H3) e pasta de clipes -> vídeo final. */
export const NS_SKILLS = [
  {
    "id": "remix-video-referencia",
    "name": "Remix de vídeo — 3 modos (mesmas falas · falas novas · nova história no molde) · MiniMax H3",
    "description": "Recebe um vídeo (vídeo de referência ou link): o app mede duração, cortes e paleta e transcreve as falas. Três modos: (1) mesma história e mesmas falas com outro elenco/universo/formato; (2) mesma história com falas novas; (3) nova história usando o original como MOLDE (mesmos planos, durações, cortes, enquadramentos e curva de tensão). Ideal para canais de novelas e microdramas. Elenco fixo na Biblioteca, fala no clipe (MiniMax H3 Taomate ref2v), sem clones.",
    "global": "Esta skill reconstrói um vídeo existente com conteúdo novo. A **estrutura** vem da referência (o que acontece, em que ordem, em quanto tempo, quem fala o quê); o **conteúdo** vem do pedido do usuário (ex.: \"o mesmo drama, mas com gatos ultrarrealistas, em 9:16\").\n\nO que o app JÁ entrega (não refaça, não rode ffmpeg/yt-dlp por conta própria):\n- vídeo de referência medido: duração, 8 quadros-chave, tempos de corte e fades (ritmo de edição) e paleta (vira o estilo do projeto);\n- transcrição das falas do vídeo anexado, com tempos, e folhas de quadros;\n- referências únicas do elenco, cenários e objetos na Biblioteca (etapa de referências), e o prompt do MiniMax H3 montado a partir dos seus planos.\nSe faltar a medição ou a transcrição, diga isso no roteiro em vez de inventar.\n\nRegras do remix:\n1. **A forma do original sempre fica**: cada plano do original vira uma cena do remix com a MESMA duração e na mesma ordem (o app mede os cortes), com enquadramento e câmera equivalentes; os cortes caem nos mesmos tempos.\n2. **O MODO DO REMIX** (escolhido pelo usuário e enviado no contexto como \"MODO DO REMIX\") decide o resto:\n   - *mesma história e mesmas falas* — falas da transcrição palavra por palavra, mesmo falante, mesmo trecho; muda só o que o pedido manda (elenco, universo, época, formato);\n   - *mesma história, falas novas* — mesma trama e momentos, diálogos reescritos com o mesmo sentido e a mesma quantidade de palavras por trecho;\n   - *nova história, mesma forma* — o original é só o MOLDE: outra trama, outras falas, outro final, com a mesma quantidade de fala por trecho e a mesma curva de tensão (choque, virada e clímax nos mesmos pontos).\n3. **Formato do projeto vence o da referência.** Referência 16:9 e projeto 9:16 → recomponha cada plano para vertical: close e plano médio, rosto centralizado, plano a dois só bem próximo, nada importante nas bordas.\n4. **Elenco virando animais** (ex.: \"com gatos\", \"gatos hiper-realistas\"): TODOS os personagens viram esse animal — ninguém aparece humano, nem por um plano. Padrão: animal HIPER-REALISTA no papel do personagem — cabeça, rosto, pelagem, olhos, orelhas e patas do animal (pelo fotorrealista), com a ROUPA, o penteado/acessórios e as cores do papel original (vestido, terno, gravata, brinco), na postura e nos gestos da cena original. Nada de mãos, pele ou rosto humano; nada de personagem que volta a ser gente. Só se o pedido disser \"gatos de verdade\"/\"de quatro patas\": animais reais, sem roupa humana, encenando como bichos.\n5. **Elenco fixo**: cada personagem do remix recebe idade aparente, espécie/raça, pelagem ou pele, olhos, ROUPA COM CORES e voz; tudo igual em todas as cenas. Personagem só citado na fala não aparece.\n6. **Sem clones**: cada personagem aparece uma única vez por plano; nada de gêmeos, reflexos ou pessoas extras.\n7. **Nada do original**: sem marca, logo, rosto reconhecível, texto na tela ou trilha original.\n8. **Tom e ambiente do original ficam**: o remix segue o vídeo de inspiração — mesmo gênero, tom, clima, tipo de ambiente, nível de conflito, grosseria e crueldade, mesmo vilão, mesmo vencedor e mesmo desfecho com as mesmas consequências. Muda só o que o pedido cita (personagens, nomes, aparência, roupa, cenário específico). Com *falas novas*, \"outras palavras\" é o mesmo conteúdo dito de outro jeito, NÃO falas mais educadas. Proibido deixar politicamente correto: nada de suavizar insultos e humilhações, de arrependimento, perdão, segunda chance ou treinamento que o original não tem, nem de lição de moral, pedido de like/inscrição ou gancho de próximo episódio inventados.\n\nIdioma: falas no idioma do projeto; descrições visuais em inglês.",
    "steps": {
      "script": "Leia a medição do vídeo de referência, a TRANSCRIÇÃO com tempos e olhe os quadros-chave/folhas antes de escrever.\n\nGrave `script.md` com:\n```\nDURACAO: <segundos da referência>\nFORMATO: <formato do projeto> (referência: <formato do original>)\nMUDANCAS: <o que muda, em uma frase — ex.: elenco humano vira gatos antropomórficos ultrarrealistas>\nMODO: mesma história e mesmas falas | mesma história, falas novas | nova história\nPIADA: <mecanismo do original (seção \"Piada / mecanismo\" da análise), em uma frase> → <como o remix aplica O MESMO mecanismo com os elementos novos>\nMOMENTOS:\n  01 | 0,0–4,2 s | <o que acontece no original> → <o que acontece no remix>\n  02 | …\nFALAS:\n  NOME: fala (tempo aproximado no original)\n```\nMOMENTOS segue os planos medidos do original (um por plano, com o tempo). FALAS conforme o MODO: transcrição palavra por palavra (mesmas falas), falas reescritas no mesmo trecho (falas novas) ou falas da história nova com a mesma quantidade de palavras por trecho (nova história). NOVA HISTÓRIA ou FALAS NOVAS: cada MOMENTO mantém a MESMA ENERGIA do original no mesmo tempo — o clímax e a reação final têm a mesma intensidade e o mesmo tipo de reação física (grito com a boca escancarada, susto, raiva explosiva, queda), só com outro motivo; quem está em quadro no original continua em quadro no remix pelo mesmo tempo. PIADA PRIMEIRO (NOVA HISTÓRIA e FALAS NOVAS): leia a seção \"Piada / mecanismo da história\" da análise do original e escreva a linha PIADA ANTES dos MOMENTOS. A história nova troca os objetos e o motivo, mas mantém a MESMA LÓGICA da virada: se no original a recompensa prometida pela tarefa chata acaba sendo mais da mesma tarefa (esponja depois de lavar louça), no remix o \"presente\" também tem de ser mais da NOVA tarefa (ex.: sovando massa → dentro da caixa, um rolo de massa e mais farinha), não uma surpresa sem ligação (espinha de peixe). A virada tem de ser legível SEM falas: o objeto revelado aparece grande e claro no quadro, por tempo suficiente para o público entender antes da reação. Releia: alguém que nunca viu o original entende por que é engraçado? Se não, reescreva. Identifique o falante de cada fala do original pelo contexto e pelos quadros, e liste em ELENCO todos os personagens que APARECEM (com ou sem fala) — o momento de cada um não pode sumir no remix.",
      "bible": "`## Personagens fixos` — TODOS os personagens que aparecem no original, COM OU SEM fala (olhe os quadros de cada plano: quem beija, quem é visto pela porta, quem entra em cena), adaptados ao universo do remix (INGLÊS): espécie/raça do animal e a palavra \"hyper-realistic\" (ex.: hyper-realistic ginger tabby cat character with photorealistic fur, cat head and paws — four-legged só se o pedido disser \"de verdade\"); TODOS os personagens são o animal, idade aparente, compleição, pelagem/pele com cores e marcas, olhos, ROUPA COM CORES do papel original (vestido, terno, gravata, joias) — na versão \"de verdade\", acessórios de bicho (coleira, gravatinha), acessórios. Dê nome a quem não tem (ex.: a mulher do beijo = SYLVIA). Figurante de fundo NÃO entra (o remix não usa figurantes). BICHO SEM ROUPA NO ORIGINAL FICA SEM ROUPA: se os personagens do original são animais sem roupa, a ROUPA do personagem é \"no clothing, natural fur only\" (nada de avental, suéter, vestido) — roupa só se o original ou o pedido tiver. `## Vozes` (pt-BR) de quem fala: idade, tom, timbre, ritmo. Use os mesmos nomes da lista FALAS.",
      "sets": "`## Cenários` — os lugares do original recriados no universo do remix (INGLÊS: arquitetura, época, mobília, luz e paleta medida); no máximo 3. `## Objetos` — os objetos que importam para a história (carta, telefone, aliança…), em INGLÊS.",
      "scene_plan": "MESMO RITMO DO ORIGINAL: UMA cena por plano do original (a lista medida com a duração de cada plano vem no contexto), na mesma ordem, com \"durationSec\" IGUAL à duração do plano (o app ajusta ±0,1 s); um plano do original com menos de 2 s junta com o vizinho. Cada cena é um clipe com 1 a 3 planos `shots` cobrindo o que acontece naquele plano do original: tempo, enquadramento recomposto para o formato do projeto, câmera, ação em INGLÊS com nomes em MAIÚSCULAS e cor da roupa, quem fala e a fala conforme o MODO (no mesmo trecho de tempo do original), voz na primeira fala de cada personagem; `location`, `props`, `setting`, `soundscape` e `music: \"N/A\"`. Um plano por fala, só quem fala em quadro. SEM figurantes. Use a ANÁLISE DO ORIGINAL (janelas de 15 s, reference/analysis.md) e as medições de cada plano conforme a SEMELHANÇA escolhida: `framing` e `camera` do plano original (enquadramento, ângulo, lente, movimento), `setting` com a LUZ e a COR do original em inglês (fonte e direção, hard/soft, high/low-key, temperatura, grade) e o ambiente, `soundscape` com o som ambiente do original. OLHAR: quem fala olha para quem escuta (no quadro ou fora dele, com o lado: \"three-quarter view facing left, eyes on EVELYN off-screen left\") e quem escuta olha para quem fala; NUNCA para a câmera, a não ser que o original fale para a câmera. Nada de \"facing forward\"/\"facing the camera\".",
      "review": "Reprove se: duração fora de ±5%; número de cenas diferente do número de planos do original ou cena fora de ±0,3 s do plano correspondente; falas fora do MODO (mesmas falas: diferente da transcrição; falas novas: falas copiadas; nova história: trama ou falas copiadas do original); tom, ambiente, conflito ou desfecho diferentes do original sem o pedido mandar (história suavizada, vilão perdoado, lição de moral, CTA ou gancho que o original não tem); personagem com aparência/roupa diferente entre cenas; clone, gêmeo, figurante ou pessoa extra; quadro fora do formato; fala cortada; marca, logo, rosto, texto ou trilha do original.",
      "edit": "Monte na ordem do plano de cenas, com corte seco. Áudio: a fala gerada no clipe (MiniMax H3) e, se houver, trilha NOVA no mesmo clima do original — nunca a trilha original. -14 LUFS, teto -1 dBTP.",
      "metadata": "Título, descrição e tags do remix (o novo universo em destaque). Credite a inspiração (\"remix de …\") sem copiar o título original. Aviso de conteúdo sintético.",
      "thumbnail": "Quadro de maior tensão do remix com o novo elenco, sem texto copiado do original."
    },
    "appearance": "custom",
    "routeId": "remix-video-referencia",
    "aspect": "9:16",
    "language": "pt-BR",
    "presentation": "generated",
    "reviewCriteria": "Duração final dentro de ±5% da referência; mesmo número de cenas que planos do original, cada uma com a duração do plano correspondente (±0,3 s); mesma sequência de momentos (cada momento do original tem um correspondente, na mesma ordem); falas conforme o MODO do remix (mesmas falas: palavra por palavra e mesmo falante; falas novas: mesmo sentido, sem copiar; nova história: nada copiado do original, mesma quantidade de fala por trecho e mesma curva de tensão); conteúdo novo conforme o pedido (elenco, universo); elenco, figurino e cenário iguais em todas as cenas; nenhum clone, gêmeo ou pessoa extra; um plano por fala com só quem fala em quadro; enquadramento recomposto para o formato do projeto (9:16: rosto centralizado, nada importante nas bordas); fala completa e natural; nenhuma marca, logo, rosto reconhecível, texto na tela ou trilha do original; -14 LUFS ±1,5 LU e pico ≤ -1 dBTP; falante conferido pelo speaker de cada plano; fala terminando inteira dentro de cada cena.",
    "outputStyle": "🎞 Remix de vídeo · mede cortes e paleta, transcreve as falas do original\n🔁 3 modos: mesmas falas · falas novas · nova história no molde\n⏱ mesmo ritmo: cada plano do original = uma cena com a mesma duração\n🎭 elenco fixo na Biblioteca · 🎬 MiniMax H3 Taomate ref2v · sem clones",
    "scriptEnding": "next",
    "durationSec": 40,
    "mediaSources": [
      "user_media"
    ],
    "mixSources": [
      "ai"
    ],
    "multiVoice": true
  },
  {
    "id": "clonar-video-troca",
    "name": "Clonar vídeo — trocar personagem, objeto ou cenário (Viggle / MiniMax H3)",
    "description": "Clona um vídeo curto trocando personagem, objeto, roupa, cenário, clima ou luz. Com Viggle, mantém movimento, câmera, tempo e som do original. Com MiniMax H3, reconstrói o movimento a partir do quadro editado. Anexe o vídeo (até 15 s) e diga o que trocar.",
    "global": "Esta skill refaz um vídeo curto trocando **uma coisa** (personagem, objeto, roupa, cenário, clima, luz ou estilo) e mantendo todo o resto: movimento, câmera, tempo, enquadramento e som.\n\n**Entradas**\n- O vídeo de origem: anexo de vídeo no projeto (`mp4`, `mov`, `webm`, `mkv`), de preferência até 15 s.\n- O que trocar: escrito no campo de ideia (ex.: \"troque o homem de terno pelo meu personagem loiro de jaqueta vermelha\", \"troque o copo por uma lata de refrigerante\", \"deixe a cena à noite com neon\").\n- Referências opcionais: imagens do personagem/objeto novo (biblioteca ou anexos). Elas entram como referência na edição do quadro.\n- Quadro editado opcional: uma imagem anexada com a nota **\"quadro editado\"** substitui a edição automática.\n\n**Dois motores — escolha no projeto** (campo \"Motor\" no novo projeto e no editor; pelo MCP: `cloneEngine` ou `filmforge_clone_engine`)\n- **Viggle (rota `clonar-video-troca`, padrão)** — mantém movimento, câmera, tempo e som. É a clonagem de verdade. Precisa do Wan2GP configurado com o modelo `viggle_remake` (swap) / `viggle_remake_edit` (edit).\n- **MiniMax H3 vídeo-para-vídeo (rota `clonar-video-h3-v2v`)** — cada trecho do original vai ao H3 como vídeo de referência, com o 1º quadro editado e o retrato do personagem novo. Recria a cena (personagem, estilo, clima e som do original), mas NÃO segue a câmera e os cortes quadro a quadro.\n\nSe o projeto estiver na rota do Viggle e o Wan2GP não tiver o modelo, o passo falha com a mensagem do Wan2GP: nesse caso troque a rota do projeto para `clonar-video-h3` e execute de novo.\n\n**Modo automático**: pessoa, personagem, ator, atriz, rosto, apresentador, criador → **swap** (troca de personagem). Objeto, produto, roupa, cenário, fundo, clima, luz, cor, estilo → **edit**. O app decide pelo texto da ideia; para forçar, comece a ideia com `swap:` ou `edit:`.\n\n**Regras**\n- Não mude o enquadramento, a duração, os cortes nem a música.\n- O vídeo do Viggle tem no máximo 15 s: se o original for maior, os primeiros 15 s são usados — avise isso no começo.\n- Não copie marca, logo, rosto de pessoa real sem autorização, nem texto do original.\n- Uma troca por execução. Para trocar duas coisas, rode de novo com o resultado.",
    "steps": {
      "script": "Grave `script.md` com as **6 seções do Viggle**, exatamente com estes rótulos e nesta ordem (o app lê a partir de `subject_definitions:`):\n\n```\nMODO: swap | edit\nsubject_definitions:\n<Video 1> is the source video.\n<Picture 1> is a frame of the target video, from [Shot 1] at 00:00.500.\n<Subject 1> is <nome> in <Picture 1>: <rosto, cabelo, pele e a roupa inteira até os sapatos>. She replaces <a pessoa do original, pela aparência dela> in <Video 1>.\n\nsummary:\n[video editing + character replacement] <o que muda>. The shot, camera, motion, timing and soundtrack of <Video 1> are kept.\n\nretention_analysis:\n<Video 1> (source video editing): fully_preserved - the camera, the motion, the timing and the soundtrack.\n<Picture 1> (appears in [Shot 1]): reference - a frame of the target video. The people in it, their faces and clothing, and the background, framing and lighting are taken from <Picture 1>.\n<Subject 1> (appears in [Shot 1]): fully_preserved - <rosto, cabelo e roupa em poucas palavras> stay identical in every frame.\n\ndetailed_description:\n<linha de estilo: traço, luz, cor, câmera>\n[Shot 1] <enquadramento> … [Shot 2] At <MM:SS.mmm>, the shot cuts to … — cada corte do original com o tempo; as EXPRESSÕES e o que acontece com a personagem em cada momento (susto, queda, fita nos olhos a partir de …), como no original. Termine com: In every frame <Subject 1> is this same woman exactly as in <Picture 1>: no <cabelo/roupa do personagem substituído> at any moment. The target video has no caption or subtitle text.\n\noverall_soundscape:\nThe same sound as <Video 1>.\n\nnon_diegetic_music:\nN/A\n```\n\nDepois das 6 seções, acrescente um bloco para o motor alternativo:\n\n```\nH3_PROMPT: <um parágrafo em inglês descrevendo o quadro editado e o movimento a reconstruir, para o MiniMax H3>\n```\n\nOs tempos vão de 00:00.000 até a duração do projeto (o app clona só esse trecho; uma janela do Viggle vai até 12,25 s). Use `swap` quando a troca for de pessoa/personagem; `edit` quando for objeto, cenário, roupa, clima, luz ou estilo. Escreva em inglês o que o modelo lê (descrições e `detailed_description`); o `MODO` e o `H3_PROMPT` também em inglês.",
      "edit": "O app executa o remake:\n1. corta o vídeo de origem (até 15 s, 24 fps, com som) e tira o quadro no instante configurado;\n2. usa o quadro editado anexado **ou** edita o quadro original no Flow com as suas imagens de referência (mantendo pose, enquadramento, fundo e luz);\n3. roda o Viggle Remake (swap ou edit) no Wan2GP com o prompt das 6 seções;\n4. mantém o som do original (se o resultado vier mudo, o áudio do original entra).\n\nNão refaça a montagem: o resultado já é o vídeo final.",
      "metadata": "Título, descrição e tags do clone. Deixe claro que é uma recriação (conteúdo sintético) e não sugira que é o vídeo original.",
      "thumbnail": "Use um quadro do clone (o app pega o quadro do vídeo final). Sem texto inventado e sem logo de terceiros."
    },
    "appearance": "custom",
    "routeId": "clonar-video-troca",
    "aspect": "9:16",
    "language": "pt-BR",
    "presentation": "generated",
    "reviewCriteria": "Mesmo movimento, enquadramento, câmera e tempo do original; só o que o pedido mandou trocar mudou; quadro editado coerente com o vídeo; som original preservado; sem corte novo, sem marca, logo ou texto inventado; no máximo 15 s (Viggle) ou 10 s por cena (H3).",
    "outputStyle": "🧬 Clonagem de vídeo · 🔁 mantém movimento, câmera, tempo e som (Viggle)\n👤 troca de personagem (swap) ou 🪑 objeto/cenário/luz (edit)\n🖼 quadro editado no Flow com as suas referências\n🎬 MiniMax H3 como motor alternativo (reconstrói o movimento)\n🚫 sem cortes novos, sem marca copiada",
    "scriptEnding": "conclusion",
    "durationSec": 15,
    "mediaSources": [
      "user_media"
    ],
    "mixSources": [
      "ai"
    ]
  },
  {
    "id": "pasta-clips-ordenada",
    "name": "Pasta de clipes → vídeo final (ordem 001, 002, …)",
    "routeId": "pasta-clips-ordenada",
    "aspect": "16:9",
    "description": "Determinístico: pega os clipes de uma pasta (001.mp4, 002.mp4, 010.mp4…) ou os vídeos anexados ao projeto, ordena em ordem natural e concatena em um único vídeo final 1080p/24 fps. Sem IA, sem cortes, sem transições, sem narração e sem música: mantém o áudio original de cada clipe (e silêncio quando o clipe não tem áudio).",
    "global": "Esta skill **não gera nada por IA**: ela junta os clipes que você já tem, na ordem dos nomes, em um vídeo final. É determinística: a mesma pasta produz sempre o mesmo vídeo.\n\n**Entrada** (nesta ordem de prioridade):\n1. o parâmetro `folder` da etapa `edit` — caminho absoluto ou relativo à pasta do projeto;\n2. os **vídeos anexados** ao projeto (o app expande uma pasta anexada em arquivos como `clips/001.mp4`, `clips/002.mp4`…);\n3. a pasta `assets/user` do projeto, se não houver anexos.\n\nSe nada for encontrado, **pare** e peça a pasta. Não invente clipes.\n\n**Regras**\n- Ordem **natural** pelo nome/caminho: `001` < `002` < … < `009` < `010` < `011`. Nada de ordem alfabética pura (que colocaria `10` antes de `2`).\n- Um clipe entra **uma vez**, inteiro, na ordem. Nada de repetir, cortar, inverter, embaralhar ou escolher \"os melhores momentos\".\n- Sem transição: corte seco entre os clipes.\n- Áudio: o de cada clipe é mantido; clipe sem áudio recebe **silêncio**, para a duração não mudar.\n- Nada de narração, música, efeitos, legendas, texto na tela ou logo.\n- Formato final: o aspecto do projeto em 1080p (16:9 → 1920×1080; 9:16 → 1080×1920; 1:1 → 1080×1080; 4:5 → 1080×1350), 24 fps. Clipes com outra proporção entram **inteiros com faixas (letterbox/pillarbox)** — nunca esticados nem cortados.\n- O relatório `out/join.json` registra a ordem usada, a duração de cada clipe e o total.",
    "steps": {
      "edit": "Execute a ferramenta `folder-join` (builtin). Ela:\n1. lista os vídeos (`mp4`, `mov`, `mkv`, `webm`, `avi`, `m4v`) da pasta/anexos;\n2. ordena em ordem natural;\n3. normaliza cada clipe para o formato do projeto (escala + faixas + 24 fps + AAC 48 kHz estéreo, silêncio quando não há áudio);\n4. concatena sem recodificar de novo (`concat` + `copy`) em `out/final.mp4`;\n5. grava `out/join.json`.\n\nPara usar uma pasta fora do projeto, preencha o parâmetro `folder` da etapa com o caminho completo.",
      "metadata": "Opcional. Título/descrição/tags do vídeo final. Não invente conteúdo que não esteja nos clipes.",
      "thumbnail": "Opcional. Quadro do próprio vídeo final (o app usa um frame do `out/final.mp4`). Sem texto inventado."
    },
    "appearance": "custom",
    "language": "pt-BR",
    "presentation": "generated",
    "reviewCriteria": "Ordem natural dos arquivos (001, 002, 010…); nenhum clipe repetido, cortado ou reordenado; duração final = soma das durações; 1080p (ou 1080×1920 em 9:16), 24 fps; áudio original preservado e silêncio nos clipes mudos; nenhuma IA, corte, transição, narração, música ou texto adicionado.",
    "outputStyle": "📁 pasta de clipes · 🔢 ordem natural 001, 002, 010…\n🎬 concatenação direta (sem cortes, sem transições)\n📺 1080p · 24 fps · áudio original (silêncio se faltar)\n🚫 sem IA, sem narração, sem música, sem texto",
    "scriptEnding": "conclusion",
    "durationSec": 30,
    "mediaSources": [
      "user_media"
    ]
  },
  {
    "id": "quadrinho-dinamico",
    "name": "Quadrinho dinâmico — vídeo que prende (multi-shot)",
    "description": "Adapta quadrinhos em vídeo com ritmo de retenção: corte a cada ~1,5 s (2 a 4 planos por cena), cortes em ação e reação, gancho nos 3 primeiros segundos e fala densa de 25 a 27 palavras a cada 10 s. Prompts escritos no formato de cada modelo: MiniMax H3 com vários shots em uma linha ([Shot 1]…[Shot 2]…[Shot 3]…) e fala em <d>[Portuguese]</d>; muse.ai em linguagem cinematográfica contínua; veo/seedance com câmera e luz explícitas.",
    "global": "O quadrinho é o storyboard: composição, enquadramento, olhares e ações dos balões vêm dos painéis. O vídeo precisa ser **mais dinâmico que o quadrinho**, não uma animação lenta de cada painel.\n\n**Regras de retenção (valem para todas as cenas)**\n- **Gancho nos 3 primeiros segundos**: a primeira cena começa com o conflito/segredo, nunca com apresentação.\n- **Corte a cada ~1,5 s** (1,2–1,8 s por plano). Cena de 6 s = 4 planos; cena de 10 s = 6–7 planos. Nada de plano acima de 2 s.\n- **Todo corte muda o plano**: close → médio, contra-plongée → plongée, detalhe → reação. Nada de dois planos iguais seguidos.\n- **Corte em ação**: corte no meio de um gesto, não no fim; a reação entra 0,3–0,6 s depois da fala.\n- **Sem ar morto**: nenhum plano sem fala, ação ou movimento de câmera por mais de 1 s.\n- **Fala densa**: **25 a 27 palavras a cada 10 s** de diálogo (≈2,6 palavras/s). Para uma cena de `N` segundos: `palavras ≈ N × 2,6` (6 s ≈ 16 palavras; 8 s ≈ 21; 10 s ≈ 26). Vale para TODOS os diálogos, sem exceção.\n- Frases curtas, diretas, com no máximo 12 palavras por linha de fala. Sem narração explicativa: quem conta a história são os personagens.\n\n**Idioma e fala**\n- A fala é sempre no idioma do projeto (pt-BR). Nos prompts, a fala entra como `<d>[Portuguese] …</d>` (o app monta isso a partir da narração da cena; no `visualIntent` escreva só o visual, nunca a fala).\n- Um falante por cena (`speaker`); os demais ficam com a boca fechada.\n\n**Prompt por modelo (o `visualIntent` vira o prompt do modelo de vídeo)**\n- **MiniMax H3** (principal): **uma linha com vários shots**, exatamente:\n  `[Shot 1] wide shot, slow push-in, … [Shot 2] close-up on her eyes, handheld, … [Shot 3] reaction shot, quick tilt up, …` — cada shot com enquadramento + movimento de câmera + ação. Sem parágrafos, sem listas, sem \"no speech\".\n- **muse.ai / meta**: linguagem cinematográfica contínua, um movimento de câmera por plano, luz e lente explícitas; 10 s no máximo; evitar \"cut\" no texto (o modelo corta mal) — descreva a evolução do plano.\n- **veo / seedance / kling**: descreva câmera, lente (24 mm, 50 mm), luz (contraluz, neon, golden hour) e a ação em ordem; movimentos suaves.\n- **ComfyUI (H3 ref2v)**: o mesmo formato multi-shot do H3; a imagem da cena é a referência de composição.",
    "steps": {
      "script": "Leia os painéis e escreva o roteiro como **diálogo de cena**, uma fala por linha no formato `NOME: fala`.\n\n- Conte as palavras de cada linha: o total de fala da cena deve ficar em **N × 2,6 palavras** (25–27 por 10 s).\n- Comece pelo gancho: a fala mais forte nos 3 primeiros segundos.\n- Nada de descrição de câmera aqui — só fala e a ação essencial entre parênteses quando necessário.\n- Se o quadrinho tiver balões, preserve o sentido e o tom; pode encurtar, nunca inventar fatos novos.",
      "scene_plan": "Uma cena por momento do quadrinho, com `durationSec` entre 3 e 6 s (2 a 4 planos de ~1,5 s).\n\nEm cada cena:\n- `speaker` = quem fala; `narration` = a fala (no idioma do projeto, com **25–27 palavras por 10 s**);\n- `visualIntent` = **2 a 4 shots na mesma linha, um a cada ~1,5 s**, no formato do modelo:\n  `[Shot 1] <enquadramento>, <movimento de câmera>, <ação>; [Shot 2] <...>; [Shot 3] <...>`\n  Cada shot dura ~1,5 s (1,2–1,8 s), com enquadramento diferente do anterior e um movimento de câmera explícito (push-in, pull-out, pan, tilt, handheld, orbit).\n- O primeiro shot da cena 1 é o gancho: close ou detalhe com tensão, não plano geral parado.\n- A cena termina em reação ou em pergunta — nunca em pose neutra.",
      "image": "Um keyframe por cena, no enquadramento do **primeiro shot**.\n\n- Mesma identidade dos personagens do quadrinho (rosto, cabelo, roupa, idade).\n- Composição de quadrinho: close com olhar direto, linhas de ação, contraste alto; sem texto, balão, letra ou marca d'água.\n- A imagem é a referência do vídeo: o que estiver nela precisa continuar no clipe.",
      "video": "Gere o clipe da cena com o `visualIntent` multi-shot.\n\n- **H3**: o prompt já vem com `[Shot 1]…[Shot 2]…`; a fala entra como `<d>[Portuguese] …</d>` e o modelo sincroniza os lábios. Mantenha a câmera mudando a cada shot.\n- **muse.ai**: descreva o plano contínuo (sem \"cut\"), com um movimento suave e luz cinematográfica; 10 s no máximo.\n- **veo/seedance/kling**: câmera + lente + luz + ação, na ordem.\n- Nenhum clipe pode ficar sem movimento: se o plano é estático, use micro-handheld.",
      "subtitles": "Legende a fala no idioma do projeto, no máximo 2 linhas, na zona segura. Palavra-chave em destaque quando couber.",
      "edit": "- Corte seco em cada mudança de shot; nenhuma transição suave entre planos de ação.\n- Duração final = soma das cenas; **um corte a cada ~1,5 s**, nenhum plano acima de 2 s.\n- Áudio: fala no centro, efeitos discretos nos impactos; música só se o projeto pedir, sempre abaixo da voz.\n- -14 LUFS, teto -1 dBTP.",
      "review": "Reprove se: algum plano passar de 2 s (sem troca de plano a cada ~1,5 s); fala fora de 25–27 palavras por 10 s; dois planos iguais seguidos; fala fora do idioma do projeto; texto/balão na imagem; identidade diferente do quadrinho; gancho depois dos 3 s.",
      "metadata": "Título com conflito e curiosidade (sem clickbait vazio), descrição com o gancho nas duas primeiras linhas, tags do tema e do formato. Aviso de conteúdo sintético.",
      "thumbnail": "Close de tensão do vídeo com 3–5 palavras grandes (ex.: pergunta ou acusação). Sem texto do quadrinho original."
    },
    "appearance": "custom",
    "routeId": "quadrinho-dinamico",
    "aspect": "16:9",
    "language": "pt-BR",
    "presentation": "generated",
    "reviewCriteria": "corte a cada 1,2–1,8 s (nenhum plano acima de 2 s); 25 a 27 palavras por 10 s de fala em TODOS os diálogos (tolerância ±1); gancho nos 3 primeiros segundos; nenhum plano acima de 2 s; fala no idioma do projeto e no formato <d>[idioma]</d>; câmera muda de plano em cada corte; identidade dos personagens igual ao quadrinho; sem texto inventado na imagem.",
    "outputStyle": "📚 Quadrinho → vídeo com ritmo de retenção\n🎬 corte a cada ~1,5 s · gancho em 3 s · corte em ação/reação\n🗣 25–27 palavras a cada 10 s (≈2,6 palavras/s) em todos os diálogos\n🤖 Prompt por modelo: H3 multi-shot numa linha + <d>[Portuguese]</d> · muse.ai cinematográfico",
    "scriptEnding": "conclusion",
    "durationSec": 30,
    "mediaSources": [
      "user_media"
    ],
    "mixSources": [
      "ai"
    ],
    "multiVoice": true
  },
  {
    "id": "clonar-video-h3-v2v",
    "name": "Clonar vídeo — MiniMax H3 Character Swap (troca de personagem, padrão)",
    "description": "Troca o personagem principal de um vídeo mantendo câmera, cortes, movimento, tempo, cenário e som: cada trecho do original vai ao MiniMax H3 como vídeo de referência, com o 1º quadro já editado (Qwen) e o retrato do personagem novo.",
    "global": "Esta skill troca **o personagem principal** de um vídeo anexado e mantém todo o resto.\n\n**Como o app faz** (rota `clonar-video-h3-v2v`)\n1. O vídeo de origem é o anexo de vídeo do projeto.\n2. O plano de cenas divide o trecho a clonar em cenas CONSECUTIVAS de 2 a 10 s, começando em 0 s; a soma das durações é o trecho clonado.\n3. Para cada cena o app recorta o mesmo trecho do original (início = soma das cenas anteriores) e envia ao MiniMax H3 Taomate ref2v como `<Video 1>` (imagem e som).\n4. O 1º quadro do trecho é editado no Wan2GP (Qwen Image Swap): o personagem novo entra no lugar do antigo, com a mesma pose e o mesmo enquadramento. Esse quadro é a abertura do clipe.\n5. O retrato do personagem novo (biblioteca) entra como referência de identidade.\n\n**Regras**\n- O personagem novo é desenhado no MESMO estilo de arte do original (animação 2D continua 2D; live-action continua live-action).\n- Nada de inventar ação, plano, corte ou fala: tudo vem do original.\n- Não copie marca, logo ou rosto de pessoa real sem autorização.",
    "steps": {
      "script": "Olhe os quadros e a transcrição do original. Grave `script.md` com:\n```\nSAI: <o personagem do original que sai (o pedido; se não disser, o principal), em INGLÊS: posição no quadro, espécie, idade, cabelo/pelagem, roupa/acessórios com cores — os outros ficam como estão>\nENTRA: <o personagem novo que entra no lugar dele, em INGLÊS, no MESMO estilo do original: espécie, idade, cabelo/pelagem, roupa com cores>\n(pedido com MAIS DE UM trocado, ex.: os dois gatos: um par por personagem, numerado — SAI 1:/ENTRA 1:, SAI 2:/ENTRA 2: — na mesma ordem dos personagens novos da bíblia)\nESTILO: <estilo de arte do original em INGLÊS (ex.: flat 2D cartoon animation, bold outlines, cel shading)>\nTRECHO: 0–<segundos> s\nMOMENTOS:\n  0,0–3,4 s | <o que acontece>\n```\n",
      "bible": "`## Personagens fixos` — SÓ os personagens novos (cada ENTRA do roteiro, na ordem SAI 1/ENTRA 1, SAI 2/ENTRA 2…), em INGLÊS, com o estilo de arte do original no começo da descrição (ex.: \"flat 2D cartoon girl, bold outlines…\"), idade aparente, rosto, cabelo, roupa com cores. Os outros personagens do original NÃO entram (eles vêm do vídeo). Dê um nome NOVO em MAIÚSCULAS, que não exista na biblioteca. Se o usuário ANEXOU a imagem do personagem ou ESCOLHEU um item da biblioteca para o projeto, use esse personagem (nome e aparência dele, descrevendo o que a imagem mostra). Fora isso, NUNCA copie a aparência, a roupa ou a voz de outro item da biblioteca: a aparência vem SÓ do ENTRA do roteiro.",
      "scene_plan": "Cenas CONSECUTIVAS cobrindo o TRECHO do roteiro a partir de 0 s, cada uma com 2 a 10 s, cortando de preferência nos cortes do original; a soma de `durationSec` = duração do trecho. Em cada cena, `shots` descrevem em INGLÊS o que o original mostra naquele trecho (tempo, enquadramento, câmera, ação), com o NOME de cada personagem novo no lugar do antigo correspondente (SAI n → ENTRA n) e a EXPRESSÃO dele em cada momento como o original mostra (medo, susto, dor, olhos vendados, boca aberta…); outros personagens descritos como no original, sem troca. Sem fala nova: `narration` vazia (o som vem do original). `music: \"N/A\"`.",
      "video": "O app monta o prompt: `<Video 1>` é o trecho do original (manda em câmera, cortes, movimento, tempo, fundo e som); o quadro de abertura e o retrato mostram o personagem novo.",
      "edit": "Monte na ordem, corte seco, com o som de cada clipe. Sem música, sem legenda.",
      "metadata": "Título, descrição e tags do clone. Deixe claro que é uma recriação (conteúdo sintético).",
      "thumbnail": "Quadro do clone com o personagem novo. Sem texto."
    },
    "appearance": "custom",
    "routeId": "clonar-video-h3-swap",
    "aspect": "9:16",
    "language": "pt-BR",
    "presentation": "generated",
    "reviewCriteria": "Mesma câmera, cortes, movimento e tempo do original; o personagem novo aparece no lugar do antigo em todos os planos, sempre igual; mesmo estilo de arte; som do original; sem clones nem texto novo.",
    "outputStyle": "🧬 Clonagem com MiniMax H3 vídeo-para-vídeo · trecho do original como <Video 1>\n🖼 1º quadro editado (Qwen) + retrato do personagem novo",
    "scriptEnding": "conclusion",
    "durationSec": 15,
    "mediaSources": [
      "user_media"
    ],
    "mixSources": [
      "ai"
    ]
  }
] as unknown as Skill[];
export const NS_ROUTES = [
  {
    "id": "remix-video-referencia",
    "name": "Remix de vídeo — MiniMax H3 Taomate ref2v (mede, transcreve, elenco fixo, sem clones)",
    "description": "Mede e transcreve o vídeo de referência, troca o conteúdo pelo do pedido mantendo estrutura e (se pedido) diálogos, cria referências do elenco/cenários/objetos na Biblioteca (Flow → Z-Image) e gera cada cena com fala no MiniMax H3 Taomate ref2v (ComfyUI).",
    "videoTypes": [
      "custom"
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
        "label": "Medição + transcrição do original → remix (momentos e falas)",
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
        "label": "Bíblia do remix: elenco (espécie, aparência, roupa com cores) e vozes",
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
        "label": "Cenários e objetos do remix",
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
        "label": "Cenas de 2 a 10 s com planos (shots), formato do projeto e falas",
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
        "dependsOn": ["scene_plan", "refs"],
        "enabled": true,
        "params": {},
        "retry": { "max": 1, "backoffMs": 3000 },
        "timeoutSec": 1800,
        "id": "storyboard_frames",
        "kind": "image",
        "label": "Storyboard: 1º e último quadro de cada cena (plano do original com o elenco novo) — você troca ou edita antes do vídeo",
        "scope": "scene",
        "onlySceneKinds": ["video"],
        "bindings": [{ "type": "builtin", "tool": "remix-storyboard-frames" }]
      },
      {
        "dependsOn": [
          "scene_plan",
          "refs",
          "storyboard_frames"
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
        "label": "Clipe com fala — MiniMax H3 Taomate ref2v (ComfyUI); reservas: elenco, Wan2GP H3, API MiniMax H3, API muse.ai",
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
          },
          {
            "type": "api",
            "provider": "snapgen",
            "model": "minimax-h3_standard"
          },
          {
            "type": "api",
            "provider": "snapgen",
            "model": "muse-ai-video"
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
        "params": {
          "defaultTransition": "none",
          "lufs": -14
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
        "label": "Revisão do remix: estrutura, falas, elenco, clones, formato",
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
    "id": "clonar-video-troca",
    "name": "Clonar vídeo com Viggle (troca de personagem/objeto)",
    "description": "Vídeo curto anexado → quadro editado (anexado ou editado no Flow com as referências) → Viggle Remake no Wan2GP, mantendo movimento, câmera, tempo e som. Swap troca pessoas; Edit troca objeto, cenário, roupa, clima ou luz.",
    "videoTypes": [
      "custom"
    ],
    "steps": [
      {
        "id": "script",
        "kind": "script",
        "label": "Prompt do Viggle (6 seções) + modo",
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
          },
          {
            "type": "harness",
            "harness": "auto"
          }
        ]
      },
      {
        "id": "edit",
        "kind": "edit",
        "label": "Remake no Viggle (vídeo original + quadro editado)",
        "scope": "project",
        "dependsOn": [
          "script"
        ],
        "enabled": true,
        "params": {
          "mode": "",
          "maxSec": 15,
          "frameAt": 0.5
        },
        "retry": {
          "max": 1,
          "backoffMs": 5000
        },
        "timeoutSec": 5400,
        "bindings": [
          {
            "type": "builtin",
            "tool": "viggle-remake"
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
        "label": "Thumbnail (quadro do clone)",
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
    "id": "clonar-video-h3",
    "name": "Clonar vídeo com MiniMax H3 (reconstrução do movimento)",
    "description": "Alternativa ao Viggle: gera o quadro editado com as referências e reconstrói o movimento no MiniMax H3 (imagem → vídeo). Não preserva o movimento original quadro a quadro; recria o plano com o novo personagem/objeto.",
    "videoTypes": [
      "custom"
    ],
    "steps": [
      {
        "id": "script",
        "kind": "script",
        "label": "Prompt do clone (quadro + movimento)",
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
        "label": "Cena única (até 10 s)",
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
            "model": "gemini-4-hydrogen-low"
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
        "label": "Quadro editado (com as referências)",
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
            "provider": "snapgen",
            "model": "nano-banana-2"
          },
          {
            "type": "api",
            "provider": "openai",
            "model": "gpt-image-1"
          },
          {
            "type": "flow"
          }
        ]
      },
      {
        "id": "video",
        "kind": "video",
        "label": "MiniMax H3 (imagem → vídeo)",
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
            "workflow": "minimax-h3-ref2v.json"
          },
          {
            "type": "wan2gp",
            "template": "wan2gp-h3-i2v.json"
          },
          {
            "type": "wan2gp",
            "template": "wan2gp-h3-fl2va-pi4.json"
          },
          {
            "type": "api",
            "provider": "snapgen",
            "model": "muse-ai-video"
          }
        ]
      },
      {
        "id": "edit",
        "kind": "edit",
        "label": "Montagem (som do original, se houver)",
        "scope": "project",
        "dependsOn": [
          "image",
          "video"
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
        "label": "Thumbnail (quadro do clone)",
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
    "id": "pasta-clips-ordenada",
    "name": "Pasta de clipes → vídeo final (001, 002, …)",
    "description": "Determinístico: pega os clipes de uma pasta (ou os vídeos anexados), ordena 001, 002, 010… e concatena em um vídeo final 1080p/24 fps, sem IA, sem cortes e mantendo o áudio original (silêncio quando o clipe não tem áudio).",
    "videoTypes": [
      "custom"
    ],
    "steps": [
      {
        "id": "edit",
        "kind": "edit",
        "label": "Concatenar os clipes em ordem natural",
        "scope": "project",
        "dependsOn": [],
        "enabled": true,
        "params": {
          "folder": ""
        },
        "retry": {
          "max": 1,
          "backoffMs": 1000
        },
        "timeoutSec": 7200,
        "bindings": [
          {
            "type": "builtin",
            "tool": "folder-join"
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
        "label": "Thumbnail (quadro do vídeo final)",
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
    "id": "quadrinho-dinamico",
    "name": "Quadrinho dinâmico — vídeo que prende (multi-shot)",
    "description": "Quadrinho para vídeo com retenção: 2–3 planos por cena, gancho em 3 s, fala de 25–27 palavras por 10 s e prompts multi-shot por modelo (H3, muse.ai, veo/seedance).",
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
        "label": "Cenas com 2–3 shots em uma linha",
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
        "label": "Keyframe do primeiro shot",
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
            "provider": "snapgen",
            "model": "nano-banana-2"
          },
          {
            "type": "flow"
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
        "label": "Clipe multi-shot (H3 → muse/veo)",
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
          },
          {
            "type": "api",
            "provider": "snapgen",
            "model": "seedance-2-0"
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
        "label": "QA de retenção (shouts e palavras)",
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
            "model": "gemini-4-hydrogen-low"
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
    "id": "clonar-video-h3-v2v",
    "name": "Clonar vídeo com MiniMax H3 vídeo-para-vídeo (troca de personagem)",
    "description": "Cada cena recorta o trecho correspondente do vídeo original e o envia ao MiniMax H3 (ComfyUI Taomate ref2v) como <Video 1>; o 1º quadro do trecho, com o personagem novo (Qwen Image Swap no Wan2GP), entra como quadro de abertura e o retrato do personagem novo como referência. Câmera, cortes, movimento, tempo, cenário e som seguem o original.",
    "videoTypes": [
      "custom"
    ],
    "steps": [
      {
        "id": "script",
        "kind": "script",
        "label": "Pedido de troca (quem sai, quem entra)",
        "scope": "project",
        "dependsOn": [],
        "enabled": true,
        "params": {},
        "retry": {
          "max": 2,
          "backoffMs": 1500
        },
        "timeoutSec": 2400,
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
        "id": "bible",
        "kind": "asset_design",
        "label": "Personagem novo (mesmo estilo de arte)",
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
        "timeoutSec": 2400,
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
        "id": "refs",
        "kind": "asset_design",
        "label": "Retrato do personagem novo na biblioteca",
        "scope": "project",
        "dependsOn": [
          "bible"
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
        "timeoutSec": 2400,
        "bindings": [
          {
            "type": "builtin",
            "tool": "library-refs"
          }
        ]
      },
      {
        "id": "scene_plan",
        "kind": "scene_plan",
        "label": "Trechos do original (≤10 s cada)",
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
        "timeoutSec": 2400,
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
        "id": "video",
        "kind": "video",
        "label": "MiniMax H3 vídeo-para-vídeo",
        "scope": "scene",
        "dependsOn": [
          "scene_plan",
          "refs"
        ],
        "enabled": true,
        "params": {
          "maxClipSec": 10,
          "refVideo": true
        },
        "retry": {
          "max": 2,
          "backoffMs": 1500
        },
        "timeoutSec": 2400,
        "bindings": [
          {
            "type": "comfyui",
            "server": "local",
            "workflow": "minimax-h3-taomate-ref2v.json"
          }
        ],
        "onlySceneKinds": [
          "video"
        ]
      },
      {
        "id": "edit",
        "kind": "edit",
        "label": "Montagem (som do clipe)",
        "scope": "project",
        "dependsOn": [
          "video"
        ],
        "enabled": true,
        "params": {
          "defaultTransition": "none",
          "lufs": -14
        },
        "retry": {
          "max": 2,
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
        "id": "metadata",
        "kind": "metadata",
        "label": "Título e descrição",
        "scope": "project",
        "dependsOn": [
          "edit"
        ],
        "enabled": true,
        "params": {},
        "retry": {
          "max": 2,
          "backoffMs": 1500
        },
        "timeoutSec": 2400,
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
        "id": "thumbnail",
        "kind": "thumbnail",
        "label": "Capa (quadro do clone)",
        "scope": "project",
        "dependsOn": [
          "edit"
        ],
        "enabled": true,
        "params": {},
        "retry": {
          "max": 2,
          "backoffMs": 1500
        },
        "timeoutSec": 2400,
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
    "id": "clonar-video-h3-swap",
    "name": "Clonar vídeo com MiniMax H3 Character Swap (LoRA de troca de personagem)",
    "description": "Cada trecho do original (até 8 s) vai ao MiniMax H3 Ref2VA com o LoRA h3_character_swap v1.5 e o turbo de 8 passos: <Video 1> = atuação (pose, olhar, expressão, movimento, câmera e som), <Picture 1> = retrato do personagem novo. Sem quadro editado.",
    "videoTypes": [
      "custom"
    ],
    "steps": [
      {
        "id": "script",
        "kind": "script",
        "label": "Pedido de troca (quem sai, quem entra)",
        "scope": "project",
        "dependsOn": [],
        "enabled": true,
        "params": {},
        "retry": {
          "max": 2,
          "backoffMs": 1500
        },
        "timeoutSec": 2400,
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
        "id": "bible",
        "kind": "asset_design",
        "label": "Personagem novo (mesmo estilo de arte)",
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
        "timeoutSec": 2400,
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
        "id": "refs",
        "kind": "asset_design",
        "label": "Retrato do personagem novo na biblioteca",
        "scope": "project",
        "dependsOn": [
          "bible"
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
        "timeoutSec": 2400,
        "bindings": [
          {
            "type": "builtin",
            "tool": "library-refs"
          }
        ]
      },
      {
        "id": "scene_plan",
        "kind": "scene_plan",
        "label": "Trechos do original (≤10 s cada)",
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
        "timeoutSec": 2400,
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
        "id": "video",
        "kind": "video",
        "label": "MiniMax H3 Character Swap",
        "scope": "scene",
        "dependsOn": [
          "scene_plan",
          "refs"
        ],
        "enabled": true,
        "params": {
          "maxClipSec": 8,
          "refVideo": true,
          "charSwap": true
        },
        "retry": {
          "max": 2,
          "backoffMs": 1500
        },
        "timeoutSec": 2400,
        "bindings": [
          {
            "type": "comfyui",
            "server": "local",
            "workflow": "minimax-h3-character-swap.json"
          }
        ],
        "onlySceneKinds": [
          "video"
        ]
      },
      {
        "id": "edit",
        "kind": "edit",
        "label": "Montagem (som do clipe)",
        "scope": "project",
        "dependsOn": [
          "video"
        ],
        "enabled": true,
        "params": {
          "defaultTransition": "none",
          "lufs": -14
        },
        "retry": {
          "max": 2,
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
        "id": "metadata",
        "kind": "metadata",
        "label": "Título e descrição",
        "scope": "project",
        "dependsOn": [
          "edit"
        ],
        "enabled": true,
        "params": {},
        "retry": {
          "max": 2,
          "backoffMs": 1500
        },
        "timeoutSec": 2400,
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
        "id": "thumbnail",
        "kind": "thumbnail",
        "label": "Capa (quadro do clone)",
        "scope": "project",
        "dependsOn": [
          "edit"
        ],
        "enabled": true,
        "params": {},
        "retry": {
          "max": 2,
          "backoffMs": 1500
        },
        "timeoutSec": 2400,
        "bindings": [
          {
            "type": "builtin",
            "tool": "frame-thumbnail"
          }
        ]
      }
    ]
  }
] as unknown as Route[];

/* REMIX DE MICRODRAMA: o mesmo remix (mede, transcreve, elenco fixo) com as regras do microdrama vertical e trilha sempre
   (nome do personagem e efeitos dramáticos são opções do projeto, desligadas por padrão) */
{
  const sk = NS_SKILLS.find((s) => s.id === 'remix-video-referencia');
  const rt = NS_ROUTES.find((r) => r.id === 'remix-video-referencia');
  if (sk && rt && !NS_SKILLS.some((s) => s.id === 'remix-microdrama')) {
    const rules = `\n\nREMIX DE MICRODRAMA (vertical 9:16, estilo dos apps de drama curto): gancho nos 3 primeiros segundos (a cena mais chocante ou a frase mais forte primeiro); emoções no máximo (traição, segredo, humilhação, vingança, amor proibido); falas curtas e diretas, uma ideia por fala; planos fechados nos rostos para as reações; reviravolta antes do fim; termina num GANCHO (pergunta sem resposta, revelação cortada). Trilha NOVA de drama (tensão e emoção crescentes, nunca a trilha original).`;
    const skill = JSON.parse(JSON.stringify(sk));
    Object.assign(skill, {
      id: 'remix-microdrama', routeId: 'remix-microdrama', aspect: '9:16',
      /* como a série cinematográfica: nome do personagem na 1ª fala e efeitos de impacto nos momentos dramáticos LIGADOS (29/12;
         continuam desmarcáveis no projeto) */
      nameCards: true, dramaSfx: true,
      /* folhas de personagem: close do rosto + corpo 3/4 (o Qwen 2.1 e o Krea aceitam as duas) */
      faceSheets: true,
      name: 'Remix de microdrama — vertical 9:16, gancho, trilha de drama · MiniMax H3',
      description: 'Remix de um vídeo de referência no formato microdrama: mesmas medições e modos do Remix de vídeo (mesmas falas · falas novas · nova história no molde), em 9:16, com gancho inicial, reviravolta e gancho final, trilha de drama sempre. Nome do personagem ao aparecer e efeitos de impacto nos momentos dramáticos vêm ligados (desmarque no projeto se não quiser).',
      global: String(sk.global ?? '') + rules,
    });
    NS_SKILLS.push(skill);
    const route = JSON.parse(JSON.stringify(rt));
    route.id = 'remix-microdrama';
    route.name = 'Remix de microdrama — Qwen 2.1 em outro ângulo + MiniMax H3 com 1º e último quadro (trilha de drama sempre)';
    /* QUADROS: Qwen Image 2.1 no Wan2GP com as folhas do elenco, redesenhados em outro ângulo (mesmo ângulo no início e no fim da cena);
       VÍDEO, nesta ordem: Guru Studio (MiniMax H3), Wan2GP H3 UltraFrame, snapgen.ai, Wan2GP LTX (27/12) */
    for (const st of route.steps) {
      if (st.id === 'storyboard_frames') { st.enabled = true; st.params = { ...(st.params ?? {}), frameImageModel: 'qwen21', storyboardBigFaceRef2v: false, newAngle: true }; st.label = 'Quadros de início e fim — Qwen 2.1 com as folhas do elenco, em outro ângulo'; }
      if (st.kind === 'video') {
        st.bindings = [
          { type: 'flow', site: 'guru', account: 'g1', model: 'hailuo-03' },
          { type: 'wan2gp', template: 'wan2gp-h3-ultraframe-fl2va.json' },
          { type: 'api', provider: 'snapgen', model: 'minimax-h3_standard' },
          { type: 'wan2gp', template: 'wan2gp-ltx2-i2v.json' },
        ];
        st.label = 'Clipe com o 1º e o último quadro — Guru H3 → Wan2GP UltraFrame → snapgen.ai → Wan2GP LTX';
        if (!st.dependsOn.includes('storyboard_frames')) st.dependsOn.push('storyboard_frames');
      }
      if (st.id === 'thumbnail') st.bindings = [{ type: 'builtin', tool: 'frame-thumbnail' }];
    }
    route.name = 'Remix de microdrama — MiniMax H3 (trilha de drama sempre)';
    for (const st of route.steps) if (st.kind === 'music') {
      st.label = 'Trilha de drama de acordo com as cenas (sempre)';
      st.bindings = [
        { type: 'comfyui', server: 'local', workflow: 'yue2-text2music.json' },
        { type: 'wan2gp', template: 'wan2gp-music-ace.json' },
        { type: 'builtin', tool: 'library-music' },
        { type: 'builtin', tool: 'music-code' },
      ];
    }
    NS_ROUTES.push(route);
  }
}

/* REMIX PELA DESCRIÇÃO: o mesmo remix (mede, transcreve, elenco fixo, mesmo ritmo), mas os quadros do storyboard e o vídeo
   saem da DESCRIÇÃO de cada cena — nenhuma imagem do vídeo original vai aos geradores (nem quadro, nem guia desfocado).
   SEM QUADROS: cada clipe sai do MiniMax H3 ref2v com as REFERÊNCIAS (retratos/folhas do elenco, cenários, objetos) e o texto. */
{
  const sk = NS_SKILLS.find((s) => s.id === 'remix-video-referencia');
  const rt = NS_ROUTES.find((r) => r.id === 'remix-video-referencia');
  if (sk && rt && !NS_SKILLS.some((s) => s.id === 'remix-descricao')) {
    const rules = `\n\nREMIX PELA DESCRIÇÃO: as imagens do vídeo original servem só para você ENTENDER a história (quem é quem, o que acontece, em que ordem). Elas NÃO vão para os geradores e NÃO há quadros de storyboard: cada clipe é gerado pelo MiniMax H3 só com as REFERÊNCIAS da biblioteca (retratos/folhas do elenco, cenários, objetos) e o TEXTO da cena. Por isso cada cena precisa de uma descrição visual COMPLETA e autossuficiente em INGLÊS: em cada plano (shots) diga o enquadramento (wide/medium/close-up), onde cada personagem está no quadro (esquerda/direita/centro, em pé/sentado/deitado), para onde olha, o que segura, o cenário (lugar, época, mobília), a hora do dia e a luz. Nunca escreva "como no original" nem "same as the reference": o gerador não vê o original.\n\nDESCRIÇÃO PLANO A PLANO: a análise do original (reference/analysis.md) é por janelas de 15 s e uma janela tem vários cortes — então descreva CADA plano olhando o quadro DELE (folhas de quadros/quadro-chave do plano) e use as medições DAQUELE plano que vêm no contexto (luz medida, movimento medido, som medido): "framing" e "camera" (enquadramento, ângulo, altura, lente, movimento), "setting" com a LUZ e a COR em inglês (fonte e direção, hard/soft, high/low-key, temperatura, grade) e "soundscape" com o som ambiente. FOLHAS DE ROSTO: a aparência de cada personagem vem da bíblia e das folhas de rosto do elenco (close + corpo 3/4) da Biblioteca.`;
    const skill = JSON.parse(JSON.stringify(sk));
    Object.assign(skill, {
      id: 'remix-descricao', routeId: 'remix-descricao', faceSheets: true,
      name: 'Remix pela descrição — sem quadros, vídeo pelas referências e o texto das cenas · MiniMax H3 ref2v',
      description: 'Remix de um vídeo de referência (mesmas medições, transcrição e modos do Remix de vídeo), mas os clipes são criados pela DESCRIÇÃO de cada cena com as REFERÊNCIAS da biblioteca (retratos do elenco, cenários, objetos) no MiniMax H3 ref2v: sem quadros de storyboard e sem nenhuma imagem do vídeo original nos geradores.',
      global: String(sk.global ?? '') + rules,
      outputStyle: '🎞 Remix pela descrição · mede cortes e transcreve as falas do original\n✍ cada clipe pelo texto da cena (nenhuma imagem do original nos geradores)\n🖼 sem quadros: referências da biblioteca (retratos, cenários, objetos)\n🎬 MiniMax H3 ref2v',
    });
    if (skill.steps?.scene_plan) skill.steps.scene_plan = String(skill.steps.scene_plan) + rules;
    NS_SKILLS.push(skill);
    const route = JSON.parse(JSON.stringify(rt));
    route.id = 'remix-descricao';
    route.name = 'Remix pela descrição — MiniMax H3 ref2v (referências + texto, sem quadros)';
    route.steps = route.steps.filter((st: { id: string }) => st.id !== 'storyboard_frames');
    for (const st of route.steps) st.dependsOn = (st.dependsOn ?? []).filter((d: string) => d !== 'storyboard_frames');
    NS_ROUTES.push(route);
  }
}


/* MICRODRAMA POR DESCRIÇÃO (padrão do microdrama a partir de um vídeo): a skill "Remix por descrição" (o original só para
   ENTENDER; cada plano descrito pelo quadro dele + medições; folhas de rosto) com as regras do microdrama vertical e o
   storyboard PELA DESCRIÇÃO: o harness descreve cada plano do original com os nomes novos e o Qwen 2.1 cria o 1º e o último
   quadro só com o texto + folhas (nenhuma imagem do original nos geradores); o Guru H3 anima os dois quadros. Mesmo ritmo. */
{
  const sk = NS_SKILLS.find((s) => s.id === 'remix-microdrama');
  const desc = NS_SKILLS.find((s) => s.id === 'remix-descricao');
  const rt = NS_ROUTES.find((r) => r.id === 'remix-microdrama');
  if (sk && desc && rt && !NS_SKILLS.some((s) => s.id === 'remix-microdrama-descricao')) {
    const rules = `\n\nMICRODRAMA POR DESCRIÇÃO: as imagens do vídeo original servem só para você ENTENDER a história (quem é quem, o que acontece, em que ordem). Elas NÃO vão para os geradores: o 1º e o último quadro de cada cena são criados pela DESCRIÇÃO do plano + as folhas de rosto do elenco, e o vídeo anima esses dois quadros. Cada cena precisa de uma descrição visual COMPLETA e autossuficiente em INGLÊS, plano a plano, olhando o quadro DE CADA PLANO (a análise reference/analysis.md é por janelas de 15 s): enquadramento (wide/medium/close-up), ângulo, altura e lente, movimento de câmera (movimento medido), onde cada personagem está (esquerda/centro/direita, em pé/sentado), quem aparece só em parte na borda (ombro/costas) e que essa pessoa NÃO aparece de novo no meio, para onde olha, o que segura, cenário, hora do dia e a LUZ e COR medidas (fonte e direção, hard/soft, high/low-key, temperatura). Nunca escreva "como no original": o gerador não vê o original. MESMO RITMO: uma cena por plano do original, mesma duração, mesma ordem, cortes nos mesmos tempos; as mudanças de plano, os cortes e a iluminação de cada plano seguem o original. GANCHO: abra com o momento mais forte que o ORIGINAL tem; o final em gancho só se o original terminar assim (regra 8: nada de gancho inventado).`;
    const skill = JSON.parse(JSON.stringify(sk));
    Object.assign(skill, {
      id: 'remix-microdrama-descricao', routeId: 'remix-microdrama-descricao', faceSheets: true,
      name: 'Microdrama por descrição — vertical 9:16, quadros pela descrição dos planos + folhas de rosto · Guru H3',
      description: 'Remix de um vídeo de referência no formato microdrama, PELA DESCRIÇÃO: mede cortes, luz e movimento e transcreve o original; cada plano é descrito pelo quadro dele e o 1º e o último quadro de cada cena nascem desse texto + as folhas de rosto do elenco (nenhuma imagem do original nos geradores, sem duplos herdados). Mesmo ritmo do original (planos, cortes, tempos, luz). Três modos: mesmas falas · falas novas · nova história no molde. Vídeo no Guru H3 com 1º e último quadro, trilha de drama sempre, nome do personagem na 1ª fala e efeitos de impacto.',
      global: String(sk.global ?? '') + rules,
      outputStyle: '🎞 Microdrama por descrição · mede cortes, luz e movimento, transcreve as falas\n🔁 3 modos: mesmas falas · falas novas · nova história no molde\n⏱ mesmo ritmo: cada plano do original = uma cena com a mesma duração\n✍ cada plano descrito pelo quadro dele → 1º e último quadro pelo texto + folhas de rosto\n🚫 nenhuma imagem do original nos geradores · sem clones\n🎬 Guru H3 (1º e último quadro) · trilha de drama',
    });
    if (skill.steps?.scene_plan) skill.steps.scene_plan = String(skill.steps.scene_plan) + rules;
    NS_SKILLS.push(skill);
    const route = JSON.parse(JSON.stringify(rt));
    route.id = 'remix-microdrama-descricao';
    route.name = 'Microdrama por descrição — quadros pela descrição (Qwen 2.1 + folhas) + Guru H3 com 1º e último quadro';
    for (const st of route.steps) if (st.id === 'storyboard_frames') { st.params = { ...(st.params ?? {}), frameControl: 'describe', newAngle: false, describeEngine: 'nano-banana' }; st.label = 'Quadros de início e fim pela DESCRIÇÃO de cada plano do original — Nano Banana 2.1 (Guru Studio) + folhas de rosto'; }
    NS_ROUTES.push(route);
  }
}

/** Ponto de corte da referência: o corte de cena mais perto de `want` (entre 80% e 125% dele); sem corte por perto, `want`. Função pura. */
export function refTrimPoint(cuts: number[], want: number, total: number): number {
  const near = cuts.filter((c) => c >= want * 0.8 && c <= Math.min(total, want * 1.25)).sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0];
  return Math.min(total, near ?? want);
}

/* SÉRIE CINEMATOGRÁFICA (estilo DramaClaw, ideias reescritas): remix em modo NOVA HISTÓRIA no molde de um episódio de
   referência, 16:9, referência cortada na duração pedida, folhas de rosto (close + 3/4) no Z-Image e clipes no MiniMax H3
   UltraFrame (Wan2GP, local), cartelas de nome/papel e efeitos de drama; sem quadros de storyboard (sem ComfyUI). */
{
  const sk = NS_SKILLS.find((s) => s.id === 'remix-video-referencia');
  const rt = NS_ROUTES.find((r) => r.id === 'remix-video-referencia');
  if (sk && rt && !NS_SKILLS.some((s) => s.id === 'remix-serie-cinematografica')) {
    const rules = `\n\nSÉRIE CINEMATOGRÁFICA (episódio de série dramática, nível de produção de cinema): use o vídeo de referência como MOLDE (ritmo, tipos de plano, onde entram as falas, como termina) e escreva uma HISTÓRIA NOVA e ORIGINAL a partir do pedido. Contrato:
1. GANCHO FRIO nos 3 primeiros segundos: a imagem mais estranha ou a frase mais forte primeiro, sem apresentação.
2. PLANOS SEMPRE MUDANDO: dentro de cada clipe, 2 a 4 planos (plano geral de localização, plano médio, close de reação, plano e contraplano nos diálogos, insert de objeto, contra-plongée, plano aéreo); corte a cada 2 a 4 s.
3. CARTELAS: no script.md, uma seção "CARTELAS" com uma linha por personagem com nome e por lugar importante, no segundo em que ele aparece pela primeira vez: \`- 12,5 s: "HELENA DUARTE · agente de contenção"\` (lugar: \`- 40,0 s: "CENTRAL DE CONTENÇÃO · sala de escuta"\`). As cartelas ficam no IDIOMA DO VÍDEO (vídeo em inglês: "TEMPLE COURTYARD · storm at dusk", "THREE YEARS EARLIER"), nunca em português se o vídeo não for em português.
4. COR E LUZ POR SEQUÊNCIA: cada lugar tem sua paleta e sua luz (escreva no setting de cada cena).
5. ELENCO PEQUENO: 2 a 3 personagens com nome; figurantes sem rosto em destaque.
6. FALAS CURTAS em pt-BR, ditas por quem está em quadro, com voz CLARA e projetada (nunca sussurro: a voz sussurrada some sob a trilha).
7. FINAL EM GANCHO: o episódio termina numa revelação ou pergunta sem resposta, nunca resolvido.`;
    const motion = `\n\nMOVIMENTO (prompt de vídeo a partir do primeiro quadro): em cada plano, a ação diz só o que MUDA a partir do primeiro instante (não descreva de novo o que já está no quadro); a câmera SEMPRE se move e o movimento tem um ponto final ("pushes in until her eyes fill the frame", "orbits left until the car is in profile"); 2 a 3 ações encadeadas numa só direção por plano ("turns, steps forward, raises the phone"); nada de rótulos de emoção ("sad", "angry"): mostre pelo corpo (mandíbula, mãos, respiração, olhar); UM som ambiente principal por cena no soundscape.`;
    const skill = JSON.parse(JSON.stringify(sk));
    Object.assign(skill, {
      id: 'remix-serie-cinematografica', routeId: 'remix-serie-cinematografica', aspect: '16:9', durationSec: 60,
      name: 'Série cinematográfica — no molde de um vídeo (estilo DramaClaw) · Z-Image + MiniMax H3 UltraFrame local',
      description: 'Anexe (ou cole o link de) um episódio de série dramática como referência: o app corta a referência na duração pedida (no corte de cena mais próximo), escreve uma HISTÓRIA NOVA no mesmo molde (gancho frio, planos mudando dentro de cada clipe, cartelas de nome e papel, cor por sequência, final em gancho), cria folhas de rosto (close + 3/4) no Z-Image Turbo e gera cada clipe com fala no MiniMax H3 UltraFrame (Wan2GP, local). Sem quadros de storyboard (não precisa de ComfyUI).',
      global: String(sk.global ?? '') + rules,
      nameCards: true, dramaSfx: true, faceSheets: true, remixMode: 'new-story', remixSimilarity: 70, trimRefToDuration: true,
      outputStyle: '🎬 Série cinematográfica · episódio novo no molde da referência\n✂ referência cortada na duração pedida (no corte de cena)\n🎥 planos mudando dentro de cada clipe · cartelas de nome e papel\n🖼 folhas de rosto (close + 3/4) no Z-Image · MiniMax H3 UltraFrame local',
    });
    if (skill.steps?.scene_plan) skill.steps.scene_plan = String(skill.steps.scene_plan) + rules + motion;
    if (skill.steps?.script) skill.steps.script = String(skill.steps.script) + rules;
    NS_SKILLS.push(skill);
    const route = JSON.parse(JSON.stringify(rt));
    route.id = 'remix-serie-cinematografica';
    route.name = 'Série cinematográfica no molde de um vídeo — Z-Image + MiniMax H3 UltraFrame (Wan2GP, local; sem storyboard)';
    route.steps = route.steps.filter((st: { id: string }) => st.id !== 'storyboard_frames');
    for (const st of route.steps) {
      st.dependsOn = (st.dependsOn ?? []).filter((d: string) => d !== 'storyboard_frames');
      if (st.id === 'refs') st.params = { ...(st.params ?? {}), imageBindings: [{ type: 'wan2gp', template: 'wan2gp-image.json' }] };
      if (st.kind === 'video') { st.label = 'Clipe com fala — MiniMax H3 UltraFrame ref2va (Wan2GP, local)'; st.bindings = [{ type: 'wan2gp', template: 'wan2gp-h3-ultraframe-ref2va.json' }]; }
      if (st.kind === 'music') { st.label = 'Trilha de drama discreta (abaixo da voz)'; st.bindings = [{ type: 'wan2gp', template: 'wan2gp-music-ace.json' }, { type: 'comfyui', server: 'local', workflow: 'yue2-text2music.json' }, { type: 'builtin', tool: 'music-code' }]; }
    }
    NS_ROUTES.push(route);
    /* HISTÓRIA ORIGINAL (sem vídeo de referência): o mesmo padrão de série, criado só a partir da ideia do projeto.
       O id começa com "drama-" (o app trata como história com elenco) e NÃO tem "remix" (nada de medir/transcrever referência). */
    if (!NS_SKILLS.some((x) => x.id === 'drama-serie-cinematografica')) {
      const rhythm = `\n\nRITMO (sem vídeo de referência, medido em séries de drama de alto desempenho): episódio de 45 a 90 s; clipes de 3 a 6 s, cada um com 2 a 4 planos; corte a cada 2 a 4 s; plano de situação de 2 a 4 s, insert de 1 a 1,5 s, nenhum plano acima de 6 s. Falas curtas (5 a 12 palavras), cerca de 20 palavras a cada 10 s, fala em ~50% do tempo; os outros planos são reação, insert, movimento e atmosfera. Um susto, revelação ou virada a cada 15 a 20 s.`;
      const orig = {
        id: 'drama-serie-cinematografica', routeId: 'drama-serie-cinematografica', aspect: '16:9', durationSec: 60, language: 'pt-BR',
        appearance: 'custom', presentation: 'generated', mixSources: ['ai'], scriptEnding: 'next', multiVoice: true,
        nameCards: true, dramaSfx: true, faceSheets: true,
        name: 'Série cinematográfica — história original (estilo DramaClaw) · Z-Image + MiniMax H3 UltraFrame local',
        description: 'Episódio de série dramática criado do zero a partir da sua ideia (sem vídeo de referência): gancho frio em 3 s, planos mudando dentro de cada clipe, cartelas de nome e papel, cor e luz por sequência, final em gancho. Folhas de rosto (close + 3/4) no Z-Image Turbo e cada clipe com fala no MiniMax H3 UltraFrame (Wan2GP, local). Sem quadros de storyboard (não precisa de ComfyUI).',
        global: `Você cria um EPISÓDIO ORIGINAL de série dramática com nível de produção de cinema, a partir da ideia do projeto (gênero, época, idioma e estilo visual vêm do pedido; nunca imponha etnia, lugar ou época que o pedido não diga).` + rules + rhythm,
        steps: {
          script: `Grave script.md com: TITULO, LOGLINE (uma frase), ELENCO (nome · papel · aparência em inglês · como fala), CARTELAS e a história cena a cena com as falas \`NOME: fala\` em pt-BR natural e a ação curta entre parênteses. Some a duração do projeto.` + rules + rhythm,
          bible: '`## Personagens fixos` (2 a 3 com nome; INGLÊS: idade, compleição, pele, rosto, olhos, cabelo, ROUPA COM CORES, marcas — sempre vestidos) e `## Vozes` (pt-BR: idade, timbre, ritmo, voz clara e projetada).',
          sets: '`## Cenários` (2 a 4 lugares, cada um com paleta e luz próprias) e `## Objetos` da trama, em INGLÊS.',
          scene_plan: 'Clipes de 3 a 6 s somando a duração do projeto, cada um com 2 a 4 `shots` (tempo, enquadramento, câmera, ação em INGLÊS com nomes em MAIÚSCULAS, quem fala, fala em pt-BR); `setting` com a luz e a paleta da sequência; `soundscape` com UM som ambiente principal; `music: "N/A"`.' + rules + rhythm + motion,
          video: 'O app monta o prompt ref2v e envia as referências (folhas de rosto do elenco em quadro, cenário, objetos). Nada a escrever à mão.',
          edit: 'Corte seco entre clipes; trilha de drama discreta abaixo das falas; efeitos nos sustos e revelações; cartelas na primeira aparição; -14 LUFS, teto -1 dBTP.',
          review: 'Reprove: gancho depois de 3 s; clipe com um plano só; plano acima de 6 s; fala cortada ou inaudível; rosto ou figurino mudando; personagem duplicado; texto ilegível na imagem; final resolvido sem gancho.',
          metadata: 'Título com a premissa e a curiosidade, descrição com o gancho, tags do gênero e aviso de conteúdo sintético.',
          thumbnail: 'Quadro real de maior tensão do episódio, com o rosto do protagonista e 2 a 4 palavras grandes.',
        },
        reviewCriteria: 'Gancho nos 3 primeiros segundos; 2 a 4 planos por clipe; nenhum plano acima de 6 s; cartelas na primeira aparição; falas inteiras e audíveis; elenco igual em todas as cenas; final em gancho.',
        outputStyle: '🎬 Série cinematográfica · história original a partir da ideia\n🪝 gancho frio · planos mudando dentro de cada clipe · final em gancho\n🏷 cartelas de nome e papel · cor por sequência\n🖼 folhas de rosto no Z-Image · MiniMax H3 UltraFrame local',
      };
      NS_SKILLS.push(orig as unknown as Skill);
      const r2 = JSON.parse(JSON.stringify(route));
      r2.id = 'drama-serie-cinematografica';
      r2.name = 'Série cinematográfica original — Z-Image + MiniMax H3 UltraFrame (Wan2GP, local; sem storyboard)';
      r2.description = 'Escreve o episódio a partir da ideia, cria o elenco/cenários/objetos na Biblioteca (Z-Image, folhas de rosto) e gera cada clipe com fala no MiniMax H3 UltraFrame (Wan2GP).';
      for (const st of r2.steps) if (st.id === 'script') st.label = 'Roteiro do episódio (história original, cartelas e falas)';
      NS_ROUTES.push(r2);
      /* LUTAS ÉPICAS (anime, heróis, ação): encontro → frases de desafio → luta em planos de anime/cinema → virada → golpe final.
         Cada cena tem um TIPO DE LUTA ("fight") que escolhe o conjunto de LoRAs do MiniMax H3 no Wan2GP UltraFrame (shared/fight-loras.ts),
         alternando entre as cenas; o usuário escolhe de 1 a 4 tipos (mão livre, armas, gun-fu, poderes). */
      if (!NS_SKILLS.some((x) => x.id === 'drama-lutas-epicas')) {
        const fight = `

LUTAS ÉPICAS — contrato:
1. ESTRUTURA (60 a 90 s): GANCHO → FLASHBACK do laço → ENCONTRO (2 a 3 clipes: os lutadores se veem, o lugar, a tensão) → DESAFIO (1 a 3 clipes de fala: frases curtas de provocação, 4 a 10 palavras, uma por plano, cara a cara) → LUTA (5 a 12 clipes) → VIRADA (quem perdia reage com algo novo) → GOLPE FINAL (1 clipe com "finisher": true) → DESFECHO (1 clipe curto: quem ficou de pé, uma última frase ou o silêncio).
2. TIPOS DE LUTA: use SÓ os tipos que o pedido escolher (1 a 4): "mao-livre" (socos, chutes, agarrões, projeções), "armas" (espadas, lanças, bastões, machados), "gun-fu" (armas de fogo em curta distância), "poderes" (energia, magia, rajadas). Sem escolha no pedido, escolha 1 ou 2 que combinem com a história. ALTERNE os tipos entre as cenas de luta quando houver mais de um (ex.: começa na mão, saca a arma, termina com o poder). Cenas sem golpe (encontro, desafio, desfecho) usam "dialogo".
3. COREOGRAFIA EXPLÍCITA em cada plano de luta: QUEM ataca, COM O QUÊ, ONDE acerta, COMO o outro bloqueia/esquiva/recebe e POR QUE o próximo golpe nasce daí (ataque → resposta → contato → consequência → troca de iniciativa). Nunca "eles lutam". Dano acumula: guarda baixa, respiração pesada, roupa rasgada, poeira.
4. AÇÃO ANTES DA FALA: num plano com golpe e fala, o golpe termina primeiro e a fala vem depois (senão o movimento fica lento).
5. ENQUADRAMENTOS de anime/cinema, alternando: plano geral baixo com os dois pequenos no cenário; close extremo nos olhos antes do ataque; contra-plongée no golpe; câmera acompanhando o corpo; plano parado e longo depois do impacto; split de rostos no desafio. Escreva o tamanho do plano e a altura da câmera NO COMEÇO de cada ação ("low angle close shot: …").
6. Cada personagem tem visual MUITO distinto (cores de roupa e cabelo opostas) e sempre a MESMA arma na MESMA mão; nada de cópias do lutador ou da arma.
7. Som: em cada cena "soundscape" com impactos, passos, vento, metal; "music" descreve a trilha (tambores, guitarra, orquestra) ou "N/A" nas falas.
8. Personagens ORIGINAIS (nada de personagens de marcas, animes ou filmes existentes, mesmo com outro nome) — EXCETO quando a ideia do projeto NOMEIA os personagens: aí use exatamente esses, com o nome, o visual e as habilidades canônicos (fan film pedido pelo usuário).
STORYTELLING — a luta precisa CONTAR UMA HISTÓRIA (não é só troca de golpes):
A. GANCHO em 3 s: uma imagem que faz uma pergunta (uma espada quebrada cravada num túmulo, uma carta manchada, um olho que se abre).
B. LAÇO E FERIDA: cada lutador tem um DESEJO e uma FERIDA ligados ao outro (irmãos de treino, mestre em comum, promessa quebrada, traição aparente). As frases de desafio revelam isso — nunca só insultos.
C. FLASHBACK (1 a 2 cenas curtas, "dialogo"; em vídeos de 3 min ou mais, a luta começa no meio e um flashback entra entre cada round, montando a história aos poucos): o passado dos dois — o treino juntos, a promessa, a noite em que tudo quebrou — com luz e cor diferentes (tons quentes desbotados, bordas claras, câmera lenta suave); mostra só a parte que engana, sem revelar a verdade toda. O mentor/terceiro personagem do passado entra no elenco.
D. A LUTA CONTA A HISTÓRIA: cada troca muda a relação. No começo um ataca com raiva e o outro só defende (não quer ferir); quem percebe isso muda de atitude. Um ECO: durante a luta, um golpe repete exatamente um movimento do treino do flashback (insert de 1 s do passado no meio do golpe).
E. VIRADA COM PROVA: a verdade aparece em IMAGEM (flashback da verdade, um objeto, uma cicatriz), não só numa fala.
F. CLÍMAX COM ESCOLHA: no golpe final alguém escolhe (desvia no último instante, aceita o golpe, protege o outro) — o resultado mostra quem eles são.
G. DESFECHO COM CONSEQUÊNCIA E GANCHO: o que mudou entre os dois + uma ameaça nova (o verdadeiro inimigo aparece ao longe, um símbolo, uma silhueta).
Duração: a do projeto (padrão de 60 a 90 s); falas curtas mas com subtexto.`;
        const lut = {
          id: 'drama-lutas-epicas', routeId: 'drama-lutas-epicas', aspect: '16:9', durationSec: 75, language: 'pt-BR',
          appearance: 'custom', presentation: 'generated', mixSources: ['ai'], scriptEnding: 'conclusion', multiVoice: true,
          nameCards: true, dramaSfx: true, faceSheets: true,
          name: 'Lutas épicas — anime, heróis e ação · MiniMax H3 UltraFrame + LoRAs de combate (Wan2GP)',
          description: 'Personagens se encontram, trocam frases de desafio e lutam em enquadramentos de anime ou de cinema, com virada e golpe final. Escolha de 1 a 4 tipos de luta (mão livre, armas, gun-fu, poderes): cada cena usa o conjunto de LoRAs do tipo dela (Combat BASE, Fight Flow alternando com High-Tension, Weapon Combat, GUNFU, Motion Repair, CROWN VFX e Sakuga no estilo anime), alternando entre as cenas. Folhas de rosto no Z-Image e clipes no MiniMax H3 UltraFrame (Wan2GP, local).',
          global: `Você cria um CURTA DE LUTA original com nível de anime de ação ou de filme de artes marciais, a partir da ideia do projeto (estilo, época, lugar e idioma vêm do pedido; nunca imponha etnia).` + rules + fight,
          steps: {
            script: 'Grave script.md com: TITULO, LOGLINE, TIPOS DE LUTA escolhidos, ELENCO (nome · papel · aparência em inglês com cores · arma/poder · como fala) e a sequência cena a cena: ação curta entre parênteses e falas `NOME: fala` em pt-BR. Some a duração do projeto.' + fight,
            bible: '`## Personagens fixos` (2 a 4 lutadores com nome; INGLÊS: idade, compleição, pele, rosto, olhos, cabelo, ROUPA DE LUTA COM CORES, arma ou poder com cor e forma, marcas — sempre vestidos; cores bem diferentes entre eles) e `## Vozes` (pt-BR: timbre forte e claro).',
            sets: '`## Cenários` (1 a 3 arenas com chão, luz e clima próprios: telhado na chuva, templo em ruínas, beco de neon…) e `## Objetos` (as armas, uma por lutador), em INGLÊS.',
            scene_plan: 'Cenas de DIÁLOGO de 4 a 7 s; cenas de LUTA de 10 s (o golpe final até 15 s); pelo menos 60% da duração total é luta. Em CADA cena: "fight" = "dialogo" | "mao-livre" | "armas" | "gun-fu" | "poderes" (OBRIGATÓRIO em todas; só os tipos escolhidos; alterne entre as cenas de luta) e, na cena do golpe decisivo, "finisher": true. Cena de diálogo com 2 a 4 `shots` (tempo, enquadramento, câmera, ação em INGLÊS com nomes em MAIÚSCULAS, quem fala, fala no idioma do projeto). ' +
              'CENA DE LUTA DINÂMICA (formato dos exemplos da LoRA Weapon Combat): EXATAMENTE 3 `shots` de ~3,3 s, e cada shot é UMA COMBINAÇÃO de 3 a 5 movimentos encadeados — ataque → defesa (bloqueio, aparo, esquiva por fora da linha, abaixar) → contra-ataque → reposicionamento → nova entrada; a INICIATIVA troca de lutador a cada shot; ninguém para, ninguém volta à guarda parada, nenhum golpe "de pose". Os golpes não acertam em cheio o corpo (só no golpe final): resolvem em bloqueio, aparo, esquiva, giro, passagem cruzada ombro a ombro. ' +
              'Cada shot da luta tem: "camera" DINÂMICA (low fast push-in, low circular tracking around the fighters, whip pan, crash zoom, handheld rush, overhead spin, camera rushing toward the clash — NUNCA slow, static ou small amplitude), "anchor" (um dos 3 pontos fixos do lugar por onde a luta viaja, ex.: o portal, a lanterna de pedra, o pilar quebrado) e "cut" (a batida que corta para o próximo shot: "the lightning-lit spark burst", "the blade passing across the lens", "the shockwave of dust"). A 1ª cena de luta abre com um gancho visual (escuro rasgado por um relâmpago, uma faísca, uma chama); a última combinação termina num choque que ENCHE a tela de faíscas, fumaça ou luz para a transição. ' +
              'A "action" de cada shot narra os movimentos um a um, com a mão e a arma de cada um (a mesma mão e o mesmo tamanho de arma sempre), direção do corpo e reação ("RIN steps around the lantern and releases a high feint into a real diagonal cut, then a sweeping horizontal return; KAITO lowers the blade to intercept, sidesteps, lets the return scrape along his katana in a shower of sparks and snaps a short counter-cut from the opposite side"). Escreva como pedem os autores das LoRAs: diga QUEM ataca primeiro, ONDE o golpe pega, COMO o outro responde (aparo, desvio ou abaixar assimétricos) e POR QUE o próximo golpe nasce dali; o contato é lâmina contra lâmina ("the edge of one running down the length of the other"), não só "faíscas"; dano acumula (tronco curvado, guarda baixa); no anime, o "framing" começa pelo tamanho do plano e a altura da câmera ("low angle close shot") e só um corpo se move por vez dentro de cada batida. Falas na luta: no máximo 6 palavras, ditas DEPOIS que o golpe termina (diálogo longo só nas cenas "dialogo"). Chuva, faíscas, fogo, fumaça, pétalas e reflexos são batidas visuais. ' +
              'LoRAS DA CENA DE LUTA: em cada cena de luta, "loras" = até 4 ids desta lista, os que melhor servem àquela ação — combat (mão livre: socos, chutes, aparos e desvios assimétricos, dano que acumula) · weapon (armas brancas e lâminas de energia: ataque → contato → desvio → recuperação, floreios, giros) · gunfu (armas de fogo de perto: controle do cano, desarmes) · flow (camada de interação: iniciativa e resposta encadeadas, sem voltar à guarda parada) · tension (explosão e atrito em sequências curtas com reação forte) · kinetic (força do corpo inteiro: pé → quadril → tronco → ombro → golpe; contra o braço de macarrão) · vfx (poderes e energia: raios, cortes de energia, ondas de choque) · sakuga (só em ANIME: cortes e timing de anime de ação) · repair (giros rápidos e combos longos sem membros quebrados) · hitstop (peso do impacto: micro-congelamento no contato, o golpe "morde") · windup (golpe pesado: carga lenta e enrolada → soltura explosiva) · friction (pés que agarram o chão, freadas secas, sem deslizar). Combine a especialidade da ação (combat OU weapon OU gunfu) + 1 a 3 camadas (flow, tension, kinetic, hitstop, windup, friction, vfx, sakuga, repair); varie entre as cenas de luta. Cena de diálogo não leva "loras". ' +
              '`setting` com a luz e o clima da arena; `soundscape` com os impactos, passos, lâminas, roupas, vento e gritos (efeitos sonoros ricos: é o único som da luta); `music` sempre "N/A" (sem trilha musical).' + rules + fight + motion,
            video: 'O app monta o prompt ref2v, envia as folhas do elenco/arena/armas e acrescenta as LoRAs, os gatilhos e a direção de luta do tipo da cena. Nada a escrever à mão.',
            edit: 'Corte seco no impacto; SEM trilha musical, só os efeitos sonoros dos clipes e os de código nos momentos dramáticos; silêncio de meio segundo antes do golpe final; cartelas com nome e estilo de luta na primeira aparição; -14 LUFS.',
            review: 'Reprove: luta sem coreografia legível (golpes no ar, ninguém acerta); lutador ou arma duplicados; arma trocando de mão ou de dono; rosto ou roupa mudando; câmera sem variar; fala cortada; golpe final sem peso; personagem de marca existente.',
            metadata: 'Título com o confronto e a promessa ("X contra Y: …"), descrição com o gancho, tags de anime/luta/IA e aviso de conteúdo sintético.',
            thumbnail: 'Quadro do choque dos dois lutadores (golpe ou armas cruzadas), cores fortes, 2 a 4 palavras grandes.',
          },
          reviewCriteria: 'Encontro, desafio, luta, virada e golpe final; tipos de luta alternando; coreografia legível com contato e consequência; enquadramentos variados de anime/cinema; elenco e armas iguais em todas as cenas; sem duplicados; falas inteiras.',
          outputStyle: '⚔ Lutas épicas · anime, heróis e ação\n🗣 encontro → frases de desafio → luta → virada → golpe final\n🥋 1 a 4 tipos: mão livre · armas · gun-fu · poderes (alternando)\n🎛 LoRAs por cena: Combat BASE · Fight Flow · Weapon Combat · GUNFU · Motion Repair · CROWN VFX · Sakuga\n🎬 local: ação no MiniMax H3 Singularity V3 × 10Eros (Turbo Fusion, 8 passos), fala no UltraFrame\n🔊 sem trilha musical: só efeitos sonoros · nuvem: rotas snapgen.ai (Muse 2) e Guru Studio',
        };
        NS_SKILLS.push(lut as unknown as Skill);
        /* interpolação OPCIONAL (pedido do usuário): Acabamento → Fluidez 48/60/62 fps; a skill não liga sozinha */
        const r4 = JSON.parse(JSON.stringify(route));
        r4.id = 'drama-lutas-epicas';
        r4.name = 'Lutas épicas — Z-Image + MiniMax H3 UltraFrame com LoRAs de combate por cena (Wan2GP, local)';
        r4.description = 'Escreve o confronto, cria os lutadores/arenas/armas na Biblioteca (Z-Image, folhas de rosto) e gera cada clipe no MiniMax H3 UltraFrame com o conjunto de LoRAs do tipo de luta da cena.';
        for (const st of r4.steps) { if (st.id === 'script') st.label = 'Roteiro da luta (encontro, desafio, luta, virada, golpe final)'; }
        /* SEM TRILHA (usuário, 30/12: "peça para não gerar música e sim efeitos sonoros... Trilha sonora gerada é bem ruim"):
           as etapas de música saem da rota (e da dependência da montagem); o som da luta são os efeitos dos clipes + os de código */
        { const mids = r4.steps.filter((st: { kind: string }) => st.kind === 'music').map((st: { id: string }) => st.id);
          r4.steps = r4.steps.filter((st: { kind: string }) => st.kind !== 'music').map((st: { dependsOn?: string[] }) => ({ ...st, dependsOn: (st.dependsOn ?? []).filter((d) => !mids.includes(d)) })); }
        NS_ROUTES.push(r4);
        /* LUTAS NA NUVEM (usuário, 30/12: "que eu possa usar a skill com snapgen.ai e guru studio tb"): mesma skill, o vídeo da cena sai
           primeiro no serviço escolhido com as folhas do elenco/arena/armas como referência; o Wan2GP local (V3 + Pika) fica de reserva.
           Snapgen Muse Video 2: moderação de luta → o app reescreve o pedido em termos de coreografia e tenta de novo. */
        const cloud = (id: string, name: string, desc: string, b: Record<string, unknown>[], label: string) => {
          const r = JSON.parse(JSON.stringify(r4)); r.id = id; r.name = name; r.description = desc;
          for (const st of r.steps) if (st.kind === 'video') { st.bindings = [...b, ...(st.bindings ?? [])]; st.label = label; }
          NS_ROUTES.push(r);
        };
        cloud('drama-lutas-epicas-snapgen', 'Lutas épicas — Z-Image + Muse Video 2 no snapgen.ai (nuvem; Wan2GP de reserva)',
          'Mesma skill de lutas: lutadores/arenas/armas na Biblioteca (Z-Image) e cada clipe no Muse Video 2 do snapgen.ai com as folhas como referência; se a moderação barrar, o pedido é reescrito em termos de coreografia; o Wan2GP local fica de reserva.',
          [{ type: 'api', provider: 'snapgen', model: 'muse-2' }], 'Clipe da luta — snapgen.ai Muse Video 2 → Wan2GP local');
        cloud('drama-lutas-epicas-guru', 'Lutas épicas — Z-Image + MiniMax H3 no Guru Studio (nuvem; snapgen.ai e Wan2GP de reserva)',
          'Mesma skill de lutas: lutadores/arenas/armas na Biblioteca (Z-Image) e cada clipe no Guru Studio (MiniMax H3) com as folhas como referência; snapgen.ai Muse Video 2 e o Wan2GP local ficam de reserva.',
          [{ type: 'flow', site: 'guru', account: 'g1', model: 'hailuo-03' }, { type: 'api', provider: 'snapgen', model: 'muse-2' }], 'Clipe da luta — Guru Studio H3 → snapgen.ai Muse 2 → Wan2GP local');
        /* LUTA MISTA (usuário, 01/01): partes sem ação no UltraFrame local, partes de ação no snapgen.ai (Muse 2 ou Kling 4.5) */
        const mixed = (id: string, name: string, model: string, label: string) => {
          cloud(id, name, 'Mesma skill de lutas: cenas sem ação (encontro, diálogo, desfecho) no MiniMax H3 UltraFrame local (Wan2GP); cenas de ação (mão livre, armas, gun-fu, poderes) no ' + label + ' do snapgen.ai com as folhas como referência. Cada lado é reserva do outro.',
            [{ type: 'api', provider: 'snapgen', model }], 'Clipe da luta — ação: snapgen.ai ' + label + ' · sem ação: Wan2GP UltraFrame local');
          const r = NS_ROUTES.find((x) => x.id === id) as { steps: Array<{ kind: string; params?: Record<string, unknown> }> };
          for (const st of r.steps) if (st.kind === 'video') st.params = { ...(st.params ?? {}), hybridAction: true };
        };
        mixed('drama-lutas-epicas-misto-muse', 'Lutas épicas MISTO — UltraFrame local (sem ação) + Muse Video 2 no snapgen.ai (ação)', 'muse-2', 'Muse Video 2');
        mixed('drama-lutas-epicas-misto-kling', 'Lutas épicas MISTO — UltraFrame local (sem ação) + Kling 4.5 no snapgen.ai (ação)', 'kling-video-4-5-preview', 'Kling 4.5 Preview');
      }
    }
    /* HQ OU STORYBOARD: as páginas/quadros anexados definem composição, posições, olhares e falas (leitura de HQ do app);
       o padrão de série (gancho, planos mudando, cartelas, cor por sequência, movimento) e as mesmas ferramentas locais.
       Id com "storyboard" (história com elenco) e SEM "quadrinho"/"comic" (as cartelas de nome valem). */
    const hq = PORTABLE_SKILLS.find((x) => x.id === 'quadrinho-video-dialogos');
    const sb = PORTABLE_SKILLS.find((x) => x.id === 'storyboard-para-video');
    if (hq && !NS_SKILLS.some((x) => x.id === 'storyboard-serie-cinematografica')) {
      const both = `\n\nENTRADA: páginas de HQ (leia os painéis na ordem da HQ; mangá da direita para a esquerda) OU quadros de storyboard desenhados (com anotações de câmera, fala e ação: a câmera anotada vira o "camera" do plano). Folhas de personagem do usuário, quando houver, decidem rosto e roupa. A página/quadro é só GUIA de composição — nunca vira imagem do vídeo. Pode expandir: um painel vira 2 a 4 planos (situação, reação, insert, contraplano).`;
      const sk3 = JSON.parse(JSON.stringify(hq));
      Object.assign(sk3, {
        id: 'storyboard-serie-cinematografica', routeId: 'storyboard-serie-cinematografica', aspect: '16:9', durationSec: 60,
        nameCards: true, dramaSfx: true, faceSheets: true,
        name: 'Série cinematográfica — a partir de HQ ou storyboard (estilo DramaClaw) · Z-Image + MiniMax H3 UltraFrame local',
        description: 'Anexe páginas de HQ ou quadros de storyboard (e, se quiser, folhas de personagem): vira um episódio de série dramática falado, com gancho frio, planos mudando dentro de cada clipe, cartelas de nome e papel, cor por sequência e final em gancho. Folhas de rosto (close + 3/4) no Z-Image Turbo e clipes com fala no MiniMax H3 UltraFrame (Wan2GP, local). Sem ComfyUI.',
        global: String(hq.global ?? '') + both + rules,
        outputStyle: '🎬 Série cinematográfica · a partir de HQ ou storyboard\n🗂 páginas/quadros como guia de composição\n🎥 planos mudando dentro de cada clipe · cartelas de nome e papel\n🖼 folhas de rosto no Z-Image · MiniMax H3 UltraFrame local',
      });
      if (sk3.steps?.scene_plan) sk3.steps.scene_plan = String(sk3.steps.scene_plan) + both + rules + motion + (sb?.steps?.scene_plan ? `\n\nSTORYBOARD: ${String(sb.steps.scene_plan)}` : '');
      if (sk3.steps?.script) sk3.steps.script = String(sk3.steps.script) + both + rules;
      NS_SKILLS.push(sk3);
      const r3 = JSON.parse(JSON.stringify(NS_ROUTES.find((x) => x.id === 'drama-serie-cinematografica') ?? route));
      r3.id = 'storyboard-serie-cinematografica';
      r3.name = 'Série cinematográfica de HQ/storyboard — Z-Image + MiniMax H3 UltraFrame (Wan2GP, local)';
      r3.description = 'Lê as páginas/quadros anexados, cria o elenco/cenários/objetos na Biblioteca (Z-Image, folhas de rosto) e gera cada clipe com fala no MiniMax H3 UltraFrame (Wan2GP), com a página como guia.';
      for (const st of r3.steps) if (st.id === 'script') st.label = 'Leitura das páginas/quadros → roteiro do episódio (cartelas e falas)';
      NS_ROUTES.push(r3);
    }
  }
}

/* QUADRINHO EM EPISÓDIOS: HQ → micro-série 9:16 (episódios de 60–180 s cortados nas reviravoltas, com prévia, recapitulação
   narrada pela protagonista em pensamento e gancho) + compilação 16:9 para o YouTube com os mesmos clipes (episodes.ts). */
if (!NS_SKILLS.some((s) => s.id === 'quadrinho-episodios')) {
  NS_SKILLS.push({
 "id": "quadrinho-episodios",
 "name": "Quadrinho em episódios — 9:16 (TikTok/Instagram/Facebook) com gancho e recapitulação + compilação 16:9 (YouTube)",
 "description": "Transforma as páginas de uma HQ numa micro-série vertical realista falada em pt-BR: episódios de 60 a 180 s divididos pelas reviravoltas, cada um com prévia do momento mais forte, recapitulação narrada em pensamento pela protagonista (voz clonada do clipe: OmniVoice no ComfyUI ou no Wan2GP) e gancho final; e a compilação 16:9 para o YouTube com os mesmos clipes, sem prévias nem recapitulações.",
 "global": "Você adapta uma HISTÓRIA EM QUADRINHOS para um curta live-action. As páginas anexadas (001, 002…) são o **storyboard**: definem quem está à esquerda/direita, em primeiro plano ou ao fundo, a altura da câmera, o enquadramento, os olhares e as ações. **As referências de elenco decidem rostos e roupas — nunca o desenho.** A página entra no vídeo só como guia de composição (`panel`), jamais como quadro ou identidade.\n\nContrato da adaptação:\n1. Leia os painéis da esquerda para a direita e de cima para baixo (P01, P02…). Texto ilegível: não invente.\n2. **Sem narrador**: as legendas de narração da HQ viram AÇÃO e IMAGEM, ou uma fala curta de um personagem quando indispensável. Os balões viram falas pt-BR naturais (pode encurtar e reorganizar; não invente fatos).\n3. **Mais dinâmico que a HQ**: um painel pode virar vários planos (insert, reação, contraplano); painéis de narração viram planos de ação sem fala.\n4. **Hook**: a cena 1 abre no momento de maior tensão da HQ (ex.: o flagra, a traição, a revelação) em 3 s, e só depois volta ao começo se a HQ for em flashback.\n5. Sem personagens, lugares ou eventos que não estejam na HQ (figurantes só desfocados ao fundo, quando o painel mostra).\n\n### Ritmo e linguagem (medidos em dramas de referência com 0,2 a 5 milhões de views)\n\n- **Planos**: mediana de **2 a 4 s** (dramas com IA de melhor desempenho: 1,8 s, 2,0 s e 3,9 s). Insert/detalhe de **1 a 1,5 s**; plano de situação de **3 a 6 s**; **nenhum plano acima de 6 s**. Cerca de 15 a 25 planos por minuto.\n- **Gramática**: plano de situação curto → **plano/contraplano** em close ou plano médio, **um plano por fala**; quem fala pode dividir o quadro com quem escuta (plano a dois, por cima do ombro, os dois de perfil frente a frente) — **só quem fala sozinho em quadro APENAS no telefonema** (regra abaixo); reação do outro personagem num novo plano; plano por cima do ombro e plano a dois de vez em quando; insert do objeto da trama (dinheiro, carteira, anel, carta, relógio).\n- **Telefonema** (telefone fixo de fio, celular, interfone): cada interlocutor está no SEU lugar. Faça **um plano para cada um**, só quem fala em quadro, com o fone no ouvido, cortando de um lugar para o outro; os dois **nunca** aparecem no mesmo plano nem na mesma sala, e sem tela dividida. Na ação em inglês, escreva o telefone (\"holding the corded telephone handset\") e o lugar de cada um.\n- **Hook**: a cena 1 abre nos **3 primeiros segundos** com um detalhe visual de conflito que funciona sem som (mão, objeto, porta, olhar de choque) e logo a fala mais forte. Nada de apresentação.\n- **Fala**: falas de **5 a 12 palavras**, frases curtas e naturais; **cerca de 20 palavras a cada 10 s** (nunca mais de 27); fala em ~60 % do tempo, pausas de ~0,5 s entre falas; nem todo plano tem fala (reação, insert).\n- **Escalada**: três golpes no protagonista nos primeiros 30 s; um pico emocional a cada 15 a 30 s; vilão claro.\n- **Final**: os últimos 5 s terminam numa **pergunta em uma frase** (reconhecimento, revelação, inversão de poder, confissão) — nunca numa cena resolvida.\n- **Visual**: fotorrealismo cinematográfico, profundidade de campo curta, contraste quente/frio, figurino e cores sempre iguais; sem texto, letreiro ou balão na imagem; legenda só se o projeto pedir (padrão: sem legenda).\n\n### Elenco, referências e clones\n\n- A bíblia fixa para cada personagem: **idade → compleição → pele → rosto → olhos → cabelo (cor, comprimento, penteado) → ROUPA COM CORES → marcas**, e a voz (idade, tom, timbre, ritmo). Cenários e objetos importantes também entram na bíblia.\n- O app gera para cada item uma **referência única** (personagem: UMA figura de frente, corpo inteiro; cenário: plano geral sem pessoas; objeto: o objeto sozinho) e grava na biblioteca como capa do item. Folhas de várias vistas só servem de identidade para gerar essa referência — **nunca vão direto para o vídeo** (o ref2video clona o personagem).\n- Em cada plano, diga **quantas pessoas estão em quadro**; **cada personagem aparece uma única vez** (sem duplicatas, gêmeos, reflexos ou cópias). Só quem aparece no plano recebe referência; nome citado só na fala não entra em quadro.\n\n### Planos do MiniMax H3 (o app monta o prompt)\n\nNo plano de cenas, cada cena é UM clipe de **2 a 10 s** com 1 a 5 planos em `shots` (tempo, enquadramento, câmera, ação em INGLÊS com nomes em MAIÚSCULAS, posição e cor da roupa, quem fala, fala em pt-BR e identidade vocal em inglês na primeira fala). Preencha também `location`, `props`, `setting`, `soundscape` e `music: \"N/A\"`. O app transforma isso no prompt ref2v Full-Reference de uma linha (`[Shot N]`, `At MM:SS.mmm`, `(S1)`, `<d>[Portuguese] …</d>`, `overall_soundscape`, `non_diegetic_music`) e envia as referências como `<Picture N>`. Não escreva o prompt do modelo à mão.\n\n### EPISÓDIOS (micro-série vertical)\n- **TODAS as páginas viram episódios**: do primeiro ao último painel, sem resumir nem pular nada — a série tem quantos episódios a HQ pedir.\n- A HQ vira uma **série de episódios 9:16 de 60 a 180 s** para TikTok, Instagram e Facebook. **Divida pelas REVIRAVOLTAS, não pelo número de páginas**: cada episódio termina num gancho (revelação, ameaça, pergunta, inversão) que obriga a ver o próximo; o último fecha com o desfecho da HQ (ou o gancho para a próxima leva de páginas).\n- **Narradora/narrador = a PROTAGONISTA em PENSAMENTO**: as legendas de narração da HQ viram a voz interior dela (planos com `\"thought\": true`, boca fechada) — irônica, curta, em primeira pessoa. Os balões viram falas. (Isto substitui a regra \"sem narrador\" acima.)\n- Ritmo mais dinâmico que um curta: planos de 1,5 a 4 s, uma virada a cada 15–20 s, e nenhum trecho morno — corte o que não empurra a trama.\n- O app monta, para cada episódio, uma **prévia de 2,5 s** (o momento mais forte do episódio) antes de tudo e, do episódio 2 em diante, uma **recapitulação de até 5 s** com cenas do episódio anterior e a protagonista narrando em pensamento. Na compilação 16:9 do YouTube entram só os clipes, sem prévias nem recapitulações.",
 "steps": {
  "script": "TODAS AS PÁGINAS: adapte TODOS os painéis de TODAS as páginas anexadas, do primeiro ao último — nenhum painel, fala ou acontecimento fica de fora e nada é resumido; a série tem tantos episódios quantos a HQ pedir (a duração total do projeto já foi calculada pelo número de páginas). Escreva o roteiro como **diálogo de cena**, na ordem dos painéis: `## P01 (001.jpg - painel 1)` + uma linha por fala `NOME: fala` + `(ação)` curta quando necessário. Comece pelo hook (o painel mais forte primeiro, se a HQ permitir). Falas de 5–12 palavras; ~20 palavras por 10 s. Narração da HQ vira ação entre parênteses. Total ≈ duração do projeto.\n\nMarque com `## EPISÓDIO N` onde cada episódio começa (na virada) e termine cada um num gancho. A narração da HQ vira PENSAMENTO da protagonista: `NOME (pensamento): …`.",
  "bible": "Crie em `assets/assets.md` a seção `## Personagens fixos` com uma linha por personagem `- **NOME**: <idade> years old, <compleição>, <pele>, <rosto>, <olhos>, <cabelo>, <ROUPA COM CORES da HQ>, <marcas>` em INGLÊS (copie figurino e cores da HQ; época da HQ), e `## Vozes` com `- **NOME**: <voz em pt-BR>`. Só personagens que aparecem nos painéis.",
  "sets": "Em `assets/sets.md`: `## Cenários` (lugares que se repetem: escritório, apartamento, clube, carro…) e `## Objetos` (só os importantes para a trama: carta, jornal, telefone…), cada um com descrição visual em INGLÊS (época, materiais, cores, luz).",
  "scene_plan": "TODAS AS PÁGINAS: adapte TODOS os painéis de TODAS as páginas anexadas, do primeiro ao último — nenhum painel, fala ou acontecimento fica de fora e nada é resumido; a série tem tantos episódios quantos a HQ pedir (a duração total do projeto já foi calculada pelo número de páginas). Uma cena por momento da HQ (1 a 3 cenas por painel), cada uma um clipe de 2 a 10 s com `shots`. Em cada cena, `panel` = arquivo da página (ex.: \"003.jpg\") e `panelNote` = qual painel. Respeite enquadramento, posições e olhares do painel no primeiro plano da cena; os planos seguintes cobrem reação, insert e contraplano.\n\nEPISÓDIOS — em CADA cena preencha `\"part\"` = número do episódio (1, 2, 3…; cresce em ordem; cada episódio soma 60 a 180 s). A ÚLTIMA cena de cada episódio é o gancho (corte seco no instante da revelação). Marque `\"hook\": true` em UMA cena por episódio: o momento mais forte dele (vira a prévia de 2,5 s do começo; nunca a última cena do episódio). Na PRIMEIRA cena de cada episódio a partir do 2º, escreva `\"recap\"`: UMA frase de 8 a 14 palavras, pensamento da protagonista em primeira pessoa resumindo o episódio anterior com ironia ou tensão (ex.: \"Ontem meu marido morto abriu os olhos… e hoje herdei uma dívida.\"). Narração da HQ = pensamento da protagonista (`\"thought\": true` no plano, `speaker` = ela).",
  "video": "O app monta o prompt ref2v e envia as referências (elenco em quadro, cenário, objetos, página). Nada a escrever à mão.",
  "subtitles": "Só se o projeto tiver legendas ligadas: grande, no máximo 2 linhas, na zona segura, com a fala exata. Padrão: sem legenda.",
  "edit": "Corte seco entre clipes; música emocional a 2% do volume, bem abaixo das falas (silêncio no golpe); legenda só se o projeto pedir; -14 LUFS. Depois da montagem o app corta os episódios (out/episodios/episodio-N.mp4) com prévia, recapitulação narrada e \"CONTINUA NO EPISÓDIO N+1\", e grava a compilação 16:9 (out/partes/compilado-youtube.mp4 + capítulos).",
  "review": "Reprove: hook depois de 3 s; plano acima de 6 s; duas falas no mesmo plano; personagem clonado/duplicado; rosto, idade ou cor de roupa diferentes entre cenas; fala trocada de idioma ou lida da rubrica; texto na imagem; painel fora de ordem. Reprove também: episódio fora de 60–180 s; episódio que não termina em gancho; cena sem \"part\"; episódio 2+ sem \"recap\".",
  "metadata": "Título com o conflito e curiosidade (sem clickbait vazio); descrição com o gancho nas duas primeiras linhas; aviso de conteúdo gerado por IA. Gere título e descrição pensando na série: \"Ep. N\" no título e o gancho do episódio.",
  "thumbnail": "Close de tensão do próprio vídeo (dois rostos em conflito), 3 a 5 palavras grandes em pt-BR, cores fortes, sem texto da HQ."
 },
 "appearance": "custom",
 "routeId": "quadrinho-episodios",
 "aspect": "9:16",
 "language": "pt-BR",
 "presentation": "generated",
 "durationSec": 360,
 "mediaSources": [
  "user_media"
 ],
 "mixSources": [
  "ai"
 ],
 "scriptEnding": "next",
 "multiVoice": true,
 "reviewCriteria": "Episódios de 60 a 180 s divididos nas reviravoltas; cada episódio termina em gancho; prévia (hook) marcada em cada episódio; recapitulação em pensamento da protagonista do episódio 2 em diante; narração da HQ como pensamento da protagonista; planos de 1,5 a 4 s; rostos no centro do quadro vertical; nenhum personagem clonado; identidade e roupas iguais em todas as cenas; fala em pt-BR; sem texto na imagem.",
 "outputStyle": "📚 HQ → micro-série vertical falada (pt-BR)\n🪝 Episódios de 60–180 s cortados nas reviravoltas · prévia de 2,5 s · gancho no fim\n🧠 Protagonista narra em pensamento · recapitulação de até 5 s com a voz dela (OmniVoice)\n📱 9:16 TikTok/Instagram/Facebook + 🖥 compilação 16:9 YouTube (mesmos clipes)"
} as unknown as (typeof NS_SKILLS)[number]);
  NS_ROUTES.push({
 "id": "quadrinho-episodios",
 "name": "Quadrinho em episódios — 9:16 com gancho e recapitulação + compilação 16:9",
 "description": "HQ → episódios verticais de 60 a 180 s (prévia, recapitulação narrada pela protagonista, gancho) para TikTok/Instagram/Facebook e compilação 16:9 para o YouTube com os mesmos clipes.",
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
   "label": "Episódios: cenas com planos, part (episódio), hook (prévia) e recap (pensamento)",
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
   "label": "Clipe com fala — Guru Studio (1º) · MiniMax H3 UltraFrame ref2v (ComfyUI) · Taomate ref2v",
   "scope": "scene",
   "onlySceneKinds": [
    "video"
   ],
   "onFail": "skip",
   "bindings": [
    {
     "type": "flow",
     "site": "guru",
     "account": "g1",
     "model": "hailuo-03"
    },
     {
      "type": "comfyui",
      "server": "local",
      "workflow": "minimax-h3-ultraframe-ref2v.json"
     },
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
    "episodes": true,
    "compilation16x9": true
   },
   "retry": {
    "max": 2,
    "backoffMs": 1500
   },
   "timeoutSec": 1800,
   "id": "edit",
   "kind": "edit",
   "label": "Montagem + episódios 9:16 (prévia, recapitulação narrada) + compilação 16:9",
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
} as unknown as (typeof NS_ROUTES)[number]);
}

/* CLONAR VÍDEO em duas passadas: o Motion Control do Guru refaz o movimento com o personagem novo (Kling) e a LoRA de
   troca de personagem do MiniMax H3 no Wan2GP (h3_character_swap, Ref2VA) refaz o clone em janelas de 8 s com a foto
   anexada como <Picture 1> — o movimento vem do Kling, a cara do personagem vem do H3. */
/* CLONAR VÍDEO só com o MiniMax H3 (Wan2GP): a LoRA de troca troca o personagem direto no vídeo anexado — sem Guru e sem
   quadro editado; uma passada por personagem; o revisor (harness do projeto) diz quem sai e quem fica */
if (!NS_ROUTES.some((r) => r.id === 'clonar-video-h3-wan2gp')) {
  NS_ROUTES.push({
    id: 'clonar-video-h3-wan2gp',
    name: 'Clonar vídeo: só MiniMax H3 (troca de personagem no Wan2GP)',
    description: 'O MiniMax H3 Ref2VA com a LoRA de troca de personagem do Wan2GP (h3_character_swap) troca o personagem direto no vídeo anexado, em janelas de até 8 s, com a foto anexada como referência; uma passada por personagem trocado. Sem Guru, sem quadro editado. O som é o do original.',
    videoTypes: ['custom'],
    steps: [
      { id: 'edit', kind: 'edit', label: 'Troca de personagem no MiniMax H3 (LoRA character swap no Wan2GP) direto no vídeo original', scope: 'project', dependsOn: [], enabled: true,
        params: { source: 'original', windowSec: 8 },
        retry: { max: 2, backoffMs: 30000 }, timeoutSec: 21600, bindings: [{ type: 'builtin', tool: 'h3-character-swap' }] },
      { id: 'metadata', kind: 'metadata', label: 'Título, descrição e tags', scope: 'project', dependsOn: ['edit'], enabled: true, params: {}, retry: { max: 1, backoffMs: 1000 }, timeoutSec: 900, optional: true, onFail: 'skip',
        bindings: [{ type: 'harness', harness: 'antigravity', model: 'gemini-4-hydrogen-low' }, { type: 'harness', harness: 'auto' }] },
      { id: 'thumbnail', kind: 'thumbnail', label: 'Thumbnail (quadro do clone)', scope: 'project', dependsOn: ['edit', 'metadata'], enabled: true, params: {}, retry: { max: 1, backoffMs: 1000 }, timeoutSec: 900, optional: true, onFail: 'skip',
        bindings: [{ type: 'builtin', tool: 'frame-thumbnail' }] },
    ],
  } as unknown as (typeof NS_ROUTES)[number]);
}

/* CLONAR VÍDEO em trechos de 5 s no MiniMax H3 Ref2VA UltraFrame (Wan2GP): cada trecho é um pedido separado com a foto de
   TODOS os personagens que aparecem nele, e os trechos são emendados com o som original — ideia do usuário (gatos na
   cozinha, 27/12): troca dois ou mais personagens sem LoRA, sem passadas e sem colagem por recorte */
if (!NS_ROUTES.some((r) => r.id === 'clonar-video-h3-ultraframe-trechos')) {
  NS_ROUTES.push({
    id: 'clonar-video-h3-ultraframe-trechos',
    name: 'Clonar vídeo: MiniMax H3 Ref2VA UltraFrame em trechos de 5 s (Wan2GP, vários personagens)',
    description: 'O vídeo anexado é cortado em trechos de ~5 s (sem atravessar cortes). Para cada trecho, o revisor (harness do projeto) diz quais personagens aparecem e o MiniMax H3 Ref2VA Pruned DWD UltraFrame do Wan2GP refaz o trecho com a foto anexada de cada um deles no mesmo pedido ("o gato laranja vira o da foto 1, o rajado o da foto 2"). Os trechos são emendados com o som original. Anexe uma foto por personagem novo, com a nota "Nome, no lugar do …".',
    videoTypes: ['custom'],
    steps: [
      { id: 'edit', kind: 'edit', label: 'Troca dos personagens em trechos de 5 s (MiniMax H3 Ref2VA UltraFrame no Wan2GP)', scope: 'project', dependsOn: [], enabled: true,
        params: { source: 'original', swapMode: 'chunks', chunkSec: 5, chunkModel: 'minimax_h3_ref2va_pruned_ultraframe' },
        retry: { max: 2, backoffMs: 30000 }, timeoutSec: 21600, bindings: [{ type: 'builtin', tool: 'h3-character-swap' }] },
      { id: 'metadata', kind: 'metadata', label: 'Título, descrição e tags', scope: 'project', dependsOn: ['edit'], enabled: true, params: {}, retry: { max: 1, backoffMs: 1000 }, timeoutSec: 900, optional: true, onFail: 'skip',
        bindings: [{ type: 'harness', harness: 'antigravity', model: 'gemini-4-hydrogen-low' }, { type: 'harness', harness: 'auto' }] },
      { id: 'thumbnail', kind: 'thumbnail', label: 'Thumbnail (quadro do clone)', scope: 'project', dependsOn: ['edit', 'metadata'], enabled: true, params: {}, retry: { max: 1, backoffMs: 1000 }, timeoutSec: 900, optional: true, onFail: 'skip',
        bindings: [{ type: 'builtin', tool: 'frame-thumbnail' }] },
    ],
  } as unknown as (typeof NS_ROUTES)[number]);
}

/* CLONAR VÍDEO com TROCA CONTÍNUA (pedido do usuário, 02/01, a partir do workflow "MiniMax Multi Character Swap Official"):
   o vídeo inteiro num pedido só, com as janelas deslizantes do Wan2GP (cada janela continua da anterior = coerência temporal),
   todos os personagens de uma vez, LoRA h3_character_swap_v1.5 + acelerador de 4 passos no Singularity V2 (contModel 'pika' = Pika H3 Flex) */
if (!NS_ROUTES.some((r) => r.id === 'clonar-video-h3-troca-continua')) {
  NS_ROUTES.push({
    id: 'clonar-video-h3-troca-continua',
    name: 'Clonar vídeo: MiniMax H3 troca contínua (Singularity V2 + Character Swap v1.5, 4 passos, vários personagens)',
    description: 'O vídeo inteiro (até ~30 s) num pedido só ao MiniMax H3 no Wan2GP, em janelas deslizantes que continuam uma da outra — o personagem novo não se perde entre as janelas. Troca até 4 personagens de uma vez (cada foto anexada é um personagem; o revisor do projeto diz quem sai), com a LoRA H3 Character Swap v1.5 e o acelerador de 4 passos no Singularity V2 Ref2VA Pruned. Som do original.',
    videoTypes: ['custom'],
    steps: [
      { id: 'edit', kind: 'edit', label: 'Troca contínua dos personagens (MiniMax H3 Singularity V2 + Character Swap v1.5 no Wan2GP)', scope: 'project', dependsOn: [], enabled: true,
        params: { source: 'original', swapMode: 'continuous', contModel: 'singularity-v2', steps: 4, windowSec: 8, overlapFrames: 18 },
        retry: { max: 1, backoffMs: 30000 }, timeoutSec: 21600, bindings: [{ type: 'builtin', tool: 'h3-character-swap' }] },
      { id: 'metadata', kind: 'metadata', label: 'Título, descrição e tags', scope: 'project', dependsOn: ['edit'], enabled: true, params: {}, retry: { max: 1, backoffMs: 1000 }, timeoutSec: 900, optional: true, onFail: 'skip',
        bindings: [{ type: 'harness', harness: 'antigravity', model: 'gemini-4-hydrogen-low' }, { type: 'harness', harness: 'auto' }] },
      { id: 'thumbnail', kind: 'thumbnail', label: 'Thumbnail (quadro do clone)', scope: 'project', dependsOn: ['edit', 'metadata'], enabled: true, params: {}, retry: { max: 1, backoffMs: 1000 }, timeoutSec: 900, optional: true, onFail: 'skip',
        bindings: [{ type: 'builtin', tool: 'frame-thumbnail' }] },
    ],
  } as unknown as (typeof NS_ROUTES)[number]);
}
/* CLONAR VÍDEO em trechos com o PIKA H3 Flex Ref2VA (6 passos, sampler Pika Re-noise) sobre o H3 Ref2VA base — alternativa
   pedida pelo usuário (01/01): teste no reel 03 deu a mesma qualidade do Eros v3 e mais rápido */
if (!NS_ROUTES.some((r) => r.id === 'clonar-video-h3-pika-trechos')) {
  NS_ROUTES.push({
    id: 'clonar-video-h3-pika-trechos',
    name: 'Clonar vídeo: MiniMax H3 + Pika H3 Flex em trechos de 5 s (Wan2GP, 6 passos, vários personagens)',
    description: 'Igual à rota de trechos do UltraFrame, mas cada trecho é refeito no MiniMax H3 Ref2VA base com o adaptador Pika H3 Flex Ref2VA (6 passos, sampler Pika Re-noise), com a foto de todos os personagens que aparecem nele. A troca é conferida em 2 quadros de cada trecho. Os trechos são emendados com o som original.',
    videoTypes: ['custom'],
    steps: [
      { id: 'edit', kind: 'edit', label: 'Troca dos personagens em trechos de 5 s (MiniMax H3 + Pika H3 Flex no Wan2GP)', scope: 'project', dependsOn: [], enabled: true,
        params: { source: 'original', swapMode: 'chunks', chunkSec: 5, chunkModel: 'pika' },
        retry: { max: 2, backoffMs: 30000 }, timeoutSec: 21600, bindings: [{ type: 'builtin', tool: 'h3-character-swap' }] },
      { id: 'metadata', kind: 'metadata', label: 'Título, descrição e tags', scope: 'project', dependsOn: ['edit'], enabled: true, params: {}, retry: { max: 1, backoffMs: 1000 }, timeoutSec: 900, optional: true, onFail: 'skip',
        bindings: [{ type: 'harness', harness: 'antigravity', model: 'gemini-4-hydrogen-low' }, { type: 'harness', harness: 'auto' }] },
      { id: 'thumbnail', kind: 'thumbnail', label: 'Thumbnail (quadro do clone)', scope: 'project', dependsOn: ['edit', 'metadata'], enabled: true, params: {}, retry: { max: 1, backoffMs: 1000 }, timeoutSec: 900, optional: true, onFail: 'skip',
        bindings: [{ type: 'builtin', tool: 'frame-thumbnail' }] },
    ],
  } as unknown as (typeof NS_ROUTES)[number]);
}

if (!NS_ROUTES.some((r) => r.id === 'clonar-video-guru-h3')) {
  NS_ROUTES.push({
    id: 'clonar-video-guru-h3',
    name: 'Clonar vídeo: Guru Motion Control + troca de personagem no MiniMax H3 (Wan2GP)',
    description: '1) O vídeo anexado vai ao Motion Control do Guru (Kling Character to Video) com o quadro em que o personagem novo já está no lugar. 2) O MiniMax H3 Ref2VA com a LoRA de troca de personagem do Wan2GP (h3_character_swap) troca o personagem direto no vídeo ORIGINAL, em janelas de até 8 s, com a foto anexada como referência; o vídeo final é o do H3 e out/comparacao-guru-h3.mp4 mostra os dois lado a lado. O som é o do original.',
    videoTypes: ['custom'],
    steps: [
      { id: 'frames', kind: 'free', label: 'Quadros com o personagem novo (Qwen Image Swap no Wan2GP)', scope: 'project', dependsOn: [], enabled: true,
        params: { maxSec: 60, frameAt: 'auto', frameEditors: ['wan2gp-qwen-swap', 'flow'], batchPhase: 'frames' },
        retry: { max: 2, backoffMs: 30000 }, timeoutSec: 7200, bindings: [{ type: 'builtin', tool: 'guru-motion-frames' }] },
      { id: 'motion', kind: 'free', label: 'Motion Control no Guru (movimento do original com o personagem novo)', scope: 'project', dependsOn: ['frames'], enabled: true,
        params: { projectId: 59260, maxSec: 60, frameAt: 'auto', ratio: 'Auto', frameEditors: ['wan2gp-qwen-swap', 'flow'], windowTimeoutMin: 60, output: 'out/guru-motion/clone-guru.mp4' },
        retry: { max: 2, backoffMs: 30000 }, timeoutSec: 21600, bindings: [{ type: 'builtin', tool: 'guru-motion' }] },
      { id: 'edit', kind: 'edit', label: 'Troca de personagem no MiniMax H3 sobre o vídeo ORIGINAL (LoRA character swap no Wan2GP) + comparação com o Guru', scope: 'project', dependsOn: ['motion'], enabled: true,
        params: { source: 'original', compareWith: 'out/guru-motion/clone-guru.mp4', windowSec: 8 },
        retry: { max: 2, backoffMs: 30000 }, timeoutSec: 21600, bindings: [{ type: 'builtin', tool: 'h3-character-swap' }] },
      { id: 'metadata', kind: 'metadata', label: 'Título, descrição e tags', scope: 'project', dependsOn: ['edit'], enabled: true, params: {}, retry: { max: 1, backoffMs: 1000 }, timeoutSec: 900, optional: true, onFail: 'skip',
        bindings: [{ type: 'harness', harness: 'antigravity', model: 'gemini-4-hydrogen-low' }, { type: 'harness', harness: 'auto' }] },
      { id: 'thumbnail', kind: 'thumbnail', label: 'Thumbnail (quadro do clone)', scope: 'project', dependsOn: ['edit', 'metadata'], enabled: true, params: {}, retry: { max: 1, backoffMs: 1000 }, timeoutSec: 900, optional: true, onFail: 'skip',
        bindings: [{ type: 'builtin', tool: 'frame-thumbnail' }] },
    ],
  } as unknown as (typeof NS_ROUTES)[number]);
}

/* CLONAR VÍDEO pelo Motion Control do Guru (Kling Character to Video, fila ilimitada, 1 por vez na conta):
   o vídeo anexado dá o movimento; o quadro com o personagem novo (anexado, Flow ou Wan2GP) dá quem aparece e o cenário. */
if (!NS_ROUTES.some((r) => r.id === 'clonar-video-guru-motion')) {
  NS_ROUTES.push({
    id: 'clonar-video-guru-motion',
    name: 'Clonar vídeo com o Motion Control do Guru (Kling Character to Video, ilimitado)',
    description: 'O vídeo anexado vai ao Motion Control do Guru (hubguru.ferramentasguru.com/motion-control-project/59260) com o quadro em que o personagem novo já está no lugar (quadro editado anexado, Google Flow ou Wan2GP). O Kling refaz os movimentos com o personagem novo, em trechos de 10 s (um por vez na conta, 5 a 12 min cada), emendados com o som do original. Não gasta o limite diário nem a GPU local.',
    videoTypes: ['custom'],
    steps: [
      { id: 'frames', kind: 'free', label: 'Quadros com o personagem novo (Qwen Image Swap no Wan2GP)', scope: 'project', dependsOn: [], enabled: true,
        params: { maxSec: 60, frameAt: 'auto', frameEditors: ['wan2gp-qwen-swap', 'flow'], batchPhase: 'frames' },
        retry: { max: 2, backoffMs: 30000 }, timeoutSec: 7200, bindings: [{ type: 'builtin', tool: 'guru-motion-frames' }] },
      { id: 'edit', kind: 'edit', label: 'Motion Control no Guru (vídeo original + quadro com o personagem novo)', scope: 'project', dependsOn: ['frames'], enabled: true,
        params: { projectId: 59260, maxSec: 60, frameAt: 'auto', ratio: 'Auto', frameEditors: ['wan2gp-qwen-swap', 'flow'], windowTimeoutMin: 60 },
        retry: { max: 2, backoffMs: 30000 }, timeoutSec: 21600, bindings: [{ type: 'builtin', tool: 'guru-motion' }] },
      { id: 'metadata', kind: 'metadata', label: 'Título, descrição e tags', scope: 'project', dependsOn: ['edit'], enabled: true, params: {}, retry: { max: 1, backoffMs: 1000 }, timeoutSec: 900, optional: true, onFail: 'skip',
        bindings: [{ type: 'harness', harness: 'antigravity', model: 'gemini-4-hydrogen-low' }, { type: 'harness', harness: 'auto' }] },
      { id: 'thumbnail', kind: 'thumbnail', label: 'Thumbnail (quadro do clone)', scope: 'project', dependsOn: ['edit', 'metadata'], enabled: true, params: {}, retry: { max: 1, backoffMs: 1000 }, timeoutSec: 900, optional: true, onFail: 'skip',
        bindings: [{ type: 'builtin', tool: 'frame-thumbnail' }] },
    ],
  } as unknown as (typeof NS_ROUTES)[number]);
}
