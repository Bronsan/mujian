/**
 * 结局收藏：记录玩家抵达过的结局（按「剧目·结局」去重），存本机 localStorage。
 * 仅用于首页的收藏进度与留存提示；读写失败（无痕 / 配额）时静默降级为空。
 */
export const COLLECTION_KEY = 'interlude.collection.v1'
const MAX_ENTRIES = 80

export interface CollectedEnding {
  key: string
  story: string
  ending: string
  archetype: string
  at: number
}

function isEntry(value: unknown): value is CollectedEnding {
  if (typeof value !== 'object' || value === null) return false
  const entry = value as Record<string, unknown>
  return (
    typeof entry.key === 'string' &&
    typeof entry.story === 'string' &&
    typeof entry.ending === 'string' &&
    typeof entry.archetype === 'string' &&
    typeof entry.at === 'number'
  )
}

export function collectionKey(story: string, ending: string): string {
  return `${story}·${ending}`
}

export function readCollection(): CollectedEnding[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(COLLECTION_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isEntry).slice(-MAX_ENTRIES)
  } catch {
    return []
  }
}

/** 记录一个结局；已存在时不重复写入。返回最新收藏列表。 */
export function addToCollection(entry: { story: string; ending: string; archetype: string }): CollectedEnding[] {
  const current = readCollection()
  const key = collectionKey(entry.story, entry.ending)
  if (current.some((item) => item.key === key)) return current
  const next = [...current, { ...entry, key, at: Date.now() }].slice(-MAX_ENTRIES)
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(COLLECTION_KEY, JSON.stringify(next))
    } catch {
      // 无痕 / 配额不足：静默忽略
    }
  }
  return next
}

export interface CollectionSummary {
  total: number
  stories: number
}

export function summarizeCollection(entries: readonly CollectedEnding[]): CollectionSummary {
  return { total: entries.length, stories: new Set(entries.map((entry) => entry.story)).size }
}
