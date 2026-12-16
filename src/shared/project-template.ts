/**
 * Template de configurações a partir de um projeto JÁ CRIADO (lista de Projetos → 💾 Template): o mesmo arquivo
 * .fftemplate.json que o Novo projeto salva ("💾 Template") e abre ("📥 Template"). Leva todas as configurações e o elenco
 * (ids da biblioteca); não leva cenas, anexos nem o vídeo/roteiro de referência. Função pura.
 */
import type { Binding, Project } from './types';

export function projectTemplate(p: Project, now = new Date()): Record<string, unknown> {
  const any = p as unknown as Record<string, any>;
  const ss = (p.subtitleStyle ?? {}) as Record<string, unknown>;
  /* executor escolhido em cada etapa da rota do projeto (o 1º de cada cadeia) */
  const steps: Record<string, Binding> = {};
  for (const s of p.route?.steps ?? []) if (s.bindings?.[0]) steps[s.id] = JSON.parse(JSON.stringify(s.bindings[0])) as Binding;
  const agents = any['agents'] as { orchestrator?: { id: string }; workers?: Array<{ id: string }> } | undefined;
  const clone = <T>(v: T): T | undefined => (v === undefined || v === null ? undefined : JSON.parse(JSON.stringify(v)) as T);
  return {
    kind: 'filmforge-project-template', version: 1, savedAt: now.toISOString(), from: { id: p.id, name: p.name },
    name: p.name, idea: p.idea ?? '', skillId: p.skillId, routeId: any['routeId'] ?? p.route?.id,
    aspect: p.aspect, targetDurationSec: p.targetDurationSec, quality: p.quality, profile: any['executorProfile'], language: p.language,
    scriptStyle: any['scriptStyle'], videoStyle: any['videoStyle'], visualStyle: any['visualStyle'], musicStyle: any['musicStyle'], musicMode: any['musicMode'],
    musicMinMin: any['musicMinMin'], musicMaxMin: any['musicMaxMin'], musicTrackSec: any['musicTrackSec'], waveform: any['waveform'], waveformColor: any['waveformColor'],
    codeMusic: !!any['codeMusic'], audioFirst: !!any['audioFirst'], subtitles: any['subtitles'], subtitleFont: ss['font'], subtitleKind: ss['kind'], subtitlePosition: ss['position'],
    freeEngine: any['freeEngine'], thumbnailTemplate: any['thumbnailTemplate'],
    palette: clone(any['palette']),
    pluginIds: Array.isArray(any['plugins']) ? [...any['plugins']] : [], pluginStyles: clone(any['pluginStyles']) ?? {},
    characterIds: (p.characters ?? []).map((c) => c.id),
    characterVariants: Object.fromEntries((p.characters ?? []).filter((c) => c.variant).map((c) => [c.id, c.variant!])),
    storyboard: any['storyboard']?.enabled ? { enabled: true, approval: !!any['storyboard'].approval, sketches: clone(any['storyboard'].sketches) } : undefined,
    h3Speech: !!any['h3Speech'], h3SpeechMode: any['h3SpeechMode'],
    providers: Object.keys(steps).length ? { profileId: any['executorProfile'], steps, label: `executores de "${p.name}"` } : undefined,
    narrationVoice: clone(any['narrationVoice']), cast: clone(p.cast) ?? [],
    orchestratorId: agents?.orchestrator?.id, workerIds: (agents?.workers ?? []).map((w) => w.id),
    sceneConcurrency: any['sceneConcurrency'], maxProductionMin: any['maxProductionMin'],
    agyAccount: any['agyAccount'], flowAccount: any['flowAccount'], channelId: any['channelId'],
    publishTargets: clone(any['publishTargets']),
    styleRef: clone(any['styleRef']), titleModel: clone(any['titleModel']),
    /* projeto: leva também o que o Novo projeto não tem campo mas a criação aceita */
    remixMode: any['remixMode'], remixSimilarity: any['remixSimilarity'], remixDurationSec: any['remixDurationSec'], cloneEngine: any['cloneEngine'],
  };
}
