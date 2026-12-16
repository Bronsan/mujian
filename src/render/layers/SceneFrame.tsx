import { memo } from 'react'

const CURTAIN_PATH = 'M0 0H116Q112 160 100 320Q84 440 74 520Q86 640 124 900H0Z'
const CURTAIN_FOLDS =
  'M28 0Q26 260 18 520Q26 740 36 900M64 0Q60 240 48 500Q58 720 74 900M92 0Q88 200 70 480Q60 600 66 700'
const CURTAIN_TRIM = 'M116 0Q112 160 100 320Q84 440 74 520Q86 640 124 900'
const VALANCE =
  'M0 0H1600V44Q1520 84 1440 46Q1360 88 1280 48Q1200 86 1120 48Q1040 88 960 46Q880 86 800 48Q720 86 640 46Q560 86 480 48Q400 86 320 46Q240 86 160 48Q80 80 0 44Z'
const VALANCE_FRINGE =
  'M0 44Q80 80 160 48Q240 86 320 46Q400 86 480 48Q560 86 640 46Q720 86 800 48Q880 86 960 46Q1040 88 1120 48Q1200 86 1280 48Q1360 88 1440 46Q1520 84 1600 44'
const VALANCE_FOLDS =
  'M160 0V46M320 0V44M480 0V46M640 0V44M800 0V46M960 0V44M1120 0V46M1280 0V46M1440 0V44'

/** 场景外框皮肤：纸剧场（红丝绒幕布）/ 旧报纸（报头 + 双线框 + 日期）。 */
export type SceneSkin = 'theatre' | 'newspaper'

const NEWS_SERIF = "'Noto Serif SC', 'Songti SC', 'SimSun', Georgia, serif"
const NEWS_MONO = "'JetBrains Mono', 'Cascadia Mono', Consolas, 'Noto Serif SC', monospace"

/** z0 · 主题外框（theatre）：红丝绒幕布 + 金线，颜色走 tokens.css。 */
const TheatreFrame = memo(function TheatreFrame() {
  return (
    <g data-layer="frame" data-frame="theatre">
      {/* 左右幕布 */}
      <g>
        <path d={CURTAIN_PATH} fill="var(--curtain)" />
        <path d={CURTAIN_FOLDS} fill="none" stroke="var(--curtain-deep)" strokeWidth="10" opacity=".72" />
        <path d={CURTAIN_TRIM} fill="none" stroke="var(--accent-2)" strokeWidth="3.2" opacity=".62" />
        <path d="M0 502Q44 508 80 520Q46 534 0 540Z" fill="var(--accent-2)" opacity=".7" />
        <path d="M76 524V580" stroke="var(--accent-2)" strokeWidth="3" fill="none" opacity=".7" />
        <circle cx="76" cy="588" r="5.5" fill="var(--accent-2)" opacity=".8" />
      </g>
      <g transform="translate(1600 0) scale(-1 1)">
        <path d={CURTAIN_PATH} fill="var(--curtain)" />
        <path d={CURTAIN_FOLDS} fill="none" stroke="var(--curtain-deep)" strokeWidth="10" opacity=".72" />
        <path d={CURTAIN_TRIM} fill="none" stroke="var(--accent-2)" strokeWidth="3.2" opacity=".62" />
        <path d="M0 502Q44 508 80 520Q46 534 0 540Z" fill="var(--accent-2)" opacity=".7" />
        <path d="M76 524V580" stroke="var(--accent-2)" strokeWidth="3" fill="none" opacity=".7" />
        <circle cx="76" cy="588" r="5.5" fill="var(--accent-2)" opacity=".8" />
      </g>

      {/* 顶部幕檐 */}
      <path d={VALANCE} fill="var(--curtain)" />
      <path d={VALANCE_FOLDS} fill="none" stroke="var(--curtain-deep)" strokeWidth="6" opacity=".6" />
      <path d={VALANCE_FRINGE} fill="none" stroke="var(--accent-2)" strokeWidth="2.6" opacity=".68" />

      {/* 台口与底部压条 */}
      <path d="M0 866H1600" stroke="var(--accent-2)" strokeWidth="1.6" opacity=".34" fill="none" />
      <rect x="0" y="868" width="1600" height="32" fill="var(--bg)" />
    </g>
  )
})

