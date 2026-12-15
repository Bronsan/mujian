import { afterEach, describe, expect, it, vi } from 'vitest'
import { validateStory } from '../src/engine/validate'
import { COPY } from '../src/lib/copy'
import { STORAGE_KEYS } from '../src/lib/storage'
import { seed } from './helpers/server-fixtures'
import { useStoryStore } from '../src/store/useStoryStore'
import {
  routeFetchTo,
  startE2eHarness,
  stageOf,
  waitFor,
  type Harness,
} from './helpers/e2e-harness'

const PREMISE = '保研公示前夜，我的申请表被撕碎了，而深夜的天台传来琴声。'
const TONE = '克制'

interface PathCase {
  key: string
  picks: readonly [string, string, string]
  archetype: string
  endingId: string
  endingTitle: string
  state: { trust: number; pressure: number; truth: number }
}

/** docs/04 §9 的四条验算路径（A 坦白 / B 余温 / C 崩解 / D 未寄出的信）。 */
const PATHS: readonly PathCase[] = [
  {
    key: '路径 A（坦白）',
    picks: ['c1b', 'c2c', 'c3c'],
    archetype: '坦白',
    endingId: 'e_confess',
    endingTitle: '把话说出口',
    state: { trust: 74, pressure: 32, truth: 88 },
  },
  {
    key: '路径 B（余温）',
    picks: ['c1a', 'c2a', 'c3b'],
    archetype: '余温',
    endingId: 'e_ember',
    endingTitle: '余温',
    state: { trust: 38, pressure: 52, truth: 30 },
  },
  {
    key: '路径 C（崩解）',
    picks: ['c1a', 'c2b', 'c3b'],
    archetype: '崩解',
    endingId: 'e_break',
    endingTitle: '雨停之前',
    state: { trust: 38, pressure: 88, truth: 54 },
  },
  {
    key: '路径 D（未寄出的信）',
    picks: ['c1c', 'c2b', 'c3a'],
    archetype: '未寄出的信',
    endingId: 'e_letter',
    endingTitle: '未寄出的信',
    state: { trust: 54, pressure: 60, truth: 80 },
  },
]

const EXPECTED_STAGE_SEQUENCE = [
  { stage: 'brief' },
  { stage: 'cast' },
  { stage: 'outline' },
  { stage: 'act', actIndex: 1 },
  { stage: 'act', actIndex: 2 },
  { stage: 'act', actIndex: 3 },
  { stage: 'ending' },
]

function makeStorage(): Storage {
  const data = new Map<string, string>()
  return {
    get length() {
      return data.size
    },
    clear: () => {
      data.clear()
    },
    getItem: (key) => data.get(key) ?? null,
    key: (index) => Array.from(data.keys())[index] ?? null,
    removeItem: (key) => {
      data.delete(key)
    },
    setItem: (key, value) => {
      data.set(key, String(value))
    },
  }
}

/** 在真实 HTTP/SSE 上跑完一条路径：排练 → 三幕 → 结局。 */
async function playPath(picks: readonly [string, string, string]): Promise<void> {
  const store = useStoryStore
  await store.getState().start(PREMISE, TONE)
  expect(store.getState().phase).toBe('stage')
  expect(store.getState().actIndex).toBe(1)
  expect(store.getState().story.fallback).toBe(false)
  expect(store.getState().state).toEqual({ trust: 50, pressure: 50, truth: 50 })

  store.getState().choose(picks[0])
  await waitFor(() => {
    const current = store.getState()
    return current.phase === 'stage' && current.actIndex === 2 && current.interlude === null
  })
  expect(store.getState().path.map((entry) => entry.choiceId)).toEqual([picks[0]])

  store.getState().choose(picks[1])
  await waitFor(() => {
    const current = store.getState()
    return current.phase === 'stage' && current.actIndex === 3 && current.interlude === null
  })
  expect(store.getState().path.map((entry) => entry.choiceId)).toEqual([picks[0], picks[1]])

  store.getState().choose(picks[2])
  await waitFor(() => {
    const current = store.getState()
    return current.phase === 'ending' && !current.endingPending && current.ending !== null
  })
}

