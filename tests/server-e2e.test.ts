import { serve } from '@hono/node-server'
import type { Brief, Cast, Outline } from '@shared/schema'
import { describe, expect, it } from 'vitest'
import { createApp } from '../server/app'
import { PROMPT_VERSION } from '../server/llm/prompts'
import {
  parseSse,
  respondWithSse,
  seed,
  startMockLlm,
  validBriefRaw,
  validCastRaw,
  validOutlineRaw,
} from './helpers/server-fixtures'

interface DonePayload {
  data: unknown
  meta: { ms: number; attempts: number; model: string; promptVersion: string }
}

describe('server e2e（真实 HTTP + 假 OpenAI 兼容服务）', () => {
  it('brief → cast → outline 经真实 HTTP/SSE 跑通，上游收到流式 JSON 模式请求', async () => {
    const raws = [validBriefRaw, validCastRaw, validOutlineRaw]
    const mock = await startMockLlm((_req, res, index) => {
      respondWithSse(res, raws[Math.min(index, raws.length - 1)], 3)
    })
    const closers: Array<() => Promise<void>> = []
    try {
      const app = createApp({
        env: {
          llmBaseUrl: mock.baseURL,
          llmApiKey: 'e2e-server-key',
          llmModel: 'mock-model',
          port: 0,
          demoMode: false,
          rateLimitPer10Min: 50,
        },
        log: () => {},
        heartbeatMs: 15_000,
        serveStatic: false,
      })
      const port = await new Promise<number>((resolve) => {
        const instance = serve({ fetch: app.fetch, port: 0, hostname: '127.0.0.1' }, (info) => resolve(info.port))
        closers.push(
          () =>
            new Promise<void>((done) => {
              const httpServer = instance as unknown as {
                closeAllConnections?: () => void
                close: (callback: () => void) => void
              }
              httpServer.closeAllConnections?.()
              httpServer.close(() => done())
            }),
        )
      })
      const base = `http://127.0.0.1:${port}`

      const health = await fetch(`${base}/api/health`)
      expect(health.status).toBe(200)
      expect(await health.json()).toEqual({ ok: true, promptVersion: PROMPT_VERSION })
      expect(health.headers.get('x-content-type-options')).toBe('nosniff')
      expect(health.headers.get('referrer-policy')).toBe('no-referrer')

      const post = async (path: string, body: unknown) => {
        const res = await fetch(`${base}${path}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        expect(res.status).toBe(200)
        expect(res.headers.get('content-type')).toBe('text/event-stream; charset=utf-8')
        expect(res.headers.get('cache-control')).toBe('no-cache, no-transform')
        expect(res.headers.get('x-accel-buffering')).toBe('no')
        expect(res.headers.get('x-content-type-options')).toBe('nosniff')
        expect(res.headers.get('referrer-policy')).toBe('no-referrer')
        return parseSse(await res.text())
      }

      const briefEvents = await post('/api/story/brief', {
        premise: '保研公示前夜，申请表被撕碎，天台传来琴声。',
        tone: '悬疑',
      })
      expect(briefEvents.map((event) => event.event)).toEqual(['stage', 'delta', 'delta', 'delta', 'done'])
      const briefDone = briefEvents.at(-1)!.data as DonePayload
      const brief = briefDone.data as Brief
      expect(brief.title).toBe(seed.story.brief.title)
      expect(briefDone.meta).toMatchObject({ attempts: 1, model: 'mock-model', promptVersion: PROMPT_VERSION })

      const castEvents = await post('/api/story/cast', { brief })
      expect(castEvents.at(-1)?.event).toBe('done')
      const castDone = castEvents.at(-1)!.data as DonePayload
      const cast = castDone.data as Cast
      expect(cast).toHaveLength(3)

      const outlineEvents = await post('/api/story/outline', { brief, cast })
      expect(outlineEvents.at(-1)?.event).toBe('done')
      const outline = (outlineEvents.at(-1)!.data as DonePayload).data as Outline
      expect(outline.acts).toHaveLength(3)
      expect(outline.endings.length).toBeGreaterThanOrEqual(2)

      expect(mock.requests).toHaveLength(3)
      for (const request of mock.requests) {
        expect(request.url).toBe('/v1/chat/completions')
        expect(request.body).toMatchObject({
          model: 'mock-model',
          stream: true,
          response_format: { type: 'json_object' },
        })
      }
    } finally {
      for (const close of closers) await close()
      await mock.close()
    }
  })
})
