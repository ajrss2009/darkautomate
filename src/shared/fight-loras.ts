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

/** LoRA de anime 2D puro do autor BUNNY (sem gatilho; 0,6–0,7) */
export const BUNNY_2D = 'BUNNY_Pure_2D_Anime.safetensors';
/** KinetiX Anime Sakuga Series — Anime Fast Motion (slider, sem gatilho; pedido do usuário, 02/01): explosão de velocidade de
 *  sakuga nas cenas de AÇÃO de anime — borrões alongados nos membros rápidos, rastros em camadas, aceleração instantânea */
export const ANIME_FAST = 'KinetiX_dyn_anime_fast_motion_sld_h3_v1.safetensors';
export const ANIME_FAST_WORDS = 'explosive anime sakuga burst-speed movement, elongated smear frames across fast limbs, multi-layered afterimage motion trails, snappy instant acceleration, fierce follow-through';

/** Primeiro arquivo existente da lista de candidatos (ordem de preferência). */
function pick(have: (f: string) => boolean, ...files: string[]): string | undefined { return files.find(have); }

export function fightLoraStack(kind: FightKind, o: { anime?: boolean; finisher?: boolean; have: (file: string) => boolean; /** a cena tem arma branca (katana, espada, lança…) */ weapon?: boolean; /** índice da cena: ímpar troca o Fight Flow pela High-Tension */ variant?: number }): FightStack {
  const loras: FightStack['loras'] = []; const words: string[] = []; const notes: string[] = [];
  const add = (file: string | undefined, strength: number, trigger?: string, miss?: string) => {
    if (file) { loras.push({ file, strength }); if (trigger) words.push(trigger); } else if (miss) notes.push(miss);
  };
  /* ANIME: BUNNY Pure 2D Anime (usuário, 30/12: "troque para bunny 2d"; teste do trem: traço 2D limpo, sem o borrão da Sakuga).
     O autor pede ela SOZINHA, no máximo com 1 Motion Repair: LoRAs de movimento realistas (Combat, Flow, KinetiX) trazem de volta
     a cara de 3D. Só a especialidade do mesmo autor (arma branca, GunFu) ou o VFX de poder entram, mais leves. O GOLPE FINAL fica
     no conjunto da Sakuga, que dá golpes maiores. */
  const bunny2d = o.anime && !o.finisher ? pick(o.have, BUNNY_2D) : undefined;
  if (bunny2d) {
    add(bunny2d, kind === 'dialogo' ? 0.6 : 0.65);
    if (kind === 'armas' || (kind === 'poderes' && o.weapon)) add(pick(o.have, 'Bunny_weapon_combatV1.safetensors'), 0.6, 'BUNNY');
    if (kind === 'gun-fu') add(pick(o.have, 'GunFu.safetensors'), 0.6, 'BUNNY');
    if (kind === 'poderes') add(pick(o.have, 'CROWN_H3_VFX_Combat_Boost_V2_r64.safetensors'), 0.45, 'sd25_vfx_combat');
    /* Motion Repair V2 (31/12): 0,5 com a BUNNY 2D (teste do trem: traço mais limpo); a V1 fica nos 0,3 */
    { const mr = pick(o.have, 'Motion_Repair_V2.safetensors', 'Motion_Repair.safetensors'); if (kind !== 'dialogo') add(mr, mr === 'Motion_Repair_V2.safetensors' ? 0.5 : 0.3); }
    if (kind !== 'dialogo') add(pick(o.have, ANIME_FAST), 1.0, ANIME_FAST_WORDS);
    return { loras, prefix: words.join(', '), notes };
  }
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
      /* a Weapon Combat MANDA na cena de armas (usuário, 31/12: "usar mais nas cenas de luta"); menos camadas por cima —
         com 4 LoRAs no UltraFrame destilado as lâminas entortavam */
      add(pick(o.have, 'Bunny_weapon_combatV1.safetensors'), 0.85, 'BUNNY', 'Weapon Combat (Bunny_weapon_combatV1) ausente');
      if (tension) add(tension, 0.3); else add(flow, 0.35, 'Melee weapon interaction.', 'Fight Flow ausente');
      add(repair, 0.4, undefined, 'Motion Repair ausente');
      break;
    case 'gun-fu': {
      const gf = pick(o.have, 'GunFu.safetensors');
      if (gf) {
        /* GUNFU (treinada sozinha, sem a BASE): o autor manda GUNFU 0,9 + Combat 0,5 + Motion Repair 0,3 no corpo a corpo */
        add(gf, 0.9, 'BUNNY');
        add(combat, 0.5, combatWord);
        add(repair, repair === 'Motion_Repair_V2.safetensors' ? 0.4 : 0.3);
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
      if (o.weapon && pick(o.have, 'Bunny_weapon_combatV1.safetensors')) {
        /* poder COM arma (corte de energia da katana): a Weapon Combat segura a lâmina; sem Fight Flow "Unarmed" */
        add(pick(o.have, 'Bunny_weapon_combatV1.safetensors'), 0.6, 'BUNNY');
        add(repair, repair === 'Motion_Repair_V2.safetensors' ? 0.4 : 0.3);
      } else {
        add(combat, 0.5, combatWord, 'Combat BASE ausente');
        add(flow, 0.4, 'Unarmed combat interaction.');
      }
      break;
  }
  /* KinetiX Kinetic Chain (slider leve, 1,6 MB): força do corpo inteiro em toda cena de luta */
  if (kind !== 'dialogo') add(pick(o.have, 'KinetiX_act_kinetic_chain_h3_v1.safetensors'), o.finisher ? 2.2 : 1.3, 'grounded foot drive, rotational hip torque, fluid spinal whip, kinetic follow-through');
  if (o.anime) add(pick(o.have, 'sakuga_staging_r16.safetensors'), kind === 'dialogo' ? 0.6 : 0.65, undefined, 'Sakuga Style (sakuga_staging_r16) ausente');
  if (o.anime && kind !== 'dialogo') add(pick(o.have, ANIME_FAST), o.finisher ? 1.5 : 1.0, ANIME_FAST_WORDS);
  const head = o.anime && loras.some((l) => /sakuga/i.test(l.file)) ? ['2d anime style', 'sakuga_style'] : [];
  return { loras, prefix: [...head, ...words].join(', '), notes };
}

/** Instruções de direção que o app acrescenta ao prompt da cena de luta (o que os autores pedem que o prompt diga). */
/**
 * Direção da cena na ESCRITA DE CADA LoRA ativa, como o autor de cada uma pede (páginas do Civitai, lidas em 31/12):
 *  - Combat V3 (só mão livre, sem gatilho): quem ataca primeiro, onde o golpe pega, como o outro apara/desvia/abaixa de
 *    forma assimétrica e por que o próximo golpe nasce dali; dano acumula; a fala vem DEPOIS do golpe completo.
 *  - Weapon Combat (BUNNY): ataque → contato → desvio → recuperação → próximo golpe; floreio que vira ataque; giros e troca de lugar.
 *  - Fight Flow V2: iniciativa → resposta → contato → consequência → troca de iniciativa; o fim de um golpe é o começo do outro.
 *  - High-Tension: posição dos dois, sequência curta de ataque e defesa, reação a cada golpe e ângulo de câmera.
 *  - Sakuga: enquadramento e altura da câmera no começo, contato lâmina contra lâmina, borrão em dois quadros com cabeça e
 *    ombros nítidos, só um corpo em movimento por vez.
 */
/** Regra das cenas SEM fala: sem ela o H3 inventava falas em inglês ou numa língua inexistente (Tifa × Lara s12/s18/s20/s28, 31/12). */
export const NO_WORDS = 'No words are spoken in this shot: no dialogue, no shouted words and no speech in any language; only breathing, effort grunts and impact sounds.';
export function fightDirection(kind: FightKind, o: { finisher?: boolean; anime?: boolean; loras?: string[]; speech?: boolean }): string {
  if (kind === 'dialogo') return 'Physical acting: breathing, weight shifts and tense stillness between the lines; no punches thrown in this shot.' + (o.speech === false ? ' ' + NO_WORDS : '');
  const has = (re: RegExp) => (o.loras ?? []).some((l) => re.test(l));
  const parts: string[] = [];
  if (has(/fight_flow/i)) parts.push('The fighters fight the same fight: initiation → response → contact → consequence → initiative shift → next action; the position, balance, distance and posture left by each move are the starting state of the next one, never a reset to a neutral pose.');
  if (has(/combat_v|combat_base|h3_combat/i) && kind !== 'armas') parts.push(`Every exchange says who attacks first, where the strike lands, how the opponent answers with an asymmetric parry, slip or duck, and why the next attack follows naturally; grounded pivot kick chains; hit reactions persist and accumulate (bent torso, lowered guard, slower feet).${o.speech === false ? '' : ' A line of dialogue is spoken only after the strike is fully completed.'}`);
  if (has(/weapon_combat|bunny_weapon/i)) parts.push('Weapon logic in every beat: attack → contact → deflection → recovery → next strike; weapon flourishes connect directly into real attacks; large swings, rotations and spatial repositioning; each weapon keeps its full length and shape in the same hand.');
  if (has(/kinetic_chain/i)) parts.push('Every strike is a full-body kinetic chain: grounded foot drive → rotational hip torque → fluid spinal whip → shoulder and arm follow-through → terminal impact; no isolated arm swings, no floating torsos.');
  if (has(/hit_stop/i)) parts.push('At each decisive contact a brief hit-stop micro-freeze: the strike bites with visible resistance, then the motion releases.');
  if (has(/windup_tension/i)) parts.push('Heavy strikes are telegraphed: a slow coiled wind-up holds at the peak, then snaps into an explosive release.');
  if (has(/surface_friction/i)) parts.push('Feet grip the ground: hard plants and sharp braking, no sliding or floating feet.');
  if (has(/high_tension/i)) parts.push('Explosive power and friction: both fighters\' positions are clear, the attack-and-defense sequence is tight and short, every hit gets a visible reaction, and the camera angle changes with the action.');
  if (has(/gunfu/i) || kind === 'gun-fu') parts.push('Close-range gun-fu: muzzle control, disarms and gun-hand traps, shots fired at point-blank angles that are deflected by the wrist; no wild spraying.');
  if (has(/crown|vfx/i) || kind === 'poderes') parts.push('Energy attacks with readable sources and targets: straight-edged light columns, energy crossing between two points, shockwaves that push dust and debris in hard angular lumps.');
  if (o.anime || has(/sakuga/i)) parts.push('Sakuga staging: each shot opens with its shot scale and camera height; blades meet edge against edge, the edge of one running down the length of the other; fast limbs are smeared across two frames while the head and shoulders stay sharp; impact frames on contact; only one body is in motion at a time, the other holds, then answers.');
  if (!parts.length) parts.push('Fight choreography as one continuous exchange with clear attack, defense, counter and reaction.');
  if (o.finisher) parts.push('The decisive final strike gets a brief slow-motion emphasis at the moment of impact, then normal speed resumes.');
  if (o.speech === false) parts.push(NO_WORDS);
  return parts.join(' ');
}

/** Plano de uma cena de luta, como o roteiro de cenas grava. */
export interface FightShot { t?: number; framing?: string; camera?: string; action?: string; speaker?: string; line?: string; cut?: string; anchor?: string }

/**
 * Prompt de luta no formato do autor da Weapon Combat (BUNNY) — o mesmo das amostras dele:
 * subject_definitions (quem é quem, a arma de cada um com comprimento e mão fixos, o lugar e as 3 âncoras do espaço),
 * summary (o clipe como 3 combinações coreografadas), retention_analysis (o que não pode mudar), detailed_description
 * com [Shot N | MM:SS-MM:SS] e o gancho do corte ("CUT ON ..."), overall_soundscape e non_diegetic_music.
 * Luta Kaito vs Rin (31/12): o prompt antigo (um bloco + direção genérica) dava clipes parados e lâminas distorcidas.
 */
export function bunnyFightPrompt(o: {
  kind: FightKind; seconds: number; style: string; trigger: string;
  cast: { pic: number; name: string; look?: string; weapon?: string }[];
  setting?: string; shots: FightShot[]; soundscape?: string; music?: string; lang?: string; finisher?: boolean;
}): string {
  const clock = (s: number) => { const m = Math.floor(s / 60); const r = s - m * 60; return `${String(m).padStart(2, '0')}:${(Math.round(r * 100) / 100).toFixed(2).padStart(5, '0')}`; };
  const flat = (s?: string) => String(s ?? '').replace(/\s+/g, ' ').trim();
  const end = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);
  const weapons = o.cast.filter((c) => c.weapon);
  const what = o.kind === 'armas' ? 'weapon duel' : o.kind === 'gun-fu' ? 'close-quarters gun-fu fight' : o.kind === 'poderes' ? 'weapon-and-energy battle' : 'martial arts fight';
  const subj = o.cast.map((c, i) => `Subject ${i + 1} is <Picture ${c.pic}>, ${c.name}${c.look ? `: ${flat(c.look)}` : ''}${c.weapon ? `, fighting with ${flat(c.weapon)}` : ''}.`).join(' ');
  const anchors = (() => { const a = o.shots.map((s) => flat(s.anchor)).filter(Boolean); return a.length >= 2 ? a : []; })();
  const shots = o.shots.length ? o.shots : [{ action: 'The two fighters exchange a fast combination.' }];
  const n = shots.length;
  const times = shots.map((s, i) => (typeof s.t === 'number' && s.t >= 0 && s.t < o.seconds ? s.t : (o.seconds / n) * i));
  const desc = shots.map((s, i) => {
    const a = times[i]!; const b = i + 1 < n ? times[i + 1]! : o.seconds;
    const cam = [flat(s.framing), flat(s.camera)].filter(Boolean).join(', ');
    const line = s.line && s.speaker ? ` ${s.speaker.toUpperCase()} shouts mid-motion <d>[${o.lang ?? 'English'}] ${flat(s.line)}</d> without stopping the movement.` : '';
    const cut = i + 1 < n ? ` ${flat(s.cut) ? `CUT ON ${flat(s.cut).replace(/^cut on\s*/i, '').toUpperCase()}` : 'CUT ON THE IMPACT'}.` : o.finisher ? ' The final strike fills the frame with light, sparks and smoke for the transition.' : '';
    /* LADO DE CADA UMA em todo plano (Tifa × Lara v2 s16: trocavam de lado entre os cortes) — o 1º lutador do elenco à esquerda, o 2º à direita, salvo quando a ação já diz o lado ou descreve a passagem cruzada */
    const sides = o.cast.length === 2 && !/\b(left|right|cross(es|ing)?|swap|past each other|spins? past)\b/i.test(flat(s.action)) ? ` ${o.cast[0]!.name} on the left of the frame, ${o.cast[1]!.name} on the right.` : '';
    return `[Shot ${i + 1} | ${clock(a)}-${clock(b)}] ${cam ? end(cam.charAt(0).toUpperCase() + cam.slice(1)) + ' ' : ''}${end(flat(s.action))}${sides}${line}${cut}`;
  }).join('\n\n');
  return [
    `subject_definitions:\n${o.trigger ? o.trigger + '. ' : ''}${o.style ? end(flat(o.style)) + ' ' : ''}${subj}${weapons.length ? `\n\nEach weapon stays clearly visible with stable length, shape, and alignment, held in the same hand through every cut, parry, spin, crossing pass, and recovery; no weapon bends, melts, doubles or changes size.` : ''}${o.setting ? `\n\nThe setting is ${flat(o.setting).replace(/^the setting is\s*/i, '').replace(/\.$/, '')}.${anchors.length ? ` The fight moves across clear anchors: ${anchors.join(', ')}.` : ''}` : ''}`,
    `summary:\n${o.trigger ? o.trigger + '. ' : ''}A stylish ${Math.round(o.seconds)}-second cinematic ${what} built as ${n} clear choreographed combination${n > 1 ? 's' : ''}, each one a fast chain of attack, defense, counter and repositioning; the initiative changes hands between combinations. Bodies keep moving through every beat: footwork, spins, crossing passes, ducks and immediate re-entry, never a reset to a neutral pose. The camera moves with the action and cuts on impact and motion.`,
    `retention_analysis:\n${o.cast.map((c, i) => `Subject ${i + 1} remains ${c.name}${c.weapon ? ` with ${flat(c.weapon)}` : ''}`).join('; ')}. Faces, outfits and weapons stay identical in every shot; there is exactly one of each fighter. Screen direction is kept across every cut: each fighter stays on her own side of the frame (left or right, as the first shot sets it) and they never swap places, unless the action of that shot explicitly describes a crossing pass or a spin that moves them past each other.`,
    `detailed_description:\n${desc}`,
    `overall_soundscape:\n${end(flat(o.soundscape) || 'Fast footwork, cloth snaps, heavy air-cuts, crisp impacts and clashes, breathing under effort')} Sound effects only, no music.${o.shots.some((s) => s.line && s.speaker) ? '' : ' No dialogue: nobody says any words, in any language.'}`,
    `non_diegetic_music:\n${flat(o.music) || 'N/A'}`,
  ].join('\n\n');
}

