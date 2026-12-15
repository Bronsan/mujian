import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { ApiError, streamStage } from '@/net/client'
import type { StageBodies, StageData, StageMeta, StageName, StreamStageOptions } from '@/net/client'
import type { ActRequest, EndingRequest } from '@shared/schema'
import { INITIAL_STATE, TIMING } from '@shared/constants'
import { COPY } from '@/lib/copy'
import { applyTheme, DEFAULT_SETTINGS, readSettings, writeSettings } from '@/lib/settings'
import { STORAGE_KEYS } from '@/lib/storage'
import { SettingsSheet } from '@/components/SettingsSheet'
import { useStoryStore } from '@/store/useStoryStore'
import { seed } from './helpers/server-fixtures'

vi.mock('@/net/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/net/client')>()
  return { ...actual, streamStage: vi.fn() }
})

const mockStream = vi.mocked(streamStage)

type Handler = (stage: StageName, body: StageBodies[StageName], onDelta?: (text: string) => void) => unknown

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
  if (stage === 'act') return seed.story.acts[(body as ActRequest).index - 1]
  const endingId = (body as EndingRequest).endingId
  return seed.endings.find((item) => item.id === endingId) ?? seed.endings[0]
}

function installDefault(override?: Handler): void {
  install((stage, body, onDelta) => {
    const custom = override?.(stage, body, onDelta)
    if (custom !== undefined) return custom
    return defaultData(stage, body)
  })
}

interface FakeStorage {
  storage: Storage
  data: Map<string, string>
}

function makeStorage(): FakeStorage {
  const data = new Map<string, string>()
  const storage: Storage = {
    get length() {
      return data.size
    },
    clear: () => data.clear(),
    getItem: (key: string) => (data.has(key) ? (data.get(key) as string) : null),
    key: (index: number) => Array.from(data.keys())[index] ?? null,
    removeItem: (key: string) => {
      data.delete(key)
    },
    setItem: (key: string, value: string) => {
      data.set(key, String(value))
    },
  }
  return { storage, data }
}

const PREMISE = '保研公示前夜，我的申请表被撕碎了，而深夜的天台传来琴声。'

beforeEach(() => {
  vi.useFakeTimers()
  mockStream.mockReset()
  installDefault()
  useStoryStore.getState().reset()
})

