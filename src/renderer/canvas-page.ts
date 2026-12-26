/* Aba CANVAS: a rota do projeto como blocos ligados (ideia da Freezone do DramaClaw, código próprio).
   Cada etapa é um bloco (tipo, executor, liga/desliga, estado, prévia do que já produziu, ▶ rodar só ela);
   cada dependência é uma seta (arraste da bolinha da direita para outro bloco; clique na seta para remover).
   À direita, o AGENTE DIRETOR: escreva o que quer ("roteiro → 8 beats → áudio de cada beat → vídeo → montagem") e ele
   propõe a rota — nada é gravado nem roda até você aplicar, salvar e mandar rodar. */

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
export interface CanvasCtx { forge: Api; toast: (m: string, bad?: boolean) => void; main: HTMLElement; projectId?: string; openProject?: (id: string) => void }

interface Binding { type: string; [k: string]: unknown }
interface Step { id: string; kind: string; label: string; scope: 'project' | 'scene'; dependsOn: string[]; enabled: boolean; bindings: Binding[]; params: Record<string, unknown>; retry: { max: number; backoffMs: number }; timeoutSec: number; [k: string]: unknown }
interface Route { id: string; name: string; steps: Step[]; [k: string]: unknown }
interface CatalogStep { kind: string; label: string; scope: 'project' | 'scene'; bindings: Binding[]; params: Record<string, unknown>; from: string }
interface Proj { id: string; name: string; route?: Route; status?: string; scenes?: unknown[] }
type Pos = Record<string, { x: number; y: number }>;

const KIND_ICON: Record<string, string> = {
  ideation: '💡', brief: '🧭', script: '📝', scene_plan: '🎞', asset_design: '🎭', image: '🖼', video: '🎬', code_scene: '💻', motion_graphics: '✨',
  narration: '🎙', music: '🎵', sfx: '🔊', subtitles: '💬', edit: '✂', review: '🔍', thumbnail: '🖌', metadata: '🏷', publish: '📤', stock_media: '📦', transcribe: '🗒', free: '⚙',
};
const KINDS = Object.keys(KIND_ICON);
const NODE_W = 230, COL = 280, ROW = 190;

/** Nome curto de um executor (igual ao do main). */
export function bindingLabel(b: Binding | undefined): string {
  if (!b) return '—';
  switch (b.type) {
    case 'harness': return `${b['harness']}${b['model'] ? '/' + b['model'] : ''}`;
    case 'comfyui': return `ComfyUI · ${String(b['workflow'] ?? '').replace(/\.json$/, '')}`;
    case 'wan2gp': return `Wan2GP · ${String(b['template'] ?? '').replace(/^wan2gp-|\.json$/g, '')}`;
    case 'builtin': return `app · ${b['tool']}`;
    case 'flow': return b['site'] === 'guru' ? `Guru · ${b['model'] ?? ''}` : 'Flow';
    case 'api': return `API · ${b['provider'] ?? ''}`;
    default: return b.type;
  }
}

/** Posições automáticas: coluna = profundidade na cadeia de dependências; linha = ordem dentro da coluna (função pura). */
export function autoLayout(steps: Array<Pick<Step, 'id' | 'dependsOn'>>, keep: Pos = {}): Pos {
  const by = new Map(steps.map((s) => [s.id, s]));
  const depth = new Map<string, number>();
  const d = (id: string, seen = new Set<string>()): number => {
    if (depth.has(id)) return depth.get(id)!;
    if (seen.has(id)) return 0;
    seen.add(id);
    const s = by.get(id);
    const v = s && s.dependsOn.length ? 1 + Math.max(...s.dependsOn.filter((x) => by.has(x)).map((x) => d(x, seen)), -1) : 0;
    depth.set(id, v);
    return v;
  };
  const rows = new Map<number, number>();
  const out: Pos = {};
  for (const s of steps) {
    const c = d(s.id);
    const r = rows.get(c) ?? 0; rows.set(c, r + 1);
    out[s.id] = keep[s.id] ?? { x: 30 + c * COL, y: 30 + r * ROW };
  }
  return out;
}

const posKey = (id: string) => `canvas-pos:${id}`;
const loadPos = (id: string): Pos => { try { return JSON.parse(localStorage.getItem(posKey(id)) ?? '{}') as Pos; } catch { return {}; } };
const savePos = (id: string, p: Pos) => { try { localStorage.setItem(posKey(id), JSON.stringify(p)); } catch { /* cheio */ } };
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const fileUrl = (forge: Api, f: string) => (forge['mediaUrl'] as (p: string) => string)(f);

