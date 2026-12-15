import { shade } from '../palette'
import type { PresetProps } from './types'

interface WindowSpec {
  x: number
  y: number
  w: number
  h: number
}

function PaperWindow({ theme, x, y, w, h }: { theme: PresetProps['theme'] } & WindowSpec) {
  const midX = x + w / 2
  const third = h / 3
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={theme.mid} />
      <rect x={x + 12} y={y + 12} width={w - 24} height={h - 24} fill={theme.glass} opacity=".9" />
      <path
        d={`M${midX} ${y + 12}V${y + h - 12}M${x + 12} ${y + third}H${x + w - 12}M${x + 12} ${y + third * 2}H${x + w - 12}`}
        stroke={theme.mid}
        strokeWidth="6"
        fill="none"
      />
      <rect x={x - 8} y={y + h} width={w + 16} height={10} fill={theme.near} opacity=".85" />
    </g>
  )
}

/** 教室：高窗、黑板（粉笔痕）、墙裙与两束窗光。窗与黑板让开墙面道具槽位（四角与内侧）。 */
export function ClassroomPreset({ theme }: PresetProps) {
  const board = shade(theme.far, -0.12)
  return (
    <g data-preset="classroom">
      {/* 墙与墙裙 */}
      <rect x="104" y="64" width="1392" height="600" fill={theme.near} />
      <rect x="104" y="524" width="1392" height="140" fill={theme.mid} opacity=".6" />
      <path d="M104 524H1496" stroke={theme.rim} strokeWidth="3" opacity=".35" fill="none" />

      {/* 两扇高窗（位于墙面道具槽位上方）与窗光 */}
      <PaperWindow theme={theme} x={148} y={78} w={228} h={98} />
      <PaperWindow theme={theme} x={1224} y={78} w={228} h={98} />
      <path d="M168 184H356L600 664H300Z" fill={theme.glow} opacity=".07" />
      <path d="M1432 184H1244L1000 664H1300Z" fill={theme.glow} opacity=".07" />

      {/* 黑板 */}
      <rect x="608" y="184" width="384" height="252" rx="2" fill={theme.mid} />
      <rect x="622" y="198" width="356" height="224" fill={board} />
      <path
        d="M652 244h170M652 282h128M652 320h200M652 354h110"
        stroke={theme.rim}
        strokeWidth="4"
        strokeLinecap="round"
        opacity=".32"
        fill="none"
      />
      <rect x="622" y="422" width="356" height="9" fill={theme.near} opacity=".85" />
    </g>
  )
}
