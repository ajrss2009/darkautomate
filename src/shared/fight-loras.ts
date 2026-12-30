/*
 * LUTAS ÉPICAS NO MINIMAX H3 (Wan2GP UltraFrame): conjunto de LoRAs por TIPO DE LUTA de cada cena, alternando entre as cenas.
 * Pesos e gatilhos tirados das páginas dos autores (Civitai, 12/2026):
 *  - Combat BASE V3 (徒手): sem gatilho; V2: prfight2 / prfin1 (golpe final). Ação ANTES da fala no mesmo plano.
 *  - H3 Fight Flow V2: camada de interação (ataque → resposta → contato → consequência → troca de iniciativa); NUNCA acima de 0,6;
 *    gatilho pela lógica dominante: "Unarmed combat interaction." · "Melee weapon interaction." · "Gun-fu interaction."
 *  - Weapon Combat V1 (BUNNY): gatilho "BUNNY", 0,7–0,9.
 *  - Motion Continuity Repair V2: 0,5–0,7 junto de uma LoRA de combate (0,9 sozinha); gatilho opcional bunny_crisp_motion.
 *  - CROWN VFX & High-Speed Combat V2 (r64, só blocos de vídeo): gatilho sd25_vfx_combat, ~0,55 empilhada.
 *  - GUNFU (BUNNY, 0,9): tiroteio à distância = GUNFU 0,9 + Motion Repair 0,5; gun-fu corpo a corpo (estilo John Wick) = GUNFU 0,9 + Combat 0,5 + Motion Repair 0,3.
 *  - H3 High-Intensity High-Tension Combat (H3极致张力打斗): força bruta, atrito e ritmo de golpe/esquiva/impacto/contra-ataque; ALTERNA
 *    com o Fight Flow entre as cenas de luta (variante ímpar), para variar o movimento.
 *  - Sakuga Style (anime 2D): gatilho sakuga_style no começo ("2d anime style, sakuga_style, …"), ~6,6 s por clipe.
 * Função pura: recebe quais arquivos existem e devolve o que usar.
 */
export type FightKind = 'dialogo' | 'mao-livre' | 'armas' | 'gun-fu' | 'poderes';
export const FIGHT_KINDS: FightKind[] = ['mao-livre', 'armas', 'gun-fu', 'poderes'];
export interface FightStack { loras: Array<{ file: string; strength: number }>; prefix: string; notes: string[] }

/** Nome livre da cena (pt/en) → tipo de luta. */
export function fightKind(v: unknown): FightKind | undefined {
  const s = String(v ?? '').toLowerCase();
  if (!s) return undefined;
  if (/di[aá]log|fala|desafio|encontro|talk|dialog|standoff/.test(s)) return 'dialogo';
  if (/gun|tiro|pistol|arma de fogo|firearm/.test(s)) return 'gun-fu';
  if (/poder|energia|magia|vfx|power|ki\b|energy|magic|especial/.test(s)) return 'poderes';
  if (/arma|espada|katana|lan[cç]a|bast[aã]o|machado|weapon|sword|blade|spear|staff/.test(s)) return 'armas';
  if (/m[aã]o|soco|chute|luta|punho|unarmed|fist|kick|martial|briga|fight|combat/.test(s)) return 'mao-livre';
  return undefined;
}

/**
 * Tipo de luta da cena quando o roteirista não marcou "fight" (luta Kaito vs Rin, 31/12: o Helium não pôs o campo e
 * nenhum clipe recebeu as LoRAs de combate): deduz pela descrição do plano — armas de fogo, poderes, armas brancas,
 * golpes de mão — e, sem nada disso, é cena de diálogo.
 */
