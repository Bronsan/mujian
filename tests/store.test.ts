import { beforeEach, describe, expect, it } from 'vitest'
import type { StateMap } from '@shared/schema'
import { INITIAL_STATE } from '@shared/constants'
import { useStoryStore } from '@/store/useStoryStore'

const PATHS: Array<{
  name: string
  choices: [string, string, string]
  finalState: StateMap
  archetype: string
  endingTitle: string
}> = [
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

describe('useStoryStore', () => {
  beforeEach(() => {
    useStoryStore.getState().restart()
  })

  it('advanceBeat 逐条推进并在最后一条节拍停住', () => {
    const store = useStoryStore.getState()
    const act = store.story.acts[0]
    expect(useStoryStore.getState().beatIndex).toBe(0)
    useStoryStore.getState().advanceBeat()
    expect(useStoryStore.getState().beatIndex).toBe(1)

    for (let i = 0; i < act.beats.length + 5; i += 1) {
      useStoryStore.getState().advanceBeat()
    }
    expect(useStoryStore.getState().beatIndex).toBe(act.beats.length - 1)
    expect(useStoryStore.getState().actIndex).toBe(1)
    expect(useStoryStore.getState().phase).toBe('stage')
  })

  it('未满足门控的选项不可被选择', () => {
    const store = useStoryStore.getState()
    store.choose('c1a') // trust 38
    expect(useStoryStore.getState().actIndex).toBe(2)

    const before = useStoryStore.getState()
    useStoryStore.getState().choose('c2c') // 需要 trust >= 62

    const after = useStoryStore.getState()
    expect(after.actIndex).toBe(2)
    expect(after.state).toEqual(before.state)
    expect(after.path).toHaveLength(1)
  })

  for (const path of PATHS) {
    it(`路径 ${path.name} 可完整播放到结局「${path.endingTitle}」`, () => {
      for (const choiceId of path.choices) {
        useStoryStore.getState().choose(choiceId)
      }
      const final = useStoryStore.getState()
      expect(final.state).toEqual(path.finalState)
      expect(final.phase).toBe('ending')
      expect(final.path.map((entry) => entry.choiceId)).toEqual(path.choices)
      expect(final.path.map((entry) => entry.actIndex)).toEqual([1, 2, 3])
      expect(final.ending?.archetype).toBe(path.archetype)
      expect(final.ending?.title).toBe(path.endingTitle)
      expect(final.ending?.beats.length).toBeGreaterThanOrEqual(3)
      expect(final.ending?.quote.length).toBeGreaterThan(0)
    })
  }

  it('重新开始会清空路径与状态并回到第一幕', () => {
    useStoryStore.getState().choose('c1b')
    useStoryStore.getState().choose('c2c')
    useStoryStore.getState().choose('c3c')
    expect(useStoryStore.getState().phase).toBe('ending')

    useStoryStore.getState().restart()
    const restarted = useStoryStore.getState()
    expect(restarted.phase).toBe('stage')
    expect(restarted.actIndex).toBe(1)
    expect(restarted.beatIndex).toBe(0)
    expect(restarted.state).toEqual(INITIAL_STATE)
    expect(restarted.path).toEqual([])
    expect(restarted.ending).toBeNull()
  })
})
