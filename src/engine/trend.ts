import type { PathEntry, StateKey } from '@shared/schema'
import { STATE_KEYS } from '@shared/schema'
import { INITIAL_STATE } from '@shared/constants'

/** 一条状态折线：起点固定 50，之后是每次选择后的状态值。 */
export interface TrendSeries {
  key: StateKey
  /** 长度 = path.length + 1；values[0] 恒为初始值 50 */
  values: number[]
}

/** 状态折线数据：三条线（信任 / 压力 / 真相）共用同一组横坐标（选择次数）。 */
export function buildTrendSeries(path: readonly PathEntry[]): TrendSeries[] {
  return STATE_KEYS.map((key) => ({
    key,
    values: [INITIAL_STATE[key], ...path.map((entry) => entry.stateAfter[key])],
  }))
}

export interface TrendPoint {
  x: number
  y: number
  value: number
}

export interface TrendBox {
  width: number
  height: number
  /** 左右留白 */
  padX: number
  /** 上下留白 */
  padY: number
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * 把 0–100 的状态值映射到 SVG 坐标：横向按索引均分，纵向 100 在顶、0 在底。
 * 超出 0–100 的值会被钳制，保证折线不越出画布。
 */
export function trendPoints(values: readonly number[], box: TrendBox): TrendPoint[] {
  const count = values.length
  const innerW = Math.max(0, box.width - box.padX * 2)
  const innerH = Math.max(0, box.height - box.padY * 2)
  return values.map((value, index) => {
    const x = count <= 1 ? box.padX : box.padX + (innerW * index) / (count - 1)
    const clamped = Math.max(0, Math.min(100, value))
    const y = box.padY + innerH * (1 - clamped / 100)
    return { x: round2(x), y: round2(y), value }
  })
}

/** SVG polyline 的 points 属性。 */
export function polylinePoints(points: readonly Pick<TrendPoint, 'x' | 'y'>[]): string {
  return points.map((point) => `${point.x},${point.y}`).join(' ')
}

/** 状态值映射到纵坐标（无折线场景，如水平网格线）。 */
export function trendY(value: number, box: TrendBox): number {
  const innerH = Math.max(0, box.height - box.padY * 2)
  const clamped = Math.max(0, Math.min(100, value))
  return round2(box.padY + innerH * (1 - clamped / 100))
}
