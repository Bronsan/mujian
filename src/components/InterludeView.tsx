import { useEffect, useState } from 'react'
import { useStoryStore } from '@/store/useStoryStore'
import { ACT_CN, COPY } from '@/lib/copy'
import { buildTraceLines } from '@/lib/trace'
import { ErrorSheet } from '@/components/ErrorSheet'
import { DirectorToggle } from '@/components/director/DirectorToggle'

/** 幕间：幕布从两侧合拢，中央显示「幕间 · 第 N 幕编写中」与三行实时轨迹；失败时给重试 / 预置剧目。 */
export function InterludeView() {
  const actIndex = useStoryStore((s) => s.actIndex)
  const interlude = useStoryStore((s) => s.interlude)
  const retryAct = useStoryStore((s) => s.retryAct)
  const useSeedFallback = useStoryStore((s) => s.useSeedFallback)
  const failed = interlude?.status === 'error'
  const actCn = ACT_CN[actIndex - 1]
  const lines = buildTraceLines(interlude?.draft ?? '')
  const lastLine = lines.reduce((acc, line, index) => (line ? index : acc), -1)
  const [phaseIndex, setPhaseIndex] = useState(0)

  // 拟剧场化的分阶段提示：布景中 → 对词中 → 走位中（让等待期也有节奏与状态）
  useEffect(() => {
    if (failed) return
    const timer = window.setInterval(() => {
      setPhaseIndex((index) => (index + 1) % COPY.interlude.phases.length)
    }, 1600)
    return () => window.clearInterval(timer)
  }, [failed])

  return (
    <section className={`interlude${failed ? ' interlude--error' : ''}`} aria-label="幕间">
      <div className="curtain curtain--left" aria-hidden="true" />
      <div className="curtain curtain--right" aria-hidden="true" />
      <DirectorToggle className="interlude__director" />
      {failed ? (
        <ErrorSheet
          className="interlude__error"
          kicker={COPY.stage.actNo(actCn)}
          title={COPY.interlude.failed}
          error={interlude?.error ?? null}
          hint={COPY.errors.interludeHint}
          retryLabel={COPY.interlude.retry}
          onRetry={() => {
            void retryAct()
          }}
          seedLabel={COPY.interlude.useSeed}
          onUseSeed={useSeedFallback}
        />
      ) : (
        <div className="interlude__stage" role="status" aria-live="polite">
          <h2 className="interlude__title">{COPY.interlude.title(actCn)}</h2>
          <ol className="interlude__phases" aria-hidden="true">
            {COPY.interlude.phases.map((phase, index) => (
              <li
                key={phase}
                className={index === phaseIndex ? 'is-on' : index < phaseIndex ? 'is-done' : undefined}
              >
                <i />
                {phase}
              </li>
            ))}
          </ol>
          <div className="interlude__trace" aria-hidden="true">
            {lines.map((line, index) => (
              <span className="interlude__trace-line" key={index}>
                {line || ' '}
                {index === lastLine && <span className="interlude__cursor" />}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
