import type { Project } from '../shared/types';

/*
 * SÉRIE DE MICRODRAMA (skill "microdrama-serie"): episódios de 1–2 min, cada um com GANCHO → REVIRAVOLTA → GANCHO,
 * no "binge loop" (quem vê o Ep. 1 procura o 2, o 3…). O usuário escolhe a FÓRMULA (as que dominam os apps de short
 * drama) e o app gera um episódio por vez: o próximo começa no ÚLTIMO QUADRO do vídeo anterior (a cena 1 do novo
 * episódio parte dessa imagem) e o roteiro recebe o resumo do que já aconteceu + o gancho deixado.
 * Funções puras (prompts e dados do próximo episódio); o main faz arquivos, projeto e ffmpeg.
 */

export interface SeriesFormula { id: string; name: string; premise: string; season: string; twists: string }

export const SERIES_FORMULAS: SeriesFormula[] = [
  { id: 'vinganca', name: 'Vingança (traído(a) volta por cima)',
    premise: 'Alguém é humilhado(a)/traído(a) e acusado(a) injustamente por quem tem poder; perde tudo no Ep. 1 e volta, episódio a episódio, para virar o jogo contra quem armou.',
    season: 'Ep. 1 = a queda injusta (armação). Meio da temporada = a volta e as primeiras provas. Final = o confronto público e a verdade revelada.',
    twists: 'prova escondida/apagada; aliado que era cúmplice; o vilão tem um chefe maior; o(a) protagonista já sabia e estava armando.' },
  { id: 'bilionario-secreto', name: 'Bilionário(a) secreto(a) subestimado(a)',
    premise: 'A pessoa que todos tratam como "ninguém" (faxineiro, entregador, estagiária, genro pobre) é secretamente dono(a) de uma fortuna/empresa; cada episódio alguém a humilha e uma camada do segredo aparece.',
    season: 'Ep. 1 = humilhação + primeiro sinal do poder escondido. Meio = o segredo quase vaza. Final = a revelação diante de quem humilhou.',
    twists: 'um cartão/ligação que revela quem é; alguém da família descobre; o humilhador depende dele(a) sem saber; uma ex volta interessada.' },
  { id: 'segunda-chance', name: 'Romance de segunda chance',
    premise: 'Dois ex-amantes se reencontram anos depois em lados opostos (chefe/funcionária, advogados rivais, noivo(a) de outra pessoa); o passado mal resolvido volta a cada episódio.',
    season: 'Ep. 1 = o reencontro impossível. Meio = o motivo real da separação. Final = escolher o amor ou o que construíram sem ele.',
    twists: 'um filho/segredo do passado; quem separou o casal foi alguém próximo; uma carta nunca entregue; casamento marcado com outra pessoa.' },
  { id: 'relacionamento-falso', name: 'Relacionamento de mentira que vira real',
    premise: 'Por contrato, dívida ou para enganar a família, duas pessoas fingem ser um casal; regras do acordo são quebradas uma a uma até o sentimento ficar verdadeiro.',
    season: 'Ep. 1 = o acordo e a primeira mentira em público. Meio = alguém desconfia; ciúme de verdade. Final = o contrato acaba e um dos dois precisa admitir.',
    twists: 'o contrato tinha uma cláusula escondida; um(a) ex aparece; um dos dois tinha outro motivo para aceitar; a família descobre o acordo.' },
  { id: 'traicao-trabalho', name: 'Traição no trabalho (demitido(a) compra a empresa)',
    premise: 'Funcionário(a) brilhante é demitido(a)/roubado(a) por um chefe ou colega; volta como dono(a), investidor(a) ou concorrente e desmonta quem o(a) traiu.',
    season: 'Ep. 1 = a demissão injusta diante de todos. Meio = a volta em outra posição. Final = a reunião em que ele(a) assume o controle.',
    twists: 'o colega leal era o traidor; um documento assinado sem ler; o investidor misterioso é o(a) protagonista; o chefe é demitido pelo próprio sócio.' },
];

export const formulaById = (id?: string) => SERIES_FORMULAS.find((f) => f.id === id);

