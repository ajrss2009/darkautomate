/*
 * PRÉ-VISUALIZAÇÃO AUTOMÁTICA (lógica pura, sem THREE): do plano de cenas para bonecos, câmera, cenário e luz de cada plano.
 * Ideias adaptadas do Toonflow (TrumanMap, MIT, Copyright (c) 2026 HBAI-Ltd): palavras de enquadramento/ângulo/movimento
 * (stageShots.ts), altura visível por enquadramento e elevação por ângulo (cameraDocument.ts), elenco em arco de frente
 * para a câmera (castOffsets), plano/contraplano por fala (createDialogueCoverage) e luz por hora do dia e clima (sceneMood.ts).
 * Código nosso; nada copiado literalmente. Carregado no estúdio (window.SBPrevis) e nos testes (require).
 */
(function (root) {
  'use strict';
  var low = function (s) { return String(s || '').toLowerCase(); };

  /* enquadramento → quanto da altura do corpo (1,75 m) cabe no quadro (Toonflow: extremeWide 4, wide 1.3, medium .65, close .4, closeUp .2) */
  var SIZE_WORDS = [
    [/extreme(ly)? close|extreme close-up|ecu\b|insert|detalhe|macro|plano detalhe/, 'closeUp'],
    [/extreme wide|establishing|aerial|plano geral aberto|grande plano geral|panor/, 'extremeWide'],
    [/medium close|\bmcu\b|plano médio fechado|plano medio fechado|over[- ]the[- ]shoulder|\bots\b/, 'close'],
    [/close-up|closeup|close up|\bcu\b|primeiro plano|primeir[íi]ssimo/, 'closeUp'],
    [/\bclose\b/, 'close'],
    [/wide|full shot|long shot|plano geral|plano conjunto|plano inteiro|corpo inteiro/, 'wide'],
    [/medium|mid shot|two-shot|two shot|plano médio|plano medio|plano americano|cowboy/, 'medium'],
  ];
  var VISIBLE = { extremeWide: 4, wide: 1.4, medium: 0.75, close: 0.5, closeUp: 0.3 };
  /* lente (mm, full frame) por enquadramento: grande-angular no geral, tele no close */
  var LENS = { extremeWide: 24, wide: 28, medium: 35, close: 50, closeUp: 85 };
  /* altura do ponto de mira (m) */
  var AIM_Y = { extremeWide: 1.0, wide: 1.0, medium: 1.3, close: 1.5, closeUp: 1.58 };
  var ANGLE_WORDS = [
    [/overhead|top[- ]down|bird'?s?[- ]eye|zenital|plano zenital|vista de cima/, 'overhead'],
    [/high[- ]angle|plong[ée]e|from above|de cima|câmera alta|camera alta/, 'high'],
    [/low[- ]angle|contra[- ]plong[ée]e|from below|de baixo|câmera baixa|camera baixa|worm/, 'low'],
    [/dutch|tilted|inclinad|holand/, 'dutch'],
    [/eye[- ]level|altura dos olhos|neutral angle|straight-on/, 'eye'],
  ];
  /* elevação da câmera (graus acima do horizonte), como no Toonflow: eye 3, high 32, low -22, overhead 78 */
  var ELEVATION = { eye: 3, high: 32, low: -22, overhead: 78, dutch: 3 };
  var MOVE_WORDS = [
    [/handheld|na mão|câmera na mão/, 'handheld'], [/track(s|ing)?\b|follow|dolly along|acompanha|segue/, 'follow'],
    [/push(es|ing)?[- ]?in|dolly in|aproxima|zoom(s|ing)? in|creeps? in/, 'push'], [/pull(s|ing)?[- ]?(out|back)|dolly out|afasta|zoom(s|ing)? out/, 'pull'],
    [/orbit|arc shot|circula/, 'orbit'], [/\bpan(s|ning)?\b/, 'pan'], [/\btilt(s|ing)?\b/, 'tilt'], [/crane|jib|grua/, 'crane'],
    [/static|locked|fixed|tripod|tripé|parada|fixa/, 'static'],
  ];
  function pick(words, text, dflt) { var t = low(text); for (var i = 0; i < words.length; i++) if (words[i][0].test(t)) return words[i][1]; return dflt; }
  function parseSize(text) { return pick(SIZE_WORDS, text, 'medium'); }
  function parseAngle(text) { return pick(ANGLE_WORDS, text, 'eye'); }
  function parseMove(text) { return pick(MOVE_WORDS, text, 'static'); }
  function isOts(text) { return /over[- ]the[- ]shoulder|\bots\b|por cima do ombro|sobre o ombro/.test(low(text)); }

  /* ação → pose dos bonecos do estúdio (ids do POSES do storyboard-studio) */
  var POSE_WORDS = [
    [/\bdriv|behind the wheel|steering|dirig|ao volante/, 'driving'],
    [/\blying|lies (down|on)|deitad|asleep on|collapsed/, 'lying'],
    [/kneel|ajoelh/, 'kneeling'], [/crouch|squat|agach|cócoras/, 'crouching'],
    [/\bsit|seated|sentad|on the (sofa|couch|bench|chair)/, 'sitting'],
    [/\brun|sprint|corre|correndo/, 'running'], [/\bwalk|strid|anda|caminh/, 'walking'],
    [/phone|cell|celular|telefone/, 'phone'], [/point|aponta|reach(es|ing)? (out |toward|for)|estende a mão/, 'pointing'],
    [/arms crossed|crossed arms|braços cruzados/, 'arms_crossed'],
    [/\beat|drink|sip|bite|come |comendo|bebe|bebendo/, 'eating'],
    [/punch|\bfight|\bhits?\b|\bslap|soco|briga|\btapa\b/, 'fighting'], [/danc|dança/, 'dancing'],
    [/carr(y|ies)|holding|holds|hands (over|out)|offers|segura|carrega|entrega|oferece|stack|lifts?/, 'holding'],
    [/wash|cook|open(s|ing)? (the )?(box|lid|door)|unbox|types?|lava|cozinha|abre/, 'interacting'],
    [/lean|apoiad|encostad/, 'leaning'], [/recoil|flinch|scream|grita|shock|startl|assust/, 'hurt'],
    [/talk|speak|says|tells|answers|fala|diz|responde|pergunta/, 'talking'],
  ];
  /* altura relativa pelo texto: criança, bebê, anão, gigante… (1 = adulto) */
  function sizeFor(text) {
    var t = low(text);
    if (/\b(baby|bebê|toddler)\b/.test(t)) return 0.45;
    if (/\b(child|kid|little (girl|boy)|criança|menin[oa]|garot[oa]|tiny|minúscul|small creature|pequenin)/.test(t)) return 0.62;
    if (/\b(dwarf|anã|anão|short (man|woman)|baixinh)/.test(t)) return 0.8;
    if (/\b(giant|gigante|colossal|towering|huge (man|woman|robot|creature)|enorme)/.test(t)) return 2.2;
    if (/\b(tall|alt[oa] e|very tall|altíssim)/.test(t)) return 1.12;
    return 1;
  }
  function poseFor(text, speaking) { var p = pick(POSE_WORDS, text, ''); return p || (speaking ? 'talking' : 'standing'); }

  /* o trecho da ação que fala de UM personagem (a frase com o nome dele); sem frase própria, a ação inteira */
  function aboutName(action, name, cast) {
    /* do nome até o próximo nome do elenco (ou o fim da frase): "TIAGO leans on the cooler while CAMILA drives" → TIAGO: leans; CAMILA: drives */
    var t = String(action || ''), lt = low(t), n = low(name), i = lt.indexOf(n);
    if (i < 0) return t;
    var end = lt.length;
    (cast || []).forEach(function (c) { var j = lt.indexOf(low(c), i + n.length); if (low(c) !== n && j > 0 && j < end) end = j; });
    var dot = lt.slice(i).search(/[.;!?]\s/); if (dot > 0 && i + dot + 1 < end) end = i + dot + 1;
    return t.slice(i, end);
  }

  /* quem está no plano: nomes do elenco citados na ação, mais quem fala (se não estiver fora de quadro) */
  function namesIn(shot, cast) {
    var text = [shot.action, shot.framing, shot.camera].join(' '), out = [];
    (cast || []).forEach(function (c) {
      var re = new RegExp('(^|[^\\p{L}])' + String(c).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^\\p{L}])', 'iu');
      if (re.test(text) && out.indexOf(c) < 0) out.push(c);
    });
    var sp = shot.speaker && String(shot.speaker).toUpperCase();
    if (sp && !shot.offscreen && (cast || []).indexOf(sp) >= 0 && out.indexOf(sp) < 0) out.push(sp);
    /* ordem de entrada na ação: quem aparece primeiro no texto fica à esquerda */
    var t = low(text);
    out.sort(function (a, b) { var ia = t.indexOf(low(a)), ib = t.indexOf(low(b)); return (ia < 0 ? 1e9 : ia) - (ib < 0 ? 1e9 : ib); });
    return out;
  }

  /* lado no quadro dito na ação ("on the left", "à direita") */
  function sideHint(text) {
    var t = low(text);
    if (/(right of (the )?frame|on the right|frame right|à direita|a direita|lado direito)/.test(t)) return 1;
    if (/(left of (the )?frame|on the left|frame left|à esquerda|a esquerda|lado esquerdo)/.test(t)) return -1;
    if (/(center of (the )?frame|centered|in the center|no centro)/.test(t)) return 0;
    return null;
  }

  /* posições no chão (x lateral, z profundidade; a câmera fica do lado +z): 1 no centro, 2 lado a lado a 1,6 m,
     3+ em arco aberto para a câmera (Toonflow castOffsets) */
  function castOffsets(count, vertical) {
    if (count <= 1) return [{ x: 0, z: 0 }];
    /* no vertical (9:16) o quadro é estreito: a dupla fica mais junta e escalonada em profundidade */
    if (count === 2) return vertical ? [{ x: -0.45, z: 0.25 }, { x: 0.45, z: -0.25 }] : [{ x: -0.8, z: 0 }, { x: 0.8, z: 0 }];
    var radius = Math.max(1.44, (count - 1) * 0.43), out = [];
    for (var i = 0; i < count; i++) {
      var a = Math.PI * (0.15 + 0.7 * i / (count - 1));
      out.push({ x: -Math.cos(a) * radius, z: -(Math.sin(a) - 0.65) * radius + (i % 2 ? 0.14 : -0.14) });
    }
    return out;
  }

  /* cenário pelo lugar/ambiente da cena */
  var ENV_WORDS = [
    [/kitchen|cozinha/, 'cozinha'], [/office|escritório|escritorio|desk|reunião|meeting room/, 'escritorio'],
    [/bedroom|quarto|bed\b|cama/, 'quarto'], [/restaurant|bar\b|cafe|café|lanchonete|diner|pub/, 'restaurante'],
    [/inside (the |a )?(car|sedan|suv|taxi|van)|car interior|interior do carro|dentro do carro|back ?seat|front seat/, 'carro'],
    [/park|parque|garden|jardim|praça|forest|floresta|trees/, 'parque'],
    [/street|road|avenue|avenida|rua|traffic|semáforo|semaforo|crosswalk|sidewalk|calçada|city|cidade/, 'rua'],
    [/desert|deserto|dunes|sand/, 'deserto'],
  ];
  function envFor(text) { return pick(ENV_WORDS, text, 'sala'); }

  /* luz pela hora e clima (Toonflow sceneMood: dia, fim de tarde, noite de luar, nublado, chuva à noite) */
  var MOODS = {
    dia: { label: 'Dia', sky: 0xdfe8f2, hemi: [0xffffff, 0xb9c2cf, 1.15], key: [0xfff6e8, 2.1], keyPos: [-5, 9, 6], fill: 0.55, fog: [20, 75] },
    tarde: { label: 'Fim de tarde', sky: 0xf2c79a, hemi: [0xffe2c0, 0x6b5a7a, 0.85], key: [0xffb46b, 2.4], keyPos: [-9, 3.2, 3], fill: 0.35, fog: [16, 60] },
    noite: { label: 'Noite', sky: 0x1a2236, hemi: [0x7f93c9, 0x1c2233, 0.9], key: [0xa9bdf0, 1.4], keyPos: [4, 7, -3], fill: 0.4, fog: [12, 48] },
    nublado: { label: 'Nublado', sky: 0xc7ced8, hemi: [0xd6dfea, 0x8f99a6, 1.35], key: [0xfff3e8, 1.1], keyPos: [-3, 10, 4], fill: 0.7, fog: [14, 55] },
    chuva: { label: 'Chuva à noite', sky: 0x151b28, hemi: [0x6f86b8, 0x151a26, 0.8], key: [0x9fb4e8, 1.2], keyPos: [3, 8, -4], fill: 0.35, fog: [8, 34], rain: true },
  };
  function moodFor(text) {
    /* chuva de verdade, não 'chuva de código'/'rain of sparks' */
    var t = low(text).replace(/(code|codes|código|digital|sparks?|faíscas?|confetti|petals?|pétalas?|data|light|luz)\s+(rains?|raining|chuva)|(rains?|chuva)\s+(of|de)\s+\w+/g, ' ');
    if (/\brain|chuva|storm|tempest/.test(t)) return /day|dia|afternoon|tarde\b/.test(t) && !/night|noite/.test(t) ? 'nublado' : 'chuva';
    if (/night|noite|neon|moonlight|luar|midnight|madrugada|dark street/.test(t)) return 'noite';
    if (/dusk|sunset|golden hour|fim de tarde|pôr do sol|por do sol|entardecer|twilight|crepúsculo/.test(t)) return 'tarde';
    if (/overcast|cloudy|nublad|grey sky|gray sky/.test(t)) return 'nublado';
    return 'dia';
  }

  /* câmera em coordenadas do estúdio (órbita: theta em volta do eixo y, phi do topo, r distância, ty altura do alvo, fov vertical) */
  function cameraFor(size, angle, o) {
    o = o || {};
    var aspect = o.aspect || 16 / 9;
    var lens = LENS[size];
    /* fov vertical do sensor 24 mm; no vertical (9:16) o quadro é alto: usa a altura do sensor 36 mm */
    var sensor = aspect < 1 ? 36 : 24;
    var fov = 2 * Math.atan(sensor / 2 / lens) * 180 / Math.PI;
    var visible = 1.75 * VISIBLE[size] * (o.people > 1 && (size === 'medium' || size === 'wide') ? 1.15 : 1);
    /* gente lado a lado no horizontal: a largura também tem de caber */
    var r = visible / 2 / Math.tan(fov * Math.PI / 360);
    if (o.spread) { var hfov = 2 * Math.atan(Math.tan(fov * Math.PI / 360) * aspect); r = Math.max(r, (o.spread + 0.7) / 2 / Math.tan(hfov / 2)); }
    var elev = ELEVATION[angle] != null ? ELEVATION[angle] : 3;
    return { r: Math.max(0.6, Math.min(30, r)), phi: (90 - elev) * Math.PI / 180, fov: Math.round(fov * 10) / 10, ty: AIM_Y[size], tilt: angle === 'dutch' ? 12 : 0, lens: lens };
  }

  /**
   * Plano completo: { env, mood, size, angle, move, lens, actors:[{name,pose,x,z,ry}], cam:{theta,phi,r,fov,ty,tilt,tx,tz} }.
   * shot = { framing, camera, action, speaker, line, offscreen }; ctx = { cast, setting, location, aspect, prevSpeaker }.
   */
  function planShot(shot, ctx) {
    ctx = ctx || {};
    var cast = (ctx.cast || []).map(function (c) { return String(c).toUpperCase(); });
    var desc = [shot.framing, shot.camera].join(' ');
    var size = parseSize(desc || shot.action), angle = parseAngle(desc), move = parseMove(desc);
    var names = namesIn(shot, cast);
    var vertical = (ctx.aspect || 16 / 9) < 1;
    var spots = castOffsets(names.length, vertical);
    var actors = names.map(function (n, i) {
      var about = aboutName(shot.action, n, cast), hint = sideHint(about);
      var p = spots[i];
      if (hint !== null && names.length > 1) p = { x: hint * (vertical ? 0.45 : 0.9), z: p.z };
      var speaking = !!(shot.speaker && String(shot.speaker).toUpperCase() === n && shot.line);
      return { name: n, pose: poseFor(about, speaking), x: +p.x.toFixed(3), z: +p.z.toFixed(3), ry: 0, speaking: speaking, size: sizeFor(about) };
    });
    /* sem lado dito para ninguém e com dois: mantém a ordem de entrada (esquerda→direita); com lados ditos, quem não disse vai para o lado livre */
    if (actors.length === 2 && actors[0].x === actors[1].x) actors[1].x = -actors[0].x || (vertical ? 0.45 : 0.8);
    /* olhar (Toonflow createDialogueCoverage): em dupla, cada um vira três-quartos para o outro; sozinho, de frente; quem fala olha quem escuta */
    if (actors.length >= 2) {
      var cx = actors.reduce(function (s, a) { return s + a.x; }, 0) / actors.length;
      actors.forEach(function (a) { a.ry = a.x < cx ? 0.75 : a.x > cx ? -0.75 : 0; });
    }
    /* câmera: mira em quem importa — quem fala no close, o grupo no geral */
    var focus = actors.filter(function (a) { return a.speaking; })[0] || (size === 'close' || size === 'closeUp' ? actors[0] : null);
    var spread = actors.length > 1 ? Math.max.apply(null, actors.map(function (a) { return a.x; })) - Math.min.apply(null, actors.map(function (a) { return a.x; })) : 0;
    var cam = cameraFor(size, angle, { aspect: ctx.aspect, people: actors.length, spread: focus && (size === 'close' || size === 'closeUp') ? 0 : spread });
    var tx = 0, tz = 0, theta = 0;
    if (focus && (size === 'close' || size === 'closeUp' || isOts(desc))) {
      tx = focus.x; tz = focus.z;
      /* contraplano: a câmera fica do lado de quem escuta, olhando o rosto de quem fala em três-quartos */
      theta = actors.length > 1 ? (focus.x < 0 ? 0.55 : -0.55) : 0;
      if (isOts(desc) && actors.length > 1) { var other = actors.filter(function (a) { return a !== focus; })[0]; tx = (focus.x * 2 + other.x) / 3; theta = focus.x < other.x ? 0.62 : -0.62; }
    } else if (actors.length) {
      tx = actors.reduce(function (s, a) { return s + a.x; }, 0) / actors.length;
      tz = actors.reduce(function (s, a) { return s + a.z; }, 0) / actors.length;
      theta = /profile|perfil|side view|lateral/.test(low(desc)) ? 1.2 : 0.18;
    }
    /* personagens fora do tamanho adulto: o close mira na cabeça de quem está em foco; o plano aberto cabe o mais alto */
    var tall = actors.reduce(function (m, a) { return Math.max(m, a.size || 1); }, 1);
    if (focus && (size === 'close' || size === 'closeUp') && (focus.size || 1) !== 1) { cam.ty *= focus.size; cam.r *= Math.max(0.6, focus.size); }
    else if (tall > 1) { cam.r *= tall; cam.ty = Math.min(cam.ty * tall, 0.9 * tall + 0.3); }
    var place = [ctx.location, ctx.setting].join(' ') || shot.action;
    /* insert (mão/objeto): mira baixa, nas mãos */
    if (/insert|detalhe/.test(low(desc)) || (size === 'closeUp' && /^[^.]{0,60}\b(hands?|mãos?)\b/.test(low(shot.action)))) cam.ty = 1.05;
    return {
      env: envFor([ctx.location, ctx.setting].join(' ') || shot.action), mood: moodFor(place), size: size, angle: angle, move: move, lens: cam.lens,
      actors: actors, cam: { theta: theta, phi: cam.phi, r: +cam.r.toFixed(3), fov: cam.fov, ty: cam.ty, tilt: cam.tilt, tx: +tx.toFixed(3), tz: +tz.toFixed(3) },
    };
  }

  var SIZE_PT = { extremeWide: 'plano geral aberto', wide: 'plano geral', medium: 'plano médio', close: 'plano médio fechado', closeUp: 'close / detalhe' };
  var ANGLE_PT = { eye: 'altura dos olhos', high: 'plongée (de cima)', low: 'contra-plongée (de baixo)', overhead: 'zenital', dutch: 'holandês (inclinado)' };
  var MOVE_PT = { static: 'parada', handheld: 'câmera na mão', follow: 'acompanha', push: 'aproxima', pull: 'afasta', orbit: 'circula', pan: 'panorâmica', tilt: 'tilt', crane: 'grua' };

  /** Tabela de planos (linhas para HTML/CSV): plano, tempo, enquadramento, ângulo, lente, movimento, quem, fala, ação. */
  function shotTableRows(boards) {
    var t = 0;
    return (boards || []).map(function (b) {
      var p = b.previs || planShot(b.src || { action: b.action }, {});
      var row = { shot: b.shot || b.id, start: +(t / 1000).toFixed(1), seconds: +((b.duration || 0) / 1000).toFixed(1), size: SIZE_PT[p.size] || p.size,
        angle: ANGLE_PT[p.angle] || p.angle, lens: (b.previs && b.previs.lens ? b.previs.lens : b.cam && b.cam.fov ? Math.round(12 / Math.tan(b.cam.fov * Math.PI / 360)) : p.lens) + ' mm', move: MOVE_PT[p.move] || p.move,
        who: (p.actors || []).map(function (a) { return a.name; }).join(', '), line: b.dialogue || '', action: b.action || '', image: b.ref3d || '' };
      t += b.duration || 0;
      return row;
    });
  }
  function csvCell(v) { var s = String(v == null ? '' : v); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function shotTableCsv(rows) {
    var head = ['plano', 'início (s)', 'duração (s)', 'enquadramento', 'ângulo', 'lente', 'movimento', 'quem', 'fala', 'ação'];
    return [head.join(';')].concat(rows.map(function (r) { return [r.shot, r.start, r.seconds, r.size, r.angle, r.lens, r.move, r.who, r.line, r.action].map(csvCell).join(';'); })).join('\n');
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function shotTableHtml(title, rows) {
    return '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>' + esc(title) + ' — tabela de planos</title>' +
      '<style>body{font:13px Segoe UI,Arial;margin:24px;color:#111}h1{font-size:18px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:6px;vertical-align:top;text-align:left}th{background:#f3f4f6}img{width:220px;display:block}@media print{img{width:160px}}</style>' +
      '<h1>' + esc(title) + ' — tabela de planos (' + rows.length + ')</h1><table><tr><th>Plano</th><th>Quadro</th><th>Tempo</th><th>Enquadramento</th><th>Ângulo</th><th>Lente</th><th>Movimento</th><th>Quem</th><th>Fala</th><th>Ação</th></tr>' +
      rows.map(function (r) {
        return '<tr><td>' + esc(r.shot) + '</td><td>' + (r.image ? '<img src="' + r.image + '">' : '') + '</td><td>' + r.start + ' s · ' + r.seconds + ' s</td><td>' + esc(r.size) + '</td><td>' + esc(r.angle) + '</td><td>' + esc(r.lens) + '</td><td>' + esc(r.move) + '</td><td>' + esc(r.who) + '</td><td>' + esc(r.line) + '</td><td>' + esc(r.action) + '</td></tr>';
      }).join('') + '</table></html>';
  }

  var api = { parseSize: parseSize, parseAngle: parseAngle, parseMove: parseMove, poseFor: poseFor, sizeFor: sizeFor, namesIn: namesIn, castOffsets: castOffsets, envFor: envFor, moodFor: moodFor,
    cameraFor: cameraFor, planShot: planShot, shotTableRows: shotTableRows, shotTableCsv: shotTableCsv, shotTableHtml: shotTableHtml, MOODS: MOODS, SIZE_PT: SIZE_PT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SBPrevis = api;
})(typeof window !== 'undefined' ? window : this);
