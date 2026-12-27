/*
 * ACABAMENTO DE CINEMA (comparado com séries de drama de alto desempenho: 1080p nativo a ~10 Mbps, luz low-key,
 * pretos profundos, névoa, contraluz, direção de arte densa, planos curtos e variados, cartela de título e de lugar).
 * - look: bloco de fotografia no prompt de vídeo (low-key, luz prática, névoa, contraluz, profundidade; nunca fundo de estúdio)
 * - grade: correção de cor do vídeo final (curvas, balanço sombra/luz, vinheta), + nitidez leve e granulação de filme
 * - titleCard: cartela com o título do episódio depois do gancho frio
 * - maxShotSec: nenhum plano passa desse tempo (o plano de cenas é pedido assim e corrigido no app)
 * Vale por padrão para histórias com elenco (drama, série, quadrinho, storyboard), nunca para remix (que copia o original).
 */
import type { Project } from '../shared/types';

export type CinemaGrade = 'cinema' | 'noir' | 'warm' | 'cold' | 'none';
export interface CinemaSettings { on: boolean; grade: CinemaGrade; look: boolean; titleCard: boolean; maxShotSec?: number; grain: boolean; sharpen: boolean }
type P = Partial<Pick<Project, 'skillId' | 'routeId' | 'nameCards' | 'videoStyle'>> & { cinema?: Partial<CinemaSettings> & { on?: boolean } };

const STORY = /drama|dorama|s[eé]rie|story|hist[oó]ria|novel|quadrinho|comic|storyboard/i;
const DRAWN = /\banime\b|\bmanga\b|cartoon|\b2d\b|\b3d\b|\bcgi?\b|pixar/i;

/** Configuração de acabamento do projeto (o que o projeto define vence o padrão). Função pura. */
export function cinemaOf(p: P): CinemaSettings {
  const ids = `${p.skillId ?? ''} ${p.routeId ?? ''}`;
  const own = p.cinema ?? {};
  const auto = STORY.test(ids) && !/remix/i.test(ids);
  const on = own.on ?? auto;
  const drawn = DRAWN.test(p.videoStyle ?? '');
  const max = Number(own.maxShotSec);
  return {
    on,
    grade: on ? (own.grade ?? (drawn ? 'none' : 'cinema')) : 'none',
    look: on && (own.look ?? !drawn),
    titleCard: on && (own.titleCard ?? !!p.nameCards),
    grain: on && (own.grain ?? !drawn),
    sharpen: on && (own.sharpen ?? true),
    ...(Number.isFinite(max) && max >= 1 ? { maxShotSec: Math.min(8, max) } : {}),
  };
}

/** Bloco de fotografia (inglês) somado ao estilo do vídeo. */
export const CINEMA_LOOK = 'cinematic contrast with deep rich blacks but faces always clearly lit and readable by a soft key light, motivated practical lights inside the set (lamps, screens, neon, windows, headlights), light atmospheric haze catching the light, a rim light separating the people from the background, rich layered production design with foreground, midground and background depth, anamorphic lens character; never a plain studio backdrop, never flat even lighting, never an empty background';

/** Estilo do vídeo com o bloco de fotografia (tira o "low contrast/muted" do estilo base, que achatava a imagem). Função pura. */
export function withCinemaLook(style: string, p: P): string {
  if (!cinemaOf(p).look || !/photoreal|live-action/i.test(style)) return style;
  const base = style.replace(/,\s*low contrast/i, '').replace(/,\s*muted natural color palette/i, ', natural color palette');
  return `${base}, ${CINEMA_LOOK}`;
}

/** Instruções de plano para o roteiro e o plano de cenas (planos curtos e variados). Função pura. */
export function cinemaPlanText(p: P, kind: string): string {
  const c = cinemaOf(p);
  if (!c.on || !['script', 'scene_plan'].includes(kind)) return '';
  const max = c.maxShotSec;
  const cut = max ? `NENHUM plano (shot) passa de ${max} s: o corte vem a cada ${max <= 2 ? '1 a 2' : `2 a ${max}`} s; um clipe tem quantos planos couberem (${max <= 2 ? '2 a 4' : '2 a 3'}).` : 'Corte a cada 2 a 4 s; um clipe tem 2 a 4 planos.';
  return `LINGUAGEM DE CINEMA (séries de drama de alto desempenho): ${cut} Varie SEMPRE o tipo de plano em sequência — plano de situação (aéreo ou geral, a pessoa pequena no cenário), insert/macro de objeto ou mão, close de reação, plano e contraplano por cima do ombro, ponto de vista, contra-plongée — e nunca repita o mesmo enquadramento em planos seguidos. ` +
    'Cada cenário com luz MOTIVADA e paleta própria no "setting" (ex.: semáforo à noite com neon e faróis, interior com abajur âmbar): contraste de cinema com pretos profundos, mas ROSTOS SEMPRE BEM ILUMINADOS por uma luz principal suave, névoa e contraluz; nunca fundo liso de estúdio. Cenários cheios de detalhe e profundidade (primeiro plano, meio e fundo).';
}

