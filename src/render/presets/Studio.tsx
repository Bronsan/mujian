import { shade } from '../palette'
import type { PresetProps } from './types'

/** 吸音板菱形阵列：整个阵列合成一条 path，只占一个 SVG 节点。 */
function acousticPanels(): string {
  const parts: string[] = []
  for (let row = 0; row < 6; row += 1) {
    const cy = 112 + row * 54
    for (let col = 0; col < 15; col += 1) {
      const cx = 146 + col * 74
      parts.push(`M${cx} ${cy - 28}L${cx + 34} ${cy}L${cx} ${cy + 28}L${cx - 34} ${cy}Z`)
    }
  }
  return parts.join('')
}

/** 菱形阵列里被照亮的少数面板，错落分布打破平铺感。 */
function litPanels(): string {
  const picks: Array<[number, number]> = [
    [0, 1], [1, 3], [2, 5], [3, 2], [4, 6], [5, 4], [1, 8], [3, 10], [2, 12], [4, 13], [0, 7], [5, 9],
  ]
  return picks
    .map(([row, col]) => {
      const cy = 112 + row * 54
      const cx = 146 + col * 74
      return `M${cx} ${cy - 24}L${cx + 29} ${cy}L${cx} ${cy + 24}L${cx - 29} ${cy}Z`
    })
    .join('')
}

const PANELS = acousticPanels()
const LIT_PANELS = litPanels()

/** 琴房：吸音板墙、两扇高窗与光束、谱架、木地板与地毯。 */
export function StudioPreset({ theme }: PresetProps) {
  const frame = shade(theme.mid, -0.26)
  const floorTone = shade(theme.mid, -0.1)
  return (
    <g data-preset="studio">
      {/* 墙面、墙裙与吸音板 */}
      <rect x="104" y="64" width="1392" height="600" fill={theme.near} />
      <path d={PANELS} fill={theme.mid} opacity=".7" />
      <path d={LIT_PANELS} fill={theme.rim} opacity=".07" />
      <rect x="104" y="516" width="1392" height="148" fill={theme.mid} opacity=".46" />
      <path d="M104 516H1496" stroke={theme.rim} strokeWidth="2" opacity=".26" fill="none" />
      <path d="M104 470H1496" stroke={theme.rim} strokeWidth="1.5" opacity=".14" fill="none" />

      {/* 两扇窄窗（让开墙面道具槽）：深窗洞 + 玻璃 + 窗棂 + 窗台 */}
      {[622, 912].map((x) => (
        <g key={x}>
          <rect x={x - 8} y="124" width="82" height="316" fill={frame} />
          <rect x={x} y="132" width="66" height="300" fill={theme.mid} opacity=".7" />
          <rect x={x + 8} y="140" width="50" height="284" fill={theme.glass} opacity=".85" />
          <rect x={x + 8} y="140" width="50" height="110" fill={theme.glow} opacity=".22" />
          <path d={`M${x + 33} 140V424M${x + 8} 236H${x + 58}M${x + 8} 330H${x + 58}`} stroke={frame} strokeWidth="5" fill="none" />
          <rect x={x - 10} y="424" width="86" height="8" fill={theme.rim} opacity=".28" />
        </g>
      ))}
      {/* 窗光光束与地面光斑 */}
      <path d="M630 432H696L660 664H440Z" fill={theme.glow} opacity=".09" />
      <path d="M920 432H986L1140 664H950Z" fill={theme.glow} opacity=".07" />
      <ellipse className="scene__floor-glow" cx="560" cy="664" rx="150" ry="26" fill={theme.glow} opacity=".16" />
      <ellipse className="scene__floor-glow" cx="1050" cy="664" rx="150" ry="26" fill={theme.glow} opacity=".12" />

      {/* 谱架剪影（居中） */}
      <path d="M750 290L842 268L856 352L764 374Z" fill={theme.mid} />
      <path d="M750 290L842 268L846 282L754 304Z" fill={theme.rim} opacity=".18" />
      <path d="M766 310L836 294M768 330L838 314" stroke={theme.rim} strokeWidth="2" opacity=".25" fill="none" />
      <path d="M800 360V624M800 624L750 664M800 624L850 664M800 624V664" stroke={theme.mid} strokeWidth="7" strokeLinecap="round" fill="none" />

      {/* 地板与地毯（带纹样与流苏） */}
      <rect x="104" y="664" width="1392" height="60" fill={floorTone} opacity=".5" />
      <path d="M104 700H1496M104 760H1496M104 830H1496" stroke={theme.ink} strokeWidth="2" opacity=".16" fill="none" />
      <ellipse cx="800" cy="752" rx="430" ry="50" fill={theme.mid} opacity=".55" />
      <ellipse cx="800" cy="752" rx="360" ry="38" fill="none" stroke={theme.rim} strokeWidth="3" opacity=".3" />
      <ellipse cx="800" cy="752" rx="300" ry="29" fill="none" stroke={theme.propAccent} strokeWidth="1.6" opacity=".22" />
      <path d="M372 752h-18M388 738l-16-6M388 766l-16 6M1228 752h18M1212 738l16-6M1212 766l16 6" stroke={theme.rim} strokeWidth="2" opacity=".35" strokeLinecap="round" />
    </g>
  )
}
