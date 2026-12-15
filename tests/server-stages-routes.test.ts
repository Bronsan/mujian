import type { Cast, Ending, StateMap } from '@shared/schema'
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
  validActRaw,
  validEndingRaw,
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
  llmApiKey: '{{SECRET_3bke6f5j}}',
  llmModel: 'test-model',
  port: 8787,
  demoMode: false,
  rateLimitPer10Min: 50,
}

const jsonHeaders = { 'Content-Type': 'application/json' }
const INITIAL = { trust: 50, pressure: 50, truth: 50 }

function setup(
  script: ScriptStep[],
  options: { env?: Partial<ServerEnv>; deps?: Partial<AppDeps> } = {},
) {
  const backend = new ScriptedBackend(script)
  const logs: string[] = []
  const app = createApp({
    env: { ...baseEnv, ...options.env },
    createBackend: () => backend,
    log: (line) => logs.push(line),
    heartbeatMs: 15_000,
    serveStatic: false,
    ...options.deps,
  })
  return { app, backend, logs }
}

function actBody(index: 1 | 2 | 3, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    brief: seed.story.brief,
    cast: seed.story.cast,
    outline: seed.story.outline,
    index,
    state: { ...INITIAL },
    path: [],
    previousSummary: '',
    ...overrides,
  }
}

function endingBody(
  state: StateMap,
  archetype: string,
  endingId?: string,
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    brief: seed.story.brief,
    cast: seed.story.cast,
    outline: seed.story.outline,
    state,
    path: [
      {
        actIndex: 1,
        choiceId: 'c1a',
        text: '你动过我的申请表？',
        effects: { trust: -12, pressure: 12 },
        stateAfter: { trust: 38, pressure: 62, truth: 50 },
      },
    ],
    archetype,
    ...(endingId !== undefined ? { endingId } : {}),
    ...overrides,
  }
}

function post(app: ReturnType<typeof createApp>, path: string, body: unknown, ip = '10.1.0.1') {
  return app.request(path, {
    method: 'POST',
    headers: { ...jsonHeaders, 'x-forwarded-for': ip },
    body: JSON.stringify(body),
  })
}

