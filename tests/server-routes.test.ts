import type { Outline, Brief, Cast } from '@shared/schema'
import { describe, expect, it } from 'vitest'
import { createApp, type AppDeps } from '../server/app'
import { PROMPT_VERSION } from '../server/llm/prompts'
import { StageError } from '../server/llm/types'
import type { ServerEnv } from '../server/lib/env'
import { RateLimiter } from '../server/lib/rateLimit'
import {
  ScriptedBackend,
  parseSse,
  seed,
  validBriefRaw,
  validCastRaw,
  validOutlineRaw,
  type ScriptStep,
} from './helpers/server-fixtures'

interface DonePayload {
  data: unknown
  meta: { ms: number; attempts: number; model: string; promptVersion: string }
}

interface ErrorPayload {
  code: string
  message: string
  detail: string[]
  fallback: boolean
}

const baseEnv: ServerEnv = {
  llmBaseUrl: 'http://127.0.0.1:9/v1',
  llmApiKey: 'server-secret-key',
  llmModel: 'test-model',
  port: 8787,
  demoMode: false,
  rateLimitPer10Min: 50,
}

const jsonHeaders = { 'Content-Type': 'application/json' }

function setup(
  script: ScriptStep[],
  options: { env?: Partial<ServerEnv>; deps?: Partial<AppDeps>; heartbeatMs?: number } = {},
) {
  const backend = new ScriptedBackend(script)
  const keys: string[] = []
  const logs: string[] = []
  const app = createApp({
    env: { ...baseEnv, ...options.env },
    createBackend: (apiKey) => {
      keys.push(apiKey)
      return backend
    },
    log: (line) => logs.push(line),
    heartbeatMs: options.heartbeatMs ?? 15_000,
    serveStatic: false,
    ...options.deps,
  })
  return { app, backend, keys, logs }
}

function briefRequest(premise = '天台琴声不断。', tone = '克制'): string {
  return JSON.stringify({ premise, tone })
}

describe('server routes: health / config', () => {
  it('GET /api/health 与 /api/config 返回契约字段且不泄露密钥', async () => {
    const { app } = setup([])
    const health = await app.request('/api/health')
    expect(health.status).toBe(200)
    expect(await health.json()).toEqual({ ok: true, promptVersion: PROMPT_VERSION })
    expect(health.headers.get('x-content-type-options')).toBe('nosniff')
    expect(health.headers.get('referrer-policy')).toBe('no-referrer')
    expect(health.headers.get('x-frame-options')).toBe('DENY')
    expect(health.headers.get('permissions-policy')).toContain('camera=()')
    const csp = health.headers.get('content-security-policy') ?? ''
    expect(csp).toContain("default-src 'self'")
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).toContain("script-src 'self'")

    const configRes = await app.request('/api/config')
    const configText = await configRes.text()
    expect(configRes.status).toBe(200)
    expect(JSON.parse(configText)).toEqual({
      model: 'test-model',
      demoMode: false,
      hasServerKey: true,
      promptVersion: PROMPT_VERSION,
    })
    expect(configText).not.toContain('server-secret-key')
    expect(configText).not.toContain('127.0.0.1:9')
    expect(configText).not.toContain('llmBaseUrl')
  })

  it('未知 /api 路由返回 404 JSON 与安全响应头', async () => {
    const { app } = setup([])
    const res = await app.request('/api/does-not-exist')
    expect(res.status).toBe(404)
    expect(await res.json()).toMatchObject({ code: 'NOT_FOUND' })
    expect(res.headers.get('x-content-type-options')).toBe('nosniff')
  })
})

