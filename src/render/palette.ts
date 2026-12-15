import type { Mood, Palette, SceneSpec, Time } from '@shared/schema'

/**
 * 纸剧场的有限调色。
 * 每个 palette 给出 4–6 组基础色（远景 / 中景 / 近景 / 地面 / 道具纸色），
 * 每个 time 只替换天空三段色；mood 只调光强、暗角与粒子，不新增颜色。
 */
export type SkyStops = readonly [string, string, string]

export interface PaletteDef {
  sky: Record<Time, SkyStops>
  far: string
  mid: string
  near: string
  rim: string
  floor: string
  floorDeep: string
  cloud: string
  ink: string
  glow: string
  propFill: string
  propShade: string
  propAccent: string
  propKey: string
}

export const PALETTE_DEFS: Record<Palette, PaletteDef> = {
  cold: {
    sky: {
      dawn: ['#1b2434', '#4a4c60', '#b18d7a'],
      day: ['#4c6377', '#7e97a8', '#c9c6b7'],
      dusk: ['#141d2e', '#3e3d58', '#a4685c'],
      night: ['#0b111b', '#172a40', '#33506e'],
      rain: ['#0c121a', '#1a2a3a', '#42566b'],
    },
    far: '#141f2b',
    mid: '#25394b',
    near: '#3a566f',
    rim: '#7e9aa6',
    floor: '#2b3948',
    floorDeep: '#121a24',
    cloud: '#465d72',
    ink: '#0b0f14',
    glow: '#ffd9a8',
    propFill: '#dfe3dc',
    propShade: '#9fb0b6',
    propAccent: '#d4b071',
    propKey: '#f2efe4',
  },
  warm: {
    sky: {
      dawn: ['#2a1a2a', '#7a4a4a', '#e8a76a'],
      day: ['#a58a6a', '#d9b98a', '#f5deb4'],
      dusk: ['#26140f', '#7a3a22', '#e08a4a'],
      night: ['#1c130d', '#3a2618', '#6b4326'],
      rain: ['#221a14', '#40342a', '#6a5846'],
    },
    far: '#4a2c1a',
    mid: '#7a5030',
    near: '#b98d5c',
    rim: '#f0d6a8',
    floor: '#8a6544',
    floorDeep: '#3a2517',
    cloud: '#e8cfa6',
    ink: '#1c120c',
    glow: '#ffe0a3',
    propFill: '#f3e4c6',
    propShade: '#c9a87c',
    propAccent: '#d4683f',
    propKey: '#fbf1dc',
  },
  noir: {
    sky: {
      dawn: ['#15131a', '#4a3f4a', '#b08a70'],
      day: ['#3a3a40', '#6a6a70', '#b8b4a8'],
      dusk: ['#0d0c12', '#2e2836', '#8a5f50'],
      night: ['#08080a', '#15161c', '#2a2c36'],
      rain: ['#0b0b0e', '#1c1c22', '#38383f'],
    },
    far: '#18191f',
    mid: '#24262e',
    near: '#343742',
    rim: '#8f8a7e',
    floor: '#23242b',
    floorDeep: '#0e0e12',
    cloud: '#3a3c46',
    ink: '#060608',
    glow: '#ffe2b0',
    propFill: '#ddd6c6',
    propShade: '#948e80',
    propAccent: '#c9a86a',
    propKey: '#f1ece0',
  },
  pastel: {
    sky: {
      dawn: ['#3a2a44', '#9a6a86', '#f2b6a0'],
      day: ['#8a7896', '#c2a4b4', '#f0d8cc'],
      dusk: ['#2a2036', '#6e4a6e', '#e09a9a'],
      night: ['#1e1a2a', '#3a3048', '#5e4a66'],
      rain: ['#2a2532', '#4c4458', '#74687e'],
    },
    far: '#4a3c58',
    mid: '#6b5878',
    near: '#9a7a9c',
    rim: '#f3d2c4',
    floor: '#6a5678',
    floorDeep: '#2a2036',
    cloud: '#c9a8bc',
    ink: '#1e1626',
    glow: '#ffe0c4',
    propFill: '#f7e8dc',
    propShade: '#cfb2b6',
    propAccent: '#e08a7a',
    propKey: '#fff6ee',
  },
  neon: {
    sky: {
      dawn: ['#141a33', '#3a3a66', '#d06a8a'],
      day: ['#1e4a5a', '#3a7a88', '#a8d0cc'],
      dusk: ['#0c1224', '#26285a', '#b04a7a'],
      night: ['#070f1a', '#0e2233', '#16394a'],
      rain: ['#08121a', '#122c38', '#254c58'],
    },
    far: '#0e2634',
    mid: '#153a4a',
    near: '#1e5062',
    rim: '#6fd0d8',
    floor: '#12303e',
    floorDeep: '#061018',
    cloud: '#1e4558',
    ink: '#03070c',
    glow: '#ffb0cf',
    propFill: '#d8ecee',
    propShade: '#7fb0b8',
    propAccent: '#ff6f9c',
    propKey: '#eefafa',
  },
}

