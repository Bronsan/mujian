import { describe, expect, it } from 'vitest'
import { ApiError, streamStage, type StageMeta } from '@/net/client'
import { buildPreviousSummary, pickFirst, pickLast } from '@/net/pipeline'
import { createSseParser, parseSseBlock } from '@/net/sse'
import { seed } from './helpers/server-fixtures'

const encoder = new TextEncoder()

function streamResponse(chunks: string[], status = 200, headers: Record<string, string> = {}): Response {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk))
      controller.close()
    },
  })
  return new Response(stream, {
    status,
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8', ...headers },
  })
}

interface CapturedRequest {
  url: string
  init: RequestInit | undefined
}

function fakeFetch(response: Response | (() => Promise<Response>)): { fetchImpl: typeof fetch; requests: CapturedRequest[] } {
  const requests: CapturedRequest[] = []
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    requests.push({ url: String(input), init })
    return typeof response === 'function' ? response() : response
  }) as typeof fetch
  return { fetchImpl, requests }
}

const meta: StageMeta = { ms: 120, attempts: 1, model: 'm', promptVersion: '2026-12-14.3' }

function sse(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
}

describe('net/sse: parseSseBlock / createSseParser', () => {
  it('解析 event 与 data，忽略心跳注释，多行 data 用换行拼接', () => {
    expect(parseSseBlock('event: delta\ndata: {"text":"hi"}')).toEqual({ event: 'delta', data: '{"text":"hi"}' })
    expect(parseSseBlock(': ping')).toBeNull()
    expect(parseSseBlock('event: x')).toBeNull()
    expect(parseSseBlock('event: message\ndata: line1\ndata: line2')).toEqual({ event: 'message', data: 'line1\nline2' })
    expect(parseSseBlock('event: delta\r\ndata: {"a":1}\r\n')).toEqual({ event: 'delta', data: '{"a":1}' })
  })

  it('任意切分（逐字符、CRLF 跨块）都能还原事件，心跳块被忽略', () => {
    const full =
      ': ping\n\n' +
      sse('stage', { stage: 'act', status: 'start' }).replace(/\n/g, '\r\n') +
      ': ping\n\n' +
      sse('delta', { text: '{"id":' }) +
      sse('done', { data: { id: 'act1' }, meta }) +
      '\n'
    for (const size of [1, 2, 3, 7, full.length]) {
      const parser = createSseParser()
      const events: Array<{ event: string; data: string }> = []
      for (let i = 0; i < full.length; i += size) {
        events.push(...parser.push(full.slice(i, i + size)))
      }
      events.push(...parser.flush())
      expect(events.map((event) => event.event)).toEqual(['stage', 'delta', 'done'])
      expect(JSON.parse(events[2].data)).toEqual({ data: { id: 'act1' }, meta })
    }
  })

  it('flush 能解析没有以空行收尾的最后一块；空块与空白块不产生事件', () => {
    const parser = createSseParser()
    expect(parser.push('\n\n')).toEqual([])
    expect(parser.push('event: done\ndata: {"ok":true}')).toEqual([])
    expect(parser.flush()).toEqual([{ event: 'done', data: '{"ok":true}' }])
    expect(parser.flush()).toEqual([])
  })
})

