import { shade } from '../palette'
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

/** 近一层的中景屋顶剪影，比远景矮、颜色更沉，叠出城市纵深。 */
const MID_ROOFS =
  'M104 664V606H176V630H236V592H310V618H380V640H470V608H560V632H650V600H740V624H820V642H910V612H1000V634H1090V604H1180V628H1270V596H1340V620H1420V644H1496V664Z'

/** 远处楼里零星亮着的窗（单个 path，多个小方块与细长窗）。 */
const LIT_WINDOWS =
  'M156 600h6v8h-6zM170 616h6v8h-6zM240 572h6v8h-6zM254 590h6v8h-6zM336 556h6v8h-6zM350 574h6v8h-6zM456 540h6v8h-6zM470 560h6v8h-6zM600 588h6v8h-6zM760 560h6v8h-6zM774 578h6v8h-6zM964 588h6v8h-6zM1090 560h6v8h-6zM1104 578h6v8h-6zM1310 574h6v8h-6zM520 532h3v14h-3zM936 556h3v16h-3zM1236 552h3v12h-3z'
const DIM_WINDOWS =
  'M190 580h4v6h-4zM300 538h4v6h-4zM398 560h4v6h-4zM560 548h4v6h-4zM708 574h4v6h-4zM850 536h4v6h-4zM1020 548h4v6h-4zM1180 540h4v6h-4zM1390 568h4v6h-4z'

/** 天台：双层城市线、亮窗、水塔、天线；女儿墙、楼梯间出口与地面反光。 */
export function RooftopPreset({ theme }: PresetProps) {
  const roof = shade(theme.mid, -0.12)
  const tower = shade(theme.mid, -0.04)
  return (
    <g data-preset="rooftop">
      {/* 远景：水塔与天线 */}
      <g fill={tower}>
        <rect x="262" y="330" width="76" height="66" rx="2" />
        <path d="M250 330L300 290L350 330Z" />
        <path d="M262 346H338M262 364H338" stroke={theme.ink} strokeWidth="2" opacity=".24" />
        <path d="M262 330H338" stroke={theme.rim} strokeWidth="2" opacity=".28" />
      </g>
      <path d="M270 396L260 640M330 396L340 640M300 396V640" stroke={theme.mid} strokeWidth="5" fill="none" />
      <path d="M266 470H334M262 548H338" stroke={theme.mid} strokeWidth="3.5" fill="none" />
      <path
        d="M1400 640V300M1378 344H1422M1384 382H1416M1390 418H1410M1372 320L1428 302"
        stroke={theme.mid}
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="1400" cy="298" r="4" fill={theme.glow} opacity=".8" />

      {/* 远景：城市天际线、亮窗与近层屋顶 */}
      <path d={SKYLINE} fill={theme.far} stroke={theme.rim} strokeWidth="2" strokeOpacity=".18" />
      <path d={LIT_WINDOWS} fill={theme.rim} opacity=".6" />
      <path d={DIM_WINDOWS} fill={theme.rim} opacity=".22" />
      <path d={MID_ROOFS} fill={theme.ink} opacity=".52" />
      <path d="M104 664H1496V618H1470V644H1290V616H1100V640H900V620H700V642H500V614H300V638H104Z" fill={theme.ink} opacity=".14" />

      {/* 中景：女儿墙（压顶石 + 受光面 + 落影） */}
      <rect x="104" y="606" width="1392" height="58" fill={theme.mid} />
      <rect x="104" y="598" width="1392" height="14" fill={theme.near} />
      <rect x="104" y="598" width="1392" height="3" fill={theme.rim} opacity=".38" />
      <rect x="104" y="612" width="1392" height="6" fill={theme.ink} opacity=".24" />
      <path d="M320 612V664M560 612V664M800 612V664M1040 612V664M1280 612V664" stroke={theme.ink} strokeWidth="2" opacity=".16" />
      <path d="M104 652H1496" stroke={theme.rim} strokeWidth="1.5" opacity=".18" fill="none" />

      {/* 近景：右侧屋顶出口小间与门灯 */}
      <rect x="1330" y="452" width="166" height="212" fill={roof} />
      <rect x="1314" y="438" width="182" height="18" fill={theme.near} />
      <rect x="1314" y="438" width="182" height="4" fill={theme.rim} opacity=".34" />
      <rect x="1362" y="476" width="78" height="188" fill={theme.far} />
      <rect x="1362" y="476" width="78" height="6" fill={theme.ink} opacity=".4" />
      <path d="M1401 476V664" stroke={theme.ink} strokeWidth="2" opacity=".3" />
      <circle cx="1428" cy="572" r="4.5" fill={theme.rim} opacity=".8" />
      <ellipse className="scene__floor-glow" cx="1360" cy="470" rx="40" ry="16" fill={theme.glow} opacity=".28" />
      <path d="M1352 446H1368V454H1352Z" fill={theme.glow} opacity=".9" />

      {/* 地面：压边、排水线与月光反光 */}
      <rect x="104" y="660" width="1392" height="5" fill={theme.rim} opacity=".22" />
      <path d="M160 760H420M980 742H1280M300 820H620M820 800H1080" stroke={theme.rim} strokeWidth="2" opacity=".1" fill="none" strokeLinecap="round" />
    </g>
  )
}
