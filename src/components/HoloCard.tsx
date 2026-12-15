import { useEffect, useId, useRef, useState } from 'react'

export interface HoloAtlasMeta {
  format: string
  version: number
  tile: [number, number]
  cols: number
  rows: number
  yaw_min: number
  yaw_max: number
  pitch_min: number
  pitch_max: number
}

interface HoloCardProps {
  /** 套件目录（相对于站点根，不带首尾斜杠），如 holo/night-rain-piano */
  kit?: string
  /** 卡名，用于无障碍描述 */
  title?: string
  className?: string
}

type LoadStatus = 'loading' | 'ready' | 'error'

declare global {
  interface Window {
    __holoState?: () => {
      yaw: number
      pitch: number
      targetYaw: number
      targetPitch: number
      dragging: boolean
      holdUntil: number
      now: number
      ready: boolean
    }
  }
}

function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

/** 校验 atlas.json；字段不合法时返回 null，由组件显示错误态。 */
export function parseAtlasMeta(raw: unknown): HoloAtlasMeta | null {
  if (typeof raw !== 'object' || raw === null) return null
  const record = raw as Record<string, unknown>
  const tile = record.tile
  if (!Array.isArray(tile) || tile.length < 2) return null
  const tileW = numberOrNull(tile[0])
  const tileH = numberOrNull(tile[1])
  const cols = numberOrNull(record.cols)
  const rows = numberOrNull(record.rows)
  const yawMin = numberOrNull(record.yaw_min)
  const yawMax = numberOrNull(record.yaw_max)
  const pitchMin = numberOrNull(record.pitch_min)
  const pitchMax = numberOrNull(record.pitch_max)
  if (
    tileW === null ||
    tileH === null ||
    cols === null ||
    rows === null ||
    yawMin === null ||
    yawMax === null ||
    pitchMin === null ||
    pitchMax === null
  ) {
    return null
  }
  if (
    tileW <= 0 ||
    tileH <= 0 ||
    !Number.isInteger(cols) ||
    !Number.isInteger(rows) ||
    cols < 2 ||
    rows < 2 ||
    yawMax <= yawMin ||
    pitchMax <= pitchMin
  ) {
    return null
  }
  return {
    format: typeof record.format === 'string' ? record.format : 'holo-card-atlas',
    version: numberOrNull(record.version) ?? 1,
    tile: [tileW, tileH],
    cols,
    rows,
    yaw_min: yawMin,
    yaw_max: yawMax,
    pitch_min: pitchMin,
    pitch_max: pitchMax,
  }
}

