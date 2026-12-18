import type { Mood, Silhouette } from '@shared/schema'

/**
 * 五官：按「锚点 + 情绪微调」生成，眉、眼、嘴各自随情绪位移 / 变形。
 * 锚点取自 5 套剪影的原始五官（坐标系与剪影一致：140×300）。
 * 眼睛单独成一条 path（scene__actor-eyes），方便做眨眼；其余五官在 scene__actor-face。
 */

export type Expression = 'neutral' | 'tense' | 'warm' | 'eerie' | 'hopeful'

/** 场景情绪 → 说话人的表情。 */
export const MOOD_EXPRESSION: Record<Mood, Expression> = {
  calm: 'neutral',
  tense: 'tense',
  warm: 'warm',
  eerie: 'eerie',
  hopeful: 'hopeful',
}

/** 二次曲线 [x1, y1, cx, cy, x2, y2]。 */
type Curve = readonly [number, number, number, number, number, number]

interface FaceAnchors {
  /** 画面左侧的眉（外侧 → 内侧） */
  browL: Curve
  /** 画面右侧的眉（内侧 → 外侧） */
  browR: Curve
  eyeL: Curve
  eyeR: Curve
  /** 瞳孔点；没有就是闭眼弯弧 */
  pupils: readonly (readonly [number, number])[]
  nose: string
  mouth: Curve
}

const ANCHORS: Record<Silhouette, FaceAnchors> = {
  tall: {
    browL: [60, 24.5, 63, 23, 66.5, 24],
    browR: [73.5, 24, 77, 23, 80, 24.5],
    eyeL: [61.5, 29.5, 64, 28.4, 66.5, 29.5],
    eyeR: [73.5, 29.5, 76, 28.4, 78.5, 29.5],
    pupils: [[64, 29.8], [76, 29.8]],
    nose: 'M70 30L69.4 35.2H70.6',
    mouth: [66.5, 39.2, 70, 40.8, 73.5, 39.2],
  },
  sharp: {
    browL: [61, 24, 64, 23.5, 67, 23],
    browR: [73, 23, 76, 23.5, 79, 24],
    eyeL: [62, 30, 64, 30.25, 66, 30.5],
    eyeR: [74, 30.5, 76, 30.25, 78, 30],
    pupils: [[64, 30.8], [76, 30.8]],
    nose: 'M70 30L69.4 35.5H70.6',
    mouth: [66, 39.5, 70, 38.5, 74, 39.5],
  },
  soft: {
    browL: [60, 31, 63, 29, 66, 30.5],
    browR: [74, 30.5, 77, 29, 80, 31],
    eyeL: [61, 35.5, 63.5, 37, 66, 35.5],
    eyeR: [74, 35.5, 76.5, 37, 79, 35.5],
    pupils: [],
    nose: 'M70 35L69.4 40.5H70.6',
    mouth: [64, 44.5, 70, 48, 76, 44.5],
  },
  small: {
    browL: [62.5, 40.5, 65, 39.5, 67.5, 40.5],
    browR: [72.5, 40.5, 75, 39.5, 77.5, 40.5],
    eyeL: [63.5, 45, 65.8, 46.3, 68, 45],
    eyeR: [72, 45, 74.2, 46.3, 76.5, 45],
    pupils: [],
    nose: 'M70 44.5L69.5 49H70.5',
    mouth: [66, 53, 70, 54.8, 74, 53],
  },
  sturdy: {
    browL: [60, 25, 64, 23, 67.5, 24.5],
    browR: [72.5, 24.5, 76, 23, 80, 25],
    eyeL: [62.5, 30.5, 65, 29.5, 67.5, 30.5],
    eyeR: [72.5, 30.5, 75, 29.5, 77.5, 30.5],
    pupils: [],
    nose: 'M70 30L69.4 35.5H70.8',
    mouth: [65, 40.5, 70, 41.5, 75, 40.5],
  },
}