/** Gramática do episódio, tirada do episódio de exemplo do gênero (≈55 s, 14 planos, 3 personagens). */
export const EPISODE_PATTERN = [
  'PADRÃO DO EPISÓDIO (1–2 min, sem narrador — só falas e som):',
  '1) GANCHO 0–3 s: uma EMERGÊNCIA/choque SEM FALA, em plano médio ou close (alguém engasga, cai, grita, um objeto quebra) — para o dedo antes de qualquer contexto.',
  '2) PRESSÃO: a autoridade/vilão confronta (close médio, fala curta e dura); a vítima responde se defendendo (plano médio).',
  '3) REVIRAVOLTA no MEIO: um INSERTO em macro (objeto, frasco, celular, papel) com push-in lento revela a prova de que alguém armou — a reação de choque da protagonista em close.',
  '4) GOLPE: o vilão dá a sentença com push-in no rosto (luz lateral dura); a protagonista sai humilhada mas de cabeça erguida (plano aberto, silêncio, só o som do gesto).',
  '5) GANCHO FINAL: CORTE para um lugar/personagem que o público ainda não viu (sombra, nuca, mãos) fazendo algo que muda tudo (apaga a gravação, guarda a prova, liga para alguém) — termina no inserto em macro e CORTA SECO. Só aqui pode haver UMA palavra/frase curta na tela (ex.: "GRAVAÇÃO APAGADA").',
  'Ritmo: 12 a 16 planos por minuto (3–4 s cada); gancho e golpe com corte rápido, revelação com push-in lento. 3 personagens fixos (protagonista, antagonista, cúmplice) + no máximo 1 figura oculta.',
  'Visual: realismo cinematográfico, lente 35 mm, pouca profundidade de campo, contraste alto (quente no salão, frio/branco na área de trabalho), pele com textura. Um ACESSÓRIO-ASSINATURA da protagonista (ex.: bandana vermelha) igual em todos os planos e episódios.',
  'Som: drone de suspense, "stings" nos cortes de choque, ambiente do lugar; nada de trilha alegre.',
].join('\n');

/** Regras do "binge loop" (todo episódio tem dois trabalhos: prender rápido e terminar num gancho). */
export const BINGE_LOOP = [
  'BINGE LOOP: cada episódio tem 2 trabalhos — prender nos 3 primeiros segundos e terminar num gancho (reviravolta, revelação ou ameaça) que obriga a ver o próximo.',
  'Cada episódio conta UMA história própria e distinta (não repita o mesmo desfecho): avance a trama com um fato novo — os episódios seguem os mesmos personagens, mas nunca são o mesmo vídeo de novo.',
  'Use uma fórmula conhecida e dê a SUA torção (lugar, profissão, época ou mundo diferentes) — o público ama a fórmula; a novidade está no detalhe.',
  'O vídeo termina no instante do gancho: nada de encerramento longo.',
].join('\n');

