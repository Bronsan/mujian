import { shade } from '../palette'
import type { PresetProps } from './types'

/** 折梯剖面：7 级上行 → 平台 → 5 级再上行，闭合到地面。 */
function stairProfile(): string {
  const parts: string[] = ['M104 664', 'H160']
  let x = 160
  let y = 664
  for (let i = 0; i < 7; i += 1) {
    y -= 32
    x += 82
    parts.push(`V${y}H${x}`)
  }
  parts.push('H884')
  x = 884
  for (let i = 0; i < 5; i += 1) {
    y -= 32
    x += 82
    parts.push(`V${y}H${x}`)
  }
  parts.push('H1496V664Z')
  return parts.join('')
}

const STAIRS = stairProfile()

/** 楼梯间：高窗、窗光光斑、折梯与扶手。 */
export function StairwellPreset({ theme }: PresetProps) {
  const frame = shade(theme.mid, -0.2)
  return (
    <g data-preset="stairwell">
      {/* 墙 */}
      <rect x="104" y="64" width="1392" height="600" fill={theme.near} />
      <rect x="104" y="64" width="1392" height="150" fill={theme.far} opacity=".35" />

      {/* 高处拱窗 */}
      <path d="M660 336V176Q660 96 760 96Q860 96 860 176V336Z" fill={theme.mid} />
      <path d="M676 336V180Q676 112 760 112Q844 112 844 180V336Z" fill={theme.glass} opacity=".9" />
      <path d="M760 112V336M676 224H844M676 284H844" stroke={theme.mid} strokeWidth="6" fill="none" />
      <rect x="648" y="336" width="224" height="10" fill={frame} />

      {/* 窗光：空中光柱与地上光斑 */}
      <path d="M676 346L844 346L1090 664L850 664Z" fill={theme.glow} opacity=".1" />
      <path d="M706 346L800 346L920 664L830 664Z" fill={theme.glow} opacity=".08" />
      <path d="M872 736L1060 736L1094 790L890 790Z" fill={theme.glow} opacity=".16" />
      <path d="M1110 796L1210 796L1224 822L1118 822Z" fill={theme.glow} opacity=".1" />

      {/* 折梯 */}
      <path d={STAIRS} fill={theme.mid} />
      <path d="M104 664H150V640H232V608H314V576H396V544H478V512H560V480H642V448H734V440H884M884 440V408H966V376H1048V344H1130V312H1212V280H1300" fill="none" stroke={theme.rim} strokeWidth="2" opacity=".25" />

      {/* 扶手与立柱 */}
      <path
        d="M150 596L724 372H884L1284 212H1496"
        fill="none"
        stroke={theme.rim}
        strokeWidth="6"
        strokeLinejoin="round"
        opacity=".6"
      />
      <path
        d="M150 596V640M314 512V576M478 428V512M642 344V448M884 372V440M1048 308V376M1212 244V312M1380 212V280"
        fill="none"
        stroke={theme.rim}
        strokeWidth="4"
        opacity=".4"
      />
    </g>
  )
}
