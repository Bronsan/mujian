import type { Cast, Prop, SceneSpec, Silhouette } from '@shared/schema'
import { mulberry32, randRange } from '@/lib/hash'

/**
 * 场景布局：纯函数、确定性。
 * 输入 SceneSpec + cast + 当前说话人 + 变体种子，输出每个道具与角色的位置，
 * 保证（种子与常见组合下）纸片互不重叠、角色可辨、说话人位于主道具反侧。
 * 所有几何单位为 1600×900 的 viewBox 坐标。
 */

export const STAGE_WIDTH = 1600
export const STAGE_HEIGHT = 900
/** 幕布内侧可用区域（左右幕布各占约 104） */
export const STAGE_SAFE_LEFT = 104
export const STAGE_SAFE_RIGHT = 1496

export type SlotKind = 'big' | 'mid' | 'small' | 'wall' | 'band' | 'sky' | 'fx'

/** 每种道具的摆法：大件落地 / 中件 / 小件 / 墙面 / 横贯栏杆 / 天空 / 粒子。 */
export const PROP_SLOT_KIND: Record<Prop, SlotKind> = {
  piano: 'big',
  desk: 'big',
  stair: 'big',
  chair: 'mid',
  lamp: 'mid',
  umbrella: 'mid',
  plant: 'mid',
  letter: 'small',
  phone: 'small',
  books: 'small',
  cup: 'small',
  key: 'small',
  headphones: 'small',
  window: 'wall',
  clock: 'wall',
  poster: 'wall',
  mirror: 'wall',
  railing: 'band',
  moon: 'sky',
  rain: 'fx',
}

export interface PlaceRect {
  x: number
  y: number
  width: number
  height: number
}

export interface PlacedProp {
  prop: Prop
  kind: SlotKind
  station: string
  /** 符号中心 x */
  x: number
  /** 符号底边 y */
  y: number
  scale: number
  /** 轻微旋转抖动（度） */
  rotation: number
  rect: PlaceRect
}

export interface SkyProp {
  prop: Prop
  x: number
  y: number
  scale: number
}

export interface BandProp {
  prop: Prop
  x: number
  y: number
  scale: number
  count: number
}

export interface ActorPlacement {
  id: string
  name: string
  silhouette: Silhouette
  color: string
  x: number
  /** 脚底基线 y */
  y: number
  scale: number
  opacity: number
  speaker: boolean
  /** 入场滑入方向：-1 从左侧滑入，1 从右侧滑入 */
  enterDir: -1 | 1
  enterDelay: number
  breathDelay: number
  rect: PlaceRect
}

export interface PlayerPlacement {
  x: number
  y: number
  scale: number
  rect: PlaceRect
}

export interface Spotlight {
  x: number
  y: number
  /** 1 = 正常，<1 = 叙述/内心时收窄 */
  spread: number
}

export interface SceneLayout {
  /** 落地与墙面道具，按 spec.props 顺序 */
  props: PlacedProp[]
  skyProps: SkyProp[]
  band: BandProp | null
  hasRain: boolean
  actors: ActorPlacement[]
  player: PlayerPlacement | null
  spotlight: Spotlight
  mainSide: 'left' | 'right' | 'center'
  speakerSide: 'left' | 'right' | null
  showNameplates: boolean
  dustSeed: number
}

export interface LayoutInput {
  spec: SceneSpec
  cast: Cast
  speakerId: string | null
  playerPresent?: boolean
  variantSeed: number
}

interface Station {
  key: string
  x: number
  baseline: number
  scale: number
}

