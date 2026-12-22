import type { PathEntry } from '@shared/schema'
import { STATE_KEYS } from '@shared/schema'
import { STATE_LABELS } from '@shared/constants'
import { ACT_CN, COPY } from '@/lib/copy'

interface ChoiceTrailProps {
  path: readonly PathEntry[]
}

/** D23：结局页「选择回响」——把三次选择、当时的状态增减与结局放在同一条因果链上，便于复盘与课堂讨论。 */
export function ChoiceTrail({ path }: ChoiceTrailProps) {
  if (path.length === 0) return null
  return (
    <section className="choice-trail" aria-label={COPY.ending.trailTitle}>
      <header className="choice-trail__head">
        <h2 className="choice-trail__title">{COPY.ending.trailTitle}</h2>
        <p className="choice-trail__hint">{COPY.ending.trailHint}</p>
      </header>
      <ol className="choice-trail__list">
        {path.map((entry) => (
          <li key={entry.actIndex} className="choice-trail__item">
            <span className="choice-trail__act">
              {COPY.stage.actNo(ACT_CN[entry.actIndex - 1] ?? '')}
            </span>
            <p className="choice-trail__text">「{entry.text}」</p>
            <span className="choice-trail__effects">
              {STATE_KEYS.map((key) => {
                const delta = entry.effects[key] ?? 0
                if (delta === 0) return null
                return (
                  <span
                    key={key}
                    className="choice-trail__effect"
                    data-key={key}
                    data-dir={delta > 0 ? 'up' : 'down'}
                  >
                    {STATE_LABELS[key]} {delta > 0 ? '↑' : '↓'}
                    {Math.abs(delta)}
                  </span>
                )
              })}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
