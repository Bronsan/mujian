import { describe, expect, it } from 'vitest'
import { INITIAL_STATE } from '@shared/constants'
import type { PathEntry, StateMap } from '@shared/schema'
import { buildTrendSeries, polylinePoints, trendPoints, trendY } from '@/engine/trend'
import type { TrendBox } from '@/engine/trend'

const BOX: TrendBox = { width: 420, height: 232, padX: 30, padY: 22 }

function entry(actIndex: 1 | 2 | 3, stateAfter: StateMap): PathEntry {
  return {
    actIndex,
    choiceId: `c${actIndex}a`,
    text: `选项 ${actIndex}`,
    effects: {},
    stateAfter,
  }
}

describe('buildTrendSeries', () => {
  it('空路径：三条线都只有起点 50', () => {
    const series = buildTrendSeries([])
    expect(series.map((item) => item.key)).toEqual(['trust', 'pressure', 'truth'])
    for (const item of series) {
      expect(item.values).toEqual([INITIAL_STATE[item.key]])
      expect(item.values).toEqual([50])
    }
  })

  it('种子 B 路径终值：三条线长度为 路径 + 1，起点 50，末端等于各维终值', () => {
    const path: PathEntry[] = [
      entry(1, { trust: 38, pressure: 62, truth: 50 }),
      entry(2, { trust: 38, pressure: 70, truth: 30 }),
      entry(3, { trust: 38, pressure: 52, truth: 30 }),
    ]
    const series = buildTrendSeries(path)
    expect(series).toEqual([
      { key: 'trust', values: [50, 38, 38, 38] },
      { key: 'pressure', values: [50, 62, 70, 52] },
      { key: 'truth', values: [50, 50, 30, 30] },
    ])
    expect(series.map((item) => item.values.at(-1))).toEqual([38, 52, 30])
  })

  it('不修改入参路径', () => {
    const path: PathEntry[] = [entry(1, { trust: 60, pressure: 40, truth: 55 })]
    const snapshot = JSON.stringify(path)
    buildTrendSeries(path)
    expect(JSON.stringify(path)).toBe(snapshot)
  })
})

describe('trendPoints', () => {
  it('横向按索引均分：4 个点的 x 为 30 / 150 / 270 / 390', () => {
    const points = trendPoints([50, 38, 52, 30], BOX)
    expect(points.map((point) => point.x)).toEqual([30, 150, 270, 390])
    expect(points.map((point) => point.value)).toEqual([50, 38, 52, 30])
  })

  it('纵向：100 在顶（padY）、0 在底（height - padY）、50 居中，保留两位小数', () => {
    const points = trendPoints([50, 38, 52, 30], BOX)
    expect(points.map((point) => point.y)).toEqual([116, 138.56, 112.24, 153.6])
    expect(trendY(100, BOX)).toBe(22)
    expect(trendY(0, BOX)).toBe(210)
    expect(trendY(50, BOX)).toBe(116)
  })

  it('超出 0–100 的值被钳制在画布内，但 value 保留原值', () => {
    const points = trendPoints([-20, 150], BOX)
    expect(points[0]).toEqual({ x: 30, y: 210, value: -20 })
    expect(points[1]).toEqual({ x: 390, y: 22, value: 150 })
    expect(trendY(150, BOX)).toBe(22)
    expect(trendY(-20, BOX)).toBe(210)
  })

  it('单点：停在左侧起点（x = padX）', () => {
    const points = trendPoints([50], BOX)
    expect(points).toEqual([{ x: 30, y: 116, value: 50 }])
  })

  it('极端小画布（可用宽高为 0）不产生负坐标', () => {
    const tiny: TrendBox = { width: 10, height: 10, padX: 30, padY: 22 }
    expect(trendPoints([50, 50], tiny)).toEqual([
      { x: 30, y: 22, value: 50 },
      { x: 30, y: 22, value: 50 },
    ])
  })
})

describe('polylinePoints', () => {
  it('拼成 SVG points 属性（空格分点、逗号分 x/y）', () => {
    const points = trendPoints([50, 38, 52, 30], BOX)
    expect(polylinePoints(points)).toBe('30,116 150,138.56 270,112.24 390,153.6')
  })

  it('空数组得到空字符串', () => {
    expect(polylinePoints([])).toBe('')
  })
})
