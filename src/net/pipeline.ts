import { INITIAL_STATE } from '@shared/constants'
import type { Tone } from '@shared/constants'
import { Story } from '@shared/schema'
import type {
  Act,
  ActRequest,
  Brief,
  Cast,
  Choice,
  Effect,
  Ending,
  EndingRequest,
  EndingSkeleton,
  Outline,
  PathEntry,
  StateMap,
} from '@shared/schema'
import { resolveEnding } from '@/engine/endings'
import { applyEffects, visibleChoices } from '@/engine/state'
import { validateStory } from '@/engine/validate'
import { streamStage, type StageBodies, type StageData, type StageMeta, type StageName } from './client'

/** 选选项策略：拿到当前幕、状态与可见选项，返回其中一个。 */
export type ChoicePicker = (context: {
  act: Act
  index: 1 | 2 | 3
  state: StateMap
  visible: readonly Choice[]
}) => Choice

export const pickFirst: ChoicePicker = ({ visible }) => visible[0]
export const pickLast: ChoicePicker = ({ visible }) => visible[visible.length - 1]

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, Math.max(1, max - 1))}…` : text
}

export const PREVIOUS_SUMMARY_MAX = 200

/**
 * 确定性生成上一幕摘要（不额外请求模型）：
 * 取上一幕最后 2 条节拍（每条 ≤40 字）+ 玩家所选选项文案，总长 ≤200 字。
 */
export function buildPreviousSummary(act: Act, chosenText: string): string {
  const beats = act.beats.slice(-2).map((beat) => clip(beat.text, 40))
  const choice = clip(chosenText, 24)
  const summary = `上一幕《${act.title}》：${beats.join(' ')} 你选择了「${choice}」。`
  return clip(summary, PREVIOUS_SUMMARY_MAX)
}

function effectsToRecord(effects: readonly Effect[]): PathEntry['effects'] {
  const record: PathEntry['effects'] = {}
  for (const effect of effects) {
    record[effect.key] = (record[effect.key] ?? 0) + effect.delta
  }
  return record
}

export interface StageTiming {
  stage: StageName
  actIndex?: 1 | 2 | 3
  ms: number
  attempts: number
}

export interface GenerateStoryOptions {
  premise: string
  tone: Tone
  pick?: ChoicePicker
  baseUrl?: string
  headers?: Record<string, string>
  fetchImpl?: typeof fetch
  signal?: AbortSignal
  onStage?: (stage: StageName, actIndex?: 1 | 2 | 3) => void
  onDelta?: (text: string, stage: StageName) => void
  onMeta?: (meta: StageMeta & { stage: StageName; actIndex?: 1 | 2 | 3 }) => void
  now?: () => number
  newId?: () => string
  createdAt?: number
}

export interface GeneratedStory {
  story: Story
  finalState: StateMap
  path: PathEntry[]
  skeleton: EndingSkeleton
  timings: StageTiming[]
  totalMs: number
}

/**
 * 简易生成管线（先不接 UI）：
 * brief → cast → outline → act1 → act2 → act3 → ending。
 * 每幕生成后按 picker 自动选一个可见选项、结算状态并记录 path；
 * 第三幕结束后由 resolveEnding 判定结局骨架，再请求结局。
 */
export async function generateStory(options: GenerateStoryOptions): Promise<GeneratedStory> {
  const now = options.now ?? Date.now
  const started = now()
  const pick = options.pick ?? pickFirst
  const timings: StageTiming[] = []

  const run = async <S extends StageName>(
    stage: S,
    body: StageBodies[S],
    actIndex?: 1 | 2 | 3,
  ): Promise<{ data: StageData[S]; meta: StageMeta }> => {
    const result = await streamStage(stage, body, {
      baseUrl: options.baseUrl,
      headers: options.headers,
      fetchImpl: options.fetchImpl,
      signal: options.signal,
      onStage: options.onStage ? () => options.onStage?.(stage, actIndex) : undefined,
      onDelta: options.onDelta ? (text) => options.onDelta?.(text, stage) : undefined,
    })
    timings.push({
      stage,
      ...(actIndex !== undefined ? { actIndex } : {}),
      ms: result.meta.ms,
      attempts: result.meta.attempts,
    })
    options.onMeta?.({
      ...result.meta,
      stage,
      ...(actIndex !== undefined ? { actIndex } : {}),
    })
    return result
  }

  const brief: Brief = (await run('brief', { premise: options.premise, tone: options.tone })).data
  const cast: Cast = (await run('cast', { brief })).data
  const outline: Outline = (await run('outline', { brief, cast })).data

  let state: StateMap = { ...INITIAL_STATE }
  let path: PathEntry[] = []
  let previousSummary = ''
  const acts: Act[] = []

  for (const index of [1, 2, 3] as const) {
    const body: ActRequest = {
      brief,
      cast,
      outline,
      index,
      state,
      path: [...path],
      previousSummary,
    }
    const act: Act = (await run('act', body, index)).data
    acts.push(act)

    const visible = visibleChoices(act.choices, state)
    if (visible.length === 0) {
      throw new Error(`第 ${index} 幕没有可见选项（缺少无条件选项）`)
    }
    const picked = pick({ act, index, state, visible })
    const choice = visible.find((item) => item.id === picked.id)
    if (!choice) {
      throw new Error(`第 ${index} 幕选择的选项「${picked.id}」不在可见选项中`)
    }

    const nextState = applyEffects(state, choice.effects)
    path = [
      ...path,
      {
        actIndex: index,
        choiceId: choice.id,
        text: choice.text,
        effects: effectsToRecord(choice.effects),
        stateAfter: nextState,
      },
    ]
    previousSummary = buildPreviousSummary(act, choice.text)
    state = nextState
  }

  const skeleton: EndingSkeleton = resolveEnding(state, outline.endings)
  const endingBody: EndingRequest = {
    brief,
    cast,
    outline,
    state,
    path,
    archetype: skeleton.archetype,
    endingId: skeleton.id,
  }
  const ending: Ending = (await run('ending', endingBody)).data

  const createdAt = options.createdAt ?? now()
  const story = Story.parse({
    id: options.newId?.() ?? globalThis.crypto.randomUUID(),
    createdAt,
    premise: options.premise,
    brief,
    cast,
    outline,
    acts,
    ending,
    fallback: false,
  })

  const check = validateStory(story)
  if (!check.ok) {
    throw new Error(`生成的故事未通过整剧校验：${check.issues.join('；')}`)
  }

  return {
    story,
    finalState: state,
    path,
    skeleton,
    timings,
    totalMs: Math.max(0, now() - started),
  }
}
