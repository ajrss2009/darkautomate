import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Binding, Settings } from '../shared/types';
import * as ff from './ffmpeg';
import { isHttpHarness, resolveHarness, runHarness } from './harness';
import { parseReview } from './scene-review';

/*
 * REVISOR DE FIDELIDADE DO REMIX: depois de cada clipe, uma folha com 4 quadros do plano do ORIGINAL (linha de cima) e 4
 * quadros do clipe do REMIX nos mesmos instantes relativos (linha de baixo) vai para uma IA com visão, que compara a FORMA:
 * ângulo e altura da câmera, distância/enquadramento, movimento, quantos personagens e em que lado do quadro cada um está,
 * quem entra e sai e quando, direção/dureza/cor da luz, e a energia da ação (a reação do clímax). O CONTEÚDO pode mudar
 * (história nova, outro elenco, outro presente): isso não é defeito. Problema achado → o clipe é refeito UMA vez com as
 * correções no prompt (ação corretiva só quando o revisor detecta). Gatos na cozinha, 26/12: câmera mais alta e perto que
 * o original, gato cinza saindo cedo e reação final fraca passaram sem ninguém ver.
 */

export const FIDELITY_CHECKS = [
  'CÂMERA: ângulo (altura dos olhos, plongée, contra-plongée), altura e lado da câmera iguais ao original',
  'ENQUADRAMENTO: mesma distância (plano geral, médio, close) e o mesmo corte do corpo; o que está em primeiro plano no original (pia, mesa, balcão) continua em primeiro plano',
  'MOVIMENTO DE CÂMERA: parada se o original está parado; o mesmo movimento se o original se move',
  'POSIÇÃO: o mesmo número de personagens em quadro e cada um do MESMO LADO do quadro que o correspondente do original, em cada instante; quem entra/sai, entra/sai no mesmo momento',
  'LUZ: mesma direção da luz principal, mesma dureza (suave/dura), mesma chave (clara/escura) e mesma temperatura de cor',
  'ENERGIA: a ação e a reação têm a mesma intensidade do original no mesmo instante (um grito/susto/raiva explosiva no original não pode virar um gesto contido)',
  'DUPLOS: a MESMA pessoa duas vezes no quadro do remix (o ombro/perfil dela na borda E ela inteira no meio, gêmeos, clones) ou uma pessoa a mais que não existe no plano original — aponte SEMPRE, mesmo que o resto esteja fiel (fix: "NAME appears only once: …")',
  'FIGURINO DE BICHO: bicho sem roupa no original continua sem roupa no remix (a não ser que o pedido diga o contrário)',
];

/** Folha 4×2: em cima o plano do original [start, start+dur], embaixo o clipe, nos mesmos instantes relativos. */
export async function fidelitySheet(ffmpeg: string, ffprobe: string, ref: string, start: number, dur: number, clip: string, out: string, signal?: AbortSignal): Promise<string | undefined> {
  const cd = Math.max(0.5, await ff.duration(ffprobe, clip).catch(() => dur));
  const rel = [0.1, 0.37, 0.63, 0.9];
  const dir = path.dirname(out);
  fs.mkdirSync(dir, { recursive: true });
  const files: string[] = [];
  for (const [k, r] of rel.entries()) {
    for (const [tag, src, t] of [['o', ref, start + dur * r], ['r', clip, cd * r]] as const) {
      const f = path.join(dir, `fid-${tag}${k}.jpg`);
      const label = tag === 'o' ? `ORIGINAL ${(dur * r).toFixed(1)}s` : `REMIX ${(cd * r).toFixed(1)}s`;
      await ff.run(ffmpeg, ['-y', '-v', 'error', '-ss', t.toFixed(2), '-i', src, '-frames:v', '1', '-vf', `scale=-2:420,pad=ceil(iw/2)*2:ih,drawtext=text='${label}':x=8:y=8:fontsize=20:fontcolor=yellow:box=1:boxcolor=black@0.6`, f], signal).catch(() => undefined);
      files.push(f);
    }
  }
  const ok = files.filter((f) => fs.existsSync(f));
  if (ok.length < 8) return undefined;
  const order = [...files.filter((_, i) => i % 2 === 0), ...files.filter((_, i) => i % 2 === 1)];
  const args = ['-y', '-v', 'error'];
  for (const f of order) args.push('-i', f);
  const scaled = order.map((_, i) => `[${i}:v]scale=-2:420,setsar=1[s${i}]`).join(';');
  await ff.run(ffmpeg, [...args, '-filter_complex', `${scaled};${order.map((_, i) => `[s${i}]`).join('')}xstack=inputs=8:layout=0_0|w0_0|w0+w1_0|w0+w1+w2_0|0_h0|w0_h0|w0+w1_h0|w0+w1+w2_h0`, '-frames:v', '1', out], signal);
  for (const f of files) fs.rmSync(f, { force: true });
  return fs.existsSync(out) ? out : undefined;
}

