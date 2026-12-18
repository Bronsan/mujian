import type { Location, Mood, Palette, SceneSpec, Time } from '@shared/schema'

/**
 * 纸剧场的有限调色。
 * 每个 palette 给出 4–6 组基础色（远景 / 中景 / 近景 / 地面 / 道具纸色），
 * 每个 time 只替换天空三段色；mood 只调光强、暗角与粒子，不新增颜色。
 * 色彩取向：低饱和底色 + 克制的暖光源，避免高饱和纯色带来的塑料感。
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
      dawn: ['#17213a', '#5b5e82', '#d9a58c'],
      day: ['#47647f', '#88a3b8', '#ddd6c5'],
      dusk: ['#101a30', '#3f4268', '#c67a68'],
      night: ['#070d18', '#13263f', '#31506f'],
      rain: ['#08101a', '#172b3c', '#4d6378'],
    },
    far: '#101b29',
    mid: '#1f3247',
    near: '#34536c',
    rim: '#8fb1c2',
    floor: '#24384b',
    floorDeep: '#0b131d',
    cloud: '#55708b',
    ink: '#05090f',
    glow: '#ffd8a6',
    propFill: '#e6e8df',
    propShade: '#8fa7ae',
    propAccent: '#d9b16e',
    propKey: '#f5f1e4',
  },
  warm: {
    sky: {
      dawn: ['#2b1a28', '#7c4a4a', '#eaa96d'],
      day: ['#a3896b', '#d8b88c', '#f6e0b8'],
      dusk: ['#24120d', '#7a3b24', '#df8a4d'],
      night: ['#1a110c', '#38241a', '#6a4328'],
      rain: ['#221a14', '#42362c', '#6d5a48'],
    },
    far: '#452a1b',
    mid: '#74492e',
    near: '#b28354',
    rim: '#f2d7ab',
    floor: '#7d5a3c',
    floorDeep: '#2e1c12',
    cloud: '#e8cba4',
    ink: '#160d08',
    glow: '#ffe0a8',
    propFill: '#f5e6c9',
    propShade: '#c9a57c',
    propAccent: '#d66a3f',
    propKey: '#fdf3dd',
  },
  noir: {
    sky: {
      dawn: ['#141219', '#48404d', '#b28e76'],
      day: ['#3a3c44', '#6c6e78', '#bdb9ad'],
      dusk: ['#0c0b11', '#2e2838', '#8d6152'],
      night: ['#070709', '#14151c', '#2f3140'],
      rain: ['#0a0a0d', '#1b1c23', '#3b3c45'],
    },
    far: '#15161d',
    mid: '#21232c',
    near: '#333744',
    rim: '#a59c8a',
    floor: '#1e2027',
    floorDeep: '#09090d',
    cloud: '#3c3f4a',
    ink: '#050506',
    glow: '#ffe2b2',
    propFill: '#e2dbcb',
    propShade: '#938d80',
    propAccent: '#c9a86a',
    propKey: '#f3eee2',
  },
  pastel: {
    sky: {
      dawn: ['#37293f', '#96688a', '#f5b9a6'],
      day: ['#8a7a98', '#c5a8b8', '#f2dbd0'],
      dusk: ['#281e34', '#6d4a70', '#e29c9c'],
      night: ['#1c1829', '#39304a', '#604c69'],
      rain: ['#282330', '#4b4459', '#776b82'],
    },
    far: '#463a56',
    mid: '#675574',
    near: '#98799d',
    rim: '#f5d5c8',
    floor: '#685676',
    floorDeep: '#281e33',
    cloud: '#cfaec0',
    ink: '#1a1322',
    glow: '#ffe1c6',
    propFill: '#f8eae0',
    propShade: '#cfb2b8',
    propAccent: '#e08a7a',
    propKey: '#fff7f0',
  },
  neon: {
    sky: {
      dawn: ['#121a33', '#3a3c6c', '#d66e90'],
      day: ['#1c4858', '#3c7c8c', '#aed4d0'],
      dusk: ['#0a1124', '#28295c', '#b84e7e'],
      night: ['#050d18', '#0d2134', '#173b4e'],
      rain: ['#07111a', '#122c3a', '#264e5c'],
    },
    far: '#0b2332',
    mid: '#113a4b',
    near: '#1b5265',
    rim: '#7ee0e6',
    floor: '#0e2c3b',
    floorDeep: '#040c14',
    cloud: '#21485c',
    ink: '#02060a',
    glow: '#ffb4d3',
    propFill: '#dceef0',
    propShade: '#7fb3bd',
    propAccent: '#ff6f9c',
    propKey: '#f0fbfb',
  },
}

/** 室内地点：时间不靠天空表现，改由整体压暗（夜里更暗、灯下更亮）。 */
export const INDOOR_LOCATIONS: readonly Location[] = ['classroom', 'corridor', 'stairwell', 'dorm', 'studio', 'library', 'hall']

const INDOOR_DIM: Record<Time, number> = {
  day: 0,
  dawn: 0.1,
  dusk: 0.2,
  night: 0.36,
  rain: 0.24,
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
  calm: { vignette: 0.5, keyLight: 0.19, spot: 0.28, dust: 12, flicker: false, rainOpacity: 0.34 },
  tense: { vignette: 0.62, keyLight: 0.16, spot: 0.32, dust: 6, flicker: false, rainOpacity: 0.44 },
  warm: { vignette: 0.44, keyLight: 0.23, spot: 0.26, dust: 14, flicker: false, rainOpacity: 0.3 },
  eerie: { vignette: 0.66, keyLight: 0.13, spot: 0.35, dust: 8, flicker: true, rainOpacity: 0.42 },
  hopeful: { vignette: 0.38, keyLight: 0.27, spot: 0.26, dust: 16, flicker: false, rainOpacity: 0.26 },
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
  /** 玻璃深处的暗部（窗内上部 / 背光面） */
  glassDeep: string
  /** 地平线雾色（远景向光源过渡的大气层） */
  haze: string
  /** 地面受光色（地板上的光池） */
  floorLight: string
  /** 星点数量（夜间与晨昏才有） */
  stars: number
  /** 室内布景的压暗程度（0 = 白天，夜里最大）；室外地点恒为 0 */
  dim: number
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
export function buildSceneTheme(spec: Pick<SceneSpec, 'palette' | 'time' | 'mood'> & { location?: Location }): SceneTheme {
  const def = PALETTE_DEFS[spec.palette]
  const mood = MOOD_SETTINGS[spec.mood]
  const sky = def.sky[spec.time]
  const indoor = spec.location !== undefined && (INDOOR_LOCATIONS as readonly string[]).includes(spec.location)
  const glass = mixHex(sky[2], '#fff4dc', 0.35)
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
    glass,
    glassDeep: shade(glass, -0.3),
    haze: mixHex(sky[1], def.glow, 0.22),
    floorLight: mixHex(def.floor, def.glow, 0.24),
    stars: starCount(spec.time),
    dim: indoor ? INDOOR_DIM[spec.time] : 0,
    dustColor: def.glow,
    propFill: def.propFill,
    propShade: def.propShade,
    propAccent: def.propAccent,
    propKey: def.propKey,
  }
}
