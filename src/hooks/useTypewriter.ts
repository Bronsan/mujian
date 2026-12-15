import { useCallback, useEffect, useRef, useState } from 'react'
import { TIMING } from '@shared/constants'

export interface TypewriterTiming {
  speed: number
  punctuationPause: number
  lineBreakPause: number
}

export const DEFAULT_TYPEWRITER_TIMING: TypewriterTiming = {
  speed: TIMING.typeSpeed,
  punctuationPause: TIMING.punctuationPause,
  lineBreakPause: TIMING.lineBreakPause,
}

const PUNCTUATION = new Set(Array.from('，。！？…；：、,.!?;:—'))

export function isPunctuation(char: string): boolean {
  return PUNCTUATION.has(char)
}

/** 显示 char 之后到下一个字之间的停顿（毫秒）。 */
export function delayAfterChar(char: string, timing: TypewriterTiming = DEFAULT_TYPEWRITER_TIMING): number {
  if (char === '\n') return timing.lineBreakPause
  if (isPunctuation(char)) return timing.speed + timing.punctuationPause
  return timing.speed
}

/**
 * 每个字符出现的时刻（毫秒，从开始计时起）：
 * 第 1 个字在 speed 后出现，之后每个字按前一个字符的停顿推进。
 */
export function typewriterOffsets(text: string, timing: TypewriterTiming = DEFAULT_TYPEWRITER_TIMING): number[] {
  const offsets: number[] = []
  for (let i = 0; i < text.length; i += 1) {
    if (i === 0) offsets.push(timing.speed)
    else offsets.push(offsets[i - 1] + delayAfterChar(text[i - 1], timing))
  }
  return offsets
}

export interface PendingStep {
  /** 字符序号（offsets 的下标） */
  index: number
  /** 从现在起还需要等待的毫秒数 */
  delay: number
}

/**
 * 暂停后恢复时需要续排的字符：跳过累计已过时间内已经出现的字符，
 * 其余字符按「原偏移 − 已过时间」续排。
 */
export function pendingTypewriterSteps(offsets: readonly number[], elapsed: number): PendingStep[] {
  const steps: PendingStep[] = []
  offsets.forEach((offset, index) => {
    if (offset <= elapsed) return
    steps.push({ index, delay: offset - elapsed })
  })
  return steps
}

export interface TypewriterOptions {
  speed?: number
  punctuationPause?: number
  lineBreakPause?: number
  /** false 时直接显示全文（用于 reduced-motion） */
  enabled?: boolean
  /** true 时冻结在当前进度：不推进、不补全；恢复后从断点继续（导演视图打开时暂停打字） */
  paused?: boolean
  onDone?: () => void
}

export interface TypewriterState {
  shown: string
  done: boolean
  /** 立即补全当前句并取消后续 timer */
  skip: () => void
}

export function useTypewriter(text: string, options: TypewriterOptions = {}): TypewriterState {
  const {
    speed = DEFAULT_TYPEWRITER_TIMING.speed,
    punctuationPause = DEFAULT_TYPEWRITER_TIMING.punctuationPause,
    lineBreakPause = DEFAULT_TYPEWRITER_TIMING.lineBreakPause,
    enabled = true,
    paused = false,
    onDone,
  } = options

  const active = enabled && text.length > 0
  const [progress, setProgress] = useState<{ text: string; count: number }>(() => ({
    text,
    count: active ? 0 : text.length,
  }))
  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([])
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone
  const doneNotifiedRef = useRef(false)
  /** 计时时钟：text 对应哪段文本、暂停前累计已过的毫秒数、本次调度的开始时刻 */
  const clockRef = useRef<{ text: string; elapsed: number; startedAt: number }>({ text: '', elapsed: 0, startedAt: 0 })

  // 文本刚切换、effect 尚未运行的那一帧，按新文本重新计算初始计数，避免串字
  const count = progress.text === text ? progress.count : active ? 0 : text.length

  const clearTimers = useCallback(() => {
    for (const timer of timersRef.current) clearTimeout(timer)
    timersRef.current = []
  }, [])

  useEffect(() => {
    clearTimers()
    doneNotifiedRef.current = false
    if (!active) {
      clockRef.current = { text, elapsed: 0, startedAt: 0 }
      setProgress({ text, count: text.length })
      return
    }
    const clock = clockRef.current
    if (clock.text !== text) {
      clockRef.current = { text, elapsed: 0, startedAt: 0 }
      setProgress({ text, count: 0 })
    }
    if (paused) {
      // 冻结：把本次调度已经流逝的时间累计起来，恢复时按 elapsed 续排
      if (clockRef.current.startedAt > 0) {
        clockRef.current.elapsed += Date.now() - clockRef.current.startedAt
        clockRef.current.startedAt = 0
      }
      return
    }
    const timing: TypewriterTiming = { speed, punctuationPause, lineBreakPause }
    const offsets = typewriterOffsets(text, timing)
    const baseElapsed = clockRef.current.elapsed
    clockRef.current.startedAt = Date.now()
    const finish = (): void => {
      setProgress({ text, count: text.length })
      if (!doneNotifiedRef.current) {
        doneNotifiedRef.current = true
        onDoneRef.current?.()
      }
    }
    const steps = pendingTypewriterSteps(offsets, baseElapsed)
    if (steps.length === 0 && offsets.length > 0) {
      finish()
      return
    }
    for (const step of steps) {
      const isLast = step.index === offsets.length - 1
      const timer = setTimeout(() => {
        if (isLast) finish()
        else setProgress({ text, count: step.index + 1 })
      }, step.delay)
      timersRef.current.push(timer)
    }
    return clearTimers
  }, [text, active, paused, speed, punctuationPause, lineBreakPause, clearTimers])

  const skip = useCallback(() => {
    clearTimers()
    // 已经补全：把累计耗时推到无穷大，恢复时不再续排任何字符
    clockRef.current.elapsed = Number.POSITIVE_INFINITY
    clockRef.current.startedAt = 0
    setProgress({ text, count: text.length })
    if (active && !doneNotifiedRef.current) {
      doneNotifiedRef.current = true
      onDoneRef.current?.()
    }
  }, [text, active, clearTimers])

  return {
    shown: text.slice(0, Math.min(count, text.length)),
    done: count >= text.length,
    skip,
  }
}
