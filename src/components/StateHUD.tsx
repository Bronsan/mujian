import { useEffect, useRef, useState } from 'react'
import { STATE_KEYS } from '@shared/schema'
import type { StateKey, StateMap } from '@shared/schema'
import { STATE_LABELS, TIMING } from '@shared/constants'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'

interface StateHUDProps {
  state: StateMap
  className?: string
}

type Direction = 'up' | 'down'

/**
 * 数字滚动：值变化时用 rAF 在 500ms 内从旧值滚到新值，并给出方向。
 * 无 rAF / reduced-motion 时直接落到新值。初始渲染不播放动画。
 */
function useRollingNumber(target: number, animate: boolean): { display: number; direction: Direction | null } {
  const [display, setDisplay] = useState(target)
  const [direction, setDirection] = useState<Direction | null>(null)
  const displayRef = useRef(target)
  const rafRef = useRef<number | null>(null)
  const clearDirRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const from = displayRef.current
    if (from === target) return
    const dir: Direction = target > from ? 'up' : 'down'
    setDirection(dir)
    if (clearDirRef.current !== null) clearTimeout(clearDirRef.current)
    clearDirRef.current = setTimeout(() => {
      clearDirRef.current = null
      setDirection(null)
    }, TIMING.hudRoll + 120)

    const canAnimate = animate && typeof requestAnimationFrame === 'function' && typeof performance !== 'undefined'
    if (!canAnimate) {
      displayRef.current = target
      setDisplay(target)
      return
    }
    const startedAt = performance.now()
    const step = (now: number): void => {
      const t = Math.min(1, (now - startedAt) / TIMING.hudRoll)
      const eased = 1 - Math.pow(1 - t, 3)
      const value = Math.round(from + (target - from) * eased)
      displayRef.current = value
      setDisplay(value)
      if (t < 1) {
        rafRef.current = requestAnimationFrame(step)
      } else {
        rafRef.current = null
        displayRef.current = target
        setDisplay(target)
      }
    }
    rafRef.current = requestAnimationFrame(step)
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [target, animate])

  useEffect(
    () => () => {
      if (clearDirRef.current !== null) clearTimeout(clearDirRef.current)
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    },
    [],
  )

  return { display, direction }
}

function HudItem({ stateKey, value }: { stateKey: StateKey; value: number }) {
  const reducedMotion = usePrefersReducedMotion()
  const { display, direction } = useRollingNumber(value, !reducedMotion)
  const previousRef = useRef(value)
  const [delta, setDelta] = useState<number | null>(null)

  // 状态变化时在数字上方浮出一枚 +N / -N，给玩家明确的正负反馈（约 1.3s 后自动消失）
  useEffect(() => {
    const previous = previousRef.current
    if (previous === value) return
    previousRef.current = value
    setDelta(value - previous)
    const timer = window.setTimeout(() => setDelta(null), 1300)
    return () => window.clearTimeout(timer)
  }, [value])

  return (
    <div className="hud__item" data-state={stateKey} data-direction={direction ?? undefined}>
      <dt>{STATE_LABELS[stateKey]}</dt>
      <dd className={direction ? `hud__num hud__num--${direction}` : 'hud__num'}>{display}</dd>
      {delta !== null && delta !== 0 && (
        <span
          className={`hud__delta${delta > 0 ? ' hud__delta--up' : ' hud__delta--down'}`}
          aria-hidden="true"
        >
          {delta > 0 ? `+${delta}` : delta}
        </span>
      )}
    </div>
  )
}

/** 三枚纸签：信任 / 压力 / 真相。变化时数字滚动 + 正向暖色 / 负向冷色 + 轻震。 */
export function StateHUD({ state, className }: StateHUDProps) {
  return (
    <dl className={className ? `hud ${className}` : 'hud'} aria-label="当前状态">
      {STATE_KEYS.map((key) => (
        <HudItem key={key} stateKey={key} value={state[key]} />
      ))}
    </dl>
  )
}