/* estado entre renderizações da aba (o canvas continua no mesmo projeto ao voltar) */
const S: { pid?: string; draft?: Route; dirty: boolean; pos: Pos; status: Record<string, string>; chat: Array<{ who: 'eu' | 'agente'; text: string; route?: Route; errors?: string[] }>; listening: boolean; ctx?: CanvasCtx; repaint?: () => void } =
  { dirty: false, pos: {}, status: {}, chat: [], listening: false };

export async function renderCanvasPage(c: CanvasCtx): Promise<void> {
  S.ctx = c;
  const guard = async <T>(fn: () => Promise<T>) => { try { return await fn(); } catch (e) { c.toast((e as Error).message, true); return undefined; } };
  const projects = ((await guard(() => c.forge['listProjects']() as Promise<Proj[]>)) ?? []);
  if (c.projectId && c.projectId !== S.pid && !S.dirty) { S.pid = c.projectId; S.draft = undefined; }
  if (!S.pid && projects[0]) S.pid = projects[0].id;
  const catalog = ((await guard(() => c.forge['canvasCatalog']() as Promise<CatalogStep[]>)) ?? []);
  let proj: Proj | undefined = S.pid ? await guard(() => c.forge['getProject'](S.pid) as Promise<Proj>) : undefined;
  if (proj && !S.draft) { S.draft = clone(proj.route ?? { id: 'rota', name: 'Rota', steps: [] }); S.dirty = false; S.pos = loadPos(proj.id); }
  let outputs: Record<string, { files: string[]; progress: string }> = proj ? ((await guard(() => c.forge['canvasOutputs'](proj!.id))) ?? {}) : {};

  if (!S.listening) {
    S.listening = true;
    (c.forge['onEvent'] as (cb: (e: unknown) => void) => void)((e) => {
      const ev = e as { t: string; projectId?: string; stepId?: string };
      if (!S.pid || ev.projectId !== S.pid) return;
      if (ev.stepId && /^step\./.test(ev.t)) S.status[ev.stepId] = ev.t.replace('step.', '');
      if (ev.t === 'run.done') for (const k of Object.keys(S.status)) if (S.status[k] === 'start' || S.status[k] === 'queued' || S.status[k] === 'attempt') S.status[k] = 'done';
      if (ev.t === 'step.done' || ev.t === 'run.done' || ev.t === 'step.start' || ev.t === 'step.failed') S.repaint?.();
    });
  }

  const steps = () => S.draft?.steps ?? [];
  const markDirty = () => { S.dirty = true; paint(); };

  /* ── barra ── */
  const sel = h('select', { onchange: (e: Event) => {
    const v = (e.target as HTMLSelectElement).value;
    if (S.dirty && !confirm('Há mudanças não salvas no canvas. Trocar de projeto e descartar?')) { (e.target as HTMLSelectElement).value = S.pid ?? ''; return; }
    S.pid = v; S.draft = undefined; S.status = {}; S.chat = []; void renderCanvasPage(c);
  } }, ...projects.map((p) => { const o = h('option', { value: p.id }, p.name); if (p.id === S.pid) o.selected = true; return o; }));
  const addKind = h('select', {}, ...KINDS.map((k) => h('option', { value: k }, `${KIND_ICON[k]} ${k}`)));
  const dirtyTag = h('span', { class: 'cv-dirty' });
  const bar = h('div', { class: 'cv-bar' },
    h('b', {}, '🧩 Canvas'), sel,
    h('button', { onclick: () => {
      const kind = addKind.value; const cat = catalog.find((x) => x.kind === kind);
      let id = kind, n = 2; while (steps().some((s) => s.id === id)) id = `${kind}${n++}`;
      S.draft!.steps.push({ id, kind, label: cat?.label ?? kind, scope: cat?.scope ?? (['image', 'video', 'narration', 'sfx', 'code_scene', 'motion_graphics', 'stock_media'].includes(kind) ? 'scene' : 'project'),
        dependsOn: [], enabled: true, bindings: clone(cat?.bindings ?? []), params: clone(cat?.params ?? {}), retry: { max: 2, backoffMs: 1500 }, timeoutSec: 1800 });
      markDirty();
    } }, '+ etapa'), addKind,
    h('button', { class: 'primary', onclick: () => void save() }, '💾 Salvar rota'),
    h('button', { onclick: () => { if (!S.dirty || confirm('Descartar as mudanças do canvas?')) { S.draft = undefined; void renderCanvasPage(c); } } }, '↺ Descartar'),
    h('button', { onclick: () => { S.pos = autoLayout(steps()); savePos(S.pid!, S.pos); paint(); } }, '⇄ Organizar'),
    h('button', { onclick: () => void runSteps() }, '▶ Rodar tudo'),
    h('button', { onclick: () => void guard(async () => { await c.forge['cancel'](S.pid); c.toast('execução cancelada'); }) }, '⏹ Parar'),
    c.openProject && S.pid ? h('button', { onclick: () => c.openProject!(S.pid!) }, 'Abrir no editor') : null,
    dirtyTag);

  async function save(): Promise<boolean> {
    if (!S.pid || !S.draft) return false;
    const errs = ((await guard(() => c.forge['validateRoute'](S.draft))) ?? []) as string[];
    if (errs.length) { c.toast(`rota inválida: ${errs.slice(0, 3).join('; ')}`, true); return false; }
    const r = await guard(() => c.forge['saveRoute'](S.pid, S.draft));
    if (!r) return false;
    S.dirty = false; c.toast('rota do projeto salva'); paint(); return true;
  }
  async function runSteps(only?: string[]) {
    if (!S.pid) return;
    if (S.dirty) { if (!confirm('Salvar a rota antes de rodar?')) return; if (!(await save())) return; }
    for (const id of only ?? steps().map((s) => s.id)) S.status[id] = 'queued';
    paint();
    await guard(() => c.forge['run'](S.pid, only ? { stepIds: only } : undefined));
  }

  /* ── palco ── */
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'cv-edges');
  const board = h('div', { class: 'cv-board' });
  const stage = h('div', { class: 'cv-stage' }, board);
  board.append(svg);
  let drag: { id: string; dx: number; dy: number } | undefined;
  let link: { from: string; line: SVGPathElement } | undefined;
  const boardXY = (e: MouseEvent) => { const r = board.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

  function preview(st: Step): Child {
    const o = outputs[st.id];
    const f = o?.files?.[0];
    if (!f) return h('div', { class: 'cv-empty' }, 'sem saída ainda');
    const url = fileUrl(c.forge, f);
    const name = f.split(/[\\/]/).pop() ?? f;
    const media = /\.(png|jpe?g|webp)$/i.test(f) ? h('img', { src: url, alt: name })
      : /\.(mp4|webm|mov)$/i.test(f) ? h('video', { src: url, muted: true, controls: true, preload: 'metadata' })
        : /\.(wav|mp3|flac|ogg|m4a)$/i.test(f) ? h('audio', { src: url, controls: true, preload: 'none' })
          : h('a', { href: '#', onclick: (e: Event) => { e.preventDefault(); void c.forge['openPath'](f); } }, `📄 ${name}`);
    return h('div', { class: 'cv-prev' }, media, o.progress ? h('small', {}, o.progress) : null);
  }

  function node(st: Step): HTMLElement {
    const p = S.pos[st.id]!;
    const opts = catalog.filter((x) => x.kind === st.kind);
    const curKey = JSON.stringify(st.bindings?.[0] ?? null);
    const bsel = h('select', { class: 'cv-bind', onchange: (e: Event) => {
      const i = Number((e.target as HTMLSelectElement).value);
      if (i >= 0 && opts[i]) { st.bindings = clone(opts[i]!.bindings); markDirty(); }
    } },
      ...(opts.some((x) => JSON.stringify(x.bindings[0]) === curKey) ? [] : [h('option', { value: '-1', selected: true }, bindingLabel(st.bindings?.[0]))]),
      ...opts.map((x, i) => { const o = h('option', { value: String(i), title: `${x.label} (rota ${x.from})` }, bindingLabel(x.bindings[0])); if (JSON.stringify(x.bindings[0]) === curKey) o.selected = true; return o; }));
    const en = h('input', { type: 'checkbox', title: 'ligada', onchange: (e: Event) => { st.enabled = (e.target as HTMLInputElement).checked; markDirty(); } }) as HTMLInputElement;
    en.checked = st.enabled;
    const stt = S.status[st.id];
    const head = h('div', { class: 'cv-head', onmousedown: (e: Event) => {
      const m = e as MouseEvent; if ((m.target as HTMLElement).closest('button,select,input')) return;
      const b = boardXY(m); drag = { id: st.id, dx: b.x - p.x, dy: b.y - p.y }; m.preventDefault();
    }, ondblclick: () => { const v = prompt('Nome da etapa', st.label); if (v?.trim()) { st.label = v.trim(); markDirty(); } } },
      h('span', { class: 'cv-ic' }, KIND_ICON[st.kind] ?? '⚙'),
      h('span', { class: 'cv-title', title: `${st.id} · ${st.kind} · ${st.scope === 'scene' ? 'por cena' : 'projeto'}` }, st.label),
      en);
    const el = h('div', { class: `cv-node${st.enabled ? '' : ' off'}${stt ? ` st-${stt}` : ''}`, 'data-id': st.id, style: `left:${p.x}px;top:${p.y}px;width:${NODE_W}px` },
      h('div', { class: 'cv-port in', title: 'entrada' }),
      h('div', { class: 'cv-port out', title: 'arraste até outro bloco para ligar', onmousedown: (e: Event) => {
        const m = e as MouseEvent; m.stopPropagation(); m.preventDefault();
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'path'); line.setAttribute('class', 'cv-link'); svg.append(line);
        link = { from: st.id, line };
      } }),
      head,
      h('div', { class: 'cv-meta' }, h('span', {}, `${st.kind}${st.scope === 'scene' ? ' · por cena' : ''}`), stt ? h('span', { class: 'cv-st' }, stLabel(stt)) : null),
      bsel,
      preview(st),
      h('div', { class: 'cv-acts' },
        h('button', { title: 'rodar só esta etapa', onclick: () => void runSteps([st.id]) }, '▶'),
        h('button', { title: 'remover', onclick: () => {
          if (!confirm(`Remover a etapa "${st.label}"?`)) return;
          S.draft!.steps = steps().filter((x) => x.id !== st.id);
          for (const x of steps()) x.dependsOn = x.dependsOn.filter((d) => d !== st.id);
          markDirty();
        } }, '🗑')));
    return el;
  }
  const stLabel = (s: string) => ({ queued: 'na fila', start: 'rodando', attempt: 'rodando', done: 'pronto', failed: 'falhou', skipped: 'pulada', fallback: 'reserva' } as Record<string, string>)[s] ?? s;

  function edgePath(a: { x: number; y: number }, b: { x: number; y: number }) {
    const x1 = a.x + NODE_W, y1 = a.y + 22, x2 = b.x, y2 = b.y + 22, k = Math.max(40, Math.abs(x2 - x1) / 2);
    return `M${x1},${y1} C${x1 + k},${y1} ${x2 - k},${y2} ${x2},${y2}`;
  }
  function paint() {
    S.pos = autoLayout(steps(), S.pos);
    board.querySelectorAll('.cv-node').forEach((n) => n.remove());
    svg.replaceChildren();
    let w = 900, hh = 600;
    for (const st of steps()) { const p = S.pos[st.id]!; w = Math.max(w, p.x + NODE_W + 80); hh = Math.max(hh, p.y + 260); }
    board.style.width = `${w}px`; board.style.height = `${hh}px`;
    svg.setAttribute('width', String(w)); svg.setAttribute('height', String(hh));
    for (const st of steps()) for (const d of st.dependsOn) {
      const a = S.pos[d], b = S.pos[st.id]; if (!a || !b) continue;
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      g.setAttribute('d', edgePath(a, b)); g.setAttribute('class', 'cv-edge');
      const hit = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      hit.setAttribute('d', edgePath(a, b)); hit.setAttribute('class', 'cv-hit');
      const t = document.createElementNS('http://www.w3.org/2000/svg', 'title'); t.textContent = `${d} → ${st.id} (clique para remover)`; hit.append(t);
      hit.addEventListener('click', () => { if (confirm(`Remover a ligação ${d} → ${st.id}?`)) { st.dependsOn = st.dependsOn.filter((x) => x !== d); markDirty(); } });
      svg.append(g, hit);
    }
    for (const st of steps()) board.append(node(st));
    dirtyTag.textContent = S.dirty ? '● mudanças não salvas' : '';
  }
  S.repaint = () => void (async () => { if (S.pid) outputs = (await guard(() => c.forge['canvasOutputs'](S.pid))) ?? outputs; if (c.main.contains(stage)) paint(); })();

  stage.addEventListener('mousemove', (e) => {
    const m = e as MouseEvent; const b = boardXY(m);
    if (drag) {
      const p = { x: Math.max(0, b.x - drag.dx), y: Math.max(0, b.y - drag.dy) };
      S.pos[drag.id] = p;
      const el = board.querySelector<HTMLElement>(`.cv-node[data-id="${CSS.escape(drag.id)}"]`);
      if (el) { el.style.left = `${p.x}px`; el.style.top = `${p.y}px`; }
      for (const pth of Array.from(svg.querySelectorAll('path.cv-edge, path.cv-hit'))) pth.remove();
      for (const st of steps()) for (const d of st.dependsOn) {
        const a = S.pos[d], bb = S.pos[st.id]; if (!a || !bb) continue;
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'path'); g.setAttribute('d', edgePath(a, bb)); g.setAttribute('class', 'cv-edge'); svg.append(g);
      }
    } else if (link) {
      const a = S.pos[link.from]!; const x1 = a.x + NODE_W, y1 = a.y + 22;
      link.line.setAttribute('d', `M${x1},${y1} C${x1 + 60},${y1} ${b.x - 60},${b.y} ${b.x},${b.y}`);
    }
  });
  const endDrag = (e: Event) => {
    if (drag) { savePos(S.pid!, S.pos); drag = undefined; paint(); }
    if (link) {
      const target = (e.target as HTMLElement).closest?.('.cv-node') as HTMLElement | null;
      const to = target?.dataset['id'];
      const from = link.from;
      link.line.remove(); link = undefined;
      if (to && to !== from) {
        const st = steps().find((x) => x.id === to)!;
        if (st.dependsOn.includes(from)) return;
        st.dependsOn.push(from);
        /* ciclo? desfaz */
        const has = (id: string, goal: string, seen = new Set<string>()): boolean => { if (id === goal) return true; if (seen.has(id)) return false; seen.add(id); return (steps().find((x) => x.id === id)?.dependsOn ?? []).some((d) => has(d, goal, seen)); };
        if (has(from, to)) { st.dependsOn = st.dependsOn.filter((d) => d !== from); c.toast('essa ligação criaria um ciclo', true); return; }
        markDirty();
      }
    }
  };
  stage.addEventListener('mouseup', endDrag);
  stage.addEventListener('mouseleave', () => { if (link) { link.line.remove(); link = undefined; } if (drag) { savePos(S.pid!, S.pos); drag = undefined; } });

  /* ── agente diretor ── */
  const log = h('div', { class: 'cv-chatlog' });
  const input = h('textarea', { rows: '4', placeholder: 'Ex.: roteiro → 8 beats → áudio de cada beat → vídeo de cada beat no MiniMax H3 → trilha → montagem final. Troque o vídeo para o Wan2GP UltraFrame.' }) as HTMLTextAreaElement;
  const send = h('button', { class: 'primary', onclick: () => void ask() }, 'Enviar');
  function paintChat() {
    log.replaceChildren(...(S.chat.length ? S.chat.map((m) => h('div', { class: `cv-msg ${m.who}` },
      h('div', {}, m.text),
      m.errors?.length ? h('div', { class: 'cv-err' }, `⚠ ${m.errors.slice(0, 4).join('; ')}`) : null,
      m.route ? h('div', { class: 'cv-msgacts' },
        h('small', {}, `${m.route.steps.length} etapa(s): ${m.route.steps.map((s) => s.id).join(' → ')}`),
        h('button', { onclick: () => { S.draft = clone(m.route!); S.pos = autoLayout(S.draft.steps, S.pos); S.dirty = true; paint(); c.toast('rota do agente no canvas — revise e salve'); } }, 'Aplicar no canvas')) : null))
      : [h('p', { class: 'muted small' }, 'O agente diretor monta ou altera a rota a partir do seu pedido, usando os executores que o app já conhece. Ele não grava nem roda nada: você revisa no canvas, salva e manda rodar.')]));
    log.scrollTop = log.scrollHeight;
  }
  async function ask() {
    const text = input.value.trim();
    if (!text || !S.pid) return;
    S.chat.push({ who: 'eu', text }); input.value = ''; send.setAttribute('disabled', ''); send.textContent = 'pensando…'; paintChat();
    const r = await guard(() => c.forge['canvasDirector'](S.pid, text, S.draft) as Promise<{ route: Route; explain: string; errors: string[]; harness: string }>);
    send.removeAttribute('disabled'); send.textContent = 'Enviar';
    if (r) S.chat.push({ who: 'agente', text: `${r.explain || 'Rota proposta.'} (${r.harness})`, route: r.errors.length && !r.route.steps.length ? undefined : r.route, errors: r.errors });
    paintChat();
  }
  input.addEventListener('keydown', (e) => { const k = e as KeyboardEvent; if (k.key === 'Enter' && (k.ctrlKey || k.metaKey)) { k.preventDefault(); void ask(); } });
  const chat = h('div', { class: 'cv-chat' }, h('h3', {}, '🎬 Agente diretor'), log, input, h('div', { class: 'row' }, send, h('small', { class: 'muted' }, 'Ctrl+Enter envia')));

  c.main.replaceChildren(h('div', { class: 'cv-wrap' }, bar, h('div', { class: 'cv-body' }, stage, chat)));
  c.main.classList.add('ed');
  if (!proj) { stage.replaceChildren(h('p', { class: 'muted', style: 'padding:20px' }, 'Crie um projeto para ver a rota dele no canvas.')); paintChat(); return; }
  paint(); paintChat();
}
