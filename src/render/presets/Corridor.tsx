import { shade } from '../palette'
import type { PresetProps } from './types'

const VP = { x: 800, y: 380 }
const END = { x0: 748, x1: 852, top: 300, bottom: 470 }

/** 走廊墙面的透视参数：t=0 在近处（画面边缘），t=1 在尽头。 */
function leftAt(t: number) {
  return { x: 104 + 644 * t, top: 64 + 236 * t, bottom: 664 - 194 * t }
}
function rightAt(t: number) {
  return { x: 1496 - 644 * t, top: 64 + 236 * t, bottom: 664 - 194 * t }
}

/** 墙上的一扇门/公告板：透视四边形（按高度比例截取）。 */
function wallQuad(side: 'left' | 'right', t0: number, t1: number, low: number, high: number): string {
  const at = side === 'left' ? leftAt : rightAt
  const a = at(t0)
  const b = at(t1)
  const ay0 = a.bottom - (a.bottom - a.top) * high
  const ay1 = a.bottom - (a.bottom - a.top) * low
  const by0 = b.bottom - (b.bottom - b.top) * high
  const by1 = b.bottom - (b.bottom - b.top) * low
  return `M${a.x.toFixed(1)} ${ay1.toFixed(1)}L${a.x.toFixed(1)} ${ay0.toFixed(1)}L${b.x.toFixed(1)} ${by0.toFixed(1)}L${b.x.toFixed(1)} ${by1.toFixed(1)}Z`
}

/** 天花板灯带：在透视天花板上按深度取梯形。 */
function ceilingLamp(s0: number, s1: number): string {
  const y0 = 64 + 236 * s0
  const y1 = 64 + 236 * s1
  const w0 = 150 * (1 - s0)
  const w1 = 150 * (1 - s1)
  return `M${800 - w0} ${y0}H${800 + w0}L${800 + w1} ${y1}H${800 - w1}Z`
}

const LAMPS = [ceilingLamp(0.05, 0.12), ceilingLamp(0.22, 0.27), ceilingLamp(0.42, 0.45), ceilingLamp(0.62, 0.64)].join(' ')

const DOORS_LEFT = [
  wallQuad('left', 0.1, 0.22, 0, 0.72),
  wallQuad('left', 0.4, 0.48, 0, 0.68),
  wallQuad('left', 0.66, 0.72, 0, 0.64),
].join(' ')
const DOORS_RIGHT = [
  wallQuad('right', 0.08, 0.2, 0, 0.72),
  wallQuad('right', 0.36, 0.44, 0, 0.68),
  wallQuad('right', 0.62, 0.68, 0, 0.64),
].join(' ')
const BOARD = wallQuad('left', 0.52, 0.62, 0.42, 0.66)
const BOARD_NOTES = [
  wallQuad('left', 0.535, 0.565, 0.46, 0.56),
  wallQuad('left', 0.575, 0.6, 0.47, 0.58),
  wallQuad('left', 0.545, 0.59, 0.6, 0.65),
].join(' ')

/** 墙裙与腰线：整段透视带，给两侧墙面一个可读的材质分界。 */
const WAINSCOT = [
  wallQuad('left', 0, 1, 0, 0.16),
  wallQuad('right', 0, 1, 0, 0.16),
].join(' ')
const CHAIR_RAIL = [
  wallQuad('left', 0, 1, 0.16, 0.18),
  wallQuad('right', 0, 1, 0.16, 0.18),
].join(' ')
const DOOR_TRIM = [
  wallQuad('left', 0.1, 0.22, 0.72, 0.75),
  wallQuad('left', 0.4, 0.48, 0.68, 0.71),
  wallQuad('right', 0.08, 0.2, 0.72, 0.75),
  wallQuad('right', 0.36, 0.44, 0.68, 0.71),
].join(' ')

const FLOOR_LINES =
  'M800 470L220 900M800 470L470 900M800 470L800 900M800 470L1130 900M800 470L1380 900'
