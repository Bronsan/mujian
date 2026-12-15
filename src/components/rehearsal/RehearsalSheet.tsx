import type { Brief, Cast, Outline } from '@shared/schema'
import type { Tone } from '@shared/constants'
import type { RehearsalState, RehearsalStageKey } from '@/store/useStoryStore'
import { ACT_CN, COPY, SILHOUETTE_LABELS } from '@/lib/copy'
import { ErrorSheet } from '@/components/ErrorSheet'
import { StageList, type StageItemStatus } from './StageList'

interface RehearsalSheetProps {
  premise: string
  tone: Tone
  rehearsal: RehearsalState
  statuses: Record<RehearsalStageKey, StageItemStatus>
  onRetry: () => void
  onUseSeed: () => void
}

function BriefBlock({ brief }: { brief: Brief }) {
  return (
    <section className="rehearsal-block" aria-label={COPY.rehearsal.blockLabels.brief}>
      <p className="rehearsal-block__label">{COPY.rehearsal.blockLabels.brief}</p>
      <p className="rehearsal-brief">
        <span className="rehearsal-brief__title">《{brief.title}》</span>
        <span className="rehearsal-brief__genre">{brief.genre}</span>
        <span className="rehearsal-brief__logline">{brief.logline}</span>
      </p>
    </section>
  )
}

/** 选角卡：姓名、身份、欲望、声线、剪影；秘密只在导演视图出现，这里绝不渲染。 */
function CastBlock({ cast }: { cast: Cast }) {
  const fields = COPY.rehearsal.castFields
  return (
    <section className="rehearsal-block" aria-label={COPY.rehearsal.blockLabels.cast}>
      <p className="rehearsal-block__label">{COPY.rehearsal.blockLabels.cast}</p>
      <ul className="cast-cards">
        {cast.map((member) => (
          <li
            key={member.id}
            className="cast-card"
            data-silhouette={member.silhouette}
            style={{ borderTopColor: member.color }}
          >
            <h3 className="cast-card__name">
              <span>{member.name}</span>
              <span className="cast-card__role">{member.role}</span>
            </h3>
            <p className="cast-card__row">
              <b>{fields.identity}</b>
              {member.identity}
            </p>
            <p className="cast-card__row">
              <b>{fields.desire}</b>
              {member.desire}
            </p>
            <p className="cast-card__row">
              <b>{fields.voice}</b>
              {member.voice}
            </p>
            <span className="cast-card__silhouette">
              {COPY.rehearsal.silhouette} · {SILHOUETTE_LABELS[member.silhouette]}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function OutlineBlock({ outline }: { outline: Outline }) {
  return (
    <section className="rehearsal-block" aria-label={COPY.rehearsal.blockLabels.outline}>
      <p className="rehearsal-block__label">{COPY.rehearsal.blockLabels.outline}</p>
      <ol className="outline-list">
        {outline.acts.map((act) => (
          <li key={act.index} className="outline-item">
            <span className="outline-item__no">{COPY.stage.actNo(ACT_CN[act.index - 1])}</span>
            <span>
              <span className="outline-item__title">《{act.title}》</span> {act.goal}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** 中央的「排练单」：四阶段进度 + 已完成阶段的信息 + 失败时的「卡住了」。 */
export function RehearsalSheet({ premise, tone, rehearsal, statuses, onRetry, onUseSeed }: RehearsalSheetProps) {
  const failed = rehearsal.status === 'error'
  const stageLabel = COPY.rehearsal.stages.find((stage) => stage.key === rehearsal.stage)?.label ?? ''

  return (
    <article className="rehearsal-sheet" aria-label={COPY.rehearsal.sheetTitle}>
      <header className="rehearsal-sheet__head">
        <p className="rehearsal-sheet__kicker">{COPY.rehearsal.kicker}</p>
        <h1 className="rehearsal-sheet__title">{COPY.rehearsal.sheetTitle}</h1>
        <p className="rehearsal-sheet__premise">{premise}</p>
        <span className="rehearsal-sheet__tone">{tone}</span>
      </header>

      <StageList statuses={statuses} />

      {failed ? (
        <ErrorSheet
          className="rehearsal-sheet__error"
          title={COPY.rehearsal.stuck}
          error={rehearsal.error}
          where={`卡在「${stageLabel}」`}
          hint={COPY.errors.rehearsalHint}
          retryLabel={COPY.rehearsal.retry}
          onRetry={onRetry}
          seedLabel={COPY.rehearsal.useSeed}
          onUseSeed={onUseSeed}
        />
      ) : (
        <div className="rehearsal-sheet__detail">
          <p className="rehearsal-sheet__working" role="status">
            <span className="rehearsal-stage__dot" aria-hidden="true" />
            {COPY.rehearsal.working(stageLabel)}
          </p>
          {rehearsal.brief && <BriefBlock brief={rehearsal.brief} />}
          {rehearsal.cast && <CastBlock cast={rehearsal.cast} />}
          {rehearsal.outline && <OutlineBlock outline={rehearsal.outline} />}
        </div>
      )}
    </article>
  )
}
