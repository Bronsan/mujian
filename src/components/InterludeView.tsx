import { useEffect, useState } from 'react'
import { useStoryStore } from '@/store/useStoryStore'
import { ACT_CN, COPY } from '@/lib/copy'
import { buildDraftLines } from '@/lib/trace'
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
  const draft = interlude?.draft ?? ''
  const lines = buildDraftLines(draft)
  const lastLine = lines.reduce((acc, line, index) => (line ? index : acc), -1)
  const [phaseIndex, setPhaseIndex] = useState(0)
  const [elapsed, setElapsed] = useState(0)

  // 诚实的状态提示：空草稿 = 布景中（等首 token）；草稿增长 = 对词中（流式写入）；停止增长 1.2s = 走位中（收尾等待）
  useEffect(() => {
    if (failed) return
    if (!draft) {
      setPhaseIndex(0)
      return
    }
    setPhaseIndex(1)
    const timer = window.setTimeout(() => setPhaseIndex(2), 1200)
    return () => window.clearTimeout(timer)
  }, [draft, failed])

  // 真实耗时（只做展示，不伪造进度条）
  useEffect(() => {
    if (failed) return
    const startedAt = Date.now()
    setElapsed(0)
    const timer = window.setInterval(() => setElapsed((Date.now() - startedAt) / 1000), 200)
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
          <div className="interlude__meta">
            <p className="interlude__phase-note">{COPY.interlude.phaseNotes[phaseIndex]}</p>
            <span className="interlude__elapsed" aria-hidden="true">
              {elapsed.toFixed(1)} s
            </span>
          </div>
          {elapsed >= 10 && <p className="interlude__slow">{COPY.interlude.slow}</p>}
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
