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

/** z2 · 地点剪影：地板 + 地点预设（纸层），随鼠标轻微视差。 */
export const BackdropLayer = memo(function BackdropLayer({ location, theme, seed, uid }: BackdropLayerProps) {
  const floorId = `floor-${uid}`
  return (
    <g data-layer="backdrop" className="scene__layer-parallax scene__p-backdrop">
      <defs>
        <linearGradient id={floorId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={theme.floor} />
          <stop offset="1" stopColor={theme.floorDeep} />
        </linearGradient>
      </defs>
      <rect x="104" y="664" width="1392" height="236" fill={`url(#${floorId})`} />
      <path d="M104 724H1496M104 804H1496" stroke={theme.ink} strokeWidth="2" opacity=".16" fill="none" />
      <LocationPreset location={location} theme={theme} seed={seed} />
    </g>
  )
})