/** Nome da arma em inglês para o prompt ("Manoplas de RIN" → "RIN's metal gauntlets"); a bíblia grava os objetos em português. */
export function weaponEnglish(name: string): string {
  const m = /^(.+?)\s+(?:de|do|da|dos|das)\s+([\p{Lu}][\p{Lu}\p{N} _-]+)$/u.exec(name.trim());
  const thing = (m ? m[1]! : name).toLowerCase();
  const dict: Array<[RegExp, string]> = [
    [/manoplas?|luvas? de metal/, 'metal gauntlets on both hands'], [/katana/, 'katana'], [/espadas?/, 'sword'], [/lan[cç]as?/, 'spear'],
    [/machad/, 'axe'], [/adagas?|punhal/, 'dagger'], [/bast[aã]o|cajado/, 'staff'], [/pistolas?/, 'pistol'], [/rev[oó]lver/, 'revolver'],
    [/arco/, 'bow'], [/escudo/, 'shield'], [/foice/, 'scythe'], [/martelo/, 'hammer'], [/nunchaku/, 'nunchaku'], [/chicote/, 'whip'],
  ];
  const en = dict.find(([re]) => re.test(thing))?.[1];
  if (!en) return name;
  return m ? `${m[2]}'s ${en}` : en;
}

/**
 * CATÁLOGO das LoRAs de luta, com a força e a palavra-gatilho que cada autor recomenda (páginas do Civitai, 31/12).
 * O roteiro de cenas escolhe até 4 por cena de luta (campo "loras": ids daqui); sem escolha, vale o conjunto automático.
 */