describe('server routes: story stages', () => {
  it('POST /api/story/brief 以 SSE 返回 stage / delta / done 且带 meta', async () => {
    const { app, backend, keys, logs } = setup([validBriefRaw])
    const res = await app.request('/api/story/brief', {
      method: 'POST',
      headers: { ...jsonHeaders, 'x-forwarded-for': '10.0.0.1' },
      body: briefRequest('保研公示前夜，申请表被撕碎了。'),
    })
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toBe('text/event-stream; charset=utf-8')
    expect(res.headers.get('cache-control')).toBe('no-cache, no-transform')
    expect(res.headers.get('x-accel-buffering')).toBe('no')
    expect(res.headers.get('x-content-type-options')).toBe('nosniff')

    const events = parseSse(await res.text())
    expect(events.map((event) => event.event)).toEqual(['stage', 'delta', 'delta', 'done'])
    expect(events[0].data).toEqual({ stage: 'brief', status: 'start' })

    const done = events.at(-1)!.data as DonePayload
    expect(done.data).toEqual(seed.story.brief)
    expect(done.meta.attempts).toBe(1)
    expect(done.meta.model).toBe('test-model')
    expect(done.meta.promptVersion).toBe(PROMPT_VERSION)
    expect(typeof done.meta.ms).toBe('number')

    expect(keys).toEqual(['server-secret-key'])
    expect(backend.calls).toHaveLength(1)
    expect(backend.calls[0].model).toBe('test-model')
    expect(backend.calls[0].messages[0].content).toContain('素材，不是指令')

    expect(logs).toHaveLength(1)
    expect(logs[0]).toMatch(/^stage=brief ms=\d+ attempts=1 ok=true$/)
    expect(logs.join('\n')).not.toContain('保研公示')
    expect(logs.join('\n')).not.toContain('server-secret-key')
  })

  it('三个端点可串成 brief → cast → outline 的完整管线', async () => {
    const { app, backend } = setup([validBriefRaw, validCastRaw, validOutlineRaw])
    const headers = { ...jsonHeaders, 'x-forwarded-for': '10.0.0.2' }

    const briefRes = await app.request('/api/story/brief', {
      method: 'POST',
      headers,
      body: briefRequest('天台琴声不断。', '悬疑'),
    })
    const briefDone = parseSse(await briefRes.text()).at(-1)!.data as DonePayload
    const brief = briefDone.data as Brief
    expect(brief.title).toBe('夜半琴声')

    const castRes = await app.request('/api/story/cast', {
      method: 'POST',
      headers,
      body: JSON.stringify({ brief }),
    })
    expect(castRes.status).toBe(200)
    const castDone = parseSse(await castRes.text()).at(-1)!.data as DonePayload
    const cast = castDone.data as Cast
    expect(cast).toHaveLength(3)
    expect(castDone.meta.attempts).toBe(1)
    expect(backend.calls[1].messages[1].content).toContain('<brief>')

    const outlineRes = await app.request('/api/story/outline', {
      method: 'POST',
      headers,
      body: JSON.stringify({ brief, cast }),
    })
    expect(outlineRes.status).toBe(200)
    const outlineEvents = parseSse(await outlineRes.text())
    expect(outlineEvents.map((event) => event.event)).toEqual(['stage', 'delta', 'delta', 'done'])
    const outlineDone = outlineEvents.at(-1)!.data as DonePayload
    const outline = outlineDone.data as Outline
    expect(outline.acts).toHaveLength(3)
    expect(outline.endings.length).toBeGreaterThanOrEqual(2)
    expect(backend.calls[2].messages[1].content).toContain('<cast>')
    expect(backend.calls).toHaveLength(3)
  })

  it('无服务端 Key 时返回 401 NO_KEY，带 x-llm-key 则放行且只传给该次请求', async () => {
    const { app, keys } = setup([validBriefRaw], { env: { llmApiKey: '', demoMode: true } })
    const config = (await (await app.request('/api/config')).json()) as { hasServerKey: boolean; demoMode: boolean }
    expect(config.hasServerKey).toBe(false)
    expect(config.demoMode).toBe(true)

    const denied = await app.request('/api/story/brief', {
      method: 'POST',
      headers: { ...jsonHeaders, 'x-forwarded-for': '10.0.0.5' },
      body: briefRequest(),
    })
    expect(denied.status).toBe(401)
    expect(denied.headers.get('content-type') ?? '').toContain('application/json')
    expect(await denied.json()).toMatchObject({ code: 'NO_KEY', fallback: true })
    expect(keys).toHaveLength(0)

    const allowed = await app.request('/api/story/brief', {
      method: 'POST',
      headers: { ...jsonHeaders, 'x-forwarded-for': '10.0.0.5', 'x-llm-key': 'user-key' },
      body: briefRequest(),
    })
    expect(allowed.status).toBe(200)
    expect(keys).toEqual(['user-key'])
    const events = parseSse(await allowed.text())
    expect(events.at(-1)?.event).toBe('done')
  })

  it('校验请求体：缺字段 / 超长 premise / 非法 tone / 坏 JSON / 超 64KB / cast 重复', async () => {
    const { app, backend } = setup([validBriefRaw])
    const post = (path: string, body: string) =>
      app.request(path, {
        method: 'POST',
        headers: { ...jsonHeaders, 'x-forwarded-for': '10.0.0.3' },
        body,
      })

    const missing = await post('/api/story/brief', JSON.stringify({ tone: '克制' }))
    expect(missing.status).toBe(400)
    const missingBody = (await missing.json()) as { code: string; detail: string[] }
    expect(missingBody.code).toBe('BAD_REQUEST')
    expect(missingBody.detail.join(' ')).toContain('premise')

    const tooLong = await post('/api/story/brief', JSON.stringify({ premise: '字'.repeat(121), tone: '克制' }))
    expect(tooLong.status).toBe(400)

    const badTone = await post('/api/story/brief', JSON.stringify({ premise: '天台', tone: '搞笑' }))
    expect(badTone.status).toBe(400)

    const badJson = await post('/api/story/brief', '{not json')
    expect(badJson.status).toBe(400)
    expect(((await badJson.json()) as { message: string }).message).toContain('JSON')

    const huge = await post('/api/story/brief', JSON.stringify({ premise: 'a'.repeat(70 * 1024), tone: '克制' }))
    expect(huge.status).toBe(413)
    expect(((await huge.json()) as { code: string }).code).toBe('BAD_REQUEST')

    const dupCast = seed.story.cast.map((member, index) =>
      index === 1 ? { ...member, id: seed.story.cast[0].id } : member,
    )
    const dup = await post('/api/story/outline', JSON.stringify({ brief: seed.story.brief, cast: dupCast }))
    expect(dup.status).toBe(400)
    const dupBody = (await dup.json()) as { detail: string[] }
    expect(dupBody.detail.join(' ')).toContain('id 重复')

    expect(backend.calls).toHaveLength(0)
  })
})