export interface MoodSettings {
  /** 暗角强度 0–1 */
  vignette: number
  /** 左上暖光锥不透明度 */
  keyLight: number
  /** 说话人聚光不透明度 */
  spot: number
  /** 尘土粒子数量 */
  dust: number
  /** 诡异氛围：主光轻微呼吸闪烁 */
  flicker: boolean
  /** 雨线不透明度 */
  rainOpacity: number
}

export const MOOD_SETTINGS: Record<Mood, MoodSettings> = {
  calm: { vignette: 0.5, keyLight: 0.17, spot: 0.26, dust: 12, flicker: false, rainOpacity: 0.34 },
  tense: { vignette: 0.62, keyLight: 0.14, spot: 0.3, dust: 6, flicker: false, rainOpacity: 0.44 },
  warm: { vignette: 0.44, keyLight: 0.21, spot: 0.24, dust: 14, flicker: false, rainOpacity: 0.3 },
  eerie: { vignette: 0.66, keyLight: 0.12, spot: 0.33, dust: 8, flicker: true, rainOpacity: 0.42 },
  hopeful: { vignette: 0.38, keyLight: 0.25, spot: 0.24, dust: 16, flicker: false, rainOpacity: 0.26 },
}

export interface SceneTheme extends MoodSettings {
  palette: Palette
  time: Time
  mood: Mood
  sky: SkyStops
  skyTop: string
  skyMid: string
  skyBottom: string
  far: string
  mid: string
  near: string
  rim: string
  floor: string
  floorDeep: string
  cloud: string
  ink: string
  glow: string
  /** 窗玻璃 / 光源纸片的颜色：取天空最亮一段向暖白混合 */
  glass: string
  /** 星点数量（夜间与晨昏才有） */
  stars: number
  dustColor: string
  /** 道具纸片色（同时注入为 --sp-* CSS 变量） */
  propFill: string
  propShade: string
  propAccent: string
  propKey: string
}

function parseHex(hex: string): [number, number, number] {
  const value = hex.replace('#', '')
  const full =
    value.length === 3
      ? value
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : value
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ]
}

function toHex(channel: number): string {
  return Math.max(0, Math.min(255, Math.round(channel)))
    .toString(16)
    .padStart(2, '0')
}

/** 两个 #rrggbb 颜色按 t 线性混合。 */
export function mixHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = parseHex(a)
  const [br, bg, bb] = parseHex(b)
  return `#${toHex(ar + (br - ar) * t)}${toHex(ag + (bg - ag) * t)}${toHex(ab + (bb - ab) * t)}`
}

/** amount > 0 向白提亮，amount < 0 向黑压暗。 */
export function shade(hex: string, amount: number): string {
  return amount >= 0 ? mixHex(hex, '#ffffff', Math.min(1, amount)) : mixHex(hex, '#000000', Math.min(1, -amount))
}

function starCount(time: Time): number {
  if (time === 'night') return 16
  if (time === 'dawn' || time === 'dusk') return 8
  return 0
}

/** 由 SceneSpec 的 palette / time / mood 计算画面主题（不读 theme：theatre 外框走 CSS tokens）。 */
export function buildSceneTheme(spec: Pick<SceneSpec, 'palette' | 'time' | 'mood'>): SceneTheme {
  const def = PALETTE_DEFS[spec.palette]
  const mood = MOOD_SETTINGS[spec.mood]
  const sky = def.sky[spec.time]
  return {
    palette: spec.palette,
    time: spec.time,
    mood: spec.mood,
    ...mood,
    sky,
    skyTop: sky[0],
    skyMid: sky[1],
    skyBottom: sky[2],
    far: def.far,
    mid: def.mid,
    near: def.near,
    rim: def.rim,
    floor: def.floor,
    floorDeep: def.floorDeep,
    cloud: def.cloud,
    ink: def.ink,
    glow: def.glow,
    glass: mixHex(sky[2], '#fff4dc', 0.35),
    stars: starCount(spec.time),
    dustColor: def.glow,
    propFill: def.propFill,
    propShade: def.propShade,
    propAccent: def.propAccent,
    propKey: def.propKey,
  }
}
