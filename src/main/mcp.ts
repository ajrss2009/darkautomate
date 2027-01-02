import { execFileSync } from 'child_process';
import * as fs from 'node:fs';
import * as http from 'node:http';
import * as path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { Project, Settings } from '../shared/types';
import * as lib from './library';
import * as cloneEng from './clone-engine';
import * as ops from './ops';
import * as attachments from './attachments';
import * as chars from './characters';
import { singleViewOf } from './sheet-crop';
import { installPluginUrl, listPlugins, pluginPrompt } from './plugins';
import { createProject, projectsDir } from './settings';
import { detectHarnessAsync, listHarnessModels } from './harness';

/**
 * FilmForge como **servidor MCP** (Model Context Protocol) por stdio.
 *
 * Assim qualquer agente compatível (Claude Desktop/Code, OpenCode, Cursor, LM Studio…)
 * pode dirigir o estúdio: listar/criar projetos, executar rotas, acompanhar o progresso,
 * ler o log e as cenas, consultar provedores/modelos, plugins e biblioteca.
 *
 * Ativação: `FilmForge.exe --mcp` (o processo fica sem janela; o protocolo usa
 * stdout e os diagnósticos vão para stderr).
 */

export const MCP_PROTOCOL_VERSION = '2024-11-05';

export interface McpDeps {
  getSettings: () => Settings;
  version: string;
  /** linhas da aba Projetos (status, miniaturas, mídia…) */
  listRows: () => Promise<Array<Record<string, unknown>>>;
  runProject: (id: string, only?: { stepIds?: string[]; sceneIds?: string[] }, resume?: boolean, noCache?: boolean) => Promise<{ ok: boolean; error?: string }>;
  reframeVertical?: (id: string) => void;
  cancelProject: (id: string) => boolean;
  renderFinal: (id: string) => Promise<{ ok: boolean; error?: string }>;
  running: () => string[];
  progressOf: (id: string) => unknown;
  /** vídeo de referência (remix): copia, mede duração, quadros, cortes e paleta (o mesmo da tela Novo projeto) */
  prepareReferenceVideo?: (projectId: string, videoFile: string, explicitDuration?: boolean) => Promise<void>;
  /** baixa um vídeo por link (Instagram, TikTok, YouTube…) com o yt-dlp e devolve o caminho */
  downloadVideo?: (url: string) => Promise<string>;
  /** ➕ Parte N: a parte nova herda do projeto anterior elenco, retratos, rota, estilo e configurações (o mesmo botão do app) */
  continuePart?: (prevId: string, projectId: string) => { characters: number; copied: number; part: number };
  /** lote persistente (o mesmo do app): imagens de todos os projetos primeiro, depois os vídeos */
  runBatch?: (ids: string[], concurrency?: number) => Promise<{ ok: boolean; error?: string }>;
  log?: (line: string) => void;
}

export interface McpTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

const obj = (props: Record<string, unknown>, required: string[] = []): Record<string, unknown> =>
  ({ type: 'object', properties: props, required, additionalProperties: false });
const str = (description: string) => ({ type: 'string', description });
const num = (description: string) => ({ type: 'number', description });
const bool = (description: string) => ({ type: 'boolean', description });
const arr = (description: string, items: Record<string, unknown>) => ({ type: 'array', description, items });

