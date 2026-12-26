/*
 * EDITOR DE STORYBOARD (ideia do storyboard + "diretor 3D" do DramaClaw, código próprio).
 * Cada plano da cena pode ganhar um GUIA 3D: bonecos cinza e objetos montados no estúdio 3D, com a câmera escolhida.
 * O guia vai ao gerador como referência de COMPOSIÇÃO (ângulo, distância, onde cada um está e para onde olha) —
 * nunca como rosto, roupa ou cenário, que vêm das folhas do elenco.
 */
import * as fs from 'fs';
import * as path from 'path';

export interface GuideItem { sceneId: string; shot?: number; dataUrl: string; cam?: unknown; notes?: string; layout?: string; scene3d?: unknown }
export interface StoryShot { t?: number; framing?: string; camera?: string; action?: string; speaker?: string; line?: string; offscreen?: boolean }

const safeId = (x: string) => String(x ?? '').replace(/[^\w-]+/g, '').slice(0, 40);

/** Arquivo do guia 3D do plano (1 = plano de abertura): scenes/<id>/storyboard/guia-3d-<k>.png */
export function guide3dFile(projectDir: string, sceneId: string, shot = 1): string {
  return path.join(projectDir, 'scenes', safeId(sceneId), 'storyboard', `guia-3d-${Math.max(1, Math.floor(shot) || 1)}.png`);
}

/** Guia 3D do plano de abertura, se existir (é o que conta para o 1º quadro e o ref2v). */
export function sceneGuide3d(projectDir: string, sceneId: string | undefined): string | undefined {
  if (!sceneId) return undefined;
  const f = guide3dFile(projectDir, sceneId, 1);
  return fs.existsSync(f) ? f : undefined;
}

/** Grava os guias enviados pelo estúdio 3D (PNG em data URL) e a câmera de cada um (JSON ao lado). */
export function saveGuides(projectDir: string, items: GuideItem[]): string[] {
  const out: string[] = [];
  for (const it of items ?? []) {
    const m = /^data:image\/(png|jpe?g|webp);base64,(.+)$/i.exec(String(it?.dataUrl ?? ''));
    if (!m || !safeId(it.sceneId)) continue;
    const f = guide3dFile(projectDir, it.sceneId, it.shot ?? 1);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, Buffer.from(m[2]!, 'base64'));
    fs.writeFileSync(f.replace(/\.png$/, '.json'), JSON.stringify({ cam: it.cam ?? null, notes: it.notes ?? '', layout: guideLayoutText(it.layout), scene3d: it.scene3d ?? null, savedAt: new Date().toISOString() }, null, 2));
    out.push(f);
  }
  return out;
}

/** Posições dos bonecos (inglês, do estúdio): "HELENA: left of frame, facing the camera, talking; …" — curto e sem quebras. */
export function guideLayoutText(x: unknown): string {
  return typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, 600) : '';
}

/** Posições dos bonecos gravadas junto do guia do plano (texto vazio se não houver). */
export function guideLayout(projectDir: string, sceneId: string, shot = 1): string {
  try { return guideLayoutText((JSON.parse(fs.readFileSync(guide3dFile(projectDir, sceneId, shot).replace(/\.png$/, '.json'), 'utf8')) as { layout?: string }).layout); } catch { return ''; }
}

/** Cláusula do guia 3D com as posições de cada boneco (cada um é o personagem de mesmo nome). */
export function guide3dClause(layout?: string): string {
  const l = guideLayoutText(layout);
  return l ? `${GUIDE3D_CLAUSE}; each mannequin stands in for the named character — place them exactly like this: ${l}` : GUIDE3D_CLAUSE;
}

/** Apaga o guia 3D de um plano. */
export function removeGuide(projectDir: string, sceneId: string, shot = 1): boolean {
  const f = guide3dFile(projectDir, sceneId, shot);
  let ok = false;
  for (const x of [f, f.replace(/\.png$/, '.json')]) if (fs.existsSync(x)) { fs.rmSync(x, { force: true }); ok = true; }
  return ok;
}

/** Normaliza os planos editados na grade (função pura): campos de texto aparados, t crescente dentro da cena. */
export function cleanShots(shots: unknown, durationSec?: number): StoryShot[] {
  const arr = Array.isArray(shots) ? shots : [];
  const dur = Number(durationSec) > 0 ? Number(durationSec) : undefined;
  const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
  const out = arr.slice(0, 8).map((x, i) => {
    const o = (x ?? {}) as Record<string, unknown>;
    let t = Number(o['t']);
    if (!Number.isFinite(t) || t < 0) t = i === 0 ? 0 : NaN;
    const s: StoryShot = { t: Number.isFinite(t) ? Math.round(t * 100) / 100 : undefined, framing: str(o['framing']), camera: str(o['camera']), action: str(o['action']), speaker: str(o['speaker']), line: str(o['line']) };
    if (o['offscreen'] === true) s.offscreen = true;
    return s;
  }).filter((s) => s.action || s.line || s.framing);
  /* t ausente ou fora de ordem: espalha igual pela cena */
  const bad = out.some((s, i) => s.t === undefined || (i > 0 && s.t! <= out[i - 1]!.t!) || (dur && s.t! >= dur));
  if (bad && out.length) { const step = (dur ?? out.length * 2) / out.length; out.forEach((s, i) => { s.t = Math.round(i * step * 100) / 100; }); }
  if (out[0]) out[0].t = 0;
  for (const s of out) for (const k of Object.keys(s) as Array<keyof StoryShot>) if (s[k] === undefined) delete s[k];
  return out;
}

/** Texto da referência do guia 3D no prompt (ref2v/imagem com elenco). */
export const GUIDE3D_CLAUSE = 'is a gray 3D blocking mock-up made by the director, used ONLY for camera angle, lens/framing, camera height, distance and where each figure stands and faces; the gray mannequins and boxes are placeholders — faces, bodies, clothes and the place come from the other pictures and the text; never copy its gray colors, plain materials or empty background';
