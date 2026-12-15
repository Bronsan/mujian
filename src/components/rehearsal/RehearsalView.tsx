import { REHEARSAL_STAGE_ORDER, useStoryStore } from '@/store/useStoryStore'
import type { RehearsalStageKey } from '@/store/useStoryStore'
import { COPY } from '@/lib/copy'
import { DirectorToggle } from '@/components/director/DirectorToggle'
import { RehearsalSheet } from './RehearsalSheet'
import { CrewNotes } from './CrewNotes'
import type { StageItemStatus } from './StageList'

function statusesFor(stage: RehearsalStageKey, failed: boolean): Record<RehearsalStageKey, StageItemStatus> {
  const currentIndex = REHEARSAL_STAGE_ORDER.indexOf(stage)
  const statuses = {} as Record<RehearsalStageKey, StageItemStatus>
  REHEARSAL_STAGE_ORDER.forEach((key, index) => {
    if (index < currentIndex) statuses[key] = 'done'
    else if (index === currentIndex) statuses[key] = failed ? 'error' : 'active'
    else statuses[key] = 'pending'
  })
  return statuses
}

/** 排练（生成中）：全屏幕布 + 中央排练单 + 下方剧组手记与取消。 */
export function RehearsalView() {
  const premise = useStoryStore((s) => s.premise)
  const tone = useStoryStore((s) => s.tone)
  const rehearsal = useStoryStore((s) => s.rehearsal)
  const cancelRehearsal = useStoryStore((s) => s.cancelRehearsal)
  const retryStage = useStoryStore((s) => s.retryStage)
  const useSeedFallback = useStoryStore((s) => s.useSeedFallback)

  if (!rehearsal) return null
  const statuses = statusesFor(rehearsal.stage, rehearsal.status === 'error')

  return (
    <section className="rehearsal" aria-label="排练">
      <div className="curtain curtain--left" aria-hidden="true" />
      <div className="curtain curtain--right" aria-hidden="true" />
      <div className="rehearsal__wrap">
        <RehearsalSheet
          premise={premise}
          tone={tone}
          rehearsal={rehearsal}
          statuses={statuses}
          onRetry={() => {
            void retryStage()
          }}
          onUseSeed={() => useSeedFallback()}
        />
        <div className="rehearsal__footer">
          <CrewNotes />
          <div className="rehearsal__footer-actions">
            <DirectorToggle className="rehearsal__director" />
            <button type="button" className="btn btn--ghost rehearsal__cancel" onClick={cancelRehearsal}>
              {COPY.rehearsal.cancel}
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
