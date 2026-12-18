import { useState } from 'react'
import { COPY } from '@/lib/copy'

interface ExampleChipsProps {
  onPick: (premise: string) => void
  selected: string
}

const BATCHES: readonly (readonly string[])[] = [
  COPY.examples,
  COPY.examplePool,
  COPY.classroomExamples.map((lesson) => lesson.premise),
]

/** 示例前提：默认展示三句；「换一批灵感」在三组示例（综合 / 更多灵感 / 语文课堂）间轮换。 */
export function ExampleChips({ onPick, selected }: ExampleChipsProps) {
  const [batch, setBatch] = useState(0)
  const list = BATCHES[batch % BATCHES.length]

  return (
    <div className="chips" role="group" aria-label={COPY.home.examplesLabel}>
      <div className="chips__head">
        <p className="chips__label">{COPY.home.examplesLabel}</p>
        <button
          type="button"
          className="chips__shuffle"
          onClick={() => setBatch((current) => (current + 1) % BATCHES.length)}
        >
          {COPY.home.moreExamplesLabel} <span aria-hidden="true">↻</span>
        </button>
      </div>
      <div className="chips__list" key={batch}>
        {list.map((example) => (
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
