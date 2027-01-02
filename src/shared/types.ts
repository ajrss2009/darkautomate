/**
 * Harnesses: CLIs agênticas (claude, opencode, codex, antigravity, openclaw) e
 * deepseek = DeepSeek Harness (`dsh`) e "harnesses" HTTP locais (ollama, llama.cpp, LM Studio) — tratados como harness
 * para efeito de rota/modelo, embora tecnicamente sejam servidores de modelo.
 */
export type HarnessId = 'claude' | 'opencode' | 'codex' | 'antigravity' | 'openclaw' | 'ollama' | 'llamacpp' | 'lmstudio' | 'deepseek';

/**
 * Esforço de raciocínio do modelo. `undefined` = Default (não envia nada; o CLI/API
 * usa o próprio padrão). Nem todo modelo aceita todos os níveis — a UI só mostra o
 * seletor quando `modelSupportsEffort()` reconhece o harness/modelo.
 */
export type ReasoningEffort = 'low' | 'medium' | 'high' | 'max';

/** Idioma da interface do app (as saídas dos vídeos continuam no idioma do projeto). */
export type AppLanguage = 'pt-BR' | 'en' | 'es';

export type StepKind =
  | 'ideation' | 'script' | 'scene_plan' | 'asset_design'
  | 'image' | 'video' | 'code_scene' | 'motion_graphics'
  | 'narration' | 'music' | 'sfx' | 'subtitles'
  | 'edit' | 'review' | 'thumbnail' | 'metadata' | 'publish'
  | 'stock_media' | 'transcribe'
  | 'brief'                              // orquestrador: plano criativo (brief.md) seguido por todas as etapas
  | 'free';                              // vídeo livre: o harness executa o prompt do usuário e entrega out/final.mp4

export type SceneKind = 'image' | 'video' | 'code' | 'motion' | 'mixed' | 'stock';

export type VideoTypeId =
  | 'stickman' | 'realistic' | 'anime_2d' | 'cartoon_3d' | 'pixel_art'
  | 'flat_explainer' | 'ms_paint' | 'vox_collage' | 'low_poly' | 'recon_3d'
  | 'doc_netflix' | 'whiteboard' | 'motion_graphics' | 'micro_drama' | 'ad_product'
  | 'interactive_story' | 'music_lyric' | 'vector' | 'paper_cut' | 'code_3d' | 'slideshow' | 'custom';

export type Aspect = '9:16' | '16:9' | '1:1' | '4:5';

/** harness 'auto' = primeiro instalado/alcançável; model 'auto' ou vazio = modelo padrão do harness. */
export interface HarnessBinding { type: 'harness'; harness: HarnessId | 'auto'; model?: string; effort?: ReasoningEffort }
/**
 * Bypass de executor de um projeto: o harness/modelo escolhido vai à frente (ou sozinho, se `exclusive`)
 * nas etapas do escopo, só na hora de executar — a rota gravada não muda.
 *  - text: roteiro, plano de cenas, ideias, metadados, brief, revisão…
 *  - code: cenas por código e motion graphics
 *  - ai: as duas
 */
export interface ExecutorBypass { binding: HarnessBinding; scope: 'text' | 'code' | 'ai'; exclusive: boolean; enabled: boolean }
export type StockSource = 'pexels' | 'pixabay' | 'wikipedia' | 'youtube' | 'nasa' | 'archive' | 'openverse' | 'smithsonian' | 'unsplash';
/** Banco de imagens/vídeos: busca por termos da cena e baixa os arquivos (com crédito/licença). */
export interface StockBinding { type: 'stock'; sources: StockSource[]; media: 'image' | 'video' | 'both' }
export interface ComfyBinding {
  type: 'comfyui';
  server: string;            // id do servidor em settings.comfyServers
  workflow: string;          // arquivo em workflows/ (formato API)
  refAudio?: string;         // áudio local de referência (clonagem de voz) -> {{ref_audio}}
  mapping?: Record<string, string>; // "nodeId.inputs.campo" -> variável
  outputNode?: string;
  /** LoRAs ADICIONAIS de estilo (MiniMax H3: realismo/cinema), escolhidas no seletor; as de velocidade já vêm no workflow */
  loras?: Array<{ file: string; strength: number }>;
  /** MiniMax H3: desfoca o fundo depois da geração pela profundidade (Depth Anything 3 + ffmpeg); ausente = desligado */
  depthBlur?: 'suave' | 'medio' | 'forte';
}
/** Wan2GP via API Python (shared.api). template = arquivo em workflows/ com {model_type, settings, output}. */
export interface Wan2gpBinding { type: 'wan2gp'; template: string; refAudio?: string }
export interface Wan2gpConfig { root: string; python: string; cliArgs: string[]; /** servidor web do Wan2GP (Showrunner); padrão http://127.0.0.1:7860 */ serverUrl?: string;
  /** versão do diretor do Showrunner gravada no wgp_config.json (qwen38_9b, qwen38_27b…); vazio = a do Wan2GP */ director?: string;
  /** perfil de memória (--profile) do servidor que o app abre para o Showrunner; padrão '5' (à prova de falhas); '' = o do Wan2GP */ serverProfile?: string;
  /** MiniMax H3: modelo + LoRA de aceleração (2/3/4/8 passos) por família — fl2va = imagem→vídeo/loop; ref2va = elenco/UGC */
  h3?: Partial<Record<'fl2va' | 'ref2va' | 'ltx23' | 'ltx25' | 'viggle_swap' | 'viggle_edit', { model?: string; lora?: string; steps?: number }>>;
  /** atenção das gerações de imagem e vídeo (override por pedido); padrão 'sol3' (Sol attention); 'auto' = a do Wan2GP */ attention?: string;
  /** modelos especiais escolhidos: troca de personagem/objeto (Viggle e semelhantes) e 2D → 3D (sólidos de imagens) */
  special?: Partial<Record<'swap' | 'swapImage' | 'swapEdit' | 'shape3d' | 'texture3d' | 'refine3d' | 'animate3d' | 'parts3d', string>> }
/** Perfis de memória do Wan2GP para o servidor do Showrunner (o 4.5 padrão mantém ~19 GB de modelos na RAM e falta memória com o diretor). */
export const WAN2GP_PROFILES: Array<[string, string]> = [['5', 'Perfil 5 — à prova de falhas (recomendado com o diretor)'], ['0', 'Perfil 0 — pouca RAM fixa'], ['', 'o configurado no Wan2GP'], ['4', 'Perfil 4 — modelos principais na RAM']];
/** Pós-processamento do Wan2GP no vídeo final (valores do próprio Wan2GP; vazio = desligado). */
export interface Wan2gpPost { spatial?: string; temporal?: string }
export const WAN2GP_UPSCALE: Array<[string, string]> = [['', 'sem upscale'], ['lanczos*2', 'Lanczos ×2 (rápido, simples)'], ['flashvsr*2', 'FlashVSR ×2 (IA, rápido)'], ['seedvr2*2', 'SeedVR2 ×2 (IA, melhor e mais lento)'], ['flashvsr*4', 'FlashVSR ×4']];
/** Versões do diretor (Deepy) do Showrunner do Wan2GP: a 9B Q4 cabe inteira numa GPU de 12 GB; a 27B fica em parte na RAM (bem mais lenta). */
export const SHOWRUNNER_DIRECTORS: Array<[string, string]> = [['', 'a configurada no Wan2GP'], ['qwen38_9b', 'Qwen3.8 9B (rápido, cabe em 12 GB)'], ['qwen38_27b', 'Qwen3.8 27B (melhor, lento em 12 GB)'],
  ['qwen35_9b', 'Qwen3.5 9B'], ['qwen35_4b', 'Qwen3.5 4B (mais leve)']];
export const WAN2GP_SMOOTH: Array<[string, string]> = [['', 'fps original'], ['rife*2', 'RIFE ×2 (dobra o fps, movimento mais fluido)'], ['fps48', '48 fps (RIFE ×2 + reamostragem)'], ['fps60', '60 fps (RIFE ×2)'], ['fps62', '62 fps (RIFE ×2 + reamostragem)']];
/** Fluidez com fps alvo (fps48/fps60/fps62): o número de quadros por segundo pedido; undefined nas outras. Função pura. */
export function smoothTargetFps(v: string | undefined): number | undefined { const m = /^fps(\d{2,3})$/.exec(v ?? ''); return m ? Number(m[1]) : undefined; }
export interface ApiBinding { type: 'api'; provider: string; model: string; voice?: string }
/**
 * Ferramentas internas. Novas:
 * - lyric-song: gera a canção (Yue 2) com a letra do roteiro e os tempos de cada verso (lyric video);
 * - lyric-words: grava os tempos da letra de cada cena (audio/words.json) para a cena por código;
 * - frame-thumbnail: thumbnail a partir de um quadro real do final.mp4 + texto do SEO.
 */
