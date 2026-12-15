import { shade } from '../palette'
import type { PresetProps } from './types'

/** 教学楼窗格：3 排 × 19 列，整组用一条 path。 */
function windowPath(lit: boolean): string {
  let d = ''
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 19; c += 1) {
      const on = (r * 19 + c * 7) % 11 === 3
      if (on !== lit) continue
      const x = 140 + c * 70
      const y = 244 + r * 98
      d += `M${x} ${y}h36v46h-36z`
    }
  }
  return d
}

const WINDOWS = windowPath(false)
const WINDOWS_LIT = windowPath(true)

/** 顶部树冠：两排错落的圆，压在教学楼檐口上。 */
const CANOPY: ReadonlyArray<readonly [number, number, number]> = [
  [150, 112, 74], [286, 96, 82], [428, 118, 70], [556, 92, 80], [702, 114, 72],
  [840, 90, 80], [984, 116, 70], [1122, 94, 82], [1262, 116, 72], [1404, 98, 80], [1500, 126, 62],
]
const CANOPY_LOW: ReadonlyArray<readonly [number, number, number]> = [
  [214, 132, 58], [492, 128, 56], [770, 132, 58], [1052, 128, 56], [1332, 132, 58],
]

/** 庭院：远景教学楼与窗格、顶部树冠、中景长椅与路灯、雨棚与中央小路。 */
export function CourtyardPreset({ theme }: PresetProps) {
  const wall = shade(theme.mid, -0.12)
  return (
    <g data-preset="courtyard">
      {/* 远景：教学楼 */}
      <rect x="104" y="196" width="1392" height="468" fill={theme.far} />
      <rect x="104" y="186" width="1392" height="16" fill={theme.mid} />
      <rect x="104" y="430" width="1392" height="6" fill={theme.ink} opacity=".16" />
      <path d={WINDOWS} fill={theme.glass} opacity=".6" />
      <path d={WINDOWS_LIT} fill={theme.glow} opacity=".6" />

      {/* 顶部树冠（中景） */}
      <g fill={theme.mid}>
        {CANOPY.map(([cx, cy, r], i) => (
          <circle key={`a${i}`} cx={cx} cy={cy} r={r} />
        ))}
      </g>
      <g fill={shade(theme.mid, -0.24)} opacity=".8">
        {CANOPY_LOW.map(([cx, cy, r], i) => (
          <circle key={`b${i}`} cx={cx} cy={cy} r={r} />
        ))}
      </g>

      {/* 地面：中央小路 */}
      <path d="M690 664H910L1120 900H480Z" fill={theme.floor} />
      <path d="M480 900L690 664M1120 900L910 664" stroke={theme.rim} strokeWidth="3" opacity=".25" fill="none" />
      <rect x="104" y="652" width="1392" height="12" fill={theme.near} opacity=".5" />

      {/* 中景：雨棚（右上） */}
      <path d="M1186 300H1344L1374 332H1156Z" fill={theme.near} />
      <path d="M1186 300L1156 332M1344 300L1374 332" stroke={theme.rim} strokeWidth="3" opacity=".3" fill="none" />

      {/* 中景：路灯（左） */}
      <path d="M176 640V256Q176 228 204 228H250" stroke={wall} strokeWidth="8" fill="none" strokeLinecap="round" />
      <path d="M236 228H268L280 256H224Z" fill={theme.near} />
      <circle cx="252" cy="266" r="34" fill={theme.glow} opacity=".24" />

      {/* 中景：长椅（右） */}
      <rect x="1010" y="560" width="230" height="18" rx="3" fill={theme.near} />
      <rect x="1010" y="590" width="230" height="14" rx="3" fill={theme.near} />
      <path d="M1026 578V640M1224 578V640M1026 612H1224" stroke={theme.mid} strokeWidth="6" fill="none" />
      <path d="M1034 560H1216" stroke={theme.rim} strokeWidth="2" opacity=".3" fill="none" />
    </g>
  )
}
