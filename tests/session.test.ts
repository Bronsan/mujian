import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { INITIAL_STATE, SESSION_DEBOUNCE, SESSION_VERSION, TIMING } from '@shared/constants'
import type { ActRequest, PathEntry, StateMap, Story } from '@shared/schema'
import { applyEffects } from '@/engine/state'
import { COPY } from '@/lib/copy'
import { SavedSessionSchema, buildSession, parseSession } from '@/lib/session'
import type { SessionSource } from '@/lib/session'
import { STORAGE_KEYS } from '@/lib/storage'
import { seed } from './helpers/server-fixtures'

vi.mock('@/net/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/net/client')>()
  return { ...actual, streamStage: vi.fn() }
})

const META = { ms: 1, attempts: 1, model: 'mock', promptVersion: 'test' } as const

/* ------------------------------------------------------------------ */
/* 纯函数：buildSession / parseSession                                  */
/* ------------------------------------------------------------------ */

function buildPath(picks: Array<[1 | 2 | 3, string]>): { path: PathEntry[]; state: StateMap } {
  let state: StateMap = { ...INITIAL_STATE }
  const path = picks.map(([actIndex, choiceId]) => {
    const act = seed.story.acts.find((item) => item.index === actIndex)
    const choice = act?.choices.find((item) => item.id === choiceId)
    if (!choice) throw new Error(`seed 缺少选项 ${actIndex}/${choiceId}`)
    state = applyEffects(state, choice.effects)
    return {
      actIndex,
      choiceId: choice.id,
      text: choice.text,
      effects: Object.fromEntries(choice.effects.map((effect) => [effect.key, effect.delta])),
      stateAfter: state,
    }
  })
  return { path, state }
}

function makeSource(patch: Partial<SessionSource> = {}): SessionSource {
  return {
    phase: 'stage',
    premise: '雨夜十一点的琴房',
    tone: '克制',
    story: seed.story,
    seedEndings: seed.endings,
    actIndex: 1,
    beatIndex: 0,
    state: { ...INITIAL_STATE },
    path: [],
    ending: null,
    choosing: false,
    ...patch,
  }
}

function mustBuild(source: SessionSource, savedAt: number): NonNullable<ReturnType<typeof buildSession>> {
  const session = buildSession(source, savedAt)
  if (!session) throw new Error('期望得到合法存档')
  return session
}

