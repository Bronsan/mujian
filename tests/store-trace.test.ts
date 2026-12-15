import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { INITIAL_STATE, TIMING, TRACE_MAX } from '@shared/constants'
import type { ActRequest, EndingRequest, TraceEntry } from '@shared/schema'
import { ApiError, streamStage } from '@/net/client'
import type { StageBodies, StageData, StageMeta, StageName } from '@/net/client'
import { COPY } from '@/lib/copy'
import { buildSession, parseSession } from '@/lib/session'
import { useStoryStore } from '@/store/useStoryStore'
import { seed } from './helpers/server-fixtures'

vi.mock('@/net/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/net/client')>()
  return { ...actual, streamStage: vi.fn() }
})

const mockStream = vi.mocked(streamStage)

interface Reply {
  data: unknown
  meta?: Partial<StageMeta>
  deltas?: string[]
}

type Handler = (stage: StageName, body: StageBodies[StageName]) => Reply | Promise<never>

function defaultReply(stage: StageName, body: StageBodies[StageName]): Reply {
  if (stage === 'brief') {
    return {
      data: seed.story.brief,
      meta: { ms: 420, attempts: 1, model: 'mock-a', promptVersion: 'p1' },
      deltas: ['  {"title":"夜半', '琴声"}\n'],
    }
  }
  if (stage === 'cast') {
    return {
      data: seed.story.cast,
      meta: { ms: 1300, attempts: 2, model: 'mock-a', promptVersion: 'p1' },
      deltas: ['{"items":['],
    }
  }
  if (stage === 'outline') {
    return {
      data: seed.story.outline,
      meta: { ms: 800, attempts: 1, model: 'mock-b', promptVersion: 'p2' },
      deltas: ['{"title":"大纲"}'],
    }
  }
  if (stage === 'act') {
    const index = (body as ActRequest).index
    return {
      data: seed.story.acts[index - 1],
      meta: { ms: 2100, attempts: 1, model: 'mock-b', promptVersion: 'p2' },
      deltas: [`{"id":"act-${index}"`],
    }
  }
  const endingId = (body as EndingRequest).endingId
  return {
    data: seed.endings.find((item) => item.id === endingId) ?? seed.endings[0],
    meta: { ms: 1700, attempts: 1, model: 'mock-c', promptVersion: 'p3' },
    deltas: ['{"id":"ending"'],
  }
}

let handler: Handler = defaultReply

function install(): void {
  mockStream.mockImplementation(((stage: StageName, body: StageBodies[StageName], options?: { onDelta?: (text: string) => void }) => {
    const reply = handler(stage, body)
    if (reply instanceof Promise) return reply
    for (const chunk of reply.deltas ?? []) options?.onDelta?.(chunk)
    return Promise.resolve({
      data: reply.data as StageData[StageName],
      meta: { ms: 100, attempts: 1, model: 'mock', promptVersion: 'test', ...reply.meta },
    })
  }) as unknown as typeof streamStage)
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
  expect(useStoryStore.getState().phase).toBe('stage')
  expect(useStoryStore.getState().actIndex).toBe(3)
}

beforeEach(() => {
  vi.useFakeTimers()
  mockStream.mockReset()
  handler = defaultReply
  install()
  useStoryStore.getState().reset()
})

afterEach(() => {
  useStoryStore.getState().reset()
  vi.useRealTimers()
})

