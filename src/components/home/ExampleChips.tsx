import { COPY } from '@/lib/copy'

interface ExampleChipsProps {
  onPick: (premise: string) => void
  selected: string
}

/** 三个示例前提，点击填入输入框。 */
export function ExampleChips({ onPick, selected }: ExampleChipsProps) {
  return (
    <div className="chips" role="group" aria-label={COPY.home.examplesLabel}>
      <p className="chips__label">{COPY.home.examplesLabel}</p>
      <div className="chips__list">
        {COPY.examples.map((example) => (
          <button
            key={example}
            type="button"
            className="chip"
            aria-pressed={selected === example}
            onClick={() => onPick(example)}
          >
            {example}
          </button>
        ))}
      </div>
    </div>
  )
}
