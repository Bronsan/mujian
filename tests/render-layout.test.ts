import { describe, expect, it } from 'vitest'
import { LOCATIONS, MOODS, PALETTES, PROPS, SILHOUETTES, TIMES } from '@shared/schema'
import type { Cast, Prop, SceneSpec } from '@shared/schema'
import { hashString, mulberry32, randRange } from '@/lib/hash'
import { MOOD_SETTINGS, PALETTE_DEFS, buildSceneTheme, mixHex, shade } from '@/render/palette'
import {
  PROP_SLOT_KIND,
  STAGE_SAFE_LEFT,
  STAGE_SAFE_RIGHT,
  layoutScene,
  rectsOverlap,
} from '@/render/layout'
import {
  PLAYER_BOX,
  PLAYER_DETAILS,
  PLAYER_HIGHLIGHT,
  PLAYER_PATH,
  SILHOUETTE_BACK_DETAILS,
  SILHOUETTE_BACK_HIGHLIGHTS,
  SILHOUETTE_BACK_PATHS,
  SILHOUETTE_BOX,
  SILHOUETTE_DETAILS,
  SILHOUETTE_FACES,
  SILHOUETTE_HIGHLIGHTS,
  SILHOUETTE_PATHS,
} from '@/render/silhouettes'
import { seed } from './helpers/server-fixtures'

const cast = seed.story.cast as Cast

function dialogueSpeaker(sceneIndex: number): string {
  const act = seed.story.acts[sceneIndex]
  const beat = act.beats.find((item) => item.kind === 'dialogue' && item.speaker !== null)
  if (!beat || beat.speaker === null) throw new Error('种子幕缺少对白节拍')
  return beat.speaker
}

function seedLayout(sceneIndex: number, variantSeed = 20261214) {
  const act = seed.story.acts[sceneIndex]
  return layoutScene({
    spec: act.scene,
    cast,
    speakerId: dialogueSpeaker(sceneIndex),
    variantSeed,
  })
}

function assertNoOverlap(items: Array<{ label: string; rect: { x: number; y: number; width: number; height: number } }>) {
  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) {
      if (rectsOverlap(items[i].rect, items[j].rect)) {
        throw new Error(`${items[i].label} 与 ${items[j].label} 重叠`)
      }
    }
  }
}

