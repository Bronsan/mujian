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

/** 门柱砖缝：多段短横线，单节点。 */
const PILLAR_BRICKS =
  'M116 248H220M132 276H204M116 306H220M142 334H204M116 364H220M132 392H196M116 422H220M142 450H204M116 480H220M132 508H196M116 538H220M142 566H204M116 596H220M132 624H196M1376 248H1480M1392 276H1464M1376 306H1480M1402 334H1464M1376 364H1480M1392 392H1456M1376 422H1480M1402 450H1464M1376 480H1480M1392 508H1456M1376 538H1480M1402 566H1464M1376 596H1480M1392 624H1456'

/** 校门：门楣与校名牌匾、砖石门柱、左右闸机栏杆、保安亭、路灯与公告牌。 */
export function GatePreset({ theme }: PresetProps) {
  const stone = shade(theme.mid, -0.12)
  const stoneDeep = shade(theme.mid, -0.3)
  const boothGlow = theme.glow
  return (
    <g data-preset="gate">
      {/* 远景：围墙、墙帽与门楣 */}
      <rect x="104" y="196" width="1392" height="468" fill={theme.far} opacity=".58" />
      <path d="M104 196H1496M104 202H1496" stroke={theme.rim} strokeWidth="2" opacity=".14" fill="none" />
      <path d="M232 254H1368V270H232ZM232 286H1368V292H232Z" fill={theme.mid} opacity=".56" />
      <path d="M104 492H1496" stroke={theme.rim} strokeWidth="1.5" opacity=".08" fill="none" />

      {/* 门楣横梁与牌匾 */}
      <rect x="104" y="156" width="1392" height="74" fill={theme.mid} />
      <rect x="104" y="148" width="1392" height="12" fill={theme.near} />
      <rect x="104" y="148" width="1392" height="3" fill={theme.rim} opacity=".35" />
      <rect x="104" y="222" width="1392" height="8" fill={theme.ink} opacity=".22" />
      <rect x="594" y="170" width="412" height="46" rx="2" fill={theme.near} opacity=".92" />
      <rect x="600" y="176" width="400" height="34" rx="1" fill="none" stroke={theme.rim} strokeWidth="1.5" opacity=".4" />
      <path d="M640 193H960" stroke={theme.rim} strokeWidth="3" opacity=".42" fill="none" />
      <path d="M628 193H634M966 193H972" stroke={theme.propAccent} strokeWidth="3" opacity=".7" fill="none" />

      {/* 左右门柱（柱头、柱础、砖缝与受光边） */}
      <rect x="104" y="220" width="128" height="444" fill={stone} />
      <rect x="1368" y="220" width="128" height="444" fill={stone} />
      <rect x="96" y="204" width="144" height="22" fill={theme.near} />
      <rect x="1360" y="204" width="144" height="22" fill={theme.near} />
      <rect x="96" y="204" width="144" height="4" fill={theme.rim} opacity=".35" />
      <rect x="1360" y="204" width="144" height="4" fill={theme.rim} opacity=".35" />
      <path d={PILLAR_BRICKS} stroke={theme.ink} strokeWidth="1.6" opacity=".2" fill="none" />
      <rect x="104" y="220" width="10" height="444" fill={theme.ink} opacity=".22" />
      <rect x="1486" y="220" width="10" height="444" fill={theme.ink} opacity=".22" />
      <rect x="104" y="640" width="128" height="24" fill={stoneDeep} />
      <rect x="1368" y="640" width="128" height="24" fill={stoneDeep} />

      {/* 公告牌（左门柱前） */}
      <rect x="132" y="422" width="72" height="104" fill={theme.near} />
      <rect x="132" y="422" width="72" height="104" fill="none" stroke={theme.rim} strokeWidth="2" opacity=".4" />
      <path d="M132 422H204V428H132Z" fill={theme.ink} opacity=".2" />
      <path d="M144 440h48v14h-48zM144 464h36v10h-36zM144 482h48v22h-48z" fill={theme.propFill} opacity=".82" />
      <path d="M150 447h20M150 469h18M150 492h30M150 498h22" stroke={theme.ink} strokeWidth="2" opacity=".35" fill="none" />

      {/* 左右滑动栅栏（中间留出通道）与端柱 */}
      <path d={BARS_LEFT} stroke={theme.mid} strokeWidth="4.5" fill="none" />
      <path d={BARS_RIGHT} stroke={theme.mid} strokeWidth="4.5" fill="none" />
      <path d="M244 346H486M1114 346H1356" stroke={theme.rim} strokeWidth="1.5" opacity=".3" fill="none" />
      <rect x="230" y="314" width="20" height="334" fill={theme.near} />
      <rect x="1350" y="314" width="20" height="334" fill={theme.near} />
      <rect x="230" y="314" width="20" height="5" fill={theme.rim} opacity=".4" />
      <rect x="1350" y="314" width="20" height="5" fill={theme.rim} opacity=".4" />

      {/* 保安亭（右）：屋顶、窗、门与室内暖光 */}
      <rect x="1186" y="438" width="152" height="202" fill={theme.mid} />
      <rect x="1168" y="420" width="188" height="22" fill={theme.near} />
      <rect x="1168" y="420" width="188" height="4" fill={theme.rim} opacity=".36" />
      <rect x="1210" y="470" width="66" height="52" fill={boothGlow} opacity=".26" />
      <rect x="1210" y="470" width="66" height="52" fill={theme.glass} opacity=".78" />
      <path d="M1243 470V522M1210 496H1276" stroke={theme.mid} strokeWidth="4" fill="none" />
      <rect x="1296" y="498" width="34" height="142" fill={theme.far} />
      <circle cx="1304" cy="572" r="3.5" fill={theme.rim} opacity=".8" />
      <rect x="1186" y="620" width="152" height="6" fill={theme.ink} opacity=".22" />
      <ellipse className="scene__floor-glow" cx="1243" cy="548" rx="60" ry="40" fill={theme.glow} opacity=".14" />

      {/* 路灯（中左）：灯杆、灯罩与光晕 */}
      <path d="M656 640V206Q656 180 682 180H724" stroke={theme.mid} strokeWidth="7" fill="none" strokeLinecap="round" />
      <path d="M656 640V206Q656 180 682 180H724" stroke={theme.rim} strokeWidth="1.5" opacity=".25" fill="none" strokeLinecap="round" />
      <path d="M708 180H740L752 208H696Z" fill={theme.near} />
      <path d="M708 180H740L744 190H704Z" fill={theme.rim} opacity=".22" />
      <ellipse className="scene__floor-glow" cx="724" cy="218" rx="90" ry="62" fill={theme.glow} opacity=".3" />
      <circle cx="724" cy="214" r="5" fill={theme.glow} opacity=".95" />

      {/* 地面压条与人行道砖缝 */}
      <rect x="104" y="656" width="1392" height="8" fill={theme.rim} opacity=".2" />
      <path d="M200 700H560M700 726H1200M360 780H900M980 820H1400" stroke={theme.rim} strokeWidth="1.6" opacity=".1" fill="none" />
    </g>
  )
}
