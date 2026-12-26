/* Aba STORYBOARD: a grade de planos do projeto (ideia do storyboard do DramaClaw, código próprio).
   Cada cena é um cartão com os seus planos (shots): enquadramento, câmera, ação, quem fala e a fala — editáveis.
   Cada plano pode ter um GUIA 3D montado no estúdio (🧊 Diretor 3D): bonecos e objetos com a câmera escolhida; a
   geração usa esse guia como referência de composição (ângulo, distância, posições), nunca como rosto ou cenário.
   ▶ Quadro / ▶ Clipe refazem só aquela cena com as etapas da rota do projeto. */

type Child = Node | string | null | undefined | false;
function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string | boolean | ((e: Event) => void)> = {}, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (typeof v === 'function') el.addEventListener(k.replace(/^on/, ''), v);
    else if (typeof v === 'boolean') { if (v) el.setAttribute(k, ''); }
    else el.setAttribute(k, v);
  }
  for (const c of kids) if (c) el.append(c);
  return el;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Api = Record<string, (...a: any[]) => any>;
export interface StoryboardCtx { forge: Api; toast: (m: string, bad?: boolean) => void; main: HTMLElement; projectId?: string }

interface Shot { t?: number; framing?: string; camera?: string; action?: string; speaker?: string; line?: string; offscreen?: boolean }
interface Scene { id: string; title?: string; durationSec?: number; speaker?: string; narration?: string; visualIntent?: string; shots?: Shot[] }
interface Step { id: string; kind: string; scope: string; enabled: boolean }
interface Proj { id: string; name: string; aspect?: string; scenes: Scene[]; route?: { steps: Step[] } }
interface Files { guides: Array<string | null>; frame: string | null; clip: string | null }

export const FRAMINGS = ['extreme wide shot', 'wide shot', 'full shot', 'medium wide shot', 'medium shot', 'medium close-up', 'close-up', 'extreme close-up',
  'over-the-shoulder', 'two shot', 'insert', 'point of view'];
const FRAMING_PT: Record<string, string> = {
  'extreme wide shot': 'grande plano geral', 'wide shot': 'plano geral', 'full shot': 'plano inteiro', 'medium wide shot': 'plano americano',
  'medium shot': 'plano médio', 'medium close-up': 'plano médio fechado', 'close-up': 'close', 'extreme close-up': 'superclose',
  'over-the-shoulder': 'por cima do ombro', 'two shot': 'plano a dois', insert: 'insert/detalhe', 'point of view': 'ponto de vista',
};

let lastProject = '';

