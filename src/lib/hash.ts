/**
 * 确定性哈希与伪随机数。
 * 场景渲染的变体（云的位置、尘土种子、道具槽偏移、呼吸相位）全部来自这里，
 * 同一场景多次渲染、刷新页面都完全一致，不使用 Math.random()。
 */

/** FNV-1a 32 位字符串哈希。 */
export function hashString(input: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

/** mulberry32：返回 [0, 1) 的确定性伪随机数发生器。 */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 在 [min, max) 内取确定性随机数。 */
export function randRange(rand: () => number, min: number, max: number): number {
  return min + (max - min) * rand()
}
