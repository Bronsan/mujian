import { describe, expect, it } from 'vitest'
import seedJson from '@/data/seeds/night-piano.json'
import { SeedFile, Runtime } from '@shared/schema'
import type { PathEntry, StateMap } from '@shared/schema'
import { BREAKDOWN, INITIAL_STATE, TRUST_GATE, TRUTH_GATE } from '@shared/constants'
import { applyEffects, clamp, meetsGate, visibleChoices } from '@/engine/state'
import { findEndingByArchetype, resolveEnding } from '@/engine/endings'
import { validateEnding, validateStory } from '@/engine/validate'
import { simulatePaths } from '@/engine/graph'
import {
  BUILTIN_SEED_IDS,
  CLASSROOM_LIBRARY,
  CLASSROOM_SEED_IDS,
  DEFAULT_SEED_ID,
  SEED_IDS,
  SEED_LIBRARY,
  isSeedId,
  loadSeed,
  matchSeedByGenre,
  matchSeedByPremise,
} from '@/lib/seed'

interface BaselinePath {
  name: string
  choices: [string, string, string]
  finalState: StateMap
  archetype: string
  endingTitle: string
}

const BASELINE_PATHS: BaselinePath[] = [
  {
    name: 'A',
    choices: ['c1b', 'c2c', 'c3c'],
    finalState: { trust: 74, pressure: 32, truth: 88 },
    archetype: '坦白',
    endingTitle: '把话说出口',
  },
  {
    name: 'B',
    choices: ['c1a', 'c2a', 'c3b'],
    finalState: { trust: 38, pressure: 52, truth: 30 },
    archetype: '余温',
    endingTitle: '余温',
  },
  {
    name: 'C',
    choices: ['c1a', 'c2b', 'c3b'],
    finalState: { trust: 38, pressure: 88, truth: 54 },
    archetype: '崩解',
    endingTitle: '雨停之前',
  },
  {
    name: 'D',
    choices: ['c1c', 'c2b', 'c3a'],
    finalState: { trust: 54, pressure: 60, truth: 80 },
    archetype: '未寄出的信',
    endingTitle: '未寄出的信',
  },
]

describe('种子数据', () => {
  it('通过 SeedFile.parse 校验', () => {
    const seed = SeedFile.parse(seedJson)
    expect(seed.version).toBe(1)
    expect(seed.story.brief.title).toBe('夜半琴声')
    expect(seed.story.acts).toHaveLength(3)
    expect(seed.endings).toHaveLength(4)
    const loaded = loadSeed()
    expect(loaded.story.fallback).toBe(true)
    expect(loaded.state).toEqual(INITIAL_STATE)
  })

  it('常量阈值与文档一致', () => {
    expect(INITIAL_STATE).toEqual({ trust: 50, pressure: 50, truth: 50 })
    expect(TRUST_GATE).toBe(62)
    expect(TRUTH_GATE).toBe(68)
    expect(BREAKDOWN).toBe(75)
  })
})

describe('基准路径 A/B/C/D', () => {
  for (const path of BASELINE_PATHS) {
    it(`路径 ${path.name}: ${path.choices.join(' > ')}`, () => {
      const seed = SeedFile.parse(seedJson)
      let state: StateMap = { ...INITIAL_STATE }
      const recorded: PathEntry[] = []

      seed.story.acts.forEach((act, index) => {
        const choiceId = path.choices[index]
        const visible = visibleChoices(act.choices, state)
        const choice = visible.find((item) => item.id === choiceId)
        if (!choice) {
          throw new Error(`路径 ${path.name} 第 ${act.index} 幕：选项 ${choiceId} 当前不可见`)
        }
        state = applyEffects(state, choice.effects)

        const effects: PathEntry['effects'] = {}
        for (const effect of choice.effects) {
          effects[effect.key] = (effects[effect.key] ?? 0) + effect.delta
        }

        recorded.push({
          actIndex: act.index,
          choiceId: choice.id,
          text: choice.text,
          effects,
          stateAfter: state,
        })
      })

      expect(state).toEqual(path.finalState)

      const skeleton = resolveEnding(state, seed.story.outline.endings)
      expect(skeleton.archetype).toBe(path.archetype)

      const ending = findEndingByArchetype(seed.endings, skeleton.archetype)
      expect(ending.title).toBe(path.endingTitle)

      const runtime = Runtime.parse({
        phase: 'ending',
        actIndex: 3,
        beatIndex: 0,
        state,
        path: recorded,
      })
      expect(runtime.path.map((entry) => entry.choiceId)).toEqual(path.choices)
    })
  }
})

