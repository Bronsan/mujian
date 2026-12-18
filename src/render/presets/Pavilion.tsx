import { shade } from '../palette'
import type { PresetProps } from './types'

/** 岳阳楼：三层重檐、朱柱、匾额、檐角风灯与远湖薄雾的纸片剪影。 */
export function PavilionPreset({ theme }: PresetProps) {
  const wood = shade(theme.mid, -0.18)
  const tile = shade(theme.mid, -0.04)
  const tileLight = shade(theme.near, 0.12)
  return (
    <g data-preset="pavilion">
      {/* 远景：湖岸与雾带 */}
      <path d="M104 566Q400 540 800 552T1496 560V664H104Z" fill={theme.far} opacity=".42" />
      <path d="M104 574H1496" stroke={theme.rim} strokeWidth="2" opacity=".16" fill="none" />

      {/* 台基与石阶 */}
      <rect x="548" y="616" width="504" height="48" fill={wood} />
      <rect x="548" y="610" width="504" height="10" fill={theme.near} />
      <rect x="548" y="610" width="504" height="3" fill={theme.rim} opacity=".35" />
      <path d="M700 660H900L944 664H656Z" fill={theme.mid} />
      <path d="M736 620V664M864 620V664" stroke={theme.mid} strokeWidth="4" opacity=".8" fill="none" />

      {/* 第一层：朱柱、窗棂与重檐 */}
      <rect x="630" y="468" width="340" height="142" fill={theme.mid} />
      <rect x="630" y="468" width="340" height="142" fill={theme.ink} opacity=".16" />
      <path d="M676 468V610M740 468V610M860 468V610M924 468V610" stroke={wood} strokeWidth="10" fill="none" />
      <path d="M694 484V606M806 484V606M906 484V606" stroke={theme.glass} strokeWidth="12" opacity=".28" fill="none" />
      <path d="M750 490H850V566H750Z" fill={theme.far} opacity=".72" />
      <path d="M764 504H836M764 524H836M764 544H836" stroke={theme.glow} strokeWidth="2" opacity=".5" fill="none" />
      <path d="M544 474Q616 460 662 410H938Q984 460 1056 474L988 492H612Z" fill={tile} />
      <path d="M544 474Q616 460 662 410H938Q984 460 1056 474" stroke={theme.rim} strokeWidth="2.5" opacity=".4" fill="none" />
      <path d="M612 492H988" stroke={theme.ink} strokeWidth="4" opacity=".28" fill="none" />
      <path d="M544 474Q530 468 520 452M1056 474Q1070 468 1080 452" stroke={theme.rim} strokeWidth="3" opacity=".45" fill="none" strokeLinecap="round" />

      {/* 第二层 */}
      <rect x="696" y="336" width="208" height="112" fill={theme.mid} />
      <path d="M728 336V448M800 336V448M872 336V448" stroke={wood} strokeWidth="8" fill="none" />
      <path d="M750 352H850V412H750Z" fill={theme.far} opacity=".68" />
      <path d="M770 364H830M770 382H830M770 400H830" stroke={theme.glow} strokeWidth="2" opacity=".45" fill="none" />
      <path d="M616 342Q684 328 730 284H870Q916 328 984 342L922 358H678Z" fill={tileLight} />
      <path d="M616 342Q684 328 730 284H870Q916 328 984 342" stroke={theme.rim} strokeWidth="2" opacity=".38" fill="none" />
      <path d="M616 342Q604 336 596 322M984 342Q996 336 1004 322" stroke={theme.rim} strokeWidth="2.5" opacity=".4" fill="none" strokeLinecap="round" />

      {/* 顶层攒尖与宝顶 */}
      <path d="M704 292Q762 268 784 208H816Q838 268 896 292L800 322Z" fill={tile} />
      <path d="M784 208H816M800 174V208" stroke={theme.propAccent} strokeWidth="4" fill="none" strokeLinecap="round" />
      <circle cx="800" cy="170" r="6" fill={theme.propAccent} />
      <path d="M704 292Q762 274 784 208" stroke={theme.rim} strokeWidth="2" opacity=".34" fill="none" />
      <path d="M704 292Q690 288 680 274M896 292Q910 288 920 274" stroke={theme.rim} strokeWidth="2.5" opacity=".42" fill="none" strokeLinecap="round" />

      {/* 匾额与檐角风灯 */}
      <rect x="756" y="502" width="88" height="28" rx="2" fill={theme.near} />
      <rect x="762" y="507" width="76" height="18" rx="1" fill="none" stroke={theme.rim} strokeWidth="1.5" opacity=".5" />
      <path d="M774 516H826" stroke={theme.rim} strokeWidth="3" opacity=".55" fill="none" />
      <path d="M560 488V508M1040 488V508" stroke={theme.ink} strokeWidth="2" opacity=".5" fill="none" />
      <ellipse cx="560" cy="514" rx="9" ry="12" fill={theme.glow} opacity=".9" />
      <ellipse cx="1040" cy="514" rx="9" ry="12" fill={theme.glow} opacity=".9" />
      <ellipse className="scene__floor-glow" cx="560" cy="520" rx="46" ry="32" fill={theme.glow} opacity=".22" />
      <ellipse className="scene__floor-glow" cx="1040" cy="520" rx="46" ry="32" fill={theme.glow} opacity=".22" />

      {/* 地面压条 */}
      <rect x="104" y="658" width="1392" height="6" fill={theme.rim} opacity=".2" />
    </g>
  )
}
