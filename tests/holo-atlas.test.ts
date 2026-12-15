import { describe, expect, it } from 'vitest'
import atlas from '../public/holo/night-rain-piano/atlas.json'
import { parseAtlasMeta } from '@/components/HoloCard'

describe('全息卡图集元数据', () => {
  it('接受 9×7 的《夜半琴声》图集并保持 63 个位姿', () => {
    const meta = parseAtlasMeta(atlas)
    if (!meta) throw new Error('atlas.json 应通过校验')
    expect(meta.cols).toBe(9)
    expect(meta.rows).toBe(7)
    expect(meta.cols * meta.rows).toBe(atlas.poses.length)
    expect(meta.tile).toEqual([401, 585])
    expect(meta.yaw_min).toBe(-18)
    expect(meta.yaw_max).toBe(18)
    expect(meta.pitch_min).toBe(-10.5)
    expect(meta.pitch_max).toBe(10.5)
    expect(atlas.poses).toHaveLength(63)
  })

  it('拒绝缺字段或范围非法的元数据', () => {
    const base = atlas as unknown as Record<string, unknown>
    expect(parseAtlasMeta(null)).toBeNull()
    expect(parseAtlasMeta({ ...base, tile: [401] })).toBeNull()
    expect(parseAtlasMeta({ ...base, cols: 9.5 })).toBeNull()
    expect(parseAtlasMeta({ ...base, rows: 1 })).toBeNull()
    expect(parseAtlasMeta({ ...base, yaw_max: base.yaw_min })).toBeNull()
    expect(parseAtlasMeta({ ...base, pitch_min: 'cold' })).toBeNull()
  })
})
