import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Ending as EndingSchema } from '@shared/schema'
import type { ActRequest, EndingRequest, EndingSkeleton } from '@shared/schema'
import { INITIAL_STATE, TIMING } from '@shared/constants'
import type { Tone } from '@shared/constants'
import { ApiError, streamStage } from '@/net/client'
import type { StageBodies, StageData, StageMeta, StageName, StreamStageOptions } from '@/net/client'
import { COPY } from '@/lib/copy'
import { validateEnding, validateStory } from '@/engine/validate'
import { useStoryStore } from '@/store/useStoryStore'
import { seed } from './helpers/server-fixtures'

vi.mock('@/net/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/net/client')>()
  return { ...actual, streamStage: vi.fn() }
})

const mockStream = vi.mocked(streamStage)

type Handler = (stage: StageName, body: StageBodies[StageName], onDelta?: (text: string) => void) => unknown

/** 用 handler 接管 streamStage；同步抛错/返回 Promise 都按 promise 结果处理。 */
function install(handler: Handler): void {
  const fake = (stage: StageName, body: StageBodies[StageName], options?: StreamStageOptions) =>
    Promise.resolve()
      .then(() => handler(stage, body, options?.onDelta))
      .then((data) => ({
        data: data as StageData[StageName],
        meta: { ms: 1, attempts: 1, model: 'mock', promptVersion: 'test' } as StageMeta,
      }))
  mockStream.mockImplementation(fake as unknown as typeof streamStage)
}

function defaultData(stage: StageName, body: StageBodies[StageName]): unknown {
  if (stage === 'brief') return seed.story.brief
  if (stage === 'cast') return seed.story.cast
  if (stage === 'outline') return seed.story.outline
  if (stage === 'act') {
    const index = (body as ActRequest).index
    return seed.story.acts[index - 1]
  }
  const endingId = (body as EndingRequest).endingId
  return seed.endings.find((item) => item.id === endingId) ?? seed.endings[0]
}

/** 默认返回种子数据；override 返回非 undefined 时以其为准（可抛错或返回 Promise）。 */
function installDefault(override?: Handler): void {
  install((stage, body, onDelta) => {
    const custom = override?.(stage, body, onDelta)
    if (custom !== undefined) return custom
    if (stage === 'act' && (body as ActRequest).index >= 2) {
      onDelta?.(`{"id":"act-${(body as ActRequest).index}"`)
    }
    return defaultData(stage, body)
  })
}

interface StageCall {
  stage: StageName
  body: StageBodies[StageName]
  onDelta?: (text: string) => void
}

function calls(): StageCall[] {
  return mockStream.mock.calls.map(([stage, body, options]) => ({
    stage,
    body,
    ...(options?.onDelta ? { onDelta: options.onDelta } : {}),
  }))
}

