import { shade } from '../palette'
import type { PresetProps } from './types'

/** 吸音板菱形阵列：整个阵列合成一条 path，只占一个 SVG 节点。 */
function acousticPanels(): string {
  const parts: string[] = []
  for (let row = 0; row < 6; row += 1) {
    const cy = 112 + row * 54
    for (let col = 0; col < 15; col += 1) {
      const cx = 146 + col * 74
      parts.push(
        `M${cx} ${cy - 28}L${cx + 34} ${cy}L${cx} ${cy + 28}L${cx - 34} ${cy}Z`,
      )
    }
  }
  return parts.join('')
}

const PANELS = acousticPanels()

/** 琴房：吸音板墙、两扇窄窗、谱架与地毯。 */
export function StudioPreset({ theme }: PresetProps) {
  const frame = shade(theme.mid, -0.2)
  return (
    <g data-preset="studio">
      <rect x="104" y="64" width="1392" height="600" fill={theme.near} />
      <path d={PANELS} fill={theme.mid} opacity=".72" />
      <rect x="104" y="470" width="1392" height="4" fill={theme.rim} opacity=".25" />

      {/* 两扇窄窗：落在墙面道具槽位之间的空档 */}
      {[622, 912].map((x) => (
        <g key={x}>
          <rect x={x} y="132" width="66" height="300" fill={frame} />
          <rect x={x + 8} y="140" width="50" height="284" fill={theme.glass} opacity=".85" />
          <path d={`M${x + 33} 140V424M${x + 8} 236H${x + 58}M${x + 8} 330H${x + 58}`} stroke={frame} strokeWidth="5" fill="none" />
        </g>
      ))}
      <path d="M622 432H688L640 664H470Z" fill={theme.glow} opacity=".08" />
      <path d="M912 432H978L1130 664H960Z" fill={theme.glow} opacity=".06" />

      {/* 谱架剪影（居中） */}
      <path d="M754 292L844 272L856 352L766 372Z" fill={theme.mid} />
      <path d="M800 356L792 372" stroke={frame} strokeWidth="4" fill="none" />
      <path d="M784 366L818 366" stroke={theme.mid} strokeWidth="12" strokeLinecap="round" />
      <path d="M800 366V624M800 624L752 664M800 624L848 664M800 624V664" stroke={theme.mid} strokeWidth="7" strokeLinecap="round" fill="none" />

      {/* 地毯 */}
      <ellipse cx="800" cy="734" rx="430" ry="52" fill={theme.mid} opacity=".42" />
      <ellipse cx="800" cy="734" rx="356" ry="38" fill="none" stroke={theme.rim} strokeWidth="3" opacity=".28" />
    </g>
  )
}