describe('store：生成轨迹记录', () => {
  it('start → 第一幕：读本/选角/分幕/第一幕各记一条 ok，含耗时、重试次数、模型、提示词版本与原始输出摘要', async () => {
    await useStoryStore.getState().start(PREMISE, '克制')
    const s = useStoryStore.getState()
    expect(s.phase).toBe('stage')
    expect(s.trace).toHaveLength(4)
    expect(s.trace.map((entry) => entry.stage)).toEqual(['brief', 'cast', 'outline', 'act'])
    expect(s.trace[3].actIndex).toBe(1)
    for (const entry of s.trace) {
      expect(entry.outcome).toBe('ok')
      expect(entry.id).toMatch(/^t\d+$/)
      expect(entry.at).toBeGreaterThan(0)
    }
    expect(new Set(s.trace.map((entry) => entry.id)).size).toBe(4)

    expect(s.trace[0]).toMatchObject({
      stage: 'brief',
      ms: 420,
      attempts: 1,
      model: 'mock-a',
      promptVersion: 'p1',
      excerpt: '{"title":"夜半琴声"}',
    })
    expect(s.trace[1]).toMatchObject({
      stage: 'cast',
      ms: 1300,
      attempts: 2,
      excerpt: '{"items":[',
    })
    expect(s.trace[2]).toMatchObject({ stage: 'outline', ms: 800, attempts: 1, excerpt: '{"title":"大纲"}' })
    expect(s.trace[3]).toMatchObject({ stage: 'act', actIndex: 1, ms: 2100, excerpt: '{"id":"act-1"' })
  })

  it('幕间写下一幕成功后追加一条 act 轨迹，摘要来自实时流式输出', async () => {
    await useStoryStore.getState().start(PREMISE, '克制')
    useStoryStore.getState().choose('c1a')
    await crossInterlude()
    const s = useStoryStore.getState()
    expect(s.phase).toBe('stage')
    expect(s.actIndex).toBe(2)
    expect(s.trace).toHaveLength(5)
    expect(s.trace[4]).toMatchObject({
      stage: 'act',
      actIndex: 2,
      outcome: 'ok',
      ms: 2100,
      excerpt: '{"id":"act-2"',
    })
  })

  it('排练失败记一条 error；retryStage 从失败处续跑后追加 ok，不重复已经成功的读本', async () => {
    let failCast = true
    handler = (stage, body) => {
      if (stage === 'cast' && failCast) throw new ApiError('NETWORK', '无法连接服务，请检查网络')
      return defaultReply(stage, body)
    }
    await useStoryStore.getState().start(PREMISE, '克制')
    let s = useStoryStore.getState()
    expect(s.phase).toBe('rehearsal')
    expect(s.rehearsal?.status).toBe('error')
    expect(s.rehearsal?.stage).toBe('cast')
    expect(s.trace).toHaveLength(2)
    expect(s.trace[0]).toMatchObject({ stage: 'brief', outcome: 'ok' })
    expect(s.trace[1]).toMatchObject({
      stage: 'cast',
      outcome: 'error',
      attempts: 1,
      excerpt: '',
      error: '无法连接服务，请检查网络',
    })
    expect(s.trace[1].ms).toBeGreaterThanOrEqual(0)

    failCast = false
    await useStoryStore.getState().retryStage()
    s = useStoryStore.getState()
    expect(s.phase).toBe('stage')
    expect(s.trace.map((entry) => `${entry.stage}:${entry.outcome}`)).toEqual([
      'brief:ok',
      'cast:error',
      'cast:ok',
      'outline:ok',
      'act:ok',
    ])
    expect(mockStream.mock.calls.map(([stage]) => stage)).toEqual(['brief', 'cast', 'cast', 'outline', 'act'])
  })

  it('幕间连续两次失败各记一条 error；retryAct 成功后追加 ok', async () => {
    let failAct2 = true
    let act2Attempts = 0
    handler = (stage, body) => {
      if (stage === 'act' && (body as ActRequest).index === 2) {
        act2Attempts += 1
        if (failAct2) throw new ApiError('LLM_TIMEOUT', '模型响应超时')
      }
      return defaultReply(stage, body)
    }
    await useStoryStore.getState().start(PREMISE, '克制')
    useStoryStore.getState().choose('c1a')
    await vi.advanceTimersByTimeAsync(TIMING.choiceSettle)
    await vi.advanceTimersByTimeAsync(0)
    expect(useStoryStore.getState().phase).toBe('interlude')
    expect(act2Attempts).toBe(2)
    await vi.advanceTimersByTimeAsync(TIMING.interludeMin)
    await vi.advanceTimersByTimeAsync(0)

    let s = useStoryStore.getState()
    expect(s.interlude?.status).toBe('error')
    expect(s.trace).toHaveLength(6)
    expect(s.trace.slice(4).map((entry) => [entry.stage, entry.actIndex, entry.outcome, entry.error])).toEqual([
      ['act', 2, 'error', '模型响应超时'],
      ['act', 2, 'error', '模型响应超时'],
    ])

    failAct2 = false
    const retryPromise = useStoryStore.getState().retryAct()
    await vi.advanceTimersByTimeAsync(TIMING.interludeMin)
    await vi.advanceTimersByTimeAsync(0)
    await retryPromise
    s = useStoryStore.getState()
    expect(s.phase).toBe('stage')
    expect(s.actIndex).toBe(2)
    expect(s.trace).toHaveLength(7)
    expect(s.trace[6]).toMatchObject({ stage: 'act', actIndex: 2, outcome: 'ok', excerpt: '{"id":"act-2"' })
  })

  it('结局连续两次失败：两条 error + 一条 fallback（2 次尝试），改用内置模板并轻提示', async () => {
    handler = (stage, body) => {
      if (stage === 'ending') throw new ApiError('LLM_HTTP', '模型服务异常')
      return defaultReply(stage, body)
    }
    await reachAct3()
    const before = useStoryStore.getState().trace.length
    expect(before).toBe(6)

    useStoryStore.getState().choose('c3b')
    await vi.advanceTimersByTimeAsync(TIMING.choiceSettle)
    await vi.advanceTimersByTimeAsync(0)
    const s = useStoryStore.getState()
    expect(s.phase).toBe('ending')
    expect(s.endingPending).toBe(false)
    expect(s.ending?.id).toBe('e_ember')
    expect(s.notice).toBe(COPY.notices.endingFallback)
    expect(s.trace).toHaveLength(before + 3)
    const tail = s.trace.slice(before)
    expect(tail.map((entry) => [entry.stage, entry.outcome])).toEqual([
      ['ending', 'error'],
      ['ending', 'error'],
      ['ending', 'fallback'],
    ])
    expect(tail[0].error).toBe('模型服务异常')
    expect(tail[1].error).toBe('模型服务异常')
    expect(tail[2]).toMatchObject({
      stage: 'ending',
      outcome: 'fallback',
      attempts: 2,
      excerpt: '',
      error: COPY.director.endingFallbackReason,
    })
  })

  it('结局等待超时：记一条 fallback（1 次尝试，超时原因）', async () => {
    handler = (stage, body) => {
      if (stage === 'ending') return new Promise<never>(() => undefined)
      return defaultReply(stage, body)
    }
    await reachAct3()
    const before = useStoryStore.getState().trace.length
    useStoryStore.getState().choose('c3b')
    await vi.advanceTimersByTimeAsync(TIMING.choiceSettle)
    await vi.advanceTimersByTimeAsync(0)
    expect(useStoryStore.getState().endingPending).toBe(true)

    await vi.advanceTimersByTimeAsync(TIMING.endingWait)
    await vi.advanceTimersByTimeAsync(0)
    const s = useStoryStore.getState()
    expect(s.endingPending).toBe(false)
    expect(s.ending?.id).toBe('e_ember')
    expect(s.trace).toHaveLength(before + 1)
    expect(s.trace[before]).toMatchObject({
      stage: 'ending',
      outcome: 'fallback',
      attempts: 1,
      error: COPY.director.endingTimeout,
    })
  })
})