export function inferFightKind(sc: { fight?: string; finisher?: boolean; title?: string; visualIntent?: string; videoPrompt?: string; shots?: unknown }): FightKind {
  const own = fightKind(sc.fight);
  if (own) return own;
  /* o título da cena manda quando diz o que ela é (encontro, flashback, desfecho; mão livre, aço, poderes) */
  const ti = String(sc.title ?? '').toLowerCase();
  if (/flashback|hook|gancho|encounter|encontro|challenge|desafio|aftermath|desfecho|cliffhanger|epilogue|ep[ií]logo|standoff/.test(ti)) return 'dialogo';
  if (/hand-to-hand|unarmed|fists?\b|m[aã]o livre|m[aã]os nuas/.test(ti)) return 'mao-livre';
  if (/lightning|energy|power|ki\b|magic|rel[aâ]mpago|energia|poder/.test(ti)) return 'poderes';
  if (/\bguns?\b|gun-fu|bullets?|tiros?/.test(ti)) return 'gun-fu';
  if (/steel|katana|sword|blade|a[cç]o|espada|l[aâ]mina/.test(ti)) return 'armas';
  const t = `${sc.title ?? ''} ${sc.visualIntent ?? ''} ${sc.videoPrompt ?? ''} ${JSON.stringify(sc.shots ?? '')}`.toLowerCase();
  const n = (re: RegExp) => (t.match(re) ?? []).length;
  const gun = n(/\b(gun|guns|pistol|pistols|rifle|bullet|bullets|muzzle|firearm|shoots?|tiro|pistola)\b/g);
  const pow = n(/\b(lightning|energy|beam|blast|aura|ki|magic|power|powers|thunder|electric|fireball|shockwave|raio|rel[aâ]mpago|energia|poder)\b/g);
  const arm = n(/\b(katana|sword|blade|slash|slashes|parry|parries|clash|spear|staff|axe|gauntlets?|espada|l[aâ]mina|corte)\b/g);
  const fist = n(/\b(punch|punches|kick|kicks|jab|uppercut|elbow|knee|palm strike|roundhouse|sweep|grapple|throws?|dodge|dodges|soco|chute)\b/g);
  const talk = /\b(flashback|memory|lembran[cç]a)\b/.test(t) && gun + pow + arm + fist < 3;
  if (talk) return 'dialogo';
  if (sc.finisher && pow > 0) return 'poderes';
  const best = Math.max(gun, pow, arm, fist);
  if (best < 2) return 'dialogo';
  if (gun === best) return 'gun-fu';
  if (pow === best) return 'poderes';
  if (arm === best) return 'armas';
  return 'mao-livre';
}

/** Primeiro arquivo existente da lista de candidatos (ordem de preferência). */
function pick(have: (f: string) => boolean, ...files: string[]): string | undefined { return files.find(have); }

