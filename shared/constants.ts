import type { StateKey, StateMap } from './schema'

export const INITIAL_STATE: StateMap = { trust: 50, pressure: 50, truth: 50 }

/** 首页可选的三种基调 */
export const TONES = ['克制', '温暖', '悬疑'] as const
export type Tone = (typeof TONES)[number]

/** 第二幕门控：信任 >= 62 解锁 */
export const TRUST_GATE = 62
/** 第三幕门控：真相 >= 68 解锁 */
export const TRUTH_GATE = 68
/** 压力达到该值即触发「崩解」结局 */
export const BREAKDOWN = 75

export const STATE_LABELS: Record<StateKey, string> = {
  trust: '信任',
  pressure: '压力',
  truth: '真相',
}

export const UNLOCK_LABEL = '因你此前的选择解锁'

/** 前提输入长度上限（与 schema 的 1–120 字一致） */
export const PREMISE_MAX = 120

/** 三幕总数 */
export const ACT_TOTAL = 3

/** 本地存档（interlude.session.v1）版本与写盘防抖 */
export const SESSION_VERSION = 1
export const SESSION_DEBOUNCE = 500

/** 导演轨迹：最多保留的生成记录条数，以及原始输出摘要的最大长度 */
export const TRACE_MAX = 30
export const TRACE_EXCERPT_MAX = 140

/** 海报：设计稿 1080×1440，离屏节点按 0.5 缩放展示，导出时 2x 像素比 → 1080×1440 PNG */
export const POSTER = {
  width: 1080,
  height: 1440,
  viewWidth: 540,
  viewHeight: 720,
  scale: 0.5,
  pixelRatio: 2,
} as const

/** 界面时长（毫秒），集中管理便于测试与统一口径 */
export const TIMING = {
  typeSpeed: 32,
  punctuationPause: 90,
  lineBreakPause: 160,
  choiceStagger: 100,
  choiceSettle: 390,
  hudRoll: 500,
  curtain: 900,
  interludeMin: 1800,
  actTitle: 1600,
  crewNoteRotate: 2400,
  rateLimitRetry: 8000,
  endingWait: 5000,
  notice: 4000,
} as const
