import { useCallback, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { ACT_CN, COPY } from '@/lib/copy'
import { CLASSROOM_SEED_IDS, loadSeed } from '@/lib/seed'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { Scene } from '@/render/Scene'

const SEED_ALIASES = ['yueyang', 'mulan', 'shizuo'] as const

interface ClassroomShowcaseProps {
  /** 点击「用这句实时生成」：把课例前提填入工作台并滚过去 */
  onUseLesson: (premise: string) => void
}

/**
 * 首页主展示 · 课堂剧场：
 * 用三部真实可玩的课堂剧本（《岳阳楼记》《木兰诗》《论语·侍坐》）的 `Scene` 舞台做实时预览，
 * 左侧可直接切换三幕、右侧可切换课例并直达离线开演（`?demo=1&seed=…`）。
 */
export function ClassroomShowcase({ onUseLesson }: ClassroomShowcaseProps) {
  const [lessonIndex, setLessonIndex] = useState(0)
  const [actIndex, setActIndex] = useState(0)
  const reduced = usePrefersReducedMotion()

  const lesson = COPY.classroomExamples[lessonIndex]
  const seedId = CLASSROOM_SEED_IDS[lessonIndex]
  const seedAlias = SEED_ALIASES[lessonIndex]
  const loaded = loadSeed(seedId)
  const story = loaded.story
  const act = story.acts[actIndex]
  const outlineAct = story.outline.acts[actIndex]
  const speakerNames = Object.fromEntries(story.cast.map((member) => [member.id, member.name]))
  const dialogue = act.beats.find((beat) => beat.kind === 'dialogue' && beat.speaker !== null)
  const speakerId = dialogue?.speaker ?? null
  const speakerName = speakerId ? speakerNames[speakerId] : ''
  const caption = dialogue?.text ?? act.beats[0]?.text ?? ''

  const selectLesson = useCallback((index: number) => {
    setLessonIndex(index)
    setActIndex(0)
  }, [])

  const handleTabKeys = useCallback(
    (
      event: ReactKeyboardEvent<HTMLButtonElement>,
      count: number,
      current: number,
      onSelect: (index: number) => void,
    ) => {
      let next = current
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (current + 1) % count
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (current - 1 + count) % count
      else if (event.key === 'Home') next = 0
      else if (event.key === 'End') next = count - 1
      else return
      event.preventDefault()
      onSelect(next)
      const tabs = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
      tabs?.[next]?.focus()
    },
    [],
  )

  return (
    <div className="home__showcase-home" data-reveal="true">
      <div className="home__showcase-win">
        <div className="home__showcase-bar">
          <span className="home__dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="home__showcase-bar-title">课堂剧场 · 成片实录</span>
          <span className="home__showcase-bar-meta">三幕课本剧 · 分层 SVG 纸剧场</span>
        </div>

        <div className="home__showcase-body">
          <div className="home__showcase-main">
            <div className="home__stagepane-frame home__showcase-stage">
              <Scene
                key={`${seedId}-${actIndex}`}
                spec={act.scene}
                cast={story.cast}
                speakerId={speakerId}
                variantSeed={410 + lessonIndex * 10 + actIndex}
                paused={reduced}
              />
              <span className="home__stagepane-chip">
                {lesson.title} · 第{ACT_CN[actIndex]}幕 · {act.title}
              </span>
              <div className="home__stagepane-caption">
                <span className="home__stagepane-speaker">{speakerName}</span>
                <span className="home__stagepane-line">「{caption}」</span>
              </div>
            </div>

            <div className="home__showcase-actbar">
              <div className="home__showcase-acts" role="tablist" aria-label={`${lesson.title} 分幕`}>
                {story.acts.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={index === actIndex}
                    tabIndex={index === actIndex ? 0 : -1}
                    className={`home__showcase-act${index === actIndex ? ' is-on' : ''}`}
                    onClick={() => setActIndex(index)}
                    onKeyDown={(event) => handleTabKeys(event, story.acts.length, actIndex, setActIndex)}
                  >
                    <b>0{index + 1}</b>
                    第{ACT_CN[index]}幕 · {item.title}
                  </button>
                ))}
              </div>
              <p className="home__showcase-goal">
                <span>本幕目标</span>
                {act.goal}
                <em>转折 · {outlineAct.turn}</em>
              </p>
            </div>
          </div>

          <aside className="home__showcase-side" aria-label="课堂实例选择">
            <p className="home__showcase-kicker">课堂实例 · 三部可直接开演的课本剧</p>
            <div className="home__showcase-picker" role="tablist" aria-label="选择课堂实例">
              {COPY.classroomExamples.map((item, index) => (
                <button
                  key={item.title}
                  type="button"
                  role="tab"
                  aria-selected={index === lessonIndex}
                  tabIndex={index === lessonIndex ? 0 : -1}
                  className={`home__lesson home__lesson--pick${index === lessonIndex ? ' is-on' : ''}`}
                  onClick={() => selectLesson(index)}
                  onKeyDown={(event) => handleTabKeys(event, COPY.classroomExamples.length, lessonIndex, selectLesson)}
                >
                  <span className="home__lesson-top">
                    <span className="home__lesson-no">{String(index + 1).padStart(2, '0')}</span>
                    <span className="home__lesson-civic">{item.civic}</span>
                  </span>
                  <span className="home__lesson-title">{item.title}</span>
                  <span className="home__lesson-go" aria-hidden="true">
                    {index === lessonIndex ? '正在预览' : '看这部'}
                  </span>
                </button>
              ))}
            </div>

            <p className="home__showcase-premise">{lesson.premise}</p>
            <ul className="home__showcase-cast" aria-label="登场角色">
              {story.cast.map((member) => (
                <li key={member.id}>
                  <b>{member.name}</b>
                  <span>{member.identity}</span>
                </li>
              ))}
            </ul>

            <div className="home__showcase-endings" aria-label="四结局">
              {loaded.endings.map((item) => (
                <span key={item.id} data-archetype={item.archetype}>
                  <b>{item.archetype}</b>
                  {item.title}
                </span>
              ))}
            </div>

            <div className="home__showcase-actions">
              <a className="btn btn--primary home__showcase-play" href={`?demo=1&seed=${seedAlias}`}>
                直接开演{lesson.title} →
              </a>
              <button type="button" className="home__pill home__pill--line" onClick={() => onUseLesson(lesson.premise)}>
                用这句实时生成
              </button>
            </div>
            <p className="home__showcase-hint">
              静态演示版直接进入本课例的三幕课堂剧；完整版可实时生成任意古诗文 / 课文。
              <a className="home__showcase-pack" href={`/classroom-pack.html?lesson=${seedAlias}`} target="_blank" rel="noopener noreferrer">
                打印课堂包（教案 / 量规 / 学习单）↗
              </a>
            </p>
          </aside>
        </div>
      </div>
    </div>
  )
}