describe('E2E 四条路径（真实 HTTP/SSE + 假 OpenAI 服务）', () => {
  let harness: Harness | null = null
  let freshStore: typeof useStoryStore | null = null

  afterEach(async () => {
    useStoryStore.getState().reset()
    freshStore?.getState().reset()
    freshStore = null
    vi.unstubAllGlobals()
    if (harness) {
      await harness.close()
      harness = null
    }
  })

  it.each(PATHS)(
    '$key：三次选择后到达对应结局，终值与 docs/04 §9 一致',
    async (pathCase) => {
      harness = await startE2eHarness()
      vi.stubGlobal('fetch', routeFetchTo(harness.baseUrl))

      await playPath(pathCase.picks)

      const s = useStoryStore.getState()
      expect(s.ending).toMatchObject({
        id: pathCase.endingId,
        archetype: pathCase.archetype,
        title: pathCase.endingTitle,
      })
      expect(s.story.ending?.id).toBe(pathCase.endingId)
      expect(s.state).toEqual(pathCase.state)
      expect(s.path.map((entry) => entry.choiceId)).toEqual([...pathCase.picks])
      expect(s.path.map((entry) => entry.actIndex)).toEqual([1, 2, 3])
      expect(s.story.acts.map((act) => act.index)).toEqual([1, 2, 3])
      expect(validateStory(s.story)).toEqual({ ok: true })
      expect(s.notice).toBeNull()
      expect(s.phase).toBe('ending')

      // 每条路径恰好 7 次上游调用，顺序固定
      expect(harness.requests).toHaveLength(7)
      expect(harness.requests.map((request) => stageOf(request.body))).toEqual(EXPECTED_STAGE_SEQUENCE)
      // 结局提示只带被判定出的那一个骨架
      const endingPrompt = (harness.requests[6].body.messages as Array<{ content: string }>)[1].content
      expect(endingPrompt).toContain(`结局原型：${pathCase.archetype}（由系统判定，不要更改）`)
      expect(endingPrompt).toContain(`"id":"${pathCase.endingId}"`)
      for (const other of PATHS) {
        if (other.endingId !== pathCase.endingId) expect(endingPrompt).not.toContain(`"${other.endingId}"`)
      }
    },
    30_000,
  )

  it(
    '慢网限速：上游分片慢速流出 + 服务端心跳交错，幕间草稿逐段累积并正常进入第二幕',
    async () => {
      const slow = { chunks: 6, chunkDelayMs: 55 }
      harness = await startE2eHarness({ heartbeatMs: 25, slow })
      vi.stubGlobal('fetch', routeFetchTo(harness.baseUrl))

      const store = useStoryStore
      const startedAt = Date.now()
      await store.getState().start(PREMISE, TONE)
      expect(store.getState().phase).toBe('stage')
      expect(store.getState().actIndex).toBe(1)
      // 排练四阶段每个都要走慢流：总耗时明显长于单片耗时
      expect(Date.now() - startedAt).toBeGreaterThanOrEqual(4 * slow.chunks * slow.chunkDelayMs - 60)

      const chosenAt = Date.now()
      store.getState().choose('c1a')
      await waitFor(() => store.getState().phase === 'interlude')
      expect(store.getState().actIndex).toBe(2)
      expect(store.getState().interlude?.status).toBe('running')

      // delta 事件在慢流中逐片到达；草稿只保留尾部 240 字，应是第二幕原文的一部分
      await waitFor(() => (store.getState().interlude?.draft.length ?? 0) > 0, 4000)
      const midDraft = store.getState().interlude?.draft ?? ''
      expect(midDraft.length).toBeGreaterThan(0)
      expect(JSON.stringify(seed.story.acts[1])).toContain(midDraft)

      await waitFor(
        () => {
          const current = store.getState()
          return current.phase === 'stage' && current.actIndex === 2 && current.interlude === null
        },
        10_000,
      )
      expect(Date.now() - chosenAt).toBeGreaterThanOrEqual(390 + 1800 - 60)
      const s = store.getState()
      expect(s.state).toEqual({ trust: 38, pressure: 62, truth: 50 })
      expect(s.path.map((entry) => entry.choiceId)).toEqual(['c1a'])
      expect(s.story.acts.map((act) => act.index)).toEqual([1, 2])
      expect(s.story.acts[1]).toEqual(seed.story.acts[1])
      expect(s.notice).toBeNull()
      expect(s.interlude).toBeNull()
      expect(s.trace.filter((entry) => entry.outcome === 'ok')).toHaveLength(5)
    },
    30_000,
  )

  it(
    '第二幕生成中断网：两次尝试失败后按体裁切到《最后一班校车》并从第一幕重演',
    async () => {
      const busBriefRaw = JSON.stringify({ ...seed.story.brief, genre: '校园悬疑' })
      harness = await startE2eHarness({ briefRaw: busBriefRaw })
      const onlineFetch = routeFetchTo(harness.baseUrl)
      let offline = false
      const routed: typeof fetch = (input, init) => {
        if (offline) return Promise.reject(new TypeError('Failed to fetch'))
        return onlineFetch(input, init)
      }
      vi.stubGlobal('fetch', routed)

      const store = useStoryStore
      await store.getState().start(PREMISE, TONE)
      expect(store.getState().phase).toBe('stage')
      expect(store.getState().actIndex).toBe(1)
      expect(store.getState().story.brief.genre).toBe('校园悬疑')
      expect(store.getState().story.fallback).toBe(false)
      expect(harness.requests).toHaveLength(4)

      // 第一幕选择后断网：结算 → 幕间 → 请求第二幕失败（自动重试一次仍失败）→ 切种子
      offline = true
      vi.stubGlobal('navigator', { onLine: false })
      store.getState().choose('c1a')
      await waitFor(() => store.getState().phase === 'interlude')
      expect(store.getState().interlude?.status).toBe('running')

      await waitFor(() => store.getState().story.id === 'seed-bus' && store.getState().phase === 'stage', 6000)
      const s = store.getState()
      expect(s.story.brief.title).toBe('最后一班校车')
      expect(s.story.brief.genre).toBe('校园悬疑')
      expect(s.story.fallback).toBe(true)
      expect(s.actIndex).toBe(1)
      expect(s.beatIndex).toBe(0)
      expect(s.story.acts[0].title).toBe('末班车')
      expect(s.state).toEqual({ trust: 50, pressure: 50, truth: 50 })
      expect(s.path).toEqual([])
      expect(s.interlude).toBeNull()
      expect(s.ending).toBeNull()
      expect(s.notice).toBe(COPY.notices.seedFallback)
      // 断网发生在客户端：没有新的上游请求，也没有写入失败提示
      expect(harness.requests).toHaveLength(4)
    },
    20_000,
  )

  it(
    '幕间刷新（真实 HTTP）：恢复后重新请求当前幕，不重复扣状态，写完后进入第二幕',
    async () => {
      harness = await startE2eHarness()
      const baseUrl = harness.baseUrl
      const storage1 = makeStorage()
      vi.stubGlobal('window', { localStorage: storage1, location: { search: '' } })
      vi.stubGlobal('fetch', routeFetchTo(baseUrl))
      // 静态导入的 store 在模块加载时 window 尚未注入，不会安装本地存档订阅；
      // 这里重置模块缓存后重新导入，等价于「浏览器里带 localStorage 打开页面」。
      vi.resetModules()
      const first = await import('../src/store/useStoryStore')
      const store1 = first.useStoryStore
      await store1.getState().start(PREMISE, TONE)
      store1.getState().choose('c1a')
      await waitFor(() => store1.getState().phase === 'interlude')
      expect(store1.getState().actIndex).toBe(2)
      expect(store1.getState().state).toEqual({ trust: 38, pressure: 62, truth: 50 })

      // 等防抖 500ms 后的存档落盘（此时仍停在幕间，第二幕最短等待 1.8s 尚未结束）
      await waitFor(() => {
        const raw = storage1.getItem(STORAGE_KEYS.session)
        if (!raw) return false
        const saved = JSON.parse(raw) as { runtime?: { phase?: string; actIndex?: number } }
        return saved.runtime?.phase === 'interlude' && saved.runtime.actIndex === 2
      })
      const persisted = storage1.getItem(STORAGE_KEYS.session)
      expect(persisted).not.toBeNull()

      // 模拟刷新：丢弃旧实例与旧存储，载入存档快照
      store1.getState().reset()
      const storage2 = makeStorage()
      storage2.setItem(STORAGE_KEYS.session, persisted as string)
      vi.stubGlobal('window', { localStorage: storage2, location: { search: '' } })
      vi.resetModules()

      const second = await import('../src/store/useStoryStore')
      freshStore = second.useStoryStore
      const store2 = second.useStoryStore
      let s = store2.getState()
      expect(s.saved?.runtime.phase).toBe('interlude')
      expect(s.saved?.runtime.state).toEqual({ trust: 38, pressure: 62, truth: 50 })
      expect(s.saved?.runtime.path).toHaveLength(1)

      const resumedAt = Date.now()
      store2.getState().resume()
      s = store2.getState()
      expect(s.phase).toBe('interlude')
      expect(s.actIndex).toBe(2)
      expect(s.interlude?.status).toBe('running')
      expect(s.state).toEqual({ trust: 38, pressure: 62, truth: 50 })
      expect(s.path).toHaveLength(1)

      await waitFor(
        () => {
          const current = store2.getState()
          return current.phase === 'stage' && current.actIndex === 2 && current.interlude === null
        },
        10_000,
      )
      expect(Date.now() - resumedAt).toBeGreaterThanOrEqual(1800 - 60)
      s = store2.getState()
      expect(s.beatIndex).toBe(0)
      expect(s.state).toEqual({ trust: 38, pressure: 62, truth: 50 })
      expect(s.path.map((entry) => entry.choiceId)).toEqual(['c1a'])
      expect(s.story.acts.map((act) => act.index)).toEqual([1, 2])
      expect(s.story.acts[1]).toEqual(seed.story.acts[1])
      expect(s.notice).toBeNull()

      // 上游：排练四阶段 + 第一幕 + 刷新前发出的第二幕请求（被中止）+ 恢复后重新请求的第二幕
      expect(harness.requests.map((request) => stageOf(request.body))).toEqual([
        { stage: 'brief' },
        { stage: 'cast' },
        { stage: 'outline' },
        { stage: 'act', actIndex: 1 },
        { stage: 'act', actIndex: 2 },
        { stage: 'act', actIndex: 2 },
      ])

      // 恢复并写完第二幕后，新存档进入 stage 阶段，路径仍只有一次选择
      await waitFor(() => {
        const raw = storage2.getItem(STORAGE_KEYS.session)
        if (!raw) return false
        const saved = JSON.parse(raw) as { runtime?: { phase?: string; actIndex?: number; path?: unknown[] } }
        return saved.runtime?.phase === 'stage' && saved.runtime.actIndex === 2 && saved.runtime.path?.length === 1
      }, 3000)
    },
    30_000,
  )
})
