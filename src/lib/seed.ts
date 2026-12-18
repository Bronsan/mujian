import nightPianoJson from '@/data/seeds/night-piano.json'
import busJson from '@/data/seeds/bus.json'
import deskJson from '@/data/seeds/desk.json'
import zeroJson from '@/data/seeds/zero.json'
import overtimeJson from '@/data/seeds/overtime.json'
import yueyangJson from '@/data/seeds/yueyang.json'
import mulanJson from '@/data/seeds/mulan.json'
import shizuoJson from '@/data/seeds/shizuo.json'
import { SeedFile } from '@shared/schema'
import type { Ending, StateMap, Story } from '@shared/schema'
import { INITIAL_STATE } from '@shared/constants'

/** 五部经典内置种子（目录 / 设置页展示用，全部静态打包，断网可用）。 */
export const BUILTIN_SEED_IDS = ['seed-night-piano', 'seed-bus', 'seed-desk', 'seed-zero', 'seed-overtime'] as const

/** 三部课堂实例剧本（首页主展示，同样可离线完整演出）。 */
export const CLASSROOM_SEED_IDS = ['seed-yueyang', 'seed-mulan', 'seed-shizuo'] as const
export type ClassroomSeedId = (typeof CLASSROOM_SEED_IDS)[number]

/** 全部可加载的预置剧目 id（五部种子 + 三部课堂实例）。 */
export const SEED_IDS = [...BUILTIN_SEED_IDS, ...CLASSROOM_SEED_IDS] as const
export type SeedId = (typeof SEED_IDS)[number]

export const DEFAULT_SEED_ID: SeedId = 'seed-night-piano'

const RAW_SEEDS: Record<SeedId, unknown> = {
  'seed-night-piano': nightPianoJson,
  'seed-bus': busJson,
  'seed-desk': deskJson,
  'seed-zero': zeroJson,
  'seed-overtime': overtimeJson,
  'seed-yueyang': yueyangJson,
  'seed-mulan': mulanJson,
  'seed-shizuo': shizuoJson,
}

export interface LoadedSeed {
  story: Story
  endings: Ending[]
  state: StateMap
}

export interface SeedMeta {
  id: SeedId
  title: string
  genre: string
  premise: string
  logline: string
}

export function isSeedId(value: unknown): value is SeedId {
  return typeof value === 'string' && (SEED_IDS as readonly string[]).includes(value)
}

/** 校验种子 JSON 并转成运行时可用的结构。 */
export function parseSeed(raw: unknown): LoadedSeed {
  const seed = SeedFile.parse(raw)
  const story: Story = { ...seed.story, ending: undefined }
  return {
    story,
    endings: seed.endings,
    state: { ...INITIAL_STATE },
  }
}

/** 加载指定种子（缺省为《夜半琴声》）。 */
export function loadSeed(seedId: SeedId = DEFAULT_SEED_ID): LoadedSeed {
  return parseSeed(RAW_SEEDS[isSeedId(seedId) ? seedId : DEFAULT_SEED_ID])
}

function libraryOf(ids: readonly SeedId[]): readonly SeedMeta[] {
  return ids.map((id) => {
    const seed = loadSeed(id)
    return {
      id,
      title: seed.story.brief.title,
      genre: seed.story.brief.genre,
      premise: seed.story.premise,
      logline: seed.story.brief.logline,
    }
  })
}

/** 经典种子目录：设置页演示入口、首页附带种子区与 genre 匹配都从这里取（五部）。 */
export const SEED_LIBRARY: readonly SeedMeta[] = libraryOf(BUILTIN_SEED_IDS)

/** 课堂实例目录（首页主展示：岳阳楼记 / 木兰诗 / 论语·侍坐）。 */
export const CLASSROOM_LIBRARY: readonly SeedMeta[] = libraryOf(CLASSROOM_SEED_IDS)

/** 按 brief.genre 匹配种子；没有专门对应的种子时用《夜半琴声》。 */
export function matchSeedByGenre(genre: string | undefined | null): SeedId {
  if (genre) {
    const hit = SEED_LIBRARY.find((meta) => meta.genre === genre)
    if (hit) return hit.id
  }
  return DEFAULT_SEED_ID
}

const PREMISE_HINTS: ReadonlyArray<{ seed: SeedId; pattern: RegExp }> = [
  // 课堂实例优先：具体篇名与名句命中对应课堂剧本（静态演示 / 断网也能演对应课本剧）
  { seed: 'seed-yueyang', pattern: /岳阳楼|先天下之忧|后天下之乐|洞庭湖/ },
  { seed: 'seed-mulan', pattern: /木兰诗|替父从军|可汗大点兵|花木兰/ },
  { seed: 'seed-shizuo', pattern: /论语|侍坐|孔子问志|各言其志|吾与点也/ },
  { seed: 'seed-bus', pattern: /校车|末班车|末班|公交|巴士|司机|乘客/ },
  { seed: 'seed-desk', pattern: /入职|工位|职场|公司|同事|上班|加班|面试|实习|转正|老板|工牌/ },
  // 只保留指向题材的词：「协议」「指令」「冠军」这类通用词会让日常前提被误判成对应种子
  { seed: 'seed-zero', pattern: /零点|倒计时|主控室|主控|量子|离线签名|密钥|最高权限/ },
  { seed: 'seed-overtime', pattern: /决胜局|加时赛|战队|电竞|选手|队长|决赛/ },
]

/** 按前提里的关键词挑一部最贴近的种子（断网开演、还没有读本时降级用）；挑不到用《夜半琴声》。 */
export function matchSeedByPremise(premise: string | undefined | null): SeedId {
  const text = (premise ?? '').trim()
  if (text) {
    for (const hint of PREMISE_HINTS) {
      if (hint.pattern.test(text)) return hint.seed
    }
  }
  return DEFAULT_SEED_ID
}
