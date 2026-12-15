import { shade } from '../palette'
import type { PresetProps } from './types'

/** 远处低矮的街景轮廓（一条折线）。 */
const SKYLINE =
  'M104 664V556H210V592H318V538H430V578H520V548H650V596H760V540H880V584H1010V526H1120V574H1250V548H1360V590H1496V664Z'

/** 公交站：雨棚与长椅、站牌、远处车灯与积水。 */
export function BusstopPreset({ theme }: PresetProps) {
  const rail = shade(theme.mid, -0.18)
  return (
    <g data-preset="busstop">
      {/* 远景：街景轮廓 */}
      <path d={SKYLINE} fill={theme.far} opacity=".7" />
      <path d="M104 600H1496" stroke={theme.rim} strokeWidth="2" opacity=".12" fill="none" />

      {/* 远处驶来的车灯（右侧） */}
      <rect x="1392" y="528" width="104" height="46" rx="10" fill={theme.mid} opacity=".85" />
      <circle cx="1392" cy="548" r="7" fill={theme.glow} />
      <circle cx="1392" cy="560" r="7" fill={theme.glow} />
      <path d="M1386 540L1180 500V610L1386 568Z" fill={theme.glow} opacity=".12" />
      <path d="M1330 552H1384" stroke={theme.glow} strokeWidth="2" opacity=".3" fill="none" />

      {/* 雨棚（左）：顶棚 + 立柱 + 背板 + 长椅 */}
      <path d="M124 304H612L584 332H152Z" fill={theme.near} />
      <rect x="146" y="304" width="464" height="8" fill={theme.rim} opacity=".35" />
      <rect x="152" y="332" width="8" height="308" fill={rail} />
      <rect x="576" y="332" width="8" height="308" fill={rail} />
      <rect x="168" y="428" width="400" height="118" fill={theme.glass} opacity=".28" />
      <path d="M168 428H568M168 487H568" stroke={theme.rim} strokeWidth="3" opacity=".3" fill="none" />
      <rect x="196" y="556" width="280" height="18" rx="3" fill={theme.near} />
      <rect x="196" y="586" width="280" height="12" rx="3" fill={theme.near} />
      <path d="M212 574V640M460 574V640M212 604H460" stroke={theme.mid} strokeWidth="6" fill="none" />

      {/* 站牌（右） */}
      <path d="M1124 640V268" stroke={rail} strokeWidth="8" fill="none" strokeLinecap="round" />
      <circle cx="1124" cy="238" r="36" fill={theme.near} />
      <circle cx="1124" cy="238" r="36" fill="none" stroke={theme.rim} strokeWidth="4" opacity=".5" />
      <circle cx="1124" cy="238" r="22" fill="none" stroke={theme.rim} strokeWidth="3" opacity=".4" />
      <rect x="1104" y="300" width="40" height="70" rx="2" fill={theme.propFill} opacity=".8" />
      <path d="M1112 316H1136M1112 332H1136M1112 348H1128" stroke={theme.ink} strokeWidth="3" opacity=".35" fill="none" />

      {/* 积水 */}
      <ellipse cx="780" cy="720" rx="150" ry="17" fill={theme.glow} opacity=".18" />
      <ellipse cx="780" cy="720" rx="150" ry="17" fill="none" stroke={theme.rim} strokeWidth="2" opacity=".2" />
      <ellipse cx="1200" cy="800" rx="180" ry="20" fill={theme.glow} opacity=".12" />
      <ellipse cx="1200" cy="800" rx="180" ry="20" fill="none" stroke={theme.rim} strokeWidth="2" opacity=".15" />

      {/* 路沿 */}
      <rect x="104" y="652" width="1392" height="10" fill={theme.near} opacity=".45" />
    </g>
  )
}
