import type { ReactNode } from 'react'
import type { AppError } from '@/store/useStoryStore'
import { COPY } from '@/lib/copy'

export interface ErrorSheetProps {
  /** 小标签（例如幕次） */
  kicker?: string
  title: string
  error: AppError | null
  /** 卡在哪一步：例如「卡在「选角」」 */
  where?: string
  /** 出口提示：可以重试，或改用预置剧目从第一幕重新开始 */
  hint?: string
  retryLabel: string
  onRetry: () => void
  seedLabel: string
  onUseSeed: () => void
  /** 额外操作（例如取消排练） */
  extra?: ReactNode
  className?: string
}

/**
 * 可复用的错误卡（排练失败 / 幕间失败共用）：
 * 标题、错误信息、错误码、卡住的阶段、出口提示，以及「重试」与「用预置剧目继续」。
 */
export function ErrorSheet({
  kicker,
  title,
  error,
  where,
  hint,
  retryLabel,
  onRetry,
  seedLabel,
  onUseSeed,
  extra,
  className,
}: ErrorSheetProps) {
  const classes = ['error-sheet', className].filter(Boolean).join(' ')
  return (
    <div className={classes} role="alert">
      {kicker && <p className="error-sheet__kicker">{kicker}</p>}
      <h2 className="error-sheet__title">{title}</h2>
      <p className="error-sheet__message">{error?.message ?? COPY.errors.unknown}</p>
      {error?.detail && error.detail.length > 0 && (
        <ul className="error-sheet__detail">
          {error.detail.map((line, index) => (
            <li key={index}>{line}</li>
          ))}
        </ul>
      )}
      {error && (
        <p className="error-sheet__code">
          {COPY.errors.codeLabel} · {error.code}
        </p>
      )}
      {where && <p className="error-sheet__where">{where}</p>}
      {hint && <p className="error-sheet__hint">{hint}</p>}
      <div className="error-sheet__actions">
        <button type="button" className="btn btn--primary error-sheet__retry" onClick={onRetry}>
          {retryLabel}
        </button>
        <button type="button" className="btn btn--secondary error-sheet__seed" onClick={onUseSeed}>
          {seedLabel}
        </button>
        {extra}
      </div>
    </div>
  )
}
