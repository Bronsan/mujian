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
      <rect x={x - 8} y={y - 8} width={w + 16} height={h + 16} fill={shade(theme.mid, -0.24)} />
      <rect x={x} y={y} width={w} height={h} fill={theme.mid} />
      <rect x={x + 10} y={y + 10} width={w - 20} height={h - 20} fill={theme.glass} opacity=".9" />
      <rect x={x + 10} y={y + 10} width={w - 20} height={(h - 20) * 0.36} fill={theme.glassDeep} opacity=".3" />
      <path
        d={`M${midX} ${y + 10}V${y + h - 10}M${x + 10} ${y + third}H${x + w - 10}M${x + 10} ${y + third * 2}H${x + w - 10}`}
        stroke={theme.mid}
        strokeWidth="5"
        fill="none"
      />
      <path d={`M${x + 10} ${y + 10}H${x + w - 10}`} stroke={theme.rim} strokeWidth="2" opacity=".4" />
      <rect x={x - 12} y={y + h + 4} width={w + 24} height={9} fill={theme.near} opacity=".9" />
      <rect x={x - 12} y={y + h + 4} width={w + 24} height={2} fill={theme.rim} opacity=".28" />
    </g>
  )
}

/** 教室：高窗与光束、黑板（粉笔板书与板擦痕）、墙裙与讲台投影。 */
export function ClassroomPreset({ theme }: PresetProps) {
  const board = shade(theme.far, -0.14)
  const boardFrame = shade(theme.mid, -0.18)
  return (
    <g data-preset="classroom">
      {/* 墙、墙裙与腰线 */}
      <rect x="104" y="64" width="1392" height="600" fill={theme.near} />
      <rect x="104" y="524" width="1392" height="140" fill={theme.mid} opacity=".62" />
      <path d="M104 524H1496" stroke={theme.rim} strokeWidth="3" opacity=".32" fill="none" />
      <path d="M104 534H1496" stroke={theme.rim} strokeWidth="1.2" opacity=".14" fill="none" />
      <rect x="104" y="64" width="1392" height="96" fill={theme.far} opacity=".22" />

      {/* 两扇高窗与窗光 */}
      <PaperWindow theme={theme} x={148} y={78} w={228} h={98} />
      <PaperWindow theme={theme} x={1224} y={78} w={228} h={98} />
      <path d="M168 196H356L620 664H330Z" fill={theme.glow} opacity=".08" />
      <path d="M1432 196H1244L980 664H1270Z" fill={theme.glow} opacity=".08" />
      <ellipse className="scene__floor-glow" cx="480" cy="672" rx="190" ry="36" fill={theme.glow} opacity=".13" />
      <ellipse className="scene__floor-glow" cx="1120" cy="672" rx="190" ry="36" fill={theme.glow} opacity=".11" />

      {/* 黑板：外框、板面、粉笔槽与板书 */}
      <rect x="598" y="174" width="404" height="272" rx="3" fill={boardFrame} />
      <rect x="608" y="184" width="384" height="252" rx="2" fill={theme.mid} />
      <rect x="620" y="196" width="360" height="228" fill={board} />
      <rect x="620" y="196" width="360" height="10" fill={theme.ink} opacity=".22" />
      <path
        d="M652 244h170M652 282h128M652 320h200M652 354h110M652 386h150"
        stroke={theme.rim}
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity=".32"
        fill="none"
      />
      <path d="M872 240v44M862 262h20M870 258a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M846 306h58v30h-58z" stroke={theme.rim} strokeWidth="2.4" opacity=".22" fill="none" />
      <path d="M880 220q34 24 0 52M892 220q42 26 0 54" stroke={theme.propAccent} strokeWidth="2" opacity=".28" fill="none" />
      <rect x="620" y="424" width="360" height="8" fill={theme.near} opacity=".9" />
      <rect x="648" y="418" width="22" height="7" rx="2" fill={theme.propFill} opacity=".7" />
      <rect x="680" y="419" width="10" height="5" rx="1" fill={theme.propAccent} opacity=".7" />
      <path d="M624 452H976" stroke={theme.ink} strokeWidth="1.5" opacity=".2" fill="none" />

      {/* 讲台与地面压边 */}
      <path d="M104 664H1496" stroke={theme.rim} strokeWidth="2" opacity=".2" fill="none" />
      <path d="M760 664V620Q800 602 840 620V664Z" fill={theme.mid} opacity=".55" />
    </g>
  )
}
