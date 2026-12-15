import type { Tone } from '@shared/constants'
import type {
  Act,
  ActRequest,
  Brief,
  Cast,
  Ending,
  EndingRequest,
  Outline,
} from '@shared/schema'
import { createSseParser, type SseEvent } from './sse'

export type StageName = 'brief' | 'cast' | 'outline' | 'act' | 'ending'

/** 五个故事端点的请求体（与 docs/09 一致）。 */
export interface StageBodies {
  brief: { premise: string; tone: Tone }
  cast: { brief: Brief }
  outline: { brief: Brief; cast: Cast }
  act: ActRequest
  ending: EndingRequest
}

/** 五个故事端点的 done.data。 */
export interface StageData {
  brief: Brief
  cast: Cast
  outline: Outline
  act: Act
  ending: Ending
}

export interface StageMeta {
  ms: number
  attempts: number
  model: string
  promptVersion: string
}

export type ApiErrorCode =
  | 'BAD_REQUEST'
  | 'NO_KEY'
  | 'BAD_JSON'
  | 'SCHEMA_INVALID'
  | 'RATE_LIMITED'
  | 'LLM_HTTP'
  | 'LLM_TIMEOUT'
  | 'INTERNAL'
  | 'NOT_FOUND'
  | 'NETWORK'
  | 'STREAM_INTERRUPTED'
  | 'ABORTED'

const KNOWN_CODES: readonly ApiErrorCode[] = [
  'BAD_REQUEST',
  'NO_KEY',
  'BAD_JSON',
  'SCHEMA_INVALID',
  'RATE_LIMITED',
  'LLM_HTTP',
  'LLM_TIMEOUT',
  'INTERNAL',
  'NOT_FOUND',
  'NETWORK',
  'STREAM_INTERRUPTED',
  'ABORTED',
]

/** 统一的客户端错误：服务端 SSE error / 非 2xx JSON / 本地网络异常都归一到这里。 */
export class ApiError extends Error {
  readonly code: ApiErrorCode
  readonly status?: number
  readonly detail: string[]
  readonly fallback: boolean
  readonly retryAfterSeconds?: number

  constructor(
    code: ApiErrorCode,
    message: string,
    options: { status?: number; detail?: string[]; fallback?: boolean; retryAfterSeconds?: number } = {},
  ) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = options.status
    this.detail = options.detail ?? []
    this.fallback = options.fallback ?? true
    this.retryAfterSeconds = options.retryAfterSeconds
  }
}

export interface StreamStageOptions {
  /** 默认空字符串（同源 / 相对路径）；Node 端可传 http://127.0.0.1:8787。 */
  baseUrl?: string
  /** 额外请求头，例如自填 Key 的 x-llm-key（仅当次请求）。 */
  headers?: Record<string, string>
  fetchImpl?: typeof fetch
  signal?: AbortSignal
  onStage?: (stage: StageName) => void
  onDelta?: (text: string) => void
}

function isAbortLike(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}

function normalizeCode(code: string | undefined, status: number): ApiErrorCode {
  if (code && (KNOWN_CODES as readonly string[]).includes(code)) return code as ApiErrorCode
  if (status === 400 || status === 413) return 'BAD_REQUEST'
  if (status === 401) return 'NO_KEY'
  if (status === 404) return 'NOT_FOUND'
  if (status === 422) return 'SCHEMA_INVALID'
  if (status === 429) return 'RATE_LIMITED'
  if (status === 504) return 'LLM_TIMEOUT'
  if (status === 502) return 'LLM_HTTP'
  return 'INTERNAL'
}

interface ErrorPayload {
  code?: string
  message?: string
  detail?: unknown
  fallback?: unknown
}

function asErrorPayload(value: unknown): ErrorPayload | undefined {
  if (value && typeof value === 'object') return value as ErrorPayload
  return undefined
}

function parseRetryAfter(response: Response): number | undefined {
  const header = response.headers.get('retry-after')
  if (!header) return undefined
  const seconds = Number.parseInt(header, 10)
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : undefined
}

async function errorFromResponse(response: Response): Promise<ApiError> {
  let payload: ErrorPayload | undefined
  try {
    const text = await response.text()
    payload = asErrorPayload(JSON.parse(text))
  } catch {
    // 非 JSON 响应体：按状态码推断
  }
  const code = normalizeCode(payload?.code, response.status)
  const detail = Array.isArray(payload?.detail)
    ? payload.detail.filter((item): item is string => typeof item === 'string')
    : []
  const fallback =
    typeof payload?.fallback === 'boolean'
      ? payload.fallback
      : code !== 'BAD_REQUEST' && code !== 'NO_KEY' && code !== 'NOT_FOUND'
  return new ApiError(code, payload?.message ?? `请求失败（HTTP ${response.status}）`, {
    status: response.status,
    detail,
    fallback,
    retryAfterSeconds: parseRetryAfter(response),
  })
}

