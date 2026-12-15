import { shade } from '../palette'
import type { PresetProps } from './types'

/** 闸机栏杆：给定区间内每 22px 一根竖杆，加三条横梁。 */
function bars(x0: number, x1: number): string {
  let d = ''
  for (let x = x0; x <= x1; x += 22) d += `M${x} 322V640`
  d += 'M' + x0 + ' 346H' + x1 + 'M' + x0 + ' 478H' + x1 + 'M' + x0 + ' 612H' + x1
  return d
}

const BARS_LEFT = bars(244, 486)
const BARS_RIGHT = bars(1114, 1356)

/** 校门：门柱与门楣、左右半开的闸机栏杆、保安亭、路灯与公告牌。 */
export function GatePreset({ theme }: PresetProps) {
  const stone = shade(theme.mid, -0.12)
  return (
    <g data-preset="gate">
      {/* 远景：围墙与门楣 */}
      <rect x="104" y="196" width="1392" height="468" fill={theme.far} opacity=".45" />
      <rect x="232" y="254" width="1136" height="20" fill={theme.mid} opacity=".5" />
      <rect x="232" y="286" width="1136" height="8" fill={theme.mid} opacity=".35" />

      {/* 门楣横梁 */}
      <rect x="104" y="156" width="1392" height="74" fill={theme.mid} />
      <rect x="104" y="148" width="1392" height="12" fill={theme.near} />
      <rect x="600" y="174" width="400" height="38" rx="2" fill={theme.near} opacity=".85" />
      <path d="M640 193H960" stroke={theme.rim} strokeWidth="3" opacity=".4" fill="none" />

      {/* 左右门柱 */}
      <rect x="104" y="220" width="128" height="444" fill={stone} />
      <rect x="1368" y="220" width="128" height="444" fill={stone} />
      <rect x="96" y="204" width="144" height="22" fill={theme.near} />
      <rect x="1360" y="204" width="144" height="22" fill={theme.near} />
      <rect x="104" y="220" width="10" height="444" fill={theme.ink} opacity=".2" />
      <rect x="1486" y="220" width="10" height="444" fill={theme.ink} opacity=".2" />

      {/* 公告牌（左门柱前） */}
      <rect x="132" y="422" width="72" height="104" fill={theme.near} />
      <rect x="132" y="422" width="72" height="104" fill="none" stroke={theme.rim} strokeWidth="3" opacity=".4" />
      <path d="M144 440h48v14h-48zM144 464h36v10h-36zM144 482h48v22h-48z" fill={theme.propFill} opacity=".8" />

      {/* 左右滑动栅栏（中间留出通道） */}
      <path d={BARS_LEFT} stroke={theme.mid} strokeWidth="5" fill="none" />
      <path d={BARS_RIGHT} stroke={theme.mid} strokeWidth="5" fill="none" />
      <rect x="232" y="316" width="16" height="330" fill={theme.near} />
      <rect x="1352" y="316" width="16" height="330" fill={theme.near} />

      {/* 保安亭（右） */}
      <rect x="1186" y="438" width="152" height="202" fill={theme.mid} />
      <rect x="1168" y="420" width="188" height="22" fill={theme.near} />
      <rect x="1210" y="470" width="66" height="52" fill={theme.glass} opacity=".8" />
      <rect x="1296" y="498" width="34" height="142" fill={theme.far} />
      <circle cx="1304" cy="572" r="4" fill={theme.rim} opacity=".8" />
      <rect x="1186" y="620" width="152" height="6" fill={theme.ink} opacity=".2" />

      {/* 路灯（中左） */}
      <path d="M656 640V206Q656 180 682 180H724" stroke={theme.mid} strokeWidth="8" fill="none" strokeLinecap="round" />
      <path d="M708 180H740L752 208H696Z" fill={theme.near} />
      <circle cx="724" cy="218" r="30" fill={theme.glow} opacity=".22" />

      {/* 地面压条 */}
      <rect x="104" y="656" width="1392" height="8" fill={theme.rim} opacity=".2" />
    </g>
  )
}
