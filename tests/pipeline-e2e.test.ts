import { serve } from '@hono/node-server'
import type { EndingSkeleton } from '@shared/schema'
import { describe, expect, it } from 'vitest'
import { createApp } from '../server/app'
import { validateStory } from '../src/engine/validate'
import { ApiError, type StageName } from '../src/net/client'
import { generateStory, pickFirst, pickLast } from '../src/net/pipeline'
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

type MockReply = { raw: string; finishReason?: string }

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

function defaultReply(body: Record<string, unknown>): MockReply {
  const { stage, actIndex } = stageOf(body)
  if (stage === 'brief') return { raw: validBriefRaw }
  if (stage === 'cast') return { raw: validCastRaw }
  if (stage === 'outline') return { raw: validOutlineRaw }
  if (stage === 'act') return { raw: validActRaw((actIndex ?? 1) as 1 | 2 | 3) }
  if (stage === 'ending') {
    const messages = body.messages as Array<{ content: string }>
    const user = messages[1]?.content ?? ''
    const match = /<ending_skeleton>(.*?)<\/ending_skeleton>/s.exec(user)
    if (!match) return { raw: '{}' }
    const skeleton = JSON.parse(match[1]) as EndingSkeleton
    return { raw: validEndingRaw(skeleton.id) }
  }
  return { raw: '{}' }
}

interface Harness {
  baseUrl: string
  requests: CapturedLlmRequest[]
  close: () => Promise<void>
}

