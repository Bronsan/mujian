import type { Context, Hono } from 'hono'
import { z } from 'zod'
import { TONES } from '../../shared/constants'
import { ActRequest, Brief, Cast, EndingRequest } from '../../shared/schema'
import { resolveEnding } from '../../src/engine/endings'
import { generateStage } from '../llm/generate'
import type { EndingInput, StageInputs, StoryStage } from '../llm/prompts'
import { StageError, type LlmBackend } from '../llm/types'
import { checkCastUniqueness, checkOutlineRules, formatZodIssues } from '../llm/validate'
import type { ServerEnv } from '../lib/env'
import { jsonResponse } from '../lib/http'
import type { LogFn } from '../lib/logger'
import { RateLimiter } from '../lib/rateLimit'
import { AbortError, Semaphore } from '../lib/semaphore'
import { formatSseEvent, SSE_HEADERS, SSE_HEARTBEAT } from '../lib/sse'

const MAX_BODY_BYTES = 64 * 1024

const BriefRequest = z.object({
  premise: z.string().trim().min(1).max(120),
  tone: z.enum(TONES),
})
const CastRequest = z.object({ brief: Brief })
const OutlineRequest = z.object({ brief: Brief, cast: Cast })

export interface StoryRouteDeps {
  env: ServerEnv
  createBackend: (apiKey: string) => LlmBackend
  limiter: RateLimiter
  semaphore: Semaphore
  log: LogFn
  heartbeatMs: number
}

function clientKey(c: Context): string {
  const forwarded = c.req.header('x-forwarded-for')
  const first = forwarded?.split(',')[0]?.trim()
  if (first) return first
  return c.req.header('x-real-ip')?.trim() || 'local'
}

function badRequest(error: z.ZodError): Response {
  return jsonResponse({ code: 'BAD_REQUEST', message: '请求体不合法', detail: formatZodIssues(error) }, 400)
}

type BodyResult = { ok: true; value: unknown } | { ok: false; response: Response }

async function readJsonBody(c: Context): Promise<BodyResult> {
  const raw = await c.req.text()
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
    return { ok: false, response: jsonResponse({ code: 'BAD_REQUEST', message: '请求体超过 64KB' }, 413) }
  }
  try {
    return { ok: true, value: JSON.parse(raw) }
  } catch {
    return { ok: false, response: jsonResponse({ code: 'BAD_REQUEST', message: '请求体不是合法 JSON' }, 400) }
  }
}

function isAbort(error: unknown): boolean {
  return error instanceof AbortError || (error instanceof Error && error.name === 'AbortError')
}

async function handleStage(c: Context, stage: StoryStage, deps: StoryRouteDeps): Promise<Response> {
  const rate = deps.limiter.consume(clientKey(c))
  if (!rate.allowed) {
    return jsonResponse(
      { code: 'RATE_LIMITED', message: '请求过于频繁，请稍后再试', fallback: true },
      429,
      {
        'Retry-After': String(rate.retryAfterSeconds),
        'X-RateLimit-Remaining': String(rate.remaining),
      },
    )
  }

  const body = await readJsonBody(c)
  if (!body.ok) return body.response

  switch (stage) {
    case 'brief': {
      const parsed = BriefRequest.safeParse(body.value)
      if (!parsed.success) return badRequest(parsed.error)
      return streamGeneration(c, 'brief', parsed.data, deps)
    }
    case 'cast': {
      const parsed = CastRequest.safeParse(body.value)
      if (!parsed.success) return badRequest(parsed.error)
      return streamGeneration(c, 'cast', parsed.data, deps)
    }
    case 'outline': {
      const parsed = OutlineRequest.safeParse(body.value)
      if (!parsed.success) return badRequest(parsed.error)
      const castIssues = checkCastUniqueness(parsed.data.cast)
      if (castIssues.length > 0) {
        return jsonResponse({ code: 'BAD_REQUEST', message: '请求体不合法', detail: castIssues }, 400)
      }
      return streamGeneration(c, 'outline', parsed.data, deps)
    }
    case 'act': {
      const parsed = ActRequest.safeParse(body.value)
      if (!parsed.success) return badRequest(parsed.error)
      const contextIssues = checkStoryContext(parsed.data.cast, parsed.data.outline)
      if (contextIssues.length > 0) {
        return jsonResponse({ code: 'BAD_REQUEST', message: '请求体不合法', detail: contextIssues }, 400)
      }
      return streamGeneration(c, 'act', parsed.data, deps)
    }
    case 'ending': {
      const parsed = EndingRequest.safeParse(body.value)
      if (!parsed.success) return badRequest(parsed.error)
      const contextIssues = checkStoryContext(parsed.data.cast, parsed.data.outline)
      if (contextIssues.length > 0) {
        return jsonResponse({ code: 'BAD_REQUEST', message: '请求体不合法', detail: contextIssues }, 400)
      }
      // 服务端按状态重新判定结局原型，客户端传入的 archetype / endingId 必须与判定一致
      let skeleton: ReturnType<typeof resolveEnding>
      try {
        skeleton = resolveEnding(parsed.data.state, parsed.data.outline.endings)
      } catch {
        return jsonResponse(
          { code: 'BAD_REQUEST', message: '请求体不合法', detail: ['outline.endings 没有可命中的结局骨架'] },
          400,
        )
      }
      const mismatches: string[] = []
      if (skeleton.archetype !== parsed.data.archetype) {
        mismatches.push(`archetype 与状态判定不一致：应为「${skeleton.archetype}」（收到「${parsed.data.archetype}」）`)
      }
      if (parsed.data.endingId !== undefined && parsed.data.endingId !== skeleton.id) {
        mismatches.push(`endingId 与状态判定不一致：应为「${skeleton.id}」（收到「${parsed.data.endingId}」）`)
      }
      if (mismatches.length > 0) {
        return jsonResponse({ code: 'BAD_REQUEST', message: '请求体不合法', detail: mismatches }, 400)
      }
      const input: EndingInput = {
        brief: parsed.data.brief,
        cast: parsed.data.cast,
        outline: parsed.data.outline,
        state: parsed.data.state,
        path: parsed.data.path,
        archetype: parsed.data.archetype,
        skeleton,
      }
      return streamGeneration(c, 'ending', input, deps)
    }
  }
}

