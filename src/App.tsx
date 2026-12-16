import { lazy, Suspense, useEffect, useRef } from 'react'
import { HomeView } from '@/components/home/HomeView'
import { RehearsalView } from '@/components/rehearsal/RehearsalView'
import { StageView } from '@/components/StageView'
import { InterludeView } from '@/components/InterludeView'
import { EndingView } from '@/components/EndingView'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { useStoryStore } from '@/store/useStoryStore'
import { COPY } from '@/lib/copy'
import { applyTheme } from '@/lib/settings'

/** 导演视图按需加载（独立分包，不在首屏主包里） */
const DirectorOverlay = lazy(() =>
  import('@/components/director/DirectorOverlay').then((module) => ({ default: module.DirectorOverlay })),
)

function titleFor(phase: string, storyTitle: string): string {
  const brand = `${COPY.brand.name} ${COPY.brand.latin}`
  if (phase === 'home') return `${brand} · ${COPY.brand.subtitle}`
  if (phase === 'rehearsal') return `${brand} · 排练中`
  return `${brand} · ${storyTitle}`
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT'
}

/** 可编辑 / 可选中区域：输入框、文本域、contenteditable 与显式 .selectable */
function isSelectableTarget(target: EventTarget | null): boolean {
  const element = target instanceof Element ? target : target instanceof Node ? target.parentElement : null
  if (!element) return false
  return Boolean(element.closest('input, textarea, select, [contenteditable="true"], .selectable'))
}

/** 全局快捷键 D：任意阶段开关导演视图（输入框里、修饰键组合、其它模态打开时不响应）。 */
function isDirectorShortcut(event: KeyboardEvent): boolean {
  if (event.repeat) return false
  if (event.ctrlKey || event.metaKey || event.altKey) return false
  if (event.code === 'KeyD') return true
  return event.key.toLowerCase() === 'd'
}

export default function App() {
  const phase = useStoryStore((s) => s.phase)
  const notice = useStoryStore((s) => s.notice)
  const clearNotice = useStoryStore((s) => s.clearNotice)
  const storyTitle = useStoryStore((s) => s.story.brief.title)
  const sessionDiscarded = useStoryStore((s) => s.sessionDiscarded)
  const notify = useStoryStore((s) => s.notify)
  const directorOpen = useStoryStore((s) => s.directorOpen)
  const toggleDirector = useStoryStore((s) => s.toggleDirector)
  const theme = useStoryStore((s) => s.theme)
  const discardNoticeShown = useRef(false)

  useEffect(() => {
    document.title = titleFor(phase, storyTitle)
  }, [phase, storyTitle])

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  useEffect(() => {
    if (sessionDiscarded && !discardNoticeShown.current) {
      discardNoticeShown.current = true
      notify(COPY.notices.sessionDiscarded)
    }
  }, [sessionDiscarded, notify])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (!isDirectorShortcut(event)) return
      if (isTypingTarget(event.target)) return
      const state = useStoryStore.getState()
      if (!state.directorOpen && document.querySelector('[role="dialog"][aria-modal="true"]')) return
      event.preventDefault()
      state.toggleDirector()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // 页面文字不可选中：除了输入框 / 文本域 / contenteditable / .selectable 之外，
  // 阻止拖选（selectstart）、Ctrl/⌘+A 全选与复制非编辑区文本（含 SVG 文本）。
  useEffect(() => {
    const onSelectStart = (event: Event): void => {
      if (!isSelectableTarget(event.target)) event.preventDefault()
    }
    const onSelectKey = (event: KeyboardEvent): void => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return
      if (event.key.toLowerCase() !== 'a') return
      if (isSelectableTarget(event.target)) return
      event.preventDefault()
    }
    const onCopy = (event: ClipboardEvent): void => {
      if (isSelectableTarget(event.target)) return
      const selection = window.getSelection()
      if (!selection || selection.isCollapsed) return
      const anchor = selection.anchorNode
      const element = anchor instanceof Element ? anchor : anchor?.parentElement ?? null
      if (!element || !isSelectableTarget(element)) event.preventDefault()
    }
    document.addEventListener('selectstart', onSelectStart, true)
    document.addEventListener('keydown', onSelectKey, true)
    document.addEventListener('copy', onCopy, true)
    return () => {
      document.removeEventListener('selectstart', onSelectStart, true)
      document.removeEventListener('keydown', onSelectKey, true)
      document.removeEventListener('copy', onCopy, true)
    }
  }, [])

  return (
    <div className={`app app--${phase}${directorOpen ? ' app--director' : ''}`}>
      <div className="app__view" aria-hidden={directorOpen || undefined}>
        <ErrorBoundary key={phase} onHome={() => useStoryStore.getState().reset()}>
          {phase === 'home' && <HomeView />}
          {phase === 'rehearsal' && <RehearsalView />}
          {phase === 'stage' && <StageView />}
          {phase === 'interlude' && <InterludeView />}
          {phase === 'ending' && <EndingView />}
        </ErrorBoundary>
      </div>
      {directorOpen && (
        <ErrorBoundary
          key="director"
          title={COPY.errors.directorBoundaryTitle}
          onHome={() => toggleDirector(false)}
          homeLabel={COPY.director.close}
        >
          <Suspense fallback={null}>
            <DirectorOverlay />
          </Suspense>
        </ErrorBoundary>
      )}
      {notice && (
        <div className="toast" role="status" onClick={clearNotice}>
          {notice}
        </div>
      )}
    </div>
  )
}