/** z0 · 主题外框（newspaper）：报头 + 双线框 + 日期 + 网点边条，颜色走 newspaper tokens。 */
const NewspaperFrame = memo(function NewspaperFrame({ uid }: { uid: string }) {
  const dots = `news-dots-${uid}`
  return (
    <g data-layer="frame" data-frame="newspaper">
      <defs>
        <pattern id={dots} width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="1.6" cy="1.6" r="1.05" fill="var(--ink)" />
          <circle cx="5.1" cy="5.1" r="0.7" fill="var(--ink)" opacity=".6" />
        </pattern>
      </defs>

      {/* 折痕：横竖各一道 */}
      <path d="M0 452H1600" stroke="var(--ink)" strokeWidth="2" opacity=".07" fill="none" />
      <path d="M800 0V900" stroke="var(--ink)" strokeWidth="2" opacity=".06" fill="none" />

      {/* 四边纸页 */}
      <rect x="0" y="0" width="1600" height="86" fill="var(--paper)" />
      <rect x="0" y="826" width="1600" height="74" fill="var(--paper)" />
      <rect x="0" y="86" width="40" height="740" fill="var(--paper)" />
      <rect x="1560" y="86" width="40" height="740" fill="var(--paper)" />

      {/* 网点边条（泛黄印刷） */}
      <rect x="40" y="86" width="26" height="740" fill={`url(#${dots})`} opacity=".32" />
      <rect x="1534" y="86" width="26" height="740" fill={`url(#${dots})`} opacity=".32" />
      <rect x="40" y="846" width="1520" height="22" fill={`url(#${dots})`} opacity=".22" />

      {/* 景区双线框 */}
      <rect x="40" y="86" width="1520" height="740" fill="none" stroke="var(--ink)" strokeWidth="2" opacity=".55" />
      <rect x="48" y="94" width="1504" height="724" fill="none" stroke="var(--ink)" strokeWidth="1" opacity=".3" />

      {/* 报头：刊名 + 左「第一版」右「特刊」 */}
      <path d="M0 68H1600" stroke="var(--ink)" strokeWidth="3" />
      <path d="M0 74H1600" stroke="var(--ink)" strokeWidth="1" />
      <path d="M0 86H1600" stroke="var(--ink)" strokeWidth="1.5" opacity=".65" />
      <text
        x="800"
        y="52"
        textAnchor="middle"
        fontFamily={NEWS_SERIF}
        fontSize="40"
        fontWeight={700}
        letterSpacing="18"
        fill="var(--ink)"
      >
        幕间日报
      </text>
      <text x="30" y="50" fontFamily={NEWS_MONO} fontSize="15" letterSpacing="3" fill="var(--ink)" opacity=".82">
        第 一 版
      </text>
      <text x="1570" y="50" textAnchor="end" fontFamily={NEWS_MONO} fontSize="15" letterSpacing="3" fill="var(--ink)" opacity=".82">
        三幕短剧特刊
      </text>
      <path d="M140 30V58M1460 30V58" stroke="var(--ink)" strokeWidth="1.5" opacity=".55" fill="none" />

      {/* 左右边栏竖排小字 */}
      <text
        x="22"
        y="456"
        transform="rotate(-90 22 456)"
        textAnchor="middle"
        fontFamily={NEWS_MONO}
        fontSize="13"
        letterSpacing="5"
        fill="var(--ink)"
        opacity=".55"
      >
        INTERLUDE DAILY · 2026
      </text>
      <text
        x="1578"
        y="456"
        transform="rotate(90 1578 456)"
        textAnchor="middle"
        fontFamily={NEWS_MONO}
        fontSize="13"
        letterSpacing="5"
        fill="var(--ink)"
        opacity=".55"
      >
        INTERLUDE DAILY · 2026
      </text>

      {/* 页脚：双线 + 印务信息 */}
      <path d="M0 826H1600" stroke="var(--ink)" strokeWidth="1.5" opacity=".65" />
      <path d="M0 832H1600" stroke="var(--ink)" strokeWidth="1" />
      <path d="M0 840H1600" stroke="var(--ink)" strokeWidth="3" />
      <text x="30" y="884" fontFamily={NEWS_MONO} fontSize="15" letterSpacing="2" fill="var(--ink)" opacity=".85">
        幕间 Interlude · 一句话，一出戏
      </text>
      <text x="1570" y="884" textAnchor="end" fontFamily={NEWS_MONO} fontSize="15" letterSpacing="2" fill="var(--ink)" opacity=".85">
        本版责编：剧组
      </text>

      {/* 四角裁切线 */}
      <path
        d="M12 98V12H98M1588 98V12H1502M12 802V888H98M1588 802V888H1502"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="2"
        opacity=".55"
      />
    </g>
  )
})

interface SceneFrameProps {
  skin?: SceneSkin
  uid?: string
}

export const SceneFrame = memo(function SceneFrame({ skin = 'theatre', uid = 'news' }: SceneFrameProps) {
  return skin === 'newspaper' ? <NewspaperFrame uid={uid} /> : <TheatreFrame />
})
