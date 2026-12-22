import type { CSSProperties } from 'react'
import type { Choice } from '@shared/schema'
import { STATE_LABELS, UNLOCK_LABEL } from '@shared/constants'
import { isGatedChoice } from '@/engine/state'
import { COPY } from '@/lib/copy'

interface ChoicePanelProps {
  choices: readonly Choice[]
  /** 已点选、等待结算：所有选项禁用，防止连点 */
  locked: boolean
  lockedId: string | null
  onChoose: (choiceId: string) => void
}

/** 选择区：2–3 张纸片按钮，stagger 浮出；门控项带火漆印「解锁」与副文案。 */
export function ChoicePanel({ choices, locked, lockedId, onChoose }: ChoicePanelProps) {
  return (
    <div className="choices" role="group" aria-label={COPY.stage.choicesLabel}>
      <p className="choices__end">{COPY.stage.actEnd}</p>
      <p className="choices__hint">
        <span>{COPY.stage.choicesLabel}</span>
        <span className="choices__keys" aria-hidden="true">
          按数字键 1 – {choices.length}
        </span>
      </p>
      {choices.map((choice, index) => {
        const gated = isGatedChoice(choice)
        const pressed = lockedId === choice.id
        const gate = choice.requires?.[0]
        return (
          <button
            key={choice.id}
            type="button"
            className={`choice${gated ? ' choice--gated' : ''}${pressed ? ' choice--pressed' : ''}`}
            style={{ '--i': index } as CSSProperties}
            aria-keyshortcuts={String(index + 1)}
            disabled={locked}
            onClick={(event) => {
              event.stopPropagation()
              onChoose(choice.id)
            }}
          >
            <span className="choice__text">{choice.text}</span>
            <span className="choice__meta">
              <span className="choice__key" aria-hidden="true">
                {index + 1}
              </span>
              <span className="choice__cues">
                {choice.effects.map((effect, effectIndex) => (
                  <span
                    key={`${effect.key}-${effectIndex}`}
                    className="choice__cue"
                    data-key={effect.key}
                    data-dir={effect.delta > 0 ? 'up' : 'down'}
                    aria-label={`${STATE_LABELS[effect.key]}${effect.delta > 0 ? '上升' : '下降'}`}
                  >
                    <span aria-hidden="true">{effect.delta > 0 ? '↑' : '↓'}</span>
                    {STATE_LABELS[effect.key]}
                  </span>
                ))}
              </span>
              {gated && (
                <span className="choice__gate">
                  <span className="choice__seal" aria-hidden="true">
                    {COPY.stage.seal}
                  </span>
                  <span className="choice__gate-text">
                    {UNLOCK_LABEL}
                    {gate ? ` · ${STATE_LABELS[gate.key]} ≥ ${gate.gte}` : ''}
                  </span>
                </span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}