export type BuiltinTool = 'kit-film' | 'silence-trim' | 'subtitles' | 'assemble' | 'library-music' | 'whisper' | 'estimate-words' | 'clip-musical' | 'lyric-song' | 'lyric-words' | 'frame-thumbnail' | 'sfx-code' | 'music-code' | 'youtube-upload' | 'social-publish' | 'wan2gp-showrunner' | 'viggle-remake' | 'media-folder' | 'beat-montage' | 'folder-join' | 'library-refs' | 'long-to-shorts' | 'remix-storyboard-frames' | 'guru-motion' | 'h3-character-swap' | 'guru-motion-frames';
/** media-folder: imagem/clipe da pasta ou banco de mídia do usuário (bank = id do banco; vazio = todos, na ordem) */
export interface BuiltinBinding { type: 'builtin'; tool: BuiltinTool; bank?: string }
/** Pasta / banco de mídia (Provedores): imagens e clipes do usuário usados como provedor de imagem e de vídeo, sem repetir. */
export interface MediaBank {
  id: string; name: string; dir: string;
  /** o que o banco fornece (vazio = imagens e vídeos) */
  kinds?: Array<'image' | 'video'>;
  /** não repete o mesmo arquivo em vídeos diferentes (registro .filmforge-used.json na pasta) */
  noRepeatAcross?: boolean;
}
export interface ManualBinding { type: 'manual' }
/** Google Flow no navegador de uma conta de Automações (imagem: Nano Banana; vídeo: Veo). account vazio = primeira conta com login. */
export interface FlowBinding { type: 'flow'; account?: string; /** modelo de vídeo do Flow, ex.: 'veo3-lite' (Veo 3.1 Lite) */ model?: string; /** 'guru' = Guru Studio (HubGuru) no navegador da conta, em vez do Google Flow */ site?: 'guru'; /** Guru Studio: duração do clipe (5/10/15 s; padrão 10) */ seconds?: number; /** Guru Studio: usa só o modelo escolhido (não troca por outro se falhar) */ onlyModel?: boolean }
/** mistura de skills: sequencial (blocos, na ordem), intercaladas (alternância pela cota) ou mesclada (a mais adequada à cena, dentro das cotas) */
/** visualizador da música: showwaves do ffmpeg (line, p2p, cline, dot) ou desenhado pelo app (bars, mirror, circle, peaks, smooth, dots); none = sem */
export type WaveformStyle = 'line' | 'bar' | 'p2p' | 'cline' | 'dot' | 'bars' | 'mirror' | 'circle' | 'peaks' | 'smooth' | 'dots' | 'none';
export type SkillMixMode = 'blocks' | 'interleave' | 'best';
export type Binding = HarnessBinding | ComfyBinding | Wan2gpBinding | ApiBinding | StockBinding | BuiltinBinding | ManualBinding | FlowBinding;

export interface RouteStep {
  id: string;
  kind: StepKind;
  label: string;
  scope: 'project' | 'scene';
  dependsOn: string[];
  enabled: boolean;
  bindings: Binding[];                 // [primário, fallback1, fallback2...]
  params: Record<string, unknown>;
  retry: { max: number; backoffMs: number };
  timeoutSec: number;
  onlySceneKinds?: SceneKind[];        // filtro por tipo de cena
  onFail?: 'stop' | 'skip';            // padrão: stop
  optional?: boolean;                  // sem saída = ok
  gate?: 'none' | 'approve';
  concurrency?: number;
}

export interface Route {
  id: string;
  name: string;
  description: string;
  /** favorita do usuário (⭐) — calculado na listagem a partir de Settings.favoriteRoutes */
  favorite?: boolean;
  videoTypes: VideoTypeId[];
  steps: RouteStep[];
  /**
   * Reservas de harness: quando as tentativas de um harness acabam numa etapa e a cadeia dela não tem
   * outro harness, o motor tenta estes, em ordem; também vêm primeiro quando a etapa usa "auto".
   * Vazio = as reservas padrão das Configurações (Settings.harnessFallback) ou, sem elas, os harnesses
   * usados nas outras etapas da rota e, por último, os instalados (ordem do "auto").
   */
  harnessFallback?: HarnessId[];
  /**
   * Sem reserva: cada etapa usa só o primeiro executor da cadeia e, se falhar, a execução para com o erro
   * (não troca de provedor). Indefinido = segue Settings.noFallback.
   */
  noFallback?: boolean;
}

export type StepStatus = 'pending' | 'running' | 'done' | 'failed' | 'skipped' | 'stale';

export interface Scene {
  id: string;
  index: number;
  title: string;
  narration: string;
  visualIntent: string;
  durationSec?: number;
  kind: SceneKind;
  camera?: string;
  searchTerms?: string;                // termos para bancos de mídia (Pexels/Pixabay/Wikipedia)
  videoPrompt?: string;                // prompt escrito para o vídeo IA (MiniMax H3), quando a cena é um loop
  speaker?: string;                    // personagem que fala nesta cena (skills com várias vozes)
  /**
   * MiniMax H3 ref2v: planos do clipe escritos pelo harness no plano de cenas (tempo, enquadramento, câmera,
   * ação, quem fala, fala e identidade vocal). O app monta o prompt "Full-Reference Mode" a partir deles.
   */
  /** série em partes (quadrinho viral: 1–3) ou episódio (quadrinho em episódios) desta cena */
  part?: number;
  /** episódios: esta cena é a prévia (gancho de 2,5 s) do episódio */
  hook?: boolean;
  /** episódios: frase da recapitulação (pensamento da protagonista) na 1ª cena do episódio */
  recap?: string;
  shots?: Array<{ t?: number; framing?: string; camera?: string; action?: string; speaker?: string; line?: string; voice?: string; offscreen?: boolean; /** pensamento: voz interior, boca fechada */ thought?: boolean; transition?: string }>;
  /** a fala da cena é PENSAMENTO do personagem (voz interior, boca fechada; eco leve na montagem) */
  thought?: boolean;
  /** lutas épicas: tipo de luta da cena (dialogo, mao-livre, armas, gun-fu, poderes) → conjunto de LoRAs do MiniMax H3; finisher = golpe final */
  fight?: string;
  /** luta: LoRAs escolhidas pelo roteiro para a cena (ids do catálogo de lutas, até 4) */
  loras?: string[];
  finisher?: boolean;
  /** cenário da bíblia onde a cena acontece (a folha dele vira referência) */
  location?: string;
  /** objetos da bíblia que aparecem na cena (as folhas viram referência) */
  props?: string[];
  /** FIGURINO de cada personagem nesta cena (nome → roupa completa com cores, em inglês): muda quando a história muda; um retrato por figurino */
  wardrobe?: Record<string, string>;
  /** página/quadro de HQ ou storyboard que guia a composição (arquivo anexado) e qual painel */
  panel?: string;
  panelNote?: string;
  /** remix: false = cena dirigida pelo usuário, sem o plano do original (nem guia, nem storyboard) */
  useOriginal?: boolean;
  /** lugar, luz e paleta (inglês) — abre o [Shot 1] */
  setting?: string;
  /** som ambiente do clipe (inglês, sem fala) */
  soundscape?: string;
  /** trilha não diegética do clipe (inglês) ou "N/A" */
  music?: string;
  /** emoção da fala (a voz segue): neutro, alegre, triste, raiva, medo, surpresa, carinho, tenso, sussurro, empolgado… */
  emotion?: string;
  /** como dizer a fala (ritmo, intensidade, pausa) — vai junto com a emoção para a voz */
  delivery?: string;
  /** quadro inicial escolhido no storyboard (relativo ao projeto): vira a imagem da cena */
  firstFrame?: string;
  /**
   * Fechamento do movimento: `still` (padrão) usa a imagem da cena; `first_last` envia também o
   * último quadro (lastFrame) para workflows com {{last_frame}} (vídeo que termina numa imagem exata).
   */
  frameMode?: 'still' | 'first_last';
  /** último quadro (relativo ao projeto): o vídeo termina nele quando frameMode = first_last */
  lastFrame?: string;
  /**
   * Continuidade: id da cena anterior cujo quadro final vira o primeiro quadro desta cena.
   * Usa o lastFrame da anterior, senão o firstFrame, senão a imagem já gerada dela.
   */
  continuityFrom?: string;
  /** esboço em traço escolhido no storyboard (relativo ao projeto): referência de composição */
  sketch?: string;
  /** opções geradas para o storyboard (relativas ao projeto) */
  candidates?: { sketch?: string[]; frame?: string[] };
  userMedia?: string;                  // arquivo do usuário (assets/user) usado como visual desta cena
  /** trecho do vídeo do usuário a exibir: segundo inicial no arquivo (padrão 0) */
  clipStart?: number;
  /** corte do início feito no editor (cortar/dividir clip): segundos pulados no visual, na narração e nos efeitos da cena */
  trimStart?: number;
  /** recorte do vídeo do usuário (pixels da fonte) — ex.: cortar a barra de tarefas/OBS do rodapé */
  clipCrop?: { w: number; h: number; x?: number; y?: number };
  sfx?: string[];
  /** efeitos sonoros gerados por código: nome da biblioteca + instante (s) ou palavra da narração */
  sfxCues?: SfxCue[];
  overrides?: Record<string, Binding[]>; // stepId -> bindings
  /** regenerar com OUTRA skill: cópia da skill usada só nesta cena (o resto do projeto segue a skill dele) */
  skillOverride?: Skill;
  /** mistura de skills no modo mesclado: skill que o plano de cenas achou mais adequada para esta cena (nome ou id) */
  mixSkill?: string;
  /** regenerar com OUTROS plugins: ids usados só nesta cena ([] = sem plugins) */
  pluginsOverride?: string[];
  notes?: string;                      // instruções de ajuste (edição por prompt)
  variation?: number;                  // incrementa ao 'regenerar' para mudar seed/cache
  /** o revisor achou clone numa cena com corpo: os planos viraram close/médio-close (não repete a conversão) */
  bodyCloseUps?: boolean;
  manualDuration?: boolean;            // duração definida pelo usuário (ignora a do áudio)
  keepSpeech?: boolean;                // duração travada pelo app (remix): estica até o fim da fala; false = o usuário editou
  speechMax?: number;                  // remix: teto da cena na montagem (som de fundo do clipe parecia fala e a cena ia até o fim do clipe de 10 s)
  subtitle?: string;                   // texto da legenda (vazio = usa a narração)
  effects?: SceneEffects;              // efeitos aplicados na montagem e na prévia
  /** inversão (vídeo de trás para frente) e espelhamento da cena (valem no arquivo final) */
  transform?: { reverse?: boolean; mirror?: boolean };
  /** áudio da cena: mudo mantém a legenda e silencia a narração dela no render */
  audio?: { muted?: boolean };
  /** audioOverride por cena (catálogo pág. 35-37): qual contrato de áudio esta cena usa numa mistura.
   *  'principal' = herda da skill principal; 'musica'/'silencio' = sem voz (permite documentário + clipe). */
  audioOverride?: { contract?: 'principal' | 'narracao' | 'elenco' | 'musica' | 'silencio' };
  status: Record<string, StepStatus>;
  artifacts: Record<string, string[]>;
}

