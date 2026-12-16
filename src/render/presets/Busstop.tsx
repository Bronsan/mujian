import { shade } from '../palette'
import type { PresetProps } from './types'

/** 远处低矮的街景轮廓（一条折线）。 */
const SKYLINE =
  'M104 664V556H210V592H318V538H430V578H520V548H650V596H760V540H880V584H1010V526H1120V574H1250V548H1360V590H1496V664Z'

/** 街景上的零星窗灯，单条 path。 */
const STREET_WINDOWS =
  'M136 578h8v10h-8zM164 596h8v8h-8zM232 604h6v8h-6zM336 560h8v10h-8zM366 580h6v8h-6zM448 594h6v8h-6zM538 572h8v10h-8zM668 610h6v8h-6zM780 566h8v10h-8zM900 602h6v8h-6zM1030 550h8v10h-8zM1054 574h6v8h-6zM1140 594h6v8h-6zM1270 570h8v10h-8zM1376 608h6v8h-6z'

/** 公交站：远景街景与窗灯、驶来车灯与光束、雨棚与玻璃背板、长椅、站牌、积水倒影。 */
export function BusstopPreset({ theme }: PresetProps) {
  const rail = shade(theme.mid, -0.2)
  return (
    <g data-preset="busstop">
      {/* 远景：街景轮廓、窗灯与雨雾 */}
      <path d={SKYLINE} fill={theme.far} opacity=".78" />
      <path d={STREET_WINDOWS} fill={theme.glow} opacity=".5" />
      <path d="M104 600H1496" stroke={theme.rim} strokeWidth="2" opacity=".12" fill="none" />
      <rect x="104" y="540" width="1392" height="124" fill={theme.haze} opacity=".14" />

      {/* 远处驶来的车灯（右侧）：车身、灯、光晕与光束 */}
      <rect x="1384" y="522" width="112" height="52" rx="12" fill={theme.mid} opacity=".9" />
      <rect x="1384" y="522" width="112" height="8" rx="4" fill={theme.rim} opacity=".2" />
      <ellipse className="scene__floor-glow" cx="1384" cy="552" rx="56" ry="40" fill={theme.glow} opacity=".36" />
      <circle cx="1390" cy="542" r="7" fill={theme.glow} />
      <circle cx="1390" cy="558" r="7" fill={theme.glow} />
      <path d="M1382 534L1140 490V616L1382 572Z" fill={theme.glow} opacity=".13" />
      <path d="M1318 548H1378M1300 562H1370" stroke={theme.glow} strokeWidth="2" opacity=".28" fill="none" />

      {/* 雨棚（左）：顶棚受光边 + 立柱 + 玻璃背板（含反光）+ 长椅 */}
      <path d="M124 304H612L584 332H152Z" fill={theme.near} />
      <path d="M124 304H612L600 314H138Z" fill={theme.rim} opacity=".26" />
      <rect x="146" y="304" width="464" height="7" fill={theme.rim} opacity=".32" />
      <rect x="150" y="332" width="9" height="308" fill={rail} />
      <rect x="576" y="332" width="9" height="308" fill={rail} />
      <rect x="150" y="332" width="3" height="308" fill={theme.rim} opacity=".24" />
      <rect x="168" y="428" width="400" height="118" fill={theme.glass} opacity=".26" />
      <path d="M168 428H568V476H168Z" fill={theme.glassDeep} opacity=".26" />
      <path d="M198 432L246 544H272L224 432ZM360 432L408 544H430L382 432Z" fill={theme.glow} opacity=".1" />
      <path d="M168 428H568M168 487H568M368 428V546" stroke={theme.rim} strokeWidth="3" opacity=".26" fill="none" />
      <rect x="196" y="556" width="280" height="18" rx="3" fill={theme.near} />
      <rect x="196" y="556" width="280" height="4" rx="2" fill={theme.rim} opacity=".3" />
      <rect x="196" y="586" width="280" height="12" rx="3" fill={theme.near} />
      <path d="M212 574V640M460 574V640M212 604H460" stroke={theme.mid} strokeWidth="6" fill="none" />
      <ellipse cx="336" cy="650" rx="170" ry="14" fill={theme.ink} opacity=".22" />

      {/* 站牌（右）：杆、圆牌、线路牌与文字线 */}
      <path d="M1124 640V268" stroke={rail} strokeWidth="8" fill="none" strokeLinecap="round" />
      <path d="M1121 640V268" stroke={theme.rim} strokeWidth="2" opacity=".24" fill="none" />
      <circle cx="1124" cy="238" r="36" fill={theme.near} />
      <circle cx="1124" cy="238" r="36" fill="none" stroke={theme.rim} strokeWidth="4" opacity=".5" />
      <circle cx="1124" cy="238" r="22" fill="none" stroke={theme.rim} strokeWidth="3" opacity=".4" />
      <path d="M1112 238H1136M1124 226V250" stroke={theme.rim} strokeWidth="3" opacity=".55" fill="none" />
      <rect x="1104" y="300" width="40" height="76" rx="2" fill={theme.propFill} opacity=".86" />
      <path d="M1112 316H1136M1112 332H1136M1112 348H1128M1112 362H1134" stroke={theme.ink} strokeWidth="3" opacity=".3" fill="none" />

      {/* 积水与倒影 */}
      <ellipse cx="780" cy="720" rx="156" ry="18" fill={theme.glow} opacity=".2" />
      <path d="M700 720H840M728 726H812" stroke={theme.rim} strokeWidth="2" opacity=".26" fill="none" />
      <ellipse cx="780" cy="720" rx="156" ry="18" fill="none" stroke={theme.rim} strokeWidth="2" opacity=".2" />
      <ellipse cx="1200" cy="800" rx="186" ry="20" fill={theme.glow} opacity=".13" />
      <path d="M1080 800H1300M1124 794V808" stroke={theme.rim} strokeWidth="2" opacity=".2" fill="none" />

      {/* 路沿与人行道 */}
      <rect x="104" y="652" width="1392" height="10" fill={theme.near} opacity=".5" />
      <rect x="104" y="652" width="1392" height="2" fill={theme.rim} opacity=".24" />
      <path d="M104 756H1496" stroke={theme.ink} strokeWidth="2" opacity=".18" fill="none" />
    </g>
  )
}
