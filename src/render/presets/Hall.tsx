import { shade } from '../palette'
import type { PresetProps } from './types'

/** 古厅堂 / 杏坛：木柱横梁、直棂窗、宫灯、案几与竹简的纸片剪影。 */
export function HallPreset({ theme }: PresetProps) {
  const wood = shade(theme.mid, -0.22)
  const woodLight = shade(theme.near, -0.04)
  const lattice = theme.far
  return (
    <g data-preset="hall">
      {/* 后墙与墙裙 */}
      <rect x="104" y="64" width="1392" height="600" fill={theme.far} opacity=".46" />
      <rect x="104" y="500" width="1392" height="164" fill={theme.mid} opacity=".62" />
      <path d="M104 500H1496M104 486H1496" stroke={theme.rim} strokeWidth="2" opacity=".18" fill="none" />

      {/* 横梁与斗拱 */}
      <rect x="104" y="96" width="1392" height="38" fill={wood} />
      <rect x="104" y="96" width="1392" height="6" fill={theme.rim} opacity=".26" />
      <path d="M180 134V166M340 134V166M500 134V166M660 134V166M940 134V166M1100 134V166M1260 134V166M1420 134V166" stroke={wood} strokeWidth="10" fill="none" />
      <rect x="104" y="162" width="1392" height="14" fill={theme.mid} opacity=".9" />

      {/* 四根朱柱与柱础 */}
      <rect x="184" y="176" width="26" height="488" fill={wood} />
      <rect x="1390" y="176" width="26" height="488" fill={wood} />
      <rect x="540" y="176" width="18" height="488" fill={wood} opacity=".78" />
      <rect x="1042" y="176" width="18" height="488" fill={wood} opacity=".78" />
      <path d="M184 176V664M1390 176V664" stroke={theme.rim} strokeWidth="2" opacity=".16" fill="none" />
      <rect x="170" y="646" width="54" height="18" fill={theme.mid} />
      <rect x="1376" y="646" width="54" height="18" fill={theme.mid} />

      {/* 两扇直棂窗（合并为 path） */}
      <path d="M248 220H500V428H248ZM1100 220H1352V428H1100Z" fill={lattice} opacity=".7" />
      <path d="M248 220H500V428H248ZM1100 220H1352V428H1100Z" stroke={woodLight} strokeWidth="5" fill="none" />
      <path
        d="M276 220V428M304 220V428M332 220V428M360 220V428M388 220V428M416 220V428M444 220V428M472 220V428M1128 220V428M1156 220V428M1184 220V428M1212 220V428M1240 220V428M1268 220V428M1296 220V428M1324 220V428"
        stroke={woodLight}
        strokeWidth="3"
        opacity=".72"
        fill="none"
      />
      <path d="M248 324H500M1100 324H1352" stroke={woodLight} strokeWidth="4" opacity=".72" fill="none" />
      <path d="M248 220L500 428M500 220L248 428M1100 220L1352 428M1352 220L1100 428" stroke={theme.glow} strokeWidth="2" opacity=".16" fill="none" />

      {/* 匾额（中堂）与挂灯 */}
      <rect x="718" y="200" width="164" height="52" rx="2" fill={wood} />
      <rect x="726" y="208" width="148" height="36" rx="1" fill="none" stroke={theme.rim} strokeWidth="1.5" opacity=".42" />
      <path d="M752 226H812M830 226H852" stroke={theme.rim} strokeWidth="3" opacity=".5" fill="none" />
      <path d="M632 176V250M968 176V250" stroke={theme.ink} strokeWidth="2" opacity=".45" fill="none" />
      <ellipse cx="632" cy="270" rx="20" ry="26" fill={theme.glow} opacity=".26" />
      <ellipse cx="632" cy="270" rx="11" ry="16" fill={theme.glow} opacity=".88" />
      <ellipse cx="968" cy="270" rx="20" ry="26" fill={theme.glow} opacity=".26" />
      <ellipse cx="968" cy="270" rx="11" ry="16" fill={theme.glow} opacity=".88" />
      <ellipse className="scene__floor-glow" cx="800" cy="420" rx="260" ry="90" fill={theme.glow} opacity=".16" />

      {/* 案几与竹简（地面陈设） */}
      <rect x="660" y="600" width="280" height="16" rx="3" fill={woodLight} />
      <rect x="660" y="600" width="280" height="4" rx="2" fill={theme.rim} opacity=".32" />
      <path d="M688 616V664M912 616V664M744 616H856" stroke={wood} strokeWidth="8" fill="none" />
      <path d="M716 590H792V600H716ZM832 594H862V600H832Z" fill={theme.propFill} opacity=".82" />
      <path d="M716 590V600M738 590V600M760 590V600M782 590V600" stroke={wood} strokeWidth="2" opacity=".5" fill="none" />

      {/* 地面与低席 */}
      <path d="M104 638H1496V664H104Z" fill={theme.floorDeep} opacity=".42" />
      <path d="M360 630H560V650H360ZM1040 630H1240V650H1040Z" fill={theme.mid} opacity=".5" />
      <ellipse cx="460" cy="654" rx="120" ry="8" fill={theme.ink} opacity=".18" />
      <ellipse cx="1140" cy="654" rx="120" ry="8" fill={theme.ink} opacity=".18" />
    </g>
  )
}