const STATIONS: Record<'big' | 'mid' | 'small' | 'wall', Station[]> = {
  big: [
    { key: 'big-left', x: 316, baseline: 672, scale: 2.8 },
    { key: 'big-right', x: 1284, baseline: 672, scale: 2.8 },
    { key: 'big-inner-left', x: 470, baseline: 658, scale: 2.3 },
    { key: 'big-inner-right', x: 1130, baseline: 658, scale: 2.3 },
  ],
  wall: [
    { key: 'wall-left', x: 262, baseline: 396, scale: 3.1 },
    { key: 'wall-right', x: 1338, baseline: 396, scale: 3.1 },
    { key: 'wall-center', x: 800, baseline: 380, scale: 2.6 },
    { key: 'wall-inner-left', x: 520, baseline: 388, scale: 2.3 },
    { key: 'wall-inner-right', x: 1080, baseline: 388, scale: 2.3 },
  ],
  mid: [
    { key: 'mid-corner-left', x: 240, baseline: 820, scale: 1.9 },
    { key: 'mid-corner-right', x: 1360, baseline: 820, scale: 1.9 },
    { key: 'mid-side-left', x: 440, baseline: 792, scale: 1.8 },
    { key: 'mid-side-right', x: 1160, baseline: 792, scale: 1.8 },
    { key: 'mid-center', x: 800, baseline: 820, scale: 1.8 },
  ],
  small: [
    { key: 'small-front-left', x: 560, baseline: 812, scale: 1.5 },
    { key: 'small-front-right', x: 1040, baseline: 812, scale: 1.5 },
    { key: 'small-center', x: 800, baseline: 816, scale: 1.6 },
    { key: 'small-corner-left', x: 176, baseline: 824, scale: 1.45 },
    { key: 'small-corner-right', x: 1424, baseline: 824, scale: 1.45 },
  ],
}

/** 碰撞边距（viewBox 单位） */
export const OVERLAP_MARGIN = 4

export function rectsOverlap(a: PlaceRect, b: PlaceRect, margin = 0): boolean {
  return (
    a.x - margin < b.x + b.width &&
    a.x + a.width + margin > b.x &&
    a.y - margin < b.y + b.height &&
    a.y + a.height + margin > b.y
  )
}

function propRect(station: Station): PlaceRect {
  const size = 64 * station.scale
  return {
    x: station.x - size / 2,
    y: station.baseline - size,
    width: size,
    height: size,
  }
}

function actorRect(x: number, y: number, scale: number): PlaceRect {
  const width = 108 * scale
  const height = 300 * scale
  return { x: x - width / 2, y: y - height, width, height }
}

function playerRect(x: number, y: number, scale: number): PlaceRect {
  // 与 silhouettes.ts 的 PLAYER_BOX（200×260）一致
  const width = 200 * scale
  const height = 260 * scale
  return { x: x - width / 2, y: y - height, width, height }
}

function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/** 候选槽顺序：同类槽位在组内洗牌，保证构图有变化又不失层次（角落优先，再中间）。 */
function candidateStations(kind: 'big' | 'mid' | 'small' | 'wall', rand: () => number): Station[] {
  const list = STATIONS[kind]
  if (kind === 'big') {
    return [...shuffle(list.slice(0, 2), rand), ...shuffle(list.slice(2), rand)]
  }
  if (kind === 'wall') {
    return [...shuffle(list.slice(0, 2), rand), ...shuffle(list.slice(3), rand), list[2]]
  }
  if (kind === 'mid') {
    return [...shuffle(list.slice(0, 2), rand), ...shuffle(list.slice(2), rand)]
  }
  return [...shuffle(list.slice(0, 2), rand), list[2], ...shuffle(list.slice(3), rand)]
}

const MOON_CANDIDATES: Array<{ x: number; y: number }> = [
  { x: 1280, y: 190 },
  { x: 1320, y: 222 },
  { x: 360, y: 180 },
  { x: 800, y: 168 },
  { x: 1230, y: 160 },
  { x: 420, y: 232 },
]

