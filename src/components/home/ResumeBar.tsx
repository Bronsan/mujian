import { useStoryStore } from '@/store/useStoryStore'
import { COPY } from '@/lib/copy'

/**
 * 首页顶部细条：检测到本地存档（interlude.session.v1）时出现。
 * - 未演完（stage / interlude）：上一场还没演完 · 继续
 * - 已落幕（ending）：重看结局 / 再来一部
 * localStorage 不可用时读不到存档，整条不渲染（继续入口自然禁用）。
 */
export function ResumeBar() {
  const saved = useStoryStore((s) => s.saved)
  const resume = useStoryStore((s) => s.resume)
  const reset = useStoryStore((s) => s.reset)

  if (!saved) return null

  const title = saved.story.brief.title
  const finished = saved.runtime.phase === 'ending'

  if (finished) {
    return (
      <div className="resume-bar resume-bar--finished" role="region" aria-label={COPY.home.resumeLabel}>
        <p className="resume-bar__text">
          <span className="resume-bar__title">《{title}》</span>
          <span className="resume-bar__state">{COPY.home.resumeFinished}</span>
        </p>
        <div className="resume-bar__actions">
          <button type="button" className="resume-bar__btn resume-bar__btn--primary" onClick={resume}>
            {COPY.home.resumeRewatch}
          </button>
          <button type="button" className="resume-bar__btn" onClick={reset}>
            {COPY.home.resumeAgain}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="resume-bar" role="region" aria-label={COPY.home.resumeLabel}>
      <button type="button" className="resume-bar__main" onClick={resume}>
        <span className="resume-bar__title">《{title}》</span>
        <span className="resume-bar__state">{COPY.home.resumeUnfinished}</span>
      </button>
    </div>
  )
}
