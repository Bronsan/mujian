import { memo, useCallback, useEffect, useId, useMemo, useRef } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import type { Cast, SceneSpec } from '@shared/schema'
import { buildSceneTheme } from './palette'
import { layoutScene } from './layout'
import { PropSymbolDefs, symbolFor } from './props/symbols'
import type { SymbolId } from './props/symbols'
import { SceneFrame } from './layers/SceneFrame'
import type { SceneSkin } from './layers/SceneFrame'
import { SkyLayer } from './layers/SkyLayer'
import { BackdropLayer } from './layers/BackdropLayer'
import { PropLayer } from './layers/PropLayer'
import { LightLayer } from './layers/LightLayer'
import { CharacterLayer } from './layers/CharacterLayer'
import { costumeForLocation } from './silhouettes'
import { MOOD_EXPRESSION } from './faces'
import { FXLayer } from './layers/FXLayer'
import './scene.css'

export interface SceneProps {
  spec: SceneSpec
  cast: Cast
  speakerId: string | null
  /** 叙述 / 内心时在前景底部显示主角背影 */
  playerPresent?: boolean
  variantSeed: number
  paused?: boolean
  className?: string
  /** 外框皮肤（来自本机主题设置）；缺省纸剧场 */
  skin?: SceneSkin
}

type SceneVars = CSSProperties & Record<`--${string}`, string | number>

const PARALLAX_MAX_X = 6
const PARALLAX_MAX_Y = 4

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false
}

/**
 * 纸剧场场景渲染器：SceneSpec + cast → 分层 SVG（1600×900）。
 * 外框 / 天空 / 地点剪影 / 道具 / 灯光 / 角色 / 特效 七层，全部确定性渲染。
 */
export const Scene = memo(function Scene({
  spec,
  cast,
  speakerId,
  playerPresent = false,
  variantSeed,
  paused = false,
  className,
  skin = 'theatre',
}: SceneProps) {
  const rawId = useId()
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '')
  const rootRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<number | null>(null)

  const theme = useMemo(() => buildSceneTheme(spec), [spec])
  const costume = costumeForLocation(spec.location)
  const layout = useMemo(
    () => layoutScene({ spec, cast, speakerId, playerPresent, variantSeed }),
    [spec, cast, speakerId, playerPresent, variantSeed],
  )
  const symbols = useMemo(() => {
    const set = new Set<SymbolId>()
    for (const item of layout.skyProps) set.add(symbolFor(item.prop))
    if (layout.band) set.add(symbolFor(layout.band.prop))
    for (const item of layout.props) set.add(symbolFor(item.prop))
    return [...set]
  }, [layout])

  const handlePointerMove = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion() || frameRef.current !== null) return
    const target = rootRef.current
    if (!target) return
    const rect = target.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1))
    const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1))
    frameRef.current = window.requestAnimationFrame(() => {
      frameRef.current = null
      target.style.setProperty('--parallax-x', (nx * PARALLAX_MAX_X).toFixed(2))
      target.style.setProperty('--parallax-y', (ny * PARALLAX_MAX_Y).toFixed(2))
    })
  }, [])

  const handlePointerLeave = useCallback(() => {
    if (frameRef.current !== null) {
      window.cancelAnimationFrame(frameRef.current)
      frameRef.current = null
    }
    const target = rootRef.current
    if (!target) return
    target.style.setProperty('--parallax-x', '0')
    target.style.setProperty('--parallax-y', '0')
  }, [])

  useEffect(
    () => () => {
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current)
    },
    [],
  )

  const vars: SceneVars = {
    '--sp-fill': theme.propFill,
    '--sp-shade': theme.propShade,
    '--sp-ink': theme.ink,
    '--sp-accent': theme.propAccent,
    '--sp-key': theme.propKey,
    '--sp-glow': theme.glow,
  }

  const classes = ['scene', paused ? 'scene--paused' : '', className ?? ''].filter(Boolean).join(' ')

  return (
    <div
      ref={rootRef}
      className={classes}
      data-theme={spec.theme}
      data-skin={skin}
      data-palette={spec.palette}
      data-location={spec.location}
      data-costume={costume}
      data-time={spec.time}
      data-mood={spec.mood}
      style={vars}
      role="img"
      aria-label={`场景：${spec.focus}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <svg className="scene__svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
        <defs>
          <PropSymbolDefs symbols={symbols} />
        </defs>
        <SkyLayer theme={theme} seed={variantSeed} uid={uid} />
        <BackdropLayer location={spec.location} theme={theme} seed={variantSeed} uid={uid} />
        <PropLayer layout={layout} />
        <LightLayer theme={theme} spotlight={layout.spotlight} uid={uid} />
        <CharacterLayer
          actors={layout.actors}
          player={layout.player}
          theme={theme}
          showNameplates={layout.showNameplates}
          costume={costume}
          expression={MOOD_EXPRESSION[spec.mood]}
          uid={uid}
        />
        <FXLayer theme={theme} seed={variantSeed} hasRain={layout.hasRain} />
        {/* 主题外框最后绘制，压在场景边缘之上，保证台口 / 报头遮挡正确 */}
        <SceneFrame skin={skin} uid={uid} />
      </svg>
    </div>
  )
})
