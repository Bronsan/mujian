export class AbortError extends Error {
  constructor() {
    super('aborted')
    this.name = 'AbortError'
  }
}

/** 计数信号量：限制在途 LLM 请求数，超出上限的按 FIFO 排队，排队期间可被取消。 */
export class Semaphore {
  private active = 0
  private readonly queue: Array<() => void> = []
  private readonly max: number

  constructor(max: number) {
    this.max = Math.max(1, max)
  }

  get inFlight(): number {
    return this.active
  }

  get pending(): number {
    return this.queue.length
  }

  acquire(signal?: AbortSignal): Promise<() => void> {
    if (signal?.aborted) return Promise.reject(new AbortError())
    if (this.active < this.max) {
      this.active += 1
      return Promise.resolve(() => this.release())
    }
    return new Promise<() => void>((resolve, reject) => {
      const grant = () => {
        cleanup()
        this.active += 1
        resolve(() => this.release())
      }
      const onAbort = () => {
        cleanup()
        const index = this.queue.indexOf(grant)
        if (index >= 0) this.queue.splice(index, 1)
        reject(new AbortError())
      }
      const cleanup = () => signal?.removeEventListener('abort', onAbort)
      signal?.addEventListener('abort', onAbort, { once: true })
      this.queue.push(grant)
    })
  }

  private release(): void {
    this.active = Math.max(0, this.active - 1)
    const next = this.queue.shift()
    if (next) next()
  }
}