describe('net/client: streamStage', () => {
  it('发送 POST JSON 并消费半包 SSE：onStage / onDelta 回调与 done 结果正确', async () => {
    const payload = { data: seed.story.brief, meta }
    const full =
      sse('stage', { stage: 'brief', status: 'start' }) +
      ': ping\n\n' +
      sse('delta', { text: '{"title":' }) +
      sse('delta', { text: 'bad-json-ignored' }).replace('{"text":"bad-json-ignored"}', 'not-json') +
      sse('delta', { text: '"夜半琴声"}' }) +
      sse('done', payload)
    const chunks: string[] = []
    for (let i = 0; i < full.length; i += 5) chunks.push(full.slice(i, i + 5))
    const { fetchImpl, requests } = fakeFetch(streamResponse(chunks))

    const stages: string[] = []
    const deltas: string[] = []
    const body = { premise: '天台传来琴声。', tone: '悬疑' as const }
    const result = await streamStage('brief', body, {
      baseUrl: 'http://127.0.0.1:8787/',
      headers: { 'x-llm-key': 'user-key' },
      fetchImpl,
      onStage: (stage) => stages.push(stage),
      onDelta: (text) => deltas.push(text),
    })

    expect(result).toEqual(payload)
    expect(stages).toEqual(['brief'])
    expect(deltas).toEqual(['{"title":', '"夜半琴声"}'])
    expect(requests).toHaveLength(1)
    expect(requests[0].url).toBe('http://127.0.0.1:8787/api/story/brief')
    expect(requests[0].init?.method).toBe('POST')
    expect(requests[0].init?.headers).toMatchObject({
      'Content-Type': 'application/json',
      'x-llm-key': 'user-key',
    })
    expect(JSON.parse(String(requests[0].init?.body))).toEqual(body)
  })

  it('SSE error 事件 → 抛出带 code / detail / fallback 的 ApiError', async () => {
    const { fetchImpl } = fakeFetch(
      streamResponse([
        sse('stage', { stage: 'act', status: 'start' }),
        sse('error', {
          code: 'SCHEMA_INVALID',
          message: '模型输出不符合结构',
          detail: ['choices.0.effects.0.delta: 超出范围'],
          fallback: true,
        }),
      ]),
    )
    const error = (await streamStage('act', {
      brief: seed.story.brief,
      cast: seed.story.cast,
      outline: seed.story.outline,
      index: 1,
      state: { trust: 50, pressure: 50, truth: 50 },
      path: [],
      previousSummary: '',
    }, { fetchImpl }).catch((caught: unknown) => caught)) as ApiError
    expect(error).toBeInstanceOf(ApiError)
    expect(error.code).toBe('SCHEMA_INVALID')
    expect(error.message).toBe('模型输出不符合结构')
    expect(error.detail).toEqual(['choices.0.effects.0.delta: 超出范围'])
    expect(error.fallback).toBe(true)
  })

  it('非 2xx：解析 JSON 错误体与 Retry-After；非 JSON 时按状态码映射', async () => {
    const limited = await streamStage('brief', { premise: 'x', tone: '克制' }, {
      fetchImpl: fakeFetch(
        new Response(JSON.stringify({ code: 'RATE_LIMITED', message: '请求过于频繁，请稍后再试', fallback: true }), {
          status: 429,
          headers: { 'Content-Type': 'application/json', 'Retry-After': '8' },
        }),
      ).fetchImpl,
    }).catch((caught: unknown) => caught)
    expect(limited).toBeInstanceOf(ApiError)
    expect(limited as ApiError).toMatchObject({
      code: 'RATE_LIMITED',
      status: 429,
      fallback: true,
      retryAfterSeconds: 8,
    })

    const badRequest = await streamStage('brief', { premise: 'x', tone: '克制' }, {
      fetchImpl: fakeFetch(
        new Response(JSON.stringify({ code: 'BAD_REQUEST', message: '请求体不合法', detail: ['premise: 太长'] }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }),
      ).fetchImpl,
    }).catch((caught: unknown) => caught)
    expect(badRequest as ApiError).toMatchObject({
      code: 'BAD_REQUEST',
      status: 400,
      detail: ['premise: 太长'],
      fallback: false,
    })

    const gateway = await streamStage('brief', { premise: 'x', tone: '克制' }, {
      fetchImpl: fakeFetch(new Response('<html>Bad Gateway</html>', { status: 502 })).fetchImpl,
    }).catch((caught: unknown) => caught)
    expect(gateway as ApiError).toMatchObject({ code: 'LLM_HTTP', status: 502, fallback: true })

    const missingKey = await streamStage('brief', { premise: 'x', tone: '克制' }, {
      fetchImpl: fakeFetch(
        new Response(JSON.stringify({ code: 'NO_KEY', message: '未配置模型 Key', fallback: true }), { status: 401 }),
      ).fetchImpl,
    }).catch((caught: unknown) => caught)
    expect(missingKey as ApiError).toMatchObject({ code: 'NO_KEY', status: 401, fallback: true })
  })

  it('连接提前结束（没有 done）→ STREAM_INTERRUPTED；网络异常 → NETWORK；取消 → ABORTED', async () => {
    const interrupted = await streamStage('brief', { premise: 'x', tone: '克制' }, {
      fetchImpl: fakeFetch(streamResponse([sse('stage', { stage: 'brief', status: 'start' })])).fetchImpl,
    }).catch((caught: unknown) => caught)
    expect(interrupted as ApiError).toMatchObject({ code: 'STREAM_INTERRUPTED', fallback: true })

    const network = await streamStage('brief', { premise: 'x', tone: '克制' }, {
      fetchImpl: fakeFetch(() => Promise.reject(new TypeError('fetch failed'))).fetchImpl,
    }).catch((caught: unknown) => caught)
    expect(network as ApiError).toMatchObject({ code: 'NETWORK', fallback: true })

    const abortError = new Error('aborted')
    abortError.name = 'AbortError'
    const aborted = await streamStage('brief', { premise: 'x', tone: '克制' }, {
      fetchImpl: fakeFetch(() => Promise.reject(abortError)).fetchImpl,
    }).catch((caught: unknown) => caught)
    expect(aborted as ApiError).toMatchObject({ code: 'ABORTED' })

    const controller = new AbortController()
    controller.abort()
    const preAborted = await streamStage('brief', { premise: 'x', tone: '克制' }, {
      signal: controller.signal,
      fetchImpl: fakeFetch(() => Promise.reject(new DOMException('Aborted', 'AbortError'))).fetchImpl,
    }).catch((caught: unknown) => caught)
    expect(preAborted as ApiError).toMatchObject({ code: 'ABORTED' })
  })

  it('done 事件缺少 data 或 meta 时不会误当成功 → STREAM_INTERRUPTED', async () => {
    const incomplete = await streamStage('brief', { premise: 'x', tone: '克制' }, {
      fetchImpl: fakeFetch(streamResponse([sse('done', { data: seed.story.brief })])).fetchImpl,
    }).catch((caught: unknown) => caught)
    expect(incomplete as ApiError).toMatchObject({ code: 'STREAM_INTERRUPTED' })

    const malformed = await streamStage('brief', { premise: 'x', tone: '克制' }, {
      fetchImpl: fakeFetch(streamResponse([sse('done', { data: seed.story.brief, meta })])).fetchImpl,
    }).catch((caught: unknown) => caught)
    expect(malformed).not.toBeInstanceOf(ApiError)
  })
})

