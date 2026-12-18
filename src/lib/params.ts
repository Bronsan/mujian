import { PREMISE_MAX, TONES, type Tone } from '@shared/constants'
import { isSeedId, type SeedId } from '@/lib/seed'

export interface LaunchParams {
  demo: boolean
  premise?: string
  tone?: Tone
  /** `?seed=` 指定的演示种子（仅配合 `?demo=1` 生效） */
  seed?: SeedId
}

const SEED_ALIASES: Record<string, SeedId> = {
  piano: 'seed-night-piano',
  'night-piano': 'seed-night-piano',
  'seed-night-piano': 'seed-night-piano',
  bus: 'seed-bus',
  'seed-bus': 'seed-bus',
  desk: 'seed-desk',
  'seed-desk': 'seed-desk',
  zero: 'seed-zero',
  'seed-zero': 'seed-zero',
  overtime: 'seed-overtime',
  'seed-overtime': 'seed-overtime',
  yueyang: 'seed-yueyang',
  'seed-yueyang': 'seed-yueyang',
  mulan: 'seed-mulan',
  'seed-mulan': 'seed-mulan',
  shizuo: 'seed-shizuo',
  'seed-shizuo': 'seed-shizuo',
}

/**
 * 解析启动参数：
 * - `?demo=1` 直接进入种子剧目（演示模式，零网络）；
 * - `?seed=bus|desk|zero|overtime|piano|yueyang|mulan|shizuo`（或完整种子 id）配合 demo 选择哪一部剧目，缺省《夜半琴声》；
 * - `?premise=...` 预填前提（≤120 字）；
 * - `?tone=克制|温暖|悬疑` 预选基调（非法值忽略）。
 */
export function readLaunchParams(search: string): LaunchParams {
  const params = new URLSearchParams(search)
  const result: LaunchParams = { demo: params.get('demo') === '1' }
  const premise = params.get('premise')?.trim()
  if (premise) {
    const clipped = premise.slice(0, PREMISE_MAX).trim()
    if (clipped) result.premise = clipped
  }
  const tone = params.get('tone')
  if (tone && (TONES as readonly string[]).includes(tone)) result.tone = tone as Tone
  const seed = params.get('seed')
  if (seed) {
    const resolved = isSeedId(seed) ? seed : SEED_ALIASES[seed]
    if (resolved) result.seed = resolved
  }
  return result
}
