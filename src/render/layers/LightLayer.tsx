import { memo } from 'react'
import type { CSSProperties } from 'react'
import type { SceneTheme } from '../palette'
import type { Spotlight } from '../layout'

interface LightLayerProps {
  theme: SceneTheme
  spotlight: Spotlight
  uid: string
}

/** z4 · 灯光：左上暖光锥、跟随说话人的聚光（600ms 移动）、暗角。 */
export const LightLayer = memo(function LightLayer({ theme, spotlight, uid }: LightLayerProps) {
  const keyId = `key-${uid}`
  const beamId = `beam-${uid}`
  const spotId = `spot-${uid}`
  const vigId = `vig-${uid}`
  const spread = spotlight.spread
  const topHalf = 20 * spread
  const bottomHalf = 205 * spread

  return (
    <g data-layer="light">
      <defs>
        <linearGradient id={keyId} x1="0" y1="0" x2="0.55" y2="1">
          <stop offset="0" stopColor={theme.glow} stopOpacity="0.8" />
          <stop offset="0.45" stopColor={theme.glow} stopOpacity="0.2" />
          <stop offset="1" stopColor={theme.glow} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={beamId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={theme.glow} stopOpacity="0.6" />
          <stop offset="1" stopColor={theme.glow} stopOpacity="0" />
        </linearGradient>
        <radialGradient id={spotId} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={theme.glow} stopOpacity="0.95" />
          <stop offset="0.55" stopColor={theme.glow} stopOpacity="0.4" />
          <stop offset="1" stopColor={theme.glow} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={vigId} cx="0.5" cy="0.46" r="0.74">
          <stop offset="0.45" stopColor={theme.ink} stopOpacity="0" />
          <stop offset="0.8" stopColor={theme.ink} stopOpacity="0.5" />
          <stop offset="1" stopColor={theme.ink} stopOpacity="0.88" />
        </radialGradient>
      </defs>

      <path
        className={`scene__keylight${theme.flicker ? ' scene__keylight--flicker' : ''}`}
        d="M-40 30H420L1040 900H120L-40 340Z"
        fill={`url(#${keyId})`}
        opacity={theme.keyLight}
      />

      <g className="scene__spot" style={{ transform: `translateX(${spotlight.x}px)` } as CSSProperties}>
        <path
          d={`M${-topHalf} 40H${topHalf}L${bottomHalf} ${spotlight.y + 26}H${-bottomHalf}Z`}
          fill={`url(#${beamId})`}
          opacity={theme.spot * 0.55}
        />
        <ellipse
          cx="0"
          cy={spotlight.y}
          rx={245 * spread}
          ry={100 * spread}
          fill={`url(#${spotId})`}
          opacity={theme.spot}
        />
      </g>

      <rect x="0" y="0" width="1600" height="900" fill={`url(#${vigId})`} opacity={theme.vignette} />
    </g>
  )
})
