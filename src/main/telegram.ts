import * as fs from 'node:fs';
import * as path from 'node:path';
import type { TelegramConfig } from '../shared/types';
import { createSummary, type AgentAction } from './tg-agent';

/** Situação de um projeto para o chat: legenda + última cena (imagem e vídeo). */
export interface StatusMsg { caption: string; image?: string; video?: string }
type CreateAction = Extract<AgentAction, { action: 'create' }>;

/** Ações que o assistente executa pela conversa (o app liga isso em main.ts). */
export interface AgentDeps {
  /** ref = id ou nome; vazio = o que está rodando ou o mais recente */
  status: (ref?: string) => Promise<StatusMsg | string>;
  create: (a: CreateAction) => Promise<{ id: string; name: string }>;
  stop: (ref: string) => Promise<string>;
  resume: (ref: string) => Promise<string>;
  edit: (ref: string, set: Record<string, unknown>) => Promise<string>;
  /** série: cria e gera o próximo episódio a partir do final deste */
  nextEpisode?: (ref: string) => Promise<string>;
  skillName?: (id?: string) => string | undefined;
  /** configurações salvas (💾 Config) para o /send; remix = a skill dela é de remix (o link vira o vídeo original) */
  configs?: () => Array<{ id: string; name: string; detail?: string; remix?: boolean }>;
}

/**
 * BOT DO TELEGRAM (menu lateral "Telegram"): o usuário conversa com o app pelo celular.
 *  - long polling (getUpdates) — não precisa de servidor, porta aberta nem webhook;
 *  - ALLOWLIST por chat: só chats aprovados na tela falam com o app; os demais ficam pendentes (com o nome) para aprovar;
 *  - comandos: /status, /projetos, /novo <ideia>, /lote (uma ideia por linha), /storyboard <id>, /aprovar <id>, /reprovar <id>;
 *  - texto livre vai ao ASSISTENTE com memória ("lembre que…", "esqueça…", perguntas sobre os projetos);
 *  - avisos: execução concluída/falha e storyboard para aprovar com botões ✅/❌ (a resposta destrava a execução).
 * O token do @BotFather é do usuário (cifrado no settings.json); o app nunca cria bot nem conta.
 */

export interface TgRow { id: string; name: string; status?: string; progress?: string }

export interface TelegramDeps {
  config: () => TelegramConfig | undefined;
  saveConfig: (c: TelegramConfig) => void;
  rows: () => Promise<TgRow[]>;
  createProject: (o: { name: string; idea: string; skillId?: string }) => { id: string; name: string };
  runProject: (id: string) => void;
  runBatch: (ids: string[]) => void;
  /** resposta a uma aprovação pendente; false = não havia execução esperando */
  approve: (id: string, ok: boolean) => boolean;
  storyboardPng: (id: string) => Promise<string | undefined>;
  assistant: (conv: string, text: string) => Promise<string | { text: string; action?: AgentAction }>;
  /** ações por conversa (criar com ✅, situação com última cena, parar, retomar, editar) */
  agent?: AgentDeps;
  log: (l: string) => void;
  /** só para teste */
  fetch?: typeof fetch;
}

type Update = { update_id: number; message?: { chat: { id: number; first_name?: string; title?: string; username?: string }; text?: string };
  callback_query?: { id: string; data?: string; message?: { chat: { id: number }; message_id: number } } };

/** "/novo@MeuBot ideia" → { cmd: 'novo', args: 'ideia' } (função pura). */
export function parseCommand(text: string): { cmd?: string; args: string } {
  const m = /^\/([a-zA-Z_]+)(?:@\w+)?\s*([\s\S]*)$/.exec(text.trim());
  return m ? { cmd: m[1]!.toLowerCase(), args: m[2]!.trim() } : { args: text.trim() };
}

/** Linhas do /lote → projetos: "ideia" ou "nome | ideia | skill" (função pura). */
export function batchLines(args: string): Array<{ name: string; idea: string; skillId?: string }> {
  return args.split(/\r?\n/).map((l) => l.replace(/^\s*[-*•\d.)]+\s*/, '').trim()).filter((l) => l.length > 3).slice(0, 30).map((l) => {
    const parts = l.split('|').map((x) => x.trim());
    if (parts.length >= 2) return { name: parts[0]!.slice(0, 80), idea: parts[1]!, skillId: parts[2] || undefined };
    return { name: l.slice(0, 60), idea: l };
  });
}

