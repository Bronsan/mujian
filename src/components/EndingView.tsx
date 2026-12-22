import { useEffect, useRef, useState } from 'react'
import { useStoryStore } from '@/store/useStoryStore'
import { BeatView } from '@/components/BeatView'
import { StateHUD } from '@/components/StateHUD'
import { DirectorToggle } from '@/components/director/DirectorToggle'
import { HoloCard } from '@/components/HoloCard'
import { Scene } from '@/render/Scene'
import { EndingCard } from '@/components/ending/EndingCard'
import { PosterFrame } from '@/components/ending/PosterFrame'
import { StateChart } from '@/components/ending/StateChart'
import { ChoiceTrail } from '@/components/ending/ChoiceTrail'
import { COPY } from '@/lib/copy'
import { downloadDataUrl, nextPaint, posterFileName, renderPosterPng } from '@/lib/poster'
import { hashString } from '@/lib/hash'
import { addToCollection } from '@/lib/collection'
import { buildShareText, copyText } from '@/lib/share'

/**
 * 预置剧目《夜半琴声》的专属全息结局卡。
 * 生成剧目的结局奖励卡用 SceneSpec 路线（ending.scene）在同位置渲染。
 */
const HOLO_KITS: Record<string, { kit: string; title: string }> = {
  'seed-night-piano': { kit: 'holo/night-rain-piano', title: '夜半琴声' },
}

export function EndingView() {
  const story = useStoryStore((s) => s.story)
  const ending = useStoryStore((s) => s.ending)
  const endingPending = useStoryStore((s) => s.endingPending)
  const state = useStoryStore((s) => s.state)
  const path = useStoryStore((s) => s.path)
  const restart = useStoryStore((s) => s.restart)
  const reset = useStoryStore((s) => s.reset)
  const notify = useStoryStore((s) => s.notify)
  const skin = useStoryStore((s) => s.theme)

  const hostRef = useRef<HTMLDivElement>(null)
  const [exporting, setExporting] = useState(false)
  const [posterMounted, setPosterMounted] = useState(false)

  // 抵达结局即记入结局收藏（按「剧目·结局」去重），仅本机 localStorage，失败静默
  useEffect(() => {
    if (endingPending || !ending) return
    addToCollection({ story: story.brief.title, ending: ending.title, archetype: ending.archetype })
  }, [endingPending, ending, story.brief.title])

  if (endingPending) {
    return (
      <section className="ending-curtain" aria-label={COPY.ending.pending} role="status">
        <div className="curtain curtain--left" aria-hidden="true" />
        <div className="curtain curtain--right" aria-hidden="true" />
        <div className="ending-curtain__card">
          <p className="ending-curtain__title">{COPY.ending.pending}</p>
        </div>
        <DirectorToggle className="ending-curtain__director" />
      </section>
    )
  }

  if (!ending) {
    return (
      <section className="ending">
        <p>{COPY.ending.noEnding}</p>
        <div className="ending__actions">
          <DirectorToggle className="ending__director" />
          <button type="button" className="btn btn--secondary" onClick={reset}>
            {COPY.ending.changeStory}
          </button>
        </div>
      </section>
    )
  }

  const holo = HOLO_KITS[story.id]
  const showResourceNote = story.brief.genre === '校园心理' || Boolean(story.brief.contentNote)

  const handleShare = async (): Promise<void> => {
    const ok = await copyText(buildShareText(story.brief.title, ending.title, ending.quote))
    notify(ok ? COPY.ending.shareCopied : COPY.ending.shareFailed)
  }

  const handleSavePoster = async (): Promise<void> => {
    if (exporting) return
    setExporting(true)
    setPosterMounted(true)
    try {
      await nextPaint()
      const host = hostRef.current
      if (!host) throw new Error('poster host missing')
      const dataUrl = await renderPosterPng(host)
      downloadDataUrl(dataUrl, posterFileName(story.brief.title, ending.title))
      notify(COPY.ending.posterSaved)
    } catch {
      notify(COPY.ending.posterFailed)
    } finally {
      setExporting(false)
      setPosterMounted(false)
    }
  }

  return (
    <section className={`ending${holo ? ' ending--reward' : ''}`} aria-label="结局">
      {holo && (
        <aside className="ending__reward" aria-label={COPY.ending.rewardLabel}>
          <p className="ending__reward-label">
            {COPY.ending.rewardLabel} · {ending.title}
          </p>
          <HoloCard kit={holo.kit} title={holo.title} />
        </aside>
      )}

      <div className="ending__content">
        {!holo && (
          <aside className="ending__reward ending__reward--scene" aria-label={COPY.ending.rewardLabel}>
            <p className="ending__reward-label">
              {COPY.ending.rewardLabel} · {ending.title}
            </p>
            <div className="ending-reward-card">
              <Scene
                spec={ending.scene}
                cast={story.cast}
                speakerId={null}
                playerPresent
                variantSeed={hashString(`${story.id}:ending:${ending.id}`)}
                paused
                skin={skin === 'newspaper' ? 'newspaper' : 'theatre'}
                className="ending-reward-card__scene"
              />
              <p className="ending-reward-card__caption">
                {ending.archetype} · {story.brief.title}
              </p>
            </div>
          </aside>
        )}

        <div className="ending__hero">
          <EndingCard story={story} ending={ending} />
          <aside className="ending__trend" aria-label={COPY.ending.trendTitle}>
            <h2 className="ending__trend-title">{COPY.ending.trendTitle}</h2>
            <StateChart path={path} state={state} variant={skin === 'newspaper' ? 'paper' : 'screen'} />
          </aside>
        </div>

        <ChoiceTrail path={path} />

        <div className="ending__beats">
          {ending.beats.map((beat) => (
            <BeatView key={beat.id} beat={beat} cast={story.cast} />
          ))}
        </div>

        {showResourceNote && <p className="ending__resource">{COPY.ending.resourceNote}</p>}

        <footer className="ending__footer">
          <StateHUD state={state} />
          <div className="ending__actions">
            <button
              type="button"
              className="btn btn--primary ending__save"
              disabled={exporting}
              aria-busy={exporting}
              onClick={() => {
                void handleSavePoster()
              }}
            >
              {exporting ? COPY.ending.savingPoster : COPY.ending.savePoster}
            </button>
            <button
              type="button"
              className="btn btn--secondary ending__share"
              onClick={() => {
                void handleShare()
              }}
            >
              {COPY.ending.share}
            </button>
            <button type="button" className="btn btn--secondary" onClick={restart}>
              {COPY.ending.replay}
            </button>
            <button type="button" className="btn btn--secondary" onClick={reset}>
              {COPY.ending.changeStory}
            </button>
            <DirectorToggle className="ending__director" />
          </div>
        </footer>
      </div>

      {posterMounted && (
        <div className="poster-stage" aria-hidden="true">
          <div className="poster-host" ref={hostRef} data-poster-host>
            <PosterFrame story={story} ending={ending} path={path} state={state} />
          </div>
        </div>
      )}
    </section>
  )
}
