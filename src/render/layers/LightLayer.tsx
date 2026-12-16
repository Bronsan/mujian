import { memo } from 'react'
import type { CSSProperties } from 'react'
import type { SceneTheme } from '../palette'
import type { Spotlight } from '../layout'

interface LightLayerProps {
  theme: SceneTheme
  spotlight: Spotlight
  uid: string
}

/** z4 · 灯光：环境光、双道主光锥、跟随说话人的聚光（600ms 移动）、暗角。 */
export const LightLayer = memo(function LightLayer({ theme, spotlight, uid }: LightLayerProps) {
  const keyId = `key-${uid}`
  const beamId = `beam-${uid}`
  const spotId = `spot-${uid}`
  const vigId = `vig-${uid}`
  const ambId = `amb-${uid}`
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
          <stop offset="0" stopColor={theme.glow} stopOpacity="0.62" />
          <stop offset="0.7" stopColor={theme.glow} stopOpacity="0.16" />
          <stop offset="1" stopColor={theme.glow} stopOpacity="0" />
        </linearGradient>
        <radialGradient id={spotId} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={theme.glow} stopOpacity="0.95" />
          <stop offset="0.5" stopColor={theme.glow} stopOpacity="0.4" />
          <stop offset="1" stopColor={theme.glow} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={ambId} cx="0.2" cy="0.05" r="0.85">
          <stop offset="0" stopColor={theme.glow} stopOpacity="0.3" />
          <stop offset="0.5" stopColor={theme.glow} stopOpacity="0.07" />
          <stop offset="1" stopColor={theme.glow} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={vigId} cx="0.5" cy="0.46" r="0.74">
          <stop offset="0.42" stopColor={theme.ink} stopOpacity="0" />
          <stop offset="0.78" stopColor={theme.ink} stopOpacity="0.5" />
          <stop offset="1" stopColor={theme.ink} stopOpacity="0.9" />
        </radialGradient>
      </defs>

      {/* 环境光：左上到右下的柔和铺光 */}
      <rect className="scene__ambient" x="0" y="0" width="1600" height="900" fill={`url(#${ambId})`} />

      {/* 主光锥与一道更细的辅光，模拟舞台侧光 */}
      <path
        className={`scene__keylight${theme.flicker ? ' scene__keylight--flicker' : ''}`}
        d="M-40 30H420L1040 900H120L-40 340Z"
        fill={`url(#${keyId})`}
        opacity={theme.keyLight}
      />
      <path
        className="scene__keylight-soft"
        d="M150 20H300L860 900H610Z"
        fill={`url(#${beamId})`}
        opacity={theme.keyLight * 0.62}
      />

      <g className="scene__spot" style={{ transform: `translateX(${spotlight.x}px)` } as CSSProperties}>
        <path
          d={`M${-topHalf} 40H${topHalf}L${bottomHalf} ${spotlight.y + 26}H${-bottomHalf}Z`}
          fill={`url(#${beamId})`}
          opacity={theme.spot * 0.58}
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