/** Texto do /send (ideia, link ou os dois) + configuração escolhida → pedido de criação (função pura). */
export function sendRequest(text: string, cfg: { id: string; name: string; remix?: boolean }): Extract<AgentAction, { action: 'create' }> {
  const url = /https?:\/\/\S+/i.exec(text)?.[0];
  const rest = (cfg.remix && url ? text.replace(url, '') : text).replace(/\s+/g, ' ').trim();
  const idea = rest || (cfg.remix ? 'remix do vídeo original, mudando os personagens' : text.trim());
  return { action: 'create', idea, name: (rest || (cfg.remix ? 'Remix' : idea)).slice(0, 60), remixUrl: cfg.remix ? url : undefined, configId: cfg.id, configName: cfg.name };
}

export class TelegramBot {
  private offset = 0;
  /** /send: lista de configurações mostrada a cada chat (o botão leva só o índice: callback_data tem 64 bytes) */
  private cfgPick = new Map<number, Array<{ id: string; name: string; remix?: boolean }>>();
  /** /send: configuração escolhida esperando a ideia (expira em 30 min) */
  private awaitingIdea = new Map<number, { cfg: { id: string; name: string; remix?: boolean }; at: number }>();
  /** pedidos de criação esperando ✅ (token → ação); expiram em 1 h */
  private pendingCreates = new Map<string, { a: CreateAction; chatId: number; at: number }>();
  private stopped = true;
  private loop?: Promise<void>;
  constructor(private readonly d: TelegramDeps) {}

  get running() { return !this.stopped; }
  private get f() { return this.d.fetch ?? fetch; }
  private get cfg() { return this.d.config(); }

  private async api<T>(method: string, body?: Record<string, unknown> | FormData, timeoutMs = 40_000): Promise<T> {
    const tok = this.cfg?.token?.trim();
    if (!tok) throw new Error('Telegram sem token (cole o token do @BotFather no menu Telegram)');
    const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
    const r = await this.f(`https://api.telegram.org/bot${tok}/${method}`, {
      method: 'POST', signal: AbortSignal.timeout(timeoutMs),
      headers: isForm ? undefined : { 'Content-Type': 'application/json' },
      body: isForm ? body as FormData : JSON.stringify(body ?? {}),
    });
    const j = await r.json() as { ok: boolean; result?: T; description?: string };
    if (!j.ok) throw new Error(`Telegram ${method}: ${j.description ?? r.status}`);
    return j.result as T;
  }

  async send(chatId: number, text: string, buttons?: Array<Array<{ text: string; data: string }>>) {
    /* limite do Telegram: 4096 caracteres por mensagem */
    for (let i = 0; i < text.length || i === 0; i += 4000) {
      await this.api('sendMessage', { chat_id: chatId, text: text.slice(i, i + 4000) || '…', disable_web_page_preview: true,
        reply_markup: buttons && i + 4000 >= text.length ? { inline_keyboard: buttons.map((row) => row.map((b) => ({ text: b.text, callback_data: b.data }))) } : undefined });
      if (text.length <= 4000) break;
    }
  }

  async sendPhoto(chatId: number, file: string, caption: string, buttons?: Array<Array<{ text: string; data: string }>>) {
    const fd = new FormData();
    fd.append('chat_id', String(chatId));
    fd.append('caption', caption.slice(0, 1000));
    if (buttons) fd.append('reply_markup', JSON.stringify({ inline_keyboard: buttons.map((row) => row.map((b) => ({ text: b.text, callback_data: b.data }))) }));
    fd.append(/\.(png|jpe?g|webp)$/i.test(file) && fs.statSync(file).size < 9_500_000 ? 'photo' : 'document', new Blob([fs.readFileSync(file)]), path.basename(file));
    await this.api(/\.(png|jpe?g|webp)$/i.test(file) && fs.statSync(file).size < 9_500_000 ? 'sendPhoto' : 'sendDocument', fd, 120_000);
  }