/**
 * Arquivo anexado pelo usuário. `use`: scene = a IA põe numa cena (imagem/vídeo); reference = só inspira roteiro e visual
 * (textos entram no prompt); music = trilha sonora; character = foto do personagem (retrato do elenco no MiniMax H3).
 */
export type AttachmentKind = 'image' | 'video' | 'audio' | 'text' | 'other';
export interface Attachment {
  file: string;                        // caminho relativo a assets/user (com subpastas de uma pasta anexada)
  kind: AttachmentKind;
  use: 'scene' | 'reference' | 'music' | 'character';
  character?: string;                  // use = character: nome do personagem
  note?: string;                       // o que é / como usar (vai no prompt)
}

export type FxFilter = 'none' | 'bw' | 'sepia' | 'vivid' | 'warm' | 'cool' | 'blur' | 'cinematic' | 'teal_orange' | 'vintage' | 'noir' | 'matte' | 'dramatic' | 'technicolor' | 'technicolor_faded';
export type FxVignette = 'none' | 'soft' | 'strong';
/** Movimento de câmera na cena: zoom, panorâmicas e zoom com deslocamento. */
export type FxMove = 'none' | 'in' | 'out' | 'pan_left' | 'pan_right' | 'pan_up' | 'pan_down' | 'in_left' | 'in_right' | 'shake' | 'pulse' | 'drift';
/** Textura sobre a cena: chuviscado de TV, VHS, poeira/flicker, filme antigo, tela CRT (linhas), glitch, papel. */
export type FxTexture = 'none' | 'static' | 'vhs' | 'dust' | 'old_film' | 'crt' | 'glitch' | 'paper' | 'film_scratches';
/** Transições do ffmpeg xfade (da cena para a próxima). */
export type FxTransition = 'none' | 'fade' | 'fadeblack' | 'fadewhite' | 'dissolve' | 'wipeleft' | 'wiperight' | 'slideleft' | 'slideup' | 'circleopen' | 'circleclose' | 'radial' | 'pixelize' | 'zoomin' | 'hblur';
/** Clip de venda de produto dentro do vídeo: arquivo (copiado para o projeto), posição e o link/chamada do produto. */
export interface ProductClip {
  file: string;
  /** 'start' | 'middle' | 'end' ou o segundo do vídeo (vai para a fronteira de cena mais próxima) */
  position: 'start' | 'middle' | 'end' | number;
  name?: string; link?: string; cta?: string;
  /** volume do áudio do clip antes da masterização (1 = original) */
  volume?: number;
}
/** Ritmo de edição medido no vídeo de referência (cortes por detecção de cena, fades por quadros pretos). */
export interface RefEditRhythm { cuts: number; shotSec: number; cutsPerMin: number; fades: number; transition: FxTransition; /** instantes dos cortes (s) */ times?: number[]; /** duração de cada plano, na ordem (s) */ shots?: number[] }
export interface SceneEffects {
  filter?: FxFilter;
  zoom?: FxMove;                       // Ken Burns e panorâmicas
  fadeIn?: boolean; fadeOut?: boolean;
  vignette?: FxVignette;               // escurece as bordas da cena
  transition?: FxTransition;           // transição desta cena para a PRÓXIMA
  transitionSec?: number;              // duração da transição (0,2–2 s)
  texture?: FxTexture;                 // textura por cima (chuviscado, VHS, poeira…)
}
/** Efeito sonoro numa cena: `at` em segundos desde o início da cena, ou `word` = toca quando a palavra é falada. */
/** Termos de busca vindos da IA (texto ou lista) → texto. */
export const termsText = (v: unknown): string => (Array.isArray(v) ? v.map(String).join(' ') : typeof v === 'string' ? v : '').replace(/\s+/g, ' ').trim();

export interface SfxCue { name: string; at?: number; word?: string; gain?: number }

/** Acabamento do vídeo final inteiro (aplicado depois da montagem). */
export interface FinalEffects { filter?: FxFilter; vignette?: FxVignette; grain?: boolean; letterbox?: boolean }
/**
 * Trecho de efeito na timeline (estilo CapCut): filtro ou vinheta de `start` a `end`
 * segundos do vídeo, independente das cenas. `toEnd` = vai até o fim do vídeo.
 */
export interface FxSegment { id: string; kind: 'filter' | 'vignette'; value: string; start: number; end: number; toEnd?: boolean; /** camada (0 = base); camadas de cima empilham por cima */ layer?: number }
/**
 * Tipo da legenda: classic (contorno), box (tarja escura), bold (caixa alta, palavra falada em destaque, estilo shorts),
 * karaoke (a cor preenche cada palavra no tempo da fala), word (uma palavra por vez, grande, com pop), neon (brilho
 * colorido), minimal (pequena, só sombra). Ausente = classic ou box conforme `box`.
 */
export type SubtitleKind = 'classic' | 'box' | 'bold' | 'karaoke' | 'word' | 'neon' | 'minimal' | 'highlight' | 'reveal' | 'typewriter' | 'comic' | 'slide';
/** Marca d'água do vídeo final: texto e/ou imagem, num canto ou no centro, com opacidade e tamanho. */
export interface Watermark { enabled: boolean; text?: string; image?: string; position: 'tl' | 'tr' | 'bl' | 'br' | 'center'; opacity: number; /** % da altura do vídeo (texto) ou da largura (imagem) */ size: number }
/** Divulgação contínua (diretrizes 11/2026): sem ela, job com publicação não agenda. */
export interface Disclosure { label: string; position_sec: number; visible_whole: boolean; platform_tool: boolean; ai_label: boolean; music_genai: boolean }
/** Perfil exato do gerador (catálogo XLIV): um gerador, um guia de família, um prompt. */
export interface GeneratorProfile {
  provider: string; model_id: string; family_guide: '01' | '02' | '03' | '04';
  task_mode: 't2v' | 'i2v' | 'r2v' | 'first_last' | 'edit';
  duration_sec: number; resolution: '720p' | '1080p' | '4K'; aspect: Aspect;
  refs: Array<{ type: 'image' | 'video' | 'audio'; role: string; slot: number }>;
  audio: 'native' | 'guided' | 'post'; negative_field: boolean; prompt_rewrite: boolean;
  evidence: 'provider' | 'host' | 'marketplace' | 'unknown';
}
/** Contrato de prompt por formato (catálogo XXXI–XXXIII): campos obrigatórios antes de gastar crédito. */
export type PromptFormat = 'microdrama' | 'dramatizado' | 'dossie' | 'trailer' | 'ugc' | 'musica' | 'inserto';
export interface SubtitleStyle { burn: boolean; position: 'bottom' | 'middle' | 'top' | 'instagram'; size: number; color: string; box: boolean; kind?: SubtitleKind; /** cor de destaque (bold/karaoke/neon) */ accent?: string; /** família da fonte (vazio = a padrão do tipo de legenda) */ font?: string }
/** Fontes que uma skill mista pode mesclar: motion graphics/código, bancos de mídia e vídeo/imagem por IA (MiniMax etc.). */
export type MixSource = 'motion' | 'stock' | 'ai';

/** Agente: orquestrador (escreve o brief e coordena) ou obreiro (executa as etapas que assume). */
export interface Agent {
  id: string; name: string; role: 'orchestrator' | 'worker'; description: string; instructions: string;
  harness?: HarnessId | 'auto'; model?: string; effort?: ReasoningEffort;
  handles?: string[];                  // obreiro: tipos (kind) ou ids de etapa que assume
  skills?: string[];                   // skills para as quais é sugerido
  /** skills em que o agente entra SOZINHO na equipe do projeto (sem escolher na tela) */
  autoSkills?: string[];
  /** ícone (emoji) mostrado nos cartões da equipe */
  icon?: string;
  /** nome próprio do agente (persona), ex.: "Marina" — aparece nos cartões e no Novo projeto */
  persona?: string;
  builtin?: boolean;
}

/** Skill: instruções do usuário para cada atividade da rota. Chaves de `steps`: id da etapa ou tipo (kind). */
export interface Skill {
  id: string; name: string; description: string; global: string; steps: Record<string, string>; builtin?: boolean;
  /** favorita do usuário (⭐) — calculado na listagem a partir de Settings.favoriteSkills */
  favorite?: boolean;
  /** Tipo de vídeo = skill: aparência, rota sugerida e padrões do projeto. */
  appearance?: VideoTypeId; routeId?: string; aspect?: Aspect; durationSec?: number; language?: string;
  presentation?: 'generated' | 'mixed'; mediaSources?: StockSource[];
  /** Texto mostrado ao escolher a skill: como será o vídeo de saída. */
  outputStyle?: string;
  /** Apresentação mista: o que a skill mescla. */
  mixSources?: MixSource[];
  /** Vídeo, GIF ou imagem de exemplo (dentro do workspace). */
  previewMedia?: string;
  /** template de thumbnail padrão dos projetos criados com a skill (id) */
  thumbnailTemplate?: string;
  /** kit importado (zip/pasta/plugin) de onde vieram regras e bibliotecas: workspace/library/kits/<kitId> — copiado para cada projeto */
  kitId?: string;
  /** Sem cenas nem narração: o prompt vai direto ao harness (rota vídeo livre). */
  freeform?: boolean;
  /** Videoclipe: sem fala/narração; o plano visual são cortes de 3–5 s sobre a música (pasta do usuário ou banco). */
  musicVideo?: boolean;
  /** Cenas por código em Three.js com a biblioteca local "cartoon3d" (personagens 2D em mundo 3D, contorno a tinta). */
  codeKit?: 'cartoon3d';
  /** link na ideia: o app abre a página num navegador invisível, lê o conteúdo e grava a rolagem (anexos em web/) antes da rota */
  linkCapture?: boolean;
  /**
   * Como o roteiro termina: loop (emenda no início — shorts), next (resumo + gancho
   * para o próximo vídeo), conclusion (conclusão + chamada curta). Vazio = conclusion.
   */
  scriptEnding?: ScriptEnding;
  /** gera o storyboard do plano de cenas em toda produção: out/storyboard.html + out/storyboard.png na pasta do projeto */
  storyboard?: boolean;
  /** Diálogo com várias vozes: cada cena tem um `speaker` e o projeto define o elenco (voz por personagem). */
  multiVoice?: boolean;
  /** imagens de referência da skill (identidade/estilo; biblioteca skill-refs): vão junto aos geradores que aceitam referências */
  refImages?: string[];
  /** padrões dos projetos novos: nome do personagem na tela quando ele aparece pela 1ª vez; efeitos sonoros nos momentos dramáticos */
  nameCards?: boolean; dramaSfx?: boolean;
  /** padrões de remix da skill: folhas de rosto (close + 3/4), modo, semelhança e corte da referência na duração do projeto (no corte de cena mais próximo) */
  faceSheets?: boolean; remixMode?: 'same' | 'new-lines' | 'new-story'; remixSimilarity?: number; trimRefToDuration?: boolean;
  /** Prefixo fixo de TODO prompt visual (imagem e vídeo) dos projetos desta skill — estética, filme, som. */
  promptPrefix?: string;
  /** Critérios da etapa de revisão (review) para esta skill. */
  reviewCriteria?: string;
  /** plugins (formato Claude) que toda produção com esta skill usa — ex.: skill importada de um SKILL.md */
  plugins?: string[];
  /** DNA estruturado do formato (skills de canal clonado): números que a produção aplica */
  formatDna?: FormatDna;
}
export type ScriptEnding = 'loop' | 'next' | 'conclusion';