async function startHarness(reply: (request: CapturedLlmRequest, index: number) => MockReply = (request) => defaultReply(request.body)): Promise<Harness> {
  const mock = await startMockLlm((request, res, index) => {
    const result = reply(request, index)
    respondWithSse(res, result.raw, 3, result.finishReason ?? 'stop')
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

describe('pipeline e2e（真实 HTTP/SSE + 假 OpenAI 兼容服务）', () => {
  it('pickFirst：一条管线跑完 brief → cast → outline → 三幕 → ending，自动选首个可见选项落到「余温」', async () => {
    const harness = await startHarness()
    try {
      const stages: Array<{ stage: StageName; actIndex?: number }> = []
      const metas: Array<{ stage: StageName; attempts: number }> = []
      const deltas: Array<{ stage: StageName; text: string }> = []

      const result = await generateStory({
        premise: '保研公示前夜，我的申请表被撕碎了，而深夜的天台传来琴声。',
        tone: '克制',
        pick: pickFirst,
        baseUrl: harness.baseUrl,
        newId: () => 'story-test-1',
        createdAt: 1797000000000,
        onStage: (stage, actIndex) => stages.push({ stage, ...(actIndex !== undefined ? { actIndex } : {}) }),
        onMeta: (meta) =>
          metas.push({ stage: meta.stage, attempts: meta.attempts }),
        onDelta: (text, stage) => deltas.push({ stage, text }),
      })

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
      for (const request of harness.requests) {
        expect(request.body).toMatchObject({ model: 'mock-model', stream: true, response_format: { type: 'json_object' } })
      }

      // 第二幕请求带上了第一幕的选择与摘要；第三幕请求带上了最近 2 条 path
      const act2Prompt = (harness.requests[4].body.messages as Array<{ content: string }>)[1].content
      expect(act2Prompt).toContain('"choiceId":"c1a"')
      expect(act2Prompt).toContain('你选择了「')
      const act3Prompt = (harness.requests[5].body.messages as Array<{ content: string }>)[1].content
      expect(act3Prompt).toContain('"choiceId":"c1a"')
      expect(act3Prompt).toContain('"choiceId":"c2a"')
      expect(act3Prompt).toContain('<ending_directions>')

      // 结局请求只带被选中的骨架 e_ember
      const endingPrompt = (harness.requests[6].body.messages as Array<{ content: string }>)[1].content
      expect(endingPrompt).toContain('结局原型：余温（由系统判定，不要更改）')
      expect(endingPrompt).toContain('"id":"e_ember"')
      expect(endingPrompt).not.toContain('"e_confess"')

      // 选路与状态：c1a → c2a → c3a，终值 50 / 36 / 38 → 余温
      expect(result.path.map((entry) => entry.choiceId)).toEqual(['c1a', 'c2a', 'c3a'])
      expect(result.path.map((entry) => entry.text)).toEqual([
        '你动过我的申请表？',
        '签字，把这件事翻过去',
        '别停。等我一下',
      ])
      expect(result.finalState).toEqual({ trust: 50, pressure: 36, truth: 38 })
      expect(result.skeleton.id).toBe('e_ember')
      expect(result.skeleton.archetype).toBe('余温')

      // 故事完整且通过整剧校验
      expect(result.story.id).toBe('story-test-1')
      expect(result.story.createdAt).toBe(1797000000000)
      expect(result.story.fallback).toBe(false)
      expect(result.story.acts).toHaveLength(3)
      expect(result.story.ending).toMatchObject({ id: 'e_ember', archetype: '余温' })
      expect(validateStory(result.story)).toEqual({ ok: true })

      // 回调与耗时记录
      expect(stages.map((item) => item.stage)).toEqual(['brief', 'cast', 'outline', 'act', 'act', 'act', 'ending'])
      expect(stages[3]).toEqual({ stage: 'act', actIndex: 1 })
      expect(stages[5]).toEqual({ stage: 'act', actIndex: 3 })
      expect(metas).toHaveLength(7)
      expect(metas.every((item) => item.attempts === 1)).toBe(true)
      expect(deltas.length).toBeGreaterThan(0)
      expect(deltas.some((item) => item.stage === 'ending')).toBe(true)
      expect(result.timings.map((item) => item.stage)).toEqual(['brief', 'cast', 'outline', 'act', 'act', 'act', 'ending'])
      expect(result.timings.filter((item) => item.stage === 'act').map((item) => item.actIndex)).toEqual([1, 2, 3])
      expect(result.totalMs).toBeGreaterThanOrEqual(0)
    } finally {
      await harness.close()
    }
  })

  it('pickLast：信任不足时第二幕门控不可见，真相达到 68 后第三幕门控可选，落到「未寄出的信」', async () => {
    const harness = await startHarness()
    try {
      const result = await generateStory({
        premise: '保研公示前夜，我的申请表被撕碎了，而深夜的天台传来琴声。',
        tone: '悬疑',
        pick: pickLast,
        baseUrl: harness.baseUrl,
      })
      expect(result.path.map((entry) => entry.choiceId)).toEqual(['c1c', 'c2b', 'c3c'])
      expect(result.finalState).toEqual({ trust: 42, pressure: 50, truth: 98 })
      expect(result.skeleton.id).toBe('e_letter')
      expect(result.story.ending).toMatchObject({ id: 'e_letter', archetype: '未寄出的信' })
      expect(validateStory(result.story)).toEqual({ ok: true })

      const endingPrompt = (harness.requests[6].body.messages as Array<{ content: string }>)[1].content
      expect(endingPrompt).toContain('"id":"e_letter"')
      expect(endingPrompt).toContain('结局原型：未寄出的信（由系统判定，不要更改）')
    } finally {
      await harness.close()
    }
  })

  it('上游两次坏输出 → 管线抛 ApiError(SCHEMA_INVALID) 且不再继续后续阶段', async () => {
    const harness = await startHarness((request) => {
      const { stage } = stageOf(request.body)
      if (stage === 'brief') return { raw: validBriefRaw }
      return { raw: '这不是 JSON' }
    })
    try {
      const error = await generateStory({
        premise: '天台传来琴声。',
        tone: '克制',
        baseUrl: harness.baseUrl,
      }).catch((caught: unknown) => caught)
      expect(error).toBeInstanceOf(ApiError)
      expect((error as ApiError).code).toBe('BAD_JSON')
      expect((error as ApiError).fallback).toBe(true)
      // brief 1 次 + cast 正常 1 次 + cast 修复 1 次
      expect(harness.requests).toHaveLength(3)
    } finally {
      await harness.close()
    }
  })
})
