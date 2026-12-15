import { serve } from '@hono/node-server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { EndingSkeleton } from '@shared/schema'
import { createApp } from '../server/app'
import { validateStory } from '../src/engine/validate'
import { useStoryStore } from '../src/store/useStoryStore'
import {
  respondWithSse,
  startMockLlm,
  validActRaw,
  validBriefRaw,
  validCastRaw,
  validEndingRaw,
  validOutlineRaw,
  type CapturedLlmRequest,
} from './helpers/server-fixtures'

function stageOf(body: Record<string, unknown>): { stage: string; actIndex?: number } {
  const messages = body.messages as Array<{ role: string; content: string }>
  const user = messages[1]?.content ?? ''
  if (user.startsWith('<premise>')) return { stage: 'brief' }
  if (user.includes('设计 3 个配角')) return { stage: 'cast' }
  if (user.includes('设计三幕与 3–4 个结局骨架')) return { stage: 'outline' }
  const actMatch = /写第 (\d) 幕《/.exec(user)
  if (actMatch) return { stage: 'act', actIndex: Number(actMatch[1]) }
  if (user.includes('写这个结局')) return { stage: 'ending' }
  return { stage: 'unknown' }
}

function replyFor(body: Record<string, unknown>): string {
  const { stage, actIndex } = stageOf(body)
  if (stage === 'brief') return validBriefRaw
  if (stage === 'cast') return validCastRaw
  if (stage === 'outline') return validOutlineRaw
  if (stage === 'act') return validActRaw((actIndex ?? 1) as 1 | 2 | 3)
  if (stage === 'ending') {
    const messages = body.messages as Array<{ content: string }>
    const user = messages[1]?.content ?? ''
    const match = /<ending_skeleton>(.*?)<\/ending_skeleton>/s.exec(user)
    if (!match) return '{}'
    const skeleton = JSON.parse(match[1]) as EndingSkeleton
    return validEndingRaw(skeleton.id)
  }
  return '{}'
}

interface Harness {
  baseUrl: string
  requests: CapturedLlmRequest[]
  close: () => Promise<void>
}

async function startHarness(): Promise<Harness> {
  const mock = await startMockLlm((request, res) => {
    respondWithSse(res, replyFor(request.body), 3, 'stop')
  })
  const app = createApp({
    env: {
      llmBaseUrl: mock.baseURL,
      llmApiKey: 'test-key',
      llmModel: 'mock-model',
      port: 0,
      demoMode: false,
      rateLimitPer10Min: 500,
    },
    log: () => {},
    heartbeatMs: 15_000,
    serveStatic: false,
  })
  let instance: ReturnType<typeof serve> | undefined
  const port = await new Promise<number>((resolve) => {
    instance = serve({ fetch: app.fetch, port: 0, hostname: '127.0.0.1' }, (info) => resolve(info.port))
  })
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    requests: mock.requests,
    close: async () => {
      const httpServer = instance as unknown as {
        closeAllConnections?: () => void
        close: (callback: () => void) => void
      }
      httpServer.closeAllConnections?.()
      await new Promise<void>((done) => httpServer.close(() => done()))
      await mock.close()
    },
  }
}

async function waitFor(predicate: () => boolean, timeoutMs = 8000): Promise<void> {
  const startedAt = Date.now()
  while (!predicate()) {
    if (Date.now() - startedAt > timeoutMs) throw new Error('waitFor 超时')
    await new Promise((resolve) => setTimeout(resolve, 15))
  }
}