/** Personagem do elenco e a voz que o representa (voz de referência do OmniVoice ou voz da API). */
export interface CastMember { speaker: string; refAudio?: string; voice?: string; description?: string }

/**
 * Perfil de executores: separa a ROTA (o que fazer) de QUEM executa. Cada categoria
 * troca o executor principal das etapas daquele tipo; os executores da rota ficam
 * como fallback. Categoria vazia = mantém o que a rota define.
 */
export type ExecutorCategory = 'text' | 'code' | 'image' | 'video' | 'voice' | 'music';
export interface ExecutorProfile {
  id: string; name: string; description?: string; builtin?: boolean;
  /** "chain" = cadeia completa; o 1º é o principal. */
  chains: Partial<Record<ExecutorCategory, Binding[]>>;
}
/** Tipo de vídeo personalizado = rota + skill (+ aparência, apresentação e fontes de mídia). */
export interface CustomVideoType {
  id: string; name: string; description?: string; routeId: string; skillId: string;
  appearance: VideoTypeId; presentation: 'generated' | 'mixed'; mediaSources: StockSource[];
  aspect?: Aspect; durationSec?: number; language?: string; builtin?: boolean;
}
export interface ProductionRun { startedAt: string; endedAt: string; ms: number; ok: boolean }

/**
 * Dobra de nicho: transplante de uma estrutura de vídeo comprovada para outro nicho.
 * Entidade persistente (workspace/library/folds), ligada a um canal (channelKey), a uma
 * skill/rota e aos projetos que a usaram — para permitir escolher, comparar e aposentar.
 */
export type FoldStatus = 'idea' | 'testing' | 'scaling' | 'retired';
export interface NicheFold {
  id: string;
  /** título da dobra (usado como `name` na biblioteca) */
  name: string;
  /** canal dono da dobra (slug do nome da marca) */
  channel: string;
  channelName?: string;
  /** canal de origem do formato clonado */
  sourceChannel?: string;
  sourceUrl?: string;
  /** o que muda no assunto mantendo o formato */
  angle: string;
  why?: string;
  audience?: string;
  exampleTitles?: string[];
  language?: string;
  aspect?: Aspect;
  skillId?: string;
  routeId?: string;
  /** dobra ativa do canal (uma por canal) */
  chosen?: boolean;
  status: FoldStatus;
  /** modelagem do formato clonado (o que replicar): estilo do texto, visual, áudio e trilha */
  model?: { format?: string; text?: string; visual?: string; audio?: string; soundtrack?: string };
  /** outros subnichos sugeridos para explorar (além desta dobra) — evita a cópia do canal de origem */
  subniches?: string[];
  createdAt: string;
  updatedAt?: string;
  notes?: string;
  /** agregado calculado na leitura (não é fonte de verdade) */
  metrics?: { projects: number; lastUsedAt?: string; renders?: number };
}


/**
 * Plugin no formato do Claude Code: pasta com `.claude-plugin/plugin.json` e,
 * opcionalmente, skills/, commands/, agents/, hooks/, .mcp.json.
 */
export interface PluginInfo {
  id: string;
  name: string;
  description?: string;
  version?: string;
  dir: string;
  source?: string;                     // pasta de origem ou URL do GitHub
  /** LLM indicada pelo plugin (plugin.json → filmforge.recommendedExecutor) para certas etapas */
  recommended?: { label?: string; kinds: string[]; bindings: Binding[] };
  /** adaptação ao FilmForge (filmforge-adapt.json): o que entra em cada etapa */
  adaptation?: { summary: string; by: string; createdAt: string; steps: Record<string, string[]>; ignore: string[] };
  installedAt?: string;
  skills?: string[];
  commands?: string[];
  agents?: string[];
  mcp?: string[];
  hasHooks?: boolean;
  /** skills, comandos e agentes com a descrição do front-matter (para a interface); skills trazem os arquivos de apoio */
  items?: Array<{ kind: 'skill' | 'command' | 'agent'; name: string; description?: string; files?: string[]; image?: string }>;
  /** imagem que representa o plugin (galeria, estilo ou skill; senão uma capa gerada pelo app) */
  cover?: string;
  displayName?: string; author?: string; license?: string; keywords?: string[];
  /** imagens de exemplo (pasta _gallery, vindas do repositório) e trecho do README */
  gallery?: string[]; readme?: string; examples?: string[];
  /** dependências de runtime declaradas pelas skills (só para o render próprio delas; o FilmForge não precisa) */
  requires?: string[];
  /** repositório de recursos convertido para o formato Claude (ex.: coleção de prompts de estilo) */
  adapted?: boolean;
  homepage?: string;
  /** estilos visuais que o plugin oferece (um por skill), com capa e trilha sugerida */
  styles?: PluginStyle[];
  /** recursos que o FilmForge usa diretamente (ex.: mgaudio = música e efeitos por código) */
  resources?: Array<{ id: string; label: string; path: string; ready?: boolean }>;
  /** motor de animação próprio do plugin (kit): o FilmForge renderiza as cenas com ele */
  kit?: { kind: 'player' | 'piece' | 'pages' | 'node-film'; styles: string[]; examples: number; needsLibrary?: boolean; repo?: string };
  /** prévia de 2–3 s renderizada pelo motor do plugin (_gallery/preview.mp4) */
  preview?: string;
}

/**
 * Adaptação de um plugin do Claude ao FilmForge (gravada em <plugin>/filmforge-adapt.json):
 * cada skill/comando/agente/arquivo entra SÓ nas etapas em que serve, com a tradução do formato
 * de saída para o arquivo que a etapa grava e a lista do que não roda aqui.
 */
export interface PluginAdaptation {
  version: 1;
  createdAt: string;
  /** quem adaptou: "heurística" ou "harness/modelo" */
  by: string;
  summary: string;
  /** regra curta que vale em todas as etapas em que o plugin entra */
  global?: string;
  /** id = "skill:<nome>", "command:<nome>", "agent:<nome>" ou "file:<caminho relativo à raiz do plugin>" */
  items: Array<{ id: string; steps: string[]; note?: string }>;
  /** etapa → como transformar a saída do plugin no arquivo que a etapa grava */
  outputs?: Record<string, string>;
  /** o que não roda no FilmForge (scripts, MCP, hooks, perguntas ao usuário…) */
  ignore: string[];
  recommended?: { label?: string; kinds: string[]; bindings: Binding[] };
}
export interface PluginStyle {
  id: string; name: string; film?: string; summary?: string; skill: string;
  cover?: string; video?: string; videoUrl?: string;
  /** receita do mgaudio sugerida para a trilha deste estilo e paleta de efeitos */
  music?: string; sfx?: string;
}

/** Parâmetros efetivos usados na execução (gravados no projeto). */
export interface RunParams {
  routeId?: string;
  routeName?: string;
  skillId?: string;
  quality?: string;
  aspect?: string;
  targetDurationSec?: number;
  language?: string;
  sceneConcurrency?: number;
  maxProductionMin?: number;
  /** executores por etapa, como estavam na hora */
  steps?: Array<{ id: string; kind: string; scope: string; binding: string }>;
  /** plugins ativos nesta execução */
  plugins?: string[];
  /** bypass de executor ativo nesta execução */
  executorBypass?: ExecutorBypass;
}

/** Estado visual/sonoro de uma faixa do editor. `hidden` não chega ao ffmpeg; `muted` chega. */
export interface TrackState { muted?: boolean; hidden?: boolean; locked?: boolean }

