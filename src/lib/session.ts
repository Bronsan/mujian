import { z } from 'zod'
import {
  Ending as EndingSchema,
  Runtime as RuntimeSchema,
  Story as StorySchema,
  TraceEntry as TraceEntrySchema,
} from '@shared/schema'
import type { Ending, PathEntry, StateMap, Story, TraceEntry } from '@shared/schema'
import { INITIAL_STATE, PREMISE_MAX, SESSION_VERSION, TONES, TRACE_MAX } from '@shared/constants'
import type { Tone } from '@shared/constants'
import { readLocal, removeLocal, STORAGE_KEYS, writeLocal } from '@/lib/storage'

/** 只有舞台 / 幕间 / 结局三个阶段值得存档（首页与排练不落盘）。 */
export const SESSION_PHASES = ['stage', 'interlude', 'ending'] as const
export type SessionPhase = (typeof SESSION_PHASES)[number]

const SessionRuntimeSchema = RuntimeSchema.extend({
  phase: z.enum(SESSION_PHASES),
})

function sameState(a: StateMap, b: StateMap): boolean {
  return a.trust === b.trust && a.pressure === b.pressure && a.truth === b.truth
}

/**
 * 存档结构：{ version, savedAt, premise, tone, story, seedEndings, runtime, ending, trace }。
 * 在 schema 之外再校验阶段不变量（当前幕存在、节拍不越界、路径长度与幕次一致、状态与路径终值一致）。
 * trace（导演轨迹）可缺省：D7 之前的旧存档没有该字段，解析后补成空数组。
 */
export const SavedSessionSchema = z
  .object({
    version: z.literal(SESSION_VERSION),
    savedAt: z.number().finite(),
    premise: z.string().max(PREMISE_MAX),
    tone: z.enum(TONES),
    story: StorySchema,
    seedEndings: z.array(EndingSchema),
    runtime: SessionRuntimeSchema,
    ending: EndingSchema.nullable(),
    trace: z.array(TraceEntrySchema).max(TRACE_MAX).default([]),
  })
  .superRefine((value, ctx) => {
    const fail = (message: string): void => {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message, path: ['runtime'] })
    }
    const { runtime, story, ending } = value
    const tail = runtime.path[runtime.path.length - 1]
    const lastState = tail ? tail.stateAfter : INITIAL_STATE
    if (!sameState(lastState, runtime.state)) {
      fail('state 与路径终值不一致')
      return
    }
    if (runtime.phase === 'stage') {
      const act = story.acts.find((item) => item.index === runtime.actIndex)
      if (!act) return fail('缺少当前幕')
      if (runtime.beatIndex >= act.beats.length) return fail('节拍索引越界')
      if (runtime.path.length !== runtime.actIndex - 1) return fail('路径长度与幕次不一致')
      if (ending !== null) return fail('舞台阶段不应带结局')
      return
    }
    if (runtime.phase === 'interlude') {
      if (runtime.actIndex < 2) return fail('幕间只发生在第二 / 三幕')
      if (runtime.beatIndex !== 0) return fail('幕间节拍索引应为 0')
      if (runtime.path.length !== runtime.actIndex - 1) return fail('路径长度与幕次不一致')
      if (!story.acts.some((item) => item.index === runtime.actIndex - 1)) return fail('缺少上一幕')
      if (ending !== null) return fail('幕间阶段不应带结局')
      return
    }
    if (runtime.actIndex !== 3) return fail('结局阶段应在第三幕末')
    if (runtime.path.length !== 3) return fail('结局阶段应有三次选择')
    if (story.acts.length !== 3) return fail('结局阶段缺少幕')
  })

export type SavedSession = z.infer<typeof SavedSessionSchema>

export interface SessionLoadResult {
  session: SavedSession | null
  /** 读到了旧版本 / 损坏数据并被丢弃（用于「上一场无法恢复」轻提示） */
  discarded: boolean
}

/** 解析存档字符串：空 → 无存档；损坏 / 版本不匹配 / 不变量不满足 → 丢弃。 */
export function parseSession(raw: string | null): SessionLoadResult {
  if (raw === null || raw === '') return { session: null, discarded: false }
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return { session: null, discarded: true }
  }
  const parsed = SavedSessionSchema.safeParse(data)
  if (!parsed.success) return { session: null, discarded: true }
  return { session: parsed.data, discarded: false }
}

/** 从 store 快照构造存档；不在可存档阶段、结算中或快照不自洽时返回 null。 */
export interface SessionSource {
  phase: string
  premise: string
  tone: Tone
  story: Story
  seedEndings: readonly Ending[]
  actIndex: 1 | 2 | 3
  beatIndex: number
  state: StateMap
  path: readonly PathEntry[]
  ending: Ending | null
  choosing: boolean
  /** 导演轨迹（缺省视为空） */
  trace?: readonly TraceEntry[]
}

export function buildSession(source: SessionSource, savedAt: number): SavedSession | null {
  if (source.choosing) return null
  if (!(SESSION_PHASES as readonly string[]).includes(source.phase)) return null
  const candidate = {
    version: SESSION_VERSION,
    savedAt,
    premise: source.premise,
    tone: source.tone,
    story: source.story,
    seedEndings: [...source.seedEndings],
    runtime: {
      phase: source.phase,
      actIndex: source.actIndex,
      beatIndex: source.beatIndex,
      state: source.state,
      path: [...source.path],
    },
    ending: source.ending,
    trace: [...(source.trace ?? [])].slice(-TRACE_MAX),
  }
  const parsed = SavedSessionSchema.safeParse(candidate)
  return parsed.success ? parsed.data : null
}

/** 读取并校验本地存档；损坏或版本不匹配的旧数据会被清掉。 */
export function loadStoredSession(): SessionLoadResult {
  const result = parseSession(readLocal(STORAGE_KEYS.session))
  if (result.discarded) removeLocal(STORAGE_KEYS.session)
  return result
}

export function writeStoredSession(session: SavedSession): boolean {
  try {
    return writeLocal(STORAGE_KEYS.session, JSON.stringify(session))
  } catch {
    return false
  }
}

export function clearStoredSession(): void {
  removeLocal(STORAGE_KEYS.session)
}
