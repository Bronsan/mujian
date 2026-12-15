import OpenAI from 'openai'
import { AbortError } from '../lib/semaphore'
import { StageError, type LlmBackend, type StreamChatOptions } from './types'

export interface OpenAiBackendConfig {
  baseURL: string
  apiKey: string
  model: string
}

function clampTemperature(value: number): number {
  return Math.max(0, Math.min(2, value))
}

function buildBody(options: StreamChatOptions, jsonMode: boolean): OpenAI.Chat.Completions.ChatCompletionCreateParamsStreaming {
  const body: OpenAI.Chat.Completions.ChatCompletionCreateParamsStreaming = {
    model: options.model,
    messages: options.messages.map(
      (message) => ({ role: message.role, content: message.content }) as OpenAI.Chat.Completions.ChatCompletionMessageParam,
    ),
    temperature: clampTemperature(options.temperature),
    max_tokens: options.maxTokens,
    stream: true,
  }
  if (jsonMode) body.response_format = { type: 'json_object' }
  return body
}

/** 个别供应商不支持 response_format（返回 400 并提到它）时，去掉该参数再试一次。 */
function isResponseFormatUnsupported(error: unknown): boolean {
  return (
    error instanceof OpenAI.APIError &&
    error.status === 400 &&
    /response_format|json_object|json mode/i.test(error.message)
  )
}

function mapUpstreamError(error: unknown): StageError {
  if (error instanceof OpenAI.APIError) {
    const status = typeof error.status === 'number' ? error.status : undefined
    const detail = status ? [`上游状态码 ${status}`] : ['上游请求失败']
    if (status === 429) {
      return new StageError('RATE_LIMITED', '模型服务限流，请稍后重试', { detail, fallback: true })
    }
    return new StageError('LLM_HTTP', '模型服务返回错误', { detail, fallback: true })
  }
  if (error instanceof Error && /timeout|timed out/i.test(`${error.name} ${error.message}`)) {
    return new StageError('LLM_TIMEOUT', '模型响应超时', { fallback: true })
  }
  const name = error instanceof Error ? error.name : 'unknown'
  return new StageError('LLM_HTTP', '无法连接模型服务', { detail: [name], fallback: true })
}

/** OpenAI 兼容的流式客户端：JSON 模式、超时、外部取消、增量回调与错误映射。 */
export class OpenAiBackend implements LlmBackend {
  private readonly client: OpenAI

  constructor(config: OpenAiBackendConfig) {
    this.client = new OpenAI({ apiKey: config.apiKey, baseURL: config.baseURL, maxRetries: 0 })
  }

  async streamChat(options: StreamChatOptions): Promise<string> {
    if (options.signal?.aborted) throw new AbortError()

    const controller = new AbortController()
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, options.timeoutMs)
    const onExternalAbort = () => controller.abort()
    options.signal?.addEventListener('abort', onExternalAbort, { once: true })

    try {
      let stream: AsyncIterable<OpenAI.Chat.Completions.ChatCompletionChunk>
      try {
        stream = await this.client.chat.completions.create(buildBody(options, options.jsonMode), {
          signal: controller.signal,
        })
      } catch (error) {
        if (options.jsonMode && isResponseFormatUnsupported(error)) {
          stream = await this.client.chat.completions.create(buildBody(options, false), {
            signal: controller.signal,
          })
        } else {
          throw error
        }
      }

      let full = ''
      let finishReason: string | null = null
      for await (const chunk of stream) {
        const choice = chunk.choices[0]
        if (choice?.finish_reason) finishReason = choice.finish_reason
        const text = choice?.delta?.content
        if (typeof text === 'string' && text.length > 0) {
          full += text
          options.onDelta?.(text)
        }
      }
      options.onFinish?.(finishReason)
      return full
    } catch (error) {
      if (error instanceof StageError) throw error
      if (options.signal?.aborted) throw new AbortError()
      if (timedOut) throw new StageError('LLM_TIMEOUT', '模型响应超时', { fallback: true })
      throw mapUpstreamError(error)
    } finally {
      clearTimeout(timer)
      options.signal?.removeEventListener('abort', onExternalAbort)
    }
  }
}