export function fightLoraStack(kind: FightKind, o: { anime?: boolean; finisher?: boolean; have: (file: string) => boolean; /** índice da cena: ímpar troca o Fight Flow pela High-Tension */ variant?: number }): FightStack {
  const loras: FightStack['loras'] = []; const words: string[] = []; const notes: string[] = [];
  const add = (file: string | undefined, strength: number, trigger?: string, miss?: string) => {
    if (file) { loras.push({ file, strength }); if (trigger) words.push(trigger); } else if (miss) notes.push(miss);
  };
  const combat = pick(o.have, 'H3_COMBAT_V3.safetensors', 'H3_Combat_V2.safetensors');
  const v2 = combat === 'H3_Combat_V2.safetensors';
  const flow = pick(o.have, 'H3_Fight_Flow_V2.safetensors', 'H3_Fight_Flow_V1.safetensors');
  const repair = pick(o.have, 'Motion_Repair_V2.safetensors', 'Motion_Repair.safetensors');
  /* alternância entre as cenas: na variante ímpar a camada de interação é a High-Tension (se instalada) */
  const tension = (o.variant ?? 0) % 2 === 1 ? pick(o.have, 'H3_High_Tension_Combat.safetensors') : undefined;
  const combatWord = v2 ? (o.finisher ? 'prfight2, prfin1' : 'prfight2') : undefined;
  switch (kind) {
    case 'dialogo':
      /* Combat V2/V3 também dá corpo, respiração e voz às cenas de fala (autor: +19% de movimento no plano) */
      add(combat, 0.35);
      break;
    case 'mao-livre':
      add(combat, 0.65, combatWord, 'Combat BASE (H3_COMBAT_V3) ausente');
      if (tension) add(tension, 0.55); else add(flow, 0.5, 'Unarmed combat interaction.', 'Fight Flow ausente');
      add(repair, 0.5, undefined, 'Motion Repair ausente');
      break;
    case 'armas':
      add(pick(o.have, 'Bunny_weapon_combatV1.safetensors'), 0.75, 'BUNNY', 'Weapon Combat (Bunny_weapon_combatV1) ausente');
      if (tension) add(tension, 0.4); else add(flow, 0.5, 'Melee weapon interaction.', 'Fight Flow ausente');
      add(repair, 0.5, undefined, 'Motion Repair ausente');
      break;
    case 'gun-fu': {
      const gf = pick(o.have, 'GunFu.safetensors');
      if (gf) {
        /* GUNFU (treinada sozinha, sem a BASE): o autor manda GUNFU 0,9 + Combat 0,5 + Motion Repair 0,3 no corpo a corpo */
        add(gf, 0.9, 'BUNNY');
        add(combat, 0.5, combatWord);
        add(repair, 0.3);
      } else {
        notes.push('GUNFU (GunFu.safetensors) ausente');
        add(flow, 0.55, 'Gun-fu interaction.', 'Fight Flow ausente');
        add(combat, 0.5, combatWord, 'Combat BASE ausente');
        add(repair, 0.5, undefined, 'Motion Repair ausente');
      }
      break;
    }
    case 'poderes':
      add(pick(o.have, 'CROWN_H3_VFX_Combat_Boost_V2_r64.safetensors'), 0.55, 'sd25_vfx_combat', 'CROWN VFX ausente');
      add(combat, 0.5, combatWord, 'Combat BASE ausente');
      add(flow, 0.4, 'Unarmed combat interaction.');
      break;
  }
  if (o.anime) add(pick(o.have, 'sakuga_staging_r16.safetensors'), kind === 'dialogo' ? 0.6 : 0.8, undefined, 'Sakuga Style (sakuga_staging_r16) ausente');
  const head = o.anime && loras.some((l) => /sakuga/i.test(l.file)) ? ['2d anime style', 'sakuga_style'] : [];
  return { loras, prefix: [...head, ...words].join(', '), notes };
}

/** Instruções de direção que o app acrescenta ao prompt da cena de luta (o que os autores pedem que o prompt diga). */
export function fightDirection(kind: FightKind, o: { finisher?: boolean; anime?: boolean }): string {
  if (kind === 'dialogo') return 'Physical acting: breathing, weight shifts and tense stillness between the lines; no punches thrown in this shot.';
  const parts = [
    'Fight choreography as one continuous exchange: initiation → response → contact → consequence → initiative shift → next action; every follow-through becomes the next wind-up, no reset to a neutral pose, no random waving or spinning in place.',
    'Hits land with weight: recoil, stagger, lost balance and accumulated damage.',
  ];
  if (kind === 'armas') parts.push('Blades meet edge against edge, the edge of one running down the length of the other; each character keeps the same weapon in the same hand; no duplicate weapons.');
  if (kind === 'gun-fu') parts.push('Close-range gun-fu: muzzle control, disarms and gun-hand traps; no wild spraying.');
  if (kind === 'poderes') parts.push('Energy attacks with readable sources and targets: straight-edged light columns, plasma trails, shockwaves that push dust and debris.');
  if (o.anime) parts.push('Hard-edged smears on the moving limb while head and shoulders stay sharp; impact frames on contact; only one body in motion at a time.');
  if (o.finisher) parts.push('The decisive final strike gets a brief slow-motion emphasis at the moment of impact, then normal speed resumes.');
  return parts.join(' ');
}