describe('hash 与 mulberry32', () => {
  it('hashString 稳定且区分输入', () => {
    expect(hashString('seed-night-piano:act1')).toBe(hashString('seed-night-piano:act1'))
    expect(hashString('a')).not.toBe(hashString('b'))
    expect(hashString('')).toBe(0x811c9dc5)
    expect(Number.isInteger(hashString('x'))).toBe(true)
    expect(hashString('x')).toBeGreaterThanOrEqual(0)
  })

  it('mulberry32 同种子同序列、值落在 [0,1)', () => {
    const a = mulberry32(1234)
    const b = mulberry32(1234)
    const c = mulberry32(4321)
    const seqA = Array.from({ length: 8 }, () => a())
    const seqB = Array.from({ length: 8 }, () => b())
    const seqC = Array.from({ length: 8 }, () => c())
    expect(seqA).toEqual(seqB)
    expect(seqA).not.toEqual(seqC)
    for (const value of seqA) {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
    expect(randRange(mulberry32(7), 10, 20)).toBeGreaterThanOrEqual(10)
    expect(randRange(mulberry32(7), 10, 20)).toBeLessThan(20)
  })
})

describe('调色板与主题', () => {
  it('5 套 palette 都给出 5 个 time 的三段天空与完整纸色', () => {
    for (const palette of PALETTES) {
      const def = PALETTE_DEFS[palette]
      for (const time of TIMES) {
        const sky = def.sky[time]
        expect(sky).toHaveLength(3)
        for (const color of sky) expect(color).toMatch(/^#[0-9a-f]{6}$/i)
      }
      for (const color of [def.far, def.mid, def.near, def.floor, def.propFill, def.ink]) {
        expect(color).toMatch(/^#[0-9a-f]{6}$/i)
      }
    }
  })

  it('buildSceneTheme 按 time 取天空、按 mood 取光效参数', () => {
    for (const palette of PALETTES) {
      for (const time of TIMES) {
        for (const mood of MOODS) {
          const theme = buildSceneTheme({ palette, time, mood })
          const sky = PALETTE_DEFS[palette].sky[time]
          expect([theme.skyTop, theme.skyMid, theme.skyBottom]).toEqual([...sky])
          expect(theme.vignette).toBe(MOOD_SETTINGS[mood].vignette)
          expect(theme.keyLight).toBe(MOOD_SETTINGS[mood].keyLight)
          expect(theme.dust).toBe(MOOD_SETTINGS[mood].dust)
          expect(theme.glass).toMatch(/^#[0-9a-f]{6}$/i)
        }
      }
    }
    expect(buildSceneTheme({ palette: 'cold', time: 'night', mood: 'calm' }).stars).toBe(16)
    expect(buildSceneTheme({ palette: 'cold', time: 'day', mood: 'calm' }).stars).toBe(0)
    expect(buildSceneTheme({ palette: 'cold', time: 'dawn', mood: 'calm' }).stars).toBe(8)
    expect(buildSceneTheme({ palette: 'cold', time: 'dusk', mood: 'calm' }).stars).toBe(8)
    expect(buildSceneTheme({ palette: 'cold', time: 'rain', mood: 'calm' }).stars).toBe(0)
  })

  it('mixHex 与 shade 按比例混合', () => {
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080')
    expect(mixHex('#ff0000', '#0000ff', 1)).toBe('#0000ff')
    expect(shade('#ffffff', -1)).toBe('#000000')
    expect(shade('#000000', 0)).toBe('#000000')
  })
})

describe('剪影与道具分类', () => {
  it('5 套剪影路径齐全且互不相同，主角背影路径存在', () => {
    expect(SILHOUETTES).toHaveLength(5)
    const paths = SILHOUETTES.map((key) => SILHOUETTE_PATHS[key])
    for (const path of paths) {
      expect(path.startsWith('M')).toBe(true)
      expect(path.length).toBeGreaterThan(200)
    }
    expect(new Set(paths).size).toBe(5)
    expect(PLAYER_PATH.startsWith('M')).toBe(true)
    expect(SILHOUETTE_BOX).toEqual({ width: 140, height: 300 })
    expect(PLAYER_BOX).toEqual({ width: 200, height: 260 })
  })

  it('5 套剪影都配有线稿细节与受光面高光，主角背影同样有细节层', () => {
    for (const key of SILHOUETTES) {
      expect(SILHOUETTE_DETAILS[key].startsWith('M')).toBe(true)
      expect(SILHOUETTE_DETAILS[key].length).toBeGreaterThan(40)
      expect(SILHOUETTE_HIGHLIGHTS[key].startsWith('M')).toBe(true)
      expect(SILHOUETTE_HIGHLIGHTS[key].endsWith('Z')).toBe(true)
    }
    const detailSet = new Set(SILHOUETTES.map((key) => SILHOUETTE_DETAILS[key]))
    expect(detailSet.size).toBe(SILHOUETTES.length)
    expect(PLAYER_DETAILS.startsWith('M')).toBe(true)
    expect(PLAYER_HIGHLIGHT.endsWith('Z')).toBe(true)
  })

  it('D10：5 套剪影都有正面五官与背面两版，正背面轮廓互不相同', () => {
    const frontPaths = SILHOUETTES.map((key) => SILHOUETTE_PATHS[key])
    const backPaths = SILHOUETTES.map((key) => SILHOUETTE_BACK_PATHS[key])
    expect(new Set(backPaths).size).toBe(SILHOUETTES.length)
    for (const key of SILHOUETTES) {
      expect(SILHOUETTE_BACK_PATHS[key].startsWith('M')).toBe(true)
      expect(SILHOUETTE_BACK_PATHS[key].length).toBeGreaterThan(200)
      expect(SILHOUETTE_BACK_PATHS[key]).not.toBe(SILHOUETTE_PATHS[key])
      expect(SILHOUETTE_BACK_DETAILS[key].startsWith('M')).toBe(true)
      expect(SILHOUETTE_BACK_DETAILS[key].length).toBeGreaterThan(40)
      expect(SILHOUETTE_BACK_HIGHLIGHTS[key].startsWith('M')).toBe(true)
      expect(SILHOUETTE_BACK_HIGHLIGHTS[key].endsWith('Z')).toBe(true)
      expect(SILHOUETTE_FACES[key].startsWith('M')).toBe(true)
      expect(SILHOUETTE_FACES[key].length).toBeGreaterThan(30)
    }
    expect(new Set(frontPaths).size).toBe(SILHOUETTES.length)
    expect(new Set(SILHOUETTES.map((key) => SILHOUETTE_BACK_DETAILS[key])).size).toBe(SILHOUETTES.length)
    expect(new Set(SILHOUETTES.map((key) => SILHOUETTE_FACES[key])).size).toBe(SILHOUETTES.length)
    for (const key of SILHOUETTES) {
      expect(SILHOUETTE_BACK_DETAILS[key]).not.toBe(SILHOUETTE_DETAILS[key])
    }
  })

  it('20 个道具枚举全部有摆放类别，D4 的 12 个道具分类正确', () => {
    for (const prop of PROPS) {
      expect(PROP_SLOT_KIND[prop]).toBeTruthy()
    }
    const expected: Record<string, string> = {
      piano: 'big',
      desk: 'big',
      chair: 'mid',
      window: 'wall',
      lamp: 'mid',
      letter: 'small',
      phone: 'small',
      railing: 'band',
      moon: 'sky',
      rain: 'fx',
      clock: 'wall',
      books: 'small',
    }
    for (const [prop, kind] of Object.entries(expected)) {
      expect(PROP_SLOT_KIND[prop as Prop]).toBe(kind)
    }
  })
})

describe('layoutScene：种子三幕', () => {
  for (let i = 0; i < 3; i += 1) {
    const act = seed.story.acts[i]

    it(`第 ${i + 1} 幕对白：道具齐全、安全区内、互不重叠、说话人位于主道具反侧`, () => {
      const layout = seedLayout(i)
      const groundProps = act.scene.props.filter((prop) => !['fx', 'sky', 'band'].includes(PROP_SLOT_KIND[prop]))
      expect(layout.props.map((item) => item.prop)).toEqual(groundProps)
      expect(layout.skyProps.map((item) => item.prop)).toEqual(act.scene.props.filter((p) => PROP_SLOT_KIND[p] === 'sky'))
      expect(layout.band?.prop ?? null).toBe(act.scene.props.includes('railing') ? 'railing' : null)
      expect(layout.hasRain).toBe(act.scene.props.includes('rain'))
      expect(layout.showNameplates).toBe(true)
      expect(layout.actors).toHaveLength(3)
      expect(layout.player).toBeNull()

      for (const item of layout.props) {
        expect(item.rect.x).toBeGreaterThanOrEqual(STAGE_SAFE_LEFT)
        expect(item.rect.x + item.rect.width).toBeLessThanOrEqual(STAGE_SAFE_RIGHT)
        expect(item.rect.y).toBeGreaterThanOrEqual(64)
        expect(item.rect.y + item.rect.height).toBeLessThanOrEqual(860)
      }

      const speakers = layout.actors.filter((actor) => actor.speaker)
      expect(speakers).toHaveLength(1)
      expect(speakers[0].id).toBe(dialogueSpeaker(i))
      expect(speakers[0].opacity).toBe(1)
      expect(speakers[0].scale).toBe(1)
      for (const actor of layout.actors) {
        if (actor.speaker) continue
        expect(actor.opacity).toBeLessThan(1)
        expect(actor.scale).toBeLessThan(1)
      }
      expect(layout.mainSide).not.toBe('center')
      expect(layout.speakerSide).toBe(layout.mainSide === 'left' ? 'right' : 'left')
      expect(speakers[0].x).toBe(layout.spotlight.x)
      expect(layout.spotlight.spread).toBe(1)

      assertNoOverlap([
        ...layout.props.map((item) => ({ label: `prop:${item.station}`, rect: item.rect })),
        ...layout.actors.map((actor) => ({ label: `actor:${actor.id}`, rect: actor.rect })),
      ])
    })

    it(`第 ${i + 1} 幕叙述：角色虚化、名牌隐藏、主角背影入场、聚光收窄`, () => {
      const layout = layoutScene({
        spec: act.scene,
        cast,
        speakerId: null,
        playerPresent: true,
        variantSeed: 20261214,
      })
      expect(layout.showNameplates).toBe(false)
      expect(layout.actors).toHaveLength(3)
      for (const actor of layout.actors) {
        expect(actor.speaker).toBe(false)
        expect(actor.opacity).toBeLessThanOrEqual(0.5)
      }
      expect(layout.player).not.toBeNull()
      expect(layout.spotlight.spread).toBeLessThan(1)
      if (layout.player) {
        expect(layout.spotlight.x).toBe(layout.player.x)
        expect(layout.player.rect.x).toBeGreaterThanOrEqual(STAGE_SAFE_LEFT)
        expect(layout.player.rect.x + layout.player.rect.width).toBeLessThanOrEqual(STAGE_SAFE_RIGHT)
        expect(layout.player.rect.y + layout.player.rect.height).toBeLessThanOrEqual(900)
      }
      assertNoOverlap([
        ...layout.props.map((item) => ({ label: `prop:${item.station}`, rect: item.rect })),
        ...layout.actors.map((actor) => ({ label: `actor:${actor.id}`, rect: actor.rect })),
        ...(layout.player ? [{ label: 'player', rect: layout.player.rect }] : []),
      ])
    })
  }

  it('同一输入多次布局完全一致，不同种子产生不同变体', () => {
    const first = seedLayout(0, 99)
    const second = seedLayout(0, 99)
    const other = seedLayout(0, 100)
    expect(first).toEqual(second)
    expect(JSON.stringify(first)).not.toBe(JSON.stringify(other))
  })

  it('没有任何落地道具时主道具侧为 center，说话人仍落在左或右 1/3', () => {
    const spec: SceneSpec = {
      theme: 'theatre',
      palette: 'noir',
      location: 'rooftop',
      time: 'night',
      props: ['rain', 'moon'],
      mood: 'calm',
      focus: '空天台',
    }
    const layout = layoutScene({ spec, cast, speakerId: 'zhouye', variantSeed: 5 })
    expect(layout.mainSide).toBe('center')
    expect(['left', 'right']).toContain(layout.speakerSide)
    const speaker = layout.actors.find((actor) => actor.speaker)
    expect(speaker?.x).toBe(layout.speakerSide === 'left' ? 520 : 1080)
  })

  it('5 个道具的密集场景（LLM 常见上限）仍不重叠且全部落位', () => {
    const spec: SceneSpec = {
      theme: 'theatre',
      palette: 'neon',
      location: 'studio',
      time: 'night',
      props: ['piano', 'desk', 'chair', 'window', 'clock'],
      mood: 'warm',
      focus: '一排琴键',
    }
    const layout = layoutScene({ spec, cast, speakerId: 'chenwang', variantSeed: 42 })
    expect(layout.props).toHaveLength(5)
    expect(new Set(layout.props.map((item) => item.station)).size).toBe(5)
    assertNoOverlap([
      ...layout.props.map((item) => ({ label: `prop:${item.station}`, rect: item.rect })),
      ...layout.actors.map((actor) => ({ label: `actor:${actor.id}`, rect: actor.rect })),
    ])
    for (const item of layout.props) {
      expect(item.rect.x).toBeGreaterThanOrEqual(STAGE_SAFE_LEFT)
      expect(item.rect.x + item.rect.width).toBeLessThanOrEqual(STAGE_SAFE_RIGHT)
    }
  })

  it('地点枚举全部可以参与布局（含未专门绘制的地点）', () => {
    for (const location of LOCATIONS) {
      const spec: SceneSpec = {
        theme: 'theatre',
        palette: 'pastel',
        location,
        time: 'dusk',
        props: ['letter', 'lamp', 'poster'],
        mood: 'hopeful',
        focus: '一张纸',
      }
      const layout = layoutScene({ spec, cast: seed.story.cast as Cast, speakerId: null, playerPresent: true, variantSeed: 7 })
      expect(layout.props).toHaveLength(3)
      expect(layout.player).not.toBeNull()
      assertNoOverlap([
        ...layout.props.map((item) => ({ label: `prop:${item.station}`, rect: item.rect })),
        ...layout.actors.map((actor) => ({ label: `actor:${actor.id}`, rect: actor.rect })),
        ...(layout.player ? [{ label: 'player', rect: layout.player.rect }] : []),
      ])
    }
  })
})
