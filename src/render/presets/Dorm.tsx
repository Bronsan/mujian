import { shade } from '../palette'
import type { PresetProps } from './types'

/**
 * 宿舍：上下铺、窄窗、衣柜与晾衣绳。
 * 家具都压在 y≈400 以下或贴着空档，给墙面道具槽位（四角与内侧）留出挂海报 / 挂钟的净墙。
 */
export function DormPreset({ theme }: PresetProps) {
  const wood = theme.mid
  const frame = shade(theme.mid, -0.28)
  const sheet = theme.propFill
  return (
    <g data-preset="dorm">
      {/* 墙、踢脚线与墙面分缝 */}
      <rect x="104" y="64" width="1392" height="600" fill={theme.near} />
      <rect x="104" y="64" width="1392" height="120" fill={theme.far} opacity=".28" />
      <rect x="104" y="632" width="1392" height="32" fill={theme.mid} opacity=".55" />
      <path d="M104 632H1496" stroke={theme.rim} strokeWidth="1.5" opacity=".2" fill="none" />
      <path d="M388 64V396M1310 64V414" stroke={theme.rim} strokeWidth="1.5" opacity=".08" fill="none" />

      {/* 墙上的窄窗（位于内右槽位与中槽位之间的空档）：窗套、玻璃、窗棂、窗帘 */}
      <rect x="882" y="140" width="130" height="276" fill={frame} />
      <rect x="890" y="148" width="114" height="260" fill={wood} />
      <rect x="900" y="158" width="94" height="240" fill={theme.glass} opacity=".88" />
      <rect x="900" y="158" width="94" height="120" fill={theme.glow} opacity=".32" />
      <path d="M900 158H994V220H900Z" fill={theme.glassDeep} opacity=".28" />
      <path d="M947 158V398M900 236H994M900 312H994" stroke={wood} strokeWidth="6" fill="none" />
      <rect x="888" y="396" width="118" height="8" fill={theme.rim} opacity=".26" />
      <path d="M882 140q-16 62-5 124t5 138h-30V140zM1012 140q16 62 5 124t-5 138h30V140z" fill={theme.far} opacity=".86" />
      <path d="M866 140q-8 70 0 140M1026 140q8 70 0 140" stroke={theme.rim} strokeWidth="1.6" opacity=".18" fill="none" />

      {/* 晾衣绳与三件衣物（高处，避开墙面槽位） */}
      <path d="M380 108Q620 160 860 112" stroke={theme.rim} strokeWidth="2.6" opacity=".5" fill="none" />
      <path d="M428 130l24-9 11 13-13 7v34h-22v-34l-13-7z" fill={theme.mid} />
      <path d="M436 132l14-5 6 8-8 4v26h-12v-26l-7-4z" fill={theme.ink} opacity=".18" />
      <path d="M596 148l30 0 8 44-17 0-5-25-6 25-17 0z" fill={theme.far} />
      <path d="M758 134l19-8 10 12-12 6v28h-17v-28l-10-6z" fill={shade(theme.mid, 0.2)} />

      {/* 左侧上下铺：床架 + 床垫被褥（受光边 / 落影）+ 梯子 */}
      <path d="M176 404V664M534 404V664M176 404H534M176 500H534M176 610H534" stroke={frame} strokeWidth="9" strokeLinecap="square" fill="none" />
      <path d="M176 410H534M176 506H534" stroke={theme.rim} strokeWidth="1.8" opacity=".22" fill="none" />
      <path d="M444 500V664M482 500V664M444 542H482M444 584H482M444 626H482" stroke={frame} strokeWidth="5" fill="none" strokeLinecap="round" />
      <rect x="180" y="476" width="350" height="24" rx="3" fill={sheet} />
      <rect x="180" y="476" width="350" height="6" rx="3" fill={theme.rim} opacity=".25" />
      <rect x="180" y="492" width="350" height="8" fill={theme.ink} opacity=".18" />
      <rect x="192" y="454" width="64" height="22" rx="5" fill={theme.propKey} />
      <rect x="180" y="586" width="350" height="24" rx="3" fill={sheet} />
      <rect x="180" y="586" width="350" height="6" rx="3" fill={theme.rim} opacity=".2" />
      <rect x="192" y="564" width="64" height="22" rx="5" fill={theme.propKey} />
      <rect x="392" y="566" width="138" height="42" rx="3" fill={theme.mid} />
      <rect x="392" y="566" width="138" height="5" rx="2" fill={theme.rim} opacity=".25" />

      {/* 右侧衣柜（顶面让开墙面槽位） */}
      <rect x="1300" y="414" width="186" height="250" fill={wood} />
      <rect x="1300" y="414" width="12" height="250" fill={theme.ink} opacity=".2" />
      <rect x="1290" y="400" width="206" height="16" fill={frame} />
      <rect x="1290" y="400" width="206" height="3" fill={theme.rim} opacity=".24" />
      <path d="M1393 414V664" stroke={frame} strokeWidth="4" opacity=".7" />
      <path d="M1330 486H1368V590H1330ZM1418 486H1456V590H1418Z" fill="none" stroke={theme.ink} strokeWidth="2" opacity=".24" />
      <path d="M1381 540v32M1405 540v32" stroke={theme.rim} strokeWidth="5" strokeLinecap="round" opacity=".8" />
      <rect x="104" y="656" width="1392" height="8" fill={theme.ink} opacity=".2" />
    </g>
  )
}
