import { describe, expect, it } from 'vitest'
import { OpenAiBackend } from '../server/llm/client'
import { StageError, type StreamChatOptions } from '../server/llm/types'
import { AbortError } from '../server/lib/semaphore'
import { respondWithError, respondWithSse, startMockLlm } from './helpers/server-fixtures'

function options(overrides: Partial<StreamChatOptions> = {}): StreamChatOptions {
  return {
    model: 'mock-model',
    messages: [
      { role: 'system', content: '系统提示' },
      { role: 'user', content: '用户输入' },
    ],
    temperature: 0.6,
    maxTokens: 700,
    timeoutMs: 5000,
    jsonMode: true,
    ...overrides,
  }
}

describe('server/llm/client (OpenAiBackend + 本地假 OpenAI 服务)', () => {
  it('流式拼接文本、逐段回调，并发送 JSON 模式请求体（温度夹到 0..2）', async () => {
    const content = '{"title":"夜半琴声","note":"流式输出测试"}'
    const mock = await startMockLlm((_req, res) => respondWithSse(res, content, 3))
    try {
      const backend = new OpenAiBackend({ baseURL: mock.baseURL, apiKey: 'test-key', model: 'mock-model' })
      const deltas: string[] = []
      let stoppedWith: string | null | undefined
      const text = await backend.streamChat(
        options({ temperature: 5, onDelta: (t) => deltas.push(t), onFinish: (reason) => (stoppedWith = reason) }),
      )
      expect(text).toBe(content)
      expect(deltas.length).toBeGreaterThanOrEqual(2)
      expect(deltas.join('')).toBe(text)
      expect(stoppedWith).toBe('stop')

      expect(mock.requests).toHaveLength(1)
      expect(mock.requests[0].url).toBe('/v1/chat/completions')
      expect(mock.requests[0].body).toMatchObject({
        model: 'mock-model',
        stream: true,
        temperature: 2,
        max_tokens: 700,
        response_format: { type: 'json_object' },
      })
      expect(mock.requests[0].body.messages).toEqual([
        { role: 'system', content: '系统提示' },
        { role: 'user', content: '用户输入' },
      ])
    } finally {
      await mock.close()
    }
  })

  it('供应商不支持 response_format 时去掉该字段自动重试一次', async () => {
    const mock = await startMockLlm((req, res) => {
      if (req.body.response_format) {
        respondWithError(res, 400, 'response_format is not supported for this model')
        return
      }
      respondWithSse(res, '{"ok":true}')
    })
    try {
      const backend = new OpenAiBackend({ baseURL: mock.baseURL, apiKey: 'test-key', model: 'mock-model' })
      const text = await backend.streamChat(options())
      expect(text).toBe('{"ok":true}')
      expect(mock.requests).toHaveLength(2)
      expect(mock.requests[0].body.response_format).toEqual({ type: 'json_object' })
      expect(mock.requests[1].body.response_format).toBeUndefined()
    } finally {
      await mock.close()
    }
  })

  it('超过 timeoutMs 抛 LLM_TIMEOUT(fallback: true)', async () => {
    const mock = await startMockLlm(() => {
      // 故意不响应，模拟上游卡住
    })
    try {
      const backend = new OpenAiBackend({ baseURL: mock.baseURL, apiKey: 'test-key', model: 'mock-model' })
      const error = await backend.streamChat(options({ timeoutMs: 80 })).catch((caught: unknown) => caught)
      expect(error).toBeInstanceOf(StageError)
      expect((error as StageError).code).toBe('LLM_TIMEOUT')
      expect((error as StageError).fallback).toBe(true)
    } finally {
      await mock.close()
    }
  })

  it('上游 500 → LLM_HTTP；上游 429 → RATE_LIMITED', async () => {
    const mock = await startMockLlm((_req, res, index) => {
      if (index === 0) respondWithError(res, 500, 'internal error')
      else respondWithError(res, 429, 'rate limit exceeded')
    })
    try {
      const backend = new OpenAiBackend({ baseURL: mock.baseURL, apiKey: 'test-key', model: 'mock-model' })
      const error500 = (await backend.streamChat(options()).catch((caught: unknown) => caught)) as StageError
      expect(error500).toBeInstanceOf(StageError)
      expect(error500.code).toBe('LLM_HTTP')
      expect(error500.fallback).toBe(true)
      expect(error500.detail.join(' ')).toContain('500')

      const error429 = (await backend.streamChat(options()).catch((caught: unknown) => caught)) as StageError
      expect(error429).toBeInstanceOf(StageError)
      expect(error429.code).toBe('RATE_LIMITED')
      expect(error429.fallback).toBe(true)
    } finally {
      await mock.close()
    }
  })

  it('上游 finish_reason=length 通过 onFinish 上报，并返回已收到的部分文本', async () => {
    const mock = await startMockLlm((_req, res) => respondWithSse(res, '{"title":"半截', 2, 'length'))
    try {
      const backend = new OpenAiBackend({ baseURL: mock.baseURL, apiKey: 'test-key', model: 'mock-model' })
      let finishReason: string | null | undefined
      const text = await backend.streamChat(options({ onFinish: (reason) => (finishReason = reason) }))
      expect(text).toBe('{"title":"半截')
      expect(finishReason).toBe('length')
    } finally {
      await mock.close()
    }
  })

  it('外部取消抛 AbortError；调用前已取消则不发请求', async () => {
    const mock = await startMockLlm(() => {})
    try {
      const backend = new OpenAiBackend({ baseURL: mock.baseURL, apiKey: 'test-key', model: 'mock-model' })
      const controller = new AbortController()
      setTimeout(() => controller.abort(), 30)
      const error = await backend
        .streamChat(options({ timeoutMs: 5000, signal: controller.signal }))
        .catch((caught: unknown) => caught)
      expect(error).toBeInstanceOf(AbortError)
      expect(mock.requests).toHaveLength(1)

      const preAborted = new AbortController()
      preAborted.abort()
      const early = await backend
        .streamChat(options({ signal: preAborted.signal }))
        .catch((caught: unknown) => caught)
      expect(early).toBeInstanceOf(AbortError)
      expect(mock.requests).toHaveLength(1)
    } finally {
      await mock.close()
    }
  })
})