const SPEAKER_MARKS: Record<'left' | 'right', Array<{ x: number; y: number }>> = {
  right: [
    { x: 1080, y: 704 },
    { x: 940, y: 704 },
    { x: 1220, y: 704 },
    { x: 860, y: 704 },
  ],
  left: [
    { x: 520, y: 704 },
    { x: 660, y: 704 },
    { x: 380, y: 704 },
    { x: 740, y: 704 },
  ],
}

const EDGE_MARKS: Array<{ x: number; y: number; scale: number }> = [
  { x: 156, y: 678, scale: 0.86 },
  { x: 1444, y: 678, scale: 0.86 },
  { x: 360, y: 640, scale: 0.8 },
  { x: 1240, y: 640, scale: 0.8 },
  { x: 800, y: 636, scale: 0.8 },
]

const NARRATION_CAST_MARKS: Array<{ x: number; y: number; scale: number }> = [
  { x: 156, y: 678, scale: 0.84 },
  { x: 1444, y: 678, scale: 0.84 },
  { x: 800, y: 636, scale: 0.78 },
  { x: 420, y: 640, scale: 0.78 },
  { x: 1180, y: 640, scale: 0.78 },
]

const PLAYER_MARKS: number[] = [800, 560, 1040, 420, 1180, 300, 1300]
/** 主角头顶上方留给主角的净空（配角不站进这一列） */
const PLAYER_HEADROOM = 170
const PLAYER_BASELINE = 800
const PLAYER_SCALE = 0.6

function firstFree<T extends { rect: PlaceRect }>(
  candidates: T[],
  occupied: PlaceRect[],
): T | null {
  for (const candidate of candidates) {
    if (!occupied.some((rect) => rectsOverlap(rect, candidate.rect, OVERLAP_MARGIN))) {
      return candidate
    }
  }
  return null
}