  /** Vídeo (mp4 até 49 MB; acima disso o Telegram de bot recusa — manda só o aviso). */
  async sendVideo(chatId: number, file: string, caption: string) {
    const size = fs.statSync(file).size;
    if (size > 49_000_000) { await this.send(chatId, `${caption}\n(vídeo de ${Math.round(size / 1e6)} MB — acima do limite de 50 MB do Telegram)`); return; }
    const fd = new FormData();
    fd.append('chat_id', String(chatId));
    fd.append('caption', caption.slice(0, 1000));
    fd.append('supports_streaming', 'true');
    fd.append('video', new Blob([fs.readFileSync(file)]), path.basename(file));
    await this.api('sendVideo', fd, 300_000);
  }

  /** Situação: legenda + imagem da última cena + vídeo da última cena (o que existir). */
  async sendStatus(chatId: number, st: StatusMsg | string) {
    if (typeof st === 'string') return this.send(chatId, st);
    const has = (f?: string) => !!f && fs.existsSync(f);
    if (has(st.image)) await this.sendPhoto(chatId, st.image!, st.caption);
    else await this.send(chatId, st.caption);
    if (has(st.video)) {
      try { await this.sendVideo(chatId, st.video!, '🎞 última cena'); }
      catch (e) { await this.send(chatId, `(não consegui enviar o vídeo da cena: ${(e as Error).message.slice(0, 120)})`); }
    }
  }

  /** Aviso de progresso (25/50/75%): situação com a última cena para todos os chats autorizados. */
  async notifyProgress(st: StatusMsg) {
    if (!this.running || !this.cfg?.notify) return;
    for (const id of this.cfg.allowChats) { try { await this.sendStatus(id, st); } catch (e) { this.d.log(`Telegram: aviso de progresso falhou (${(e as Error).message})`); } }
  }

  /** /send: configuração escolhida → pede a ideia (ou o link, se for de remix). */
  private async chooseConfig(chatId: number, c: { id: string; name: string; remix?: boolean }) {
    this.awaitingIdea.set(chatId, { cfg: c, at: Date.now() });
    return this.send(chatId, c.remix
      ? `📦 ${c.name} (remix). Agora mande o LINK do vídeo original — pode vir junto com o que mudar.\n/cancelar para desistir.`
      : `📦 ${c.name}. Agora mande a ideia do vídeo.\n/cancelar para desistir.`);
  }

