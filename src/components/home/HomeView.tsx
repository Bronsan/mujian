import { useCallback, useState } from 'react'
import { PREMISE_MAX } from '@shared/constants'
import { useStoryStore } from '@/store/useStoryStore'
import { COPY } from '@/lib/copy'
import { isStaticDemo } from '@/lib/static-mode'
import { SettingsSheet } from '@/components/SettingsSheet'
import { DirectorToggle } from '@/components/director/DirectorToggle'
import { PremiseComposer } from './PremiseComposer'
import { ExampleChips } from './ExampleChips'
import { TonePicker } from './TonePicker'
import { ResumeBar } from './ResumeBar'

/** 首页：竖排大字「幕间」+ 前提输入 / 示例 / 基调 / 开演。 */
export function HomeView() {
  const premise = useStoryStore((s) => s.premise)
  const tone = useStoryStore((s) => s.tone)
  const setPremise = useStoryStore((s) => s.setPremise)
  const setTone = useStoryStore((s) => s.setTone)
  const start = useStoryStore((s) => s.start)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const trimmedLength = premise.trim().length
  const canStart = trimmedLength >= 1 && premise.trim().length <= PREMISE_MAX

  const handleStart = () => {
    if (!canStart) return
    void start(premise, tone)
  }

  const closeSettings = useCallback(() => setSettingsOpen(false), [])

  return (
    <section className="home" aria-label="首页">
      <div className="home__beam" aria-hidden="true" />
      <div className="home__dust" aria-hidden="true" />
      <ResumeBar />

      <header className="home__title-block">
        <h1 className="home__title">{COPY.brand.name}</h1>
        <p className="home__latin" aria-hidden="true">
          {COPY.brand.latin}
        </p>
      </header>

      <div className="home__panel">
        <PremiseComposer value={premise} onChange={setPremise} onSubmit={handleStart} canSubmit={canStart} />
        <ExampleChips onPick={setPremise} selected={premise} />
        <TonePicker value={tone} onChange={setTone} />
        <button type="button" className="btn btn--primary home__start" disabled={!canStart} onClick={handleStart}>
          {COPY.home.start}
        </button>
        {!canStart && <p className="home__hint">{COPY.home.emptyHint}</p>}
        {isStaticDemo() && <p className="home__static-note">{COPY.home.staticNote}</p>}
      </div>

      <footer className="home__footer">
        <p className="home__subtitle">{COPY.brand.subtitle}</p>
        <p className="home__note">{COPY.brand.contentNote}</p>
        <div className="home__footer-actions">
          <DirectorToggle className="home__director" />
          <button type="button" className="btn btn--ghost home__settings" onClick={() => setSettingsOpen(true)}>
            {COPY.home.settings}
          </button>
        </div>
      </footer>

      <SettingsSheet open={settingsOpen} onClose={closeSettings} />
    </section>
  )
}
