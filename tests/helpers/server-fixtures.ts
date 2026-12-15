import { createServer, type ServerResponse } from 'node:http'
import seedJson from '@/data/seeds/night-piano.json'
import { SeedFile } from '@shared/schema'
import type { LlmBackend, StreamChatOptions } from '../../server/llm/types'

export const seed = SeedFile.parse(seedJson)
export const validBriefRaw = JSON.stringify(seed.story.brief)
export const validCastRaw = JSON.stringify({ items: seed.story.cast })
export const validCastArrayRaw = JSON.stringify(seed.story.cast)
export const validOutlineRaw = JSON.stringify(seed.story.outline)

/** 种子里第 index 幕的合法 JSON 输出。 */
export function validActRaw(index: 1 | 2 | 3): string {
  return JSON.stringify(seed.story.acts[index - 1])
}

/** 种子里按结局 id 取预写结局的合法 JSON 输出。 */
export function validEndingRaw(id: string): string {
  const ending = seed.endings.find((item) => item.id === id)
  if (!ending) throw new Error(`seed 缺少结局 ${id}`)
  return JSON.stringify(ending)
}

export type ScriptStep =
  | string
  | Error
  | { text: string; finishReason?: string | null }
  | ((options: StreamChatOptions) => Promise<string>)

/** 脚本化 LLM 后端：按调用次序返回预设文本或抛错，并记录每次调用参数。 */
export class ScriptedBackend implements LlmBackend {
  readonly calls: StreamChatOptions[] = []
  private readonly script: ScriptStep[]

  constructor(script: ScriptStep[]) {
    this.script = script
  }

  async streamChat(options: StreamChatOptions): Promise<string> {
    const index = this.calls.length
    this.calls.push(options)
    const step = this.script[Math.min(index, this.script.length - 1)]
    if (step === undefined) throw new Error('script exhausted')
    if (step instanceof Error) throw step
    if (typeof step === 'function') return step(options)
    const text = typeof step === 'string' ? step : step.text
    const finishReason = typeof step === 'string' ? 'stop' : (step.finishReason ?? 'stop')
    const mid = Math.ceil(text.length / 2)
    options.onDelta?.(text.slice(0, mid))
    options.onDelta?.(text.slice(mid))
    options.onFinish?.(finishReason)
    return text
  }
}

export interface SseEvent {
  event: string
  data: unknown
}

/** 解析 SSE 文本为事件列表；心跳（以 ':' 开头的块）与空块被忽略。 */
export function parseSse(text: string): SseEvent[] {
  const events: SseEvent[] = []
  for (const block of text.replace(/\r\n/g, '\n').split('\n\n')) {
    if (!block.trim() || block.trimStart().startsWith(':')) continue
    let event = 'message'
    const dataLines: string[] = []
    for (const line of block.split('\n')) {
      if (line.startsWith('event:')) event = line.slice(6).trim()
      else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim())
    }
    if (dataLines.length === 0) continue
    events.push({ event, data: JSON.parse(dataLines.join('\n')) as unknown })
  }
  return events
}

export interface CapturedLlmRequest {
  url: string
  body: Record<string, unknown>
}

export interface MockLlmHandle {
  baseURL: string
  requests: CapturedLlmRequest[]
  close: () => Promise<void>
}

/** 本地假 OpenAI 兼容服务：handler 可写 SSE、错误状态码，或故意不响应来模拟超时。 */
export function startMockLlm(
  handler: (request: CapturedLlmRequest, res: ServerResponse, index: number) => void,
): Promise<MockLlmHandle> {
  const requests: CapturedLlmRequest[] = []
  const server = createServer((req, res) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
    })
    req.on('end', () => {
      let body: Record<string, unknown> = {}
      try {
        body = JSON.parse(raw) as Record<string, unknown>
      } catch {
        // 忽略非法 JSON 请求体
      }
      const captured: CapturedLlmRequest = { url: req.url ?? '', body }
      requests.push(captured)
      handler(captured, res, requests.length - 1)
    })
  })
  return new Promise<MockLlmHandle>((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      if (!address || typeof address === 'string') throw new Error('无法获取 mock 端口')
      resolve({
        baseURL: `http://127.0.0.1:${address.port}/v1`,
        requests,
        close: () =>
          new Promise<void>((done) => {
            server.closeAllConnections()
            server.close(() => done())
          }),
      })
    })
  })
}

/** 以 OpenAI 流式 chunk 格式返回一段完整内容，然后发送 [DONE]。 */
export function respondWithSse(res: ServerResponse, content: string, chunks = 2, finishReason = 'stop'): void {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  })
  const pieces: string[] = []
  const size = Math.max(1, Math.ceil(content.length / chunks))
  for (let i = 0; i < content.length; i += size) {
    pieces.push(content.slice(i, i + size))
  }
  for (const piece of pieces) {
    res.write(
      `data: ${JSON.stringify({
        id: 'chatcmpl-mock',
        object: 'chat.completion.chunk',
        created: 1797000000,
        model: 'mock',
        choices: [{ index: 0, delta: { content: piece }, finish_reason: null }],
      })}\n\n`,
    )
  }
  res.write(
    `data: ${JSON.stringify({
      id: 'chatcmpl-mock',
      object: 'chat.completion.chunk',
      created: 1797000000,
      model: 'mock',
      choices: [{ index: 0, delta: {}, finish_reason: finishReason }],
    })}\n\n`,
  )
  res.write('data: [DONE]\n\n')
  res.end()
}

export function respondWithError(res: ServerResponse, status: number, message: string): void {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify({ error: { message, type: 'invalid_request_error', code: 'invalid_request_error' } }))
}