function joinUrl(base: string, path: string): string {
  const prefix = base.endsWith('/') ? base : `${base}/`
  return `${prefix}${path.replace(/^\/+/, '')}`
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

/**
 * 全息结局卡播放器：读取透明位姿图集，按拖动角度在相邻位姿间做双线性混合，
 * 松手回正，静置时轻微呼吸。与 holo-card 的 card_player.html 同一套交互。
 */
export function HoloCard({ kit = 'holo/night-rain-piano', title = '夜半琴声', className }: HoloCardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const floorRef = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<LoadStatus>('loading')
  const hintId = useId()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      setStatus('error')
      return
    }

    let cancelled = false
    let stop: (() => void) | null = null
    const abort = new AbortController()
    const base = import.meta.env.BASE_URL || '/'
    const metaUrl = joinUrl(base, `${kit}/atlas.json`)
    const atlasUrl = joinUrl(base, `${kit}/atlas.webp`)

    setStatus('loading')

    const start = async () => {
      const response = await fetch(metaUrl, { signal: abort.signal })
      if (!response.ok) throw new Error(`atlas metadata ${response.status}`)
      const meta = parseAtlasMeta(await response.json())
      if (!meta) throw new Error('invalid atlas metadata')

      const image = new Image()
      image.decoding = 'async'
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve()
        image.onerror = () => reject(new Error('atlas image failed to load'))
        image.src = atlasUrl
      })
      if (cancelled) return

      const [W, H] = meta.tile
      const { cols: COLS, rows: ROWS, yaw_min: YAW_MIN, yaw_max: YAW_MAX, pitch_min: PITCH_MIN, pitch_max: PITCH_MAX } = meta
      const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
      let reduceMotion = motionQuery.matches

      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'

      let yaw = 0
      let pitch = 0
      let targetYaw = 0
      let targetPitch = 0
      let dragging = false
      let lastX = 0
      let lastY = 0
      let holdUntil = 0
      let elapsed = 0
      let lastFrame = performance.now()
      let drawnYaw = Number.NaN
      let drawnPitch = Number.NaN
      let raf = 0

      const blendPose = (y: number, p: number) => {
        if (Math.abs(y - drawnYaw) < 1e-4 && Math.abs(p - drawnPitch) < 1e-4) return
        drawnYaw = y
        drawnPitch = p
        const cf = clamp((y - YAW_MIN) / (YAW_MAX - YAW_MIN), 0, 1) * (COLS - 1)
        const rf = clamp((PITCH_MAX - p) / (PITCH_MAX - PITCH_MIN), 0, 1) * (ROWS - 1)
        const c0 = Math.floor(cf)
        const r0 = Math.floor(rf)
        const c1 = Math.min(c0 + 1, COLS - 1)
        const r1 = Math.min(r0 + 1, ROWS - 1)
        const fx = cf - c0
        const fy = rf - r0
        ctx.clearRect(0, 0, W, H)
        const put = (c: number, r: number, weight: number) => {
          if (weight < 0.002) return
          ctx.globalAlpha = weight
          ctx.drawImage(image, c * W, r * H, W, H, 0, 0, W, H)
        }
        put(c0, r0, (1 - fx) * (1 - fy))
        put(c1, r0, fx * (1 - fy))
        put(c0, r1, (1 - fx) * fy)
        put(c1, r1, fx * fy)
        ctx.globalAlpha = 1
      }

      const frame = (now: number) => {
        const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000))
        lastFrame = now
        elapsed += dt

        if (!dragging && now > holdUntil) {
          const idleAmp = reduceMotion ? 0 : 0.9
          targetYaw = idleAmp * Math.sin(elapsed * 0.55)
          targetPitch = (reduceMotion ? 0 : 0.45) * Math.sin(elapsed * 0.37 + 1.1)
        }
        const k = 1 - Math.exp(-dt * (dragging ? 14 : 7))
        yaw += (targetYaw - yaw) * k
        pitch += (targetPitch - pitch) * k

        blendPose(yaw, pitch)

        const wrap = wrapRef.current
        if (wrap) {
          const floatY = reduceMotion ? 0 : Math.sin(elapsed * 0.8) * 4.2
          wrap.style.transform = `translate3d(0, ${floatY.toFixed(2)}px, 0)`
        }
        const floor = floorRef.current
        if (floor) {
          const yn = yaw / Math.max(0.001, YAW_MAX)
          const pn = Math.abs(pitch) / Math.max(0.001, PITCH_MAX)
          floor.style.transform = `translateX(${(-yn * 24).toFixed(1)}px) scale(${(1 - pn * 0.1).toFixed(3)}, 1)`
          floor.style.opacity = (0.62 - pn * 0.18).toFixed(3)
        }

        raf = requestAnimationFrame(frame)
      }

      const onMotionChange = (event: MediaQueryListEvent) => {
        reduceMotion = event.matches
      }

      const onPointerDown = (event: PointerEvent) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return
        dragging = true
        canvas.classList.add('is-dragging')
        try {
          canvas.setPointerCapture(event.pointerId)
        } catch {
          // 合成事件没有活动指针，忽略即可
        }
        lastX = event.clientX
        lastY = event.clientY
        holdUntil = performance.now() + 700
      }

      const onPointerMove = (event: PointerEvent) => {
        if (!dragging) return
        const rect = canvas.getBoundingClientRect()
        if (rect.width === 0 || rect.height === 0) return
        const dx = (event.clientX - lastX) / rect.width
        const dy = (event.clientY - lastY) / rect.height
        lastX = event.clientX
        lastY = event.clientY
        targetYaw = clamp(targetYaw + dx * (YAW_MAX - YAW_MIN), YAW_MIN, YAW_MAX)
        targetPitch = clamp(targetPitch - dy * (PITCH_MAX - PITCH_MIN), PITCH_MIN, PITCH_MAX)
        holdUntil = performance.now() + 700
      }

      const endDrag = (event: PointerEvent) => {
        if (!dragging) return
        dragging = false
        canvas.classList.remove('is-dragging')
        holdUntil = performance.now() + 550
        try {
          canvas.releasePointerCapture(event.pointerId)
        } catch {
          // 同上
        }
      }

      const onDoubleClick = () => {
        targetYaw = 0
        targetPitch = 0
        holdUntil = performance.now() + 500
      }

      const onKeyDown = (event: KeyboardEvent) => {
        const stepYaw = (YAW_MAX - YAW_MIN) / 12
        const stepPitch = (PITCH_MAX - PITCH_MIN) / 10
        let handled = true
        switch (event.key) {
          case 'ArrowLeft':
            targetYaw = clamp(targetYaw - stepYaw, YAW_MIN, YAW_MAX)
            holdUntil = performance.now() + 900
            break
          case 'ArrowRight':
            targetYaw = clamp(targetYaw + stepYaw, YAW_MIN, YAW_MAX)
            holdUntil = performance.now() + 900
            break
          case 'ArrowUp':
            targetPitch = clamp(targetPitch + stepPitch, PITCH_MIN, PITCH_MAX)
            holdUntil = performance.now() + 900
            break
          case 'ArrowDown':
            targetPitch = clamp(targetPitch - stepPitch, PITCH_MIN, PITCH_MAX)
            holdUntil = performance.now() + 900
            break
          case ' ':
          case 'Spacebar':
          case 'Escape':
            targetYaw = 0
            targetPitch = 0
            holdUntil = performance.now() + 500
            break
          default:
            handled = false
        }
        if (handled) event.preventDefault()
      }

      const debugState = () => ({
        yaw,
        pitch,
        targetYaw,
        targetPitch,
        dragging,
        holdUntil,
        now: performance.now(),
        ready: true,
      })

      canvas.addEventListener('pointerdown', onPointerDown)
      canvas.addEventListener('pointermove', onPointerMove)
      canvas.addEventListener('pointerup', endDrag)
      canvas.addEventListener('pointercancel', endDrag)
      canvas.addEventListener('dblclick', onDoubleClick)
      canvas.addEventListener('keydown', onKeyDown)
      motionQuery.addEventListener('change', onMotionChange)
      window.__holoState = debugState

      blendPose(0, 0)
      setStatus('ready')
      raf = requestAnimationFrame(frame)

      stop = () => {
        cancelAnimationFrame(raf)
        canvas.removeEventListener('pointerdown', onPointerDown)
        canvas.removeEventListener('pointermove', onPointerMove)
        canvas.removeEventListener('pointerup', endDrag)
        canvas.removeEventListener('pointercancel', endDrag)
        canvas.removeEventListener('dblclick', onDoubleClick)
        canvas.removeEventListener('keydown', onKeyDown)
        motionQuery.removeEventListener('change', onMotionChange)
        canvas.classList.remove('is-dragging')
        if (window.__holoState === debugState) delete window.__holoState
      }
    }

    start().catch(() => {
      if (!cancelled) setStatus('error')
    })

    return () => {
      cancelled = true
      abort.abort()
      stop?.()
    }
  }, [kit])

  return (
    <figure className={`holo${className ? ` ${className}` : ''}`} data-status={status}>
      <div className="holo__stage">
        <div className="holo__halo" aria-hidden="true" />
        <div className="holo__pool" aria-hidden="true" />
        <div className="holo__floor" ref={floorRef} aria-hidden="true" />
        <div className="holo__wrap" ref={wrapRef}>
          <canvas
            ref={canvasRef}
            className="holo__canvas"
            width={401}
            height={585}
            tabIndex={0}
            role="img"
            aria-label={`${title}全息结局卡，拖动或方向键旋转，双击或按空格回正`}
            aria-describedby={hintId}
          />
        </div>
        {status === 'loading' && (
          <p className="holo__status" role="status">
            载入卡面…
          </p>
        )}
        {status === 'error' && (
          <p className="holo__status holo__status--error" role="status">
            卡面图集加载失败
          </p>
        )}
      </div>
      <figcaption className="holo__hint" id={hintId}>
        拖动旋转卡面 · 松手回正
      </figcaption>
    </figure>
  )
}
