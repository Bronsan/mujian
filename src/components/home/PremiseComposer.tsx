import { PREMISE_MAX } from '@shared/constants'
import { COPY } from '@/lib/copy'

interface PremiseComposerProps {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  canSubmit: boolean
}

/** 前提输入：1–120 字，带字数计数；Ctrl/⌘ + Enter 可直接开演。 */
export function PremiseComposer({ value, onChange, onSubmit, canSubmit }: PremiseComposerProps) {
  return (
    <div className="composer">
      <label className="composer__label" htmlFor="premise-input">
        {COPY.home.titleLabel}
      </label>
      <textarea
        id="premise-input"
        className="composer__input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key === 'Enter' && canSubmit) {
            event.preventDefault()
            onSubmit()
          }
        }}
        placeholder={COPY.home.placeholder}
        maxLength={PREMISE_MAX}
        rows={3}
        spellCheck={false}
        aria-describedby="premise-counter"
      />
      <div className="composer__meta">
        <span className="composer__counter" id="premise-counter">
          {COPY.home.counter(value.length, PREMISE_MAX)}
        </span>
      </div>
    </div>
  )
}