describe('五部内置种子 + 三部课堂实例（D8/D10/D19）', () => {
  it('种子目录与 id 列表一致，默认种子是《夜半琴声》', () => {
    expect(DEFAULT_SEED_ID).toBe('seed-night-piano')
    expect(BUILTIN_SEED_IDS).toEqual(['seed-night-piano', 'seed-bus', 'seed-desk', 'seed-zero', 'seed-overtime'])
    expect(CLASSROOM_SEED_IDS).toEqual(['seed-yueyang', 'seed-mulan', 'seed-shizuo'])
    expect(SEED_IDS).toEqual([...BUILTIN_SEED_IDS, ...CLASSROOM_SEED_IDS])
    expect(SEED_LIBRARY.map((meta) => meta.id)).toEqual([...BUILTIN_SEED_IDS])
    expect(SEED_LIBRARY.map((meta) => meta.title)).toEqual(['夜半琴声', '最后一班校车', '第七个工位', '零点协议', '加时赛'])
    expect(CLASSROOM_LIBRARY.map((meta) => meta.id)).toEqual([...CLASSROOM_SEED_IDS])
    expect(CLASSROOM_LIBRARY.map((meta) => meta.title)).toEqual(['岳阳楼记', '木兰诗', '论语·侍坐'])
    expect(isSeedId('seed-bus')).toBe(true)
    expect(isSeedId('seed-yueyang')).toBe(true)
    expect(isSeedId('seed-mulan')).toBe(true)
    expect(isSeedId('seed-shizuo')).toBe(true)
    expect(isSeedId('seed-unknown')).toBe(false)
    for (const meta of [...SEED_LIBRARY, ...CLASSROOM_LIBRARY]) {
      expect(meta.genre.length).toBeGreaterThan(0)
      expect(meta.premise.length).toBeGreaterThan(0)
      expect(meta.logline.length).toBeGreaterThan(0)
    }
  })

  for (const seedId of SEED_IDS) {
    it(`${seedId}：故事与结局校验通过，四个结局全部可达`, () => {
      const loaded = loadSeed(seedId)
      expect(loaded.story.acts).toHaveLength(3)
      expect(loaded.endings).toHaveLength(4)
      expect(loaded.state).toEqual(INITIAL_STATE)

      const storyIssues = validateStory(loaded.story)
      expect(storyIssues.ok ? [] : storyIssues.issues).toEqual([])
      for (const ending of loaded.endings) {
        const skeleton = loaded.story.outline.endings.find((item) => item.id === ending.id)
        expect(skeleton).toBeDefined()
        if (!skeleton) continue
        const result = validateEnding(ending, loaded.story.cast, skeleton)
        expect(result.ok ? [] : result.issues).toEqual([])
      }

      // 穷举所有合法路径：四类结局都至少有一条可达路径，且每幕都有无条件选项
      const sim = simulatePaths(loaded.story.outline, loaded.story.acts)
      expect(sim.unreachable).toEqual([])
      const reached: Record<string, number> = {}
      let totalPaths = 0
      const walk = (index: number, state: StateMap): void => {
        const act = loaded.story.acts[index]
        for (const choice of visibleChoices(act.choices, state)) {
          const next = applyEffects(state, choice.effects)
          if (index === loaded.story.acts.length - 1) {
            const skeleton = resolveEnding(next, loaded.story.outline.endings)
            const ending = findEndingByArchetype(loaded.endings, skeleton.archetype)
            expect(ending.archetype).toBe(skeleton.archetype)
            reached[skeleton.archetype] = (reached[skeleton.archetype] ?? 0) + 1
            totalPaths += 1
          } else {
            walk(index + 1, next)
          }
        }
      }
      walk(0, { ...INITIAL_STATE })
      // 五部种子共用同一套数值骨架：17 条合法路径，四结局分布 3 / 4 / 3 / 7
      expect(totalPaths).toBe(17)
      expect(reached).toEqual({ 崩解: 3, 坦白: 4, 未寄出的信: 3, 余温: 7 })
    })
  }

  it('D10 男性向新种子：科幻《零点协议》与成长《加时赛》', () => {
    const zero = loadSeed('seed-zero')
    expect(zero.story.brief.title).toBe('零点协议')
    expect(zero.story.brief.genre).toBe('科幻')
    expect(zero.story.brief.contentNote).toBeUndefined()
    expect(zero.story.cast.map((member) => member.name)).toEqual(['陆沉', '程砚', '韩震'])
    expect(zero.endings.map((ending) => ending.title)).toEqual(['静默重启', '零点之后', '离线日志', '照常值守'])

    const overtime = loadSeed('seed-overtime')
    expect(overtime.story.brief.title).toBe('加时赛')
    expect(overtime.story.brief.genre).toBe('成长')
    expect(overtime.story.brief.contentNote).toBeUndefined()
    expect(overtime.story.cast.map((member) => member.name)).toEqual(['江野', '裴锐', '秦川'])
    expect(overtime.endings.map((ending) => ending.title)).toEqual(['退赛声明', '一起上场', '未交的声明', '明年再来'])
  })

  it('genre 精确匹配种子，无匹配回落《夜半琴声》', () => {
    expect(matchSeedByGenre('校园悬疑')).toBe('seed-bus')
    expect(matchSeedByGenre('职场')).toBe('seed-desk')
    expect(matchSeedByGenre('校园心理')).toBe('seed-night-piano')
    expect(matchSeedByGenre('科幻')).toBe('seed-zero')
    expect(matchSeedByGenre('成长')).toBe('seed-overtime')
    expect(matchSeedByGenre('武侠')).toBe(DEFAULT_SEED_ID)
    expect(matchSeedByGenre('温情')).toBe(DEFAULT_SEED_ID)
    expect(matchSeedByGenre(undefined)).toBe(DEFAULT_SEED_ID)
  })

  it('前提关键词匹配种子，挑不到回落《夜半琴声》', () => {
    expect(matchSeedByPremise('末班校车在雨里抛锚，车上多了一个不该出现的人。')).toBe('seed-bus')
    expect(matchSeedByPremise('入职第一天，我发现工位上坐着另一个我。')).toBe('seed-desk')
    expect(matchSeedByPremise('零点前七分钟，主控室收到一条最高权限指令。')).toBe('seed-zero')
    expect(matchSeedByPremise('总决赛决胜局开始前，战队里有人收了钱。')).toBe('seed-overtime')
    // 课堂实例：静态演示 / 断网时按篇名与名句命中对应课堂剧本
    expect(matchSeedByPremise('《岳阳楼记》先天下之忧而忧，后天下之乐而乐——把洞庭湖之夜排成一出三幕幕布剧。')).toBe('seed-yueyang')
    expect(matchSeedByPremise('《木兰诗》可汗大点兵，木兰替父从军——把这首北朝民歌排成一出三幕幕布剧。')).toBe('seed-mulan')
    expect(matchSeedByPremise('《论语·侍坐》孔子问志，四个弟子各言其志——把这段对话排成一出三幕幕布剧。')).toBe('seed-shizuo')
    expect(matchSeedByPremise('保研公示前夜，天台传来琴声。')).toBe(DEFAULT_SEED_ID)
    // 通用词不误判：日常题材里的「协议」「指令」「冠军」不该被当成科幻 / 电竞
    expect(matchSeedByPremise('签下离婚协议的那天，她把戒指留在了桌上。')).toBe(DEFAULT_SEED_ID)
    expect(matchSeedByPremise('教练说，听从指令，把冠军留在明年。')).toBe(DEFAULT_SEED_ID)
    expect(matchSeedByPremise('')).toBe(DEFAULT_SEED_ID)
    expect(matchSeedByPremise(undefined)).toBe(DEFAULT_SEED_ID)
  })
})

