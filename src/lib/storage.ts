/** localStorage 键名集中管理；版本不匹配的旧数据由调用方丢弃。 */
export const STORAGE_KEYS = {
  /** 播放进度存档（D6 恢复用） */
  session: 'interlude.session.v1',
  /** 自填 API Key（仅本机，仅随当次请求发送） */
  llmKey: 'interlude.llm-key.v1',
  /** 本机偏好（主题等，JSON） */
  settings: 'interlude.settings.v1',
} as const

function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null
    return window.localStorage ?? null
  } catch {
    return null
  }
}

export function readLocal(key: string): string | null {
  const storage = getStorage()
  if (!storage) return null
  try {
    return storage.getItem(key)
  } catch {
    return null
  }
}

export function writeLocal(key: string, value: string): boolean {
  const storage = getStorage()
  if (!storage) return false
  try {
    storage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

export function removeLocal(key: string): void {
  const storage = getStorage()
  if (!storage) return
  try {
    storage.removeItem(key)
  } catch {
    // 忽略：存储不可用时静默降级为内存
  }
}