export const MCP_TOOLS: McpTool[] = [
  {
    name: 'filmforge_projects',
    description: 'Lista os projetos do FilmForge (id, nome, status, cenas, se já existe vídeo final, rota e skill).',
    inputSchema: obj({ status: str('Filtra por status: new, running, done, failed, partial') }),
  },
  {
    name: 'filmforge_project',
    description: 'Detalha um projeto: cenas (narração, visual, duração, status por etapa), parâmetros da última execução e arquivos gerados.',
    inputSchema: obj({ projectId: str('id do projeto') }, ['projectId']),
  },
  {
    name: 'filmforge_create_project',
    description: 'Cria um projeto de vídeo. Sem skillId/routeId usa a rota "Vídeo livre" (o prompt vai direto ao provedor).',
    inputSchema: obj({
      name: str('nome do projeto'), idea: str('ideia, roteiro ou prompt do vídeo'),
      skillId: str('id da skill (tipo de vídeo) — opcional'), routeId: str('id da rota — opcional'),
      aspect: { type: 'string', enum: ['9:16', '16:9', '1:1', '4:5'], description: 'formato' },
      durationSec: num('duração alvo em segundos'),
      period: str('estilo de época: anos50 | cinema-classico | none | auto (opcional)'),
      videoStyle: str('estilo visual (texto do estilo, ex.: o de "Human After All" — estilos com LoRA de imagem fazem as folhas no Krea 2/Z-Image com a LoRA)'),
      language: str('idioma do vídeo (ex.: pt-BR)'),
      quality: { type: 'string', enum: ['standard', 'depth', 'polished', 'verified', 'ultra'], description: 'nível de qualidade' },
      plugins: arr('ids de plugins (formato Claude) aplicados ao projeto', { type: 'string' }),
      sceneConcurrency: num('cenas em paralelo (1–8)'),
      maxProductionMin: num('tempo máximo de execução em minutos (0 = sem limite)'),
      referenceVideo: str('vídeo de referência (remix/clone): caminho do arquivo; o app mede duração, quadros-chave, cortes e paleta'),
      remixMode: str('remix: same (mesma história e falas) | new-lines (mesma história, falas novas) | new-story (nova história, mesma forma)'),
      remixSimilarity: num('remix: semelhança com o original, 0–100 (100 = o mais próximo; 0 = o mais criativo; padrão 85)'),
      fightPiH3: bool('lutas: cenas de ação no pi-H3 DWD 4 passos (1º quadro pelo Qwen Image 2.1) no lugar do Singularity V3 × 10Eros — mais rápido e nítido, rosto pode variar'),
      faceSheets: bool('folha de personagem em 2 imagens para o H3: close do rosto + corpo 3/4 frente e costas com o rosto borrado'),
      harness: str('harness de IA de texto/revisão do projeto (ex.: antigravity, claude, codex) — vai primeiro em todas as etapas de harness e vira o revisor do projeto; o Claude sai da rota quando outro é escolhido'),
      harnessModel: str('modelo do harness escolhido (opcional, ex.: gemini-4-hydrogen-medium)'),
      videoEngine: str('vídeo SÓ num motor local: "ultraframe" = Wan2GP MiniMax H3 UltraFrame com o 1º e o último quadro do storyboard'),
      videoGuru: str('vídeo no Guru Studio com o MiniMax H3 (hailuo-03) usando o 1º e o último quadro do storyboard (Qwen Image 2.1): conta do Guru, ex.: g1'),
      continueFrom: str('➕ Parte N: id do projeto anterior — a parte nova herda elenco (retratos e vozes), rota, estilo e configurações dele e continua a história'),
      cloneEngine: str('clonar vídeo: h3swap (MiniMax H3 Character Swap, PADRÃO) | viggle (Viggle 2, quadro a quadro, lento) | h3 (MiniMax H3 vídeo-para-vídeo) | guru (Guru Motion Control) | h3wan (só a troca no H3 do Wan2GP direto no vídeo original, sem Guru) | guruh3 (Guru Motion e depois a troca no H3 do Wan2GP) | h3trechos (MiniMax H3 Ref2VA UltraFrame do Wan2GP em trechos de 5 s, vários personagens) | h3pika (MiniMax H3 + Pika H3 Flex do Wan2GP em trechos de 5 s, 6 passos, mais rápido) — escolhe a skill e a rota do clone. Vídeo e anexos aceitam link (Instagram, TikTok, YouTube)'),
      attachments: arr('arquivos anexados ao projeto: {path, use: scene|reference|character|music, character?, note?} — páginas de HQ e quadros de storyboard usam "scene"', { type: 'object' }),
      libraryItems: arr('itens da biblioteca a criar/atualizar antes de rodar: {name, entity: character|location|prop, look, kind?, sheet? (folha de personagem do usuário), voiceRef? (áudio de voz de referência, opcional), voice? (descrição da voz)}', { type: 'object' }),
    }, ['name', 'idea']),
  },
  {
    name: 'filmforge_run',
    description: 'Executa a rota do projeto (assíncrono). Use filmforge_status para acompanhar. resume=true continua de onde parou (usa o cache).',
    inputSchema: obj({
      projectId: str('id do projeto'), resume: bool('continuar de onde parou'),
      stepIds: arr('executar só estas etapas da rota', { type: 'string' }),
      sceneIds: arr('executar só estas cenas', { type: 'string' }),
      fresh: bool('refazer sem cache (ex.: depois de trocar voz ou referência); o clipe anterior das cenas escolhidas é substituído'),
      reroll: bool('outra tomada: nova semente nas cenas de sceneIds (como "Outra tomada" na interface); implica fresh'),
    }, ['projectId']),
  },
  {
    name: 'filmforge_batch_run',
    description: 'Executa vários projetos em LOTE (o mesmo lote do app, que continua depois de reiniciar): primeiro os quadros/imagens de todos os projetos (etapas de quadro), depois os vídeos — a GPU carrega cada modelo uma vez. Assíncrono: acompanhe com filmforge_status.',
    inputSchema: obj({ projectIds: arr('ids dos projetos, na ordem', { type: 'string' }), concurrency: num('projetos ao mesmo tempo (padrão 1)') }, ['projectIds']),
  },
  {
    name: 'filmforge_project_period',
    description: 'Estilo de ÉPOCA do projeto (texto de estilo + LoRA de época no Z-Image dos retratos/cenários): anos50 (Anos 50 — Technicolor), cinema-classico, none (nenhum) ou auto (detecta pela história).',
    inputSchema: obj({ projectId: str('id do projeto'), period: str('anos50 | cinema-classico | none | auto') }, ['projectId', 'period']),
  },
  {
    name: 'filmforge_clone_engine',
    description: 'Clonar vídeo: troca o motor do projeto entre Viggle 2 (viggle) e MiniMax H3 vídeo-para-vídeo (h3). Troca a skill e a rota; cenas e anexos ficam.',
    inputSchema: obj({ projectId: str('id do projeto'), engine: str('viggle | h3 | h3swap | guru | guruh3 | h3wan | h3trechos | h3pika | h3cont') }, ['projectId', 'engine']),
  },
  {
    name: 'filmforge_library_item',
    description: 'Cria ou atualiza um item da Biblioteca (personagem, cenário ou objeto): aparência, folha de personagem e voz de referência OPCIONAL (áudio que o MiniMax H3 usa como timbre).',
    inputSchema: obj({
      name: str('nome do item'), entity: str('character | location | prop (padrão character)'), look: str('aparência (inglês)'), kind: str('pessoa | animal | cartoon'),
      sheet: str('caminho da folha de personagem (imagem)'), voiceRef: str('caminho do áudio de voz de referência (MP3/WAV…)'), voice: str('descrição da voz'),
    }, ['name']),
  },
  {
    name: 'filmforge_cancel',
    description: 'Para a execução em andamento (o que já foi gerado fica salvo e pode ser retomado).',
    inputSchema: obj({ projectId: str('id do projeto') }, ['projectId']),
  },
  {
    name: 'filmforge_status',
    description: 'Status da execução: rodando ou não, progresso (cenas/entregáveis), ETA, parâmetros e as últimas linhas do log.',
    inputSchema: obj({ projectId: str('id do projeto'), tail: num('quantas linhas do log (padrão 20)') }, ['projectId']),
  },
  {
    name: 'filmforge_log',
    description: 'Log da última execução do projeto (mais recente no fim).',
    inputSchema: obj({ projectId: str('id do projeto'), tail: num('quantas linhas (padrão 80)') }, ['projectId']),
  },
  {
    name: 'filmforge_reframe_vertical',
    description: 'Reenquadra o vídeo final 16:9 em 9:16 (sem gerar de novo), seguindo o rosto cena a cena. Assíncrono; saída out/final-9x16.mp4.',
    inputSchema: obj({ projectId: str('id do projeto') }, ['projectId']),
  },
  {
    name: 'filmforge_render_final',
    description: 'Remonta o vídeo final (out/final.mp4) a partir das cenas já geradas.',
    inputSchema: obj({ projectId: str('id do projeto') }, ['projectId']),
  },
  {
    name: 'filmforge_scene_update',
    description: 'Edita uma cena (título, narração, legenda, intenção visual, duração, tipo, notas). Use regenerate=true para regerar a mídia na hora.',
    inputSchema: obj({
      projectId: str('id do projeto'), sceneId: str('id da cena'),
      title: str('título'), narration: str('narração'), subtitle: str('texto da legenda'),
      visualIntent: str('descrição visual'), durationSec: num('duração em segundos'),
      kind: { type: 'string', enum: ['image', 'video', 'code', 'motion', 'mixed', 'stock'], description: 'tipo da cena' },
      notes: str('ajustes pedidos ao modelo'), regenerate: bool('regerar a mídia depois de salvar'),
    }, ['projectId', 'sceneId']),
  },
  {
    name: 'filmforge_skills',
    description: 'Lista as skills (tipos de vídeo) disponíveis, com descrição e se são "vídeo livre".',
    inputSchema: obj({}),
  },
  {
    name: 'filmforge_routes',
    description: 'Lista as rotas de produção com suas etapas e executores.',
    inputSchema: obj({ id: str('detalha só esta rota') }),
  },
  {
    name: 'filmforge_providers',
    description: 'Lista os provedores (harnesses CLI e servidores locais: claude, opencode, codex, antigravity/agy, openclaw, ollama, llama.cpp, LM Studio) com disponibilidade, modelos e ferramentas.',
    inputSchema: obj({ detect: bool('testar disponibilidade agora (padrão true)') }),
  },
  {
    name: 'filmforge_provider_models',
    description: 'Consulta os modelos de um provedor (ex.: antigravity → `agy models`; ollama → /api/tags).',
    inputSchema: obj({ id: str('id do provedor') }, ['id']),
  },
  {
    name: 'filmforge_plugins',
    description: 'Lista os plugins instalados (formato Claude) e, com id, mostra o texto que vai no prompt.',
    inputSchema: obj({ id: str('detalha o prompt deste plugin') }),
  },
  {
    name: 'filmforge_plugin_install',
    description: 'Instala (ou atualiza) um plugin a partir de uma URL do GitHub no formato do Claude (.claude-plugin/plugin.json, marketplace.json, skills/<nome>/SKILL.md, commands/, agents/) ou de uma coleção de prompts de estilo. Aceita repositório inteiro, subpasta (/tree/main/plugins/x) ou dono/repo.',
    inputSchema: obj({ url: str('URL do GitHub ou dono/repo') }, ['url']),
  },
  {
    name: 'filmforge_settings',
    description: 'Configurações atuais (chaves de API mascaradas): pastas, ffmpeg, provedores, ComfyUI, Wan2GP, idioma do app, plugins.',
    inputSchema: obj({}),
  },
];

