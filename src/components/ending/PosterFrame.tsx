import { STATE_KEYS } from '@shared/schema'
import type { Ending, PathEntry, StateMap, Story } from '@shared/schema'
import { STATE_LABELS } from '@shared/constants'
import { COPY } from '@/lib/copy'
import { formatPosterDate } from '@/lib/poster'
import { costumeForLocation } from '@/render/silhouettes'
import { CastRow } from './CastRow'
import { StateChart } from './StateChart'

interface PosterFrameProps {
  story: Story
  ending: Ending
  path: readonly PathEntry[]
  state: StateMap
}

/**
 * 海报设计稿固定 1080×1440（docs/08 §9）：
 * - 外框 + 「幕间 Interlude」小字
 * - 120–360 片名（96px，两行内；长片名自动降字号）
 * - 380–560 结局标题 + 引语（最多三行）
 * - 600–1000 三个角色剪影 + 状态折线
 * - 1040–1200 状态终值三枚印章
 * - 底部「幕间 Interlude · 一句话，一出戏」+ 日期（种子剧本取导出当天，生成剧目取 `story.createdAt`）
 * 外层 `.poster-host` 为 540×720 视口，`.poster` 用 scale(0.5) 缩入；导出时 pixelRatio 2 → 1080×1440 PNG。
 */
export function PosterFrame({ story, ending, path, state }: PosterFrameProps) {
  const title = story.brief.title
  // 种子 JSON 里的 createdAt 是固定值（早于或晚于实际游玩日），海报日期用导出当天；
  // 模型生成的剧目才用真正的生成时间。
  const date = formatPosterDate(story.fallback ? Date.now() : story.createdAt)
  const titleSize = titleFontSize(title)

  return (
    <article className="poster" data-poster aria-label={`${title} · ${ending.title} 海报`}>
      <svg className="poster__frame" viewBox="0 0 1080 1440" aria-hidden="true" focusable="false">
        <rect x="32" y="32" width="1016" height="1376" fill="none" stroke="#241c15" strokeOpacity="0.62" strokeWidth="2.5" />
        <rect x="44" y="44" width="992" height="1352" fill="none" stroke="#241c15" strokeOpacity="0.3" strokeWidth="1.2" />
        {[
          [44, 44],
          [1036, 44],
          [44, 1396],
          [1036, 1396],
        ].map(([x, y]) => (
          <path key={`${x}-${y}`} d={`M${x} ${y - 9}l9 9l-9 9l-9-9Z`} fill="#9e3325" />
        ))}
        <path d="M540 25l7 7l-7 7l-7-7Z" fill="#9e3325" />
      </svg>

      <header className="poster__masthead">
        <span className="poster__brand">{COPY.poster.brand}</span>
        <span className="poster__genre">
          {story.brief.genre} · {COPY.poster.kind}
        </span>
      </header>

      <h1 className="poster__title" style={{ fontSize: `${titleSize}px` }}>
        {title}
      </h1>

      <section className="poster__ending">
        <div className="poster__ending-head">
          <span className="poster__ending-kicker">{COPY.poster.endingLabel}</span>
          <h2 className="poster__ending-title">{ending.title}</h2>
          <span className="poster__stamp">{ending.archetype}</span>
        </div>
        <blockquote className="poster__quote">{ending.quote}</blockquote>
      </section>

      <section className="poster__middle">
        <div className="poster__cast">
          <CastRow cast={story.cast} costume={costumeForLocation(ending.scene.location)} className="poster__cast-row" ink="#241c15" />
        </div>
        <div className="poster__trend">
          <p className="poster__section-label">{COPY.ending.trendTitle}</p>
          <StateChart path={path} state={state} variant="paper" hideLegend className="poster__chart" />
        </div>
      </section>

      <section className="poster__seals" aria-label="状态终值">
        {STATE_KEYS.map((key, index) => (
          <div
            key={key}
            className="poster__seal"
            data-state={key}
            style={{ transform: `rotate(${SEAL_TILTS[index]})` }}
          >
            <span className="poster__seal-label">{STATE_LABELS[key]}</span>
            <span className="poster__seal-value">{state[key]}</span>
          </div>
        ))}
      </section>

      <footer className="poster__footer">
        <span className="poster__footer-brand">
          {COPY.poster.brand} · {COPY.poster.footer}
        </span>
        <span className="poster__footer-date">{date}</span>
      </footer>
    </article>
  )
}

const SEAL_TILTS = ['-6deg', '2deg', '-4deg'] as const

/** 片名 ≤8 字用 96px（一行）；≤12 字 86px；更长的片名 76px 保证两行内放下。 */
export function titleFontSize(title: string): number {
  const length = Array.from(title).length
  if (length <= 8) return 96
  if (length <= 12) return 86
  return 76
}
