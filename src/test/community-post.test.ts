import * as assert from 'node:assert/strict';
import { communityPostPrompt, parseCommunityPost, postImageChain, postText, postTextChain, LINK_MARK } from '../main/community-post';

/* pedido: língua do projeto, marca do link, imagem sem texto */
const pr = communityPostPrompt({ name: 'Ele suspeitava', idea: 'drama', language: 'en-US' }, { title: 'He Suspected the Worst' }, 530);
assert.match(pr, /em en-US/);
assert.ok(pr.includes(LINK_MARK));
assert.match(pr, /He Suspected the Worst/);
assert.match(pr, /SEM nenhum texto/);

/* resposta: link entra antes das hashtags quando a IA esquece; enquete precisa de 2+ opções */
const p1 = parseCommunityPost({ text: 'Gancho forte!\nVocê confiaria nele?\n#drama #novela', poll: ['Sim', 'Não', 'Talvez'], imagePrompt: 'a tense dinner' }, 'pt-BR');
assert.equal(p1.text, `Gancho forte!\nVocê confiaria nele?\n▶ ${LINK_MARK}\n#drama #novela`);
assert.deepEqual(p1.poll, ['Sim', 'Não', 'Talvez']);
assert.equal(parseCommunityPost({ text: 'x', poll: ['só uma'] }, 'pt-BR').poll, undefined);
assert.throws(() => parseCommunityPost({}, 'pt-BR'));

/* texto final: link real ou aviso; enquete no fim */
assert.match(postText(p1, 'https://youtu.be/abc'), /▶ https:\/\/youtu\.be\/abc/);
assert.match(postText(p1), /\[link do vídeo\]/);
assert.match(postText(p1), /Enquete \(opcional\)[\s\S]*1\. Sim/);

/* geradores: thumbnail antes das imagens, sem builtin e sem repetir; texto = metadados */
const route = { steps: [
  { kind: 'image', enabled: true, bindings: [{ type: 'comfyui', server: 'local', workflow: 'z.json' }, { type: 'flow' }] },
  { kind: 'thumbnail', enabled: true, bindings: [{ type: 'flow' }, { type: 'builtin', tool: 'frame-thumbnail' }] },
  { kind: 'script', enabled: true, bindings: [{ type: 'harness', harness: 'a' }] },
  { kind: 'metadata', enabled: true, bindings: [{ type: 'api', provider: 'p' }] },
] } as never;
assert.deepEqual(postImageChain({ route }).map((b) => b.type), ['flow', 'comfyui']);
assert.deepEqual(postTextChain({ route }).map((b) => b.type), ['api']);
console.log('community-post ok');

/* moldura: último crop= da saída do cropdetect */
{
  const { parseCropDetect } = require('../main/community-post') as typeof import('../main/community-post');
  assert.deepEqual(parseCropDetect('x crop=1080:1080:0:0\ny crop=1024:1024:28:28\n'), { w: 1024, h: 1024, x: 28, y: 28 });
  assert.equal(parseCropDetect('nada'), undefined);
}