export interface Project {
  id: string;
  name: string;
  idea: string;
  videoType: VideoTypeId;
  aspect: Aspect;
  targetDurationSec: number;
  language: string;
  routeId: string;
  route?: Route;                       // cópia congelada
  quality: 'standard' | 'depth' | 'polished' | 'verified' | 'ultra';
  memories: string[];
  scenes: Scene[];
  createdAt: string;
  /** última gravação (o banco usa para o índice e a sincronia; projetos antigos não têm) */
  updatedAt?: string;
  typeId?: string;                     // (legado) tipo de vídeo personalizado usado
  skillId?: string;                    // skill escolhida (= tipo de vídeo)
  scriptStyle?: string;                // estilo de roteiro (opcional, definido pelo usuário)
  videoStyle?: string;                 // estilo de vídeo (opcional, definido pelo usuário)
  visualStyle?: string;                // estilo visual escolhido (realista, niji-realista, anime, cartoon, 3d): entra no começo do videoStyle
  /** estilo de ÉPOCA (texto + LoRAs de imagem e vídeo): id de period-style.ts, 'none' ou ausente/'auto' (detecta pela história) */
  period?: string;
  /** cenários cuja IMAGEM gera partículas/pontos de luz no MiniMax H3 (detectado pela revisão visual): vão só por texto */
  h3NoImageLocations?: string[];
  musicStyle?: string;
  musicMode?: 'instrumental' | 'song';
  /** trilha sonora sintetizada por código (sem IA, offline, na duração exata do vídeo) em qualquer rota */
  codeMusic?: boolean;
  /** false = nada na GPU local: motores ComfyUI/Wan2GP locais ficam de fora, as correções dos quadros vão pelo Nano Banana (Guru) e o Whisper roda na CPU */
  localGpu?: boolean;
  /** com localGpu false: ids das etapas que podem usar a GPU local mesmo assim (ex.: ["video"] = anima no Wan2GP) */
  localGpuSteps?: string[];
  /** sem trilha sonora: a etapa de música da rota é retirada (remix com trilha opcional) */
  musicOff?: boolean;
  /** cenas de AÇÃO (skill de lutas) no pi-H3 DWD 4 passos (FL2VA, parte de um 1º quadro gerado pelo Qwen Image 2.1) no lugar do Singularity V3 × 10Eros:
   *  ~2× mais rápido e efeitos mais nítidos, mas o rosto pode variar em close (sem lista de referências) */
  fightPiH3?: boolean;
  /** dramas (não quadrinho): o nome do personagem aparece na tela na primeira cena em que ele fala, como nos microdramas */
  nameCards?: boolean;
  /** efeitos sonoros por código só nos momentos dramáticos (revelação, tapa, ameaça, gancho final) */
  dramaSfx?: boolean;
  /** folha de personagem em 2 imagens: close do ROSTO (o mesmo em todas as roupas) + corpo 3/4 de frente e 3/4 de costas com o rosto borrado */
  faceSheets?: boolean;
  /** arquivos do usuário (imagens, vídeos, áudios, textos) copiados para assets/user e usados no prompt e na produção */
  attachments?: Attachment[];
  /** estado das faixas no editor: mudo (render) e oculto (só visualização); trava é só da UI */
  tracks?: { video?: TrackState; narration?: TrackState; music?: TrackState; sfx?: TrackState; subs?: TrackState; fx?: TrackState };
  waveform?: WaveformStyle; // waveform/espectro sobreposto no clipe
  /** cor do visualizador (#rrggbb; padrão ciano) */
  waveformColor?: string;
  /** coletânea musical: duração total mínima e máxima (minutos) e duração de cada faixa (s) */
  musicMinMin?: number;
  musicMaxMin?: number;
  musicTrackSec?: number;
  refScript?: { file: string; textFile?: string; transcribed?: boolean; note?: string;  // roteiro de referência (texto ou transcrição)
    /** true = é O roteiro do vídeo (a etapa de roteiro usa o texto como está); false/ausente = só modelo de estilo */
    useAsScript?: boolean };
  refVideo?: { file: string; frames: string[]; durationSec?: number; note?: string; edit?: RefEditRhythm }; // vídeo de referência + quadros-chave + ritmo de edição
  maxProductionMin?: number;           // tempo máximo de UMA execução (0/vazio = sem limite)
  sceneConcurrency?: number;           // cenas processadas ao mesmo tempo (pipeline por cena)
  /** narração + transcrição de todas as cenas antes dos clipes (ausente = padrão das Configurações, ligado) */
  audioFirst?: boolean;
  /** imagens (quadros) de todas as cenas antes dos vídeos — a GPU não alterna modelos a cada cena. Padrão: ligado */
  imagesFirst?: boolean;
  /** duração média desejada de cada cena no plano de cenas (s); vence o padrão da skill/rota */
  sceneSec?: number;
  /** bypass de executor: força um harness/modelo nas etapas de IA deste projeto, sem mexer na rota (liga/desliga) */
  executorBypass?: ExecutorBypass;
  /** legendas da fala: 'off' = não gera; 'srt' = só o arquivo .srt; 'burn' = gravadas no vídeo (ausente = projetos antigos: .srt + subtitleStyle.burn) */
  subtitles?: 'off' | 'srt' | 'burn';
  /** vídeo livre: '2d' = Canvas 2D (+ bibliotecas dos plugins); '3d' = cena Three.js (vem com o app). Ausente = 2D, ou 3D se a ideia pede "3D"/"Three.js" */
  freeEngine?: '2d' | '3d';
  agents?: { orchestrator?: Agent; workers: Agent[] };
  /** plugins (formato Claude) aplicados ao prompt das etapas */
  plugins?: string[];
  /** estilo escolhido em cada plugin que oferece estilos (pluginId → styleId) */
  pluginStyles?: Record<string, string>;
  /** conta (Automações) cuja sessão do Antigravity este projeto usa; vazio = a conta padrão de Automações */
  agyAccount?: string;
  /** conta (Automações) do Google Flow deste projeto; vazio = a da etapa da rota ou a primeira com login */
  flowAccount?: string;
  /** canal (aba Canais) de destino deste vídeo; vazio = pergunta na hora de publicar */
  channelId?: string;
  /** VÁRIAS redes: canais/perfis onde o vídeo é publicado (YouTube, TikTok, Instagram, Facebook, Kwai) — os perfis ligados entram junto */
  publishTargets?: string[];
  /** clip de venda de produto inserido no vídeo final (início, meio, fim ou segundo) + link na descrição */
  productClip?: ProductClip;
  /** música do projeto vinda de uma PASTA = coletânea (faixas em ordem, transições suaves); o arquivo montado é o anexo "trilha sonora" */
  /** avatar reativo: pose → arquivo em assets/user (avatar/avatar_<pose>.png) */
  avatarPoses?: Record<string, string>;
  /** cortes de live: quantos clipes distintos a execução entrega (1–10; out/cortes/corte-NN.mp4) */
  clipCount?: number;
  /** trecho da música escolhido (início/fim em s): o vídeo herda a duração do trecho */
  musicSegment?: { start: number; end: number; bpm?: number };
  /** beat grid da trilha (catálogo Parte LVII): BPM e cortes no beat */
  beatSync?: { bpm: number; cuts: number; onBeat: number };
  musicCompilation?: { dir: string; total: number; tracks: Array<{ title: string; file: string; start: number; seconds: number }> };
  /** storyboard depois do plano de cenas (opcionalmente com aprovação do usuário) */
  storyboard?: StoryboardOptions;
  /** personagens da biblioteca usados neste projeto (cópia congelada) */
  characters?: ProjectCharacter[];
  /** várias skills com percentual de tempo; as cópias das secundárias ficam em skillMixSkills */
  skillMix?: { items: SkillMixItem[]; mode: SkillMixMode; warnings?: string[] };
  skillMixSkills?: Skill[];
  /** episódio de uma série (Biblioteca → Histórias) */
  /** ➕ Parte N: o projeto anterior (o elenco dele vem junto; personagens novos podem entrar se a parte nova pedir) */
  continuationOf?: { id: string; name: string; part: number };
  /** ➕ Parte N: false = sem o resumo de 10–20 s da parte anterior no começo (padrão: com resumo) */
  recap?: boolean;
  /** trilha reativa: volume da trilha acompanha a intensidade das cenas (padrão: ligado em histórias) */
  reactiveScore?: boolean;
  series?: { storyId: string; title: string; episode: number; total: number; previously?: string; cliffhanger?: string; arc?: string;
    /** série de microdrama: fórmula escolhida (microdrama-series.ts), episódio anterior e o último quadro dele (abre a cena 1) */
    formula?: string; prevProjectId?: string; openingFrame?: string };
  /** estilo visual extraído de uma imagem de referência */
  styleRef?: StyleRef;
  /** fala gerada pelo próprio vídeo do MiniMax H3 (voz, emoção e lábios no vídeo; a narração por TTS fica de reserva) */
  h3Speech?: boolean;
  /** como o H3 faz a fala: 'dub' (padrão) = a narração TTS (voz clonada) vira o <Audio 1> e o H3 dubla os lábios;
   *  'clone' = o H3 gera a voz a partir da voz de referência (a cena dura o tempo estimado da fala) */
  h3SpeechMode?: 'dub' | 'clone' | 'internal';
  /** paleta escolhida no Novo projeto (vence a do canal e a do formato) */
  palette?: { video?: PaletteSpec; thumbnail?: PaletteSpec };
  /** voz da narração escolhida NESTE projeto (vence a da rota): arquivo da pasta voices (OmniVoice/Wan2GP) e/ou voz de API */
  narrationVoice?: { refAudio?: string; apiVoice?: string };
  subtitleStyle?: SubtitleStyle;
  /** filtro/vinheta/grão/letterbox do vídeo final inteiro */
  finalEffects?: FinalEffects;
  /** marca d'água opcional (texto/imagem) gravada no vídeo final */
  watermark?: Watermark;
  /** divulgação contínua obrigatória para publicação (11/2026) */
  disclosure?: Disclosure;
  /** perfil exato do gerador de vídeo (filtro por gerador, catálogo XLIV) */
  generator_profile?: GeneratorProfile;
  /** formato do contrato de prompt validado antes de gerar */
  prompt_format?: PromptFormat;
  /** pós-processamento do vídeo final pelo Wan2GP: upscale (flashvsr*2, seedvr2*2, lanczos*2) e fluidez (rife*2) */
  wan2gpPost?: Wan2gpPost;
  /** acabamento de cinema (cinema.ts): cor, fotografia no prompt, cartela de título, duração máxima do plano; vazio = padrão (histórias com elenco) */
  cinema?: { on?: boolean; grade?: 'cinema' | 'noir' | 'warm' | 'cold' | 'none'; look?: boolean; titleCard?: boolean; maxShotSec?: number; grain?: boolean; sharpen?: boolean };
  /** trechos de filtro e vinheta na timeline (arrastáveis) */
  fxSegments?: FxSegment[];
  /** volume da trilha (0 = mudo, 1 = 100%); vazio = o da rota */
  musicVolume?: number;
  /** volume dos efeitos sonoros (0–1,5); vazio = 0,15 (15%) */
  sfxVolume?: number;
  /** volume da narração (0–2); vazio = 1 (100%) */
  narrationVolume?: number;
  /** elenco (skills com várias vozes): personagem → voz */
  cast?: CastMember[];
  /** perfil de executores aplicado na criação (id) */
  executorProfile?: string;
  /** rodadas de correção automática já feitas pela qualidade "ultra" */
  autoFixRounds?: number;
  skill?: Skill;                       // cópia congelada da skill
  presentation?: 'generated' | 'mixed';
  mediaSources?: StockSource[];
  thumbnailTemplate?: string;          // id do template de thumbnail
  /** thumbnail de referência (imagem do usuário ou thumbnail de um link de vídeo): copiada para o projeto; vence o template */
  thumbRef?: { file: string; source?: string; palette?: string[]; note?: string };
  /** thumbnail desenhada no estúdio do editor (vence o design do template) */
  thumbDesign?: import('./thumbdesign').ThumbDesign;
  production?: { totalMs: number; runs: ProductionRun[] };
  /** variação criada a partir de outro projeto (Derivar) */
  derivedFrom?: { id: string; name: string; keep: 'idea' | 'script'; at: string };
  /** dobra de nicho usada por este projeto (id em library/folds) + cópia congelada */
  foldId?: string;
  fold?: { id: string; name: string; channel: string; angle?: string };
  /** estrutura de título de um canal/vídeo de referência (sugestões de título) + o título escolhido */
  titleModel?: { source: string; pattern: string; chosen?: string; thumbText?: string };
  /** Parâmetros efetivos da última execução (rota, qualidade, concorrência, executores…). */
  params?: RunParams;
  /** remix: o que muda em relação ao vídeo de referência (a forma — planos, durações, cortes, enquadramentos — sempre fica) */
  remixMode?: 'same' | 'new-lines' | 'new-story';
  /** remix: semelhança com o original, 0–100 % (100 = o mais próximo; 0 = o mais criativo). Padrão 85. */
  /** remix: duração escolhida (s); os planos do original encolhem/crescem na mesma proporção (sem = a do original) */
  remixDurationSec?: number;
  remixSimilarity?: number;
  /** Clonar vídeo: motor escolhido no projeto (Viggle 2 = clona quadro a quadro; MiniMax H3 = recria com o vídeo como referência) */
  cloneEngine?: 'viggle' | 'h3' | 'h3swap' | 'guru' | 'guruh3' | 'h3wan' | 'h3trechos' | 'h3pika' | 'h3cont';
  /** Log das execuções (mais recente no fim), para consultar depois de reiniciar o app. */
  log?: string[];
  firstFrame?: string;                 // caminho do primeiro frame (jpg)
}