export function layoutScene(input: LayoutInput): SceneLayout {
  const { spec, cast, speakerId, playerPresent = false, variantSeed } = input
  const rand = mulberry32((variantSeed ^ 0x9e3779b9) >>> 0)
  const occupied: PlaceRect[] = []
  const placed: PlacedProp[] = []
  const skyProps: SkyProp[] = []
  let band: BandProp | null = null
  let hasRain = false

  for (const prop of spec.props) {
    const kind = PROP_SLOT_KIND[prop]
    if (kind === 'fx') {
      hasRain = true
      continue
    }
    if (kind === 'sky') {
      const scale = randRange(rand, 1.15, 1.35)
      const size = 64 * scale
      const options = shuffle(MOON_CANDIDATES, rand).map((pos) => ({
        x: pos.x + randRange(rand, -18, 18),
        y: pos.y + randRange(rand, -12, 12),
        rect: { x: pos.x - size / 2, y: pos.y - size / 2, width: size, height: size },
      }))
      const chosen =
        options.find(
          (option) => !occupied.some((rect) => rectsOverlap(rect, option.rect, OVERLAP_MARGIN)),
        ) ?? options[0]
      occupied.push(chosen.rect)
      skyProps.push({ prop, x: chosen.x, y: chosen.y, scale })
      continue
    }
    if (kind === 'band') {
      if (!band) {
        const scale = 1.85
        const tile = 64 * scale
        band = {
          prop,
          x: STAGE_SAFE_LEFT,
          y: 656,
          scale,
          count: Math.ceil((STAGE_SAFE_RIGHT - STAGE_SAFE_LEFT) / tile),
        }
      }
      continue
    }

    const candidates = candidateStations(kind, rand).map((station) => ({
      station,
      rect: propRect(station),
    }))
    const chosen = firstFree(candidates, occupied) ?? candidates[candidates.length - 1]
    occupied.push(chosen.rect)
    placed.push({
      prop,
      kind,
      station: chosen.station.key,
      x: chosen.station.x,
      y: chosen.station.baseline,
      scale: chosen.station.scale,
      rotation: randRange(rand, -0.6, 0.6),
      rect: chosen.rect,
    })
  }

  // 主道具决定说话人的反侧：取第一个落地道具（大件优先）
  const ground = placed.find((item) => item.kind !== 'wall')
  const mainSide: 'left' | 'right' | 'center' =
    ground === undefined ? 'center' : ground.rect.x + ground.rect.width / 2 < 760 ? 'left' : ground.rect.x + ground.rect.width / 2 > 840 ? 'right' : 'center'

  const speakerActor = cast.find((character) => character.id === speakerId) ?? null
  const actors: ActorPlacement[] = []
  let player: PlayerPlacement | null = null
  let speakerSide: 'left' | 'right' | null = null
  let spotlight: Spotlight = { x: 800, y: 700, spread: 1 }
  let otherIndex = 0

  const placeActor = (
    character: Cast[number],
    x: number,
    y: number,
    scale: number,
    opacity: number,
    speaker: boolean,
    delay: number,
  ) => {
    const rect = actorRect(x, y, scale)
    occupied.push(rect)
    actors.push({
      id: character.id,
      name: character.name,
      silhouette: character.silhouette,
      color: character.color,
      x,
      y,
      scale,
      opacity,
      speaker,
      enterDir: x < 800 ? -1 : 1,
      enterDelay: delay,
      breathDelay: -randRange(rand, 0, 3.6),
      rect,
    })
  }

  if (speakerActor) {
    speakerSide =
      mainSide === 'left' ? 'right' : mainSide === 'right' ? 'left' : rand() < 0.5 ? 'left' : 'right'
    const marks = SPEAKER_MARKS[speakerSide].map((mark) => ({
      ...mark,
      scale: 1,
      rect: actorRect(mark.x, mark.y, 1),
    }))
    const mark = firstFree(marks, occupied) ?? marks[0]
    placeActor(speakerActor, mark.x, mark.y, 1, 1, true, 0)
    spotlight = { x: mark.x, y: 700, spread: 1 }

    const others = cast.filter((character) => character.id !== speakerActor.id)
    for (const character of others) {
      const candidates = EDGE_MARKS.map((edge) => ({
        ...edge,
        rect: actorRect(edge.x, edge.y, edge.scale),
      }))
      const chosen = firstFree(candidates, occupied) ?? candidates[0]
      otherIndex += 1
      placeActor(character, chosen.x, chosen.y, chosen.scale, 0.55, false, otherIndex * 120)
    }
  } else {
    if (playerPresent) {
      // 先定主角：主角头顶到台口的一列留给主角，配角避开这一列，免得前后叠在一起
      const candidates = PLAYER_MARKS.map((x) => ({
        x,
        rect: playerRect(x, PLAYER_BASELINE, PLAYER_SCALE),
      }))
      const chosen = firstFree(candidates, occupied) ?? candidates[0]
      occupied.push(chosen.rect)
      occupied.push({ x: chosen.rect.x, y: chosen.rect.y - PLAYER_HEADROOM, width: chosen.rect.width, height: PLAYER_HEADROOM })
      player = {
        x: chosen.x,
        y: PLAYER_BASELINE,
        scale: PLAYER_SCALE,
        rect: chosen.rect,
      }
      spotlight = { x: chosen.x, y: 790, spread: 0.72 }
    } else {
      spotlight = { x: 800, y: 790, spread: 0.72 }
    }
    for (const character of cast) {
      const candidates = NARRATION_CAST_MARKS.map((mark) => ({
        ...mark,
        rect: actorRect(mark.x, mark.y, mark.scale),
      }))
      const chosen = firstFree(candidates, occupied) ?? candidates[0]
      placeActor(character, chosen.x, chosen.y, chosen.scale, 0.5, false, actors.length * 120)
    }
  }

  return {
    props: placed,
    skyProps,
    band,
    hasRain,
    actors,
    player,
    spotlight,
    mainSide,
    speakerSide,
    showNameplates: speakerActor !== null,
    dustSeed: (variantSeed ^ 0x51ed270b) >>> 0,
  }
}