describe('store e2e（真实 HTTP/SSE + 假 OpenAI 兼容服务，不 mock 网络层）', () => {
  let harness: Harness | null = null

  afterEach(async () => {
    useStoryStore.getState().reset()
    vi.unstubAllGlobals()
    if (harness) {
      await harness.close()
      harness = null
    }
  })

  it(
    '从首页开演一路玩到第三幕末：排练四阶段 → 第一幕 → 幕间 → 第二幕 → 幕间 → 第三幕 → 结局「余温」',
    async () => {
      harness = await startHarness()
      const baseUrl = harness.baseUrl
      const realFetch = globalThis.fetch
      const routed: typeof fetch = (input, init) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
        return realFetch(url.startsWith('/') ? `${baseUrl}${url}` : url, init)
      }
      vi.stubGlobal('fetch', routed)

      const store = useStoryStore
      await store.getState().start('保研公示前夜，我的申请表被撕碎了，而深夜的天台传来琴声。', '克制')

      // 第一幕就绪
      let s = store.getState()
      expect(s.phase).toBe('stage')
      expect(s.actIndex).toBe(1)
      expect(s.beatIndex).toBe(0)
      expect(s.story.fallback).toBe(false)
      expect(s.story.acts).toHaveLength(1)
      expect(s.story.brief.title).toBe('夜半琴声')
      expect(s.state).toEqual({ trust: 50, pressure: 50, truth: 50 })

      // 第一幕选 c1a → 390ms 结算 → 幕间（最短 1.8s）→ 第二幕
      const chosenAt1 = Date.now()
      store.getState().choose('c1a')
      expect(store.getState().choosing).toBe(true)
      await waitFor(() => store.getState().phase === 'interlude')
      expect(store.getState().actIndex).toBe(2)
      expect(store.getState().interlude?.status).toBe('running')
      await waitFor(() => store.getState().phase === 'stage' && store.getState().actIndex === 2 && store.getState().interlude === null)
      expect(Date.now() - chosenAt1).toBeGreaterThanOrEqual(390 + 1800 - 50)
      s = store.getState()
      expect(s.beatIndex).toBe(0)
      expect(s.story.acts.map((act) => act.index)).toEqual([1, 2])
      expect(s.state).toEqual({ trust: 38, pressure: 62, truth: 50 })

      // 第二幕选 c2a → 第三幕
      store.getState().choose('c2a')
      await waitFor(() => store.getState().phase === 'stage' && store.getState().actIndex === 3 && store.getState().interlude === null)
      s = store.getState()
      expect(s.story.acts.map((act) => act.index)).toEqual([1, 2, 3])
      expect(s.state).toEqual({ trust: 38, pressure: 44, truth: 38 })
      expect(s.path.map((entry) => entry.choiceId)).toEqual(['c1a', 'c2a'])

      // 第三幕选 c3b → 落幕中 → 结局
      store.getState().choose('c3b')
      await waitFor(() => {
        const current = store.getState()
        return current.phase === 'ending' && !current.endingPending && current.ending !== null
      })
      s = store.getState()
      expect(s.ending).toMatchObject({ id: 'e_ember', archetype: '余温', title: '余温' })
      expect(s.story.ending?.id).toBe('e_ember')
      expect(s.state).toEqual({ trust: 38, pressure: 52, truth: 30 })
      expect(s.path.map((entry) => entry.choiceId)).toEqual(['c1a', 'c2a', 'c3b'])
      expect(s.path.map((entry) => entry.actIndex)).toEqual([1, 2, 3])
      expect(s.story.acts).toHaveLength(3)
      expect(validateStory(s.story)).toEqual({ ok: true })
      expect(s.notice).toBeNull()

      // 上游共 7 次调用，顺序正确
      expect(harness.requests).toHaveLength(7)
      expect(harness.requests.map((request) => stageOf(request.body))).toEqual([
        { stage: 'brief' },
        { stage: 'cast' },
        { stage: 'outline' },
        { stage: 'act', actIndex: 1 },
        { stage: 'act', actIndex: 2 },
        { stage: 'act', actIndex: 3 },
        { stage: 'ending' },
      ])
      // 第二幕提示带上第一幕的选择与摘要
      const act2Prompt = (harness.requests[4].body.messages as Array<{ content: string }>)[1].content
      expect(act2Prompt).toContain('"choiceId":"c1a"')
      expect(act2Prompt).toContain('你选择了「你动过我的申请表？」')
      // 结局只带被选中的骨架 e_ember
      const endingPrompt = (harness.requests[6].body.messages as Array<{ content: string }>)[1].content
      expect(endingPrompt).toContain('结局原型：余温（由系统判定，不要更改）')
      expect(endingPrompt).toContain('"id":"e_ember"')
      expect(endingPrompt).not.toContain('"e_confess"')
    },
    20_000,
  )
})