export interface HarnessConfig {
  command: string;                     // CLI ou Base URL (http://…)
  args: string[];                      // tokens: {prompt} {model} {effort}
  promptVia: 'arg' | 'stdin';
  defaultModel?: string;
  /** Esforço padrão do provedor; o binding da etapa pode sobrescrever. */
  effort?: ReasoningEffort;
  models: string[];
  /** API HTTP: `ollama` (/api/chat) ou `openai` (/v1/chat/completions — llama.cpp, LM Studio). */
  protocol?: 'ollama' | 'openai';
  /** API HTTP OpenAI-compatível na nuvem: enviada como "Authorization: Bearer". Vazia nos servidores locais. */
  apiKey?: string;
  /** CLIs: variáveis de ambiente do processo (ex.: DSH_PERMISSION_MODE do DeepSeek Harness). */
  env?: Record<string, string>;
  /**
   * llama.cpp gerenciado pelo app: sobe o llama-server com o modelo da etapa e fecha quando a etapa acaba (VRAM livre
   * para imagem/vídeo). Caminhos relativos a partir da pasta-base (a que contém a pasta de projetos).
   */
  serve?: { exe: string; models: Record<string, { model: string; mmproj?: string; ctx?: number; args?: string[]; sampling?: Record<string, number> }>; idleSec?: number; base?: string; args?: string[] };
  /** preenchido pelo app ao resolver o harness (não salvo): ffmpeg para converter imagens (webp → png) para o modelo local */
  ffmpegPath?: string;
  /** Ferramentas locais (arquivos, internet, busca, REST, shell) nos harnesses HTTP. */
  tools?: boolean;
  /** Ollama: janela de contexto (tokens). Vazio: ajustada ao tamanho do pedido (24k–48k). */
  numCtx?: number;
  /** Ollama: deixa o modelo "pensar" antes de responder (qwen3, gemma, deepseek-r1). Padrão: desligado. */
  think?: boolean;
  /**
   * Harnesses locais (Ollama, LM Studio, llama.cpp): modo estrito — regras da skill, dos plugins e da API da biblioteca
   * no prompt de sistema (tags XML, ordens imperativas) e decodificação guiada por JSON schema nas etapas que gravam
   * JSON. Padrão: ligado (false desliga).
   */
  strict?: boolean;
  note?: string;
}
export interface ComfyServer { id: string; url: string; token?: string; freeAfter?: boolean }
export type ApiCategory = 'text' | 'voice' | 'image' | 'video' | 'music';
/**
 * kind: openai = compatível com OpenAI; gemini = Google (imagem/texto);
 * seedance = BytePlus ModelArk (vídeo, não verificado); snapgen = Snapgen.AI
 * (imagem/vídeo via x-api-key, com saldo em /uapi/v1/account);
 * fish = Fish Audio (voz: POST /v1/tts, header `model`, `reference_id` = id da voz).
 */
export interface ProviderConfig {
  id: string; kind: 'openai' | 'gemini' | 'seedance' | 'snapgen' | 'fish' | 'gtts'; baseUrl: string; apiKey: string; models: string[];
  /** Categoria de cada modelo carregado (separa imagem/vídeo nas abas e nas rotas). */
  modelCategories?: Record<string, ApiCategory>;
  /** Modelo padrão por categoria: a rota usa este quando o executor não indica um modelo. */
  defaultModels?: Partial<Record<ApiCategory, string>>;
  categories?: ApiCategory[]; voices?: string[];
  /** Nome amigável de cada voz (ex.: Fish Audio: reference_id → título do modelo de voz). */
  voiceLabels?: Record<string, string>;
}
export interface StockConfig {
  apiKey?: string; baseUrl?: string; /** contato (site ou e-mail) no User-Agent — o Wikimedia exige para baixar vídeos */ contact?: string;
  /** YouTube: duração do trecho capturado (2–4 s) e filtros de captura */
  clipSeconds?: number; ccOnly?: boolean; noSubtitles?: boolean; noWatermark?: boolean; noTransitions?: boolean;
}
export interface WhisperConfig { python: string; model: string; device: string; autoInstall?: boolean }
export interface ThumbnailTemplate { id: string; name: string; prompt: string; layout?: 'impacto' | 'explicativo' | 'documentario' | 'minimal' | 'split'; preview?: string;
  /** layout visual desenhado por código por cima do quadro do vídeo (ou da imagem da IA) — shared/thumbdesign.ts */
  design?: import('./thumbdesign').ThumbDesign }

export interface Settings {
  workspace: string;
  /** bot do Telegram (menu lateral Telegram) */
  telegram?: TelegramConfig;
  ffmpeg: string;
  ffprobe: string;
  harnesses: Record<HarnessId, HarnessConfig>;
  /**
   * Reservas padrão de harness (Configurações → Provedores): ordem de quem assume quando o harness da
   * etapa falha e de quem o "auto" escolhe. A rota/projeto pode ter a sua (Route.harnessFallback), que vem antes.
   */
  harnessFallback?: HarnessId[];
  /** Sem reserva por padrão: a etapa falha com o erro do provedor em vez de passar a outro (para depurar, ex.: Ollama). */
  noFallback?: boolean;
  /** skills favoritas (⭐): aparecem antes das demais em todas as listas, na ordem em que foram marcadas */
  favoriteSkills?: string[];
  /** rotas favoritas (⭐): idem, nas listas de rotas */
  favoriteRoutes?: string[];
  /** Tentativas mínimas de cada modelo (harness/API) numa etapa, mesmo se a rota pede 1 (padrão 2). */
  stepAttempts?: number;
  /** Lote: quantas vezes refazer, no fim da fila, os projetos que falharam (retomando do cache; padrão 1). */
  batchRetries?: number;
  /** lote: quadros de todos os projetos antes dos vídeos (rotas com etapa de quadros separada). Padrão: ligado */
  batchFramesFirst?: boolean;
  comfyServers: ComfyServer[];
  /** MiniMax H3 a partir do quadro do storyboard no ComfyUI: pih3 (padrão), taomate, ultraframe (DWD UltraFrame 1080p), pi, lightx2v. A etapa (storyboardEngine) vence. */
  comfyH3Engine?: 'pih3' | 'taomate' | 'ultraframe' | 'pi' | 'lightx2v';
  wan2gp?: Wan2gpConfig;
  wan2gpModels?: Array<{ kind: 'image' | 'video' | 'voice' | 'music' | 'sfx' | '3d' | 'world'; model: string }>;
  /** pastas / bancos de mídia do usuário (provedor "Pasta / banco de mídia" nas etapas de imagem e vídeo) */
  mediaBanks?: MediaBank[];
  defaults?: {
    imageWorkflow?: string; videoWorkflow?: string;
    /** semente fixa das histórias (quadrinho, dorama, storyboard…) no MiniMax H3; ausente = 1916624739 */
    storySeed?: number;
    /** revisão visual de cada clipe do MiniMax H3 (flocos/pontos de luz, clones) com nova tomada automática; DESLIGADA por padrão (true liga — as tomadas extras multiplicavam o tempo) */
    visualQa?: boolean;
    /** skill padrão dos projetos novos (Novo projeto, Telegram); ausente = quadrinho-video-dialogos, se existir */
    newProjectSkill?: string;
    /** quantas cenas processar ao mesmo tempo por padrão (1–8). Etapas de GPU local continuam uma por vez. */
    sceneConcurrency?: number;
    /** tempo máximo de produção sugerido no Novo projeto, em minutos (0 = sem limite; ausente = 60) */
    maxProductionMin?: number;
    /** narrar todas as cenas antes dos clipes (ausente = ligado) */
    audioFirst?: boolean;
    /** imagens (quadros) de todas as cenas antes dos vídeos — a GPU não alterna modelos a cada cena. Padrão: ligado */
    imagesFirst?: boolean;
    /** legendas no Novo projeto (ausente = 'off') */
    subtitles?: 'off' | 'srt' | 'burn';
  };
  stock?: Partial<Record<StockSource, StockConfig>>;
  whisper?: WhisperConfig;
  thumbnails?: ThumbnailTemplate[];
  providers: ProviderConfig[];
  memories: string[];
  projectsDir?: string;                // pasta dos projetos (vazio = <workspace>/projects)
  theme?: 'dark' | 'light';
  /** interface escolhida: clássica (menu lateral) ou Vila (janela 3D) */
  uiMode?: 'classic' | 'vila';
  /** idioma da interface (pt-BR, en, es). O idioma dos vídeos é por projeto. */
  uiLanguage?: AppLanguage;
  /** pasta dos plugins (vazio = <workspace>/plugins) */
  pluginsDir?: string;
  /** plugins que vêm com o app e já foram instalados uma vez (se o usuário remover, não voltam) */
  seededPlugins?: string[];
  /** pastas de plugins já usadas (pasta do app de cada versão/pacote): ao abrir, os plugins delas vêm junto */
  pluginDirsSeen?: string[];
  /** plugins que o usuário removeu: não voltam ao copiar de pastas antigas (instalar de novo libera) */
  removedPlugins?: string[];
  /** perfis de executores do usuário (os padrão vêm do app) */
  executorProfiles?: ExecutorProfile[];
  /** Automações: contas Google (navegador próprio por conta), Flow e Antigravity por conta */
  automations?: AutomationsConfig;
  /** Canais: identidade de publicação (YouTube/TikTok/Instagram/Facebook/Kwai) que você gerencia */
  channels?: Channel[];
  /**
   * Credenciais de análise das plataformas (a do YouTube fica em stock.youtube.apiKey).
   * Tokens de acesso gerados pelo usuário no painel de desenvolvedor de cada rede — gravados cifrados.
   */
  channelApis?: ChannelApis;
}