function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void; reject: (error: unknown) => void } {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const PREMISE = '保研公示前夜，我的申请表被撕碎了，而深夜的天台传来琴声。'

/** 选完 c1a 后走完 390ms 结算 + 幕间 1.8s。 */
async function crossInterlude(): Promise<void> {
  await vi.advanceTimersByTimeAsync(TIMING.choiceSettle)
  await vi.advanceTimersByTimeAsync(0)
  await vi.advanceTimersByTimeAsync(TIMING.interludeMin)
  await vi.advanceTimersByTimeAsync(0)
}

/** 走完排练四阶段 → 第一幕，再经 c1a → 第二幕 → c2a → 第三幕。 */
async function reachAct3(): Promise<void> {
  await useStoryStore.getState().start(PREMISE, '克制')
  useStoryStore.getState().choose('c1a')
  await crossInterlude()
  expect(useStoryStore.getState().phase).toBe('stage')
  expect(useStoryStore.getState().actIndex).toBe(2)
  useStoryStore.getState().choose('c2a')
  await crossInterlude()
  const s = useStoryStore.getState()
  expect(s.phase).toBe('stage')
  expect(s.actIndex).toBe(3)
}

beforeEach(() => {
  vi.useFakeTimers()
  mockStream.mockReset()
  installDefault()
  useStoryStore.getState().reset()
})

afterEach(() => {
  useStoryStore.getState().reset()
  vi.useRealTimers()
})

describe('store：start 校验', () => {
  it('空前提 / 超长 / 非法基调都不会发起请求、停留在首页', async () => {
    await useStoryStore.getState().start('   ', '克制')
    await useStoryStore.getState().start('雨'.repeat(121), '克制')
    await useStoryStore.getState().start('天台传来琴声。', '搞笑' as Tone)
    const s = useStoryStore.getState()
    expect(s.phase).toBe('home')
    expect(s.rehearsal).toBeNull()
    expect(mockStream).not.toHaveBeenCalled()
  })
})

describe('store：生成剧目全流程（start → act1 → choose → interlude → act2 → act3 → ending）', () => {
  it('排练四阶段 → 第一幕，选择后经幕间写下一幕，第三幕末落入「余温」并落库 story.ending', async () => {
    await useStoryStore.getState().start(PREMISE, '克制')
    let s = useStoryStore.getState()

    // 第一幕就绪
    expect(s.phase).toBe('stage')
    expect(s.rehearsal).toBeNull()
    expect(s.interlude).toBeNull()
    expect(s.story.fallback).toBe(false)
    expect(s.story.premise).toBe(PREMISE)
    expect(s.story.id).not.toBe(seed.story.id)
    expect(s.story.acts).toHaveLength(1)
    expect(s.story.ending).toBeUndefined()
    expect(s.actIndex).toBe(1)
    expect(s.beatIndex).toBe(0)
    expect(s.state).toEqual(INITIAL_STATE)
    expect(calls().map((call) => call.stage)).toEqual(['brief', 'cast', 'outline', 'act'])

    // 请求体
    expect(calls()[0].body).toEqual({ premise: PREMISE, tone: '克制' })
    expect((calls()[1].body as { brief: unknown }).brief).toEqual(seed.story.brief)
    expect((calls()[2].body as { cast: unknown }).cast).toEqual(seed.story.cast)
    const act1Body = calls()[3].body as ActRequest
    expect(act1Body).toMatchObject({ index: 1, state: INITIAL_STATE, path: [], previousSummary: '' })

    // 选 c1a：立即结算状态并锁定，390ms 后才进幕间
    mockStream.mockClear()
    useStoryStore.getState().choose('c1a')
    s = useStoryStore.getState()
    expect(s.phase).toBe('stage')
    expect(s.actIndex).toBe(1)
    expect(s.choosing).toBe(true)
    expect(s.state).toEqual({ trust: 38, pressure: 62, truth: 50 })
    expect(s.path).toHaveLength(1)
    expect(s.path[0]).toMatchObject({
      actIndex: 1,
      choiceId: 'c1a',
      text: '你动过我的申请表？',
      effects: { trust: -12, pressure: 12 },
      stateAfter: { trust: 38, pressure: 62, truth: 50 },
    })

    // 结算期间连点无效
    useStoryStore.getState().choose('c1b')
    expect(useStoryStore.getState().path).toHaveLength(1)
    expect(useStoryStore.getState().state).toEqual({ trust: 38, pressure: 62, truth: 50 })

    await vi.advanceTimersByTimeAsync(TIMING.choiceSettle - 1)
    expect(useStoryStore.getState().phase).toBe('stage')
    expect(mockStream).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    await vi.advanceTimersByTimeAsync(0)
    s = useStoryStore.getState()
    expect(s.phase).toBe('interlude')
    expect(s.actIndex).toBe(2)
    expect(s.beatIndex).toBe(0)
    expect(s.choosing).toBe(false)
    expect(s.story.acts).toHaveLength(1)
    expect(s.interlude?.status).toBe('running')
    expect(s.interlude?.draft).toContain('act-2')

    // 第二幕请求体：带上了状态、路径与上一幕摘要
    expect(calls().map((call) => call.stage)).toEqual(['act'])
    const act2Body = calls()[0].body as ActRequest
    expect(act2Body.index).toBe(2)
    expect(act2Body.state).toEqual({ trust: 38, pressure: 62, truth: 50 })
    expect(act2Body.path).toHaveLength(1)
    expect(act2Body.previousSummary).toContain(seed.story.acts[0].title)
    expect(act2Body.previousSummary).toContain('你动过我的申请表？')
    expect(act2Body.previousSummary.length).toBeLessThanOrEqual(200)
    expect(act2Body.brief).toEqual(seed.story.brief)
    expect(act2Body.cast).toEqual(seed.story.cast)
    expect(act2Body.outline).toEqual(seed.story.outline)

    // 最短 1.8s：差 1ms 仍在幕间
    await vi.advanceTimersByTimeAsync(TIMING.interludeMin - 1)
    expect(useStoryStore.getState().phase).toBe('interlude')
    expect(useStoryStore.getState().interlude?.status).toBe('running')

    await vi.advanceTimersByTimeAsync(1)
    await vi.advanceTimersByTimeAsync(0)
    s = useStoryStore.getState()
    expect(s.phase).toBe('stage')
    expect(s.actIndex).toBe(2)
    expect(s.beatIndex).toBe(0)
    expect(s.interlude).toBeNull()
    expect(s.story.acts.map((act) => act.index)).toEqual([1, 2])

    // 第二幕：信任 38 时 c2c 未解锁，只能选 c2a / c2b
    mockStream.mockClear()
    useStoryStore.getState().choose('c2c')
    expect(useStoryStore.getState().choosing).toBe(false)
    expect(mockStream).not.toHaveBeenCalled()

    useStoryStore.getState().choose('c2a')
    s = useStoryStore.getState()
    expect(s.state).toEqual({ trust: 38, pressure: 44, truth: 38 })
    expect(s.choosing).toBe(true)
    await crossInterlude()
    s = useStoryStore.getState()
    expect(s.phase).toBe('stage')
    expect(s.actIndex).toBe(3)
    expect(s.story.acts.map((act) => act.index)).toEqual([1, 2, 3])
    const act3Body = calls()[0].body as ActRequest
    expect(act3Body.index).toBe(3)
    expect(act3Body.path.map((entry) => entry.choiceId)).toEqual(['c1a', 'c2a'])
    expect(act3Body.previousSummary).toContain(seed.story.acts[1].title)
    expect(act3Body.previousSummary).toContain('签字，把这件事翻过去')

    // 第三幕末选 c3b：38 / 52 / 30 → 余温 → 结局请求
    mockStream.mockClear()
    useStoryStore.getState().choose('c3b')
    s = useStoryStore.getState()
    expect(s.phase).toBe('stage')
    expect(s.choosing).toBe(true)
    expect(s.state).toEqual({ trust: 38, pressure: 52, truth: 30 })
    expect(s.path.map((entry) => entry.choiceId)).toEqual(['c1a', 'c2a', 'c3b'])

    await vi.advanceTimersByTimeAsync(TIMING.choiceSettle)
    await vi.advanceTimersByTimeAsync(0)
    s = useStoryStore.getState()
    expect(calls().map((call) => call.stage)).toEqual(['ending'])
    const endingBody = calls()[0].body as EndingRequest
    expect(endingBody.archetype).toBe('余温')
    expect(endingBody.endingId).toBe('e_ember')
    expect(endingBody.path).toHaveLength(3)
    expect(endingBody.state).toEqual({ trust: 38, pressure: 52, truth: 30 })

    expect(s.phase).toBe('ending')
    expect(s.endingPending).toBe(false)
    expect(s.choosing).toBe(false)
    expect(s.ending).toMatchObject({ id: 'e_ember', archetype: '余温' })
    expect(s.story.ending?.id).toBe('e_ember')
    expect(s.story.acts).toHaveLength(3)
    expect(s.path).toHaveLength(3)
    expect(validateStory(s.story)).toEqual({ ok: true })
    expect(s.notice).toBeNull()
  })

  it('重演（restart）保留已生成的剧目，下一幕已存在时直接换幕；reset 回到首页与种子', async () => {
    await reachAct3()
    useStoryStore.getState().choose('c3b')
    await vi.advanceTimersByTimeAsync(TIMING.choiceSettle)
    await vi.advanceTimersByTimeAsync(0)
    const ended = useStoryStore.getState()
    expect(ended.phase).toBe('ending')
    expect(ended.ending?.id).toBe('e_ember')

    useStoryStore.getState().restart()
    let s = useStoryStore.getState()
    expect(s.phase).toBe('stage')
    expect(s.actIndex).toBe(1)
    expect(s.beatIndex).toBe(0)
    expect(s.state).toEqual(INITIAL_STATE)
    expect(s.path).toEqual([])
    expect(s.ending).toBeNull()
    expect(s.endingPending).toBe(false)
    expect(s.story.id).toBe(ended.story.id)
    expect(s.story.fallback).toBe(false)
    expect(s.story.acts).toHaveLength(3)

    // 三幕都在：选完直接换幕，不经过幕间
    mockStream.mockClear()
    useStoryStore.getState().choose('c1b')
    s = useStoryStore.getState()
    expect(s.actIndex).toBe(2)
    expect(s.beatIndex).toBe(0)
    expect(s.choosing).toBe(false)
    expect(s.phase).toBe('stage')
    expect(mockStream).not.toHaveBeenCalled()

    useStoryStore.getState().reset()
    s = useStoryStore.getState()
    expect(s.phase).toBe('home')
    expect(s.premise).toBe('')
    expect(s.tone).toBe('克制')
    expect(s.story.id).toBe(seed.story.id)
    expect(s.story.fallback).toBe(true)
    expect(INITIAL_STATE).toEqual(s.state)
  })
})

describe('store：排练失败与续跑', () => {
  it('选角失败后保留读本结果，重试从失败处续跑且不重复请求读本', async () => {
    let castFails = 1
    installDefault((stage) => {
      if (stage === 'cast' && castFails > 0) {
        castFails -= 1
        throw new ApiError('NETWORK', '无法连接服务')
      }
      return undefined
    })

    await useStoryStore.getState().start('天台传来琴声。', '悬疑')
    let s = useStoryStore.getState()
    expect(s.phase).toBe('rehearsal')
    expect(s.premise).toBe('天台传来琴声。')
    expect(s.tone).toBe('悬疑')
    expect(s.rehearsal?.status).toBe('error')
    expect(s.rehearsal?.stage).toBe('cast')
    expect(s.rehearsal?.brief).toEqual(seed.story.brief)
    expect(s.rehearsal?.cast).toBeNull()
    expect(s.rehearsal?.outline).toBeNull()
    expect(s.rehearsal?.error).toMatchObject({ code: 'NETWORK', message: '无法连接服务' })
    expect(s.story.fallback).toBe(true)
    expect(calls().map((call) => call.stage)).toEqual(['brief', 'cast'])

    mockStream.mockClear()
    await useStoryStore.getState().retryStage()
    s = useStoryStore.getState()
    expect(calls().map((call) => call.stage)).toEqual(['cast', 'outline', 'act'])
    expect(s.phase).toBe('stage')
    expect(s.rehearsal).toBeNull()
    expect(s.story.fallback).toBe(false)
    expect(s.story.brief).toEqual(seed.story.brief)
    expect(s.story.acts).toHaveLength(1)
    expect(s.story.premise).toBe('天台传来琴声。')
  })

  it('非失败状态下 retryStage 不做事', async () => {
    useStoryStore.getState().useSeed()
    await useStoryStore.getState().retryStage()
    expect(mockStream).not.toHaveBeenCalled()
    expect(useStoryStore.getState().phase).toBe('stage')
  })

  it('取消排练：回到首页并保留前提，迟到的响应被丢弃', async () => {
    const gate = deferred<unknown>()
    installDefault((stage) => {
      if (stage === 'brief') return gate.promise
      return undefined
    })
    const startPromise = useStoryStore.getState().start(' 雨夜，末班车。 ', '温暖')
    await vi.advanceTimersByTimeAsync(0)
    let s = useStoryStore.getState()
    expect(s.phase).toBe('rehearsal')
    expect(s.premise).toBe('雨夜，末班车。')
    expect(s.rehearsal?.stage).toBe('brief')

    useStoryStore.getState().cancelRehearsal()
    s = useStoryStore.getState()
    expect(s.phase).toBe('home')
    expect(s.premise).toBe('雨夜，末班车。')
    expect(s.tone).toBe('温暖')
    expect(s.rehearsal).toBeNull()

    // 迟到的读本响应不会推进流程
    gate.resolve(seed.story.brief)
    await startPromise
    await vi.advanceTimersByTimeAsync(5000)
    s = useStoryStore.getState()
    expect(s.phase).toBe('home')
    expect(s.rehearsal).toBeNull()
    expect(calls().map((call) => call.stage)).toEqual(['brief'])
  })
})

describe('store：幕间失败与重试', () => {
  it('下一幕连续两次失败 → 自动重试一次后进入错误态；重试按钮可恢复并进入下一幕', async () => {
    let failAct2 = true
    let act2Attempts = 0
    installDefault((stage, body) => {
      if (stage === 'act' && (body as ActRequest).index === 2) {
        act2Attempts += 1
        if (failAct2) throw new ApiError('LLM_TIMEOUT', '模型响应超时')
      }
      return undefined
    })

    await useStoryStore.getState().start(PREMISE, '克制')
    useStoryStore.getState().choose('c1a')
    await vi.advanceTimersByTimeAsync(TIMING.choiceSettle)
    await vi.advanceTimersByTimeAsync(0)
    expect(useStoryStore.getState().phase).toBe('interlude')
    // 失败后自动重试一次
    expect(act2Attempts).toBe(2)

    await vi.advanceTimersByTimeAsync(TIMING.interludeMin)
    await vi.advanceTimersByTimeAsync(0)
    let s = useStoryStore.getState()
    expect(s.phase).toBe('interlude')
    expect(s.actIndex).toBe(2)
    expect(s.interlude?.status).toBe('error')
    expect(s.interlude?.error).toMatchObject({ code: 'LLM_TIMEOUT', message: '模型响应超时' })
    expect(s.story.acts).toHaveLength(1)

    // 非错误态重试无效
    const runningBefore = s.interlude
    failAct2 = false
    const retryPromise = useStoryStore.getState().retryAct()
    await vi.advanceTimersByTimeAsync(0)
    s = useStoryStore.getState()
    expect(s.interlude).not.toBe(runningBefore)
    expect(s.interlude?.status).toBe('running')
    expect(s.interlude?.error).toBeNull()
    expect(s.phase).toBe('interlude')

    await vi.advanceTimersByTimeAsync(TIMING.interludeMin - 1)
    expect(useStoryStore.getState().phase).toBe('interlude')
    await vi.advanceTimersByTimeAsync(1)
    await vi.advanceTimersByTimeAsync(0)
    await retryPromise
    s = useStoryStore.getState()
    expect(s.phase).toBe('stage')
    expect(s.actIndex).toBe(2)
    expect(s.beatIndex).toBe(0)
    expect(s.interlude).toBeNull()
    expect(s.story.acts.map((act) => act.index)).toEqual([1, 2])
  })

  it('幕间失败后可选「用预置剧目继续」回到种子第一幕', async () => {
    installDefault((stage, body) => {
      if (stage === 'act' && (body as ActRequest).index === 2) throw new ApiError('LLM_HTTP', '模型服务异常')
      return undefined
    })
    await useStoryStore.getState().start(PREMISE, '克制')
    useStoryStore.getState().choose('c1a')
    await vi.advanceTimersByTimeAsync(TIMING.choiceSettle)
    await vi.advanceTimersByTimeAsync(0)
    await vi.advanceTimersByTimeAsync(TIMING.interludeMin)
    await vi.advanceTimersByTimeAsync(0)
    expect(useStoryStore.getState().interlude?.status).toBe('error')

    useStoryStore.getState().useSeed()
    const s = useStoryStore.getState()
    expect(s.phase).toBe('stage')
    expect(s.story.fallback).toBe(true)
    expect(s.story.id).toBe(seed.story.id)
    expect(s.actIndex).toBe(1)
    expect(s.beatIndex).toBe(0)
    expect(s.state).toEqual(INITIAL_STATE)
    expect(s.path).toEqual([])
    expect(s.interlude).toBeNull()
    expect(s.ending).toBeNull()
  })

  it('幕间进行中切到预置剧目：迟到的下一幕不会覆盖种子', async () => {
    const gate = deferred<unknown>()
    installDefault((stage, body) => {
      if (stage === 'act' && (body as ActRequest).index === 2) return gate.promise
      return undefined
    })
    await useStoryStore.getState().start(PREMISE, '克制')
    useStoryStore.getState().choose('c1a')
    await vi.advanceTimersByTimeAsync(TIMING.choiceSettle)
    await vi.advanceTimersByTimeAsync(0)
    expect(useStoryStore.getState().phase).toBe('interlude')

    useStoryStore.getState().useSeed()
    gate.resolve(seed.story.acts[1])
    await vi.advanceTimersByTimeAsync(TIMING.interludeMin + 100)
    const s = useStoryStore.getState()
    expect(s.phase).toBe('stage')
    expect(s.story.fallback).toBe(true)
    expect(s.story.id).toBe(seed.story.id)
    expect(s.actIndex).toBe(1)
    expect(s.story.acts).toHaveLength(3)
  })
})

describe('store：限流 429 自动重试一次', () => {
  it('首次 RATE_LIMITED 给出提示，按 Retry-After 等待后重试成功', async () => {
    let limited = true
    installDefault((stage) => {
      if (stage === 'brief' && limited) {
        limited = false
        throw new ApiError('RATE_LIMITED', '请求过于频繁', { status: 429, retryAfterSeconds: 8 })
      }
      return undefined
    })
    const p = useStoryStore.getState().start('雨夜。', '克制')
    await vi.advanceTimersByTimeAsync(0)
    let s = useStoryStore.getState()
    expect(s.phase).toBe('rehearsal')
    expect(s.rehearsal?.status).toBe('running')
    expect(s.notice).toBe(COPY.notices.rateLimited)
    expect(calls().map((call) => call.stage)).toEqual(['brief'])

    await vi.advanceTimersByTimeAsync(7999)
    expect(calls().map((call) => call.stage)).toEqual(['brief'])
    expect(useStoryStore.getState().phase).toBe('rehearsal')
    await vi.advanceTimersByTimeAsync(1)
    await p
    s = useStoryStore.getState()
    expect(calls().map((call) => call.stage)).toEqual(['brief', 'brief', 'cast', 'outline', 'act'])
    expect(s.phase).toBe('stage')
  })

  it('未带 Retry-After 时按默认 8s 等待', async () => {
    let limited = true
    installDefault((stage) => {
      if (stage === 'cast' && limited) {
        limited = false
        throw new ApiError('RATE_LIMITED', '请求过于频繁', { status: 429 })
      }
      return undefined
    })
    const p = useStoryStore.getState().start('雨夜。', '克制')
    await vi.advanceTimersByTimeAsync(0)
    await vi.advanceTimersByTimeAsync(0)
    expect(useStoryStore.getState().notice).toBe(COPY.notices.rateLimited)
    expect(calls().map((call) => call.stage)).toEqual(['brief', 'cast'])
    await vi.advanceTimersByTimeAsync(7999)
    expect(calls().map((call) => call.stage)).toEqual(['brief', 'cast'])
    await vi.advanceTimersByTimeAsync(1)
    await p
    expect(calls().map((call) => call.stage)).toEqual(['brief', 'cast', 'cast', 'outline', 'act'])
    expect(useStoryStore.getState().phase).toBe('stage')
  })
})

describe('store：结局失败 / 超时回退内置模板', () => {
  it('结局连续两次失败 → 使用内置结局模板并提示，故事仍通过整剧校验', async () => {
    let endingCalls = 0
    installDefault((stage) => {
      if (stage === 'ending') {
        endingCalls += 1
        throw new ApiError('LLM_HTTP', '模型服务异常')
      }
      return undefined
    })
    await reachAct3()
    useStoryStore.getState().choose('c3b')
    expect(useStoryStore.getState().choosing).toBe(true)
    await vi.advanceTimersByTimeAsync(TIMING.choiceSettle)
    await vi.advanceTimersByTimeAsync(0)

    const s = useStoryStore.getState()
    expect(endingCalls).toBe(2)
    expect(s.phase).toBe('ending')
    expect(s.endingPending).toBe(false)
    expect(s.choosing).toBe(false)
    expect(s.notice).toBe(COPY.notices.endingFallback)
    expect(s.ending).not.toBeNull()
    expect(s.ending?.id).toBe('e_ember')
    expect(s.ending?.archetype).toBe('余温')
    expect(s.ending?.beats).toHaveLength(3)
    expect(s.ending?.quote.length).toBeGreaterThan(0)
    expect(s.story.ending?.id).toBe('e_ember')
    const parsed = EndingSchema.parse(s.ending)
    const skeleton: Pick<EndingSkeleton, 'id' | 'archetype'> = { id: 'e_ember', archetype: '余温' }
    expect(validateEnding(parsed, s.story.cast, skeleton)).toEqual({ ok: true })
    expect(validateStory(s.story)).toEqual({ ok: true })

    // 轻提示 4s 后自动消失
    await vi.advanceTimersByTimeAsync(TIMING.notice)
    expect(useStoryStore.getState().notice).toBeNull()
  })

  it('结局请求挂起超过 5s → 落幕中幕布到时回退内置模板', async () => {
    installDefault((stage) => {
      if (stage === 'ending') return new Promise<never>(() => undefined)
      return undefined
    })
    await reachAct3()
    useStoryStore.getState().choose('c3b')
    await vi.advanceTimersByTimeAsync(TIMING.choiceSettle)
    await vi.advanceTimersByTimeAsync(0)

    let s = useStoryStore.getState()
    expect(s.phase).toBe('ending')
    expect(s.endingPending).toBe(true)
    expect(s.ending).toBeNull()
    expect(s.notice).toBeNull()

    await vi.advanceTimersByTimeAsync(TIMING.endingWait - 1)
    expect(useStoryStore.getState().endingPending).toBe(true)
    expect(useStoryStore.getState().ending).toBeNull()

    await vi.advanceTimersByTimeAsync(1)
    await vi.advanceTimersByTimeAsync(0)
    s = useStoryStore.getState()
    expect(s.endingPending).toBe(false)
    expect(s.ending?.id).toBe('e_ember')
    expect(s.ending?.archetype).toBe('余温')
    expect(s.story.ending?.id).toBe('e_ember')
    expect(s.notice).toBe(COPY.notices.endingFallback)
  })

  it('结局成功后不再触发超时回退', async () => {
    await reachAct3()
    useStoryStore.getState().choose('c3b')
    await vi.advanceTimersByTimeAsync(TIMING.choiceSettle)
    await vi.advanceTimersByTimeAsync(0)
    expect(useStoryStore.getState().endingPending).toBe(false)
    expect(useStoryStore.getState().notice).toBeNull()
    await vi.advanceTimersByTimeAsync(TIMING.endingWait + 1000)
    const s = useStoryStore.getState()
    expect(s.ending?.id).toBe('e_ember')
    expect(s.notice).toBeNull()
  })
})

describe('store：useSeed 与自填 Key 请求头', () => {
  it('useSeed 直接进入种子第一幕并载入四个预写结局', () => {
    useStoryStore.getState().useSeed()
    const s = useStoryStore.getState()
    expect(s.phase).toBe('stage')
    expect(s.story.fallback).toBe(true)
    expect(s.story.id).toBe(seed.story.id)
    expect(s.seedEndings).toHaveLength(seed.endings.length)
    expect(s.actIndex).toBe(1)
    expect(s.state).toEqual(INITIAL_STATE)
  })

  it('未保存 Key 时不带 x-llm-key 头；本机没有 window 时安全降级', async () => {
    await useStoryStore.getState().start('雨夜。', '克制')
    const options = mockStream.mock.calls[0]?.[2]
    expect(options?.headers).toBeUndefined()
  })
})
