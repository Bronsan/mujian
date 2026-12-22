import { afterEach, describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { INITIAL_STATE } from '@shared/constants'
import type { Outline, PathEntry, Story, TraceEntry } from '@shared/schema'
import { useStoryStore } from '@/store/useStoryStore'
import type { StoryStore } from '@/store/useStoryStore'
import { DirectorOverlay } from '@/components/director/DirectorOverlay'
import { DirectorToggle } from '@/components/director/DirectorToggle'
import { StructureGraph } from '@/components/director/StructureGraph'
import { CastPanel } from '@/components/director/CastPanel'
import { StateBars } from '@/components/director/StateBars'
import { TraceTimeline } from '@/components/director/TraceTimeline'
import { COPY } from '@/lib/copy'
import { loadSeed } from '@/lib/seed'
import { seed } from './helpers/server-fixtures'

/** zustand 在 SSR 时读取 getInitialState()，测试里把它原地同步为当前状态。 */
function snapshot(): void {
  Object.assign(useStoryStore.getInitialState(), useStoryStore.getState())
}

function arrange(patch: Partial<StoryStore>): void {
  useStoryStore.setState(patch)
  snapshot()
}

afterEach(() => {
  useStoryStore.getState().reset()
  snapshot()
})

/** 生成剧目（非种子）：acts 按需给出一部分，模拟还在写幕。 */
function generatedStory(acts: Story['acts']): Story {
  return { ...seed.story, id: 'story-generated', premise: '保研公示前夜，天台传来琴声。', fallback: false, acts }
}

function traceEntry(partial: Partial<TraceEntry> & Pick<TraceEntry, 'id' | 'stage'>): TraceEntry {
  return {
    outcome: 'ok',
    ms: 420,
    attempts: 1,
    excerpt: '',
    at: new Date(2026, 11, 15, 12, 0, 0).getTime(),
    ...partial,
  }
}

function actStatuses(html: string): string[] {
  return Array.from(html.matchAll(/data-status="([a-z]+)"/g)).map((match) => match[1])
}

function traceStages(html: string): string[] {
  return Array.from(html.matchAll(/class="trace-item__stage">([^<]+)</g)).map((match) => match[1])
}

describe('DirectorOverlay：预置剧目（种子舞台第一幕）', () => {
  function renderSeedStage(): string {
    arrange({
      phase: 'stage',
      actIndex: 1,
      beatIndex: 0,
      story: seed.story,
      state: { ...INITIAL_STATE },
      path: [],
      trace: [],
      directorOpen: true,
    })
    return renderToStaticMarkup(<DirectorOverlay />)
  }

  it('抽屉语义与标题：导演视图、预置剧目、片名、基调', () => {
    const html = renderSeedStage()
    expect(html).toContain('role="dialog"')
    expect(html).toContain('aria-modal="true"')
    expect(html).toContain('aria-labelledby="director-title"')
    expect(html).toContain('id="director-title"')
    expect(html).toContain(COPY.director.title)
    expect(html).toContain(COPY.director.kicker)
    expect(html).toContain(`《${seed.story.brief.title}》`)
    expect(html).toContain(COPY.director.modeSeed)
    expect(html).toContain(seed.story.brief.genre)
    // 关闭按钮
    expect(html).toContain(`aria-label="${COPY.director.close}"`)
    // 四个区块标题
    expect(html).toContain(COPY.director.structureTitle)
    expect(html).toContain(COPY.director.castTitle)
    expect(html).toContain(COPY.director.stateTitle)
    expect(html).toContain(COPY.director.traceTitle)
    // 非课堂剧目不显示课堂提示
    expect(html).not.toContain('director-section--classroom')
  })

  it('D23：课堂实例显示当前幕讨论问题、思政落点与课堂包链接', () => {
    const lesson = loadSeed('seed-yueyang')
    arrange({
      phase: 'stage',
      actIndex: 2,
      beatIndex: 0,
      story: lesson.story,
      state: { ...INITIAL_STATE },
      path: [],
      trace: [],
      directorOpen: true,
    })
    const html = renderToStaticMarkup(<DirectorOverlay />)
    expect(html).toContain(COPY.director.classroomTitle)
    expect(html).toContain('家国情怀 · 先忧后乐')
    expect(html).toContain('老舟子丢过一条船')
    expect(html).toContain('/classroom-pack.html?lesson=yueyang')
  })

  it('结构：三列三幕、第一幕高亮「正在演」、第二三幕已完成；节拍数与选项齐全', () => {
    const html = renderSeedStage()
    expect(actStatuses(html)).toEqual(['current', 'done', 'done'])
    expect((html.match(/director-structure__act--current/g) ?? []).length).toBe(1)
    expect(html).toContain(COPY.director.actCurrent)
    for (const act of seed.story.acts) {
      expect(html).toContain(`《${act.title}》`)
      expect(html).toContain(COPY.director.beats(act.beats.length))
      expect(html).toContain(COPY.director.choices(act.choices.length))
      for (const choice of act.choices) expect(html).toContain(choice.text)
    }
    // 效果数值只在导演视图出现：信任 -12 · 压力 +12 等
    expect(html).toContain('信任 -12 · 压力 +12')
    expect(html).toContain('信任 +12 · 真相 +8')
  })

  it('门控：初始状态下第二幕的信任 ≥ 62 与第三幕的真相 ≥ 68 均标为锁定', () => {
    const html = renderSeedStage()
    expect(html).toContain(COPY.director.gateNeed('信任', 62))
    expect(html).toContain(COPY.director.gateNeed('真相', 68))
    expect((html.match(/director-choice__badge--locked/g) ?? []).length).toBe(2)
    expect(html).not.toContain('director-choice__badge--open')
    expect(html).toContain(COPY.director.locked)
    expect(html).not.toContain(COPY.director.chosen)
  })

  it('结局分布：三幕齐全后统计，无不可达结局告警', () => {
    const html = renderSeedStage()
    expect(html).toContain(COPY.director.endingDistTitle)
    expect(html).toContain('director-endings__list')
    expect(html).not.toContain('director-endings__warn')
    expect(html).not.toContain('结局分布异常')
    for (const skeleton of seed.story.outline.endings) {
      expect(html).toContain(skeleton.title)
    }
  })

  it('角色：三张卡含身份、欲望、声线，以及只在导演视图可见的秘密', () => {
    const html = renderSeedStage()
    expect((html.match(/director-cast__card/g) ?? []).length).toBe(3)
    expect((html.match(/director-cast__field--secret/g) ?? []).length).toBe(3)
    for (const member of seed.story.cast) {
      expect(html).toContain(member.name)
      expect(html).toContain(member.identity)
      expect(html).toContain(member.desire)
      expect(html).toContain(member.voice)
      expect(html).toContain(member.secret)
    }
    expect(html).toContain(COPY.director.secret)
    expect(html).toContain(COPY.director.voice)
  })

  it('状态：三条进度条、阈值线 62 / 68 / 75 与均值 50', () => {
    const html = renderSeedStage()
    expect((html.match(/director-state__threshold"/g) ?? []).length).toBe(3)
    expect(html).toContain('aria-label="信任 50，阈值 62（解锁第二幕）"')
    expect(html).toContain('aria-label="压力 50，阈值 75（崩解结局）"')
    expect(html).toContain('aria-label="真相 50，阈值 68（解锁第三幕）"')
    expect(html).toContain('style="left:62%"')
    expect(html).toContain('style="left:68%"')
    expect(html).toContain('style="left:75%"')
    expect((html.match(/style="width:50%"/g) ?? []).length).toBe(3)
    expect(html).toContain('>62</span> · 解锁第二幕')
    expect(html).toContain('>68</span> · 解锁第三幕')
    expect(html).toContain('>75</span> · 崩解结局')
  })

  it('轨迹：预置剧目没有生成记录，给出空态与摘要', () => {
    const html = renderSeedStage()
    expect(html).toContain(COPY.director.traceEmptySeed(seed.story.brief.title))
    expect(html).toContain(COPY.director.summarySeed)
    expect(html).not.toContain('trace-item')
    expect(html).not.toContain('trace-live')
  })
})

describe('DirectorOverlay：生成中（幕间写第二幕）', () => {
  function renderWritingAct2(): string {
    arrange({
      phase: 'interlude',
      actIndex: 2,
      story: generatedStory([seed.story.acts[0]]),
      interlude: { status: 'running', error: null, draft: '{"id":"act-2","title":"灯下的信' },
      trace: [
        traceEntry({ id: 't1', stage: 'brief', ms: 420, attempts: 1, model: 'deepseek-chat', promptVersion: 'v1', excerpt: '{"title":"夜半琴声"' }),
        traceEntry({ id: 't2', stage: 'cast', ms: 1300, attempts: 2, excerpt: '{"items":[' }),
        traceEntry({ id: 't3', stage: 'outline', ms: 800, attempts: 1, excerpt: '{"title":"大纲"' }),
        traceEntry({ id: 't4', stage: 'act', actIndex: 1, ms: 2100, attempts: 1, excerpt: '{"id":"act-1"' }),
      ],
      directorOpen: true,
    })
    return renderToStaticMarkup(<DirectorOverlay />)
  }

  it('模式为现场生成；第二幕高亮「正在写」，第三幕待生成并显示大纲里的目标与转折', () => {
    const html = renderWritingAct2()
    expect(html).toContain(COPY.director.modeGenerated)
    expect(html).not.toContain(COPY.director.modeSeed)
    expect(actStatuses(html)).toEqual(['done', 'writing', 'pending'])
    expect(html).toContain(COPY.director.actWriting)
    expect(html).toContain(COPY.director.actPending)
    expect((html.match(/director-structure__act--current/g) ?? []).length).toBe(1)
    expect((html.match(/director-structure__act--pending/g) ?? []).length).toBe(1)
    // 未写到的第三幕列出大纲计划
    const plan3 = seed.story.outline.acts[2]
    expect(html).toContain(plan3.goal)
    expect(html).toContain(plan3.turn)
    expect(html).toContain(COPY.director.notYet)
    // 第二幕已有大纲标题但正文未到
    expect(html).toContain(`《${seed.story.outline.acts[1].title}》`)
    // 三幕不齐：结局分布给出占位
    expect(html).toContain(COPY.director.endingDistPending)
    expect(html).not.toContain('director-endings__list')
  })

  it('轨迹：最新的在上方；阶段、耗时、重试次数、结果、模型、提示词版本、原始输出摘要齐全', () => {
    const html = renderWritingAct2()
    expect(traceStages(html)).toEqual(['第一幕', '分幕', '选角', '读本'])
    expect((html.match(/class="trace-item"/g) ?? []).length).toBe(4)
    expect(html).toContain('420 ms')
    expect(html).toContain('1.3 s')
    expect(html).toContain('800 ms')
    expect(html).toContain('2.1 s')
    expect(html).toContain(COPY.director.outcomeRepaired(1))
    expect((html.match(/首次通过/g) ?? []).length >= 3).toBe(true)
    expect(html).toContain(COPY.director.retries(1))
    expect(html).toContain(COPY.director.retries(0))
    expect(html).toContain('deepseek-chat')
    expect(html).toContain('prompt v1')
    expect(html).toContain('{&quot;title&quot;:&quot;夜半琴声&quot;')
    expect(html).toContain(`aria-label="${COPY.director.excerptLabel}"`)
    expect(html).not.toContain(COPY.director.traceEmptySeed(seed.story.brief.title))
    expect(html).not.toContain(COPY.director.traceEmpty)
  })

  it('顶部摘要与进行中行：实时草稿尾部可见', () => {
    const html = renderWritingAct2()
    expect(html).toContain('本次生成 4 次 · 修复 1 次 · 合计 4.6 s')
    expect(html).toContain('trace-live')
    expect(html).toContain(COPY.director.pendingAct('二'))
    expect(html).toContain(COPY.director.live)
    expect(html).toContain('灯下的信')
    expect(html).toContain('director__lede-live')
  })
})

describe('DirectorOverlay：排练中', () => {
  it('排练中模式：标题用排练读本；分幕未出时结构占位；轨迹含失败条目；实时行显示正在分幕', () => {
    arrange({
      phase: 'rehearsal',
      tone: '悬疑',
      story: seed.story,
      rehearsal: {
        status: 'running',
        stage: 'outline',
        brief: seed.story.brief,
        cast: seed.story.cast,
        outline: null,
        error: null,
      },
      trace: [
        traceEntry({ id: 't1', stage: 'brief', attempts: 1, excerpt: '{"title":"夜半琴声"' }),
        traceEntry({ id: 't2', stage: 'cast', outcome: 'error', ms: 0, attempts: 1, excerpt: '', error: '无法连接服务' }),
      ],
      directorOpen: true,
    })
    const html = renderToStaticMarkup(<DirectorOverlay />)
    expect(html).toContain(COPY.director.modeRehearsal)
    expect(html).toContain(`《${seed.story.brief.title}》`)
    expect(html).toContain('悬疑')
    expect(html).toContain(COPY.director.emptyOutline)
    expect(html).toContain('director-empty')
    // 排练中的角色来自排练单（仍含秘密）
    for (const member of seed.story.cast) expect(html).toContain(member.secret)
    // 实时行
    expect(html).toContain(COPY.director.pendingOutline)
    expect(html).toContain(COPY.director.live)
    expect(html).toContain('director__lede-live')
    // 轨迹：读本 ok + 选角失败
    expect(traceStages(html)).toEqual(['选角', '读本'])
    expect(html).toContain('data-outcome="error"')
    expect(html).toContain(COPY.director.outcomes.error)
    expect(html).toContain('无法连接服务')
    // 没有当前幕高亮；大纲未出时结构区只有占位，不渲染结局分布
    expect(html).not.toContain('data-status="current"')
    expect(html).not.toContain('data-status="writing"')
    expect(html).not.toContain('director-endings')
    // 失败条目没有摘要块
    expect((html.match(/trace-item__excerpt/g) ?? []).length).toBe(1)
  })

  it('排练刚开始（尚未有任何输出）：读本占位、实时行「正在读本…」', () => {
    arrange({
      phase: 'rehearsal',
      tone: '温暖',
      story: seed.story,
      rehearsal: { status: 'running', stage: 'brief', brief: null, cast: null, outline: null, error: null },
      trace: [],
      directorOpen: true,
    })
    const html = renderToStaticMarkup(<DirectorOverlay />)
    expect(html).toContain(COPY.director.pendingBrief)
    expect(html).toContain(COPY.director.emptyCast)
    expect(html).toContain(COPY.director.emptyOutline)
    expect(html).not.toContain('trace-item')
    expect(html).toContain(COPY.director.modeRehearsal)
  })
})

describe('DirectorOverlay：结局阶段', () => {
  it('三幕齐全且等待结局：全部「已完成」、无当前幕、实时行「正在写结局…」、结局分布已统计', () => {
    arrange({
      phase: 'ending',
      endingPending: true,
      ending: null,
      story: generatedStory(seed.story.acts),
      state: { ...INITIAL_STATE },
      path: [],
      trace: [traceEntry({ id: 't1', stage: 'act', actIndex: 3, ms: 1500 })],
      directorOpen: true,
    })
    const html = renderToStaticMarkup(<DirectorOverlay />)
    expect(actStatuses(html)).toEqual(['done', 'done', 'done'])
    expect(html).not.toContain('director-structure__act--current')
    expect(html).toContain(COPY.director.pendingEnding)
    expect(html).toContain(COPY.director.live)
    expect(html).toContain('director-endings__list')
    expect(html).not.toContain(COPY.director.endingDistPending)
    expect(html).not.toContain('director-endings__warn')
    expect(html).toContain('本次生成 1 次 · 修复 0 次 · 合计 1.5 s')
  })
})

describe('DirectorOverlay：首页（尚未开始）', () => {
  it('预置剧目 + 空轨迹提示「还没有开始」', () => {
    arrange({ phase: 'home', story: seed.story, trace: [], directorOpen: true })
    const html = renderToStaticMarkup(<DirectorOverlay />)
    expect(html).toContain(COPY.director.traceEmptyHome)
    expect(html).toContain(COPY.director.summarySeed)
    expect(html).toContain(COPY.director.modeSeed)
  })
})

describe('TraceTimeline', () => {
  it('失败与兜底条目：阶段 / 结果 / 错误信息；新条目在上', () => {
    const trace: TraceEntry[] = [
      traceEntry({ id: 't1', stage: 'act', actIndex: 2, outcome: 'error', ms: 3000, excerpt: '', error: '模型响应超时' }),
      traceEntry({ id: 't2', stage: 'ending', outcome: 'fallback', ms: 12000, attempts: 2, excerpt: '', error: COPY.director.endingFallbackReason }),
    ]
    const html = renderToStaticMarkup(<TraceTimeline trace={trace} pending={null} emptyText="没有记录" />)
    expect(traceStages(html)).toEqual(['结局', '第二幕'])
    expect(html).toContain('data-outcome="fallback"')
    expect(html).toContain('data-outcome="error"')
    expect(html).toContain(COPY.director.outcomes.fallback)
    expect(html).toContain(COPY.director.outcomes.error)
    expect(html).toContain('模型响应超时')
    expect(html).toContain(COPY.director.endingFallbackReason)
    expect(html).toContain('3.0 s')
    expect(html).toContain('12.0 s')
    expect(html).toContain(COPY.director.retries(1))
    expect(html).not.toContain('trace-item__excerpt')
    expect(html).not.toContain('trace-live')
    expect(html).not.toContain('没有记录')
  })

  it('空态与进行中行（无草稿时不渲染摘要）', () => {
    const empty = renderToStaticMarkup(<TraceTimeline trace={[]} pending={null} emptyText="这里空空的" />)
    expect(empty).toContain('这里空空的')
    expect(empty).not.toContain('trace-item')
    expect(empty).not.toContain('trace-live')

    const live = renderToStaticMarkup(<TraceTimeline trace={[]} pending={{ stage: 'brief' }} emptyText="这里空空的" />)
    expect(live).toContain('trace-live')
    expect(live).toContain(COPY.director.pendingBrief)
    expect(live).toContain(COPY.director.live)
    expect(live).not.toContain('trace-live__draft')
    expect(live).not.toContain('这里空空的')
  })
})

describe('StructureGraph（直接渲染）', () => {
  it('锁定 / 解锁门控：信任 70 时第二幕 c2c 标为解锁', () => {
    const html = renderToStaticMarkup(
      <StructureGraph
        outline={seed.story.outline}
        acts={seed.story.acts}
        state={{ trust: 70, pressure: 50, truth: 50 }}
        path={[]}
        currentAct={2}
        currentMode="playing"
      />,
    )
    expect(html).toContain('director-choice__badge--open')
    expect(html).toContain(COPY.director.unlocked)
    expect((html.match(/data-gate="open"/g) ?? []).length).toBe(1)
    // 第三幕的真相 ≥ 68 仍然锁定
    expect((html.match(/data-gate="locked"/g) ?? []).length).toBe(1)
    expect(actStatuses(html)).toEqual(['done', 'current', 'done'])
  })

  it('已选与按幕初状态判定：第一幕选了 +12 信任后，第二幕门控按 stateAfter 判定为解锁', () => {
    const path: PathEntry[] = [
      {
        actIndex: 1,
        choiceId: 'c1b',
        text: '坐下来，听完这首曲子',
        effects: { trust: 12, truth: 8 },
        stateAfter: { trust: 62, pressure: 50, truth: 58 },
      },
    ]
    const html = renderToStaticMarkup(
      <StructureGraph
        outline={seed.story.outline}
        acts={seed.story.acts}
        state={{ trust: 50, pressure: 50, truth: 50 }}
        path={path}
        currentAct={1}
        currentMode="playing"
      />,
    )
    expect((html.match(/director-choice--chosen/g) ?? []).length).toBe(1)
    expect(html).toContain('data-chosen="true"')
    expect(html).toContain(COPY.director.chosen)
    // 第二幕 c2c 用路径里的 stateAfter（信任 62）判定 → 解锁
    expect((html.match(/data-gate="open"/g) ?? []).length).toBe(1)
    // 第三幕仍按当前状态（真相 50）→ 锁定
    expect((html.match(/data-gate="locked"/g) ?? []).length).toBe(1)
  })

  it('只有第一幕时：第二三幕待生成显示大纲目标，结局分布占位', () => {
    const html = renderToStaticMarkup(
      <StructureGraph
        outline={seed.story.outline}
        acts={[seed.story.acts[0]]}
        state={{ ...INITIAL_STATE }}
        path={[]}
        currentAct={1}
        currentMode="playing"
      />,
    )
    expect(actStatuses(html)).toEqual(['current', 'pending', 'pending'])
    expect((html.match(/director-structure__todo/g) ?? []).length).toBe(2)
    expect(html).toContain(seed.story.outline.acts[1].goal)
    expect(html).toContain(seed.story.outline.acts[2].turn)
    expect(html).toContain(COPY.director.endingDistPending)
    expect(html).not.toContain('director-endings__list')
    expect(html).not.toContain('director-endings__warn')
  })

  it('不可达结局告警：没有路径能到达的结局被标红并给出告警文案', () => {
    const [breakSkeleton, confessSkeleton, , emberSkeleton] = seed.story.outline.endings
    const outline: Outline = {
      ...seed.story.outline,
      endings: [
        breakSkeleton,
        confessSkeleton,
        {
          ...breakSkeleton,
          id: 'e_ghost',
          title: '隐线',
          rule: [
            { key: 'trust', gte: 100 },
            { key: 'trust', lte: 10 },
          ],
        },
        emberSkeleton,
      ],
    }
    const html = renderToStaticMarkup(
      <StructureGraph
        outline={outline}
        acts={seed.story.acts}
        state={{ ...INITIAL_STATE }}
        path={[]}
        currentAct={null}
        currentMode={null}
      />,
    )
    expect(html).toContain('director-endings__list')
    expect(html).toContain('data-unreachable="true"')
    expect(html).toContain('aria-label="隐线 0"')
    expect(html).toContain('director-endings__warn')
    expect(html).toContain(COPY.director.unreachable('隐线'))
    expect(html).toContain('结局分布异常：隐线 不可达')
  })
})

describe('CastPanel / StateBars', () => {
  it('CastPanel：无选角时占位；有选角时渲染秘密与声线', () => {
    const empty = renderToStaticMarkup(<CastPanel cast={null} />)
    expect(empty).toContain(COPY.director.emptyCast)
    const html = renderToStaticMarkup(<CastPanel cast={seed.story.cast} />)
    for (const member of seed.story.cast) {
      expect(html).toContain(member.name)
      expect(html).toContain(member.secret)
      expect(html).toContain(member.voice)
    }
  })

  it('StateBars：数值按 0–100 夹取，阈值线位置固定，颜色随状态', () => {
    const html = renderToStaticMarkup(<StateBars state={{ trust: 120, pressure: -5, truth: 68 }} />)
    expect(html).toContain('style="width:100%"')
    expect(html).toContain('style="width:0%"')
    expect(html).toContain('style="width:68%"')
    expect(html).toContain('aria-label="信任 100，阈值 62（解锁第二幕）"')
    expect(html).toContain('aria-label="压力 0，阈值 75（崩解结局）"')
    expect(html).toContain('aria-label="真相 68，阈值 68（解锁第三幕）"')
    expect(html).toContain('data-state="trust"')
    expect(html).toContain('data-state="pressure"')
    expect(html).toContain('data-state="truth"')
  })
})

describe('DirectorToggle', () => {
  it('入口按钮：aria-haspopup=dialog，aria-expanded 反映开关，带 D 键提示', () => {
    arrange({ directorOpen: false })
    const closed = renderToStaticMarkup(<DirectorToggle />)
    expect(closed).toContain('aria-haspopup="dialog"')
    expect(closed).toContain('aria-expanded="false"')
    expect(closed).toContain(`aria-label="${COPY.director.openAria}"`)
    expect(closed).toContain(COPY.director.open)
    expect(closed).toContain('director-toggle__kbd')

    arrange({ directorOpen: true })
    const open = renderToStaticMarkup(<DirectorToggle />)
    expect(open).toContain('aria-expanded="true"')
  })

  it('showKey=false 时不显示快捷键提示', () => {
    arrange({ directorOpen: false })
    const html = renderToStaticMarkup(<DirectorToggle showKey={false} />)
    expect(html).toContain(COPY.director.open)
    expect(html).not.toContain('director-toggle__kbd')
  })
})
