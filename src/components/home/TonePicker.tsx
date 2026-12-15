import { TONES } from '@shared/constants'
import type { Tone } from '@shared/constants'
import { COPY } from '@/lib/copy'

interface TonePickerProps {
  value: Tone
  onChange: (tone: Tone) => void
}

/** 基调选择：克制 / 温暖 / 悬疑。 */
export function TonePicker({ value, onChange }: TonePickerProps) {
  return (
    <div className="tones" role="radiogroup" aria-label={COPY.home.toneLabel}>
      <span className="tones__label" aria-hidden="true">
        {COPY.home.toneLabel}
      </span>
      {TONES.map((tone) => (
        <button
          key={tone}
          type="button"
          role="radio"
          aria-checked={value === tone}
          className="tone"
          onClick={() => onChange(tone)}
        >
          {tone}
        </button>
      ))}
    </div>
  )
}
