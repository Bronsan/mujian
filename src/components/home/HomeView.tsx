import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react'
import { PREMISE_MAX } from '@shared/constants'
import { useStoryStore } from '@/store/useStoryStore'
import { COPY } from '@/lib/copy'
import { isStaticDemo } from '@/lib/static-mode'
import { SEED_LIBRARY } from '@/lib/seed'
import { readCollection, summarizeCollection } from '@/lib/collection'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { SettingsSheet } from '@/components/SettingsSheet'
import { DirectorToggle } from '@/components/director/DirectorToggle'
import { PremiseComposer } from './PremiseComposer'
import { ExampleChips } from './ExampleChips'
import { TonePicker } from './TonePicker'
import { ResumeBar } from './ResumeBar'
import { HomePreview } from './HomePreview'

const SEED_SWATCHES = ['blue', 'ochre', 'green', 'red', 'violet'] as const

const STEPS = [
  { no: '01', label: '写一句前提' },
  { no: '02', label: '从示例挑一句' },
  { no: '03', label: '选一下基调' },
  { no: '04', label: '开演' },
] as const

const FEATURES = [
  {
    no: '01',
    title: '渐进式生成',
    body: '第一幕开演前只写读本、选角、分幕；第二、三幕与结局都在你选完之后才请求，请求带着全部历史选择与状态。不是预置分支，也不是一次写完。',
  },
  {
    no: '02',
    title: '状态真的会起作用',
    body: '信任 / 压力 / 真相三个隐藏值决定门控与结局：上一幕攒够了，下一幕才会出现带火漆印的解锁选项；终局由状态判定原型，不靠随机抽。',
  },
  {
    no: '03',
    title: '纸剧场实时布景',
    body: '模型只输出 SceneSpec；天空、地点、道具、灯光、角色、特效与外框七层 SVG 确定性渲染。10 个地点、5 套调色、5 个时间与 5 种氛围，不发一次生图请求——语文课堂也能把《岳阳楼记》排成一出戏。',
  },
] as const

const NUMBERS = [
  { value: '05', label: '部内置剧目' },
  { value: '03', label: '幕固定结构' },
  { value: '04', label: '种结局原型' },
  { value: '10', label: '个地点预设' },
  { value: '383', label: '项自动化测试' },
] as const