export const FIGHT_LORA_CATALOG: Array<{ id: string; files: string[]; strength: number; trigger?: string; words?: string; use: string }> = [
  { id: 'combat', files: ['H3_COMBAT_V3.safetensors', 'H3_Combat_V2.safetensors'], strength: 0.6, use: 'mão livre: socos, chutes, aparos e desvios assimétricos, dano que acumula (Combat V3, 0,5–0,65, sem gatilho)' },
  { id: 'weapon', files: ['Bunny_weapon_combatV1.safetensors'], strength: 0.85, trigger: 'BUNNY', use: 'armas brancas e lâminas de energia: ataque → contato → desvio → recuperação, floreios, giros, troca de lugar (Weapon Combat, 0,7–0,9, gatilho BUNNY)' },
  { id: 'gunfu', files: ['GunFu.safetensors'], strength: 0.9, trigger: 'BUNNY', use: 'armas de fogo de perto: controle do cano, desarmes, tiro à queima-roupa (GunFu, 0,9, gatilho BUNNY)' },
  { id: 'flow', files: ['H3_Fight_Flow_V2.safetensors', 'H3_Fight_Flow_V1.safetensors'], strength: 0.45, words: 'interação', use: 'camada de interação: iniciativa → resposta → contato → troca de iniciativa, sem voltar à guarda parada (Fight Flow V2, no máximo 0,6)' },
  { id: 'tension', files: ['H3_High_Tension_Combat.safetensors'], strength: 0.5, use: 'explosão e atrito: sequências curtas de ataque e defesa com reação forte a cada golpe (High-Tension)' },
  { id: 'kinetic', files: ['KinetiX_act_kinetic_chain_h3_v1.safetensors'], strength: 1.3, words: 'grounded foot drive, rotational hip torque, fluid spinal whip, kinetic follow-through', use: 'força do corpo inteiro: pé → quadril → tronco → ombro → golpe; acaba com o "braço de macarrão" (KinetiX Kinetic Chain, slider +1,0–1,5; +2,0–3,0 no golpe final)' },
  { id: 'hitstop', files: ['KinetiX_act_hit_stop_h3_v2.safetensors', 'KinetiX_act_hit_stop_h3_v1.safetensors'], strength: 1.2, words: 'brief hit-stop micro-freeze at the instant of contact, the weapon bites with palpable resistance before the motion releases', use: 'peso do impacto: micro-congelamento de 0,05–0,1 s no contato, a lâmina ou o punho "morde" (KinetiX Hit-Stop, +0,8–1,5 cinema; +2,0–3,0 no golpe final)' },
  { id: 'windup', files: ['KinetiX_act_windup_tension_h3_v1.2.safetensors', 'KinetiX_act_windup_tension_h3_v1.safetensors'], strength: 1.2, words: 'deliberate wind-up holding coiled tension at the peak of the backswing, then an explosive high-velocity release', use: 'golpe pesado anunciado: carga lenta e enrolada → soltura explosiva, contra o balanço de ritmo igual (KinetiX Windup Tension V1.2, +0,8–1,5)' },
  { id: 'friction', files: ['KinetiX_dyn_surface_friction_h3_v1.safetensors'], strength: 1.5, words: 'boots bite the ground, hard braking with zero foot sliding', use: 'pés no chão: pisadas que agarram, freadas secas, sem pés deslizando (KinetiX Surface Friction, + agarra / − desliza; use negativo só para gelo)' },
  { id: 'vfx', files: ['CROWN_H3_VFX_Combat_Boost_V2_r64.safetensors'], strength: 0.55, trigger: 'sd25_vfx_combat', use: 'poderes e energia: raios, cortes de energia, ondas de choque (CROWN VFX, ~0,55, gatilho sd25_vfx_combat)' },
  { id: 'anime2d', files: [BUNNY_2D], strength: 0.65, use: 'só em ANIME: traço 2D puro de anime, sem cara de 3D, em ação e em atuação (BUNNY Pure 2D Anime, 0,6–0,7, sem gatilho; o app usa ela em toda cena de anime e tira as LoRAs de movimento realistas)' },
  { id: 'animefast', files: [ANIME_FAST], strength: 1.0, words: ANIME_FAST_WORDS, use: 'só em ANIME, cenas de ação: velocidade de sakuga — borrões alongados nos membros, rastros em camadas, arrancada instantânea (KinetiX Anime Fast Motion, slider ~1,0, sem gatilho)' },
  { id: 'sakuga', files: ['sakuga_staging_r16.safetensors'], strength: 0.65, use: 'só em ANIME: cortes, timing e encenação de anime de ação (Sakuga, gatilho sakuga_style)' },
  { id: 'repair', files: ['Motion_Repair_V2.safetensors', 'Motion_Repair.safetensors'], strength: 0.4, use: 'giros rápidos e combos longos sem membros quebrados (Motion Repair, 0,3–0,5)' },
];