describe('server routes: /api/story/act', () => {
  it('真实流式 SSE 返回 stage / delta / done，data 为 Act，日志不含正文', async () => {
    const { app, backend, logs } = setup([validActRaw(2)])
    const res = await post(app, '/api/story/act', actBody(2, { previousSummary: '上一幕的摘要' }))
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toBe('text/event-stream; charset=utf-8')

    const events = parseSse(await res.text())
    expect(events.map((event) => event.event)).toEqual(['stage', 'delta', 'delta', 'done'])
    expect(events[0].data).toEqual({ stage: 'act', status: 'start' })
    const done = events.at(-1)!.data as DonePayload
    expect(done.data).toEqual(seed.story.acts[1])
    expect(done.meta).toMatchObject({ attempts: 1, model: 'test-model', promptVersion: PROMPT_VERSION })

    expect(backend.calls).toHaveLength(1)
    expect(backend.calls[0].messages[1].content).toContain('写第 2 幕')
    expect(backend.calls[0].messages[1].content).toContain('上一幕的摘要')
    expect(backend.calls[0].temperature).toBe(0.95)
    expect(backend.calls[0].maxTokens).toBe(4096)

    expect(logs).toHaveLength(1)
    expect(logs[0]).toMatch(/^stage=act ms=\d+ attempts=1 ok=true$/)
    expect(logs.join('\n')).not.toContain('上一幕的摘要')
    expect(logs.join('\n')).not.toContain('{{SECRET_3bke6f5j}}')
  })

  it('校验请求体：index 非法 / path 超 3 条 / summary 超 200 字 / cast 重复 / outline 无兜底 → 400 且不调用模型', async () => {
    const { app, backend } = setup([validActRaw(1)])

    const badIndex = await post(app, '/api/story/act', actBody(1, { index: 4 }))
    expect(badIndex.status).toBe(400)
    const badIndexBody = (await badIndex.json()) as { code: string; detail: string[] }
    expect(badIndexBody.code).toBe('BAD_REQUEST')
    expect(badIndexBody.detail.join(' ')).toContain('index')

    const pathEntry = {
      actIndex: 1,
      choiceId: 'c1a',
      text: 'x',
      effects: { trust: 1 },
      stateAfter: INITIAL,
    }
    const tooManyPath = await post(app, '/api/story/act', actBody(2, { path: [pathEntry, pathEntry, pathEntry, pathEntry] }))
    expect(tooManyPath.status).toBe(400)

    const longSummary = await post(app, '/api/story/act', actBody(2, { previousSummary: '字'.repeat(201) }))
    expect(longSummary.status).toBe(400)

    const dupCast: Cast = seed.story.cast.map((member, index) =>
      index === 1 ? { ...member, id: seed.story.cast[0].id } : member,
    )
    const dupRes = await post(app, '/api/story/act', actBody(1, { cast: dupCast }))
    expect(dupRes.status).toBe(400)
    expect(((await dupRes.json()) as { detail: string[] }).detail.join(' ')).toContain('id 重复')

    const outline = structuredClone(seed.story.outline)
    outline.endings[outline.endings.length - 1].rule = [{ key: 'trust', gte: 99 }]
    const noCatchAll = await post(app, '/api/story/act', actBody(1, { outline }))
    expect(noCatchAll.status).toBe(400)
    expect(((await noCatchAll.json()) as { detail: string[] }).detail.join(' ')).toContain('兜底')

    expect(backend.calls).toHaveLength(0)
  })

  it('两次输出都不合法 → SSE error(SCHEMA_INVALID, fallback: true) 并记录日志', async () => {
    const noGate = JSON.stringify({
      ...structuredClone(seed.story.acts[1]),
      choices: seed.story.acts[1].choices.map((choice) => ({ ...choice, requires: undefined })),
    })
    const { app, logs } = setup([noGate, noGate])
    const res = await post(app, '/api/story/act', actBody(2))
    expect(res.status).toBe(200)
    const events = parseSse(await res.text())
    expect(events.at(-1)?.event).toBe('error')
    expect(events.at(-1)!.data).toMatchObject({ code: 'SCHEMA_INVALID', fallback: true })
    expect(logs[0]).toContain('ok=false code=SCHEMA_INVALID')
  })

  it('上游超时映射为 SSE error(LLM_TIMEOUT) 且不触发修复', async () => {
    const timeout = new StageError('LLM_TIMEOUT', '模型响应超时', { fallback: true })
    const { app, backend } = setup([timeout])
    const res = await post(app, '/api/story/act', actBody(1))
    const events = parseSse(await res.text())
    expect(events.map((event) => event.event)).toEqual(['stage', 'error'])
    expect(events[1].data).toMatchObject({ code: 'LLM_TIMEOUT', fallback: true })
    expect(backend.calls).toHaveLength(1)
  })

  it('act 端点同样受按 IP 限流', async () => {
    let now = 0
    const limiter = new RateLimiter(1, 10 * 60 * 1000, () => now)
    const { app } = setup([validActRaw(1), validActRaw(1)], { deps: { limiter } })
    expect((await post(app, '/api/story/act', actBody(1), '7.7.7.7')).status).toBe(200)
    const denied = await post(app, '/api/story/act', actBody(1), '7.7.7.7')
    expect(denied.status).toBe(429)
    expect(await denied.json()).toMatchObject({ code: 'RATE_LIMITED' })
    now = 10 * 60 * 1000
    expect((await post(app, '/api/story/act', actBody(1), '7.7.7.7')).status).toBe(200)
  })
})