describe('buildSession', () => {
  it('舞台阶段：打包版本、时间、前提、剧目与运行时', () => {
    const session = buildSession(makeSource(), 1765000000000)
    expect(session).not.toBeNull()
    expect(session?.version).toBe(SESSION_VERSION)
    expect(session?.savedAt).toBe(1765000000000)
    expect(session?.premise).toBe('雨夜十一点的琴房')
    expect(session?.tone).toBe('克制')
    expect(session?.runtime).toEqual({ phase: 'stage', actIndex: 1, beatIndex: 0, state: INITIAL_STATE, path: [] })
    expect(session?.ending).toBeNull()
    expect(session?.seedEndings).toHaveLength(seed.endings.length)
    expect(session?.story.brief.title).toBe('夜半琴声')
  })

  it('存档是快照：之后再改 path / seedEndings 数组不影响已建存档', () => {
    const path: PathEntry[] = []
    const seedEndings = [...seed.endings]
    const session = mustBuild(makeSource({ path, seedEndings }), 1)
    path.push(...buildPath([[1, 'c1a']]).path)
    seedEndings.pop()
    expect(session.runtime.path).toHaveLength(0)
    expect(session.seedEndings).toHaveLength(seed.endings.length)
  })

  it('选择结算中、或不在舞台/幕间/结局阶段：返回 null', () => {
    expect(buildSession(makeSource({ choosing: true }), 1)).toBeNull()
    expect(buildSession(makeSource({ phase: 'home' }), 1)).toBeNull()
    expect(buildSession(makeSource({ phase: 'rehearsal' }), 1)).toBeNull()
    expect(buildSession(makeSource({ phase: 'choosing' }), 1)).toBeNull()
  })

  it('舞台不变量：幕次与路径长度不符、节拍越界、带结局、状态与路径不一致 → null', () => {
    expect(buildSession(makeSource({ actIndex: 2 }), 1)).toBeNull()
    expect(buildSession(makeSource({ beatIndex: seed.story.acts[0].beats.length }), 1)).toBeNull()
    expect(buildSession(makeSource({ ending: seed.endings[0] }), 1)).toBeNull()
    expect(buildSession(makeSource({ state: { trust: 50, pressure: 50, truth: 49 } }), 1)).toBeNull()
    // 第二幕路径必须恰好 1 项
    const twoSteps = buildPath([[1, 'c1a'], [2, 'c2a']])
    expect(buildSession(makeSource({ actIndex: 2, beatIndex: 0, state: twoSteps.state, path: twoSteps.path }), 1)).toBeNull()
  })

  it('舞台第二幕：路径 1 项且状态一致 → 有效', () => {
    const { path, state } = buildPath([[1, 'c1a']])
    const session = buildSession(makeSource({ actIndex: 2, beatIndex: 3, state, path }), 1)
    expect(session?.runtime.actIndex).toBe(2)
    expect(session?.runtime.beatIndex).toBe(3)
    expect(session?.runtime.path).toHaveLength(1)
  })

  it('幕间：仅第二/三幕前，路径长度 = 幕次 - 1，节拍必须为 0 且不带结局', () => {
    const { path, state } = buildPath([[1, 'c1a']])
    const ok = buildSession(makeSource({ phase: 'interlude', actIndex: 2, beatIndex: 0, state, path }), 1)
    expect(ok?.runtime.phase).toBe('interlude')
    expect(ok?.ending).toBeNull()
    expect(buildSession(makeSource({ phase: 'interlude', actIndex: 1, state: INITIAL_STATE, path: [] }), 1)).toBeNull()
    expect(buildSession(makeSource({ phase: 'interlude', actIndex: 2, beatIndex: 1, state, path }), 1)).toBeNull()
    expect(buildSession(makeSource({ phase: 'interlude', actIndex: 3, beatIndex: 0, state, path }), 1)).toBeNull()
    expect(
      buildSession(makeSource({ phase: 'interlude', actIndex: 2, beatIndex: 0, state, path, ending: seed.endings[0] }), 1),
    ).toBeNull()
  })

  it('结局：第三幕末、三次选择；ending 可为 null（结局请求中）', () => {
    const { path, state } = buildPath([
      [1, 'c1a'],
      [2, 'c2a'],
      [3, 'c3b'],
    ])
    const ending = seed.endings.find((item) => item.archetype === '余温')
    const lastBeat = seed.story.acts[2].beats.length - 1
    const ok = buildSession(makeSource({ phase: 'ending', actIndex: 3, beatIndex: lastBeat, state, path, ending: ending ?? null }), 1)
    expect(ok?.ending?.title).toBe('余温')
    const pending = buildSession(makeSource({ phase: 'ending', actIndex: 3, beatIndex: lastBeat, state, path, ending: null }), 1)
    expect(pending).not.toBeNull()
    expect(pending?.ending).toBeNull()
    expect(buildSession(makeSource({ phase: 'ending', actIndex: 2, beatIndex: 0, state, path, ending: ending ?? null }), 1)).toBeNull()
    const short = buildPath([
      [1, 'c1a'],
      [2, 'c2a'],
    ])
    expect(
      buildSession(makeSource({ phase: 'ending', actIndex: 3, beatIndex: 0, state: short.state, path: short.path, ending: null }), 1),
    ).toBeNull()
  })
})

