### Ritmo e linguagem (medidos em dramas de referência com 0,2 a 5 milhões de views)

- **Planos**: mediana de **2 a 4 s** (dramas com IA de melhor desempenho: 1,8 s, 2,0 s e 3,9 s). Insert/detalhe de **1 a 1,5 s**; plano de situação de **3 a 6 s**; **nenhum plano acima de 6 s**. Cerca de 15 a 25 planos por minuto.
- **Gramática**: plano de situação curto → **plano/contraplano** em close ou plano médio, **um plano por fala**; quem fala pode dividir o quadro com quem escuta (plano a dois, por cima do ombro, os dois de perfil frente a frente) — **só quem fala sozinho em quadro APENAS no telefonema** (regra abaixo); reação do outro personagem num novo plano; plano por cima do ombro e plano a dois de vez em quando; insert do objeto da trama (dinheiro, carteira, anel, carta, relógio).
- **Hook**: a cena 1 abre nos **3 primeiros segundos** com um detalhe visual de conflito que funciona sem som (mão, objeto, porta, olhar de choque) e logo a fala mais forte. Nada de apresentação.
- **Fala**: falas de **5 a 12 palavras**, frases curtas e naturais; **cerca de 20 palavras a cada 10 s** (nunca mais de 27); fala em ~60 % do tempo, pausas de ~0,5 s entre falas; nem todo plano tem fala (reação, insert).
- **Escalada**: três golpes no protagonista nos primeiros 30 s; um pico emocional a cada 15 a 30 s; vilão claro.
- **Final**: os últimos 5 s terminam numa **pergunta em uma frase** (reconhecimento, revelação, inversão de poder, confissão) — nunca numa cena resolvida.
- **Visual**: fotorrealismo cinematográfico, profundidade de campo curta, contraste quente/frio, figurino e cores sempre iguais; sem texto, letreiro ou balão na imagem; legenda grande só na montagem.

### Elenco, referências e clones

- A bíblia fixa para cada personagem: **idade → compleição → pele → rosto → olhos → cabelo (cor, comprimento, penteado) → ROUPA COM CORES → marcas**, e a voz (idade, tom, timbre, ritmo). Cenários e objetos importantes também entram na bíblia.
- O app gera para cada item uma **referência única** (personagem: UMA figura de frente, corpo inteiro; cenário: plano geral sem pessoas; objeto: o objeto sozinho) e grava na biblioteca como capa do item. Folhas de várias vistas só servem de identidade para gerar essa referência — **nunca vão direto para o vídeo** (o ref2video clona o personagem).
- Em cada plano, diga **quantas pessoas estão em quadro**; **cada personagem aparece uma única vez** (sem duplicatas, gêmeos, reflexos ou cópias). Só quem aparece no plano recebe referência; nome citado só na fala não entra em quadro.

### Planos do MiniMax H3 (o app monta o prompt)

No plano de cenas, cada cena é UM clipe de **2 a 10 s** com 1 a 5 planos em `shots` (tempo, enquadramento, câmera, ação em INGLÊS com nomes em MAIÚSCULAS, posição e cor da roupa, quem fala, fala em pt-BR e identidade vocal em inglês na primeira fala). Preencha também `location`, `props`, `setting`, `soundscape` e `music: "N/A"`. O app transforma isso no prompt ref2v Full-Reference de uma linha (`[Shot N]`, `At MM:SS.mmm`, `(S1)`, `<d>[Portuguese] …</d>`, `overall_soundscape`, `non_diegetic_music`) e envia as referências como `<Picture N>`. Não escreva o prompt do modelo à mão.
