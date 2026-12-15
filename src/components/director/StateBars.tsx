import { BREAKDOWN, STATE_LABELS, TRUST_GATE, TRUTH_GATE } from '@shared/constants'
import { STATE_KEYS } from '@shared/schema'
import type { StateKey, StateMap } from '@shared/schema'
import { COPY } from '@/lib/copy'

/** 三条状态各自的门槛线：信任 62 解锁第二幕、真相 68 解锁第三幕、压力 75 触发崩解结局。 */
export const STATE_THRESHOLDS: Record<StateKey, number> = {
  trust: TRUST_GATE,
  pressure: BREAKDOWN,
  truth: TRUTH_GATE,
}

interface StateBarsProps {
  state: StateMap
}

/** 状态条：三条横向进度条，标出阈值线（62 / 68 / 75）。 */
export function StateBars({ state }: StateBarsProps) {
  return (
    <ul className="director-state">
      {STATE_KEYS.map((key) => {
        const value = Math.max(0, Math.min(100, state[key]))
        const threshold = STATE_THRESHOLDS[key]
        const label = STATE_LABELS[key]
        const note = COPY.director.thresholdLabels[key]
        return (
          <li key={key} className="director-state__row" data-state={key}>
            <div className="director-state__head">
              <span className="director-state__label">{label}</span>
              <span className="director-state__value">{value}</span>
            </div>
            <div
              className="director-state__track"
              role="img"
              aria-label={`${label} ${value}，阈值 ${threshold}（${note}）`}
            >
              <span className="director-state__fill" style={{ width: `${value}%` }} />
              <span className="director-state__threshold" style={{ left: `${threshold}%` }} aria-hidden="true" />
            </div>
            <p className="director-state__note">
              <span className="director-state__threshold-text">{threshold}</span> · {note}
            </p>
          </li>
        )
      })}
    </ul>
  )
}