describe('net/pipeline: buildPreviousSummary / pickers', () => {
  it('用种子第一幕生成确定性摘要：含最后 2 条节拍与所选文案，≤200 字', () => {
    const act = seed.story.acts[0]
    const choice = act.choices.find((item) => item.id === 'c1b')!
    const summary = buildPreviousSummary(act, choice.text)
    const lastTwo = act.beats.slice(-2).map((beat) => beat.text)
    expect(summary).toContain(lastTwo[0])
    expect(summary).toContain(lastTwo[1])
    expect(summary).toContain(`你选择了「${choice.text}」`)
    expect(summary.length).toBeLessThanOrEqual(200)
    expect(summary.startsWith(`上一幕《${act.title}》：`)).toBe(true)
  })

  it('长节拍被裁剪到 40 字以内，总长不超过 200 字', () => {
    const longAct = {
      ...seed.story.acts[0],
      title: '很长的一幕标题',
      beats: ['B1', 'B2', 'B3', 'B4', 'B5'].map((tag) => ({
        id: tag,
        speaker: null,
        kind: 'narration' as const,
        text: `${tag}${'字'.repeat(119)}`,
      })),
    }
    const summary = buildPreviousSummary(longAct, '选'.repeat(24))
    expect(summary).not.toContain('B1')
    expect(summary).not.toContain('B2')
    expect(summary).not.toContain('B3')
    expect(summary).toContain('B4')
    expect(summary).toContain('B5')
    expect(summary).toContain('…')
    expect(summary.length).toBeLessThanOrEqual(200)
  })

  it('pickFirst / pickLast 取可见选项的首尾', () => {
    const visible = seed.story.acts[0].choices.slice(0, 2)
    const context = { act: seed.story.acts[0], index: 1 as const, state: { trust: 50, pressure: 50, truth: 50 }, visible }
    expect(pickFirst(context).id).toBe(visible[0].id)
    expect(pickLast(context).id).toBe(visible[1].id)
  })
})