/** Bloco da série para os prompts (roteiro, plano, metadados). Função pura. */
export function seriesFormulaBlock(p: Pick<Project, 'series'> & { aspect?: Project['aspect'] }, stepKind: string): string {
  const s = p.series;
  if (!s?.formula) return '';
  const f = formulaById(s.formula);
  if (stepKind === 'metadata') return `SÉRIE "${s.title}" — Ep. ${s.episode}: título "${s.title} — Ep. ${s.episode}: <gancho em até 5 palavras>"; descrição curta que termina com "Parte ${s.episode + 1} amanhã — siga para não perder" e a sugestão de playlist da série. Se o vídeo for realista e gerado por IA, lembre de marcar "conteúdo alterado/sintético" na publicação.`;
  if (!['brief', 'ideation', 'script', 'scene_plan'].includes(stepKind)) return '';
  const lines = [
    f ? `FÓRMULA DA SÉRIE: ${f.name}. ${f.premise}\nARCO DA TEMPORADA: ${f.season}\nREVIRAVOLTAS QUE FUNCIONAM NESSA FÓRMULA: ${f.twists}` : '',
    BINGE_LOOP,
    stepKind === 'script' || stepKind === 'scene_plan' ? EPISODE_PATTERN : '',
    stepKind === 'scene_plan' && p.aspect ? (p.aspect === '9:16' ? 'FORMATO: vertical 9:16 — enquadre em closes e planos médios com o rosto no terço de cima; planos abertos são raros.' : `FORMATO: ${p.aspect} horizontal (widescreen) — use a largura do quadro: dois personagens no mesmo plano em confronto, plano/contraplano, planos abertos de ambiente; closes continuam nos momentos de choque.`) : '',
  ];
  if (s.episode > 1 && s.openingFrame) lines.push(stepKind === 'scene_plan'
    ? 'CONTINUIDADE: a CENA 1 começa EXATAMENTE na última imagem do episódio anterior (o app usa esse quadro como primeiro quadro do vídeo): mesmo lugar, mesmas pessoas, mesma posição, mesma luz — descreva só a AÇÃO que continua dali (sem novo cenário, sem pular tempo). O gancho deste episódio nasce dessa continuação.'
    : 'CONTINUIDADE: o episódio começa no exato instante em que o anterior terminou (a primeira imagem é o último quadro do episódio anterior) e responde, em parte, ao gancho deixado — sem recapitular com narração.');
  return lines.filter(Boolean).join('\n\n');
}

/** Gancho deixado no fim do roteiro ("[PRÓXIMO EPISÓDIO: …]"), ou a última fala/ação. Função pura. */
export function nextHookOf(script: string): string | undefined {
  const m = /\[\s*PR[ÓO]XIMO EPIS[ÓO]DIO\s*:\s*([^\]]+)\]/i.exec(script);
  if (m) return m[1]!.trim().slice(0, 300);
  const last = script.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !/^#|^\[(?!.*:)/.test(l)).pop();
  return last ? last.replace(/^\[|\]$/g, '').slice(0, 300) : undefined;
}

/** Resumo curto de um roteiro (falas e ações, sem marcações), para o "anteriormente". Função pura. */
export function scriptGist(script: string, max = 420): string {
  const body = script.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !/^\[\s*(PR[ÓO]XIMO|tropo|tor[çc][ãa]o|cliffhanger|cor)/i.test(l) && !/^#/.test(l))
    .join(' ').replace(/\s+/g, ' ');
  return body.length > max ? body.slice(0, max - 1) + '…' : body;
}

/**
 * Dados da série para o PRÓXIMO episódio: número +1, "anteriormente" acumulado (os 3 últimos episódios em detalhe),
 * o gancho a responder e o quadro de abertura. Função pura.
 */
export function nextEpisodeSeries(prev: Pick<Project, 'id' | 'name' | 'series'>, script: string, openingFrame?: string): NonNullable<Project['series']> {
  const s = prev.series;
  if (!s) throw new Error('o projeto não é episódio de uma série');
  const hook = nextHookOf(script) ?? s.cliffhanger;
  const entry = `Ep. ${s.episode}: ${scriptGist(script)}${hook ? ` GANCHO DEIXADO: ${hook}` : ''}`;
  const pre = /^\((\d+) episódio\(s\) antes\)\s*/.exec(s.previously ?? '');
  const parts = (s.previously ?? '').slice(pre?.[0].length ?? 0).split(/\s*⟫\s*/).filter(Boolean);
  const kept = [...parts, entry].slice(-3);
  const older = Number(pre?.[1] ?? 0) + parts.length + 1 - kept.length;
  return {
    ...s, episode: s.episode + 1, total: Math.max(s.total, s.episode + 1),
    previously: [older > 0 ? `(${older} episódio(s) antes) ` : '', kept.join(' ⟫ ')].join('').slice(0, 2400),
    cliffhanger: undefined, prevProjectId: prev.id, openingFrame,
  };
}

/** Nome do próximo episódio ("Série — Ep. 3"). Função pura. */
export function episodeName(title: string, n: number): string {
  return `${title.replace(/\s*[—-]\s*Ep\.?\s*\d+\s*$/i, '').trim()} — Ep. ${n}`;
}
