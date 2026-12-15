import type { RehearsalStageKey } from '@/store/useStoryStore'
import { COPY } from '@/lib/copy'

export type StageItemStatus = 'done' | 'active' | 'error' | 'pending'

interface StageListProps {
  statuses: Record<RehearsalStageKey, StageItemStatus>
}

/** 排练四阶段：读本 → 选角 → 分幕 → 第一幕（完成打勾、当前呼吸点、失败标记）。 */
export function StageList({ statuses }: StageListProps) {
  return (
    <ol className="rehearsal-stages" aria-label="排练阶段">
      {COPY.rehearsal.stages.map((stage) => {
        const status = statuses[stage.key]
        return (
          <li key={stage.key} className={`rehearsal-stage rehearsal-stage--${status}`} data-status={status}>
            <span className="rehearsal-stage__mark" aria-hidden="true">
              {status === 'done' && '✓'}
              {status === 'error' && '×'}
              {status === 'active' && <span className="rehearsal-stage__dot" />}
            </span>
            <span className="rehearsal-stage__label">{stage.label}</span>
            <span className="visually-hidden">{COPY.rehearsal.stageStatus[status]}</span>
          </li>
        )
      })}
    </ol>
  )
}
