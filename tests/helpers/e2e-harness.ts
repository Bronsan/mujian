import type { ServerResponse } from 'node:http'
import { serve } from '@hono/node-server'
import type { EndingSkeleton } from '@shared/schema'
import { createApp } from '../../server/app'
import {
  respondWithSse,
  startMockLlm,
  validActRaw,
  validBriefRaw,
  validCastRaw,
  validEndingRaw,
  validOutlineRaw,
  type CapturedLlmRequest,
} from './server-fixtures'

/** 根据请求 messages 判断当前是五阶段里的哪一步。 */
export function stageOf(body: Record<string, unknown>): { stage: string; actIndex?: number } {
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

/** 假 OpenAI 服务的标准回复：按阶段返回种子里的合法 JSON。 */
export function replyFor(body: Record<string, unknown>): string {
  const { stage, actIndex } = stageOf(body)
  if (stage === 'brief') return validBriefRaw
  if (stage === 'cast') return validCastRaw
  if (stage === 'outline') return validOutlineRaw
  if (stage === 'act') return validActRaw((actIndex ?? 1) as 1 | 2 | 3)
  if (stage === 'ending') {
    const messages = body.messages as Array<{ content: string }>
    const user = messages[1]?.content ?? ''
    const match = /<ending_skeleton>(.*?)<\/ending_skeleton>/s.exec(user)
    if (!match) return '{}'
    const skeleton = JSON.parse(match[1]) as EndingSkeleton
    return validEndingRaw(skeleton.id)
  }
  return '{}'
}

function splitInto(text: string, chunks: number): string[] {
  const size = Math.max(1, Math.ceil(text.length / chunks))
  const pieces: string[] = []
  for (let i = 0; i < text.length; i += size) pieces.push(text.slice(i, i + size))
  return pieces
}

/** 慢速分片写 OpenAI 兼容 SSE：每片间隔 chunkDelayMs，模拟慢网限速。 */
function respondSlowly(res: ServerResponse, content: string, chunks: number, chunkDelayMs: number): void {
  const pieces = splitInto(content, chunks)
  let index = 0
  const writeChunk = (delta: Record<string, unknown>, finishReason: string | null = null): void => {
    res.write(
      `data: ${JSON.stringify({
        id: 'chatcmpl-mock',
        object: 'chat.completion.chunk',
        created: 1797000000,
        model: 'mock',
        choices: [{ index: 0, delta, finish_reason: finishReason }],
      })}\n\n`,
    )
  }
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache' })
  const tick = (): void => {
    if (res.destroyed || res.writableEnded) return
    if (index < pieces.length) {
      writeChunk({ content: pieces[index] })
      index += 1
      setTimeout(tick, chunkDelayMs)
      return
    }
    writeChunk({}, 'stop')
    res.write('data: [DONE]\n\n')
    res.end()
  }
  tick()
}

export interface HarnessOptions {
  /** 服务端 SSE 心跳间隔（验证慢流心跳保活时改小） */
  heartbeatMs?: number
  /** 覆盖 brief 阶段的返回 JSON */
  briefRaw?: string
  /** 上游分片慢速流出 */
  slow?: { chunks: number; chunkDelayMs: number }
}

export interface Harness {
  baseUrl: string
  requests: CapturedLlmRequest[]
  close: () => Promise<void>
}

/** 启动 假 OpenAI 服务 + 真实 Hono 应用（单进程 HTTP/SSE，不 mock 网络层）。 */
export async function startE2eHarness(options: HarnessOptions = {}): Promise<Harness> {
  const mock = await startMockLlm((request, res) => {
    let content = replyFor(request.body)
    if (options.briefRaw && stageOf(request.body).stage === 'brief') content = options.briefRaw
    if (options.slow) respondSlowly(res, content, options.slow.chunks, options.slow.chunkDelayMs)
    else respondWithSse(res, content, 3, 'stop')
  })
  const app = createApp({
    env: {
      llmBaseUrl: mock.baseURL,
      llmApiKey: 'mock-key',
      llmModel: 'mock-model',
      port: 0,
      demoMode: false,
      rateLimitPer10Min: 500,
    },
    log: () => {},
    heartbeatMs: options.heartbeatMs ?? 15_000,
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

/** 把客户端发出的相对 /api 请求路由到真实本地服务。 */
export function routeFetchTo(baseUrl: string): typeof fetch {
  const realFetch = globalThis.fetch
  return (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
    return realFetch(url.startsWith('/') ? `${baseUrl}${url}` : url, init)
  }
}

export async function waitFor(predicate: () => boolean, timeoutMs = 8000): Promise<void> {
  const startedAt = Date.now()
  while (!predicate()) {
    if (Date.now() - startedAt > timeoutMs) throw new Error('waitFor 超时')
    await new Promise((resolve) => setTimeout(resolve, 15))
  }
}
