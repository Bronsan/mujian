import type { Act, Outline } from '@shared/schema'
import { describe, expect, it } from 'vitest'
import { resolveEnding } from '@/engine/endings'
import { simulatePaths } from '@/engine/graph'
import { applyEffects, visibleChoices } from '@/engine/state'
import { seed } from './helpers/server-fixtures'

/** 极简三幕：每幕两个无条件选项，效果分别是 trust / truth 同幅变化（用于构造可达性场景）。 */
function tinyAct(index: 1 | 2 | 3, delta: number): Act {
  const scene = structuredClone(seed.story.outline.acts[index - 1].scene)
  return {
    id: `act${index}`,
    index,
    title: `第${index}幕`,
    goal: '目标',
    scene,
    beats: [{ id: 'b1', speaker: null, kind: 'narration', text: '……' }],
    choices: [
      { id: `c${index}a`, text: 'A', effects: [{ key: 'trust', delta }] },
      { id: `c${index}b`, text: 'B', effects: [{ key: 'truth', delta }] },
    ],
  }
}

function tinyOutline(): Outline {
  return {
    title: '测试大纲',
    logline: '一句话',
    acts: structuredClone(seed.story.outline.acts),
    endings: [
      { id: 'e_high', title: '高真相', archetype: '未寄出的信', rule: [{ key: 'truth', gte: 95 }], oneLine: '…' },
      { id: 'e_ember', title: '余温', archetype: '余温', rule: [], oneLine: '…' },
    ],
  }
}

describe('engine/graph: simulatePaths', () => {
  it('种子图：合法路径共 17 条，四个结局全部可达，无不可达告警', () => {
    const result = simulatePaths(seed.story.outline, seed.story.acts)
    expect(result.endings).toEqual({ e_break: 3, e_confess: 4, e_letter: 3, e_ember: 7 })
    expect(Object.values(result.endings).reduce((sum, count) => sum + count, 0)).toBe(17)
    expect(result.unreachable).toEqual([])
  })

  it('种子的四条手工路径分别命中四个结局（A 坦白 / B 余温 / C 崩解 / D 未寄出的信）', () => {
    const paths: Record<string, { picks: [string, string, string]; ending: string }> = {
      A: { picks: ['c1b', 'c2c', 'c3c'], ending: 'e_confess' },
      B: { picks: ['c1a', 'c2a', 'c3b'], ending: 'e_ember' },
      C: { picks: ['c1a', 'c2b', 'c3b'], ending: 'e_break' },
      D: { picks: ['c1c', 'c2b', 'c3a'], ending: 'e_letter' },
    }
    for (const { picks, ending } of Object.values(paths)) {
      let state = { trust: 50, pressure: 50, truth: 50 }
      let ok = true
      for (let i = 0; i < 3; i += 1) {
        const visible = visibleChoices(seed.story.acts[i].choices, state)
        const choice = visible.find((item) => item.id === picks[i])
        if (!choice) {
          ok = false
          break
        }
        state = applyEffects(state, choice.effects)
      }
      expect(ok).toBe(true)
      expect(resolveEnding(state, seed.story.outline.endings).id).toBe(ending)
    }
  })

  it('全部选项都让信任与真相下降：只命中兜底结局，其余结局标记为不可达', () => {
    const acts = [tinyAct(1, -8), tinyAct(2, -8), tinyAct(3, -8)]
    const result = simulatePaths(seed.story.outline, acts)
    expect(result.endings).toEqual({ e_break: 0, e_confess: 0, e_letter: 0, e_ember: 8 })
    expect(result.unreachable).toEqual(['e_break', 'e_confess', 'e_letter'])
  })

  it('没有命中的非兜底结局会进入 unreachable，顺序与 outline.endings 一致', () => {
    const result = simulatePaths(tinyOutline(), [tinyAct(1, -8), tinyAct(2, -8), tinyAct(3, -8)])
    expect(result.endings).toEqual({ e_high: 0, e_ember: 8 })
    expect(result.unreachable).toEqual(['e_high'])
  })

  it('缺失幕时不会崩溃：所有结局计数为 0 且全部不可达', () => {
    const result = simulatePaths(seed.story.outline, [])
    expect(result.endings).toEqual({ e_break: 0, e_confess: 0, e_letter: 0, e_ember: 0 })
    expect(result.unreachable).toEqual(['e_break', 'e_confess', 'e_letter', 'e_ember'])
  })

  it('门控选项在状态不满足时被排除在路径之外', () => {
    const outline: Outline = {
      title: '门控测试',
      logline: '一句话',
      acts: structuredClone(seed.story.outline.acts),
      endings: [{ id: 'e_ember', title: '余温', archetype: '余温', rule: [], oneLine: '…' }],
    }
    const act1 = tinyAct(1, -12) // 两个选项都让某项 -12
    const act2: Act = {
      ...tinyAct(2, 8),
      choices: [
        { id: 'c2a', text: '无条件', effects: [{ key: 'trust', delta: 8 }] },
        { id: 'c2c', text: '门控', effects: [{ key: 'truth', delta: 8 }], requires: [{ key: 'trust', gte: 62 }] },
      ],
    }
    const act3: Act = {
      ...tinyAct(3, 8),
      choices: [{ id: 'c3a', text: '唯一', effects: [{ key: 'pressure', delta: 8 }] }],
    }
    // 第 1 幕：trust=38 或 truth=38；第 2 幕门控要求 trust>=62 永远不满足 → 每条第 1 幕路径只剩 1 个可见选项
    const result = simulatePaths(outline, [act1, act2, act3])
    expect(result.endings.e_ember).toBe(2)
    expect(result.unreachable).toEqual([])
  })
})