afterEach(() => {
  useStoryStore.getState().reset()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

/* ------------------------------------------------------------------ */
/* 本机设置与主题                                                        */
/* ------------------------------------------------------------------ */

describe('D8：settings 本机设置', () => {
  it('无 window 时读取默认设置；损坏或非法值回落默认', () => {
    expect(readSettings()).toEqual(DEFAULT_SETTINGS)
    const fake = makeStorage()
    vi.stubGlobal('window', { localStorage: fake.storage })
    expect(readSettings()).toEqual(DEFAULT_SETTINGS)

    fake.storage.setItem(STORAGE_KEYS.settings, '{broken')
    expect(readSettings()).toEqual(DEFAULT_SETTINGS)

    fake.storage.setItem(STORAGE_KEYS.settings, JSON.stringify({ theme: 'neon' }))
    expect(readSettings()).toEqual(DEFAULT_SETTINGS)

    expect(writeSettings({ theme: 'newspaper' })).toBe(true)
    expect(readSettings()).toEqual({ theme: 'newspaper' })
  })

  it('applyTheme 写入 <html data-theme> 与 color-scheme；无 document 时静默', () => {
    expect(() => applyTheme('newspaper')).not.toThrow()
    const root = { dataset: {} as Record<string, string>, style: {} as Record<string, string> }
    vi.stubGlobal('document', { documentElement: root })
    applyTheme('newspaper')
    expect(root.dataset.theme).toBe('newspaper')
    expect(root.style.colorScheme).toBe('light')
    applyTheme('theatre')
    expect(root.dataset.theme).toBe('theatre')
    expect(root.style.colorScheme).toBe('dark')
  })

  it('store.setTheme 持久化并同步到 <html>，非法主题被忽略', () => {
    const fake = makeStorage()
    const root = { dataset: {} as Record<string, string>, style: {} as Record<string, string> }
    vi.stubGlobal('window', { localStorage: fake.storage, location: { search: '' } })
    vi.stubGlobal('document', { documentElement: root })

    useStoryStore.getState().setTheme('newspaper')
    expect(useStoryStore.getState().theme).toBe('newspaper')
    expect(JSON.parse(fake.data.get(STORAGE_KEYS.settings) ?? '{}')).toEqual({ theme: 'newspaper' })
    expect(root.dataset.theme).toBe('newspaper')
    expect(root.style.colorScheme).toBe('light')

    useStoryStore.getState().setTheme('neon' as never)
    expect(useStoryStore.getState().theme).toBe('newspaper')

    useStoryStore.getState().setTheme('theatre')
    expect(useStoryStore.getState().theme).toBe('theatre')
    expect(root.dataset.theme).toBe('theatre')
    expect(root.style.colorScheme).toBe('dark')
  })

  it('设置浮层渲染主题单选组与五种子演示入口', () => {
    useStoryStore.setState({ theme: 'theatre' })
    const html = renderToStaticMarkup(<SettingsSheet open onClose={() => {}} />)
    expect(html).toContain('role="radiogroup"')
    expect(html).toContain('data-theme-option="theatre"')
    expect(html).toContain('data-theme-option="newspaper"')
    expect(html).toContain(COPY.settings.themeTheatre)
    expect(html).toContain(COPY.settings.themeNewspaper)
    expect(html).toMatch(/aria-checked="true"[^>]*data-theme-option="theatre"/)
    expect(html).toMatch(/aria-checked="false"[^>]*data-theme-option="newspaper"/)
    for (const title of ['夜半琴声', '最后一班校车', '第七个工位', '零点协议', '加时赛']) {
      expect(html).toContain(`aria-label="${COPY.settings.demoSeedAria(title)}"`)
      expect(html).toContain(`《${title}》`)
    }
    expect(html).toContain(COPY.settings.demoDesc)
  })
})

/* ------------------------------------------------------------------ */
/* 种子选择                                                              */
/* ------------------------------------------------------------------ */

describe('D8：store.useSeed 指定种子', () => {
  it('按 id 载入指定种子，缺省或非法 id 回落《夜半琴声》', () => {
    const store = useStoryStore.getState()
    store.useSeed('seed-bus')
    let s = useStoryStore.getState()
    expect(s.phase).toBe('stage')
    expect(s.story.brief.title).toBe('最后一班校车')
    expect(s.story.fallback).toBe(true)
    expect(s.seedEndings).toHaveLength(4)
    expect(s.state).toEqual(INITIAL_STATE)
    expect(s.actIndex).toBe(1)

    useStoryStore.getState().useSeed('seed-desk')
    s = useStoryStore.getState()
    expect(s.story.brief.title).toBe('第七个工位')

    useStoryStore.getState().useSeed('seed-nope' as never)
    expect(useStoryStore.getState().story.brief.title).toBe('夜半琴声')

    useStoryStore.getState().useSeed('seed-bus')
    useStoryStore.getState().useSeed()
    expect(useStoryStore.getState().story.brief.title).toBe('夜半琴声')
  })
})

/* ------------------------------------------------------------------ */
/* 断网演示模式与降级全链路                                              */
/* ------------------------------------------------------------------ */

describe('D8：断网演示模式', () => {
  it('断网开演不请求模型，按前提关键词挑种子并给出演示模式提示', async () => {
    vi.stubGlobal('navigator', { onLine: false })
    await useStoryStore.getState().start('末班校车在雨里抛锚，车上多了一个不该出现的人。', '悬疑')
    let s = useStoryStore.getState()
    expect(s.phase).toBe('stage')
    expect(s.story.brief.title).toBe('最后一班校车')
    expect(s.story.fallback).toBe(true)
    expect(s.seedEndings).toHaveLength(4)
    expect(s.trace).toEqual([])
    expect(s.notice).toBe(COPY.notices.demoMode)
    expect(mockStream).not.toHaveBeenCalled()

    await useStoryStore.getState().start('入职第一天，我发现工位上坐着另一个我。', '克制')
    s = useStoryStore.getState()
    expect(s.story.brief.title).toBe('第七个工位')
    expect(s.premise).toBe('入职第一天，我发现工位上坐着另一个我。')
    expect(s.tone).toBe('克制')
    expect(s.notice).toBe(COPY.notices.demoMode)
    expect(mockStream).not.toHaveBeenCalled()

    await useStoryStore.getState().start('保研公示前夜，天台传来琴声。', '温暖')
    expect(useStoryStore.getState().story.brief.title).toBe('夜半琴声')
  })

  it('断网开演仍校验前提：空前提不进入舞台', async () => {
    vi.stubGlobal('navigator', { onLine: false })
    await useStoryStore.getState().start('   ', '克制')
    expect(useStoryStore.getState().phase).toBe('home')
  })
})

describe('D8：降级链路', () => {
  it('排练首次失败给出错误态；重试再失败自动切换到前提对应的种子', async () => {
    install(() => {
      throw new ApiError('NETWORK', '无法连接服务')
    })
    await useStoryStore.getState().start('入职第一天，我发现工位上坐着另一个我。', '克制')
    let s = useStoryStore.getState()
    expect(s.phase).toBe('rehearsal')
    expect(s.rehearsal?.status).toBe('error')
    expect(s.rehearsal?.error).toMatchObject({ code: 'NETWORK' })
    expect(s.notice).toBeNull()

    await useStoryStore.getState().retryStage()
    s = useStoryStore.getState()
    expect(s.phase).toBe('stage')
    expect(s.story.brief.title).toBe('第七个工位')
    expect(s.story.fallback).toBe(true)
    expect(s.rehearsal).toBeNull()
    expect(s.notice).toBe(COPY.notices.seedFallback)
    expect(s.seedEndings).toHaveLength(4)
  })

  it('已有读本时按 brief.genre 匹配种子（职场 → 第七个工位）', async () => {
    install((stage) => {
      if (stage === 'brief') return { ...seed.story.brief, genre: '职场' }
      if (stage === 'cast') throw new ApiError('NETWORK', '连接中断')
      return undefined
    })
    await useStoryStore.getState().start('雨夜的一个念头。', '克制')
    let s = useStoryStore.getState()
    expect(s.phase).toBe('rehearsal')
    expect(s.rehearsal?.status).toBe('error')
    expect(s.rehearsal?.brief?.genre).toBe('职场')

    await useStoryStore.getState().retryStage()
    s = useStoryStore.getState()
    expect(s.phase).toBe('stage')
    expect(s.story.brief.title).toBe('第七个工位')
    expect(s.notice).toBe(COPY.notices.seedFallback)
  })

  it('排练途中断网：不展示错误态，直接切到种子继续', async () => {
    install(() => {
      throw new ApiError('NETWORK', '无法连接服务')
    })
    const pending = useStoryStore.getState().start('末班校车在雨里抛锚了。', '悬疑')
    vi.stubGlobal('navigator', { onLine: false })
    await pending
    const s = useStoryStore.getState()
    expect(s.phase).toBe('stage')
    expect(s.story.brief.title).toBe('最后一班校车')
    expect(s.rehearsal).toBeNull()
    expect(s.notice).toBe(COPY.notices.seedFallback)
  })

  it('幕间首次失败给出错误态；重试仍失败 → 按 genre 切到种子从第一幕重演', async () => {
    let failAct2 = true
    installDefault((stage, body) => {
      if (stage === 'brief') return { ...seed.story.brief, genre: '校园悬疑' }
      if (stage === 'act' && (body as ActRequest).index === 2 && failAct2) {
        throw new ApiError('NETWORK', '无法连接服务')
      }
      return undefined
    })
    await useStoryStore.getState().start(PREMISE, '悬疑')
    expect(useStoryStore.getState().phase).toBe('stage')

    useStoryStore.getState().choose('c1a')
    await vi.advanceTimersByTimeAsync(TIMING.choiceSettle)
    await vi.advanceTimersByTimeAsync(0)
    await vi.advanceTimersByTimeAsync(TIMING.interludeMin)
    await vi.advanceTimersByTimeAsync(0)
    let s = useStoryStore.getState()
    expect(s.phase).toBe('interlude')
    expect(s.interlude?.status).toBe('error')
    expect(s.actIndex).toBe(2)

    const retry = useStoryStore.getState().retryAct()
    await vi.advanceTimersByTimeAsync(0)
    await vi.advanceTimersByTimeAsync(TIMING.interludeMin)
    await vi.advanceTimersByTimeAsync(0)
    await retry
    s = useStoryStore.getState()
    expect(failAct2).toBe(true)
    expect(s.phase).toBe('stage')
    expect(s.story.brief.title).toBe('最后一班校车')
    expect(s.story.fallback).toBe(true)
    expect(s.actIndex).toBe(1)
    expect(s.interlude).toBeNull()
    expect(s.state).toEqual(INITIAL_STATE)
    expect(s.notice).toBe(COPY.notices.seedFallback)
  })

  it('幕间途中断网：第一次失败就直接切种子', async () => {
    let failAct2 = true
    installDefault((stage, body) => {
      if (stage === 'act' && (body as ActRequest).index === 2 && failAct2) {
        throw new ApiError('NETWORK', '无法连接服务')
      }
      return undefined
    })
    await useStoryStore.getState().start(PREMISE, '悬疑')
    useStoryStore.getState().choose('c1a')
    await vi.advanceTimersByTimeAsync(TIMING.choiceSettle)
    await vi.advanceTimersByTimeAsync(0)
    expect(useStoryStore.getState().phase).toBe('interlude')

    vi.stubGlobal('navigator', { onLine: false })
    await vi.advanceTimersByTimeAsync(TIMING.interludeMin)
    await vi.advanceTimersByTimeAsync(0)
    const s = useStoryStore.getState()
    expect(s.phase).toBe('stage')
    expect(s.story.fallback).toBe(true)
    expect(s.interlude).toBeNull()
    expect(s.actIndex).toBe(1)
    expect(s.notice).toBe(COPY.notices.seedFallback)
  })

  it('useSeedFallback 显式 id 优先，按 genre 匹配，无 genre 时按前提关键词', () => {
    useStoryStore.getState().useSeedFallback('seed-desk')
    expect(useStoryStore.getState().story.brief.title).toBe('第七个工位')

    const base = useStoryStore.getState()
    useStoryStore.setState({
      phase: 'stage',
      premise: '随便写的一句',
      story: { ...base.story, brief: { ...base.story.brief, genre: '校园悬疑' } },
    })
    useStoryStore.getState().useSeedFallback()
    expect(useStoryStore.getState().story.brief.title).toBe('最后一班校车')

    // 有 genre 但无对应种子 → 回落《夜半琴声》
    const next = useStoryStore.getState()
    useStoryStore.setState({
      phase: 'stage',
      story: { ...next.story, brief: { ...next.story.brief, genre: '温情' } },
    })
    useStoryStore.getState().useSeedFallback()
    expect(useStoryStore.getState().story.brief.title).toBe('夜半琴声')

    // 排练阶段还没有读本 → 按前提关键词挑种子
    useStoryStore.setState({
      phase: 'rehearsal',
      rehearsal: null,
      premise: '入职第一天，我发现工位上坐着另一个我。',
    })
    useStoryStore.getState().useSeedFallback()
    expect(useStoryStore.getState().story.brief.title).toBe('第七个工位')
  })
})
