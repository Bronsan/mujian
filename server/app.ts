import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import { OpenAiBackend } from './llm/client'
import { PROMPT_VERSION } from './llm/prompts'
import type { LlmBackend } from './llm/types'
import { readEnv, type ServerEnv } from './lib/env'
import { jsonResponse } from './lib/http'
import { createLogger, type LogFn } from './lib/logger'
import { RateLimiter } from './lib/rateLimit'
import { Semaphore } from './lib/semaphore'
import { registerStoryRoutes } from './routes/story'

/** 生产与测试共用的 CSP：只允许同源资源；样式允许 React 内联 style，图片允许 html-to-image 的 data/blob URL。 */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

export interface AppDeps {
  env?: ServerEnv
  createBackend?: (apiKey: string) => LlmBackend
  log?: LogFn
  limiter?: RateLimiter
  semaphore?: Semaphore
  heartbeatMs?: number
  /** 是否托管 dist/；测试里传 false。默认在 dist/index.html 存在时托管。 */
  serveStatic?: boolean
}

function mountStatic(app: Hono): void {
  if (!existsSync(resolve(process.cwd(), 'dist', 'index.html'))) return
  const root = 'dist'
  app.use('*', async (c, next) => {
    if (c.req.path.startsWith('/api/')) return next()
    return serveStatic({ root })(c, next)
  })
  app.get('*', (c, next) => {
    if (c.req.path.startsWith('/api/')) return next()
    return serveStatic({ path: `${root}/index.html` })(c, next)
  })
}

export function createApp(deps: AppDeps = {}): Hono {
  const env = deps.env ?? readEnv()
  const log = deps.log ?? createLogger()
  const limiter = deps.limiter ?? new RateLimiter(env.rateLimitPer10Min, 10 * 60 * 1000)
  const semaphore = deps.semaphore ?? new Semaphore(2)
  const createBackend =
    deps.createBackend ??
    ((apiKey: string) => new OpenAiBackend({ apiKey, baseURL: env.llmBaseUrl, model: env.llmModel }))

  const app = new Hono()

  app.use('*', async (c, next) => {
    await next()
    c.header('X-Content-Type-Options', 'nosniff')
    c.header('Referrer-Policy', 'no-referrer')
    c.header('X-Frame-Options', 'DENY')
    c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
    c.header('Content-Security-Policy', CONTENT_SECURITY_POLICY)
    // 直接 HTTPS（URL 协议为 https:）或反向代理转发（X-Forwarded-Proto: https）时下发 HSTS
    const forwardedProto = c.req.header('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase()
    if (forwardedProto === 'https' || new URL(c.req.url).protocol === 'https:') {
      c.header('Strict-Transport-Security', 'max-age=31536000')
    }
  })

  app.get('/api/health', (c) => c.json({ ok: true, promptVersion: PROMPT_VERSION }))

  app.get('/api/config', (c) =>
    c.json({
      model: env.llmModel,
      demoMode: env.demoMode,
      hasServerKey: Boolean(env.llmApiKey),
      promptVersion: PROMPT_VERSION,
    }),
  )

  registerStoryRoutes(app, {
    env,
    createBackend,
    limiter,
    semaphore,
    log,
    heartbeatMs: deps.heartbeatMs ?? 15_000,
  })

  app.all('/api/*', () => jsonResponse({ code: 'NOT_FOUND', message: '接口不存在' }, 404))

  if (deps.serveStatic !== false) mountStatic(app)

  return app
}
