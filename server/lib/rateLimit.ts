export interface RateLimitResult {
  allowed: boolean
  remaining: number
  retryAfterSeconds: number
}

/** 内存固定窗口限流：每个 key 在 windowMs 内最多 limit 次。limit <= 0 表示不限流。 */
export class RateLimiter {
  private readonly hits = new Map<string, { count: number; resetAt: number }>()
  private readonly limit: number
  private readonly windowMs: number
  private readonly now: () => number

  constructor(limit: number, windowMs: number, now: () => number = Date.now) {
    this.limit = limit
    this.windowMs = windowMs
    this.now = now
  }

  consume(key: string): RateLimitResult {
    if (this.limit <= 0) {
      return { allowed: true, remaining: Number.MAX_SAFE_INTEGER, retryAfterSeconds: 0 }
    }
    const now = this.now()
    this.prune(now)
    const entry = this.hits.get(key)
    if (!entry || entry.resetAt <= now) {
      this.hits.set(key, { count: 1, resetAt: now + this.windowMs })
      return { allowed: true, remaining: Math.max(0, this.limit - 1), retryAfterSeconds: 0 }
    }
    if (entry.count >= this.limit) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
      }
    }
    entry.count += 1
    return { allowed: true, remaining: Math.max(0, this.limit - entry.count), retryAfterSeconds: 0 }
  }

  private prune(now: number): void {
    if (this.hits.size < 512) return
    for (const [key, entry] of this.hits) {
      if (entry.resetAt <= now) this.hits.delete(key)
    }
  }
}
