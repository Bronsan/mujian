import type { Choice, Effect, Gate, StateMap } from '@shared/schema'

export const STATE_MIN = 0
export const STATE_MAX = 100

/** 把状态值截断到 [min, max]，默认 [0, 100]。 */
export function clamp(value: number, min: number = STATE_MIN, max: number = STATE_MAX): number {
  return Math.min(max, Math.max(min, value))
}

/** 纯函数：返回应用 effects 后的新状态，不修改入参。 */
export function applyEffects(state: StateMap, effects: readonly Effect[]): StateMap {
  const next: StateMap = { trust: state.trust, pressure: state.pressure, truth: state.truth }
  for (const effect of effects) {
    next[effect.key] = clamp(next[effect.key] + effect.delta)
  }
  return next
}

/** 单个门控条件：状态值 >= 阈值。 */
export function meetsGate(state: StateMap, gate: Gate): boolean {
  return state[gate.key] >= gate.gte
}

/** 门控数组：全部满足才为 true；undefined / 空数组视为无条件。 */
export function meetsGates(state: StateMap, gates: readonly Gate[] | undefined): boolean {
  if (!gates || gates.length === 0) return true
  return gates.every((gate) => meetsGate(state, gate))
}

/** 是否为门控选项（带有非空 requires）。 */
export function isGatedChoice(choice: Choice): boolean {
  return Boolean(choice.requires && choice.requires.length > 0)
}

/** 返回当前状态下可见的选项（未满足门控的隐藏）。 */
export function visibleChoices(choices: readonly Choice[], state: StateMap): Choice[] {
  return choices.filter((choice) => meetsGates(state, choice.requires))
}