/** Tokens das APIs oficiais (só leitura de métricas). */
export interface ChannelApis {
  /** TikTok Display API: access token do usuário (user.info.stats + video.list) */
  tiktok?: { token?: string };
  /** Facebook Graph API: token de página (ou de usuário com pages_read_engagement) */
  facebook?: { token?: string };
  /** Instagram Graph API: token + id da conta profissional (para business_discovery) */
  instagram?: { token?: string; userId?: string };
  /** Kwai: não há API pública de métricas; token reservado para a API de parceiros */
  kwai?: { token?: string };
}

/** Onde o canal publica. O YouTube é o único com adaptador pronto; os demais usam o mesmo modelo. */
export type ChannelPlatform = 'youtube' | 'tiktok' | 'instagram' | 'facebook' | 'kwai';

/** Paleta com papéis (hex): fundo, texto, destaque e apoio — e o modo (dark/light) que resulta dela. */
export interface PaletteSpec {
  background?: string; text?: string; accent?: string; secondary?: string;
  /** cores extras (hex) */
  extra?: string[];
  mode?: 'dark' | 'light';
  /** contraste texto × fundo (WCAG, 1–21), calculado pelo app */
  contrast?: number;
}

/** Identidade visual do canal: paletas (canal, vídeos, thumbnail), tipografia e estilo de thumbnail. */
export interface ChannelIdentity {
  palettes?: { channel?: PaletteSpec; video?: PaletteSpec; thumbnail?: PaletteSpec };
  /** estilo de thumbnail (id de THUMB_STYLES) + regras livres */
  thumbStyle?: string;
  thumbRules?: string;
  typography?: { family?: string; weight?: string; case?: 'upper' | 'title' | 'sentence'; outline?: string; shadow?: string; animation?: string };
  updatedAt?: string;
}

/** Marca do canal (mesmo formato que a clonagem pede à IA). */
export interface ChannelBrand {
  names?: string[]; handle?: string; tagline?: string; description?: string; keywords?: string[];
  colors?: string[]; fonts?: string; logoIdea?: string; bannerPrompt?: string; avatarPrompt?: string; tone?: string;
  /** tags do canal (palavras-chave da plataforma, sem #) */
  tags?: string[];
  /** sugestões de identidade que vieram junto com a marca */
  identity?: ChannelIdentity;
  /** quando foi gerada (histórico de marcas) */
  createdAt?: string;
}

/** Métricas de um canal/perfil (API oficial ou yt-dlp). */
export interface ChannelAnalytics {
  platform: ChannelPlatform;
  source: 'api' | 'yt-dlp' | 'manual';
  at: string;
  title?: string; handle?: string;
  followers?: number; totalViews?: number; mediaCount?: number;
  /** últimos itens analisados */
  sample: number;
  avgViews?: number; medianViews?: number; maxViews?: number;
  /** (curtidas + comentários) ÷ views, em % */
  engagementRate?: number;
  uploadsPerWeek?: number;
  avgDurationSec?: number;
  shortsShare?: number;
  /** dia da semana (0 = domingo) e hora UTC com mais views médias */
  bestWeekday?: number; bestHourUtc?: number;
  top?: Array<{ id: string; title: string; views?: number; url?: string; at?: string }>;
  /** recomendações (IA ou regras do app) */
  insights?: string[];
  warnings?: string[];
}

/** Produto sugerido para o canal; `chosen` = entra no CTA dos roteiros; `url` = link do usuário (afiliado/loja). */
export interface ChannelProduct {
  kind: 'info' | 'physical'; name: string; category?: string; platform?: string; priceRange?: string; commission?: string;
  why?: string; placement?: string; fit: number; search?: string; links?: Array<{ label: string; url: string }>;
  chosen?: boolean; url?: string;
}
export interface ChannelProducts {
  items: ChannelProduct[]; notes?: string; at: string; by?: string; source: 'ai' | 'clone';
  /** CTA no roteiro: ligado, onde entra e quantos produtos por vídeo */
  cta?: { enabled: boolean; placement: 'middle' | 'end' | 'both'; max: number };
}

/** Canal que VOCÊ gerencia: a sessão vem de uma conta de Automações; a marca é gerada por IA. */
export interface Channel {
  /** 'ch1', 'ch2'… (mesmo esquema de g1..g20 das contas) */
  id: string;
  name: string;
  platform: ChannelPlatform;
  /** conta de Automações que dá a sessão de navegador (GoogleAccount.id) */
  accountId?: string;
  handle?: string;
  /** endereço do canal, quando ele já existe na plataforma */
  url?: string;
  /** id do canal NA plataforma (YouTube: UC…), quando o app criou o canal */
  platformId?: string;
  /** pasta do clone de onde vieram a marca e as imagens (canal criado pelo app) */
  fromClone?: string;
  brand?: ChannelBrand;
  /** marcas anteriores (a mais recente primeiro) — "recriar marca" guarda a atual aqui */
  brandHistory?: ChannelBrand[];
  /** tipo do canal (id de CHANNEL_TYPES) */
  type?: string;
  /** idioma principal do canal */
  language?: string;
  /** autenticação: login confirmado pelo usuário na conta do navegador */
  auth?: { status: 'pending' | 'opened' | 'confirmed'; at?: string };
  identity?: ChannelIdentity;
  /** última análise de métricas */
  analytics?: ChannelAnalytics;
  /** clones (Pesquisar → Clonar canal) associados a este canal */
  cloneIds?: string[];
  /** produtos para vender no canal (IA ou importados de um clone) e o CTA deles no roteiro */
  products?: ChannelProducts;
  /** modelo de thumbnail do canal (id de template): os projetos ligados ao canal usam este por padrão */
  thumbnailTemplate?: string;
  /** arquivos gerados, relativos a workspace/channels/mine/<id>/ */
  assets?: { banner?: string; avatar?: string; thumb?: string };
  /** PERFIS DA MESMA MARCA em outras redes (ids de canais TikTok/Instagram/Facebook/Kwai): publicar neste canal publica neles também */
  linked?: string[];
  createdAt: string;
  lastPublishAt?: string;
}

/** Bot do Telegram: conversar com o app, receber atualizações, criar projetos em lote e aprovar storyboards. */
export interface TelegramConfig {
  enabled: boolean;
  /** token do @BotFather (cifrado no settings.json como as chaves de API) */
  token: string;
  /** chats autorizados (só eles falam com o app); pedidos de outros chats ficam em `pending` para aprovar na tela */
  allowChats: number[];
  pending?: Array<{ chatId: number; name: string; at: string }>;
  /** avisos de execução concluída/falha */
  notify: boolean;
  /** envia o storyboard com ✅/❌ quando uma execução para esperando aprovação */
  approveStoryboards: boolean;
  /** skill dos projetos criados por /novo e /lote */
  defaultSkill?: string;
  /** harness/modelo do assistente (padrão: antigravity) */
  assistant?: { harness?: string; model?: string };
}

/**
 * DNA do formato ESTRUTURADO (medido + descrito), gravado na skill do clone para a produção usar números,
 * não só texto: WPM no tamanho do roteiro, atos com %, take médio no plano de cenas, SFX por minuto etc.
 * Só estrutura — a identidade (paleta, fontes, marca) vem do canal do usuário quando existir.
 */
export interface FormatDna {
  wpm?: number;
  hook?: { firstSec?: number; timeToRewardSec?: number; anatomy?: string[] };
  acts?: Array<{ name: string; pct: number; goal?: string }>;
  actModel?: '3-atos' | 'retencao';
  transitions?: string[];
  secPerFact?: number;
  avgTakeSec?: number;
  jumpCutShare?: number;
  cameraMoves?: string[];
  lens?: string;
  depthOfField?: string;
  textAnimation?: string;
  typography?: { family?: string; case?: string; outline?: string; shadow?: string };
  graphicStyle?: string[];
  aiStylePrompt?: string;
  palette?: PaletteSpec;
  sfxPerMin?: number;
  sfxKind?: 'organico' | 'digital' | 'misto';
  music?: { bpm?: number; silenceBeforeReveal?: boolean; cutsOnBeat?: boolean; genreByAct?: string[] };
  voiceProcessing?: string;
}