export function fidelityPrompt(sheet: string, o: { mode?: string; similarity?: number; idea?: string; scene?: string }): string {
  const sim = Number(o.similarity ?? 80);
  return [
    `Você é o REVISOR DE FIDELIDADE de um remix de vídeo. Abra a imagem "${sheet}": a linha de CIMA tem 4 quadros do plano do vídeo ORIGINAL; a linha de BAIXO, 4 quadros do clipe do REMIX nos mesmos instantes relativos (o tempo está no canto).`,
    `O remix deve copiar a FORMA do original (câmera, enquadramento, posição dos personagens, luz, ritmo e energia) com semelhança ${sim}/100, mas o CONTEÚDO pode ser outro (modo ${o.mode ?? 'mesma história'}: elenco, objetos, cenário e piada podem mudar). NÃO aponte diferença de conteúdo, de espécie, de cor de objeto ou de história.`,
    o.idea ? `Pedido do remix: ${o.idea.slice(0, 500)}` : '',
    o.scene ? `O que esta cena do remix deveria mostrar: ${o.scene.slice(0, 700)}` : '',
    'Compare coluna a coluna e aponte SÓ estes desvios de forma, quando forem claros:', FIDELITY_CHECKS.map((x) => `- ${x}`).join('\n'),
    `Com semelhança abaixo de 50 tolere diferenças pequenas de enquadramento; acima de 70 seja rigoroso.`,
    'Para cada desvio, "fix" é UMA instrução em INGLÊS para o gerador de vídeo (ex.: "eye-level static camera, medium shot from the counter edge, sink in the foreground", "the grey cat stays in frame on the right until the end", "the orange cat screams in rage with mouth wide open, arms raised, at the end").',
    'Responda SÓ com JSON: {"ok": true|false, "issues": [{"t": segundos, "problem": "…", "fix": "…"}]} — issues vazio se a forma estiver fiel.',
  ].filter(Boolean).join('\n\n');
}

/** As instruções "fix" do revisor viram um bloco de correção para o prompt do gerador. Função pura. */
export function fidelityCorrection(issues: string[]): string {
  const fixes = issues.map((x) => (x.split('→')[1] ?? x).trim()).filter(Boolean);
  return fixes.length ? ` CORRECTIONS (match the original shot exactly in form): ${fixes.join('; ')}.` : '';
}

/** Roda o revisor com o harness do projeto primeiro (depois os de visão). undefined = ninguém conseguiu revisar. */
export async function reviewFidelity(s: Settings, chain: Binding[], sheet: string, prompt: string, signal: AbortSignal, log: (l: string) => void): Promise<string[] | undefined> {
  const vision: Binding[] = [{ type: 'harness', harness: 'claude', model: 'sonnet' }, { type: 'harness', harness: 'antigravity' }, { type: 'harness', harness: 'codex' }];
  const own = chain.filter((x) => x.type === 'harness');
  const ordered = [...own, ...vision.filter((v) => !own.some((x) => x.type === 'harness' && v.type === 'harness' && x.harness === v.harness))];
  const dir = path.dirname(sheet);
  for (const b of ordered) {
    try {
      const { id, cfg, model } = await resolveHarness(s, b as Extract<Binding, { type: 'harness' }>);
      log(`revisor de fidelidade do remix (${id}${model ? '/' + model : ''}): câmera, enquadramento, posição, luz e energia contra o original…`);
      const http = isHttpHarness(cfg);
      const r = await runHarness(cfg, { cwd: dir, prompt, model, signal, timeoutSec: 420, images: http ? [sheet] : undefined, tools: http ? undefined : { roots: [dir], allowShell: false } } as Parameters<typeof runHarness>[1]);
      if (!r.ok && !r.stdout.includes('{')) continue;
      return parseReview(r.stdout);
    } catch (e) { if (signal.aborted) throw e; log(`revisor de fidelidade: ${(e as Error).message.slice(0, 140)}`); }
  }
  return undefined;
}