describe('store：导演开关、降级出口与轨迹生命周期', () => {
  it('toggleDirector 开关与幂等', () => {
    expect(useStoryStore.getState().directorOpen).toBe(false)
    useStoryStore.getState().toggleDirector()
    expect(useStoryStore.getState().directorOpen).toBe(true)
    useStoryStore.getState().toggleDirector(true)
    expect(useStoryStore.getState().directorOpen).toBe(true)
    useStoryStore.getState().toggleDirector(false)
    expect(useStoryStore.getState().directorOpen).toBe(false)
    useStoryStore.getState().toggleDirector(false)
    expect(useStoryStore.getState().directorOpen).toBe(false)
    useStoryStore.getState().toggleDirector()
    expect(useStoryStore.getState().directorOpen).toBe(true)
  })

  it('useSeedFallback：切到预置剧目并轻提示，保留失败轨迹', async () => {
    handler = (stage, body) => {
      if (stage === 'brief') throw new ApiError('NETWORK', '无法连接服务')
      return defaultReply(stage, body)
    }
    await useStoryStore.getState().start(PREMISE, '克制')
    expect(useStoryStore.getState().phase).toBe('rehearsal')
    expect(useStoryStore.getState().trace).toHaveLength(1)
    expect(useStoryStore.getState().trace[0]).toMatchObject({ stage: 'brief', outcome: 'error' })

    useStoryStore.getState().useSeedFallback()
    const s = useStoryStore.getState()
    expect(s.phase).toBe('stage')
    expect(s.story.fallback).toBe(true)
    expect(s.story.id).toBe(seed.story.id)
    expect(s.notice).toBe(COPY.notices.seedFallback)
    expect(s.trace).toHaveLength(1)
    expect(s.trace[0].outcome).toBe('error')
  })

  it('再次 start 清空上一轮轨迹；reset 清空轨迹并关闭导演', async () => {
    await useStoryStore.getState().start(PREMISE, '克制')
    expect(useStoryStore.getState().trace).toHaveLength(4)
    await useStoryStore.getState().start(PREMISE, '温暖')
    expect(useStoryStore.getState().trace).toHaveLength(4)

    useStoryStore.getState().toggleDirector(true)
    expect(useStoryStore.getState().directorOpen).toBe(true)
    useStoryStore.getState().reset()
    const s = useStoryStore.getState()
    expect(s.phase).toBe('home')
    expect(s.trace).toEqual([])
    expect(s.directorOpen).toBe(false)
  })

  it('restart 保留轨迹与导演开关', async () => {
    await reachAct3()
    useStoryStore.getState().choose('c3b')
    await vi.advanceTimersByTimeAsync(TIMING.choiceSettle)
    await vi.advanceTimersByTimeAsync(0)
    const s = useStoryStore.getState()
    expect(s.phase).toBe('ending')
    const traceBefore = s.trace
    expect(traceBefore).toHaveLength(7)
    expect(traceBefore[6]).toMatchObject({ stage: 'ending', outcome: 'ok', excerpt: '{"id":"ending"' })

    useStoryStore.getState().toggleDirector(true)
    useStoryStore.getState().restart()
    const after = useStoryStore.getState()
    expect(after.phase).toBe('stage')
    expect(after.actIndex).toBe(1)
    expect(after.trace).toBe(traceBefore)
    expect(after.directorOpen).toBe(true)
  })
})

