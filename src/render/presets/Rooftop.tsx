import type { PresetProps } from './types'

/** 远景城市天际线的建筑序列：[宽, 高]，高度错落由 40 到 120。 */
const BUILDINGS: ReadonlyArray<readonly [number, number]> = [
  [46, 78], [30, 42], [58, 104], [26, 60], [70, 36], [38, 88], [52, 120], [34, 54],
  [64, 70], [28, 96], [48, 44], [72, 110], [36, 62], [56, 84], [40, 50], [66, 98],
  [30, 72], [58, 58], [44, 102], [60, 64], [34, 48], [70, 82], [42, 66], [58, 40],
  [60, 92], [34, 74], [52, 112], [46, 60], [66, 46], [50, 86],
]

function skylinePath(xStart: number, baseY: number): string {
  let d = `M${xStart} ${baseY}`
  let x = xStart
  for (const [w, h] of BUILDINGS) {
    d += `V${baseY - h}H${x + w}`
    x += w
  }
  d += `L${x} ${baseY}H${xStart}Z`
  return d
}

const SKYLINE = skylinePath(104, 664)

/** 远处楼里零星亮着的窗（单个 path，多个小方块）。 */
const LIT_WINDOWS =
  'M156 600h6v8h-6zM170 616h6v8h-6zM240 572h6v8h-6zM254 590h6v8h-6zM336 556h6v8h-6zM350 574h6v8h-6zM456 540h6v8h-6zM470 560h6v8h-6zM600 588h6v8h-6zM760 560h6v8h-6zM774 578h6v8h-6zM964 588h6v8h-6zM1090 560h6v8h-6zM1104 578h6v8h-6zM1310 574h6v8h-6z'

/** 天台：城市线、水塔、天线；近景女儿墙与楼梯间出口。 */
export function RooftopPreset({ theme }: PresetProps) {
  return (
    <g data-preset="rooftop">
      {/* 远景：水塔与天线（被天际线挡住底部） */}
      <g fill={theme.mid}>
        <rect x="262" y="330" width="76" height="66" rx="2" />
        <path d="M252 330L300 294L348 330Z" />
      </g>
      <path d="M270 396L260 640M330 396L340 640M300 396V640" stroke={theme.mid} strokeWidth="6" fill="none" />
      <path d="M266 470H334M262 548H338" stroke={theme.mid} strokeWidth="4" fill="none" />
      <path
        d="M1400 640V300M1378 344H1422M1384 382H1416M1390 418H1410"
        stroke={theme.mid}
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
      />

      {/* 远景：城市天际线与灯窗 */}
      <path d={SKYLINE} fill={theme.far} stroke={theme.rim} strokeWidth="2" strokeOpacity=".2" />
      <path d={LIT_WINDOWS} fill={theme.rim} opacity=".55" />

      {/* 中景：女儿墙 */}
      <rect x="104" y="606" width="1392" height="58" fill={theme.mid} />
      <rect x="104" y="598" width="1392" height="14" fill={theme.near} />
      <rect x="104" y="612" width="1392" height="6" fill={theme.ink} opacity=".22" />

      {/* 近景：右侧屋顶出口小间 */}
      <rect x="1330" y="452" width="166" height="212" fill={theme.mid} />
      <rect x="1314" y="438" width="182" height="18" fill={theme.near} />
      <rect x="1362" y="476" width="78" height="188" fill={theme.far} />
      <circle cx="1428" cy="572" r="5" fill={theme.rim} opacity=".7" />
      <rect x="104" y="660" width="1392" height="5" fill={theme.rim} opacity=".2" />
    </g>
  )
}