interface DonePayload<S extends StageName> {
  data?: StageData[S]
  meta?: StageMeta
}

/**
 * 调用 /api/story/<stage> 并消费 SSE：
 * 返回 done 事件里的 { data, meta }；error 事件、非 2xx、断流都会抛 ApiError。
 */
export async function streamStage<S extends StageName>(
  stage: S,
  body: StageBodies[S],
  options: StreamStageOptions = {},
): Promise<{ data: StageData[S]; meta: StageMeta }> {
  const fetchFn = options.fetchImpl ?? fetch
  const baseUrl = (options.baseUrl ?? '').replace(/\/+$/, '')
  const url = `${baseUrl}/api/story/${stage}`

  let response: Response
  try {
    response = await fetchFn(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(options.headers ?? {}) },
      body: JSON.stringify(body),
      signal: options.signal,
    })
  } catch (error) {
    if (isAbortLike(error) || options.signal?.aborted) {
      throw new ApiError('ABORTED', '请求已取消', { fallback: true })
    }
    throw new ApiError('NETWORK', '无法连接服务，请检查网络', { fallback: true })
  }

  if (!response.ok) throw await errorFromResponse(response)
  if (!response.body) throw new ApiError('INTERNAL', '服务端未返回事件流', { fallback: true })

  const outcome: { result?: { data: StageData[S]; meta: StageMeta }; error?: ApiError } = {}
  const parser = createSseParser()
  const decoder = new TextDecoder()

  const handle = (event: SseEvent): void => {
    if (outcome.result || outcome.error) return
    if (event.event === 'stage') {
      try {
        const payload = JSON.parse(event.data) as { stage?: unknown; status?: unknown }
        if (payload.stage === stage && payload.status === 'start') options.onStage?.(stage)
      } catch {
        // 忽略非法 JSON
      }
      return
    }
    if (event.event === 'delta') {
      try {
        const payload = JSON.parse(event.data) as { text?: unknown }
        if (typeof payload.text === 'string') options.onDelta?.(payload.text)
      } catch {
        // 忽略非法 JSON
      }
      return
    }
    if (event.event === 'done') {
      try {
        const payload = JSON.parse(event.data) as DonePayload<S>
        if (payload.data !== undefined && payload.meta !== undefined) {
          outcome.result = { data: payload.data, meta: payload.meta }
        }
      } catch {
        // 忽略非法 JSON；最终会报 STREAM_INTERRUPTED
      }
      return
    }
    if (event.event === 'error') {
      try {
        const payload = asErrorPayload(JSON.parse(event.data))
        const code = normalizeCode(payload?.code, 500)
        const detail = Array.isArray(payload?.detail)
          ? payload.detail.filter((item): item is string => typeof item === 'string')
          : []
        outcome.error = new ApiError(code, payload?.message ?? '生成失败', {
          detail,
          fallback: typeof payload?.fallback === 'boolean' ? payload.fallback : true,
        })
      } catch {
        outcome.error = new ApiError('INTERNAL', '生成失败', { fallback: true })
      }
    }
  }

  const reader = response.body.getReader()
  let finished = false
  try {
    while (!outcome.result && !outcome.error) {
      const { done, value } = await reader.read()
      if (done) {
        finished = true
        break
      }
      for (const event of parser.push(decoder.decode(value, { stream: true }))) handle(event)
    }
    if (!outcome.error) {
      const tail = decoder.decode()
      for (const event of parser.push(tail)) handle(event)
      for (const event of parser.flush()) handle(event)
    }
  } catch (error) {
    if (isAbortLike(error) || options.signal?.aborted) {
      throw new ApiError('ABORTED', '请求已取消', { fallback: true })
    }
    throw new ApiError('NETWORK', '连接中断，请重试', { fallback: true })
  } finally {
    if (!finished) {
      await reader.cancel().catch(() => undefined)
    }
  }

  if (outcome.error) throw outcome.error
  if (!outcome.result) {
    throw new ApiError('STREAM_INTERRUPTED', '连接提前结束，未收到完整结果', { fallback: true })
  }
  return outcome.result
}
