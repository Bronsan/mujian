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
      const h = 34 + ((k * 11 + row * 5 + index) % 18)
      out.push({ x, y: baseY - h, w, h, tone: (k + row * 3 + index) % 4 })
      x += w + 2
      k += 1
    }
  }
  return out
}

/** 图书馆：高书架、梯子、长桌与绿罩灯。 */
export function LibraryPreset({ theme }: PresetProps) {
  const wood = shade(theme.mid, -0.2)
  const spineColors = [theme.propFill, theme.propShade, theme.near, theme.rim]
  return (
    <g data-preset="library">
      {/* 后墙拱窗（远景） */}
      <rect x="104" y="64" width="1392" height="600" fill={theme.far} opacity=".38" />
      <path
        d="M716 420V250Q716 196 760 196Q804 196 804 250V420ZM840 420V250Q840 196 884 196Q928 196 928 250V420Z"
        fill={theme.glass}
        opacity=".35"
      />

      {/* 高书架：书脊按色调合并成 4 条 path，节点数保持精简 */}
      {SHELVES.map((shelf, index) => {
        const bottom = BOARD_BOTTOM
        const rows = Math.floor((bottom - shelf.top) / BOARD_GAP)
        const boards = Array.from({ length: rows }, (_, r) => shelf.top + (r + 1) * BOARD_GAP)
        const spines = spinesFor(shelf, index)
        return (
          <g key={index}>
            <rect x={shelf.x} y={shelf.top} width={shelf.width} height={bottom - shelf.top} fill={wood} />
            <rect x={shelf.x - 6} y={shelf.top - 12} width={shelf.width + 12} height={16} fill={theme.near} />
            {spineColors.map((color, tone) => {
              const d = spines
                .filter((sp) => sp.tone === tone)
                .map((sp) => `M${sp.x} ${sp.y}h${sp.w}v${sp.h}h${-sp.w}Z`)
                .join('')
              return d ? <path key={`sp${tone}`} d={d} fill={color} opacity=".85" /> : null
            })}
            {boards.map((y, r) => (
              <rect key={`b${r}`} x={shelf.x} y={y - 6} width={shelf.width} height={6} fill={theme.near} opacity=".9" />
            ))}
            <rect x={shelf.x} y={shelf.top} width={4} height={bottom - shelf.top} fill={theme.ink} opacity=".22" />
          </g>
        )
      })}

      {/* 梯子（左前方斜靠在左书架上） */}
      <path d="M244 664L336 190M296 664L388 190" stroke={theme.near} strokeWidth="8" fill="none" strokeLinecap="round" />
      <path
        d="M258 600H338M268 540H348M278 480H358M288 420H368M298 360H378M308 300H388M318 240H398"
        stroke={theme.near}
        strokeWidth="5"
        fill="none"
      />

      {/* 长桌 */}
      <rect x="560" y="586" width="480" height="18" rx="2" fill={theme.near} />
      <rect x="560" y="604" width="480" height="6" fill={theme.ink} opacity=".2" />
      <path d="M588 610V664M1012 610V664" stroke={wood} strokeWidth="10" fill="none" />
      <rect x="560" y="586" width="480" height="3" fill={theme.rim} opacity=".3" />

      {/* 绿罩灯 ×2 */}
      {[676, 924].map((cx, i) => (
        <g key={i}>
          <rect x={cx - 5} y="548" width="10" height="38" fill={wood} />
          <rect x={cx - 22} y="582" width="44" height="6" rx="2" fill={wood} />
          <path d={`M${cx - 14} 520H${cx + 14}L${cx + 34} 550H${cx - 34}Z`} fill={theme.mid} />
          <path d={`M${cx - 14} 520H${cx + 14}L${cx + 20} 528H${cx - 20}Z`} fill={theme.rim} opacity=".45" />
          <ellipse cx={cx} cy="596" rx="58" ry="12" fill={theme.glow} opacity=".22" />
        </g>
      ))}
    </g>
  )
}
