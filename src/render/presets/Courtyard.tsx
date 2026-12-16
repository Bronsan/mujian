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

/** 窗框横档与竖梃：整面楼合并为一条 path。 */
function windowBars(): string {
  let d = ''
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 19; c += 1) {
      const x = 140 + c * 70
      const y = 244 + r * 98
      d += `M${x + 18} ${y}v46M${x} ${y + 23}h36`
    }
  }
  return d
}

const WINDOWS = windowPath(false)
const WINDOWS_LIT = windowPath(true)
const WINDOW_BARS = windowBars()

/** 顶部树冠：两排错落的圆，合并为两条 path。 */
const CANOPY: ReadonlyArray<readonly [number, number, number]> = [
  [150, 112, 74], [286, 96, 82], [428, 118, 70], [556, 92, 80], [702, 114, 72],
  [840, 90, 80], [984, 116, 70], [1122, 94, 82], [1262, 116, 72], [1404, 98, 80], [1500, 126, 62],
]
const CANOPY_LOW: ReadonlyArray<readonly [number, number, number]> = [
  [214, 132, 58], [492, 128, 56], [770, 132, 58], [1052, 128, 56], [1332, 132, 58],
  [132, 136, 44], [1440, 136, 42],
]

function circlesPath(list: ReadonlyArray<readonly [number, number, number]>): string {
  return list
    .map(([cx, cy, r]) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-(r * 2)} 0Z`)
    .join('')
}

const CANOPY_PATH = circlesPath(CANOPY)
const CANOPY_LOW_PATH = circlesPath(CANOPY_LOW)

/** 庭院：远景教学楼（窗格 / 窗框 / 门廊）、顶部树冠与树干、中景长椅与路灯、雨棚与中央小路。 */
export function CourtyardPreset({ theme }: PresetProps) {
  const wall = shade(theme.mid, -0.1)
  return (
    <g data-preset="courtyard">
      {/* 远景：教学楼、檐口、窗 */}
      <rect x="104" y="196" width="1392" height="468" fill={theme.far} />
      <rect x="104" y="186" width="1392" height="16" fill={theme.mid} />
      <rect x="104" y="186" width="1392" height="3" fill={theme.rim} opacity=".28" />
      <rect x="104" y="430" width="1392" height="6" fill={theme.ink} opacity=".18" />
      <path d={WINDOWS} fill={theme.glass} opacity=".56" />
      <path d={WINDOWS_LIT} fill={theme.glow} opacity=".62" />
      <path d={WINDOW_BARS} stroke={theme.ink} strokeWidth="1.6" opacity=".2" fill="none" />
      <path d="M104 554H1496" stroke={theme.rim} strokeWidth="1.5" opacity=".12" fill="none" />

      {/* 门廊：挑檐、立柱、台阶、匾额与两侧公告栏 */}
      <rect x="720" y="500" width="160" height="164" fill={theme.mid} opacity=".9" />
      <path d="M704 500H896L912 520H688Z" fill={theme.near} />
      <path d="M704 500H896L902 508H698Z" fill={theme.rim} opacity=".26" />
      <rect x="728" y="520" width="12" height="144" fill={theme.near} />
      <rect x="860" y="520" width="12" height="144" fill={theme.near} />
      <rect x="752" y="536" width="96" height="32" fill={theme.far} />
      <path d="M764 552H836" stroke={theme.rim} strokeWidth="3" opacity=".36" fill="none" />
      <rect x="752" y="600" width="96" height="64" fill={theme.far} />
      <path d="M800 600V664" stroke={theme.ink} strokeWidth="2" opacity=".24" />
      <rect x="688" y="648" width="224" height="16" fill={theme.near} opacity=".5" />

      {/* 顶部树冠（中景）与树干 */}
      <path d="M150 664V300M286 664V282M428 664V312M556 664V290M702 664V310M840 664V284M984 664V312M1122 664V288M1262 664V310M1404 664V296" stroke={theme.ink} strokeWidth="12" opacity=".28" strokeLinecap="round" />
      <path d={CANOPY_PATH} fill={theme.mid} />
      <path d={CANOPY_LOW_PATH} fill={shade(theme.mid, -0.26)} opacity=".82" />
      <path d="M136 88Q286 54 430 84M700 76Q840 46 980 80M1120 78Q1262 52 1410 82" stroke={theme.rim} strokeWidth="3" opacity=".13" fill="none" />

      {/* 地面：中央小路（透视砖缝）与路沿 */}
      <path d="M690 664H910L1120 900H480Z" fill={theme.floor} />
      <path d="M480 900L690 664M1120 900L910 664" stroke={theme.rim} strokeWidth="3" opacity=".25" fill="none" />
      <path d="M662 700H938M634 740H966M604 786H996M568 840H1032" stroke={theme.rim} strokeWidth="1.6" opacity=".14" fill="none" />
      <rect x="104" y="652" width="1392" height="12" fill={theme.near} opacity=".5" />
      <rect x="104" y="652" width="1392" height="2" fill={theme.rim} opacity=".2" />

      {/* 中景：雨棚（右上） */}
      <path d="M1186 300H1344L1374 332H1156Z" fill={theme.near} />
      <path d="M1186 300H1344L1350 308H1180Z" fill={theme.rim} opacity=".26" />
      <path d="M1186 300L1156 332M1344 300L1374 332" stroke={theme.rim} strokeWidth="3" opacity=".3" fill="none" />
      <rect x="1174" y="332" width="8" height="98" fill={theme.mid} />
      <rect x="1346" y="332" width="8" height="98" fill={theme.mid} />

      {/* 中景：路灯（左） */}
      <path d="M176 640V256Q176 228 204 228H250" stroke={wall} strokeWidth="8" fill="none" strokeLinecap="round" />
      <path d="M236 228H268L280 256H224Z" fill={theme.near} />
      <path d="M236 228H268L272 238H232Z" fill={theme.rim} opacity=".22" />
      <ellipse className="scene__floor-glow" cx="252" cy="270" rx="86" ry="58" fill={theme.glow} opacity=".28" />
      <circle cx="252" cy="262" r="5" fill={theme.glow} opacity=".92" />

      {/* 中景：长椅（右） */}
      <rect x="1010" y="560" width="230" height="18" rx="3" fill={theme.near} />
      <rect x="1010" y="590" width="230" height="14" rx="3" fill={theme.near} />
      <rect x="1010" y="560" width="230" height="4" rx="2" fill={theme.rim} opacity=".28" />
      <path d="M1026 578V640M1224 578V640M1026 612H1224" stroke={theme.mid} strokeWidth="6" fill="none" />
      <path d="M1034 560H1216" stroke={theme.rim} strokeWidth="2" opacity=".3" fill="none" />
      <ellipse cx="1125" cy="646" rx="130" ry="11" fill={theme.ink} opacity=".2" />
    </g>
  )
}