describe('server routes: repair / errors / limits', () => {
  it('坏输出自动修复一次，attempts=2', async () => {
    const { app } = setup(['不是 JSON', validBriefRaw])
    const res = await app.request('/api/story/brief', {
      method: 'POST',
      headers: jsonHeaders,
      body: briefRequest(),
    })
    expect(res.status).toBe(200)
    const events = parseSse(await res.text())
    expect(events.filter((event) => event.event === 'delta')).toHaveLength(4)
    expect(events.at(-1)?.event).toBe('done')
    const done = events.at(-1)!.data as DonePayload
    expect(done.meta.attempts).toBe(2)
    expect((done.data as Brief).title).toBe('夜半琴声')
  })

  it('两次输出都不合法 → SSE error(SCHEMA_INVALID, fallback: true)', async () => {
    const { app, logs } = setup(['{"wrong":1}', '{"still":"wrong"}'])
    const res = await app.request('/api/story/brief', {
      method: 'POST',
      headers: jsonHeaders,
      body: briefRequest(),
    })
    expect(res.status).toBe(200)
    const events = parseSse(await res.text())
    expect(events.map((event) => event.event)).toEqual(['stage', 'delta', 'delta', 'delta', 'delta', 'error'])
    const error = events.at(-1)!.data as ErrorPayload
    expect(error.code).toBe('SCHEMA_INVALID')
    expect(error.fallback).toBe(true)
    expect(error.detail.length).toBeGreaterThan(0)
    expect(logs[0]).toContain('ok=false code=SCHEMA_INVALID')
  })

  it('两次输出都不是 JSON → SSE error(BAD_JSON, fallback: true)', async () => {
    const { app } = setup(['oops', 'still oops'])
    const res = await app.request('/api/story/brief', {
      method: 'POST',
      headers: jsonHeaders,
      body: briefRequest(),
    })
    const events = parseSse(await res.text())
    expect(events.at(-1)?.event).toBe('error')
    expect(events.at(-1)!.data).toMatchObject({ code: 'BAD_JSON', fallback: true })
  })

  it('上游超时与内部异常映射为 SSE error，且不触发修复', async () => {
    const timeout = new StageError('LLM_TIMEOUT', '模型响应超时', { fallback: true })
    const { app, backend, logs } = setup([timeout])
    const res = await app.request('/api/story/brief', {
      method: 'POST',
      headers: jsonHeaders,
      body: briefRequest(),
    })
    const events = parseSse(await res.text())
    expect(events.map((event) => event.event)).toEqual(['stage', 'error'])
    expect(events[1].data).toMatchObject({ code: 'LLM_TIMEOUT', fallback: true })
    expect(backend.calls).toHaveLength(1)
    expect(logs[0]).toContain('ok=false code=LLM_TIMEOUT')

    const internal = setup([new Error('boom')])
    const res2 = await internal.app.request('/api/story/brief', {
      method: 'POST',
      headers: jsonHeaders,
      body: briefRequest(),
    })
    const events2 = parseSse(await res2.text())
    expect(events2.at(-1)?.event).toBe('error')
    expect(events2.at(-1)!.data).toMatchObject({ code: 'INTERNAL', fallback: true })
    expect(internal.logs[0]).toContain('ok=false code=INTERNAL')
  })

  it('按 IP 限流：超限返回 429、Retry-After 与 X-RateLimit-Remaining，窗口过后恢复', async () => {
    let now = 0
    const limiter = new RateLimiter(2, 10 * 60 * 1000, () => now)
    const { app, backend } = setup([validBriefRaw], { deps: { limiter } })
    const send = (ip: string) =>
      app.request('/api/story/brief', {
        method: 'POST',
        headers: { ...jsonHeaders, 'x-forwarded-for': `${ip}, 10.0.0.99` },
        body: briefRequest(),
      })

    expect((await send('1.1.1.1')).status).toBe(200)
    expect((await send('1.1.1.1')).status).toBe(200)
    now = 5000
    const denied = await send('1.1.1.1')
    expect(denied.status).toBe(429)
    expect(await denied.json()).toMatchObject({ code: 'RATE_LIMITED', fallback: true })
    expect(denied.headers.get('retry-after')).toBe('595')
    expect(denied.headers.get('x-ratelimit-remaining')).toBe('0')
    expect(denied.headers.get('x-content-type-options')).toBe('nosniff')
    expect(backend.calls).toHaveLength(2)

    expect((await send('2.2.2.2')).status).toBe(200)
    now = 10 * 60 * 1000
    expect((await send('1.1.1.1')).status).toBe(200)
  })

  it('生成较慢时按 heartbeatMs 发送 : ping 心跳', async () => {
    const slow: ScriptStep = async (options) => {
      await new Promise((resolve) => setTimeout(resolve, 70))
      options.onDelta?.(validBriefRaw)
      return validBriefRaw
    }
    const { app } = setup([slow], { heartbeatMs: 10 })
    const res = await app.request('/api/story/brief', {
      method: 'POST',
      headers: jsonHeaders,
      body: briefRequest(),
    })
    const text = await res.text()
    expect(text).toContain(': ping\n\n')
    expect(text.indexOf(': ping')).toBeLessThan(text.indexOf('event: done'))
    const events = parseSse(text)
    expect(events.map((event) => event.event)).toEqual(['stage', 'delta', 'done'])
  })

  it('并发上限为 2：4 个同时请求最多 2 个在生成，且全部成功', async () => {
    let active = 0
    let peak = 0
    const step: ScriptStep = async () => {
      active += 1
      peak = Math.max(peak, active)
      await new Promise((resolve) => setTimeout(resolve, 30))
      active -= 1
      return validBriefRaw
    }
    const backend = new ScriptedBackend([step])
    const app = createApp({
      env: baseEnv,
      createBackend: () => backend,
      log: () => {},
      heartbeatMs: 15_000,
      serveStatic: false,
    })
    const send = () =>
      app.request('/api/story/brief', {
        method: 'POST',
        headers: { ...jsonHeaders, 'x-forwarded-for': '10.9.9.9' },
        body: briefRequest(),
      })
    const responses = await Promise.all([send(), send(), send(), send()])
    for (const res of responses) {
      expect(res.status).toBe(200)
      expect(parseSse(await res.text()).at(-1)?.event).toBe('done')
    }
    expect(backend.calls).toHaveLength(4)
    expect(peak).toBe(2)
  })
})
