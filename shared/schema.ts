import { z } from 'zod'

/* ------------------------------------------------------------------ */
/* 基础枚举                                                            */
/* ------------------------------------------------------------------ */

export const STATE_KEYS = ['trust', 'pressure', 'truth'] as const
export const StateKey = z.enum(STATE_KEYS)
export type StateKey = z.infer<typeof StateKey>

export const LOCATIONS = [
  'classroom', 'rooftop', 'corridor', 'stairwell', 'dorm',
  'courtyard', 'studio', 'library', 'gate', 'busstop',
  'pavilion', 'lake', 'frontier', 'hall',
] as const
export const Location = z.enum(LOCATIONS)
export type Location = z.infer<typeof Location>

export const PROPS = [
  'piano', 'desk', 'chair', 'window', 'lamp', 'letter', 'phone',
  'headphones', 'mirror', 'clock', 'plant', 'books', 'cup', 'key',
  'umbrella', 'poster', 'railing', 'moon', 'rain', 'stair',
] as const
export const Prop = z.enum(PROPS)
export type Prop = z.infer<typeof Prop>

export const TIMES = ['dawn', 'day', 'dusk', 'night', 'rain'] as const
export const Time = z.enum(TIMES)
export type Time = z.infer<typeof Time>

export const MOODS = ['calm', 'tense', 'warm', 'eerie', 'hopeful'] as const
export const Mood = z.enum(MOODS)
export type Mood = z.infer<typeof Mood>

export const PALETTES = ['warm', 'cold', 'noir', 'pastel', 'neon'] as const
export const Palette = z.enum(PALETTES)
export type Palette = z.infer<typeof Palette>

export const THEMES = ['theatre', 'newspaper', 'pixel'] as const
export const Theme = z.enum(THEMES)
export type Theme = z.infer<typeof Theme>

export const SILHOUETTES = ['tall', 'small', 'sharp', 'soft', 'sturdy'] as const
export const Silhouette = z.enum(SILHOUETTES)
export type Silhouette = z.infer<typeof Silhouette>

export const ARCHETYPES = ['坦白', '余温', '崩解', '未寄出的信'] as const
export const Archetype = z.enum(ARCHETYPES)
export type Archetype = z.infer<typeof Archetype>

export const GENRES = ['校园心理', '校园悬疑', '职场', '成长', '科幻', '温情'] as const
export const Genre = z.enum(GENRES)
export type Genre = z.infer<typeof Genre>

/* ------------------------------------------------------------------ */
/* 场景                                                                */
/* ------------------------------------------------------------------ */

export const SceneSpec = z.object({
  theme: Theme.default('theatre'),
  palette: Palette,
  location: Location,
  time: Time,
  props: z.array(Prop).max(5).default([]),
  mood: Mood,
  focus: z.string().min(1).max(30),
})
export type SceneSpec = z.infer<typeof SceneSpec>

/* ------------------------------------------------------------------ */
/* 故事简报                                                            */
/* ------------------------------------------------------------------ */

export const Brief = z.object({
  title: z.string().min(1).max(20),
  logline: z.string().min(1).max(80),
  genre: Genre,
  tone: z.string().max(30),
  setting: z.string().max(40),
  protagonist: z.string().max(60),
  dramaticQuestion: z.string().max(60),
  themeQuestion: z.string().max(60),
  contentNote: z.string().max(60).optional(),
})
export type Brief = z.infer<typeof Brief>

/* ------------------------------------------------------------------ */
/* 角色                                                                */
/* ------------------------------------------------------------------ */

export const Character = z.object({
  id: z.string().regex(/^[a-z][a-z0-9_]{1,15}$/),
  name: z.string().min(1).max(8),
  role: z.enum(['对手', '镜像', '见证者', '引路人']),
  identity: z.string().max(30),
  desire: z.string().max(40),
  secret: z.string().max(60),
  voice: z.string().max(40),
  silhouette: Silhouette,
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
})
export type Character = z.infer<typeof Character>

export const Cast = z.array(Character).length(3)
export type Cast = z.infer<typeof Cast>

/* ------------------------------------------------------------------ */
/* 大纲                                                                */
/* ------------------------------------------------------------------ */

export const EndingRule = z.object({
  key: StateKey,
  gte: z.number().min(0).max(100).optional(),
  lte: z.number().min(0).max(100).optional(),
})
export type EndingRule = z.infer<typeof EndingRule>

export const EndingSkeleton = z.object({
  id: z.string(),
  title: z.string().max(12),
  archetype: Archetype,
  rule: z.array(EndingRule).max(3),
  oneLine: z.string().max(50),
})
export type EndingSkeleton = z.infer<typeof EndingSkeleton>

export const Outline = z.object({
  title: z.string().max(20),
  logline: z.string().max(80),
  acts: z.array(z.object({
    index: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    title: z.string().max(12),
    goal: z.string().max(40),
    turn: z.string().max(60),
    scene: SceneSpec,
  })).length(3),
  endings: z.array(EndingSkeleton).min(2).max(4),
})
export type Outline = z.infer<typeof Outline>

/* ------------------------------------------------------------------ */
/* 幕、节拍、选择                                                      */
/* ------------------------------------------------------------------ */

export const Beat = z.object({
  id: z.string(),
  speaker: z.string().nullable(),
  kind: z.enum(['narration', 'dialogue', 'inner']),
  text: z.string().min(1).max(120),
})
export type Beat = z.infer<typeof Beat>