/** Corrige planos acima do limite (função pura): redistribui os inícios e, se preciso, encurta a cena. */
export function capShotLengths<T extends { durationSec?: number; manualDuration?: boolean; shots?: Array<{ t?: number }> }>(scenes: T[], maxShot: number): { scenes: T[]; fixed: string[] } {
  const fixed: string[] = [];
  const out = scenes.map((s) => {
    const shots = s.shots ?? [];
    const dur = Number(s.durationSec) || 0;
    if (!shots.length || dur <= 0) return s;
    const starts = shots.map((x, i) => (i === 0 ? 0 : Number(x.t)));
    const lens = starts.map((t, i) => (i + 1 < starts.length ? starts[i + 1]! : dur) - t);
    if (lens.every((l) => Number.isFinite(l) && l > 0 && l <= maxShot + 0.05)) return s;
    const newDur = s.manualDuration ? dur : Math.min(dur, shots.length * maxShot);
    const step = newDur / shots.length;
    fixed.push(`${(s as { id?: string }).id ?? '?'} (${dur.toFixed(1)} s → ${newDur.toFixed(1)} s, ${shots.length} planos de ${step.toFixed(1)} s)`);
    return { ...s, durationSec: Math.round(newDur * 100) / 100, shots: shots.map((x, i) => ({ ...x, t: Math.round(i * step * 100) / 100 })) };
  });
  return { scenes: out, fixed };
}

/** Filtros de cor do acabamento (ffmpeg). Função pura. */
export function gradeFilters(g: CinemaGrade): string[] {
  switch (g) {
    /* sem vinheta: a do ffmpeg escurecia 14% sozinha e o abacaxi saiu com quase metade do brilho dos clipes (78 → 43) */
    case 'cinema': return [
      "curves=master='0/0.01 0.10/0.085 0.50/0.51 0.90/0.92 1/1'",
      'colorbalance=rs=-0.03:bs=0.04:rh=0.03:gh=0.01:bh=-0.03',
      'eq=contrast=1.03:saturation=0.95',
    ];
    case 'noir': return ["curves=master='0/0 0.12/0.08 0.5/0.5 0.88/0.93 1/1'", 'colorbalance=bs=0.05:bm=0.02', 'eq=contrast=1.08:saturation=0.70', 'vignette=angle=PI/9'];
    case 'warm': return ["curves=master='0/0.01 0.10/0.09 0.5/0.52 0.9/0.93 1/1'", 'colorbalance=rs=0.03:rm=0.03:bh=-0.04', 'eq=contrast=1.03:saturation=1.02'];
    case 'cold': return ["curves=master='0/0.01 0.10/0.085 0.5/0.5 0.9/0.92 1/1'", 'colorbalance=bs=0.06:bm=0.03:rh=-0.02', 'eq=contrast=1.04:saturation=0.86'];
    default: return [];
  }
}

/** Trava de brilho: o acabamento não escurece mais que 8% (gamma de correção; 1 = nada a fazer). Função pura. */
export function exposureFix(before: number, after: number): number {
  if (!(before > 0) || !(after > 0) || after >= before * 0.92) return 1;
  return Math.min(1.45, Math.round(Math.pow(before / after, 1.15) * 100) / 100);
}

/** Título do episódio: linha "TITULO" do script.md, senão o nome do projeto. Função pura. */
export function episodeTitle(scriptMd: string, fallback: string): string {
  const m = /^\s*#*\s*T[IÍ]TULO\s*[:—-]?\s*(.+)$/im.exec(scriptMd);
  const t = (m?.[1] ?? '').replace(/[*_#"“”]/g, '').trim();
  return (t || fallback).slice(0, 48);
}

/** Instante da cartela de título: no fim do gancho (fim da 1ª cena, entre 2,5 e 8 s). Função pura. */
export function titleCardAt(firstSceneSec: number, total: number): { start: number; seconds: number } | undefined {
  if (total < 8) return undefined;
  const start = Math.max(2.5, Math.min(8, firstSceneSec || 3));
  return { start: Math.round(start * 100) / 100, seconds: Math.min(2.6, Math.max(1.6, total - start - 1)) };
}
