export type ErrorCode =
  | 'BAD_REQUEST'
  | 'NO_KEY'
  | 'BAD_JSON'
  | 'SCHEMA_INVALID'
  | 'RATE_LIMITED'
  | 'LLM_HTTP'
  | 'LLM_TIMEOUT'
  | 'INTERNAL'
  | 'NOT_FOUND'

export interface StageErrorOptions {
  detail?: string[]
  fallback?: boolean
}

/** 生成/校验过程中的可映射错误，最终转成 SSE error 事件或 JSON 错误体。 */
export class StageError extends Error {
  readonly code: ErrorCode
  readonly detail: string[]
  readonly fallback: boolean

  constructor(code: ErrorCode, message: string, options: StageErrorOptions = {}) {
    super(message)
    this.name = 'StageError'
    this.code = code
    this.detail = options.detail ?? []
    this.fallback = options.fallback ?? false
  }
}

export type ChatRole = 'system' | 'user' | 'assistant'

export interface ChatMessage {
  role: ChatRole
  content: string
}

export interface StreamChatOptions {
  model: string
  messages: ChatMessage[]
  temperature: number
  maxTokens: number
  timeoutMs: number
  jsonMode: boolean
  signal?: AbortSignal
  onDelta?: (text: string) => void
  /** 流结束时上游返回的 finish_reason（如 'stop' / 'length'）；不支持的实现可不调用。 */
  onFinish?: (finishReason: string | null) => void
}

/** LLM 传输层接口；测试里用脚本化假实现替换真实 OpenAI 兼容客户端。 */
export interface LlmBackend {
  streamChat(options: StreamChatOptions): Promise<string>
}
