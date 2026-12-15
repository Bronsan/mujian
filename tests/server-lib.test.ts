import { describe, expect, it } from 'vitest'
import { DEFAULT_ENV, readEnv } from '../server/lib/env'
import { RateLimiter } from '../server/lib/rateLimit'
import { AbortError, Semaphore } from '../server/lib/semaphore'

describe('server/lib/env', () => {
  it('空环境使用默认值', () => {
    expect(readEnv({})).toEqual(DEFAULT_ENV)
  })

  it('读取覆盖值并容错解析数字与布尔', () => {
    expect(
      readEnv({
        LLM_BASE_URL: 'https://example.test/v1',
        LLM_API_KEY: ' k1 ',
        LLM_MODEL: 'm1',
        PORT: '9000',
        DEMO_MODE: 'true',
        RATE_LIMIT_PER_10MIN: '12',
      }),
    ).toEqual({
      llmBaseUrl: 'https://example.test/v1',
      llmApiKey: 'k1',
      llmModel: 'm1',
      port: 9000,
      demoMode: true,
      rateLimitPer10Min: 12,
    })
    expect(readEnv({ DEMO_MODE: '1' }).demoMode).toBe(true)
    expect(readEnv({ PORT: 'abc' }).port).toBe(DEFAULT_ENV.port)
    expect(readEnv({ RATE_LIMIT_PER_10MIN: '' }).rateLimitPer10Min).toBe(DEFAULT_ENV.rateLimitPer10Min)
  })
})

describe('server/lib/rateLimit', () => {
  it('窗口内放行到上限，超出拒绝并给出重试秒数', () => {
    let now = 1000
    const limiter = new RateLimiter(2, 10_000, () => now)
    expect(limiter.consume('a')).toEqual({ allowed: true, remaining: 1, retryAfterSeconds: 0 })
    now += 1000
    expect(limiter.consume('a')).toEqual({ allowed: true, remaining: 0, retryAfterSeconds: 0 })
    const denied = limiter.consume('a')
    expect(denied.allowed).toBe(false)
    expect(denied.remaining).toBe(0)
    expect(denied.retryAfterSeconds).toBe(9)
    expect(limiter.consume('b').allowed).toBe(true)
  })

  it('窗口到期后重新计数', () => {
    let now = 0
    const limiter = new RateLimiter(1, 10_000, () => now)
    expect(limiter.consume('a').allowed).toBe(true)
    expect(limiter.consume('a').allowed).toBe(false)
    now = 10_000
    expect(limiter.consume('a').allowed).toBe(true)
  })

  it('limit <= 0 时不限流', () => {
    const limiter = new RateLimiter(0, 1, () => 0)
    for (let i = 0; i < 5; i += 1) expect(limiter.consume('a').allowed).toBe(true)
  })
})

describe('server/lib/semaphore', () => {
  it('最多同时持有 max 个，其余按 FIFO 排队', async () => {
    const sem = new Semaphore(2)
    const release1 = await sem.acquire()
    const release2 = await sem.acquire()
    expect(sem.inFlight).toBe(2)

    let thirdGranted = false
    const third = sem.acquire().then((release) => {
      thirdGranted = true
      return release
    })
    expect(sem.pending).toBe(1)
    await Promise.resolve()
    expect(thirdGranted).toBe(false)

    release1()
    const release3 = await third
    expect(thirdGranted).toBe(true)
    expect(sem.inFlight).toBe(2)
    expect(sem.pending).toBe(0)

    release2()
    release3()
    expect(sem.inFlight).toBe(0)
  })

  it('排队时被取消会拒绝并移出队列', async () => {
    const sem = new Semaphore(1)
    const release = await sem.acquire()
    const controller = new AbortController()
    const queued = sem.acquire(controller.signal)
    expect(sem.pending).toBe(1)
    controller.abort()
    await expect(queued).rejects.toBeInstanceOf(AbortError)
    expect(sem.pending).toBe(0)
    release()
    expect(sem.inFlight).toBe(0)
  })

  it('已取消的信号立即拒绝', async () => {
    const sem = new Semaphore(1)
    const controller = new AbortController()
    controller.abort()
    await expect(sem.acquire(controller.signal)).rejects.toBeInstanceOf(AbortError)
    expect(sem.inFlight).toBe(0)
  })
})
