import { shade } from '../palette'
import type { PresetProps } from './types'

/** 兜底场景：远处的拱券与台阶，保持与专门预设相同的层次与光线语言。 */
export function GenericPreset({ theme }: PresetProps) {
  const wallDark = shade(theme.far, -0.08)
  return (
    <g data-preset="generic">
      <rect x="104" y="64" width="1392" height="600" fill={theme.far} opacity=".6" />
      <path d="M420 664V300Q420 180 570 180Q720 180 720 300V664ZM880 664V300Q880 180 1030 180Q1180 180 1180 300V664Z" fill={theme.mid} opacity=".7" />
      <path d="M452 664V310Q452 212 570 212Q688 212 688 310V664ZM912 664V310Q912 212 1030 212Q1148 212 1148 310V664Z" fill={wallDark} opacity=".8" />
      <path d="M800 180Q800 96 800 96M420 420H720M880 420H1180" stroke={theme.rim} strokeWidth="2" opacity=".18" fill="none" />
      <path d="M560 664V320Q560 250 620 250Q680 250 680 320V664Z" fill={theme.glass} opacity=".22" />
      <path d="M104 664H1496" stroke={theme.rim} strokeWidth="2" opacity=".2" fill="none" />
      <ellipse className="scene__floor-glow" cx="800" cy="700" rx="380" ry="44" fill={theme.glow} opacity=".12" />
    </g>
  )
}
