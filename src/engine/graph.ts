import type { Act, Outline, StateMap } from '@shared/schema'
import { INITIAL_STATE } from '@shared/constants'
import { applyEffects, visibleChoices } from './state'
import { resolveEnding } from './endings'

export interface PathSimulation {
  /** key 为 outline.endings 中的结局骨架 id，value 为命中的合法路径数 */
  endings: Record<string, number>
  /** 没有任何路径能到达的结局骨架 id */
  unreachable: string[]
}

/**
 * 穷举三幕全部合法路径（每幕只走当前状态下可见的选项），统计各结局命中次数。
 * 纯函数；不判定「坏路径」，只给导演视图提供分布。三幕各 ≤3 个选项，最多 27 条路径。
 */
export function simulatePaths(outline: Outline, acts: readonly Act[]): PathSimulation {
  const endings: Record<string, number> = {}
  for (const skeleton of outline.endings) endings[skeleton.id] = 0

  const byIndex = new Map<number, Act>()
  for (const act of acts) byIndex.set(act.index, act)

  const walk = (index: 1 | 2 | 3, state: StateMap): void => {
    const act = byIndex.get(index)
    if (!act) return
    for (const choice of visibleChoices(act.choices, state)) {
      const nextState = applyEffects(state, choice.effects)
      if (index === 3) {
        const skeleton = resolveEnding(nextState, outline.endings)
        endings[skeleton.id] = (endings[skeleton.id] ?? 0) + 1
      } else {
        walk((index + 1) as 2 | 3, nextState)
      }
    }
  }

  walk(1, INITIAL_STATE)

  const unreachable = outline.endings
    .filter((skeleton) => (endings[skeleton.id] ?? 0) === 0)
    .map((skeleton) => skeleton.id)

  return { endings, unreachable }
}