describe('parseSession', () => {
  it('null / 空串：无存档且不提示丢弃', () => {
    expect(parseSession(null)).toEqual({ session: null, discarded: false })
    expect(parseSession('')).toEqual({ session: null, discarded: false })
  })

  it('损坏 JSON / 缺字段 / 版本不匹配 / 阶段非法 / 不变量违例：丢弃', () => {
    expect(parseSession('{not json')).toEqual({ session: null, discarded: true })
    expect(parseSession('{}')).toEqual({ session: null, discarded: true })
    const session = mustBuild(makeSource(), 1)
    expect(parseSession(JSON.stringify({ ...session, version: 0 }))).toEqual({ session: null, discarded: true })
    expect(parseSession(JSON.stringify({ ...session, version: SESSION_VERSION + 1 }))).toEqual({ session: null, discarded: true })
    expect(
      parseSession(JSON.stringify({ ...session, runtime: { ...session.runtime, phase: 'home' } })),
    ).toEqual({ session: null, discarded: true })
    expect(
      parseSession(JSON.stringify({ ...session, runtime: { ...session.runtime, beatIndex: 99 } })),
    ).toEqual({ session: null, discarded: true })
    expect(parseSession(JSON.stringify({ ...session, runtime: { ...session.runtime, state: { trust: 1, pressure: 50, truth: 50 } } }))).toEqual({
      session: null,
      discarded: true,
    })
  })

  it('合法存档往返解析，内容一致', () => {
    const session = mustBuild(makeSource(), 123456789)
    const result = parseSession(JSON.stringify(session))
    expect(result.discarded).toBe(false)
    expect(result.session).toEqual(session)
    expect(SavedSessionSchema.parse(JSON.parse(JSON.stringify(session))).runtime.phase).toBe('stage')
  })
})

/* ------------------------------------------------------------------ */
/* 浏览器环境下的 store 持久化（window + localStorage + fake timers）      */
/* ------------------------------------------------------------------ */

interface FakeStorage {
  storage: Storage
  data: Map<string, string>
  failWrites: boolean
}

function makeStorage(): FakeStorage {
  const data = new Map<string, string>()
  const fake: FakeStorage = {
    data,
    failWrites: false,
    storage: {
      get length() {
        return data.size
      },
      clear: () => {
        data.clear()
      },
      getItem: (key: string) => (data.has(key) ? (data.get(key) as string) : null),
      key: (index: number) => Array.from(data.keys())[index] ?? null,
      removeItem: (key: string) => {
        data.delete(key)
      },
      setItem: (key: string, value: string) => {
        if (fake.failWrites) throw new Error('QuotaExceededError')
        data.set(key, String(value))
      },
    },
  }
  return fake
}

/** 以「浏览器环境」重新加载 store 模块：模块加载时读取 window.location 与本地存档、并安装持久化订阅。 */
async function loadStore(storage: Storage): Promise<typeof import('@/store/useStoryStore')['useStoryStore']> {
  vi.stubGlobal('window', { localStorage: storage, location: { search: '' } })
  vi.resetModules()
  const mod = await import('@/store/useStoryStore')
  return mod.useStoryStore
}

type StreamStageMock = ReturnType<typeof vi.mocked<typeof import('@/net/client').streamStage>>

/** 取 store 同一份（刚被 resetModules 后的）net/client mock。 */
async function getStreamMock(): Promise<StreamStageMock> {
  const net = await import('@/net/client')
  const mock = vi.mocked(net.streamStage)
  // mock 工厂在 resetModules 后仍复用同一个 vi.fn，先清掉上一个用例留下的调用记录
  mock.mockReset()
  return mock
}