export async function renderStoryboardPage(ctx: StoryboardCtx): Promise<void> {
  const { forge, toast, main } = ctx;
  const list = ((await forge.listProjects()) as Array<{ id: string; name: string }>) ?? [];
  let pid = ctx.projectId ?? lastProject ?? '';
  if (pid && !list.some((p) => p.id === pid)) pid = '';
  const body = h('div', { class: 'sbg-body' });
  const pick = h('select', { class: 'sbg-pick', onchange: () => { pid = pick.value; lastProject = pid; void load(); } },
    h('option', { value: '' }, '— escolha o projeto —'), ...list.map((p) => { const o = h('option', { value: p.id }, p.name); if (p.id === pid) o.selected = true; return o; }));
  main.replaceChildren(
    h('div', { class: 'row' }, h('h2', {}, 'Storyboard'), h('span', { class: 'sp' }), pick,
      h('button', { onclick: () => void load() }, '↻ Atualizar'),
      h('button', { class: 'primary', onclick: () => void open3d() }, '🧊 Estúdio 3D (todas as cenas)')),
    h('p', { class: 'muted small' }, 'Cada cena com os seus planos. Edite enquadramento, câmera, ação e falas; monte o plano em 3D (🧊) e envie o guia ao projeto — a geração copia a câmera e as posições do 3D. ▶ Quadro / ▶ Clipe refazem só a cena.'),
    body);

  async function open3d(sceneId?: string) {
    if (!pid) { toast('Escolha um projeto', true); return; }
    await forge.storyboard3dOpen({ projectId: pid, sceneId });
  }

  async function load() {
    body.replaceChildren();
    if (!pid) { body.append(h('p', { class: 'muted' }, 'Escolha um projeto com plano de cenas.')); return; }
    const p = (await forge.getProject(pid)) as Proj;
    const files = ((await forge.storyboardSceneFiles(pid)) as Record<string, Files>) ?? {};
    if (!p.scenes?.length) { body.append(h('p', { class: 'muted' }, 'Este projeto ainda não tem plano de cenas — rode a etapa de plano de cenas antes.')); return; }
    const steps = (p.route?.steps ?? []).filter((s) => s.enabled && s.scope === 'scene');
    const imgStep = steps.find((s) => s.kind === 'image'), vidStep = steps.find((s) => s.kind === 'video');
    const vertical = p.aspect === '9:16';
    body.append(h('div', { class: `sbg-grid${vertical ? ' v' : ''}` }, ...p.scenes.map((sc) => sceneCard(p, sc, files[sc.id], imgStep, vidStep))));
  }

  function sceneCard(p: Proj, sc: Scene, f: Files | undefined, imgStep?: Step, vidStep?: Step): HTMLElement {
    let shots: Shot[] = (sc.shots?.length ? sc.shots : [{ t: 0, action: sc.visualIntent, speaker: sc.speaker, line: sc.narration }]).map((x) => ({ ...x }));
    const rows = h('div', { class: 'sbg-shots' });
    const dirty = h('span', { class: 'sbg-dirty' }, '');
    const mark = () => { dirty.textContent = '● não salvo'; };
    const draw = () => rows.replaceChildren(...shots.map((s, k) => shotRow(s, k)));
    function shotRow(s: Shot, k: number): HTMLElement {
      const guide = f?.guides?.[k] ?? null;
      const thumbSrc = guide ?? (k === 0 ? f?.frame : null);
      const thumb = thumbSrc ? h('img', { class: 'sbg-thumb', src: `${forge.mediaUrl(thumbSrc)}?v=${Date.now()}`, alt: '' }) : h('div', { class: 'sbg-thumb empty' }, 'sem imagem');
      const fr = h('select', { onchange: () => { s.framing = fr.value || undefined; mark(); } }, h('option', { value: '' }, '— enquadramento —'),
        ...FRAMINGS.map((x) => { const o = h('option', { value: x }, `${FRAMING_PT[x] ?? x}`); if (x === s.framing) o.selected = true; return o; }));
      if (s.framing && !FRAMINGS.includes(s.framing)) fr.append(Object.assign(h('option', { value: s.framing }, s.framing), { selected: true }));
      const inp = (key: 'camera' | 'speaker' | 'line', ph: string, cls = '') => { const e = h('input', { class: cls, placeholder: ph, value: String(s[key] ?? ''), oninput: () => { s[key] = e.value || undefined; mark(); } }); return e; };
      const tIn = h('input', { class: 'sbg-t', type: 'number', step: '0.1', min: '0', value: String(s.t ?? 0), title: 'início do plano (s)', oninput: () => { s.t = Number(tIn.value) || 0; mark(); } });
      const act = h('textarea', { rows: '2', placeholder: 'ação: quem está em quadro (NOMES em maiúsculas), onde, para onde olha, luz', oninput: () => { s.action = act.value || undefined; mark(); } });
      act.value = s.action ?? '';
      const off = h('input', { type: 'checkbox', title: 'fala em off (quem fala não está em quadro)', onchange: () => { s.offscreen = off.checked || undefined; mark(); } });
      off.checked = !!s.offscreen;
      return h('div', { class: 'sbg-shot' },
        h('div', { class: 'sbg-left' }, thumb, guide ? h('span', { class: 'sbg-badge' }, '3D') : null),
        h('div', { class: 'sbg-fields' },
          h('div', { class: 'row' }, h('strong', {}, `${k + 1}`), tIn, fr, inp('camera', 'câmera (ex.: push-in lento, estática)', 'grow')),
          act,
          h('div', { class: 'row' }, inp('speaker', 'quem fala', 'sbg-who'), inp('line', 'fala (no idioma do projeto)', 'grow'), h('label', { class: 'small' }, off, ' off')),
          h('div', { class: 'row small' },
            h('button', { onclick: () => void open3d(sc.id) }, '🧊 Diretor 3D'),
            guide ? h('button', { onclick: () => void (async () => { await forge.storyboardRemoveGuide(p.id, sc.id, k + 1); toast(`guia 3D do plano ${k + 1} removido`); void load(); })() }, '✖ guia 3D') : null,
            h('span', { class: 'sp' }),
            k > 0 ? h('button', { title: 'subir', onclick: () => { [shots[k - 1], shots[k]] = [shots[k]!, shots[k - 1]!]; mark(); draw(); } }, '↑') : null,
            h('button', { title: 'remover plano', onclick: () => { shots.splice(k, 1); if (!shots.length) shots = [{ t: 0 }]; mark(); draw(); } }, '🗑'))));
    }
    draw();
    const run = async (st?: Step) => {
      if (!st) { toast('A rota deste projeto não tem essa etapa por cena', true); return; }
      await forge.run(p.id, { sceneIds: [sc.id], stepIds: [st.id] });
      toast(`${sc.id}: ${st.kind === 'video' ? 'clipe' : 'quadro'} em geração — acompanhe em Execução`);
    };
    const clip = f?.clip ? h('video', { class: 'sbg-clip', src: forge.mediaUrl(f.clip), controls: true, preload: 'none' }) : null;
    return h('div', { class: 'card sbg-card' },
      h('div', { class: 'row' }, h('strong', {}, sc.id.toUpperCase()), h('span', { class: 'muted small' }, `${(Number(sc.durationSec) || 0).toFixed(1)} s`),
        h('span', { class: 'muted small ell' }, sc.title ?? ''), h('span', { class: 'sp' }), dirty),
      rows,
      h('div', { class: 'row' },
        h('button', { onclick: () => { const last = shots[shots.length - 1]; shots.push({ t: Math.min(Number(sc.durationSec) || 4, (last?.t ?? 0) + 1.5), speaker: undefined }); mark(); draw(); } }, '+ plano'),
        h('button', { class: 'primary', onclick: () => void (async () => {
          await forge.storyboardSaveShots(p.id, sc.id, shots); dirty.textContent = ''; toast(`${sc.id}: planos salvos`);
        })() }, '💾 Salvar planos'),
        h('span', { class: 'sp' }),
        imgStep ? h('button', { onclick: () => void run(imgStep) }, '▶ Quadro') : null,
        vidStep ? h('button', { onclick: () => void run(vidStep) }, '▶ Clipe') : null),
      clip);
  }

  const off = forge.onEvent?.((e: { t?: string; projectId?: string }) => {
    if (!main.isConnected) { off?.(); return; }
    if (e?.projectId === pid && (e.t === 'storyboard.guides' || e.t === 'run.done')) void load();
  });
  await load();
}