/** act / ending 复用的上下文校验：角色唯一 + 大纲结局规则（兜底、archetype 唯一、三幕顺序）。 */
function checkStoryContext(cast: Cast, outline: StageInputs['act']['outline']): string[] {
  return [...checkCastUniqueness(cast), ...checkOutlineRules(outline)]
}

function streamGeneration<S extends StoryStage>(c: Context, stage: S, input: StageInputs[S], deps: StoryRouteDeps): Response {
  const apiKey = c.req.header('x-llm-key')?.trim() || deps.env.llmApiKey
  if (!apiKey) {
    return jsonResponse({ code: 'NO_KEY', message: '未配置模型 Key，可在设置中填写或使用演示模式', fallback: true }, 401)
  }

  const backend = deps.createBackend(apiKey)
  const clientSignal = c.req.raw.signal
  const internalAbort = new AbortController()
  const encoder = new TextEncoder()
  const startedAt = Date.now()
  let closed = false
  let heartbeat: ReturnType<typeof setInterval> | undefined

  const onClientAbort = () => internalAbort.abort()

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const write = (chunk: string): boolean => {
        if (closed) return false
        try {
          controller.enqueue(encoder.encode(chunk))
          return true
        } catch {
          closed = true
          return false
        }
      }
      const send = (event: string, data: unknown) => {
        write(formatSseEvent(event, data))
      }
      const finish = () => {
        if (closed) return
        closed = true
        if (heartbeat) {
          clearInterval(heartbeat)
          heartbeat = undefined
        }
        try {
          controller.close()
        } catch {
          // 已被取消
        }
      }

      send('stage', { stage, status: 'start' })
      heartbeat = setInterval(() => {
        write(SSE_HEARTBEAT)
      }, deps.heartbeatMs)
      if (clientSignal.aborted) internalAbort.abort()
      else clientSignal.addEventListener('abort', onClientAbort, { once: true })

      void (async () => {
        let release: (() => void) | undefined
        try {
          release = await deps.semaphore.acquire(internalAbort.signal)
          const result = await generateStage({
            stage,
            input,
            backend,
            model: deps.env.llmModel,
            signal: internalAbort.signal,
            onDelta: (text) => send('delta', { text }),
            now: Date.now,
          })
          send('done', { data: result.data, meta: result.meta })
          deps.log(`stage=${stage} ms=${Date.now() - startedAt} attempts=${result.meta.attempts} ok=true`)
        } catch (error) {
          if (isAbort(error) || clientSignal.aborted) {
            deps.log(`stage=${stage} ms=${Date.now() - startedAt} ok=false aborted=true`)
          } else if (error instanceof StageError) {
            send('error', { code: error.code, message: error.message, detail: error.detail, fallback: error.fallback })
            deps.log(`stage=${stage} ms=${Date.now() - startedAt} ok=false code=${error.code}`)
          } else {
            send('error', { code: 'INTERNAL', message: '服务端内部错误', detail: [], fallback: true })
            deps.log(`stage=${stage} ms=${Date.now() - startedAt} ok=false code=INTERNAL`)
          }
        } finally {
          release?.()
          clientSignal.removeEventListener('abort', onClientAbort)
          if (heartbeat) {
            clearInterval(heartbeat)
            heartbeat = undefined
          }
          finish()
        }
      })()
    },
    cancel() {
      closed = true
      internalAbort.abort()
      if (heartbeat) {
        clearInterval(heartbeat)
        heartbeat = undefined
      }
    },
  })

  return new Response(stream, { status: 200, headers: SSE_HEADERS })
}

export function registerStoryRoutes(app: Hono, deps: StoryRouteDeps): void {
  app.post('/api/story/brief', (c) => handleStage(c, 'brief', deps))
  app.post('/api/story/cast', (c) => handleStage(c, 'cast', deps))
  app.post('/api/story/outline', (c) => handleStage(c, 'outline', deps))
  app.post('/api/story/act', (c) => handleStage(c, 'act', deps))
  app.post('/api/story/ending', (c) => handleStage(c, 'ending', deps))
}
