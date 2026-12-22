import { useCallback, useEffect, useState } from 'react'
import { TIMING } from '@shared/constants'
import { useStoryStore } from '@/store/useStoryStore'
import { StateHUD } from '@/components/StateHUD'
import { DirectorToggle } from '@/components/director/DirectorToggle'
import { ActTitle } from '@/components/stage/ActTitle'
import { BeatPlayer } from '@/components/stage/BeatPlayer'
import { ChoicePanel } from '@/components/stage/ChoicePanel'
import { Scene } from '@/render/Scene'
import { visibleChoices } from '@/engine/state'
import { hashString } from '@/lib/hash'
import { ACT_CN, COPY } from '@/lib/copy'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { useTypewriter } from '@/hooks/useTypewriter'
import { isSpeechSupported, speakText, stopSpeaking } from '@/lib/speech'

export function StageView() {
  const story = useStoryStore((s) => s.story)
  const actIndex = useStoryStore((s) => s.actIndex)
  const beatIndex = useStoryStore((s) => s.beatIndex)
  const state = useStoryStore((s) => s.state)
  const choosing = useStoryStore((s) => s.choosing)
  const directorOpen = useStoryStore((s) => s.directorOpen)
  const skin = useStoryStore((s) => s.theme)
  const advanceBeat = useStoryStore((s) => s.advanceBeat)
  const choose = useStoryStore((s) => s.choose)

  const act = story.acts.find((item) => item.index === actIndex)
  const beat = act ? act.beats[Math.min(beatIndex, act.beats.length - 1)] : undefined

  const actId = act?.id ?? null
  const [titleActId, setTitleActId] = useState<string | null>(actId)
  const [lockedId, setLockedId] = useState<string | null>(null)
  const [speaking, setSpeaking] = useState(false)
  const [speechReady, setSpeechReady] = useState(false)
  const reducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    setSpeechReady(isSpeechSupported())
  }, [])

  // 换幕：重新显示幕标题卡，并清掉上一幕的点击锁
  useEffect(() => {
    setTitleActId(actId)
    setLockedId(null)
  }, [actId])

  const titleVisible = titleActId !== null
  useEffect(() => {
    if (titleActId === null) return
    const timer = setTimeout(() => setTitleActId(null), TIMING.actTitle)
    return () => clearTimeout(timer)
  }, [titleActId])

  const typingEnabled = !reducedMotion && !titleVisible
  // 导演视图打开时暂停打字（不暂停已生成的动画）；关闭后从停下的位置继续
  const { shown, done, skip } = useTypewriter(beat?.text ?? '', { enabled: typingEnabled, paused: directorOpen })

  const handleAdvance = useCallback(() => {
    if (directorOpen) return
    if (!act || !beat) return
    if (titleVisible) {
      setTitleActId(null)
      return
    }
    if (typingEnabled && !done) {
      skip()
      return
    }
    if (beatIndex < act.beats.length - 1) advanceBeat()
  }, [directorOpen, act, beat, titleVisible, typingEnabled, done, skip, beatIndex, advanceBeat])

  const handleChoose = useCallback(
    (choiceId: string) => {
      if (directorOpen) return
      if (lockedId !== null || choosing) return
      setLockedId(choiceId)
      choose(choiceId)
    },
    [directorOpen, lockedId, choosing, choose],
  )

  const isLastBeat = act !== undefined && beat !== undefined && beatIndex >= act.beats.length - 1
  const typing = typingEnabled && !done
  const showChoices = act !== undefined && isLastBeat && !typing && !titleVisible
  const choices = showChoices && act ? visibleChoices(act.choices, state) : []

  // 朗读：切拍 / 换幕 / 打开导演视图 / 进入选择时立即停止，不留后台声音
  useEffect(() => {
    stopSpeaking()
    setSpeaking(false)
  }, [actId, beat?.id])

  useEffect(() => {
    if (directorOpen || showChoices) {
      stopSpeaking()
      setSpeaking(false)
    }
  }, [directorOpen, showChoices])

  useEffect(() => () => stopSpeaking(), [])

  const handleSpeak = useCallback(() => {
    if (!beat) return
    if (speaking) {
      stopSpeaking()
      setSpeaking(false)
      return
    }
    const ok = speakText(beat.text, () => setSpeaking(false))
    setSpeaking(ok)
  }, [beat, speaking])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (directorOpen) return
      const target = event.target
      const tag = target instanceof HTMLElement ? target.tagName : ''
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (target instanceof HTMLElement && target.isContentEditable) return
      if (event.repeat) return
      if (event.code === 'Space') {
        if (tag === 'BUTTON') return
        event.preventDefault()
        handleAdvance()
        return
      }
      if (event.code === 'Enter' || event.code === 'NumpadEnter') {
        if (tag === 'BUTTON' || tag === 'A') return
        event.preventDefault()
        handleAdvance()
        return
      }
      if (showChoices && lockedId === null && !choosing) {
        const slot = event.key === '1' ? 0 : event.key === '2' ? 1 : event.key === '3' ? 2 : -1
        const choice = slot >= 0 ? choices[slot] : undefined
        if (choice) {
          event.preventDefault()
          handleChoose(choice.id)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [directorOpen, handleAdvance, handleChoose, showChoices, lockedId, choosing, choices])

  if (!act || !beat) {
    return <p className="stage__missing">找不到第 {actIndex} 幕的内容。</p>
  }

  const speakerId = beat.kind === 'dialogue' ? beat.speaker : null
  const playerPresent = beat.kind !== 'dialogue'
  const variantSeed = hashString(`${story.id}:${act.id}`)
  const frameInteractive = !titleVisible && !typing && !isLastBeat

  return (
    <section className="stage" aria-label="舞台">
      <header className="stage__bar">
        <h1 className="stage__bar-title">
          <span className="stage__act-no">{COPY.stage.actNo(ACT_CN[act.index - 1])}</span>
          <span className="stage__of">{COPY.stage.ofTotal}</span>
          <span className="stage__bar-sep" aria-hidden="true">
            ·
          </span>
          <span className="stage__play-title">{story.brief.title}</span>
        </h1>
        <div className="stage__bar-side">
          <StateHUD state={state} />
          <DirectorToggle className="stage__director" />
        </div>
      </header>

      <div
        className={`stage__frame${frameInteractive ? ' stage__frame--advance' : ''}`}
        onClick={handleAdvance}
        aria-label={`${act.title} 场景`}
      >
        <Scene
          key={act.id}
          spec={act.scene}
          cast={story.cast}
          speakerId={speakerId}
          playerPresent={playerPresent}
          variantSeed={variantSeed}
          skin={skin}
        />
        <div className="stage__curtain stage__curtain--left" aria-hidden="true" />
        <div className="stage__curtain stage__curtain--right" aria-hidden="true" />
        {titleVisible && <ActTitle act={act} />}
        <div className="stage__caption" aria-live="polite" aria-atomic="true">
          <div className="stage__beat-zone" key={beat.id}>
            <BeatPlayer beat={beat} cast={story.cast} text={shown} typing={typing} />
          </div>
          <div className="stage__caption-side" aria-hidden="true">
            {!typing && !titleVisible && !isLastBeat && <span className="stage__next">{COPY.stage.next}</span>}
            <span className="stage__counter">
              {beatIndex + 1} / {act.beats.length}
            </span>
            <span className="stage__progress" aria-hidden="true">
              <i style={{ transform: `scaleX(${(beatIndex + 1) / act.beats.length})` }} />
            </span>
          </div>
        </div>
      </div>

      <div className="stage__below">
        {showChoices ? (
          <ChoicePanel
            choices={choices}
            locked={choosing || lockedId !== null}
            lockedId={lockedId}
            onChoose={handleChoose}
          />
        ) : (
          <div className="stage__hintrow">
            <p className="stage__hint">{typing ? COPY.stage.hintTyping : COPY.stage.hintContinue}</p>
            {speechReady && (
              <button
                type="button"
                className="stage__speak"
                aria-pressed={speaking}
                onClick={handleSpeak}
              >
                <span aria-hidden="true" className="stage__speak-icon">
                  {speaking ? '■' : '▶'}
                </span>
                {speaking ? COPY.stage.stopSpeak : COPY.stage.speak}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
