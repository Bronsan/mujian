import type { TraceEntry, TraceStage } from '@shared/schema'
import { COPY } from '@/lib/copy'
import { formatTraceMs, traceOutcomeLabel, traceStageLabel } from '@/lib/trace'

/** 正在进行中的一次生成（尚未写入 trace）：排练阶段、幕间写幕、等待结局。 */
export interface PendingTrace {
  stage: TraceStage
  actIndex?: 1 | 2 | 3
  /** 幕间实时草稿（原始流式输出末尾），只展示尾部一小段 */
  draft?: string
}

interface TraceTimelineProps {
  trace: readonly TraceEntry[]
  pending?: PendingTrace | null
  /** 没有轨迹也没有进行中任务时的空态文案 */
  emptyText: string
}

const DRAFT_TAIL = 96

function pad2(value: number): string {
  return value < 10 ? `0${value}` : `${value}`
}

/** 本地时间 HH:MM:SS。 */
export function formatTraceClock(at: number): string {
  const date = new Date(at)
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`
}

/** 进行中行的标题：正在读本 / 选角 / 分幕 / 写第 N 幕 / 写结局。 */
export function pendingTraceLabel(pending: PendingTrace): string {
  if (pending.stage === 'brief') return COPY.director.pendingBrief
  if (pending.stage === 'cast') return COPY.director.pendingCast
  if (pending.stage === 'outline') return COPY.director.pendingOutline
  if (pending.stage === 'ending') return COPY.director.pendingEnding
  const cn = pending.actIndex !== undefined ? ['一', '二', '三'][pending.actIndex - 1] : undefined
  return cn ? COPY.director.pendingAct(cn) : COPY.director.pendingAct('')
}

function draftTail(draft: string): string {
  const clean = draft.replace(/[\u0000-\u001f\s]+/g, ' ').trim()
  if (clean.length <= DRAFT_TAIL) return clean
  return clean.slice(-DRAFT_TAIL)
}

/**
 * 轨迹时间线：每次生成的阶段、耗时、重试次数、模型与原始输出摘要；最新在上。
 * 最顶部的「进行中」行实时反映排练 / 幕间 / 等待结局。
 */
export function TraceTimeline({ trace, pending, emptyText }: TraceTimelineProps) {
  const items = [...trace].reverse()
  const draft = pending?.draft ? draftTail(pending.draft) : ''

  return (
    <div className="director-trace">
      {pending && (
        <div className="trace-live" role="status" data-stage={pending.stage}>
          <span className="trace-live__dot" aria-hidden="true" />
          <span className="trace-live__label">{pendingTraceLabel(pending)}</span>
          <span className="trace-live__tag">{COPY.director.live}</span>
          {draft && <code className="trace-live__draft">{draft}</code>}
        </div>
      )}
      {items.length === 0 && !pending ? (
        <p className="director-empty">{emptyText}</p>
      ) : (
        <ol className="trace-list">
          {items.map((entry) => {
            const retries = Math.max(0, entry.attempts - 1)
            return (
              <li key={entry.id} className="trace-item" data-outcome={entry.outcome} data-stage={entry.stage}>
                <div className="trace-item__head">
                  <span className="trace-item__stage">{traceStageLabel(entry.stage, entry.actIndex)}</span>
                  <span className="trace-item__outcome">{traceOutcomeLabel(entry)}</span>
                  <span className="trace-item__ms">{formatTraceMs(entry.ms)}</span>
                </div>
                <p className="trace-item__meta">
                  <span className="trace-item__retries">{COPY.director.retries(retries)}</span>
                  {entry.model && <span className="trace-item__model">{entry.model}</span>}
                  {entry.promptVersion && <span className="trace-item__prompt">prompt {entry.promptVersion}</span>}
                  <span className="trace-item__time">{formatTraceClock(entry.at)}</span>
                </p>
                {entry.excerpt && (
                  <code className="trace-item__excerpt" aria-label={COPY.director.excerptLabel}>
                    {entry.excerpt}
                  </code>
                )}
                {entry.error && <p className="trace-item__error">{entry.error}</p>}
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
