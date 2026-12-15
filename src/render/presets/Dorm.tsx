import { shade } from '../palette'
import type { PresetProps } from './types'

/**
 * 宿舍：上下铺、窄窗、衣柜与晾衣绳。
 * 家具都压在 y≈400 以下或贴着空档，给墙面道具槽位（四角与内侧）留出挂海报 / 挂钟的净墙。
 */
export function DormPreset({ theme }: PresetProps) {
  const wood = theme.mid
  const frame = shade(theme.mid, -0.25)
  const sheet = theme.propFill
  return (
    <g data-preset="dorm">
      {/* 墙与踢脚 */}
      <rect x="104" y="64" width="1392" height="600" fill={theme.near} />
      <rect x="104" y="632" width="1392" height="32" fill={theme.mid} opacity=".55" />

      {/* 墙上的窄窗（位于内右槽位与中槽位之间的空档） */}
      <rect x="890" y="148" width="114" height="260" fill={wood} />
      <rect x="900" y="158" width="94" height="240" fill={theme.glass} opacity=".88" />
      <rect x="900" y="158" width="94" height="112" fill={theme.glow} opacity=".35" />
      <path d="M947 158V398M900 236H994M900 312H994" stroke={wood} strokeWidth="6" fill="none" />
      <path d="M882 140q-14 60-4 120t4 130h-30V140z" fill={theme.far} opacity=".9" />
      <path d="M1012 140q14 60 4 120t-4 130h30V140z" fill={theme.far} opacity=".9" />
      <rect x="878" y="132" width="138" height="10" fill={frame} />

      {/* 晾衣绳与三件衣物（高处，避开墙面槽位） */}
      <path d="M380 108Q620 160 860 112" stroke={theme.rim} strokeWidth="3" opacity=".55" fill="none" />
      <path d="M428 130l24-9 11 13-13 7v34h-22v-34l-13-7z" fill={theme.mid} />
      <path d="M596 148l30 0 8 44-17 0-5-25-6 25-17 0z" fill={theme.far} />
      <path d="M758 134l19-8 10 12-12 6v28h-17v-28l-10-6z" fill={shade(theme.mid, 0.2)} />

      {/* 左侧上下铺（整体压在墙面槽位下方） */}
      <g stroke={frame} strokeWidth="10" strokeLinecap="square" fill="none">
        <path d="M176 404V664M534 404V664" />
        <path d="M176 404H534M176 500H534M176 610H534" />
        <path d="M176 500H534" strokeWidth="6" />
      </g>
      <g stroke={frame} strokeWidth="6" fill="none" strokeLinecap="round">
        <path d="M444 500V664M482 500V664" />
        <path d="M444 542H482M444 584H482M444 626H482" />
      </g>
      <rect x="180" y="478" width="350" height="22" rx="3" fill={sheet} />
      <rect x="192" y="458" width="62" height="20" rx="4" fill={theme.propKey} />
      <rect x="180" y="588" width="350" height="22" rx="3" fill={sheet} />
      <rect x="192" y="568" width="62" height="20" rx="4" fill={theme.propKey} />
      <rect x="392" y="570" width="138" height="40" rx="3" fill={theme.mid} />

      {/* 右侧衣柜（顶面让开墙面槽位） */}
      <rect x="1300" y="414" width="186" height="250" fill={wood} />
      <rect x="1290" y="400" width="206" height="16" fill={frame} />
      <path d="M1393 414V664" stroke={frame} strokeWidth="4" opacity=".7" />
      <path d="M1381 540v32M1405 540v32" stroke={theme.rim} strokeWidth="5" strokeLinecap="round" opacity=".8" />
    </g>
  )
}
