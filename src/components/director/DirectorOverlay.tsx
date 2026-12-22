import { useCallback, useEffect, useRef } from 'react'
import { useStoryStore } from '@/store/useStoryStore'
import { COPY } from '@/lib/copy'
import { formatTraceMs, summarizeTrace } from '@/lib/trace'
import { classroomGuideFor } from '@/lib/classroomGuide'
import { CastPanel } from './CastPanel'
import { StateBars } from './StateBars'
import { StructureGraph } from './StructureGraph'
import { TraceTimeline } from './TraceTimeline'
import type { PendingTrace } from './TraceTimeline'

/**
 * 导演视图：任意阶段可开（D 键或「导演」按钮），右侧抽屉 + 舞台变暗。
 * 四区块：结构（三幕 / 节拍 / 选项 / 门控 / 结局分布）、角色（含秘密与声线）、状态（阈值线）、轨迹（生成记录）。
 * 只读；Esc 或点击遮罩关闭；打开时暂停打字（由 StageView 的 useTypewriter 处理）。
 */
export function DirectorOverlay() {
  const phase = useStoryStore((s) => s.phase)
  const story = useStoryStore((s) => s.story)
  const rehearsal = useStoryStore((s) => s.rehearsal)
  const interlude = useStoryStore((s) => s.interlude)
  const endingPending = useStoryStore((s) => s.endingPending)
  const tone = useStoryStore((s) => s.tone)
  const state = useStoryStore((s) => s.state)
  const path = useStoryStore((s) => s.path)
  const actIndex = useStoryStore((s) => s.actIndex)
  const trace = useStoryStore((s) => s.trace)
  const toggleDirector = useStoryStore((s) => s.toggleDirector)
  const closeRef = useRef<HTMLButtonElement>(null)

  const close = useCallback(() => toggleDirector(false), [toggleDirector])

  // 打开时把焦点移到关闭按钮；卸载时还给原来的元素
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    closeRef.current?.focus()
    return () => {
      if (previous && document.contains(previous)) previous.focus()
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        close()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [close])

  const inRehearsal = phase === 'rehearsal' && rehearsal !== null
  const brief = inRehearsal ? rehearsal.brief : story.brief
  const cast = inRehearsal ? rehearsal.cast : story.cast
  const outline = inRehearsal ? rehearsal.outline : story.outline
  const acts = inRehearsal ? [] : story.acts
  const mode = inRehearsal
    ? { key: 'rehearsal', label: COPY.director.modeRehearsal }
    : story.fallback
      ? { key: 'seed', label: COPY.director.modeSeed }
      : { key: 'generated', label: COPY.director.modeGenerated }

  let pending: PendingTrace | null = null
  if (inRehearsal && rehearsal.status === 'running') {
    pending =
      rehearsal.stage === 'act1'
        ? { stage: 'act', actIndex: 1 }
        : { stage: rehearsal.stage }
  } else if (phase === 'interlude' && interlude?.status === 'running') {
    pending = { stage: 'act', actIndex, draft: interlude.draft }
  } else if (phase === 'ending' && endingPending) {
    pending = { stage: 'ending' }
  }

  const classroomGuide = inRehearsal ? null : classroomGuideFor(story.id)
  const classroomQuestion = classroomGuide
    ? classroomGuide.questions[Math.max(0, Math.min(2, actIndex - 1))]
    : null
  const currentAct: 1 | 2 | 3 | null = phase === 'stage' || phase === 'interlude' ? actIndex : null
  const currentMode: 'playing' | 'writing' | null =
    phase === 'interlude' ? 'writing' : phase === 'stage' ? 'playing' : null

  const summary = summarizeTrace(trace)
  let lede = ''
  if (summary.count > 0) {
    lede = COPY.director.summary(summary.count, summary.repairs, formatTraceMs(summary.totalMs))
  } else if (story.fallback && !inRehearsal) {
    lede = COPY.director.summarySeed
  }

  let emptyText: string
  if (inRehearsal) emptyText = COPY.director.traceEmptyHome
  else if (story.fallback) emptyText = phase === 'home' ? COPY.director.traceEmptyHome : COPY.director.traceEmptySeed(story.brief.title)
  else emptyText = COPY.director.traceEmpty

  const title = brief?.title ?? null

  return (
    <div className="director" data-phase={phase}>
      <div className="director__backdrop" onClick={close} aria-hidden="true" />
      <aside
        className="director__drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="director-title"
        data-testid="director-drawer"
      >
        <header className="director__head">
          <div className="director__heading">
            <p className="director__kicker">{COPY.director.kicker}</p>
            <h2 id="director-title" className="director__title">
              {COPY.director.title}
              {title && <span className="director__play">《{title}》</span>}
            </h2>
            <p className="director__meta">
              <span className="director__mode" data-mode={mode.key}>
                {mode.label}
              </span>
              {brief && <span className="director__genre">{brief.genre}</span>}
              <span className="director__tone">{tone}</span>
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="director__close"
            aria-label={COPY.director.close}
            onClick={close}
          >
            <span aria-hidden="true">×</span>
          </button>
        </header>

        {(lede || pending) && (
          <p className="director__lede" role="status">
            {lede}
            {pending && <span className="director__lede-live">{COPY.director.live}</span>}
          </p>
        )}

        <div className="director__body">
          <section className="director-section director-section--structure" aria-label={COPY.director.structureTitle}>
            <header className="director-section__head">
              <h3 className="director-section__title">{COPY.director.structureTitle}</h3>
              <p className="director-section__hint">{COPY.director.structureHint}</p>
            </header>
            {outline ? (
              <StructureGraph
                outline={outline}
                acts={acts}
                state={state}
                path={path}
                currentAct={currentAct}
                currentMode={currentMode}
              />
            ) : (
              <p className="director-empty">{COPY.director.emptyOutline}</p>
            )}
          </section>

          <section className="director-section director-section--cast" aria-label={COPY.director.castTitle}>
            <header className="director-section__head">
              <h3 className="director-section__title">{COPY.director.castTitle}</h3>
              <p className="director-section__hint">{COPY.director.castHint}</p>
            </header>
            <CastPanel cast={cast} />
          </section>

          <section className="director-section director-section--state" aria-label={COPY.director.stateTitle}>
            <header className="director-section__head">
              <h3 className="director-section__title">{COPY.director.stateTitle}</h3>
              <p className="director-section__hint">{COPY.director.stateHint}</p>
            </header>
            <StateBars state={state} />
          </section>

          {classroomGuide && (
            <section className="director-section director-section--classroom" aria-label={COPY.director.classroomTitle}>
              <header className="director-section__head">
                <h3 className="director-section__title">{COPY.director.classroomTitle}</h3>
                <p className="director-section__hint">{COPY.director.classroomHint}</p>
              </header>
              <div className="director-classroom">
                <p className="director-classroom__civic">{classroomGuide.civic}</p>
                <p className="director-classroom__question">
                  <span>{COPY.director.classroomQuestion}</span>
                  {classroomQuestion}
                </p>
                <a
                  className="director-classroom__pack"
                  href={`/classroom-pack.html?lesson=${classroomGuide.lesson}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {COPY.director.classroomPack} ↗
                </a>
              </div>
            </section>
          )}

          <section className="director-section director-section--trace" aria-label={COPY.director.traceTitle}>
            <header className="director-section__head">
              <h3 className="director-section__title">{COPY.director.traceTitle}</h3>
              <p className="director-section__hint">{COPY.director.traceHint}</p>
            </header>
            <TraceTimeline trace={trace} pending={pending} emptyText={emptyText} />
          </section>
        </div>
      </aside>
    </div>
  )
}

export default DirectorOverlay