interface Tuning {
  /** 眉整体上提（负 y 为上） */
  browLift: number
  /** 眉内侧下压（正 = 皱眉，负 = 眉尾下垂） */
  browTilt: number
  /** 眼睛弧度倍率：<1 眯紧，>1 睁大 */
  eyeOpen: number
  /** 笑眼：控制点下移，眼睛弯成弧 */
  eyeSmile: number
  /** 嘴角：正 = 上扬，负 = 下撇 */
  mouthCurve: number
  /** 嘴宽倍率 */
  mouthWidth: number
}

const TUNING: Record<Expression, Tuning> = {
  neutral: { browLift: 0, browTilt: 0, eyeOpen: 1, eyeSmile: 0, mouthCurve: 0, mouthWidth: 1 },
  tense: { browLift: -0.5, browTilt: 1.3, eyeOpen: 0.4, eyeSmile: 0, mouthCurve: -1.5, mouthWidth: 0.9 },
  warm: { browLift: 0.5, browTilt: -0.4, eyeOpen: 1, eyeSmile: 1.1, mouthCurve: 1.3, mouthWidth: 1.05 },
  eerie: { browLift: 1.2, browTilt: 0, eyeOpen: 1.6, eyeSmile: 0, mouthCurve: -0.5, mouthWidth: 0.74 },
  hopeful: { browLift: 0.9, browTilt: -0.6, eyeOpen: 1.1, eyeSmile: 0.3, mouthCurve: 0.9, mouthWidth: 1 },
}

function fmt(value: number): string {
  const rounded = Math.round(value * 100) / 100
  return Number.isInteger(rounded) ? String(rounded) : String(rounded)
}

function quad(c: Curve, dy1 = 0, dyCtrl = 0, dy2 = 0, width = 1): string {
  const mid = (c[0] + c[4]) / 2
  const x1 = mid + (c[0] - mid) * width
  const x2 = mid + (c[4] - mid) * width
  const cx = mid + (c[2] - mid) * width
  return `M${fmt(x1)} ${fmt(c[1] + dy1)}Q${fmt(cx)} ${fmt(c[3] + dyCtrl)} ${fmt(x2)} ${fmt(c[5] + dy2)}`
}

export interface FacePaths {
  /** 眉、鼻、嘴 */
  rest: string
  /** 眼睛（含瞳孔），单独一层便于眨眼 */
  eyes: string
}

function build(silhouette: Silhouette, expression: Expression): FacePaths {
  const a = ANCHORS[silhouette]
  const t = TUNING[expression]
  const lift = -t.browLift
  const rest = [
    quad(a.browL, lift - t.browTilt * 0.4, lift, lift + t.browTilt),
    quad(a.browR, lift + t.browTilt, lift, lift - t.browTilt * 0.4),
    a.nose,
    quad(a.mouth, 0, t.mouthCurve, 0, t.mouthWidth),
  ].join('')
  const eye = (c: Curve): string => {
    const midY = (c[1] + c[5]) / 2
    const ctrlY = midY + (c[3] - midY) * t.eyeOpen + t.eyeSmile
    return `M${fmt(c[0])} ${fmt(c[1])}Q${fmt(c[2])} ${fmt(ctrlY)} ${fmt(c[4])} ${fmt(c[5])}`
  }
  const eyes = [
    eye(a.eyeL),
    eye(a.eyeR),
    ...a.pupils.map(([x, y]) => `M${fmt(x)} ${fmt(y)}h.01`),
  ].join('')
  return { rest, eyes }
}

const CACHE = new Map<string, FacePaths>()

/** 取某套剪影在某种情绪下的五官路径（常量缓存，同一输入恒定输出）。 */
export function faceFor(silhouette: Silhouette, expression: Expression = 'neutral'): FacePaths {
  const key = `${silhouette}:${expression}`
  const cached = CACHE.get(key)
  if (cached) return cached
  const built = build(silhouette, expression)
  CACHE.set(key, built)
  return built
}
