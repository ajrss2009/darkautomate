import assert from 'node:assert/strict';
import type { Project } from '../shared/types';
import { briefKeywords, genreOf, musicBrief, userMusicTags, wantsScore } from '../main/music-brief';

const sc = (id: string, durationSec: number, emotion: string, title = '') => ({ id, durationSec, emotion, title, narration: 'fala', kind: 'video' });
const p = {
  id: 'x', name: 'x', routeId: 'quadrinho-video-dialogos', videoType: 'custom',
  idea: 'Use estas imagens como referência, os paineis como storyboard. Estilo 1950 technicolor. Trilha sonora como um piano lento e melódico.',
  scenes: [sc('s01', 8, 'tenso', 'O flagra no corredor'), sc('s02', 10, 'medo'), sc('s03', 8, 'carinho'), sc('s04', 8, 'raiva'), sc('s05', 9, 'surpresa'), sc('s06', 8, 'triste')],
} as unknown as Project;

// só as frases sobre trilha viram tags; instruções de produção ficam de fora
assert.deepEqual(userMusicTags(p.idea), ['piano', 'slow tempo', 'melodic']);
assert.ok(wantsScore(p));
assert.ok(!wantsScore({ ...p, routeId: 'explainer-mixed', skillId: undefined, scenes: [] } as unknown as Project));

const b = musicBrief(p);
assert.match(b.style, /^instrumental film soundtrack, no vocals, piano, slow tempo, melodic, 1950s Hollywood film score/);
assert.ok(!/storyboard|imagens/i.test(b.style), 'instrução de produção não vai para a música');
assert.equal(b.style.split(', ').filter((x) => x === 'piano').length, 1, 'tags sem repetição');
assert.ok(b.style.length <= 600);
// arco: intro → … → clímax (surpresa, o pico do meio) → outro, cobrindo o vídeo inteiro
assert.equal(b.sections[0]!.label, 'intro');
assert.equal(b.sections[b.sections.length - 1]!.label, 'outro');
assert.equal(b.sections.find((s) => s.label === 'chorus')?.scenes.includes('s05'), true);
assert.equal(b.sections[0]!.from, 0);
assert.equal(b.sections[b.sections.length - 1]!.to, 51);
assert.ok(b.sections.length <= 6);
assert.equal(b.lyrics.split('\n\n').length, b.sections.length);
assert.match(b.lyrics, /^\[intro\]\n\[instrumental\]/);
// título "flagra" não vira choque quando a emoção da fala diz "tenso"
assert.match(b.sections[0]!.tags, /suspenseful/);
assert.ok(briefKeywords(b).includes('piano') && !briefKeywords(b).includes('that'));

/* gênero da história: fantasia gótica (alma, ritual, feiticeiro) puxa coral e harpa; sem sinal claro, nada */
const goth = { name: 'Teste', idea: 'O feiticeiro abre o receptáculo e guia a alma do marido', scenes: [{ title: 'Ritual', narration: 'Uma alma é atraída pela vida.' }] } as unknown as Project;
assert.match(genreOf(goth), /gothic fantasy/);
assert.match(musicBrief({ ...goth, skillId: 'quadrinho-video-dialogos', scenes: [{ id: 's1', title: 'Ritual', narration: 'Uma alma é atraída pela vida.', durationSec: 8 }] } as unknown as Project).style, /gothic fantasy score/);
assert.equal(genreOf({ name: 'Aula', idea: 'Como funciona um motor', scenes: [] } as unknown as Project), '');
console.log('music-brief ok');