describe('engine/state', () => {
  it('clamp 截断到 [0, 100]', () => {
    expect(clamp(-5)).toBe(0)
    expect(clamp(0)).toBe(0)
    expect(clamp(42)).toBe(42)
    expect(clamp(100)).toBe(100)
    expect(clamp(120)).toBe(100)
    expect(clamp(5, 0, 3)).toBe(3)
  })

  it('applyEffects 不修改入参，并在边界截断', () => {
    const before: StateMap = { trust: 95, pressure: 5, truth: 50 }
    const after = applyEffects(before, [
      { key: 'trust', delta: 12 },
      { key: 'pressure', delta: -12 },
    ])
    expect(after).toEqual({ trust: 100, pressure: 0, truth: 50 })
    expect(before).toEqual({ trust: 95, pressure: 5, truth: 50 })
  })

  it('meetsGate 判断状态值 >= 阈值', () => {
    const state: StateMap = { trust: 61, pressure: 50, truth: 68 }
    expect(meetsGate(state, { key: 'trust', gte: 62 })).toBe(false)
    expect(meetsGate(state, { key: 'trust', gte: 61 })).toBe(true)
    expect(meetsGate(state, { key: 'truth', gte: 68 })).toBe(true)
  })

  it('visibleChoices 隐藏未满足门控的选项', () => {
    const seed = SeedFile.parse(seedJson)
    const act2 = seed.story.acts.find((act) => act.index === 2)
    const act3 = seed.story.acts.find((act) => act.index === 3)
    if (!act2 || !act3) throw new Error('种子缺少第二幕或第三幕')

    const lockedIds = visibleChoices(act2.choices, { trust: 61, pressure: 50, truth: 50 }).map((c) => c.id)
    expect(lockedIds).toEqual(['c2a', 'c2b'])

    const unlockedIds = visibleChoices(act2.choices, { trust: 62, pressure: 50, truth: 50 }).map((c) => c.id)
    expect(unlockedIds).toEqual(['c2a', 'c2b', 'c2c'])

    const locked3 = visibleChoices(act3.choices, { trust: 50, pressure: 50, truth: 67 }).map((c) => c.id)
    expect(locked3).toEqual(['c3a', 'c3b'])

    const unlocked3 = visibleChoices(act3.choices, { trust: 50, pressure: 50, truth: 68 }).map((c) => c.id)
    expect(unlocked3).toEqual(['c3a', 'c3b', 'c3c'])
  })
})

describe('engine/endings', () => {
  it('按 outline.endings 顺序取第一条命中，崩解优先于坦白', () => {
    const seed = SeedFile.parse(seedJson)
    const skeleton = resolveEnding(
      { trust: 90, pressure: 75, truth: 90 },
      seed.story.outline.endings,
    )
    expect(skeleton.archetype).toBe('崩解')
    expect(skeleton.id).toBe('e_break')
  })

  it('无规则命中且无兜底时抛出错误', () => {
    const endings = [
      {
        id: 'e_only',
        title: '只有一个',
        archetype: '坦白' as const,
        rule: [{ key: 'trust' as const, gte: 100 }],
        oneLine: '不可能命中',
      },
    ]
    expect(() => resolveEnding({ trust: 50, pressure: 50, truth: 50 }, endings)).toThrow()
  })

  it('找不到对应原型的预写结局时抛出错误', () => {
    const seed = SeedFile.parse(seedJson)
    const withoutEmber = seed.endings.filter((ending) => ending.archetype !== '余温')
    expect(() => findEndingByArchetype(withoutEmber, '余温')).toThrow()
  })
})