/**
 * Personagem da BIBLIOTECA (workspace/library/characters/<id>/): reutilizável em doramas, histórias e vídeos por
 * código. A folha de personagem (frente/perfil/costas + expressões) é a referência visual; a voz fica fixa.
 */
export interface LibraryCharacter {
  /** como o retrato foi gerado: bicho de verdade ou personagem (refaz o retrato quando a regra muda) */
  portraitKind?: 'real-animal' | 'character';
  /** Estilo em que o retrato foi gerado (photo, niji, anime, cartoon, 3d): projeto de outro estilo gera de novo. */
  portraitStyle?: string;
  id: string;
  name: string;
  /** o que é: personagem (padrão), cenário (local fixo) ou objeto (prop) */
  entity?: LibraryEntity;
  /** variações por episódio/fase (roupa, idade, ferimento…) — cada uma pode ter a própria folha */
  variants?: CharacterVariant[];
  /** história importada de onde veio (Biblioteca → Histórias) */
  storyId?: string;
  /** outros nomes pelos quais aparece no texto */
  aliases?: string[];
  /** modelos 3D (GLB/GLTF/OBJ/FBX, relativos à pasta do item) para cenas geradas por código (Three.js) */
  models?: string[];
  /** rig articulado em camadas (rig.json na pasta do item) para cenas por código — animado pelo ForgeRig */
  rig?: string;
  /** miniatura automática (thumb.png: rig parado ou vista do modelo 3D) — só para o item não aparecer sem imagem */
  thumb?: string;
  /** nas cenas por código, usar o modelo 3D como o personagem (em vez do desenho 2D) */
  prefer3d?: boolean;
  /** avatar de blocos (biblioteca blocky3d de um kit): cores, cabelo, rosto do atlas e o kit de onde vêm os rostos */
  blocky?: { kitId: string; skin?: string; shirt?: string; pants?: string; hair?: string; hairColor?: string; face?: string; sleeves?: string; bolt?: string; vneck?: string; shirtKind?: string; shirtC2?: string; extras?: string[] };
  /** pessoa (foto-realista), cartoon/animação, desenho por código, animal/criatura, outro */
  kind: 'pessoa' | 'cartoon' | 'codigo' | 'animal' | 'outro';
  /** descrição livre do criador (personalidade, história, papel) */
  description?: string;
  /** aparência FIXA, uma frase objetiva — vai em todos os prompts de imagem/vídeo */
  look: string;
  gender?: 'f' | 'm' | '?';
  age?: string;
  /** voz: arquivo da pasta voices (clonagem), voz de API e como ela soa */
  voice?: { refAudio?: string; apiVoice?: string; description?: string };
  /** como desenhar o personagem POR CÓDIGO (formas, cores hex, traço, proporções) */
  code?: string;
  /** arquivos (relativos à pasta do personagem): folha de personagem, retrato e extras */
  sheet?: string;
  portrait?: string;
  images?: string[];
  tags?: string[];
  createdAt: string;
  updatedAt?: string;
}

export type LibraryEntity = 'character' | 'location' | 'prop';
export interface CharacterVariant { id: string; label: string; look: string; episodes?: number[]; sheet?: string }

/** Personagem da biblioteca congelado no projeto (a biblioteca pode mudar depois). */
export interface ProjectCharacter { id: string; name: string; look: string; kind: LibraryCharacter['kind']; voice?: LibraryCharacter['voice']; code?: string; description?: string;
  entity?: LibraryEntity; variant?: string;
  /** modelos 3D copiados para o projeto (relativos à pasta do projeto) */
  models?: string[];
  /** rig articulado copiado para o projeto (script relativo à pasta do projeto: assets/user/rigs/<id>.rig.js) */
  rig?: string;
  /** usar o modelo 3D como o personagem nas cenas por código */
  prefer3d?: boolean }

/** Relação entre personagens extraída da história. */
export interface StoryRelation { a: string; b: string; type: string; note?: string }
export interface StoryEvent { order: number; event: string; chapter?: string; characters?: string[]; location?: string }
export interface StoryEpisode {
  n: number; title: string; summary: string; beats: string[]; cliffhanger?: string;
  characters: string[]; locations?: string[]; props?: string[];
  /** variação de personagem neste episódio (nome do personagem → rótulo da variação) */
  variants?: Record<string, string>;
  projectId?: string;
}
/** História importada (romance/texto longo): elenco, relações, linha do tempo e a série em episódios. */
export interface Story {
  id: string; title: string; logline?: string; synopsis?: string; genre?: string; language?: string;
  createdAt: string; updatedAt?: string; sourceChars: number;
  characters: string[]; locations: string[]; props: string[];
  relations: StoryRelation[]; timeline: StoryEvent[];
  arc?: string; episodeSec?: number; episodes: StoryEpisode[];
}

/** Estilo do projeto extraído de uma imagem de referência (Novo projeto → "Estilo de uma imagem"). */
export interface StyleRef {
  file?: string; stylePrompt: string; avoid?: string; tags?: string[]; medium?: string; lighting?: string;
  palette?: string[]; by?: string; at: string;
}

/** Mistura de skills: a principal (1ª) dá roteiro/voz/trilha/legenda; as cenas se dividem pelo percentual de tempo. */
export interface SkillMixItem { skillId: string; name: string; pct: number }

/** Storyboard do projeto: gerado do plano de cenas; pode exigir aprovação antes de produzir as cenas. */
export interface StoryboardOptions {
  enabled: boolean;
  /** pausar a execução até o usuário aprovar */
  approval?: boolean;
  /** com aprovação: gera opções por cena para escolher — esboço em traço e/ou quadro inicial (1–4 de cada) */
  sketches?: { mode: 'sketch' | 'frame' | 'both'; count: number };
  /** hash do plano aprovado (aprovação vale enquanto o plano não muda) */
  approvedHash?: string;
  approvedAt?: string;
}

/** Publicação registrada em out/publish.json (um item por plataforma/canal). */
export interface PublishRecord {
  platform: ChannelPlatform;
  /** canal do app (ausente em publicações feitas antes dos canais existirem) */
  channelId?: string;
  account?: string;
  visibility?: 'UNLISTED' | 'PRIVATE' | 'PUBLIC';
  title?: string;
  url?: string | null;
  studioUrl?: string;
  at: string;
}

/** Conta Google usada nas automações. O login é feito pelo usuário na página do Google; o app não guarda senha. */
export interface GoogleAccount { id: string; label: string; email?: string; createdAt: string; lastOpened?: string;
  /** últimos créditos lidos na página do Flow (só leitura) */
  credits?: { value?: number; text: string; at: string } }
export interface AutomationsConfig {
  /** navegador Chromium (vazio = detecta: Chromium do Playwright → Chrome → Edge) */
  browserPath?: string;
  /** pasta da extensão (descompactada) carregada no navegador das contas */
  extensionDir?: string;
  /** endereço do Flow (padrão: https://labs.google/fx/tools/flow) */
  flowUrl?: string;
  accounts: GoogleAccount[];
  /** conta cuja sessão do Antigravity CLI as rotas usam (vazio = a sessão normal do Windows) */
  agyAccount?: string;
  /** conta Google usada para enviar ao YouTube (vazio = a primeira com login) */
  youtubeAccount?: string;
  /** Guru Studio com a janela do navegador à vista enquanto gera (padrão: sem janela; o login sempre aparece) */
  showGuruBrowser?: boolean;
}

export type EngineEvent =
  | { t: 'run.start'; projectId: string }
  | { t: 'step.queued'; stepId: string; sceneId?: string }
  | { t: 'step.start'; stepId: string; sceneId?: string; binding: string }
  | { t: 'step.cache_hit'; stepId: string; sceneId?: string }
  | { t: 'step.attempt'; stepId: string; sceneId?: string; binding: string; attempt: number }
  | { t: 'step.fallback'; stepId: string; sceneId?: string; from: string; to: string; reason: string }
  | { t: 'step.done'; stepId: string; sceneId?: string; binding: string; files: string[] }
  | { t: 'step.failed'; stepId: string; sceneId?: string; reason: string }
  | { t: 'step.skipped'; stepId: string; sceneId?: string; reason: string }
  | { t: 'gate.waiting'; stepId: string; sceneId?: string; storyboard?: string }
  | { t: 'log'; stepId?: string; sceneId?: string; line: string }
  /** progresso: por cenas (projeto com cenas) ou por entregáveis (projeto sem cenas). */
  | { t: 'run.progress'; mode?: 'scenes' | 'deliverables'; done: number; total: number; etaMs: number; elapsedMs: number; label?: string }
  /** pré-checagem ao iniciar: harness/modelo que cada etapa vai usar. */
  | { t: 'run.preflight'; steps: Array<{ id: string; kind: string; label: string; binding: string; harness?: string; model?: string; ok?: boolean; note?: string }>; plugins?: string[] }
  | { t: 'run.done'; ok: boolean; error?: string }
  | { t: 'batch.update'; total: number; done: number; failed: number; running: string[]; finished: boolean };

export const bindingLabel = (b: Binding): string => {
  switch (b.type) {
    case 'harness': return `harness:${b.harness}${b.model ? '/' + b.model : ''}${b.effort ? '@' + b.effort : ''}`;
    case 'comfyui': return `comfyui:${b.server}/${b.workflow}`;
    case 'wan2gp': return `wan2gp:${b.template}`;
    case 'api': return `api:${b.provider}/${b.model}`;
    case 'stock': return `stock:${b.sources.join('+')}`;
    case 'builtin': return `builtin:${b.tool}`;
    case 'manual': return 'manual';
    case 'flow': return `flow:${b.account || 'padrão'}`;
  }
};
