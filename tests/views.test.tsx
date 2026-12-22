import { afterEach, describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { ARCHETYPES, Ending as EndingSchema } from '@shared/schema'
import type { Archetype, Ending, EndingSkeleton, Story } from '@shared/schema'
import { INITIAL_STATE, UNLOCK_LABEL } from '@shared/constants'
import { useStoryStore } from '@/store/useStoryStore'
import type { RehearsalState, StoryStore } from '@/store/useStoryStore'
import { HomeView } from '@/components/home/HomeView'
import { RehearsalView } from '@/components/rehearsal/RehearsalView'
import { InterludeView } from '@/components/InterludeView'
import { StageView } from '@/components/StageView'
import { ChoicePanel } from '@/components/stage/ChoicePanel'
import { EndingView } from '@/components/EndingView'
import { COPY } from '@/lib/copy'
import { buildSession } from '@/lib/session'
import type { SavedSession } from '@/lib/session'
import { buildFallbackEnding, FALLBACK_ENDING_COPY } from '@/engine/fallback'
import { validateEnding, validateStory } from '@/engine/validate'
import { applyEffects, visibleChoices } from '@/engine/state'
import { seed } from './helpers/server-fixtures'

/**
 * zustand 的 useStore 在 SSR（renderToStaticMarkup）时读取 getInitialState()，不读 setState 之后的当前状态。
 * getInitialState() 返回的是创建 store 时的那个状态对象；测试里把它原地同步为当前状态，以便用 SSR 校验各 phase 的输出。
 */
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

function renderHome(premise: string, tone: '克制' | '温暖' | '悬疑' = '克制'): string {
  arrange({ phase: 'home', premise, tone })
  return renderToStaticMarkup(<HomeView />)
}

describe('HomeView', () => {
  it('空前提：标题、副标题、placeholder、3 个示例、内容提示齐全，开演按钮禁用', () => {
    const html = renderHome('')
    expect(html).toContain('幕间')
    expect(html).toContain('Interlude')
    expect(html).toContain(COPY.brand.subtitle)
    expect(html).toContain(COPY.brand.contentNote)
    expect(html).toContain(`placeholder="${COPY.home.placeholder}"`)
    for (const example of COPY.examples) expect(html).toContain(example)
    expect(html).toContain('0 / 120')
    expect(html).toMatch(/<button[^>]*class="btn btn--primary home__start"[^>]*disabled=""/)
    expect(html).toContain(COPY.home.emptyHint)
    // 基调三选一，默认「克制」选中
    expect(html).toContain('role="radiogroup"')
    const checked = html.match(/role="radio"[^>]*aria-checked="true"[^>]*>[^<]*/g) ?? []
    expect(checked).toHaveLength(1)
    expect(checked[0]).toContain('克制')
    expect((html.match(/aria-checked="false"/g) ?? []).length).toBe(2)
  })

  it('填好前提后开演按钮可用，示例与基调反映当前选择', () => {
    const premise = COPY.examples[1]
    const html = renderHome(premise, '悬疑')
    expect(html).not.toMatch(/<button[^>]*class="btn btn--primary home__start"[^>]*disabled=""/)
    expect(html).toContain(COPY.home.counter(premise.length, 120))
    expect(html).not.toContain(COPY.home.emptyHint)
    // 选中的示例 chip 与基调
    const pressed = html.match(/aria-pressed="true"[^>]*>[^<]*/g) ?? []
    expect(pressed).toHaveLength(1)
    expect(pressed[0]).toContain(premise)
    const checked = html.match(/role="radio"[^>]*aria-checked="true"[^>]*>[^<]*/g) ?? []
    expect(checked).toHaveLength(1)
    expect(checked[0]).toContain('悬疑')
  })
})

function rehearsal(partial: Partial<RehearsalState>): RehearsalState {
  return {
    status: 'running',
    stage: 'brief',
    brief: null,
    cast: null,
    outline: null,
    error: null,
    ...partial,
  }
}

describe('RehearsalView', () => {
  it('进行中（分幕阶段）：四阶段进度正确，读本与选角内容已出现，选角卡不含秘密', () => {
    arrange({
      phase: 'rehearsal',
      premise: '保研公示前夜，天台传来琴声。',
      tone: '悬疑',
      rehearsal: rehearsal({
        stage: 'outline',
        brief: seed.story.brief,
        cast: seed.story.cast,
        outline: null,
      }),
    })
    const html = renderToStaticMarkup(<RehearsalView />)
    expect(html).toContain(COPY.rehearsal.kicker)
    expect(html).toContain(COPY.rehearsal.sheetTitle)
    expect(html).toContain('保研公示前夜，天台传来琴声。')
    expect(html).toContain('悬疑')

    // 四阶段：读本/选角已完成、分幕进行中、第一幕等待
    const statuses = Array.from(html.matchAll(/data-status="([a-z]+)"/g)).map((match) => match[1])
    expect(statuses).toEqual(['done', 'done', 'active', 'pending'])
    expect((html.match(/✓/g) ?? []).length).toBe(2)
    expect(html).toContain('rehearsal-stage__dot')
    expect(html).toContain(COPY.rehearsal.working('分幕'))
    expect(html).toContain(COPY.rehearsal.stageStatus.done)
    expect(html).toContain(COPY.rehearsal.stageStatus.pending)

    // 读本
    expect(html).toContain(`《${seed.story.brief.title}》`)
    expect(html).toContain(seed.story.brief.logline)

    // 选角：姓名、身份、欲望、声线都在，秘密绝不出现
    for (const member of seed.story.cast) {
      expect(html).toContain(member.name)
      expect(html).toContain(member.identity)
      expect(html).toContain(member.desire)
      expect(html).toContain(member.voice)
      expect(html).not.toContain(member.secret)
    }
    expect(html).toContain(`data-silhouette="${seed.story.cast[0].silhouette}"`)

    // 剧组手记首条与取消
    expect(html).toContain(COPY.rehearsal.crewNotesLabel)
    expect(html).toContain(COPY.rehearsal.crewNotes[0])
    expect(html).toContain(COPY.rehearsal.cancel)
    expect(html).toContain('curtain--left')
    expect(html).toContain('curtain--right')
  })

  it('失败状态：显示「卡住了」、错误信息、卡在哪一阶段与两个出口', () => {
    arrange({
      phase: 'rehearsal',
      premise: '末班校车抛锚。',
      tone: '温暖',
      rehearsal: rehearsal({
        status: 'error',
        stage: 'cast',
        brief: seed.story.brief,
        error: { code: 'NETWORK', message: '无法连接服务，请检查网络' },
      }),
    })
    const html = renderToStaticMarkup(<RehearsalView />)
    expect(html).toContain(COPY.rehearsal.stuck)
    expect(html).toContain('无法连接服务，请检查网络')
    expect(html).toContain('卡在「选角」')
    expect(html).toContain(COPY.rehearsal.retry)
    expect(html).toContain(COPY.rehearsal.useSeed)
    expect(html).toContain('role="alert"')
    const statuses = Array.from(html.matchAll(/data-status="([a-z]+)"/g)).map((match) => match[1])
    expect(statuses).toEqual(['done', 'error', 'pending', 'pending'])
    expect(html).not.toContain(COPY.rehearsal.working('选角'))
  })
})

describe('InterludeView', () => {
  it('编写中：幕布两片、「幕间 · 第二幕编写中」、三行轨迹与光标', () => {
    arrange({
      phase: 'interlude',
      actIndex: 2,
      interlude: {
        status: 'running',
        error: null,
        draft: '{"id":"act-2","title":"灯下的信',
      },
    })
    const html = renderToStaticMarkup(<InterludeView />)
    expect(html).toContain('幕间 · 第二幕编写中')
    expect(html).toContain('curtain--left')
    expect(html).toContain('curtain--right')
    expect((html.match(/class="interlude__trace-line"/g) ?? []).length).toBe(3)
    expect(html).toContain('interlude__cursor')
    expect(html).toContain('灯下的信')
    expect(html).toContain('interlude__phase-note')
    expect(html).toContain(COPY.interlude.phaseNotes[0])
    expect(html).toContain('interlude__elapsed')
  })

  it('空闲态（尚无 draft）显示等待落笔', () => {
    arrange({
      phase: 'interlude',
      actIndex: 3,
      interlude: { status: 'running', error: null, draft: '' },
    })
    const html = renderToStaticMarkup(<InterludeView />)
    expect(html).toContain('幕间 · 第三幕编写中')
    expect(html).toContain(COPY.interlude.waitingLine)
  })

  it('失败态：显示「这一幕没写出来」、错误信息、重试与预置剧目', () => {
    arrange({
      phase: 'interlude',
      actIndex: 3,
      interlude: {
        status: 'error',
        error: { code: 'LLM_TIMEOUT', message: '模型响应超时' },
        draft: '',
      },
    })
    const html = renderToStaticMarkup(<InterludeView />)
    expect(html).toContain(COPY.interlude.failed)
    expect(html).toContain('模型响应超时')
    expect(html).toContain(COPY.interlude.retry)
    expect(html).toContain(COPY.interlude.useSeed)
    expect(html).toContain('role="alert"')
    expect(html).not.toContain('interlude__trace')
  })
})

describe('StageView', () => {
  it('种子第一幕：顶栏、HUD、幕标题卡、首拍整句读屏文本齐全，未到可选状态', () => {
    useStoryStore.getState().useSeed()
    snapshot()
    const html = renderToStaticMarkup(<StageView />)
    const act = seed.story.acts[0]

    // 顶栏
    expect(html).toContain('第一幕')
    expect(html).toContain(COPY.stage.ofTotal)
    expect(html).toContain(seed.story.brief.title)

    // HUD
    expect(html).toContain('aria-label="当前状态"')
    expect(html).toContain('信任')
    expect(html).toContain('压力')
    expect(html).toContain('真相')
    expect((html.match(/<dd class="hud__num">50<\/dd>/g) ?? []).length).toBe(3)

    // 幕标题卡
    expect(html).toContain('act-title')
    expect(html).toContain(act.title)
    expect(html).toContain(act.goal)

    // 当前节拍：可见文本（aria-hidden）+ 整句读屏文本
    const firstBeat = act.beats[0]
    expect(html).toContain(firstBeat.text)
    expect(html).toContain('class="visually-hidden"')
    expect(html).toContain('aria-live="polite"')
    expect(html).toContain(`1 / ${act.beats.length}`)

    // 场景已渲染
    expect(html).toContain('role="img"')
    expect(html).toContain(`data-location="${act.scene.location}"`)

    // 标题卡期间不出现选项与「继续」提示
    expect(html).not.toContain('choices__end')
    expect(html).not.toContain('stage__next')
  })

  it('未到末拍或标题卡未结束时不渲染选项；缺少当前幕时给出提示', () => {
    useStoryStore.getState().useSeed()
    arrange({ beatIndex: seed.story.acts[0].beats.length - 1 })
    const html = renderToStaticMarkup(<StageView />)
    // 首帧仍显示幕标题卡，因此不出现选项
    expect(html).not.toContain('choices__end')

    arrange({ story: { ...seed.story, acts: [seed.story.acts[0]] } as Story, actIndex: 2 })
    const missing = renderToStaticMarkup(<StageView />)
    expect(missing).toContain('找不到第 2 幕的内容')
  })
})

describe('ChoicePanel', () => {
  it('第一幕：三张选项纸片，带出错方向标记与 stagger 序号', () => {
    const act = seed.story.acts[0]
    const choices = visibleChoices(act.choices, { trust: 50, pressure: 50, truth: 50 })
    expect(choices).toHaveLength(3)
    const html = renderToStaticMarkup(
      <ChoicePanel choices={choices} locked={false} lockedId={null} onChoose={() => undefined} />,
    )
    expect(html).toContain(COPY.stage.actEnd)
    expect(html).toContain(COPY.stage.choicesLabel)
    for (const choice of choices) expect(html).toContain(choice.text)
    expect(html).toContain('style="--i:0"')
    expect(html).toContain('style="--i:1"')
    expect(html).toContain('style="--i:2"')
    const effectCount = choices.reduce((sum, choice) => sum + choice.effects.length, 0)
    expect((html.match(/class="choice__cue"/g) ?? []).length).toBe(effectCount)
    expect(html).toContain('data-key="trust" data-dir="down"')
    expect(html).toContain('data-key="pressure" data-dir="up"')
    // D22：后果不再只靠颜色三角，带可见状态名与升降方向
    expect(html).toContain('信任上升')
    expect(html).toContain('压力上升')
    expect(html).toMatch(/>[↑↓]<\/span>信任</)
    expect(html).not.toContain('choice--gated')
    expect(html).not.toContain('disabled=""')
  })

  it('门控选项显示火漆印「解锁」与副文案；locked 时全部禁用且已选项带 pressed', () => {
    const act = seed.story.acts[1]
    const choices = visibleChoices(act.choices, { trust: 74, pressure: 32, truth: 88 })
    const gated = choices.filter((choice) => choice.requires && choice.requires.length > 0)
    expect(gated.map((choice) => choice.id)).toEqual(['c2c'])
    const html = renderToStaticMarkup(
      <ChoicePanel choices={choices} locked={true} lockedId="c2c" onChoose={() => undefined} />,
    )
    expect((html.match(/choice--gated/g) ?? []).length).toBe(1)
    expect(html).toContain('choice__seal')
    expect(html).toContain(COPY.stage.seal)
    expect(html).toContain('choice__gate-text')
    expect(html).toContain(UNLOCK_LABEL)
    expect(html).toContain('信任 ≥ 62')
    expect((html.match(/disabled=""/g) ?? []).length).toBe(choices.length)
    expect(html).toContain('choice--pressed')
  })
})

describe('EndingView', () => {
  it('落幕中：幕布与「落幕中…」', () => {
    arrange({ phase: 'ending', endingPending: true, ending: null })
    const html = renderToStaticMarkup(<EndingView />)
    expect(html).toContain(COPY.ending.pending)
    expect(html).toContain('ending-curtain')
    expect(html).toContain('curtain--left')
    expect(html).toContain('curtain--right')
  })

  it('种子走完 B 路径：结局卡、状态折线、正文、资源提示与三个出口齐全', () => {
    useStoryStore.getState().useSeed()
    useStoryStore.getState().choose('c1a')
    useStoryStore.getState().choose('c2a')
    useStoryStore.getState().choose('c3b')
    const { ending, state, path } = useStoryStore.getState()
    expect(ending?.title).toBe('余温')
    expect(path).toHaveLength(3)
    snapshot()
    const html = renderToStaticMarkup(<EndingView />)
    // 结局卡（纸面）：片名 + 结局标题 + 火漆印章 + 引语 + 角色剪影
    expect(html).toContain('class="ending-card"')
    expect(html).toContain(`aria-label="${seed.story.brief.title} · 结局 ${ending?.title}"`)
    expect(html).toContain(`class="ending-card__play">${seed.story.brief.title}</p>`)
    expect(html).toContain(`class="ending__title ending-card__title">${ending?.title}</h1>`)
    expect(html).toContain(`aria-label="结局原型：${ending?.archetype}"`)
    expect(html).toContain(`class="ending__quote ending-card__quote">${ending?.quote}</blockquote>`)
    expect(html).toContain('cast-row')
    expect((html.match(/class="cast-row__item"/g) ?? []).length).toBe(seed.story.cast.length)
    for (const beat of ending?.beats ?? []) expect(html).toContain(beat.text)
    // 状态折线：三条线各 4 个点（起 + 三幕），图例三项
    expect(html).toContain('class="ending__trend"')
    expect(html).toContain(COPY.ending.trendTitle)
    expect(html).toContain(`aria-label="${COPY.ending.trendAria(state.trust, state.pressure, state.truth)}"`)
    expect((html.match(/<polyline /g) ?? []).length).toBe(3)
    expect((html.match(/<circle /g) ?? []).length).toBe(12)
    expect((html.match(/class="trend-legend__item"/g) ?? []).length).toBe(3)
    expect(html).toContain('ending__resource')
    expect(html).toContain(COPY.ending.resourceNote)
    // D23：选择回响（三次选择 + 状态增减）
    expect(html).toContain(COPY.ending.trailTitle)
    expect((html.match(/class="choice-trail__item"/g) ?? []).length).toBe(path.length)
    expect(html).toContain('choice-trail__effect')
    // 三个出口：保存海报 / 再演一次 / 换个故事
    expect(html).toMatch(/<button[^>]*class="btn btn--primary ending__save"[^>]*>保存海报<\/button>/)
    expect(html).toContain(COPY.ending.replay)
    expect(html).toContain(COPY.ending.changeStory)
    expect(html).toContain('aria-label="当前状态"')
    // 种子专属全息结局卡仍在，且不渲染生成剧目的场景奖励卡
    expect(html).toContain('ending__reward')
    expect(html).toContain('holo__stage')
    expect(html).not.toContain('ending__reward--scene')
    // 导出中的离屏海报节点尚未挂载
    expect(html).not.toContain('poster-stage')
  })

  it('生成剧目使用内置结局模板：奖励卡改用场景卡，不显示种子全息卡，三个出口齐全', () => {
    const skeleton: EndingSkeleton = { id: 'e_ember', title: '', archetype: '余温', rule: [], oneLine: '' }
    const ending: Ending = buildFallbackEnding(skeleton, seed.story)
    const story: Story = { ...seed.story, id: 'story-generated-1', fallback: false, ending }
    arrange({ phase: 'ending', story, ending, endingPending: false })
    const html = renderToStaticMarkup(<EndingView />)
    expect(html).toContain(FALLBACK_ENDING_COPY['余温'].title)
    expect(html).toContain(FALLBACK_ENDING_COPY['余温'].quote)
    // 没有种子全息卡；奖励卡位置改为 16:9 场景卡（SceneSpec 路线）
    expect(html).not.toContain('holo__')
    expect(html).not.toContain('ending--reward')
    expect(html).toContain('class="ending__reward ending__reward--scene"')
    expect(html).toContain('class="ending-reward-card"')
    expect(html).toMatch(/class="scene[^"]*ending-reward-card__scene"/)
    expect(html).toContain(`${ending.archetype} · ${story.brief.title}`)
    expect(html).toContain(COPY.ending.savePoster)
    expect(html).toContain(COPY.ending.replay)
    expect(html).toContain(COPY.ending.changeStory)
  })
})
function makeFinishedSession(): SavedSession {
  const story = seed.story
  const picks: Array<[0 | 1 | 2, string]> = [
    [0, 'c1a'],
    [1, 'c2a'],
    [2, 'c3b'],
  ]
  let state = { ...INITIAL_STATE }
  const path = picks.map(([actIdx, choiceId]) => {
    const choice = story.acts[actIdx].choices.find((item) => item.id === choiceId)
    if (!choice) throw new Error(`seed 缺少选项 ${choiceId}`)
    state = applyEffects(state, choice.effects)
    return {
      actIndex: actIdx + 1,
      choiceId: choice.id,
      text: choice.text,
      effects: Object.fromEntries(choice.effects.map((effect) => [effect.key, effect.delta])),
      stateAfter: state,
    }
  })
  const ending = seed.endings.find((item) => item.archetype === '余温') ?? seed.endings[0]
  const saved = buildSession(
    {
      phase: 'ending',
      premise: '雨夜十一点的琴房',
      tone: '克制',
      story,
      seedEndings: seed.endings,
      actIndex: 3,
      beatIndex: story.acts[2].beats.length - 1,
      state,
      path,
      ending,
      choosing: false,
    },
    1765000000000,
  )
  if (!saved) throw new Error('无法构造已落幕存档')
  return saved
}

describe('ResumeBar（首页继续上一场）', () => {
  it('没有存档时首页不渲染继续条', () => {
    const html = renderHome('')
    expect(html).not.toContain('resume-bar')
  })

  it('未演完的存档：显示「《夜半琴声》上一场还没演完 · 继续」单个继续入口', () => {
    useStoryStore.getState().useSeed()
    const saved = buildSession(useStoryStore.getState(), 1765000000000)
    expect(saved?.runtime.phase).toBe('stage')
    arrange({ phase: 'home', saved })
    const html = renderToStaticMarkup(<HomeView />)
    expect(html).toContain('class="resume-bar"')
    expect(html).toContain(`aria-label="${COPY.home.resumeLabel}"`)
    expect(html).toContain('《夜半琴声》')
    expect(html).toContain(COPY.home.resumeUnfinished)
    expect(html).toContain('class="resume-bar__main"')
    expect(html).not.toContain('resume-bar--finished')
    expect(html).not.toContain(COPY.home.resumeRewatch)
  })

  it('已落幕的存档：显示「上一场已落幕」与「重看结局 / 再来一部」两个出口', () => {
    const saved = makeFinishedSession()
    arrange({ phase: 'home', saved })
    const html = renderToStaticMarkup(<HomeView />)
    expect(html).toContain('resume-bar resume-bar--finished')
    expect(html).toContain('《夜半琴声》')
    expect(html).toContain(COPY.home.resumeFinished)
    expect(html).toContain(COPY.home.resumeRewatch)
    expect(html).toContain(COPY.home.resumeAgain)
    expect(html).not.toContain(COPY.home.resumeUnfinished)
  })
})

describe('buildFallbackEnding', () => {
  for (const archetype of ARCHETYPES) {
    it(`原型「${archetype}」：通过 schema 与 validateEnding，id 与骨架一致`, () => {
      const skeleton: EndingSkeleton = {
        id: `e-${archetype}`,
        title: '',
        archetype: archetype as Archetype,
        rule: [],
        oneLine: '',
      }
      const ending = buildFallbackEnding(skeleton, seed.story)
      expect(() => EndingSchema.parse(ending)).not.toThrow()
      expect(ending.id).toBe(skeleton.id)
      expect(ending.archetype).toBe(archetype)
      expect(ending.title).toBe(FALLBACK_ENDING_COPY[archetype].title)
      expect(ending.beats).toHaveLength(3)
      expect(ending.beats.every((beat) => beat.kind === 'narration' && beat.speaker === null)).toBe(true)
      expect(ending.quote).toBe(FALLBACK_ENDING_COPY[archetype].quote)
      expect(validateEnding(ending, seed.story.cast, skeleton)).toEqual({ ok: true })
      // 场景复用第一幕
      expect(ending.scene).toEqual(seed.story.acts[0].scene)
    })
  }

  it('骨架自带标题时沿用标题，场景回落到默认场景', () => {
    const skeleton: EndingSkeleton = { id: 'e-x', title: '未寄出的信', archetype: '坦白', rule: [], oneLine: '' }
    const ending = buildFallbackEnding(skeleton, { acts: [] })
    expect(ending.title).toBe('未寄出的信')
    expect(ending.scene.theme).toBe('theatre')
    expect(validateEnding(ending, seed.story.cast, skeleton)).toEqual({ ok: true })
    const story: Story = {
      ...seed.story,
      id: 'story-fallback-check',
      fallback: false,
      acts: seed.story.acts.slice(0, 3),
      ending: buildFallbackEnding(
        { id: 'e_ember', title: '', archetype: '余温', rule: [], oneLine: '' },
        { acts: seed.story.acts },
      ),
    }
    expect(validateStory(story)).toEqual({ ok: true })
  })
})