/** Recursos (resources) que o agente pode ler direto. */
export function mcpResources(s: Settings): Array<{ uri: string; name: string; mimeType: string }> {
  const out = [
    { uri: 'filmforge://projects', name: 'Projetos', mimeType: 'application/json' },
    { uri: 'filmforge://library/skills', name: 'Skills', mimeType: 'application/json' },
    { uri: 'filmforge://library/routes', name: 'Rotas', mimeType: 'application/json' },
    { uri: 'filmforge://providers', name: 'Provedores', mimeType: 'application/json' },
  ];
  try {
    for (const p of fs.readdirSync(projectsDir(s))) {
      if (!fs.existsSync(path.join(projectsDir(s), p, 'project.json'))) continue;
      out.push({ uri: `filmforge://project/${p}`, name: `Projeto ${p}`, mimeType: 'application/json' });
      out.push({ uri: `filmforge://project/${p}/log`, name: `Log ${p}`, mimeType: 'text/plain' });
    }
  } catch { /* pasta ainda não existe */ }
  return out;
}

const maskKey = (k: string | undefined) => (k ? '••••' + k.slice(-4) : '');

const read = (p: string) => { try { return fs.readFileSync(p, 'utf8'); } catch { return undefined; } };

/** Fila de execuções controlada pelo servidor (o agente dispara e acompanha). */
export function createMcpServer(deps: McpDeps) {
  const text = (t: string, isError = false) => ({ content: [{ type: 'text', text: t }], ...(isError ? { isError: true } : {}) });

  async function callTool(name: string, args: Record<string, unknown>): Promise<unknown> {
    const s = deps.getSettings();
    const need = (k: string): string => {
      const v = args[k];
      if (typeof v !== 'string' || !v.trim()) throw new Error(`argumento obrigatório: ${k}`);
      return v.trim();
    };
    const project = (k = 'projectId') => ops.readProject(s, need(k));
    switch (name) {
      case 'filmforge_projects': {
        const rows = await deps.listRows();
        const st = typeof args.status === 'string' && args.status ? args.status : '';
        const list = rows.filter((r) => !st || r['status'] === st).map((r) => ({
          id: r['id'], name: r['name'], status: r['status'], scenes: r['scenes'], scenesWithMedia: r['scenesWithMedia'],
          hasFinal: r['hasFinal'], skill: r['skillName'] ?? r['skillId'], route: r['routeName'], aspect: r['aspect'],
          durationSec: r['targetDurationSec'], updatedAt: r['updatedAt'], dir: r['dir'],
        }));
        return text(JSON.stringify(list, null, 1));
      }
      case 'filmforge_project': {
        const p = project();
        const dir = path.join(projectsDir(s), p.id);
        const files = (sub: string) => { try { return fs.readdirSync(path.join(dir, sub)).map((f) => `${sub}/${f}`); } catch { return []; } };
        return text(JSON.stringify({
          id: p.id, name: p.name, idea: p.idea, aspect: p.aspect, durationSec: p.targetDurationSec, language: p.language,
          quality: p.quality, routeId: p.routeId, routeName: p.route?.name, skillId: p.skillId, skillName: p.skill?.name,
          plugins: p.plugins ?? [], sceneConcurrency: p.sceneConcurrency, params: p.params,
          scenes: p.scenes.map((sc) => ({
            id: sc.id, index: sc.index, title: sc.title, narration: sc.narration, visualIntent: sc.visualIntent,
            kind: sc.kind, durationSec: sc.durationSec, status: sc.status, artifacts: Object.keys(sc.artifacts ?? {}),
          })),
          files: [...files('out'), ...files('audio'), ...files('edits')].slice(0, 60),
          log: (p.log ?? []).slice(-20),
        }, null, 1));
      }
      case 'filmforge_create_project': {
        const name = need('name'); const idea = need('idea');
        /* LINKS (reel do Instagram etc.) no vídeo de referência e nos anexos: baixados antes com o yt-dlp do app */
        const isUrl = (v: unknown): v is string => typeof v === 'string' && /^https?:\/\/\S+$/i.test(v.trim());
        if (isUrl(args.referenceVideo)) { if (!deps.downloadVideo) throw new Error('baixar vídeo por link: indisponível nesta versão'); args.referenceVideo = await deps.downloadVideo(args.referenceVideo.trim()); }
        if (Array.isArray(args.attachments)) for (const a of args.attachments as Array<Record<string, unknown>>) if (isUrl(a.path)) { if (!deps.downloadVideo) throw new Error('baixar vídeo por link: indisponível nesta versão'); a.path = await deps.downloadVideo(String(a.path).trim()); }
        const ce = cloneEng.parseCloneEngine(args.cloneEngine);
        /* clone sem motor escolhido: MiniMax H3 Character Swap (padrão) */
        const ceSel = ce && (cloneEng.isCloneSkill(String(args.skillId ?? '')) || !args.skillId) ? cloneEng.CLONE_ENGINES[ce]
          : !ce && cloneEng.isCloneSkill(String(args.skillId ?? '')) && !args.routeId ? cloneEng.CLONE_ENGINES[cloneEng.DEFAULT_CLONE_ENGINE] : undefined;
        const skillId = ceSel ? ceSel.skillId : typeof args.skillId === 'string' && args.skillId ? args.skillId : 'video-livre';
        const skill = lib.getSkill(s, skillId);
        if (!skill) throw new Error(`skill "${skillId}" não existe (use filmforge_skills)`);
        const routeId = ceSel ? ceSel.routeId : typeof args.routeId === 'string' && args.routeId ? args.routeId : (skill.routeId ?? 'video-livre');
        const p = createProject(s, {
          name, idea, videoType: (skill.appearance ?? 'custom') as Project['videoType'], skillId, routeId,
          aspect: args.aspect as Project['aspect'] | undefined, targetDurationSec: typeof args.durationSec === 'number' ? args.durationSec : undefined,
          language: typeof args.language === 'string' ? args.language : undefined, quality: args.quality as Project['quality'] | undefined,
          musicStyle: typeof args.musicStyle === 'string' ? args.musicStyle : undefined,
          musicMode: args.musicMode === 'song' ? 'song' : args.musicMode === 'instrumental' ? 'instrumental' : undefined,
          waveform: typeof args.waveform === 'string' ? args.waveform as Project['waveform'] : undefined,
          plugins: Array.isArray(args.plugins) ? (args.plugins as string[]) : undefined,
          sceneConcurrency: typeof args.sceneConcurrency === 'number' ? args.sceneConcurrency : undefined,
          maxProductionMin: typeof args.maxProductionMin === 'number' ? args.maxProductionMin : undefined,
        });
        if (typeof args.period === 'string' && ['anos50', 'cinema-classico', 'none', 'auto'].includes(args.period)) ops.updateProject(s, p.id, { period: args.period });
        /* anexos (páginas de HQ, quadros de storyboard, folhas de personagem) e itens da biblioteca com folha */
        const notes: string[] = [];
        if (Array.isArray(args.libraryItems)) {
          for (const raw of args.libraryItems as Array<Record<string, unknown>>) {
            try {
              const nm = String(raw.name ?? '').trim(); if (!nm) continue;
              const entity = raw.entity === 'location' || raw.entity === 'prop' ? raw.entity : 'character';
              const found = chars.findByName(chars.listCharacters(s, entity), nm, entity);
              const it = found ?? chars.saveCharacter(s, { name: nm, look: String(raw.look ?? ''), entity, kind: raw.kind === 'cartoon' || raw.kind === 'animal' ? raw.kind : entity === 'character' ? 'pessoa' : 'outro', tags: ['mcp', p.id] });
              const sheet = typeof raw.sheet === 'string' ? raw.sheet : '';
              if (sheet && fs.existsSync(sheet)) chars.addCharacterImage(s, it.id, sheet, 'sheet');
              const vref = typeof raw.voiceRef === 'string' ? raw.voiceRef : '';
              if (vref && fs.existsSync(vref)) chars.setCharacterVoiceRef(s, it.id, vref, typeof raw.voice === 'string' ? raw.voice : undefined);
              notes.push(`biblioteca: ${nm}${sheet ? ' (com folha)' : ''}${vref ? ' (com voz de referência)' : ''}`);
            } catch (e) { notes.push(`biblioteca: ${String(raw.name)} falhou (${(e as Error).message})`); }
          }
        }
        /* CLONE com o vídeo por link/caminho em referenceVideo: a troca de personagem lê o ANEXO de vídeo (sem ele: "anexe o vídeo que será clonado") */
        if (ceSel && typeof args.referenceVideo === 'string' && fs.existsSync(args.referenceVideo)) {
          const list = Array.isArray(args.attachments) ? (args.attachments as Array<Record<string, unknown>>) : [];
          if (!list.some((x) => typeof x.path === 'string' && /\.(mp4|mov|webm|mkv|m4v)$/i.test(x.path))) list.unshift({ path: args.referenceVideo, use: 'reference', note: 'vídeo original do clone' });
          args.attachments = list;
        }
        if (Array.isArray(args.attachments) && args.attachments.length) {
          const dir = path.join(projectsDir(s), p.id);
          const items = (args.attachments as Array<Record<string, unknown>>).filter((a) => typeof a.path === 'string' && fs.existsSync(a.path as string));
          const added = attachments.addAttachments(p, dir, items.map((a) => String(a.path)));
          added.forEach((a, i) => {
            const src = items[i]!;
            const use = src.use === 'character' || src.use === 'reference' || src.use === 'music' ? src.use : 'scene';
            attachments.updateAttachment(p, a.file, { use, ...(typeof src.character === 'string' ? { character: src.character } : {}), ...(typeof src.note === 'string' ? { note: src.note } : {}) });
          });
          /* CLONE sem duração pedida: a do vídeo anexado (o reel de 19 s saía cortado em 15 s, 27/12) */
          const vid = added.find((x, i) => /\.(mp4|mov|webm|mkv|m4v)$/i.test(x.file) && items[i]!.use === 'reference');
          if (/^clonar-video/.test(p.skillId ?? '') && typeof args.durationSec !== 'number' && vid) {
            try { const r = execFileSync(s.ffprobe || 'ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(dir, 'assets', 'user', vid.file)], { encoding: 'utf8' }); const d = parseFloat(r.trim()); if (d > 1) { p.targetDurationSec = Math.round(d); notes.push(`duração do vídeo: ${p.targetDurationSec} s`); } } catch { /* fica a padrão */ }
          }
          ops.saveProjectFile(s, p);
          notes.push(`${added.length} anexo(s)`);
        }
        if (/remix/i.test(p.skillId ?? '')) {
          const rm = args.remixMode === 'new-lines' || args.remixMode === 'new-story' ? args.remixMode : args.remixMode === 'same' ? 'same' : undefined;
          if (rm) p.remixMode = rm;
          if (Number.isFinite(Number(args.remixSimilarity)) && args.remixSimilarity !== undefined && args.remixSimilarity !== null) p.remixSimilarity = Math.max(0, Math.min(100, Math.round(Number(args.remixSimilarity))));
          const rv = typeof args.referenceVideo === 'string' ? args.referenceVideo : '';
          if (rv && fs.existsSync(rv) && !(p.attachments ?? []).some((a) => a.kind === 'video')) {
            const [a] = attachments.addAttachments(p, path.join(projectsDir(s), p.id), [rv]);
            if (a) attachments.updateAttachment(p, a.file, { use: 'reference', note: 'vídeo original do remix (falas e ritmo)' });
          }
          ops.saveProjectFile(s, p);
          if (rm) notes.push(`remix: ${rm}`);
        }
        if (typeof args.referenceVideo === 'string' && args.referenceVideo.trim()) {
          if (!fs.existsSync(args.referenceVideo)) notes.push(`vídeo de referência não encontrado: ${args.referenceVideo}`);
          else if (!deps.prepareReferenceVideo) notes.push('vídeo de referência: indisponível nesta versão');
          else { try { await deps.prepareReferenceVideo(p.id, args.referenceVideo, typeof args.durationSec === 'number'); notes.push('vídeo de referência medido'); } catch (e) { notes.push(`vídeo de referência falhou (${(e as Error).message.slice(0, 120)})`); } }
        }
        if (args.fightPiH3 === true) { const q = ops.readProject(s, p.id); q.fightPiH3 = true; ops.saveProjectFile(s, q); notes.push('ação no pi-H3'); }
        if (args.faceSheets === true) { const q = ops.readProject(s, p.id); q.faceSheets = true; ops.saveProjectFile(s, q); notes.push('rosto em close + corpo 3/4'); }
        /* harness escolhido (Antigravity no lugar do Claude sem cota, Knockout 27/12): primeiro em toda etapa de harness e revisor do projeto */
        if (typeof args.harness === 'string' && args.harness.trim()) {
          const q = ops.readProject(s, p.id); const h = args.harness.trim(); const m = typeof args.harnessModel === 'string' && args.harnessModel.trim() ? args.harnessModel.trim() : undefined;
          const hb = { type: 'harness', harness: h, ...(m ? { model: m } : {}) } as never;
          (q as unknown as { harness?: unknown }).harness = hb;
          for (const st of q.route?.steps ?? []) if (st.bindings?.some((b) => b.type === 'harness')) st.bindings = [hb, ...st.bindings.filter((b) => b.type !== 'harness' || ((b as { harness?: string }).harness !== h && (h === 'claude' || (b as { harness?: string }).harness !== 'claude')))];
          ops.saveProjectFile(s, q); notes.push(`harness: ${h}${m ? ' ' + m : ''}`);
        }
        /* vídeo no Guru (MiniMax H3) com 1º e último quadro do storyboard feitos no Qwen Image 2.1 */
        if (typeof args.videoGuru === 'string' && args.videoGuru.trim()) {
          const q = ops.readProject(s, p.id); const acc = args.videoGuru.trim();
          const sb = q.route?.steps.find((st) => st.id === 'storyboard_frames');
          if (sb) { sb.enabled = true; sb.params = { ...(sb.params ?? {}), frameImageModel: 'qwen21', storyboardBigFaceRef2v: false }; }
          const vs = q.route?.steps.find((st) => st.kind === 'video');
          if (vs) { vs.bindings = [{ type: 'flow', site: 'guru', account: acc, model: 'hailuo-03' } as never]; vs.label = 'Clipe no Guru Studio — MiniMax H3 com o 1º e o último quadro do storyboard'; if (sb && !vs.dependsOn.includes('storyboard_frames')) vs.dependsOn.push('storyboard_frames'); }
          const th = q.route?.steps.find((st) => st.id === 'thumbnail'); if (th) th.bindings = [{ type: 'builtin', tool: 'frame-thumbnail' } as never];
          ops.saveProjectFile(s, q); notes.push(`vídeo no Guru (${acc}, MiniMax H3) com quadro inicial e final${sb ? '' : ' — a rota não tem storyboard_frames'}`);
        }
        if (typeof args.continueFrom === 'string' && args.continueFrom.trim()) {
          if (!deps.continuePart) notes.push('continuação: indisponível nesta versão');
          else { try { const c = deps.continuePart(args.continueFrom.trim(), p.id); notes.push(`parte ${c.part} de ${args.continueFrom.trim()}: ${c.characters} personagem(ns), ${c.copied} retrato(s)/cenário(s) copiados`); } catch (e) { notes.push(`continuação falhou (${(e as Error).message.slice(0, 120)})`); } }
        }
        /* depois da continuação (que copia a rota da parte anterior quando a skill é a mesma) */
        if (args.videoEngine === 'ultraframe') {
          const q = ops.readProject(s, p.id);
          const vs = q.route?.steps.find((st) => st.kind === 'video');
          if (vs) { vs.bindings = [{ type: 'wan2gp', template: 'wan2gp-h3-ultraframe-fl2va.json' } as never]; vs.label = 'Clipe no Wan2GP local — MiniMax H3 UltraFrame com o 1º e o último quadro'; }
          ops.saveProjectFile(s, q); notes.push('vídeo só no Wan2GP local (MiniMax H3 UltraFrame, 1º e último quadro)');
        }
        /* estilo visual por último: os passos acima regravam o projeto com o objeto antigo e apagavam o estilo (Your Part Your Bill, 29/12) */
        if (typeof args.videoStyle === 'string' && args.videoStyle.trim()) ops.updateProject(s, p.id, { videoStyle: args.videoStyle.trim() });
        return text(`projeto criado: ${p.id}${notes.length ? ` (${notes.join('; ')})` : ''}\n${JSON.stringify({ id: p.id, name: p.name, routeId: p.routeId, skillId: p.skillId, aspect: p.aspect, durationSec: p.targetDurationSec }, null, 1)}`);
      }
      case 'filmforge_run': {
        const id = need('projectId');
        const only = (Array.isArray(args.stepIds) || Array.isArray(args.sceneIds))
          ? { stepIds: args.stepIds as string[] | undefined, sceneIds: args.sceneIds as string[] | undefined } : undefined;
        const resume = args.resume === true;
        const reroll = args.reroll === true && Array.isArray(args.sceneIds) && args.sceneIds.length > 0;
        if (reroll) {
          const p = project();
          for (const sc of p.scenes ?? []) if ((args.sceneIds as string[]).includes(sc.id)) sc.variation = (sc.variation ?? 0) + 1;
          ops.saveProjectFile(s, p);
        }
        const r = await deps.runProject(id, only, resume, args.fresh === true || reroll);
        return text(r.ok ? `execução de ${id} iniciada (acompanhe com filmforge_status)` : `não foi possível executar: ${r.error ?? 'erro'}`, !r.ok);
      }
      case 'filmforge_batch_run': {
        const ids = (Array.isArray(args.projectIds) ? args.projectIds : []).map(String).filter(Boolean);
        if (!ids.length) throw new Error('projectIds: informe os projetos');
        if (!deps.runBatch) throw new Error('lote indisponível neste modo');
        const r = await deps.runBatch(ids, Math.max(1, Math.min(4, Number(args.concurrency) || 1)));
        return text(r.ok ? `lote de ${ids.length} projeto(s) iniciado: quadros primeiro, depois os vídeos` : `não foi possível iniciar o lote: ${r.error ?? 'erro'}`, !r.ok);
      }
      case 'filmforge_project_period': {
        const p = project();
        const v = String(args.period ?? '').trim();
        if (!['anos50', 'cinema-classico', 'none', 'auto'].includes(v)) throw new Error('period: anos50 | cinema-classico | none | auto');
        ops.updateProject(s, p.id, { period: v });
        return `estilo de época de ${p.name}: ${v}`;
      }
      case 'filmforge_clone_engine': {
        const p = project();
        const e = cloneEng.parseCloneEngine(args.engine);
        if (!e) throw new Error('engine: viggle | h3 | h3swap | guru | guruh3 | h3wan | h3trechos | h3pika | h3cont');
        cloneEng.setCloneEngine(s, p, e);
        ops.saveProjectFile(s, p);
        return `motor do clone: ${cloneEng.CLONE_ENGINES[e].label} — skill ${p.skillId}, rota ${p.routeId}`;
      }
      case 'filmforge_library_item': {
        const nm = need('name');
        const entity = args.entity === 'location' || args.entity === 'prop' ? args.entity : 'character';
        const found = chars.findByName(chars.listCharacters(s, entity), nm, entity);
        let it = found ?? chars.saveCharacter(s, { name: nm, look: String(args.look ?? nm), entity, kind: args.kind === 'cartoon' || args.kind === 'animal' ? args.kind : entity === 'character' ? 'pessoa' : 'outro', tags: ['mcp'] });
        if (found && typeof args.look === 'string' && args.look.trim()) it = chars.saveCharacter(s, { ...found, look: args.look.trim() });
        if (typeof args.sheet === 'string' && fs.existsSync(args.sheet)) {
          it = chars.addCharacterImage(s, it.id, args.sheet, 'sheet');
          /* capa para escolher na Biblioteca: a vista de frente recortada da folha (é a mesma que vai para o H3) */
          const front = await singleViewOf(s.ffmpeg, args.sheet, path.join(chars.charDir(s, it.id), 'gen'));
          if (front !== args.sheet) it = chars.adoptReferencePortrait(s, it.id, front) ?? it;
        }
        if (typeof args.voiceRef === 'string' && args.voiceRef.trim()) {
          if (!fs.existsSync(args.voiceRef)) return text(`áudio não encontrado: ${args.voiceRef}`, true);
          it = chars.setCharacterVoiceRef(s, it.id, args.voiceRef, typeof args.voice === 'string' ? args.voice : undefined);
        } else if (typeof args.voice === 'string' && args.voice.trim()) it = chars.saveCharacter(s, { ...it, voice: { ...(it.voice ?? {}), description: args.voice.trim() } });
        return text(`biblioteca: ${it.name} (${it.id})${it.sheet ? ' · folha' : ''}${it.voice?.refAudio ? ' · voz de referência' : ''}`);
      }
      case 'filmforge_cancel': {
        const id = need('projectId');
        const ok = deps.cancelProject(id);
        return text(ok ? `parada solicitada para ${id} (o que já foi gerado fica salvo)` : `${id} não está em execução`, !ok);
      }
      case 'filmforge_status': {
        const id = need('projectId');
        const p = project();
        const tail = typeof args.tail === 'number' ? Math.max(1, Math.min(500, args.tail)) : 20;
        const running = deps.running().includes(id);
        const row = (await deps.listRows()).find((r) => r['id'] === id) ?? {};
        return text(JSON.stringify({
          id, running, status: running ? 'running' : row['status'], progress: deps.progressOf(id) ?? null,
          scenes: row['scenes'], scenesWithMedia: row['scenesWithMedia'], hasFinal: row['hasFinal'],
          params: p.params ?? null, plugins: p.plugins ?? [],
          log: (p.log ?? []).slice(-tail),
        }, null, 1));
      }
      case 'filmforge_log': {
        const p = project();
        const tail = typeof args.tail === 'number' ? Math.max(1, Math.min(2000, args.tail)) : 80;
        return text((p.log ?? []).slice(-tail).join('\n') || '(sem log ainda)');
      }
      case 'filmforge_reframe_vertical': {
        const id = need('projectId');
        if (!deps.reframeVertical) throw new Error('reenquadrar indisponível neste modo');
        deps.reframeVertical(id);
        return text(`reenquadramento 9:16 de ${id} iniciado (saída out/final-9x16.mp4)`);
      }
      case 'filmforge_render_final': {
        const id = need('projectId');
        const r = await deps.renderFinal(id);
        return text(r.ok ? `vídeo final remontado em out/final.mp4 (${id})` : `falhou: ${r.error ?? 'erro'}`, !r.ok);
      }
      case 'filmforge_scene_update': {
        const id = need('projectId'); const sceneId = need('sceneId');
        const p = project();
        if (!p.scenes.some((x) => x.id === sceneId)) throw new Error(`cena "${sceneId}" não existe neste projeto`);
        const patch: Record<string, unknown> = {};
        for (const k of ['title', 'narration', 'subtitle', 'visualIntent', 'kind', 'notes'] as const) if (typeof args[k] === 'string') patch[k] = args[k];
        if (typeof args.durationSec === 'number') patch.durationSec = args.durationSec;
        const flags = ops.updateScene(p, sceneId, patch as never);
        ops.saveProjectFile(s, p);
        let run: { ok: boolean; error?: string } | undefined;
        if (args.regenerate === true) {
          const steps = ops.stepsFor(p.route, flags);
          if (steps.length) run = await deps.runProject(id, { sceneIds: [sceneId], stepIds: steps }, false);
        }
        return text(`cena ${sceneId} atualizada (${Object.keys(patch).join(', ') || 'nada'})${run ? ` · regeneração: ${run.ok ? 'iniciada' : run.error}` : ''}`);
      }
      case 'filmforge_skills': {
        const list = lib.listSkills(s).map((k) => ({ id: k.id, name: k.name, description: k.description, freeform: !!k.freeform, builtin: !!k.builtin, routeId: k.routeId, aspect: k.aspect, durationSec: k.durationSec }));
        return text(JSON.stringify(list, null, 1));
      }
      case 'filmforge_routes': {
        const want = typeof args.id === 'string' && args.id ? args.id : '';
        const list = lib.listRoutes(s).filter((r) => !want || r.id === want).map((r) => ({
          id: r.id, name: r.name, description: r.description, builtin: !!(r as { builtin?: boolean }).builtin,
          steps: r.steps.map((st) => ({ id: st.id, kind: st.kind, scope: st.scope, enabled: st.enabled, bindings: st.bindings.map((b) => b.type === 'harness' ? `harness:${b.harness}/${b.model ?? 'auto'}` : b.type) })),
        }));
        return text(JSON.stringify(list, null, 1));
      }
      case 'filmforge_providers': {
        const detect = args.detect !== false;
        const out: Record<string, unknown> = {};
        for (const [id, cfg] of Object.entries(s.harnesses)) {
          const d = detect ? await detectHarnessAsync(cfg).catch((e) => ({ installed: false, error: (e as Error).message })) : { installed: undefined };
          out[id] = {
            command: cfg.command, api: /^https?:\/\//i.test(cfg.command) ? (cfg.protocol ?? 'ollama') : 'cli',
            promptVia: cfg.promptVia, tools: cfg.tools !== false, defaultModel: cfg.defaultModel ?? null, models: cfg.models ?? [],
            installed: (d as { installed?: boolean }).installed, info: (d as { version?: string; error?: string }).version ?? (d as { error?: string }).error ?? null,
          };
        }
        return text(JSON.stringify(out, null, 1));
      }
      case 'filmforge_provider_models': {
        const id = need('id');
        const cfg = (s.harnesses as Record<string, typeof s.harnesses.claude>)[id];
        if (!cfg) throw new Error(`provedor "${id}" não existe (use filmforge_providers)`);
        const models = await listHarnessModels(cfg);
        return text(JSON.stringify({ id, models }, null, 1));
      }
      case 'filmforge_plugins': {
        const list = listPlugins(s);
        if (typeof args.id === 'string' && args.id) {
          const p = list.find((x) => x.id === args.id);
          if (!p) throw new Error(`plugin "${args.id}" não instalado`);
          return text(`plugin ${p.name}\n${JSON.stringify({ id: p.id, version: p.version, skills: p.skills, commands: p.commands, agents: p.agents, mcp: p.mcp, dir: p.dir }, null, 1)}\n\n--- prompt injetado ---\n${pluginPrompt(s, [p.id]).slice(0, 4000)}`);
        }
        return text(JSON.stringify(list.map((p) => ({ id: p.id, name: p.name, description: p.description, version: p.version, skills: p.skills, commands: p.commands, agents: p.agents })), null, 1));
      }
      case 'filmforge_plugin_install': {
        const p = await installPluginUrl(s, String(args.url ?? ''));
        return text(JSON.stringify({ id: p.id, name: p.name, displayName: p.displayName, version: p.version, author: p.author, skills: p.items?.filter((x) => x.kind === 'skill').map((x) => ({ name: x.name, description: x.description, files: x.files?.length ?? 0 })), commands: p.commands, agents: p.agents, gallery: p.gallery?.length ?? 0, examples: p.examples, requires: p.requires, also: p.also, dir: p.dir }, null, 1));
      }
      case 'filmforge_settings': {
        const safe: Record<string, unknown> = {
          workspace: s.workspace, projectsDir: projectsDir(s), ffmpeg: s.ffmpeg, ffprobe: s.ffprobe, uiLanguage: s.uiLanguage ?? 'pt-BR',
          sceneConcurrency: s.defaults?.sceneConcurrency ?? null, theme: s.theme ?? 'dark', memories: s.memories,
          comfyServers: s.comfyServers, wan2gp: s.wan2gp ? { root: s.wan2gp.root, python: s.wan2gp.python } : null,
          providers: (s.providers ?? []).map((p) => ({ id: p.id, kind: p.kind, baseUrl: p.baseUrl, apiKey: maskKey(p.apiKey), models: p.models, categories: p.categories })),
        };
        return text(JSON.stringify(safe, null, 1));
      }
      default:
        throw new Error(`ferramenta desconhecida: ${name}`);
    }
  }

  async function readResource(uri: string): Promise<string> {
    const s = deps.getSettings();
    const clean = uri.replace(/^filmforge:\/\//, '');
    if (clean === 'projects') return JSON.stringify(await deps.listRows(), null, 1);
    if (clean === 'library/skills') return JSON.stringify(lib.listSkills(s), null, 1);
    if (clean === 'library/routes') return JSON.stringify(lib.listRoutes(s), null, 1);
    if (clean === 'providers') return JSON.stringify(Object.fromEntries(Object.entries(s.harnesses).map(([id, c]) => [id, { command: c.command, models: c.models, defaultModel: c.defaultModel ?? null }])), null, 1);
    const m = clean.match(/^project\/([^/]+)(\/log)?$/);
    if (m) {
      const p = ops.readProject(s, m[1]!);
      if (m[2]) return (p.log ?? []).join('\n') || '(sem log ainda)';
      return JSON.stringify(p, null, 1);
    }
    throw new Error(`recurso desconhecido: ${uri}`);
  }

  /** Trata uma mensagem JSON-RPC. Devolve null quando é notificação (sem resposta). */
  async function handle(msg: unknown): Promise<unknown | null> {
    const m = msg as { jsonrpc?: string; id?: unknown; method?: string; params?: Record<string, unknown> };
    const id = m?.id;
    const reply = (result: unknown) => ({ jsonrpc: '2.0', id, result });
    const fail = (code: number, message: string) => ({ jsonrpc: '2.0', id, error: { code, message } });
    const isNote = id === undefined || id === null;
    try {
      switch (m?.method) {
        case 'initialize': {
          const want = typeof m.params?.['protocolVersion'] === 'string' ? (m.params['protocolVersion'] as string) : MCP_PROTOCOL_VERSION;
          return reply({
            protocolVersion: want,
            capabilities: { tools: { listChanged: false }, resources: { subscribe: false, listChanged: false } },
            serverInfo: { name: 'filmforge', version: deps.version },
            instructions: 'FilmForge: estúdio de vídeo por IA. Use filmforge_projects/filmforge_create_project, dispare com filmforge_run e acompanhe com filmforge_status. Rotas, skills, provedores (harnesses/modelos) e plugins também estão expostos.',
          });
        }
        case 'notifications/initialized':
        case 'notifications/cancelled':
          return null;
        case 'ping':
          return reply({});
        case 'tools/list':
          return reply({ tools: MCP_TOOLS });
        case 'tools/call': {
          const name = String(m.params?.['name'] ?? '');
          const args = (m.params?.['arguments'] ?? {}) as Record<string, unknown>;
          if (!name) return fail(-32602, 'nome da ferramenta ausente');
          return reply(await callTool(name, args));
        }
        case 'resources/list':
          return reply({ resources: mcpResources(deps.getSettings()) });
        case 'resources/read': {
          const uri = String(m.params?.['uri'] ?? '');
          if (!uri) return fail(-32602, 'uri ausente');
          const body = await readResource(uri);
          return reply({ contents: [{ uri, mimeType: uri.endsWith('/log') ? 'text/plain' : 'application/json', text: body }] });
        }
        case 'prompts/list':
          return reply({ prompts: [] });
        default:
          if (isNote) return null;
          return fail(-32601, `método não suportado: ${m?.method ?? '(vazio)'}`);
      }
    } catch (e) {
      const message = (e as Error).message;
      if (isNote) return null;
      return m?.method === 'tools/call' ? reply({ content: [{ type: 'text', text: `erro: ${message}` }], isError: true }) : fail(-32603, message);
    }
  }

  return { handle, callTool, readResource };
}

/** Servidor MCP por stdio (NDJSON). Nunca escreve nada além do protocolo em stdout. */
export function runMcpStdio(deps: McpDeps): void {
  const server = createMcpServer(deps);
  const log = deps.log ?? ((l: string) => { try { fs.writeSync(2, `[filmforge-mcp] ${l}\n`); } catch { process.stderr.write(`[filmforge-mcp] ${l}\n`); } });
  const write = (msg: unknown) => {
    const line = JSON.stringify(msg) + '\n';
    try { fs.writeSync(1, line); } catch { process.stdout.write(line); }
  };
  let buf = '';
  const feed = (chunk: string) => {
    buf += chunk;
    let nl = buf.indexOf('\n');
    while (nl >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      nl = buf.indexOf('\n');
      if (!line) continue;
      let msg: unknown;
      try { msg = JSON.parse(line); } catch { write({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'JSON inválido' } }); continue; }
      void server.handle(msg).then((r) => { if (r) write(r); }).catch((e) => log(`erro: ${(e as Error).message}`));
    }
  };

  /* O Electron (processo gráfico) costuma fechar o stream de stdin; nesse caso
     lemos o descritor 0 direto, que continua válido quando o cliente nos lança. */
  let fromStream = false;
  const readFd = () => {
    const size = 65536;
    const b = Buffer.alloc(size);
    const loop = () => {
      fs.read(0, b, 0, size, null, (err, n) => {
        if (err || n === 0) { log(err ? `fd 0: ${err.message}` : 'stdin encerrado; saindo'); setTimeout(() => process.exit(0), 50); return; }
        feed(b.subarray(0, n).toString('utf8'));
        loop();
      });
    };
    loop();
  };
  try {
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (c: string) => { fromStream = true; feed(c); });
    process.stdin.on('error', () => { /* sem stream: usa o fd */ });
    process.stdin.on('end', () => { if (fromStream) { log('stdin encerrado; saindo'); setTimeout(() => process.exit(0), 50); } else { log('stream de stdin fechado pelo Electron; lendo o descritor 0'); readFd(); } });
    process.stdin.resume();
  } catch { readFd(); }
  log('servidor MCP ativo (stdio) — aguardando o cliente');
}

/** Bloco pronto para colar na configuração do cliente MCP. */
export function mcpClientConfig(command: string, args: string[] = ['--mcp']): string {
  return JSON.stringify({ mcpServers: { filmforge: { command, args } } }, null, 2);
}

/** Configuração MCP padrão para clientes desktop que usam stdio (Claude, Cursor, VS Code, OpenCode...). */
export function mcpStdioConfig(command: string, args: string[] = ['--mcp']): Record<string, unknown> {
  return { mcpServers: { filmforge: { command, args } } };
}

/** Configuração MCP padrão para clientes remotos/HTTP (ChatGPT, Claude remote, etc.). */
export function mcpHttpConfig(url: string, token?: string): Record<string, unknown> {
  const server: Record<string, unknown> = { url, transport: 'streamable-http' };
  if (token) server.headers = { Authorization: `Bearer ${token}` };
  return { mcpServers: { filmforge: server } };
}

/** Bloco com os formatos mais usados (stdio, VS Code e HTTP remoto). */
export function mcpSetupConfigs(command: string, httpUrl: string, token?: string): Record<string, unknown> {
  return {
    stdio: mcpStdioConfig(command),
    vscode: { servers: { filmforge: { type: 'stdio', command, args: ['--mcp'] } } },
    http: mcpHttpConfig(httpUrl, token),
  };
}

export interface McpHttpOptions {
  host?: string;
  port?: number;
  path?: string;
  token?: string;
}

export interface McpHttpHandle {
  url: string;
  host: string;
  port: number;
  close: () => Promise<void>;
}

/**
 * Servidor MCP por **Streamable HTTP** (+ SSE legado) para ChatGPT, Claude remoto,
 * Cursor, VS Code e qualquer cliente MCP que aceite URL. O endpoint principal é
 * POST /mcp; GET /mcp mantém um stream SSE de keepalive; GET /sse + POST /messages
 * atendem o transporte SSE antigo.
 */
export function runMcpHttp(deps: McpDeps, opts: McpHttpOptions = {}): Promise<McpHttpHandle> {
  const server = createMcpServer(deps);
  const host = opts.host?.trim() || '127.0.0.1';
  const port = Math.max(0, Math.min(65535, Math.round(Number(opts.port ?? 3333) || 3333)));
  const mount = (opts.path?.trim() || '/mcp').startsWith('/') ? (opts.path?.trim() || '/mcp') : '/' + opts.path;
  const token = opts.token?.trim() || '';
  const log = deps.log ?? ((l: string) => { try { process.stderr.write(`[filmforge-mcp-http] ${l}\n`); } catch { /* ignore */ } });
  const sseClients = new Map<string, http.ServerResponse>();
  const sessions = new Set<string>();
  const cors: Record<string, string> = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, Mcp-Session-Id, Last-Event-ID',
    'Access-Control-Expose-Headers': 'Mcp-Session-Id',
  };
  const send = (res: http.ServerResponse, code: number, body?: unknown, headers: Record<string, string> = {}) => {
    res.writeHead(code, { ...cors, ...headers });
    if (body === undefined) res.end();
    else res.end(typeof body === 'string' ? body : JSON.stringify(body));
  };
  const authorized = (req: http.IncomingMessage) => {
    if (!token) return true;
    const h = String(req.headers.authorization ?? '');
    return h === `Bearer ${token}`;
  };
  const readBody = (req: http.IncomingMessage): Promise<string> => new Promise((resolve, reject) => {
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (c) => { body += c; if (body.length > 8 * 1024 * 1024) reject(new Error('body muito grande')); });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
  const json = (req: http.IncomingMessage): Promise<unknown> => readBody(req).then((b) => b.trim() ? JSON.parse(b) : null);
  const handleOne = async (msg: unknown): Promise<unknown | null> => server.handle(msg);
  const handleBody = async (body: unknown): Promise<unknown | null> => {
    if (Array.isArray(body)) {
      const out: unknown[] = [];
      for (const m of body) { const r = await handleOne(m); if (r) out.push(r); }
      return out.length ? out : null;
    }
    return handleOne(body);
  };
  const sessionFor = (req: http.IncomingMessage, create = false) => {
    const id = String(req.headers['mcp-session-id'] ?? '') || (create ? randomUUID() : '');
    if (id && create) sessions.add(id);
    return id;
  };
  const httpServer = http.createServer(async (req, res) => {
    try {
      if (!authorized(req)) { send(res, 401, { error: 'unauthorized' }, { 'WWW-Authenticate': 'Bearer' }); return; }
      if (req.method === 'OPTIONS') { send(res, 204); return; }
      const u = new URL(req.url ?? '/', `http://${req.headers.host ?? `${host}:${port}`}`);
      if (u.pathname === '/health') {
        send(res, 200, { ok: true, name: 'filmforge', protocol: MCP_PROTOCOL_VERSION, tools: MCP_TOOLS.length, endpoint: mount });
        return;
      }
      if (u.pathname === '/sse' && req.method === 'GET') {
        const id = randomUUID();
        sessions.add(id);
        res.writeHead(200, { ...cors, 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'Mcp-Session-Id': id });
        res.write(`event: endpoint\ndata: /messages?sessionId=${encodeURIComponent(id)}\n\n`);
        sseClients.set(id, res);
        const timer = setInterval(() => { try { res.write(': ping\n\n'); } catch { /* ignore */ } }, 20_000);
        req.on('close', () => { clearInterval(timer); sseClients.delete(id); sessions.delete(id); });
        return;
      }
      if (u.pathname === '/messages' && req.method === 'POST') {
        const id = u.searchParams.get('sessionId') ?? '';
        const sse = sseClients.get(id);
        if (!sse) { send(res, 404, { error: 'sessão SSE não encontrada' }); return; }
        const body = await json(req);
        const reply = await handleBody(body);
        if (reply) { try { sse.write(`event: message\ndata: ${JSON.stringify(reply)}\n\n`); } catch { /* ignore */ } }
        send(res, 202, 'accepted', { 'Content-Type': 'text/plain' });
        return;
      }
      if ((u.pathname === mount || u.pathname === '/mcp') && req.method === 'POST') {
        const body = await json(req);
        if (!body) { send(res, 400, { error: 'JSON-RPC vazio' }); return; }
        const first = Array.isArray(body) ? body[0] : body;
        const isInit = first && typeof first === 'object' && (first as { method?: string }).method === 'initialize';
        const sid = sessionFor(req, isInit) || randomUUID();
        const reply = await handleBody(body);
        const headers: Record<string, string> = { 'Mcp-Session-Id': sid, 'Content-Type': 'application/json; charset=utf-8' };
        if (reply === null) send(res, 202, undefined, headers);
        else send(res, 200, reply, headers);
        return;
      }
      if ((u.pathname === mount || u.pathname === '/mcp') && req.method === 'GET') {
        const sid = sessionFor(req, true) || randomUUID();
        res.writeHead(200, { ...cors, 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'Mcp-Session-Id': sid });
        res.write('event: ready\ndata: {"name":"filmforge"}\n\n');
        const timer = setInterval(() => { try { res.write(': ping\n\n'); } catch { /* ignore */ } }, 20_000);
        req.on('close', () => { clearInterval(timer); sessions.delete(sid); });
        return;
      }
      if ((u.pathname === mount || u.pathname === '/mcp') && req.method === 'DELETE') {
        const sid = String(req.headers['mcp-session-id'] ?? '');
        if (sid) sessions.delete(sid);
        send(res, 204);
        return;
      }
      send(res, 404, { error: 'not found', endpoint: mount, health: '/health' });
    } catch (e) {
      log(`erro: ${(e as Error).message}`);
      try { send(res, 500, { error: (e as Error).message }); } catch { /* ignore */ }
    }
  });
  return new Promise((resolve, reject) => {
    httpServer.once('error', reject);
    httpServer.listen(port, host, () => {
      const addr = httpServer.address();
      const actual = typeof addr === 'object' && addr ? addr.port : port;
      const publicHost = host === '0.0.0.0' || host === '::' ? '127.0.0.1' : host;
      const url = `http://${publicHost}:${actual}${mount}`;
      log(`servidor MCP HTTP ativo em ${url}${token ? ' (Bearer token)' : ''}`);
      resolve({
        url, host, port: actual,
        close: () => new Promise<void>((done) => { for (const c of sseClients.values()) { try { c.end(); } catch { /* ignore */ } } sseClients.clear(); httpServer.close(() => done()); }),
      });
    });
  });
}