function installStream(mock: StreamStageMock, handler: (stage: string, body: Record<string, unknown>) => unknown): void {
  const impl = async (stage: string, body: Record<string, unknown>) => ({
    data: handler(stage, body),
    meta: META,
  })
  mock.mockImplementation(impl as unknown as typeof import('@/net/client').streamStage)
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('store 持久化与恢复', () => {
  it('舞台阶段：连续变化合并为一次写盘（500ms debounce），并更新 saved', async () => {
    const local = makeStorage()
    const useStoryStore = await loadStore(local.storage)
    expect(useStoryStore.getState().phase).toBe('home')
    expect(useStoryStore.getState().saved).toBeNull()

    useStoryStore.getState().useSeed()
    useStoryStore.getState().advanceBeat()
    useStoryStore.getState().advanceBeat()
    expect(useStoryStore.getState().beatIndex).toBe(2)

    await vi.advanceTimersByTimeAsync(SESSION_DEBOUNCE - 1)
    expect(local.data.has(STORAGE_KEYS.session)).toBe(false)
    expect(useStoryStore.getState().saved).toBeNull()

    await vi.advanceTimersByTimeAsync(1)
    const parsed = parseSession(local.data.get(STORAGE_KEYS.session) ?? null)
    expect(parsed.discarded).toBe(false)
    expect(parsed.session?.runtime.phase).toBe('stage')
    expect(parsed.session?.runtime.beatIndex).toBe(2)
    expect(parsed.session?.story.brief.title).toBe('夜半琴声')
    expect(parsed.session?.savedAt).toBe(Date.now())
    expect(useStoryStore.getState().saved?.runtime.beatIndex).toBe(2)
    expect(useStoryStore.getState().saved?.runtime.phase).toBe('stage')
    useStoryStore.getState().reset()
  })

  it('选择结算中（choosing）不落盘', async () => {
    const local = makeStorage()
    const useStoryStore = await loadStore(local.storage)
    useStoryStore.getState().useSeed()
    await vi.advanceTimersByTimeAsync(SESSION_DEBOUNCE)
    expect(local.data.has(STORAGE_KEYS.session)).toBe(true)

    local.data.clear()
    useStoryStore.setState({ choosing: true })
    useStoryStore.setState({ beatIndex: 3 })
    await vi.advanceTimersByTimeAsync(SESSION_DEBOUNCE * 2)
    expect(local.data.has(STORAGE_KEYS.session)).toBe(false)
    useStoryStore.getState().reset()
  })

  it('reset 清空存档与 saved', async () => {
    const local = makeStorage()
    const useStoryStore = await loadStore(local.storage)
    useStoryStore.getState().useSeed()
    await vi.advanceTimersByTimeAsync(SESSION_DEBOUNCE)
    expect(local.data.has(STORAGE_KEYS.session)).toBe(true)
    expect(useStoryStore.getState().saved).not.toBeNull()

    useStoryStore.getState().reset()
    expect(local.data.has(STORAGE_KEYS.session)).toBe(false)
    expect(useStoryStore.getState().saved).toBeNull()
    expect(useStoryStore.getState().sessionDiscarded).toBe(false)
    expect(useStoryStore.getState().phase).toBe('home')
    // reset 之后不再写盘
    await vi.advanceTimersByTimeAsync(SESSION_DEBOUNCE * 2)
    expect(local.data.has(STORAGE_KEYS.session)).toBe(false)
  })

  it('写盘失败：只提示一次「本次进度只保存在当前页面」，进度仍在内存', async () => {
    const local = makeStorage()
    local.failWrites = true
    const useStoryStore = await loadStore(local.storage)
    useStoryStore.getState().useSeed()
    await vi.advanceTimersByTimeAsync(SESSION_DEBOUNCE)
    expect(useStoryStore.getState().saved).toBeNull()
    expect(useStoryStore.getState().notice).toBe(COPY.notices.storageFailed)
    expect(useStoryStore.getState().phase).toBe('stage')

    // 提示 4s 后消失；之后再次写盘失败不重复提示
    await vi.advanceTimersByTimeAsync(TIMING.notice)
    expect(useStoryStore.getState().notice).toBeNull()
    useStoryStore.getState().advanceBeat()
    await vi.advanceTimersByTimeAsync(SESSION_DEBOUNCE)
    expect(useStoryStore.getState().notice).toBeNull()
    expect(useStoryStore.getState().beatIndex).toBe(1)
    useStoryStore.getState().reset()
  })

  it('localStorage 不可用（访问即抛错）：启动不崩，写盘失败给出一次提示', async () => {
    const fakeWindow = {}
    Object.defineProperty(fakeWindow, 'localStorage', {
      get() {
        throw new Error('SecurityError')
      },
    })
    Object.defineProperty(fakeWindow, 'location', { value: { search: '' } })
    vi.stubGlobal('window', fakeWindow)
    vi.resetModules()
    const { useStoryStore } = await import('@/store/useStoryStore')
    expect(useStoryStore.getState().saved).toBeNull()
    expect(useStoryStore.getState().sessionDiscarded).toBe(false)
    useStoryStore.getState().useSeed()
    await vi.advanceTimersByTimeAsync(SESSION_DEBOUNCE)
    expect(useStoryStore.getState().notice).toBe(COPY.notices.storageFailed)
    useStoryStore.getState().reset()
  })

  it('启动读到损坏存档：丢弃、清除 key、sessionDiscarded=true', async () => {
    const local = makeStorage()
    local.data.set(STORAGE_KEYS.session, '{broken')
    const useStoryStore = await loadStore(local.storage)
    expect(useStoryStore.getState().saved).toBeNull()
    expect(useStoryStore.getState().sessionDiscarded).toBe(true)
    expect(local.data.has(STORAGE_KEYS.session)).toBe(false)
  })

  it('启动读到旧版本存档：同样丢弃并清 key', async () => {
    const local = makeStorage()
    const session = mustBuild(makeSource(), 1)
    local.data.set(STORAGE_KEYS.session, JSON.stringify({ ...session, version: SESSION_VERSION - 1 }))
    const useStoryStore = await loadStore(local.storage)
    expect(useStoryStore.getState().saved).toBeNull()
    expect(useStoryStore.getState().sessionDiscarded).toBe(true)
    expect(local.data.has(STORAGE_KEYS.session)).toBe(false)
  })

  it('启动读取已保存的舞台进度；resume 回到原幕原节拍', async () => {
    const local = makeStorage()
    const { path, state } = buildPath([[1, 'c1a']])
    const saved = mustBuild(makeSource({ actIndex: 2, beatIndex: 3, state, path }), 1700000000000)
    local.data.set(STORAGE_KEYS.session, JSON.stringify(saved))

    const useStoryStore = await loadStore(local.storage)
    expect(useStoryStore.getState().phase).toBe('home')
    expect(useStoryStore.getState().sessionDiscarded).toBe(false)
    expect(useStoryStore.getState().saved?.runtime.beatIndex).toBe(3)

    useStoryStore.getState().resume()
    const current = useStoryStore.getState()
    expect(current.phase).toBe('stage')
    expect(current.actIndex).toBe(2)
    expect(current.beatIndex).toBe(3)
    expect(current.path).toHaveLength(1)
    expect(current.state).toEqual(state)
    expect(current.ending).toBeNull()
    expect(current.endingPending).toBe(false)
    expect(current.interlude).toBeNull()
    expect(current.choosing).toBe(false)
    expect(current.story.id).toBe(seed.story.id)
    expect(current.premise).toBe('雨夜十一点的琴房')
    expect(current.sessionDiscarded).toBe(false)
    current.reset()
  })

  it('幕间刷新后继续：恢复即重新请求当前幕，状态不重复扣减，写完后进入第二幕', async () => {
    const local = makeStorage()
    const { path, state } = buildPath([[1, 'c1a']])
    const saved = mustBuild(makeSource({ phase: 'interlude', actIndex: 2, beatIndex: 0, state, path }), 1700000000000)
    local.data.set(STORAGE_KEYS.session, JSON.stringify(saved))

    const useStoryStore = await loadStore(local.storage)
    const mock = await getStreamMock()
    installStream(mock, (stage, body) => {
      if (stage !== 'act' || body.index !== 2) throw new Error(`unexpected call ${stage}`)
      return seed.story.acts[1]
    })

    useStoryStore.getState().resume()
    let current = useStoryStore.getState()
    expect(current.phase).toBe('interlude')
    expect(current.actIndex).toBe(2)
    expect(current.beatIndex).toBe(0)
    expect(current.interlude?.status).toBe('running')
    expect(current.state).toEqual(state)
    expect(current.path).toHaveLength(1)

    await vi.advanceTimersByTimeAsync(0)
    expect(mock).toHaveBeenCalledTimes(1)
    const calls = mock.mock.calls as unknown as Array<[string, ActRequest]>
    expect(calls[0][0]).toBe('act')
    expect(calls[0][1].index).toBe(2)
    expect(calls[0][1].state).toEqual(state)
    expect(calls[0][1].path).toHaveLength(1)

    await vi.advanceTimersByTimeAsync(TIMING.interludeMin)
    current = useStoryStore.getState()
    expect(current.phase).toBe('stage')
    expect(current.actIndex).toBe(2)
    expect(current.beatIndex).toBe(0)
    expect(current.interlude).toBeNull()
    expect(current.story.acts.find((act) => act.index === 2)).toEqual(seed.story.acts[1])
    expect(current.state).toEqual(state)
    expect(current.path).toHaveLength(1)
    current.reset()
  })

  it('结局已保存：resume 直接回到结局页', async () => {
    const local = makeStorage()
    const { path, state } = buildPath([
      [1, 'c1a'],
      [2, 'c2a'],
      [3, 'c3b'],
    ])
    const ending = seed.endings.find((item) => item.archetype === '余温') ?? null
    const saved = mustBuild(
      makeSource({
        phase: 'ending',
        actIndex: 3,
        beatIndex: seed.story.acts[2].beats.length - 1,
        state,
        path,
        ending,
      }),
      1700000000000,
    )
    local.data.set(STORAGE_KEYS.session, JSON.stringify(saved))

    const useStoryStore = await loadStore(local.storage)
    useStoryStore.getState().resume()
    const current = useStoryStore.getState()
    expect(current.phase).toBe('ending')
    expect(current.ending?.title).toBe('余温')
    expect(current.endingPending).toBe(false)
    expect(current.actIndex).toBe(3)
    expect(current.state).toEqual(state)
    expect(current.path).toHaveLength(3)
    expect(current.story.fallback).toBe(true)
    current.reset()
  })

  it('结局请求中存档（ending 为 null）：resume 重新判定原型并请求结局', async () => {
    const local = makeStorage()
    const { path, state } = buildPath([
      [1, 'c1a'],
      [2, 'c2a'],
      [3, 'c3b'],
    ])
    const generated: Story = { ...seed.story, id: 'story-generated-resume', fallback: false }
    const saved = mustBuild(
      makeSource({
        phase: 'ending',
        actIndex: 3,
        beatIndex: seed.story.acts[2].beats.length - 1,
        state,
        path,
        ending: null,
        story: generated,
      }),
      1700000000000,
    )
    local.data.set(STORAGE_KEYS.session, JSON.stringify(saved))

    const useStoryStore = await loadStore(local.storage)
    const mock = await getStreamMock()
    installStream(mock, (stage, body) => {
      if (stage !== 'ending') throw new Error(`unexpected call ${stage}`)
      const ending = seed.endings.find((item) => item.archetype === body.archetype)
      if (!ending) throw new Error(`no seed ending for ${String(body.archetype)}`)
      return ending
    })

    useStoryStore.getState().resume()
    let current = useStoryStore.getState()
    expect(current.phase).toBe('ending')
    expect(current.ending).toBeNull()
    expect(current.endingPending).toBe(true)
    expect(current.story.id).toBe('story-generated-resume')

    await vi.advanceTimersByTimeAsync(0)
    current = useStoryStore.getState()
    expect(current.ending?.title).toBe('余温')
    expect(current.endingPending).toBe(false)
    expect(current.story.ending?.title).toBe('余温')
    expect(mock).toHaveBeenCalledTimes(1)
    const calls = mock.mock.calls as unknown as Array<[string, { archetype: string; endingId: string; state: StateMap; path: PathEntry[] }]>
    expect(calls[0][0]).toBe('ending')
    expect(calls[0][1].archetype).toBe('余温')
    expect(calls[0][1].endingId).toBe('e_ember')
    expect(calls[0][1].state).toEqual(state)
    expect(calls[0][1].path).toHaveLength(3)
    current.reset()
  })

  it('生成剧目「再演一次」后又会保存第一幕进度（保留 story，状态归零）', async () => {
    const local = makeStorage()
    const generated: Story = { ...seed.story, id: 'story-generated-replay', fallback: false }
    const useStoryStore = await loadStore(local.storage)
    useStoryStore.setState({ phase: 'ending', story: generated, actIndex: 3, beatIndex: 0, ending: seed.endings[3], path: [], endingPending: false })
    // 上面手动 setState 的 path 不合法 → 不会写盘
    await vi.advanceTimersByTimeAsync(SESSION_DEBOUNCE)
    expect(local.data.has(STORAGE_KEYS.session)).toBe(false)

    useStoryStore.getState().restart()
    await vi.advanceTimersByTimeAsync(SESSION_DEBOUNCE)
    const parsed = parseSession(local.data.get(STORAGE_KEYS.session) ?? null)
    expect(parsed.discarded).toBe(false)
    expect(parsed.session?.runtime.phase).toBe('stage')
    expect(parsed.session?.runtime.actIndex).toBe(1)
    expect(parsed.session?.runtime.beatIndex).toBe(0)
    expect(parsed.session?.runtime.path).toHaveLength(0)
    expect(parsed.session?.story.id).toBe('story-generated-replay')
    expect(parsed.session?.story.fallback).toBe(false)
    useStoryStore.getState().reset()
  })
})
