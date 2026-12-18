import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { LOCATIONS, MOODS, PALETTES, SILHOUETTES, TIMES } from '@shared/schema'
import type { Cast, SceneSpec } from '@shared/schema'
import { hashString } from '@/lib/hash'
import { SEED_IDS, loadSeed } from '@/lib/seed'
import { Scene } from '@/render/Scene'
import { PRESET_LOCATIONS } from '@/render/presets'
import { SYMBOL_PROPS, symbolFor } from '@/render/props/symbols'
import { SILHOUETTE_PATHS, SILHOUETTE_BACK_PATHS, SILHOUETTE_BACK_DETAILS, SILHOUETTE_BACK_HIGHLIGHTS, SILHOUETTE_BACK_SHADOWS, SILHOUETTE_FACES, SILHOUETTE_BOX, SILHOUETTE_DETAILS, SILHOUETTE_HIGHLIGHTS, SILHOUETTE_SHADOWS, PLAYER_DETAILS, PLAYER_HIGHLIGHT, PLAYER_SHADOW, ANCIENT_LOCATIONS, ANCIENT_FIGURES, costumeForLocation } from '@/render/silhouettes'
import { MOOD_EXPRESSION, faceFor } from '@/render/faces'
import type { Expression } from '@/render/faces'
import { seed } from './helpers/server-fixtures'

const cast = seed.story.cast as Cast
const LAYERS = ['sky', 'backdrop', 'props', 'light', 'characters', 'fx', 'frame'] as const

function variantSeedFor(sceneIndex: number): number {
  return hashString(`${seed.story.id}:${seed.story.acts[sceneIndex].id}`)
}

function dialogueSpeaker(sceneIndex: number): string {
  const act = seed.story.acts[sceneIndex]
  const beat = act.beats.find((item) => item.kind === 'dialogue' && item.speaker !== null)
  if (!beat || beat.speaker === null) throw new Error('种子幕缺少对白节拍')
  return beat.speaker
}

function renderScene(
  spec: SceneSpec,
  options: { speakerId: string | null; playerPresent?: boolean; cast?: Cast; variantSeed?: number; paused?: boolean } = {
    speakerId: null,
  },
): string {
  return renderToStaticMarkup(
    <Scene
      spec={spec}
      cast={options.cast ?? cast}
      speakerId={options.speakerId}
      playerPresent={options.playerPresent}
      variantSeed={options.variantSeed ?? 20261214}
      paused={options.paused}
    />,
  )
}

function nodeCount(markup: string): number {
  return (markup.match(/<[a-zA-Z]/g) ?? []).length
}

describe('道具符号库', () => {
  it('D4 要求的 12 个道具除雨（FX 层）外都有专属符号', () => {
    const required = ['piano', 'desk', 'chair', 'window', 'lamp', 'letter', 'phone', 'railing', 'moon', 'clock', 'books'] as const
    for (const prop of required) {
      expect(SYMBOL_PROPS).toContain(prop)
      expect(symbolFor(prop)).toBe(prop)
    }
    // 种子额外用到的海报、雨伞也有专属符号
    expect(SYMBOL_PROPS).toContain('poster')
    expect(SYMBOL_PROPS).toContain('umbrella')
    // 尚未专门绘制的枚举退回 generic，不抛错
    expect(symbolFor('rain')).toBe('generic')
    expect(symbolFor('headphones')).toBe('generic')
    expect(symbolFor('stair')).toBe('generic')
  })
})