export const Effect = z.object({
  key: StateKey,
  delta: z.number().int().min(-20).max(20),
})
export type Effect = z.infer<typeof Effect>

export const Gate = z.object({
  key: StateKey,
  gte: z.number().min(0).max(100),
})
export type Gate = z.infer<typeof Gate>

export const Choice = z.object({
  id: z.string(),
  text: z.string().min(1).max(24),
  effects: z.array(Effect).min(1).max(2),
  requires: z.array(Gate).max(2).optional(),
})
export type Choice = z.infer<typeof Choice>

export const Act = z.object({
  id: z.string(),
  index: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  title: z.string().max(12),
  goal: z.string().max(40),
  scene: SceneSpec,
  beats: z.array(Beat).min(5).max(8),
  choices: z.array(Choice).min(2).max(3),
})
export type Act = z.infer<typeof Act>

/* ------------------------------------------------------------------ */
/* 结局与故事                                                          */
/* ------------------------------------------------------------------ */

export const Ending = z.object({
  id: z.string(),
  title: z.string().max(12),
  archetype: Archetype,
  scene: SceneSpec,
  beats: z.array(Beat).min(3).max(5),
  quote: z.string().max(40),
})
export type Ending = z.infer<typeof Ending>

export const Story = z.object({
  id: z.string(),
  createdAt: z.number(),
  premise: z.string(),
  brief: Brief,
  cast: Cast,
  outline: Outline,
  acts: z.array(Act).max(3),
  ending: Ending.optional(),
  fallback: z.boolean().default(false),
})
export type Story = z.infer<typeof Story>

// 种子文件：故事 + 预写结局（不同路径落到不同结局）
export const SeedFile = z.object({
  version: z.literal(1),
  story: Story.omit({ ending: true }),
  endings: z.array(Ending).min(2).max(4),
})
export type SeedFile = z.infer<typeof SeedFile>

/* ------------------------------------------------------------------ */
/* 运行时状态                                                          */
/* ------------------------------------------------------------------ */

export const StateMap = z.object({
  trust: z.number().int().min(0).max(100),
  pressure: z.number().int().min(0).max(100),
  truth: z.number().int().min(0).max(100),
})
export type StateMap = z.infer<typeof StateMap>

export const PathEntry = z.object({
  actIndex: z.number().int().min(1).max(3),
  choiceId: z.string(),
  text: z.string(),
  effects: z.partialRecord(StateKey, z.number()),
  stateAfter: StateMap,
})
export type PathEntry = z.infer<typeof PathEntry>

export const PHASES = ['home', 'rehearsal', 'stage', 'interlude', 'ending'] as const
export type Phase = 'home' | 'rehearsal' | 'stage' | 'interlude' | 'ending'

export const Runtime = z.object({
  phase: z.enum(PHASES),
  actIndex: z.number().int().min(1).max(3),
  beatIndex: z.number().int().min(0),
  state: StateMap,
  path: z.array(PathEntry),
})
export type Runtime = z.infer<typeof Runtime>

/* ------------------------------------------------------------------ */
/* 导演轨迹（每次生成的阶段、耗时、重试与原始输出摘要）                 */
/* ------------------------------------------------------------------ */

export const TRACE_STAGES = ['brief', 'cast', 'outline', 'act', 'ending'] as const
export const TraceStage = z.enum(TRACE_STAGES)
export type TraceStage = z.infer<typeof TraceStage>

export const TRACE_OUTCOMES = ['ok', 'error', 'fallback'] as const
export const TraceOutcome = z.enum(TRACE_OUTCOMES)
export type TraceOutcome = z.infer<typeof TraceOutcome>

export const TraceEntry = z.object({
  id: z.string(),
  stage: TraceStage,
  /** 仅 act 阶段：第几幕 */
  actIndex: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  outcome: TraceOutcome,
  /** 耗时（毫秒）：成功时为服务端 meta.ms；失败 / 兜底为客户端等待的墙钟时长 */
  ms: z.number().int().min(0),
  /** 尝试次数：成功时为服务端 meta.attempts（1 首次通过、2 经一次修复）；失败时为已尝试的请求次数 */
  attempts: z.number().int().min(1).max(10),
  model: z.string().max(80).optional(),
  promptVersion: z.string().max(40).optional(),
  /** 原始输出摘要（模型流式输出的开头，清洗并截断） */
  excerpt: z.string().max(200),
  /** 失败 / 兜底说明 */
  error: z.string().max(300).optional(),
  /** 记录时刻（毫秒时间戳） */
  at: z.number().finite(),
})
export type TraceEntry = z.infer<typeof TraceEntry>

/* ------------------------------------------------------------------ */
/* 写幕 / 结局请求体（前后端共用）                                      */
/* ------------------------------------------------------------------ */

export const ActRequest = z.object({
  brief: Brief,
  cast: Cast,
  outline: Outline,
  index: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  state: StateMap,
  path: z.array(PathEntry).max(3),
  previousSummary: z.string().max(200).optional().default(''),
})
export type ActRequest = z.infer<typeof ActRequest>

export const EndingRequest = z.object({
  brief: Brief,
  cast: Cast,
  outline: Outline,
  state: StateMap,
  path: z.array(PathEntry).max(3),
  archetype: Archetype,
  endingId: z.string().optional(),
})
export type EndingRequest = z.infer<typeof EndingRequest>