  /** Executa a ação pedida na conversa (criar pede ✅ antes). */
  async act(chatId: number, a: AgentAction) {
    const ag = this.d.agent;
    if (!ag) return this.send(chatId, 'Ações pelo chat não estão disponíveis nesta versão.');
    switch (a.action) {
      case 'create': {
        const now = Date.now();
        for (const [k, v] of this.pendingCreates) if (now - v.at > 3_600_000) this.pendingCreates.delete(k);
        const tok = `${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        this.pendingCreates.set(tok, { a, chatId, at: now });
        return this.send(chatId, createSummary(a, ag.skillName?.(a.remixUrl ? undefined : a.skillId)), [[{ text: '✅ Criar e rodar', data: `mk:${tok}` }, { text: '❌ Cancelar', data: `mx:${tok}` }]]);
      }
      case 'status': return this.sendStatus(chatId, await ag.status(a.project));
      case 'stop': return this.send(chatId, await ag.stop(a.project));
      case 'resume': return this.send(chatId, await ag.resume(a.project));
      case 'edit': return this.send(chatId, await ag.edit(a.project, a.set));
    }
  }

  /** Para todos os chats autorizados. */
  async broadcast(text: string, buttons?: Array<Array<{ text: string; data: string }>>) {
    for (const id of this.cfg?.allowChats ?? []) { try { await this.send(id, text, buttons); } catch (e) { this.d.log(`Telegram: aviso para ${id} falhou (${(e as Error).message})`); } }
  }

  start() {
    if (!this.stopped || !this.cfg?.enabled || !this.cfg.token) return;
    this.stopped = false;
    this.d.log('Telegram: bot ligado (long polling)');
    this.loop = (async () => {
      let backoff = 1000;
      while (!this.stopped) {
        try {
          const ups = await this.api<Update[]>('getUpdates', { offset: this.offset, timeout: 25, allowed_updates: ['message', 'callback_query'] }, 35_000);
          backoff = 1000;
          for (const u of ups) { this.offset = u.update_id + 1; await this.handle(u).catch((e) => this.d.log(`Telegram: erro ao tratar mensagem (${(e as Error).message})`)); }
        } catch (e) {
          if (this.stopped) break;
          this.d.log(`Telegram: ${(e as Error).message} — tentando de novo em ${Math.round(backoff / 1000)} s`);
          await new Promise((r) => setTimeout(r, backoff));
          backoff = Math.min(60_000, backoff * 2);
        }
      }
    })();
  }

  async stop() { this.stopped = true; try { await this.loop; } catch { /* encerrando */ } this.d.log('Telegram: bot desligado'); }

  /** Trata UMA atualização (exposto para teste). */
  async handle(u: Update) {
    const cfg = this.cfg;
    if (!cfg) return;
    if (u.callback_query) {
      const cq = u.callback_query, chatId = cq.message?.chat.id;
      if (!chatId || !cfg.allowChats.includes(chatId)) return;
      /* /send: configuração tocada → espera a ideia */
      const cf = /^cf:(\d+)$/.exec(cq.data ?? '');
      if (cf) {
        const pick = this.cfgPick.get(chatId)?.[Number(cf[1])];
        try { await this.api('answerCallbackQuery', { callback_query_id: cq.id, text: pick ? pick.name.slice(0, 60) : 'lista expirada' }); } catch { /* opcional */ }
        try { await this.api('editMessageReplyMarkup', { chat_id: chatId, message_id: cq.message!.message_id, reply_markup: { inline_keyboard: [] } }); } catch { /* opcional */ }
        if (!pick) return this.send(chatId, 'Essa lista expirou. Mande /send de novo.');
        return this.chooseConfig(chatId, pick);
      }
      /* criar projeto pedido na conversa: ✅ cria e roda; ❌ descarta */
      const mk = /^(mk|mx):(.+)$/.exec(cq.data ?? '');
      if (mk) {
        const pend = this.pendingCreates.get(mk[2]!);
        this.pendingCreates.delete(mk[2]!);
        try { await this.api('editMessageReplyMarkup', { chat_id: chatId, message_id: cq.message!.message_id, reply_markup: { inline_keyboard: [] } }); } catch { /* opcional */ }
        if (!pend) { try { await this.api('answerCallbackQuery', { callback_query_id: cq.id, text: 'pedido expirado' }); } catch { /* opcional */ } return this.send(chatId, 'Esse pedido expirou ou já foi usado. Peça de novo.'); }
        if (mk[1] === 'mx') { try { await this.api('answerCallbackQuery', { callback_query_id: cq.id, text: 'cancelado' }); } catch { /* opcional */ } return this.send(chatId, '❌ Cancelado, nada foi criado.'); }
        try { await this.api('answerCallbackQuery', { callback_query_id: cq.id, text: 'criando…' }); } catch { /* opcional */ }
        if (pend.a.remixUrl) await this.send(chatId, '⏬ Baixando o vídeo original e preparando o remix…');
        try {
          const p = await this.d.agent!.create(pend.a);
          return this.send(chatId, `🎬 Criado e em produção: ${p.name}\n${p.id}\nPergunte "como está?" a qualquer momento; aviso em 25%, 50%, 75% e ao terminar.`);
        } catch (e) { return this.send(chatId, `⚠️ Não consegui criar: ${(e as Error).message.slice(0, 400)}`); }
      }
      const m = /^(ok|no):(.+)$/.exec(cq.data ?? '');
      let answer = 'ok';
      if (m) {
        const live = this.d.approve(m[2]!, m[1] === 'ok');
        answer = live ? (m[1] === 'ok' ? '✅ aprovado — a execução continua' : '❌ reprovado') : 'nenhuma execução esperando esta aprovação';
      }
      try { await this.api('answerCallbackQuery', { callback_query_id: cq.id, text: answer }); } catch { /* opcional */ }
      try { await this.api('editMessageReplyMarkup', { chat_id: chatId, message_id: cq.message!.message_id, reply_markup: { inline_keyboard: [] } }); } catch { /* opcional */ }
      await this.send(chatId, answer);
      return;
    }
    const msg = u.message;
    if (!msg?.text) return;
    const chatId = msg.chat.id;
    const who = msg.chat.title ?? msg.chat.first_name ?? msg.chat.username ?? String(chatId);
    /* ALLOWLIST: chat desconhecido não comanda nada — fica pendente para o usuário aprovar na tela */
    if (!cfg.allowChats.includes(chatId)) {
      const pending = (cfg.pending ?? []).filter((p) => p.chatId !== chatId);
      this.d.saveConfig({ ...cfg, pending: [...pending, { chatId, name: who, at: new Date().toISOString() }].slice(-20) });
      await this.send(chatId, `Olá! Este chat (${chatId}) ainda não está autorizado. Abra o Dark Automate → menu Telegram e aprove "${who}".`);
      this.d.log(`Telegram: pedido de acesso de "${who}" (${chatId})`);
      return;
    }
    const { cmd, args } = parseCommand(msg.text);
    /* /send em andamento: a próxima mensagem (que não é comando) é a ideia → resumo com ✅ */
    const waiting = this.awaitingIdea.get(chatId);
    if (waiting) {
      this.awaitingIdea.delete(chatId);
      if (!cmd && Date.now() - waiting.at < 30 * 60_000 && args) {
        if (waiting.cfg.remix && !/https?:\/\/\S+/i.test(args)) {
          this.awaitingIdea.set(chatId, { ...waiting, at: Date.now() });
          return this.send(chatId, 'Essa configuração é de REMIX: mande o link do vídeo original (pode vir junto com o que mudar).');
        }
        return this.act(chatId, sendRequest(args, waiting.cfg));
      }
      if (cmd === 'cancelar') return this.send(chatId, 'Ok, /send cancelado.');
    }
    switch (cmd) {
      case 'start': case 'ajuda': case 'help':
        return this.send(chatId, [
          'Dark Automate no Telegram 🎬', '',
          '/status — o que está rodando agora', '/status <id ou nome> — percentual + última cena (imagem e vídeo)',
          '/projetos — últimos projetos',
          '/novo <ideia> — cria e roda um projeto', '/lote — uma ideia por linha (ou "nome | ideia | skill")',
          '/send — cria um projeto com uma configuração salva (💾 Config): escolha, mande a ideia e confirme',
          '/proximo <id ou nome> — série: gera o próximo episódio a partir do final deste',
          '/storyboard <id> — envia o storyboard', '/aprovar <id> · /reprovar <id> — responde a aprovação',
          '', 'Ou converse comigo:',
          '• "cria um vídeo de 60 s sobre…" / "faz um remix deste vídeo: <link>" (confirmo com ✅ antes)',
          '• "como está o projeto X?" · "para o X" · "continua o X" · "tira o limite de tempo do X"',
          '• "lembre que…", "esqueça…"',
        ].join('\n'));
      case 'status': case 'situacao': {
        if (args && this.d.agent) return this.sendStatus(chatId, await this.d.agent.status(args));
        const rows = (await this.d.rows()).filter((r) => r.status === 'running' || r.status === 'rodando');
        return this.send(chatId, rows.length ? rows.map((r) => `▶ ${r.name} (${r.id})${r.progress ? ` — ${r.progress}` : ''}`).join('\n') : 'Nada rodando agora.');
      }
      case 'proximo': case 'próximo': case 'episodio': {
        if (!this.d.agent?.nextEpisode) return this.send(chatId, 'Séries não disponíveis.');
        if (!args) return this.send(chatId, 'Diga qual episódio continuar: /proximo <id ou nome do episódio>');
        return this.send(chatId, await this.d.agent.nextEpisode(args));
      }
      case 'projetos': {
        const rows = (await this.d.rows()).slice(0, 12);
        return this.send(chatId, rows.length ? rows.map((r) => `• ${r.name} — ${r.status ?? 'novo'}${r.progress ? ` (${r.progress})` : ''}\n  ${r.id}`).join('\n') : 'Nenhum projeto ainda.');
      }
      case 'send': case 'enviar': {
        const list = this.d.agent?.configs?.() ?? [];
        if (!list.length) return this.send(chatId, 'Nenhuma configuração salva ainda. No app: Projetos → 💾 Config (no projeto que você quer copiar) → Salvar configuração.');
        if (args) {
          const n = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
          const hit = list.find((c) => n(c.name) === n(args)) ?? list.find((c) => n(c.name).includes(n(args)));
          if (hit) return this.chooseConfig(chatId, hit);
        }
        const shown = list.slice(0, 30);
        this.cfgPick.set(chatId, shown);
        return this.send(chatId, `${args ? `Não achei "${args}". ` : ''}📦 Escolha a configuração do novo projeto:`,
          shown.map((c, i) => [{ text: `${c.remix ? '🔁 ' : ''}${c.name}${c.detail ? ` · ${c.detail}` : ''}`.slice(0, 60), data: `cf:${i}` }]));
      }
      case 'cancelar': return this.send(chatId, 'Nada para cancelar.');
      case 'novo': {
        if (!args) return this.send(chatId, 'Use: /novo <ideia do vídeo>');
        const p = this.d.createProject({ name: args.slice(0, 60), idea: args, skillId: cfg.defaultSkill });
        this.d.runProject(p.id);
        return this.send(chatId, `🎬 Projeto criado e em produção: ${p.name}\n${p.id}\nAviso quando terminar.`);
      }
      case 'lote': {
        const items = batchLines(args);
        if (!items.length) return this.send(chatId, 'Use: /lote e, nas linhas seguintes, uma ideia por linha (ou "nome | ideia | skill").');
        const made = items.map((it) => this.d.createProject({ ...it, skillId: it.skillId ?? cfg.defaultSkill }));
        this.d.runBatch(made.map((p) => p.id));
        return this.send(chatId, `📦 Lote com ${made.length} projeto(s) na fila:\n${made.map((p) => `• ${p.name}`).join('\n')}`);
      }
      case 'storyboard': {
        const id = args.split(/\s+/)[0];
        if (!id) return this.send(chatId, 'Use: /storyboard <id do projeto>');
        const f = await this.d.storyboardPng(id).catch(() => undefined);
        return f ? this.sendPhoto(chatId, f, `Storyboard — ${id}`, [[{ text: '✅ Aprovar', data: `ok:${id}` }, { text: '❌ Reprovar', data: `no:${id}` }]])
          : this.send(chatId, `Sem storyboard para ${id} (o plano de cenas já foi feito?).`);
      }
      case 'aprovar': case 'reprovar': {
        const id = args.split(/\s+/)[0];
        if (!id) return this.send(chatId, `Use: /${cmd} <id do projeto>`);
        return this.send(chatId, this.d.approve(id, cmd === 'aprovar') ? (cmd === 'aprovar' ? '✅ aprovado — a execução continua' : '❌ reprovado') : 'Nenhuma execução esperando aprovação neste projeto.');
      }
      default: {
        if (cmd) return this.send(chatId, `Não conheço /${cmd}. Mande /ajuda.`);
        try { await this.api('sendChatAction', { chat_id: chatId, action: 'typing' }, 10_000); } catch { /* opcional */ }
        const r = await this.d.assistant(`telegram-${chatId}`, args);
        const reply = typeof r === 'string' ? { text: r } : r;
        if (reply.text) await this.send(chatId, reply.text);
        if (reply.action) {
          try { await this.act(chatId, reply.action); }
          catch (e) { await this.send(chatId, `⚠️ ${(e as Error).message.slice(0, 400)}`); }
        }
        return;
      }
    }
  }

  /** Aviso de execução concluída ou falha. */
  async notifyRun(o: { id: string; name: string; ok: boolean; error?: string; thumbnail?: string }) {
    if (!this.running || !this.cfg?.notify) return;
    const text = o.ok ? `✅ Pronto: ${o.name}\n${o.id}` : `⚠️ Falhou: ${o.name}\n${o.id}\n${(o.error ?? '').slice(0, 300)}`;
    if (o.ok && o.thumbnail && fs.existsSync(o.thumbnail)) {
      for (const id of this.cfg.allowChats) { try { await this.sendPhoto(id, o.thumbnail, text); } catch (e) { this.d.log(`Telegram: aviso falhou (${(e as Error).message})`); } }
    } else await this.broadcast(text);
  }

  /** Storyboard esperando aprovação: imagem com ✅/❌ (a resposta chama deps.approve). */
  async askApproval(o: { id: string; name: string; stepId: string; png?: string }) {
    if (!this.running || !this.cfg?.approveStoryboards) return;
    const buttons = [[{ text: '✅ Aprovar', data: `ok:${o.id}` }, { text: '❌ Reprovar', data: `no:${o.id}` }]];
    const caption = `⏸ ${o.name} espera sua aprovação (${o.stepId}).`;
    for (const id of this.cfg.allowChats) {
      try { if (o.png && fs.existsSync(o.png)) await this.sendPhoto(id, o.png, caption, buttons); else await this.send(id, caption, buttons); }
      catch (e) { this.d.log(`Telegram: pedido de aprovação falhou (${(e as Error).message})`); }
    }
  }
}
