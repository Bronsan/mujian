import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { COPY } from '@/lib/copy'

export interface ErrorScreenProps {
  title?: string
  message: string
  onRetry?: () => void
  onHome?: () => void
  retryLabel?: string
  homeLabel?: string
}

/** 整屏兜底页：渲染出错时显示「舞台出了点状况」+ 重试 / 回首页。 */
export function ErrorScreen({
  title = COPY.errors.boundaryTitle,
  message,
  onRetry,
  onHome,
  retryLabel = COPY.errors.retry,
  homeLabel = COPY.errors.home,
}: ErrorScreenProps) {
  return (
    <div className="error-screen" role="alert">
      <p className="error-screen__kicker">
        {COPY.brand.name} {COPY.brand.latin}
      </p>
      <h1 className="error-screen__title">{title}</h1>
      <p className="error-screen__message">{message}</p>
      {(onRetry || onHome) && (
        <div className="error-screen__actions">
          {onRetry && (
            <button type="button" className="btn btn--primary error-screen__retry" onClick={onRetry}>
              {retryLabel}
            </button>
          )}
          {onHome && (
            <button type="button" className="btn btn--secondary error-screen__home" onClick={onHome}>
              {homeLabel}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export interface ErrorBoundaryProps {
  children: ReactNode
  /** 兜底页标题，默认「舞台出了点状况」 */
  title?: string
  /** 点「回首页」时执行；不传时显示「重新载入」按钮（整页刷新） */
  onHome?: () => void
  /** 「回首页」按钮文案，默认「回首页」 */
  homeLabel?: string
}

interface ErrorBoundaryState {
  error: Error | null
}

/** 包裹每个 phase（以及导演视图）：渲染出错时显示兜底页，支持重试（清除错误重新渲染）或回首页。 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('幕间渲染出错', error, info)
  }

  private handleRetry = (): void => {
    this.setState({ error: null })
  }

  private handleHome = (): void => {
    const { onHome } = this.props
    this.setState({ error: null })
    onHome?.()
  }

  render(): ReactNode {
    if (this.state.error) {
      const message = this.state.error.message || COPY.errors.unknown
      return (
        <ErrorScreen
          title={this.props.title}
          message={message}
          onRetry={this.handleRetry}
          onHome={this.props.onHome ? this.handleHome : undefined}
          homeLabel={this.props.homeLabel}
        />
      )
    }
    return this.props.children
  }
}
