import { shade } from '../palette'
import type { PresetProps } from './types'

interface ShelfSpec {
  x: number
  width: number
  top: number
}

/** 书架：左墙、右墙各一排，中间两列窄架（避开墙面道具槽）。 */
const SHELVES: readonly ShelfSpec[] = [
  { x: 104, width: 112, top: 132 },
  { x: 610, width: 92, top: 160 },
  { x: 900, width: 92, top: 160 },
  { x: 1384, width: 112, top: 132 },
]

const BOARD_GAP = 74
const BOARD_BOTTOM = 664

/** 每层书架上的书脊：宽窄、高低、颜色位置都由确定性公式算出。 */
function spinesFor(shelf: ShelfSpec, index: number): Array<{ x: number; y: number; w: number; h: number; tone: number }> {
  const out: Array<{ x: number; y: number; w: number; h: number; tone: number }> = []
  const rows = Math.floor((BOARD_BOTTOM - shelf.top) / BOARD_GAP)
  for (let row = 0; row < rows; row += 1) {
    const baseY = shelf.top + (row + 1) * BOARD_GAP - 12
    let x = shelf.x + 8
    let k = 0
    while (x + 10 < shelf.x + shelf.width - 6) {
      const w = 6 + ((k * 5 + index * 3 + row * 7) % 6)
      const h = 32 + ((k * 11 + row * 5 + index) % 22)
      out.push({ x, y: baseY - h, w, h, tone: (k + row * 3 + index) % 4 })
      x += w + 2
      k += 1
    }
  }
  return out
}

const ALL_SPINES = SHELVES.flatMap((shelf, index) => spinesFor(shelf, index))

/** 四排书架的隔板、顶檐合并为两条 path，省下的节点留给灯光与窗。 */
const SHELF_BOARDS = SHELVES.map((shelf) => {
  const rows = Math.floor((BOARD_BOTTOM - shelf.top) / BOARD_GAP)
  let d = ''
  for (let r = 0; r < rows; r += 1) {
    const y = shelf.top + (r + 1) * BOARD_GAP
    d += `M${shelf.x} ${y - 6}h${shelf.width}v6h${-shelf.width}z`
  }
  return d
}).join('')

const SHELF_CORNICES = SHELVES.map(
  (shelf) => `M${shelf.x - 6} ${shelf.top - 12}h${shelf.width + 12}v16h${-(shelf.width + 12)}z`,
).join('')

/** 图书馆：拱窗、四排高书架、吊灯、长桌、梯子与地面光斑。 */
export function LibraryPreset({ theme }: PresetProps) {
  const wood = shade(theme.mid, -0.24)
  const woodLight = shade(theme.mid, 0.08)
  const spineColors = [theme.propFill, theme.propShade, theme.near, theme.rim]
  return (
    <g data-preset="library">
      {/* 后墙与中央拱窗（远景） */}
      <rect x="104" y="64" width="1392" height="600" fill={theme.far} opacity=".52" />
      <path d="M104 64H1496M104 236H1496" stroke={theme.rim} strokeWidth="2" opacity=".1" fill="none" />
      <path
        d="M700 430V262Q700 196 752 196Q804 196 804 262V430ZM796 430V262Q796 196 848 196Q900 196 900 262V430Z"
        fill={theme.mid}
      />
      <path
        d="M712 430V262Q712 208 752 208Q792 208 792 262V430ZM808 430V262Q808 208 848 208Q888 208 888 262V430Z"
        fill={theme.glass}
        opacity=".42"
      />
      <path
        d="M752 208V430M848 208V430M712 268H792M712 340H792M808 268H888M808 340H888"
        stroke={theme.mid}
        strokeWidth="4"
        fill="none"
      />
      <path d="M694 430H906V444H694Z" fill={theme.near} opacity=".85" />
      <path d="M752 444L640 664H960L848 444Z" fill={theme.glow} opacity=".08" />

      {/* 高书架：木框 + 书脊（按色调合并为 4 条 path）+ 隔板 + 顶檐 */}
      {SHELVES.map((shelf, index) => (
        <g key={index}>
          <rect x={shelf.x} y={shelf.top} width={shelf.width} height={BOARD_BOTTOM - shelf.top} fill={wood} />
          <rect x={shelf.x} y={shelf.top} width="7" height={BOARD_BOTTOM - shelf.top} fill={theme.ink} opacity=".24" />
        </g>
      ))}
      {spineColors.map((color, tone) => {
        const d = ALL_SPINES.filter((sp) => sp.tone === tone)
          .map((sp) => `M${sp.x} ${sp.y}h${sp.w}v${sp.h}h${-sp.w}z`)
          .join('')
        return d ? <path key={`sp${tone}`} d={d} fill={color} opacity=".88" /> : null
      })}
      <path d={SHELF_BOARDS} fill={theme.near} opacity=".92" />
      <path d={SHELF_CORNICES} fill={woodLight} />
      <path d="M104 116H222M1384 116H1502M606 144H706M896 144H996" stroke={theme.rim} strokeWidth="2" opacity=".24" fill="none" />

      {/* 梯子（左前方斜靠在左书架上）与投影 */}
      <path d="M250 664L344 196M302 664L396 196" stroke={theme.near} strokeWidth="7" fill="none" strokeLinecap="round" />
      <path
        d="M262 600H342M272 540H352M282 480H362M292 420H372M302 360H382M312 300H392M322 240H402"
        stroke={theme.near}
        strokeWidth="4"
        fill="none"
        opacity=".9"
      />
      <path d="M250 664L344 196" stroke={theme.rim} strokeWidth="1.5" opacity=".35" fill="none" />

      {/* 长桌与桌面反光 */}
      <rect x="560" y="586" width="480" height="18" rx="2" fill={theme.near} />
      <rect x="560" y="586" width="480" height="4" fill={theme.rim} opacity=".42" />
      <rect x="560" y="604" width="480" height="6" fill={theme.ink} opacity=".22" />
      <path d="M588 610V664M1012 610V664" stroke={wood} strokeWidth="10" fill="none" />
      <path d="M572 612L560 660H700L706 612Z" fill={theme.ink} opacity=".14" />

      {/* 两盏垂吊绿灯：灯罩 + 灯泡 + 光晕 */}
      {[700, 900].map((cx, i) => (
        <g key={i}>
          <path d={`M${cx} 120V504`} stroke={theme.ink} strokeWidth="3" fill="none" opacity=".65" />
          <path d={`M${cx - 30} 544Q${cx - 26} 504 ${cx} 500Q${cx + 26} 504 ${cx + 30} 544Z`} fill={theme.mid} />
          <path d={`M${cx - 26} 544Q${cx - 22} 512 ${cx} 508`} stroke={theme.rim} strokeWidth="2" opacity=".45" fill="none" />
          <ellipse className="scene__floor-glow" cx={cx} cy="560" rx="76" ry="44" fill={theme.glow} opacity=".26" />
          <ellipse cx={cx} cy="548" rx="19" ry="6" fill={theme.glow} opacity=".9" />
        </g>
      ))}

      {/* 地面光池与暗角压边 */}
      <ellipse className="scene__floor-glow" cx="800" cy="650" rx="360" ry="44" fill={theme.glow} opacity=".14" />
      <rect x="104" y="646" width="1392" height="18" fill={theme.ink} opacity=".18" />
    </g>
  )
}