/** Conjunto escolhido pelo roteiro (ids do catálogo, até 4) → LoRAs, gatilhos e palavras de ativação. */
export function chosenFightStack(ids: string[], kind: FightKind, o: { have: (file: string) => boolean; anime?: boolean; finisher?: boolean }): FightStack | undefined {
  const loras: FightStack['loras'] = []; const words: string[] = []; const notes: string[] = []; const extra: string[] = [];
  /* anime com a BUNNY 2D instalada (fora do golpe final): ela entra sempre e as LoRAs de movimento realistas saem (pedido do autor) */
  const b2d = o.anime && !o.finisher && o.have(BUNNY_2D);
  if (b2d) ids = ['anime2d', ...(kind !== 'dialogo' ? ['animefast'] : []), ...ids.filter((x) => ['weapon', 'gunfu', 'vfx', 'repair', 'animefast'].includes(String(x).toLowerCase().trim()))];
  for (const id of [...new Set(ids.map((x) => String(x).toLowerCase().trim()))].slice(0, 4)) {
    const it = FIGHT_LORA_CATALOG.find((c) => c.id === id);
    if (!it || ((id === 'sakuga' || id === 'anime2d' || id === 'animefast') && !o.anime)) continue;
    const file = it.files.find(o.have);
    if (!file) { notes.push(`${id} ausente`); continue; }
    const s = id === 'animefast' ? (o.finisher ? 1.5 : 1.0) : b2d && id !== 'anime2d' ? (id === 'repair' ? (file === 'Motion_Repair_V2.safetensors' ? 0.5 : 0.3) : id === 'vfx' ? 0.45 : 0.6) : o.finisher && id === 'kinetic' ? 2.2 : o.finisher && id === 'hitstop' ? 2.5 : o.finisher && id === 'windup' ? 2.0 : it.strength;
    loras.push({ file, strength: s });
    if (it.trigger) words.push(it.trigger);
    if (id === 'flow') words.push(kind === 'armas' || kind === 'poderes' ? 'Melee weapon interaction.' : kind === 'gun-fu' ? 'Gun-fu interaction.' : 'Unarmed combat interaction.');
    if (it.words && id !== 'flow') extra.push(it.words);
  }
  if (!loras.length) return undefined;
  const head = o.anime && loras.some((l) => /sakuga/i.test(l.file)) ? ['2d anime style', 'sakuga_style'] : [];
  return { loras, prefix: [...head, ...words, ...extra].join(', '), notes };
}
