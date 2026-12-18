import { memo } from 'react'
import type { Location } from '@shared/schema'
import { LocationPreset } from '../presets'
import type { SceneTheme } from '../palette'

interface BackdropLayerProps {
  location: Location
  theme: SceneTheme
  seed: number
  uid: string
}

/** z2 · 地点剪影：地板 + 地点预设（纸层）+ 地平线雾 + 地面光池，随鼠标轻微视差。 */
export const BackdropLayer = memo(function BackdropLayer({ location, theme, seed, uid }: BackdropLayerProps) {
  const floorId = `floor-${uid}`
  const hazeId = `haze-${uid}`
  return (
    <g data-layer="backdrop" className="scene__layer-parallax scene__p-backdrop">
      <defs>
        <linearGradient id={floorId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={theme.floor} />
          <stop offset="1" stopColor={theme.floorDeep} />
        </linearGradient>
        <linearGradient id={hazeId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={theme.glow} stopOpacity="0" />
          <stop offset="0.55" stopColor={theme.glow} stopOpacity="0.16" />
          <stop offset="1" stopColor={theme.ink} stopOpacity="0.22" />
        </linearGradient>
      </defs>
      <rect x="104" y="664" width="1392" height="236" fill={`url(#${floorId})`} />
      <ellipse className="scene__floor-glow" cx="800" cy="780" rx="560" ry="120" fill={theme.floorLight} opacity=".28" />
      <path d="M104 724H1496M104 804H1496" stroke={theme.ink} strokeWidth="2" opacity=".16" fill="none" />
      <path d="M104 664H1496" stroke={theme.rim} strokeWidth="1.5" opacity=".22" fill="none" />
      <LocationPreset location={location} theme={theme} seed={seed} />
      {/* 室内压暗：夜里 / 雨天的布景整体沉下去，只留灯光与人物（窗外天色已由 glass 表现） */}
      {theme.dim > 0 && <rect className="scene__dim" x="104" y="64" width="1392" height="836" fill={theme.ink} opacity={theme.dim} />}
      {/* 大气雾：压在地点预设之上、道具与人物之下，拉开前后景层次 */}
      <rect className="scene__haze" x="104" y="470" width="1392" height="230" fill={`url(#${hazeId})`} />
    </g>
  )
})
