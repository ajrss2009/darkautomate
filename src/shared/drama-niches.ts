/**
 * Nichos e ângulos para dramas/novelas verticais (pt-BR). Fonte: estudo de demanda × oferta de novelas curtas
 * no Brasil (skill "Novela Vertical") — usado no Novo projeto para sugerir a premissa, o vilão e o gancho.
 */
export interface DramaNiche {
  id: string;
  label: string;
  /** por que funciona */
  why: string;
  /** premissas em uma frase (exemplos que qualquer pessoa repete) */
  premises: string[];
  /** vilões típicos (o vilão puxa os comentários) */
  villains: string[];
  /** música que combina */
  music: string;
}

export const DRAMA_NICHES: DramaNiche[] = [
  { id: 'rural-fe', label: '🌾 Rural / sertanejo com fé e superação', why: 'melhor relação demanda/oferta no Brasil, custo baixo e público fiel',
    premises: ['O peão humilhado pelo patrão era o verdadeiro dono da fazenda.', 'A viúva expulsa da roça volta como dona da cooperativa que a enganou.', 'A filha do vaqueiro que todos desprezavam vence o rodeio que pode salvar a família.'],
    villains: ['fazendeiro ganancioso', 'sogra da cidade', 'irmão que roubou a herança'], music: 'sertanejo raiz, viola e cordas; gospel suave nos momentos de fé' },
  { id: 'thriller-mafia', label: '🕶 Thriller, máfia e ação localizados', why: 'alcança o público masculino de 25 a 44 anos, com pouca concorrência original no Brasil',
    premises: ['O motorista de aplicativo apagado era o ex-chefe da facção que todos procuram.', 'A delegada descobre que o próprio marido lava o dinheiro do porto.', 'O segurança do shopping reconhece o homem que matou o pai dele.'],
    villains: ['chefe da facção', 'político corrupto', 'sócio traidor'], music: 'percussão grave, sintetizador tenso, silêncio no golpe' },
  { id: 'fantasia-lobisomem', label: '🐺 Fantasia: lobisomem e vampiro em pt-BR original', why: 'demanda global comprovada e quase nenhuma oferta nacional; a IA funciona bem em noite e transformação',
    premises: ['A noiva do herdeiro descobre na lua cheia que o noivo é o lobisomem da vila.', 'O vampiro que comprou o casarão quer a dívida da família paga com sangue.', 'A curandeira expulsa do vilarejo é a única que sabe quebrar a maldição.'],
    villains: ['alfa da alcateia', 'matriarca vampira', 'caçador fanático'], music: 'cordas escuras, coro baixo, batida lenta' },
  { id: 'romance-lgbt', label: '🌈 Romance LGBTQ+ leve e natural', why: 'alto engajamento com elenco carismático e tom leve, sem estigma',
    premises: ['Dois rivais de bairro precisam fingir namoro para salvar a padaria da família.', 'A noiva perfeita se apaixona pela organizadora do próprio casamento.'],
    villains: ['ex ciumento', 'mãe controladora', 'chefe preconceituoso'], music: 'pop acústico, piano leve' },
];

/** Ângulos de episódio — gire entre episódios. */
export const DRAMA_ANGLES: Array<{ id: string; label: string; hook: string; cliff: string }> = [
  { id: 'humilhacao', label: 'Humilhação pública → revelação de identidade', hook: 'tapa ou bebida jogada na frente de todos', cliff: 'Ninguém aqui sabe quem eu sou de verdade, sabe?' },
  { id: 'objeto', label: 'Segredo descoberto por um objeto', hook: 'anel, carta, contrato ou foto caindo no chão', cliff: 'De quem é esse anel no seu bolso?' },
  { id: 'inversao', label: 'Inversão de poder (o humilhado vira o dono)', hook: 'contrato assinado ou chave entregue', cliff: 'E se a nova dona da empresa for eu?' },
  { id: 'confissao', label: 'Confissão no limite', hook: 'porta abrindo no meio da briga', cliff: 'Você vai contar pra ela ou eu conto?' },
  { id: 'transformacao', label: 'Mudança física / sobrenatural', hook: 'olhos mudando de cor, sangue, lua cheia', cliff: 'Por que seus olhos estão amarelos?' },
  { id: 'traicao-familia', label: 'Traição em família', hook: 'mensagem no celular ou testamento', cliff: 'Pai, você sabia esse tempo todo?' },
  { id: 'prova-carater', label: 'Prova de caráter (carteira, dívida, ajuda)', hook: 'carteira cheia de dinheiro largada de propósito', cliff: 'O menino que devolveu a carteira é meu neto?' },
];

/** Tropos saturados: só como tempero dentro de um nicho prioritário. */
export const DRAMA_SATURATED = ['CEO bilionário', 'vingança', 'herdeira escondida', 'bebê secreto'];

/** Texto de ideia pronto para o Novo projeto (função pura). */
export function dramaIdea(nicheId: string, angleId: string, premiseIndex = 0): string {
  const n = DRAMA_NICHES.find((x) => x.id === nicheId) ?? DRAMA_NICHES[0]!;
  const a = DRAMA_ANGLES.find((x) => x.id === angleId) ?? DRAMA_ANGLES[0]!;
  const premise = n.premises[premiseIndex % n.premises.length]!;
  return `NICHO: ${n.label.replace(/^\S+\s/, '')}. PREMISSA: ${premise} VILÃO: ${n.villains[0]}. ÂNGULO DO EPISÓDIO: ${a.label}. ` +
    `HOOK (3 s, sem som): ${a.hook}. GANCHO FINAL (uma pergunta): "${a.cliff}". MÚSICA: ${n.music}. ` +
    `Tropos saturados (${DRAMA_SATURATED.join(', ')}) só como tempero.`;
}