describe('Scene 渲染：种子三幕', () => {
  for (let i = 0; i < 3; i += 1) {
    const act = seed.story.acts[i]

    it(`第 ${i + 1} 幕对白：七层齐全、道具落位、说话人独占聚光、节点数 < 300`, () => {
      const speakerId = dialogueSpeaker(i)
      const markup = renderScene(act.scene, {
        speakerId,
        variantSeed: variantSeedFor(i),
      })

      // 根节点语义与数据属性
      expect(markup).toContain('role="img"')
      expect(markup).toContain(`aria-label="场景：${act.scene.focus}"`)
      expect(markup).toContain(`data-location="${act.scene.location}"`)
      expect(markup).toContain(`data-palette="${act.scene.palette}"`)
      expect(markup).toContain(`data-time="${act.scene.time}"`)
      expect(markup).toContain('viewBox="0 0 1600 900"')

      // 七层存在且绘制顺序：天空 → 背景 → 道具 → 灯光 → 角色 → 特效 → 外框（最上层）
      const positions = LAYERS.map((layer) => markup.indexOf(`data-layer="${layer}"`))
      for (const index of positions) expect(index).toBeGreaterThan(-1)
      expect([...positions].sort((a, b) => a - b)).toEqual(positions)

      // 地点预设
      const preset = (PRESET_LOCATIONS as readonly string[]).includes(act.scene.location)
        ? act.scene.location
        : 'generic'
      expect(markup).toContain(`data-preset="${preset}"`)

      // 道具：雨在 FX 层，其余每个道具都能找到符号定义与引用
      for (const prop of act.scene.props) {
        if (prop === 'rain') continue
        const symbol = symbolFor(prop)
        expect(markup).toContain(`id="prop-${symbol}"`)
        expect(markup).toContain(`href="#prop-${symbol}"`)
      }
      if (act.scene.props.includes('rain')) {
        expect(markup).toContain('scene__rain scene__rain--a')
        expect(markup).toContain('scene__rain scene__rain--b')
      } else {
        expect(markup).not.toContain('scene__rain--a')
      }

      // 角色：3 人，恰好 1 位说话人；说话人正面朝向观众，其余角色背对观众
      expect((markup.match(/data-actor="/g) ?? []).length).toBe(3)
      expect((markup.match(/data-speaker="true"/g) ?? []).length).toBe(1)
      expect(markup).toMatch(new RegExp(`data-actor="${speakerId}"[^>]*data-speaker="true"`))
      expect((markup.match(/data-speaker="false"/g) ?? []).length).toBe(2)
      expect(markup).toMatch(new RegExp(`data-actor="${speakerId}"[^>]*data-facing="front"`))
      expect((markup.match(/data-facing="front"/g) ?? []).length).toBe(1)
      expect((markup.match(/data-facing="back"/g) ?? []).length).toBe(2)
      expect((markup.match(/class="scene__actor-face"/g) ?? []).length).toBe(1)
      const speaker = cast.find((member) => member.id === speakerId)!
      expect(markup).toContain(SILHOUETTE_PATHS[speaker.silhouette])
      // 五官按场景情绪生成：眉鼻嘴一层、眼睛单独一层（眨眼用）
      const face = faceFor(speaker.silhouette, MOOD_EXPRESSION[act.scene.mood])
      expect(markup).toContain(face.rest)
      expect(markup).toContain(face.eyes)
      expect((markup.match(/class="scene__actor-eyes"/g) ?? []).length).toBe(1)
      for (const other of cast.filter((member) => member.id !== speakerId)) {
        expect(markup).toContain(SILHOUETTE_BACK_PATHS[other.silhouette])
        expect(markup).toContain(SILHOUETTE_BACK_DETAILS[other.silhouette])
        expect(markup).toContain(SILHOUETTE_BACK_HIGHLIGHTS[other.silhouette])
      }

      // 名牌显示全部角色名
      expect(markup).toContain('class="scene__nameplates"')
      for (const member of cast) expect(markup).toContain(member.name)

      // 确定性：相同输入得到相同输出
      const again = renderScene(act.scene, { speakerId, variantSeed: variantSeedFor(i) })
      expect(again).toBe(markup)

      // 无非法数值 / 空值泄漏
      expect(markup).not.toMatch(/NaN|undefined|Infinity/)
      expect(markup).not.toContain('<filter')

      // 性能预算（docs/06 §11）
      expect(nodeCount(markup)).toBeLessThan(300)
    })

    it(`第 ${i + 1} 幕叙述：主角背影入场、名牌隐藏、无说话人`, () => {
      const markup = renderScene(act.scene, {
        speakerId: null,
        playerPresent: true,
        variantSeed: variantSeedFor(i),
      })
      expect(markup).toContain('class="scene__player" data-present="true"')
      expect(markup).toContain(PLAYER_DETAILS)
      expect(markup).toContain(PLAYER_HIGHLIGHT)
      expect(markup).not.toContain('data-speaker="true"')
      expect(markup).not.toContain('scene__nameplates')
      expect((markup.match(/data-actor="/g) ?? []).length).toBe(3)
      // 叙述时三名角色全部背对观众，不绘制五官
      expect((markup.match(/data-facing="back"/g) ?? []).length).toBe(3)
      expect(markup).not.toContain('data-facing="front"')
      expect(markup).not.toContain('class="scene__actor-face"')
      for (const member of cast) {
        expect(markup).toContain(SILHOUETTE_BACK_PATHS[member.silhouette])
        expect(markup).toContain(SILHOUETTE_BACK_DETAILS[member.silhouette])
      }
      // 叙述名牌隐藏后节点数更少
      expect(nodeCount(markup)).toBeLessThan(300)
      expect(markup).not.toMatch(/NaN|undefined|Infinity/)
    })
  }

  it('paused 给根节点追加 scene--paused', () => {
    const act = seed.story.acts[0]
    const markup = renderScene(act.scene, { speakerId: 'zhouye', paused: true })
    expect(markup).toContain('scene--paused')
  })
})

describe('Scene 渲染：五部种子逐幕回归（D10）', () => {
  for (const seedId of SEED_IDS) {
    it(`${seedId}：三幕对白与叙述都满足朝向、节点数与数值约束`, () => {
      const story = loadSeed(seedId).story
      const team = story.cast as Cast
      for (let index = 0; index < 3; index += 1) {
        const act = story.acts[index]
        const beat = act.beats.find((item) => item.kind === 'dialogue' && item.speaker !== null)
        expect(beat).toBeDefined()
        if (!beat || beat.speaker === null) continue
        const variantSeed = hashString(`${story.id}:${act.id}`)

        // 对白：说话人正面（1 个五官路径），另外两人背面
        const dialogue = renderScene(act.scene, { speakerId: beat.speaker, cast: team, variantSeed })
        expect((dialogue.match(/data-actor="/g) ?? []).length).toBe(3)
        expect((dialogue.match(/data-facing="front"/g) ?? []).length).toBe(1)
        expect((dialogue.match(/data-facing="back"/g) ?? []).length).toBe(2)
        expect((dialogue.match(/class="scene__actor-face"/g) ?? []).length).toBe(1)
        expect(dialogue).toMatch(new RegExp(`data-actor="${beat.speaker}"[^>]*data-facing="front"`))
        expect(dialogue).not.toMatch(/NaN|undefined|Infinity/)
        expect(nodeCount(dialogue)).toBeLessThan(300)

        // 叙述：三人全部背面，不绘制五官，主角背影入场
        const narration = renderScene(act.scene, {
          speakerId: null,
          playerPresent: true,
          cast: team,
          variantSeed,
        })
        expect((narration.match(/data-facing="back"/g) ?? []).length).toBe(3)
        expect(narration).not.toContain('data-facing="front"')
        expect(narration).not.toContain('class="scene__actor-face"')
        expect(narration).toContain('class="scene__player" data-present="true"')
        expect(narration).not.toMatch(/NaN|undefined|Infinity/)
        expect(nodeCount(narration)).toBeLessThan(300)
      }
    })
  }
})

describe('Scene 渲染：皮肤（D8）', () => {
  it('缺省为纸剧场外框，newspaper 皮肤切换为报头外框', () => {
    const act = seed.story.acts[0]
    const base = renderToStaticMarkup(
      <Scene spec={act.scene} cast={cast} speakerId="zhouye" variantSeed={7} />,
    )
    expect(base).toContain('data-skin="theatre"')
    expect(base).toContain('data-frame="theatre"')
    expect(base).not.toContain('data-frame="newspaper"')
    expect(base).not.toContain('幕间日报')

    const news = renderToStaticMarkup(
      <Scene spec={act.scene} cast={cast} speakerId="zhouye" variantSeed={7} skin="newspaper" />,
    )
    expect(news).toContain('data-skin="newspaper"')
    expect(news).toContain('data-frame="newspaper"')
    expect(news).not.toContain('data-frame="theatre"')
    expect(news).toContain('幕间日报')
    expect(news).toContain('INTERLUDE DAILY')
    // 外框仍是最后一层，且节点数仍在预算内
    expect(news.lastIndexOf('data-layer="frame"')).toBeGreaterThan(news.indexOf('data-layer="fx"'))
    expect(nodeCount(news)).toBeLessThan(300)
    expect(news).not.toMatch(/NaN|undefined|Infinity/)
  })
})

describe('Scene 渲染：地点、调色板与角色覆盖', () => {
  it('14 个地点各有专门预设，且画面非空', () => {
    expect([...PRESET_LOCATIONS].sort()).toEqual([...LOCATIONS].sort())
    for (const location of LOCATIONS) {
      const spec: SceneSpec = {
        theme: 'theatre',
        palette: 'pastel',
        location,
        time: 'dusk',
        props: ['letter', 'lamp', 'window'],
        mood: 'hopeful',
        focus: '窗边的一封信',
      }
      const markup = renderScene(spec, { speakerId: null, playerPresent: true, variantSeed: 99 })
      expect(markup).toContain(`data-preset="${location}"`)
      expect(markup).not.toContain('data-preset="generic"')
      expect(markup).toContain('data-layer="backdrop"')
      expect(nodeCount(markup)).toBeGreaterThan(60)
      expect(nodeCount(markup)).toBeLessThan(300)
      expect(markup).not.toMatch(/NaN|undefined|Infinity/)
    }
  })

  it('5 套剪影作为说话人画正面（含五官），作为配角画背面', () => {
    const base = cast[0]
    const makeCast = (ids: string[], silhouettes: readonly (typeof SILHOUETTES)[number][]): Cast =>
      ids.map((id, index) => ({
        ...base,
        id,
        name: `角色${index + 1}`,
        silhouette: silhouettes[index],
        color: ['#e0a070', '#7aa0d0', '#b0d090'][index],
      })) as Cast

    const spec: SceneSpec = {
      theme: 'theatre',
      palette: 'noir',
      location: 'dorm',
      time: 'night',
      props: ['chair', 'books', 'phone', 'desk'],
      mood: 'tense',
      focus: '熄灯后的宿舍',
    }

    for (const silhouette of SILHOUETTES) {
      const others = SILHOUETTES.filter((key) => key !== silhouette).slice(0, 2)
      const team = makeCast(['lead', 'mate1', 'mate2'], [silhouette, others[0], others[1]])
      const frontMarkup = renderScene(spec, { speakerId: 'lead', cast: team, variantSeed: 11 })
      // 说话人：正面主剪影 + 正面线稿 + 高光 + 五官
      expect(frontMarkup).toMatch(new RegExp(`data-actor="lead"[^>]*data-facing="front"`))
      expect(frontMarkup).toContain(SILHOUETTE_PATHS[silhouette])
      expect(frontMarkup).toContain(SILHOUETTE_DETAILS[silhouette])
      expect(frontMarkup).toContain(SILHOUETTE_HIGHLIGHTS[silhouette])
      expect(frontMarkup).toContain(faceFor(silhouette, 'tense').rest)
      expect(frontMarkup).toContain(faceFor(silhouette, 'tense').eyes)
      // 两名配角：背面主剪影 + 背面线稿 + 背面高光
      for (const other of others) {
        expect(frontMarkup).toContain(SILHOUETTE_BACK_PATHS[other])
        expect(frontMarkup).toContain(SILHOUETTE_BACK_DETAILS[other])
        expect(frontMarkup).toContain(SILHOUETTE_BACK_HIGHLIGHTS[other])
      }
      expect(nodeCount(frontMarkup)).toBeLessThan(300)

      // 换成别人说话：该剪影转为背面，不再出现正面五官路径
      const backMarkup = renderScene(spec, { speakerId: 'mate1', cast: team, variantSeed: 11 })
      expect(backMarkup).toMatch(new RegExp(`data-actor="lead"[^>]*data-facing="back"`))
      expect(backMarkup).toContain(SILHOUETTE_BACK_PATHS[silhouette])
      expect(backMarkup).toContain(SILHOUETTE_BACK_DETAILS[silhouette])
      expect(backMarkup).toContain(SILHOUETTE_BACK_HIGHLIGHTS[silhouette])
      expect(backMarkup).not.toContain(faceFor(silhouette, 'tense').rest)
      expect(backMarkup).not.toContain(faceFor(silhouette, 'tense').eyes)
      // 眼睛层始终只属于当前说话人
      expect((backMarkup.match(/class="scene__actor-eyes"/g) ?? []).length).toBe(1)
    }
    expect(SILHOUETTE_BOX.width).toBe(140)
    // 不同剪影路径互不相同
    const paths = SILHOUETTES.map((key) => SILHOUETTE_PATHS[key])
    expect(new Set(paths).size).toBe(SILHOUETTES.length)
  })

  it('未专门绘制的道具（如 headphones / stair）落到 generic 符号，不产生空引用', () => {
    const spec: SceneSpec = {
      theme: 'theatre',
      palette: 'neon',
      location: 'studio',
      time: 'night',
      props: ['headphones', 'stair', 'cup', 'mirror', 'plant'],
      mood: 'warm',
      focus: '排练室一角',
    }
    const markup = renderScene(spec, { speakerId: 'qinyi', variantSeed: 3 })
    expect(markup).toContain('id="prop-generic"')
    expect(markup).toContain('href="#prop-generic"')
    for (const prop of spec.props) {
      expect(markup).toContain(`data-prop="${prop}"`)
    }
    expect(nodeCount(markup)).toBeLessThan(300)
    expect(markup).not.toContain('id="prop-piano"')
  })

  it('5 套 palette × 5 个 time 的极端组合都不产生非法颜色', () => {
    for (const palette of PALETTES) {
      for (const time of TIMES) {
        const spec: SceneSpec = {
          theme: 'theatre',
          palette,
          location: 'stairwell',
          time,
          props: ['lamp', 'clock', 'railing', 'moon', 'rain'],
          mood: 'eerie',
          focus: '楼梯拐角',
        }
        const markup = renderScene(spec, { speakerId: 'chenwang', variantSeed: 5 })
        expect(markup).not.toMatch(/NaN|undefined|Infinity/)
        expect(markup).toContain(`data-palette="${palette}"`)
        expect(markup).toContain(`data-time="${time}"`)
        expect(markup).toContain('data-preset="stairwell"')
        expect(markup).toContain('id="prop-lamp"')
        expect(markup).toContain('id="prop-moon"')
        expect(markup).toContain('scene__rain--a')
        expect(nodeCount(markup)).toBeLessThan(300)
      }
    }
  })
})

describe('服饰与表情（D20）', () => {
  it('文史地点换古装，其余地点保持时装', () => {
    expect([...ANCIENT_LOCATIONS].sort()).toEqual(['frontier', 'hall', 'lake', 'pavilion'])
    for (const location of LOCATIONS) {
      const ancient = (ANCIENT_LOCATIONS as readonly string[]).includes(location)
      expect(costumeForLocation(location)).toBe(ancient ? 'ancient' : 'modern')
      const spec: SceneSpec = {
        theme: 'theatre',
        palette: 'warm',
        location,
        time: 'dusk',
        props: [],
        mood: 'calm',
        focus: '服饰检查',
      }
      const markup = renderScene(spec, { speakerId: 'zhouye', variantSeed: 3 })
      expect(markup).toContain(`data-costume="${ancient ? 'ancient' : 'modern'}"`)
      const lead = (cast as Cast).find((member) => member.id === 'zhouye')!
      if (ancient) {
        expect(markup).toContain(ANCIENT_FIGURES[lead.silhouette].front.path)
        expect(markup).toContain(ANCIENT_FIGURES[lead.silhouette].front.accent)
      } else {
        expect(markup).toContain(SILHOUETTE_PATHS[lead.silhouette])
      }
    }
  })

  it('5 套古装剪影正背面齐全、互不相同，且都有点睛层', () => {
    for (const silhouette of SILHOUETTES) {
      const { front, back } = ANCIENT_FIGURES[silhouette]
      expect(front.path.startsWith('M')).toBe(true)
      expect(front.path.length).toBeGreaterThan(200)
      expect(front.path).not.toBe(back.path)
      expect(front.details).not.toBe(back.details)
      expect(front.accent.length).toBeGreaterThan(10)
      expect(back.accent.length).toBeGreaterThan(10)
      expect(front.highlights.endsWith('Z')).toBe(true)
      expect(front.shadows.endsWith('Z')).toBe(true)
      // 古装与时装的主剪影不同
      expect(front.path).not.toBe(SILHOUETTE_PATHS[silhouette])
    }
    expect(new Set(SILHOUETTES.map((key) => ANCIENT_FIGURES[key].front.path)).size).toBe(SILHOUETTES.length)
    expect(new Set(SILHOUETTES.map((key) => ANCIENT_FIGURES[key].back.path)).size).toBe(SILHOUETTES.length)
  })

  it('五种情绪各有表情：眉眼嘴随情绪变化，平静表情等于常量', () => {
    const expressions: Expression[] = ['neutral', 'tense', 'warm', 'eerie', 'hopeful']
    for (const silhouette of SILHOUETTES) {
      const neutral = faceFor(silhouette, 'neutral')
      expect(neutral.rest + neutral.eyes).toBe(SILHOUETTE_FACES[silhouette])
      const set = new Set(expressions.map((expression) => faceFor(silhouette, expression).rest))
      // 至少四种情绪的五官互不相同
      expect(set.size).toBeGreaterThanOrEqual(4)
      for (const expression of expressions) {
        const face = faceFor(silhouette, expression)
        expect(face.rest.startsWith('M')).toBe(true)
        expect(face.eyes.startsWith('M')).toBe(true)
        expect(faceFor(silhouette, expression)).toEqual(face)
      }
    }
  })

  it('场景情绪决定说话人的表情，室内地点夜里压暗布景', () => {
    for (const mood of MOODS) {
      const spec: SceneSpec = {
        theme: 'theatre',
        palette: 'cold',
        location: 'dorm',
        time: 'night',
        props: [],
        mood,
        focus: '表情检查',
      }
      const markup = renderScene(spec, { speakerId: 'zhouye', variantSeed: 9 })
      const lead = (cast as Cast).find((member) => member.id === 'zhouye')!
      expect(markup).toContain(faceFor(lead.silhouette, MOOD_EXPRESSION[mood]).rest)
      expect(markup).toContain('class="scene__dim"')
    }
    const outdoor: SceneSpec = {
      theme: 'theatre',
      palette: 'cold',
      location: 'rooftop',
      time: 'night',
      props: [],
      mood: 'calm',
      focus: '天台',
    }
    expect(renderScene(outdoor, { speakerId: 'zhouye', variantSeed: 9 })).not.toContain('class="scene__dim"')
  })
})

describe('D11 舞台美术升级', () => {
  it('5 套剪影都有正面 / 背面暗面，且 5 套各不相同；主角背影带独立暗面', () => {
    for (const silhouette of SILHOUETTES) {
      expect(SILHOUETTE_SHADOWS[silhouette].length).toBeGreaterThan(20)
      expect(SILHOUETTE_BACK_SHADOWS[silhouette].length).toBeGreaterThan(20)
      expect(SILHOUETTE_HIGHLIGHTS[silhouette]).not.toBe(SILHOUETTE_BACK_HIGHLIGHTS[silhouette])
      expect(SILHOUETTE_SHADOWS[silhouette]).not.toBe(SILHOUETTE_PATHS[silhouette])
    }
    expect(new Set(SILHOUETTES.map((key) => SILHOUETTE_SHADOWS[key])).size).toBe(SILHOUETTES.length)
    expect(new Set(SILHOUETTES.map((key) => SILHOUETTE_BACK_SHADOWS[key])).size).toBe(SILHOUETTES.length)
    expect(PLAYER_SHADOW.endsWith('Z')).toBe(true)
  })

  it('场景包含天空光晕、大气雾、环境光与说话人暗面层，节点数仍 < 300', () => {
    const spec = seed.story.acts[1].scene
    const speaker = dialogueSpeaker(1)
    const markup = renderScene(spec, { speakerId: speaker, variantSeed: 7 })
    expect(markup).toContain('skyglow-')
    expect(markup).toContain('haze-')
    expect(markup).toContain('scene__ambient')
    expect(markup).toContain('scene__haze')
    const silhouette = (cast as Cast).find((member) => member.id === speaker)?.silhouette
    expect(silhouette).toBeDefined()
    if (silhouette) expect(markup).toContain(SILHOUETTE_SHADOWS[silhouette])
    expect(nodeCount(markup)).toBeLessThan(300)
  })
})
