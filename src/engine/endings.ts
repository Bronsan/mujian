import type { Archetype, Ending, EndingRule, EndingSkeleton, StateMap } from '@shared/schema'

/** 判断单条结局规则是否命中（gte / lte 都是必填边界时才检查）。 */
export function meetsEndingRule(state: StateMap, rule: EndingRule): boolean {
  const value = state[rule.key]
  if (rule.gte !== undefined && value < rule.gte) return false
  if (rule.lte !== undefined && value > rule.lte) return false
  return true
}

/** 骨架的全部规则都命中（空数组 = 兜底，恒为 true）。 */
export function matchesEndingSkeleton(state: StateMap, skeleton: EndingSkeleton): boolean {
  return skeleton.rule.every((rule) => meetsEndingRule(state, rule))
}

/**
 * 按 story.outline.endings 的顺序取第一条所有 rule 都命中的结局骨架。
 * 合法数据最后一个骨架规则为空，必然命中；否则抛出错误。
 */
export function resolveEnding(state: StateMap, endings: readonly EndingSkeleton[]): EndingSkeleton {
  const matched = endings.find((skeleton) => matchesEndingSkeleton(state, skeleton))
  if (!matched) {
    throw new Error('无法判定结局：没有命中的结局规则，且缺少兜底结局')
  }
  return matched
}

/** 按原型从预写结局中取出对应结局。 */
export function findEndingByArchetype(endings: readonly Ending[], archetype: Archetype): Ending {
  const matched = endings.find((ending) => ending.archetype === archetype)
  if (!matched) {
    throw new Error(`找不到原型为「${archetype}」的预写结局`)
  }
  return matched
}