describe('server routes: /api/story/ending', () => {
  it('服务端判定结局原型并生成结局：state 50/50/50 → 余温（e_ember）', async () => {
    const { app, backend, logs } = setup([validEndingRaw('e_ember')])
    const res = await post(app, '/api/story/ending', endingBody({ ...INITIAL }, '余温', 'e_ember'))
    expect(res.status).toBe(200)
    const events = parseSse(await res.text())
    expect(events.map((event) => event.event)).toEqual(['stage', 'delta', 'delta', 'done'])
    expect(events[0].data).toEqual({ stage: 'ending', status: 'start' })
    const done = events.at(-1)!.data as DonePayload
    const ending = done.data as Ending
    expect(ending.id).toBe('e_ember')
    expect(ending.archetype).toBe('余温')
    expect(done.meta.promptVersion).toBe(PROMPT_VERSION)

    const prompt = backend.calls[0].messages[1].content
    expect(prompt).toContain('结局原型：余温（由系统判定，不要更改）')
    expect(prompt).toContain('"id":"e_ember"')
    expect(prompt).not.toContain('"e_confess"')
    expect(backend.calls[0].temperature).toBe(0.9)
    expect(logs[0]).toMatch(/^stage=ending ms=\d+ attempts=1 ok=true$/)
  })

  it('endingId 可省略：只传 archetype 且与判定一致即可', async () => {
    const { app } = setup([validEndingRaw('e_ember')])
    const res = await post(app, '/api/story/ending', endingBody({ ...INITIAL }, '余温'))
    expect(res.status).toBe(200)
    const events = parseSse(await res.text())
    expect((events.at(-1)!.data as DonePayload).data).toMatchObject({ id: 'e_ember', archetype: '余温' })
  })

  it('服务端重新判定：archetype 与状态不符 → 400，detail 指出应为的原型', async () => {
    const { app, backend } = setup([validEndingRaw('e_confess')])
    const res = await post(app, '/api/story/ending', endingBody({ ...INITIAL }, '坦白', 'e_confess'))
    expect(res.status).toBe(400)
    const body = (await res.json()) as { code: string; detail: string[] }
    expect(body.code).toBe('BAD_REQUEST')
    expect(body.detail.join(' ')).toContain('archetype 与状态判定不一致：应为「余温」')
    expect(backend.calls).toHaveLength(0)
  })

  it('endingId 与判定骨架不符 → 400', async () => {
    const { app, backend } = setup([validEndingRaw('e_ember')])
    const res = await post(app, '/api/story/ending', endingBody({ ...INITIAL }, '余温', 'e_confess'))
    expect(res.status).toBe(400)
    const body = (await res.json()) as { detail: string[] }
    expect(body.detail.join(' ')).toContain('endingId 与状态判定不一致：应为「e_ember」')
    expect(backend.calls).toHaveLength(0)
  })

  it('结局规则按 outline 顺序优先判定：pressure=75, trust=90, truth=90 → 崩解 e_break', async () => {
    const { app, backend } = setup([validEndingRaw('e_break')])
    const high = { trust: 90, pressure: 75, truth: 90 }
    const wrong = await post(app, '/api/story/ending', endingBody(high, '坦白', 'e_confess'))
    expect(wrong.status).toBe(400)
    expect(((await wrong.json()) as { detail: string[] }).detail.join(' ')).toContain('应为「崩解」')

    const ok = await post(app, '/api/story/ending', endingBody(high, '崩解', 'e_break'))
    expect(ok.status).toBe(200)
    const events = parseSse(await ok.text())
    expect((events.at(-1)!.data as DonePayload).data).toMatchObject({ id: 'e_break', archetype: '崩解' })
    expect(backend.calls).toHaveLength(1)
  })

  it('请求体不合法（缺 archetype / 非法路径 / cast 重复）→ 400 且不调用模型', async () => {
    const { app, backend } = setup([validEndingRaw('e_ember')])
    const body = endingBody({ ...INITIAL }, '余温')
    delete body.archetype
    expect((await post(app, '/api/story/ending', body)).status).toBe(400)

    const badPath = endingBody({ ...INITIAL }, '余温', 'e_ember', {
      path: [{ actIndex: 9, choiceId: 'x', text: 'y', effects: {}, stateAfter: INITIAL }],
    })
    expect((await post(app, '/api/story/ending', badPath)).status).toBe(400)

    const badState = endingBody({ trust: 101, pressure: 50, truth: 50 } as unknown as StateMap, '余温', 'e_ember')
    expect((await post(app, '/api/story/ending', badState)).status).toBe(400)

    const dupCast: Cast = seed.story.cast.map((member, index) =>
      index === 1 ? { ...member, color: seed.story.cast[0].color } : member,
    )
    const dup = await post(app, '/api/story/ending', endingBody({ ...INITIAL }, '余温', 'e_ember', { cast: dupCast }))
    expect(dup.status).toBe(400)
    expect(((await dup.json()) as { detail: string[] }).detail.join(' ')).toContain('color 重复')

    expect(backend.calls).toHaveLength(0)
  })

  it('模型两次写错原型 → SSE error(SCHEMA_INVALID, fallback: true)', async () => {
    const wrong = validEndingRaw('e_confess')
    const { app, logs } = setup([wrong, wrong])
    const res = await post(app, '/api/story/ending', endingBody({ ...INITIAL }, '余温', 'e_ember'))
    expect(res.status).toBe(200)
    const events = parseSse(await res.text())
    const error = events.at(-1)!.data as ErrorPayload
    expect(events.at(-1)?.event).toBe('error')
    expect(error.code).toBe('SCHEMA_INVALID')
    expect(error.fallback).toBe(true)
    expect(error.detail.join(' ')).toContain('ending.archetype 必须为「余温」')
    expect(logs[0]).toContain('stage=ending')
    expect(logs[0]).toContain('code=SCHEMA_INVALID')
  })
})