describe('store：轨迹持久化（buildSession / parseSession / resume）', () => {
  function makeTrace(count: number): TraceEntry[] {
    return Array.from({ length: count }, (_, index) => ({
      id: `x${index}`,
      stage: 'brief' as const,
      outcome: 'ok' as const,
      ms: 10,
      attempts: 1,
      excerpt: 'x',
      at: 1000 + index,
    }))
  }

  function sourceWith(trace?: TraceEntry[]): Parameters<typeof buildSession>[0] {
    return {
      phase: 'stage',
      premise: PREMISE,
      tone: '克制',
      story: seed.story,
      seedEndings: seed.endings,
      actIndex: 1,
      beatIndex: 0,
      state: { ...INITIAL_STATE },
      path: [],
      ending: null,
      choosing: false,
      ...(trace !== undefined ? { trace } : {}),
    }
  }

  it('buildSession 带上 trace 并截到 TRACE_MAX；缺省时为空数组', () => {
    const session = buildSession(sourceWith(makeTrace(TRACE_MAX + 5)), 5000)
    expect(session).not.toBeNull()
    expect(session?.trace).toHaveLength(TRACE_MAX)
    expect(session?.trace?.[0].id).toBe('x5')
    expect(session?.trace?.[TRACE_MAX - 1].id).toBe(`x${TRACE_MAX + 4}`)

    const empty = buildSession(sourceWith(), 5000)
    expect(empty?.trace).toEqual([])
  })

  it('旧存档缺少 trace 字段仍可解析，默认空数组', () => {
    const built = buildSession(sourceWith(makeTrace(2)), 5000)
    const raw = JSON.parse(JSON.stringify(built)) as Record<string, unknown>
    delete raw.trace
    const result = parseSession(JSON.stringify(raw))
    expect(result.discarded).toBe(false)
    expect(result.session?.trace).toEqual([])
    expect(result.session?.story.id).toBe(seed.story.id)
  })

  it('resume 恢复存档中的轨迹；旧存档恢复为空轨迹', () => {
    const session = buildSession(sourceWith(makeTrace(3)), 5000)
    expect(session).not.toBeNull()
    if (!session) return
    useStoryStore.setState({ saved: session })
    useStoryStore.getState().resume()
    expect(useStoryStore.getState().phase).toBe('stage')
    expect(useStoryStore.getState().trace).toEqual(session.trace)

    const legacyRaw = JSON.stringify({ ...JSON.parse(JSON.stringify(session)), trace: undefined })
    const legacy = parseSession(legacyRaw).session
    expect(legacy).not.toBeNull()
    if (!legacy) return
    useStoryStore.setState({ saved: legacy })
    useStoryStore.getState().resume()
    expect(useStoryStore.getState().trace).toEqual([])
  })
})
