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

/** 每级踏步的受光边线：单条 path。 */
function stepTreads(): string {
  const segs: string[] = []
  let x = 160
  let y = 664
  for (let i = 0; i < 7; i += 1) {
    y -= 32
    x += 82
    segs.push(`M${x - 82} ${y}H${x}`)
  }
  segs.push(`M${x} ${y}H884`)
  for (let i = 0; i < 5; i += 1) {
    y -= 32
    x += 82
    segs.push(`M${x - 82} ${y}H${x}`)
  }
  return segs.join('')
}

const STAIRS = stairProfile()
const TREADS = stepTreads()

/** 楼梯间：高拱窗与窗光、折梯（踏步受光边 + 阴影）、扶手立柱、墙裙与墙面分缝。 */
export function StairwellPreset({ theme }: PresetProps) {
  const frame = shade(theme.mid, -0.22)
  const wallDeep = shade(theme.near, -0.2)
  return (
    <g data-preset="stairwell">
      {/* 墙、墙裙与分缝 */}
      <rect x="104" y="64" width="1392" height="600" fill={theme.near} />
      <rect x="104" y="64" width="1392" height="150" fill={theme.far} opacity=".4" />
      <rect x="104" y="486" width="1392" height="178" fill={wallDeep} opacity=".55" />
      <path d="M104 486H1496" stroke={theme.rim} strokeWidth="2" opacity=".24" fill="none" />
      <path d="M104 160H1496M104 196H1496" stroke={theme.rim} strokeWidth="1.5" opacity=".1" fill="none" />

      {/* 高处拱窗（窗套、玻璃、窗棂、窗台） */}
      <path d="M650 336V176Q650 86 760 86Q870 86 870 176V336Z" fill={frame} />
      <path d="M666 336V180Q666 104 760 104Q854 104 854 180V336Z" fill={theme.glass} opacity=".9" />
      <path d="M682 336V182Q682 124 760 124Q838 124 838 182V336Z" fill={theme.glassDeep} opacity=".35" />
      <path d="M760 104V336M676 224H844M676 284H844" stroke={frame} strokeWidth="6" fill="none" />
      <path d="M760 104V224" stroke={theme.rim} strokeWidth="2" opacity=".35" fill="none" />
      <rect x="640" y="336" width="240" height="12" fill={frame} />
      <rect x="640" y="336" width="240" height="3" fill={theme.rim} opacity=".32" />

      {/* 窗光：空中光柱与地面光斑 */}
      <path d="M676 348L844 348L1110 664L850 664Z" fill={theme.glow} opacity=".11" />
      <path d="M710 348L800 348L920 664L846 664Z" fill={theme.glow} opacity=".09" />
      <path d="M872 730L1070 730L1104 788L890 788Z" fill={theme.glow} opacity=".17" />
      <path d="M1110 794L1216 794L1230 822L1118 822Z" fill={theme.glow} opacity=".11" />

      {/* 折梯：主体、踏步受光边、梯段落影 */}
      <path d={STAIRS} fill={theme.mid} />
      <path d="M104 664H160V632H242V600H324V568H406V536H488V504H570V472H652V440H884V408H966V376H1048V344H1130V312H1212V280H1300V664Z" fill={theme.ink} opacity=".12" />
      <path d={TREADS} stroke={theme.rim} strokeWidth="2" opacity=".32" fill="none" />

      {/* 扶手与立柱 */}
      <path
        d="M150 596L724 372H884L1284 212H1496"
        fill="none"
        stroke={theme.rim}
        strokeWidth="5.5"
        strokeLinejoin="round"
        opacity=".62"
      />
      <path
        d="M150 596V640M314 512V576M478 428V512M642 344V448M884 372V440M1048 308V376M1212 244V312M1380 212V280"
        fill="none"
        stroke={theme.rim}
        strokeWidth="3.6"
        opacity=".42"
      />
      <circle cx="150" cy="596" r="4.5" fill={theme.rim} opacity=".6" />
      <circle cx="1284" cy="212" r="4.5" fill={theme.rim} opacity=".6" />
    </g>
  )
}
