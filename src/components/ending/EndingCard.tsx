import type { Ending, Story } from '@shared/schema'
import { COPY } from '@/lib/copy'
import { costumeForLocation } from '@/render/silhouettes'
import { CastRow } from './CastRow'

interface EndingCardProps {
  story: Story
  ending: Ending
  className?: string
}

/**
 * 结局卡（宽 520px）：火漆印章（结局原型）、片名、结局标题、引语、角色剪影一排。
 * 纸色卡面压在暗场舞台上，是结局页的视觉中心。
 */
export function EndingCard({ story, ending, className }: EndingCardProps) {
  const classes = ['ending-card', className].filter(Boolean).join(' ')
  return (
    <article className={classes} aria-label={`${story.brief.title} · 结局 ${ending.title}`}>
      <span className="ending-card__tape" aria-hidden="true" />
      <header className="ending-card__head">
        <p className="ending-card__play">{story.brief.title}</p>
        <p className="ending-card__kind">
          {story.brief.genre} · {COPY.poster.kind}
        </p>
      </header>
      <div className="ending-card__title-row">
        <h1 className="ending__title ending-card__title">{ending.title}</h1>
        <span className="ending__stamp ending-card__stamp" aria-label={`结局原型：${ending.archetype}`}>
          {ending.archetype}
        </span>
      </div>
      <blockquote className="ending__quote ending-card__quote">{ending.quote}</blockquote>
      <CastRow cast={story.cast} costume={costumeForLocation(ending.scene.location)} className="ending-card__cast" />
    </article>
  )
}