const FLOOR_SHEEN = 'M330 742H470M1010 742H1190M540 796H700M900 796H1180M600 850H980'

/** 走廊：一点透视，尽头一扇亮窗、顶灯、两侧门与公告栏；加入墙裙、灯晕与地面反光。 */
export function CorridorPreset({ theme }: PresetProps) {
  const litWall = shade(theme.mid, 0.13)
  const doorColor = shade(theme.mid, -0.34)
  const ceiling = shade(theme.far, -0.08)
  return (
    <g data-preset="corridor">
      {/* 地面（透视梯形，一直铺到底）与地面反光 */}
      <path d={`M${END.x0} ${END.bottom}H${END.x1}L1496 664V900H104V664Z`} fill={theme.floor} />
      <path d={FLOOR_LINES} stroke={theme.rim} strokeWidth="1.8" opacity=".14" fill="none" />
      <path d="M104 716H1496M104 800H1496" stroke={theme.rim} strokeWidth="2" opacity=".1" fill="none" />
      <path d={FLOOR_SHEEN} stroke={theme.glow} strokeWidth="3" opacity=".14" fill="none" strokeLinecap="round" />
      <rect x="104" y="838" width="1392" height="62" fill={theme.ink} opacity=".24" />

      {/* 左右墙、天花板与墙裙 */}
      <path d="M104 64H748V300L104 664Z" fill={theme.mid} />
      <path d="M1496 64H852V300L1496 664Z" fill={litWall} />
      <path d="M104 64H1496L852 300H748Z" fill={ceiling} />
      <path d={WAINSCOT} fill={theme.rim} opacity=".075" />
      <path d={CHAIR_RAIL} fill={theme.rim} opacity=".2" />
      <path d="M104 64L748 300M1496 64L852 300" stroke={theme.rim} strokeWidth="2" opacity=".16" fill="none" />

      {/* 门、门楣与公告栏 */}
      <path d={DOORS_LEFT} fill={doorColor} opacity=".86" stroke={theme.rim} strokeOpacity=".14" strokeWidth="2" />
      <path d={DOORS_RIGHT} fill={doorColor} opacity=".66" stroke={theme.rim} strokeOpacity=".12" strokeWidth="2" />
      <path d={DOOR_TRIM} fill={theme.rim} opacity=".26" />
      <path d={BOARD} fill={theme.near} opacity=".9" />
      <path d={BOARD_NOTES} fill={theme.propFill} opacity=".78" />

      {/* 天花板灯带与灯晕 */}
      <ellipse className="scene__floor-glow" cx="800" cy="152" rx="170" ry="92" fill={theme.glow} opacity=".2" />
      <path d={LAMPS} fill={theme.glow} opacity=".62" />
      <path d="M800 64V300" stroke={theme.rim} strokeWidth="2.5" opacity=".12" fill="none" />

      {/* 尽头墙与亮窗：窗内远景剪影 + 窗棂 + 窗台 */}
      <rect x={END.x0} y={END.top} width={END.x1 - END.x0} height={END.bottom - END.top} fill={theme.near} />
      <rect x={END.x0 + 4} y={END.top + 4} width={END.x1 - END.x0 - 8} height={END.bottom - END.top - 8} fill={theme.glow} opacity=".16" />
      <rect x="766" y="318" width="68" height="114" fill={theme.glass} />
      <path d="M770 432V406H786V388H798V410H812V392H830V432Z" fill={theme.glassDeep} opacity=".55" />
      <path d="M800 318V432M766 375H834" stroke={theme.mid} strokeWidth="5" fill="none" />
      <path d="M760 432H840V438H760Z" fill={theme.mid} />
      <path d="M800 438L750 470H850Z" fill={theme.glow} opacity=".18" />
      <path
        d={`M${VP.x} ${END.bottom}L${VP.x - 56} ${END.bottom + 108}H${VP.x + 56}Z`}
        fill={theme.glow}
        opacity=".13"
      />
    </g>
  )
}