/** 首页：Ink & Ivory 编辑台（Winc 式）——居中编辑部式的开场 + 可动的「剧目工作台」窗口。 */
export function HomeView() {
  const premise = useStoryStore((s) => s.premise)
  const tone = useStoryStore((s) => s.tone)
  const setPremise = useStoryStore((s) => s.setPremise)
  const setTone = useStoryStore((s) => s.setTone)
  const start = useStoryStore((s) => s.start)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [navHidden, setNavHidden] = useState(false)
  const [collection, setCollection] = useState({ total: 0, stories: 0 })
  const rootRef = useRef<HTMLElement>(null)
  const tiltRef = useRef<HTMLDivElement>(null)
  const tiltFrameRef = useRef<number | null>(null)
  const lastScrollRef = useRef(0)
  const reduced = usePrefersReducedMotion()

  const trimmedLength = premise.trim().length
  const canStart = trimmedLength >= 1 && premise.trim().length <= PREMISE_MAX

  const handleStart = () => {
    if (!canStart) return
    void start(premise, tone)
  }

  const closeSettings = useCallback(() => setSettingsOpen(false), [])

  // 本机结局收藏：回到首页时展示收藏进度，给玩家一个「再演一部」的理由
  useEffect(() => {
    setCollection(summarizeCollection(readCollection()))
  }, [])

  // 平滑滚到工作台并把焦点交给输入框（减少一步点击）
  const scrollToComposer = useCallback(() => {
    const input = document.getElementById('premise-input')
    if (input instanceof HTMLElement) input.focus({ preventScroll: true })
    document.getElementById('write')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
  }, [reduced])

  const focusComposer = useCallback(
    (event: ReactMouseEvent<HTMLAnchorElement>) => {
      event.preventDefault()
      scrollToComposer()
    },
    [scrollToComposer],
  )

  // 点击课堂课例：把课文前提填入工作台并滚过去（完整版会现场生成三幕幕布剧）
  const applyLesson = useCallback(
    (text: string) => {
      setPremise(text)
      scrollToComposer()
    },
    [scrollToComposer, setPremise],
  )

  // 顶栏滚动时变为半透明毛玻璃 + 细线；向下滚动隐藏、向上滚动回来（Winc 的 sticky bar）
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      setScrolled(y > 8)
      if (reduced) {
        setNavHidden(false)
        lastScrollRef.current = y
        return
      }
      const last = lastScrollRef.current
      if (y > last + 4 && y > 180) setNavHidden(true)
      else if (y < last - 4 || y < 120) setNavHidden(false)
      lastScrollRef.current = y
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [reduced])

  // 工作台窗口的指针微视差：极小的 3D 倾斜（±0.8°），松手 / 移出回正，减少动效时禁用
  const handleTiltMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (reduced || event.pointerType === 'touch') return
      if (tiltFrameRef.current !== null) return
      const rect = event.currentTarget.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return
      const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1))
      const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1))
      tiltFrameRef.current = window.requestAnimationFrame(() => {
        tiltFrameRef.current = null
        const target = tiltRef.current
        if (!target) return
        target.style.setProperty('--tilt-x', `${(nx * 0.8).toFixed(2)}deg`)
        target.style.setProperty('--tilt-y', `${(-ny * 0.55).toFixed(2)}deg`)
      })
    },
    [reduced],
  )

  const handleTiltLeave = useCallback(() => {
    if (tiltFrameRef.current !== null) {
      window.cancelAnimationFrame(tiltFrameRef.current)
      tiltFrameRef.current = null
    }
    const target = tiltRef.current
    if (!target) return
    target.style.setProperty('--tilt-x', '0deg')
    target.style.setProperty('--tilt-y', '0deg')
  }, [])

  useEffect(
    () => () => {
      if (tiltFrameRef.current !== null) window.cancelAnimationFrame(tiltFrameRef.current)
    },
    [],
  )

  // 滚动进入视口时逐块显现（prefers-reduced-motion 时直接显示）
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    root.classList.add('home--js')
    const items = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'))
    if (reduced || typeof IntersectionObserver === 'undefined') {
      items.forEach((item) => item.classList.add('is-in'))
      return () => root.classList.remove('home--js')
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.classList.add('is-in')
          observer.unobserve(entry.target)
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -6% 0px' },
    )
    items.forEach((item) => {
      if (!item.classList.contains('is-in')) observer.observe(item)
    })
    return () => {
      observer.disconnect()
      root.classList.remove('home--js')
    }
  }, [reduced])

  return (
    <section className="home" aria-label="首页" ref={rootRef}>
      <div className="home__hatch" aria-hidden="true" />

      <header
        className={`home__topbar${scrolled ? ' is-scrolled' : ''}${navHidden ? ' is-hidden' : ''}`}
      >
        <div className="home__wrap home__topbar-in">
          <a
            className="home__brand"
            href="#top"
            onClick={(event) => {
              event.preventDefault()
              window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
            }}
          >
            幕间 <em>Interlude</em>
          </a>
          <nav className="home__nav" aria-label="首页导航">
            <a href="#classroom">课堂实例</a>
            <a href="#write" onClick={focusComposer}>
              自由创作
            </a>
            <a href="#seeds">内置剧目</a>
            <a href="https://github.com/Bronsan/mujian" target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          </nav>
        </div>
      </header>

      <div className="home__wrap home__resume">
        <ResumeBar />
      </div>

      <section className="home__hero">
        <div className="home__wrap">
          <p className="home__kicker">中小学语文 · 编剧课堂 · AI 情景化教学剧场</p>
          <h1 className="home__headline">
            <span className="home__headline-mask">
              <span className="home__headline-line">一句话，</span>
            </span>
            <span className="home__headline-mask">
              <span className="home__headline-line">生成一出能玩的戏。</span>
            </span>
          </h1>
          <p className="home__lede">
            面向中小学语文与编剧课堂的情景化教学互动教具：选一个课堂实例，把《岳阳楼记》《木兰诗》《论语·侍坐》排成一出三幕幕布剧；也可以写下一句自己的前提、课文或日记笔记，让模型小剧组现场生成、分层 SVG 纸剧场实时布景，落幕带走一张 1080×1440 结局海报。
          </p>
          <div className="home__hero-actions">
            <a className="home__pill home__pill--ink" href="#classroom">
              选一个课堂实例
            </a>
            <a className="home__pill home__pill--line" href="#write" onClick={focusComposer}>
              直接写一句前提
            </a>
          </div>
        </div>
      </section>

      <section className="home__classroom" id="classroom">
        <div className="home__wrap">
          <div className="home__sec-head" data-reveal="true">
            <p className="home__kicker">CLASSROOM THEATRE · 主要展示 · 语文课堂情景化教学</p>
            <h2 className="home__h2">把课文排成一出戏，让思政落进选择里</h2>
            <p className="home__aside">
              给中小学语文与编剧课堂的互动教具：一句古诗文或一段课文，现场生成三幕幕布剧；学生在门控选项里做价值判断，教师用导演视图复盘，最后带走结局海报。
              <span className="home__collection">课程思政 · 家国情怀 / 责任担当 / 文化自信 / 诚信友善</span>
            </p>
          </div>
          <ol className="home__lesson-flow" aria-label="课堂实例使用流程" data-reveal="true">
            <li><b>01</b> 选课例</li>
            <li><b>02</b> 生成读本 / 选角 / 分幕</li>
            <li><b>03</b> 三幕演剧</li>
            <li><b>04</b> 门控抉择</li>
            <li><b>05</b> 导演复盘 + 海报分享</li>
          </ol>
          <div className="home__lesson-grid">
            {COPY.classroomExamples.map((lesson, index) => (
              <button
                key={lesson.title}
                type="button"
                className="home__lesson"
                data-reveal="true"
                style={{ '--reveal-delay': `${index * 80}ms` } as CSSProperties}
                onClick={() => applyLesson(lesson.premise)}
              >
                <span className="home__lesson-top">
                  <span className="home__lesson-no">{String(index + 1).padStart(2, '0')}</span>
                  <span className="home__lesson-civic">{lesson.civic}</span>
                </span>
                <span className="home__lesson-title">{lesson.title}</span>
                <span className="home__lesson-text">{lesson.premise}</span>
                <span className="home__lesson-go" aria-hidden="true">
                  用这句开演 →
                </span>
              </button>
            ))}
          </div>
          <p className="home__lesson-note">
            课堂实例是主展示：点击任一课例即填入前提并回到工作台，完整版现场生成三幕课本剧，静态演示版会降级到最贴近的内置剧目。其他内容（自由前提、个人日记 / 笔记、五部内置种子）作为附带能力列在下方。
          </p>
        </div>
      </section>

      <section className="home__showcase" id="write">
        <div className="home__wrap" onPointerMove={handleTiltMove} onPointerLeave={handleTiltLeave}>
          <div className="home__sec-head home__workbench-head" data-reveal="true">
            <p className="home__kicker">FREE PLAY · 自由创作台（附带）</p>
            <h2 className="home__h2">也可以写下你自己的前提、课文或日记</h2>
            <p className="home__aside">
              课堂实例会一键填到这里；也支持一句古诗文、一段课文、一个课堂主题，或学生自己的日记笔记。选基调后点「开演」，完整版现场生成三幕剧本。
            </p>
          </div>
          <div className="home__tilt" ref={tiltRef}>
            <div className="home__app">
            <div className="home__titlebar">
              <span className="home__dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className="home__titlebar-name">幕间 Interlude — 新剧目</span>
              <span className="home__titlebar-meta">三幕短剧 · v1.0</span>
            </div>
            <div className="home__tabbar">
              <span className="home__apptab home__apptab--on">
                <i className="home__apptab-dot" aria-hidden="true" />
                自由创作
              </span>
              <a className="home__apptab" href="#classroom">
                课堂实例
              </a>
              <a className="home__apptab" href="#seeds">
                内置种子
              </a>
              <span className="home__tabbar-meta" aria-hidden="true">
                NO. 01 / NEW PLAY
              </span>
            </div>

            <div className="home__appbody">
              <aside className="home__side" aria-label="工作台导航">
                <div className="home__side-head">
                  <span className="home__side-badge" aria-hidden="true">
                    幕
                  </span>
                  <span className="home__side-name">幕间工作台</span>
                </div>
                <ol className="home__side-steps">
                  {STEPS.map((step, index) => (
                    <li key={step.no} className={index === 0 ? 'is-on' : undefined}>
                      <span>{step.no}</span>
                      {step.label}
                    </li>
                  ))}
                </ol>
                <p className="home__side-label">附带 · 五部内置剧目</p>
                <ul className="home__side-seeds">
                  {SEED_LIBRARY.map((item, index) => (
                    <li key={item.id}>
                      <a href={`?demo=1&seed=${item.id}`} data-swatch={SEED_SWATCHES[index % SEED_SWATCHES.length]}>
                        <i aria-hidden="true" />
                        <span>{item.title}</span>
                        <em>{item.genre}</em>
                      </a>
                    </li>
                  ))}
                </ul>
                <div className="home__side-foot" aria-hidden="true">
                  <span>INTERLUDE 1.0</span>
                  <span>REACT · SVG</span>
                </div>
              </aside>

              <div className="home__main-grid">
                <HomePreview />

                <div className="home__panel" id="composer">
                  <div className="home__pane-head">
                    <span className="home__pane-kicker">NEW PLAY</span>
                    <span className="home__pane-title">写一句前提，开演</span>
                  </div>
                  <PremiseComposer value={premise} onChange={setPremise} onSubmit={handleStart} canSubmit={canStart} />
                  <ExampleChips onPick={setPremise} selected={premise} />
                  <TonePicker value={tone} onChange={setTone} />
                  <div className="home__panel-actions">
                    <button type="button" className="btn btn--primary home__start" disabled={!canStart} onClick={handleStart}>
                      {COPY.home.start}
                    </button>
                    {!canStart && <p className="home__hint">{COPY.home.emptyHint}</p>}
                  </div>
                  {isStaticDemo() && <p className="home__static-note">{COPY.home.staticNote}</p>}
                </div>
              </div>
            </div>
          </div>
          </div>
        </div>
      </section>

      <section className="home__features" id="features">
        <div className="home__wrap">
          <div className="home__sec-head" data-reveal="true">
            <p className="home__kicker">BONUS · 幕后能力（附带说明）</p>
            <h2 className="home__h2">三幕短剧，真的跟着你的选择走</h2>
            <p className="home__aside">
              模型只负责写内容；状态、门控、结局原型与舞台渲染由确定性代码接管。所以它既像被现场写出来的，又永远演得完。
            </p>
          </div>
          <div className="home__feature-grid">
            {FEATURES.map((feature, index) => (
              <article
                key={feature.no}
                className="home__feature"
                data-reveal="true"
                style={{ '--reveal-delay': `${index * 90}ms` } as CSSProperties}
              >
                <span className="home__feature-no">{feature.no}</span>
                <h3>{feature.title}</h3>
                <p>{feature.body}</p>
              </article>
            ))}
          </div>
          <dl className="home__numbers" data-reveal="true">
            {NUMBERS.map((item) => (
              <div key={item.label} className="home__stat">
                <dd>{item.value}</dd>
                <dt>{item.label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="home__seedsec" id="seeds">
        <div className="home__wrap">
          <div className="home__sec-head" data-reveal="true">
            <p className="home__kicker">APPENDIX · 附带：五部内置种子（离线兜底）</p>
            <h2 className="home__h2">五部预置剧目，零网络直接开演</h2>
            <p className="home__aside">
              课堂实例由完整版实时生成；以下五部预置剧目作为附带兜底，用于静态演示与断网环境。共用同一套数值骨架：每部 17 条合法路径、四结局可达 3 / 4 / 3 / 7，点任意一部直接进入第一幕。
              <span className="home__collection">
                {collection.total > 0 ? (
                  <>
                    结局收藏 <b>{collection.total}</b> 条 · 已解锁 <b>{collection.stories}</b> 部剧目
                  </>
                ) : (
                  '结局收藏：开演第一场戏，解锁你的第一个结局。'
                )}
              </span>
            </p>
          </div>
          <ul className="home__seedlist">
            {SEED_LIBRARY.map((item, index) => (
              <li
                key={item.id}
                data-reveal="true"
                style={{ '--reveal-delay': `${index * 60}ms` } as CSSProperties}
              >
                <a className="home__seedrow" href={`?demo=1&seed=${item.id}`}>
                  <span className="home__seedno">{String(index + 1).padStart(2, '0')}</span>
                  <span className="home__seedtitle">《{item.title}》</span>
                  <span className="home__seedgenre">{item.genre}</span>
                  <span className="home__seedpremise">{item.premise}</span>
                  <span className="home__seedgo" aria-hidden="true">
                    开演 →
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <footer className="home__footer">
        <div className="home__wrap home__footer-in">
          <div className="home__footer-brand">
            <p className="home__subtitle">{COPY.brand.subtitle}</p>
            <p className="home__note">
              {COPY.brand.contentNote} ·{' '}
              <a href="https://github.com/Bronsan/mujian" target="_blank" rel="noopener noreferrer">
                GitHub
              </a>
            </p>
          </div>
          <div className="home__footer-actions">
            <DirectorToggle className="home__director" />
            <button type="button" className="btn btn--ghost home__settings" onClick={() => setSettingsOpen(true)}>
              {COPY.home.settings}
            </button>
          </div>
        </div>
      </footer>

      <SettingsSheet open={settingsOpen} onClose={closeSettings} />
    </section>
  )
}
