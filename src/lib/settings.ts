import { readLocal, STORAGE_KEYS, writeLocal } from '@/lib/storage'

/** 可切换的皮肤：纸剧场（默认，暗色幕布）/ 旧报纸（泛黄纸页）。 */
export const THEMES = ['theatre', 'newspaper'] as const
export type ThemeId = (typeof THEMES)[number]

export interface Settings {
  theme: ThemeId
}

export const DEFAULT_SETTINGS: Settings = { theme: 'theatre' }

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && (THEMES as readonly string[]).includes(value)
}

/** 读取本机设置（缺失或损坏时回落默认值）。 */
export function readSettings(): Settings {
  const raw = readLocal(STORAGE_KEYS.settings)
  if (!raw) return { ...DEFAULT_SETTINGS }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (parsed && typeof parsed === 'object') {
      const theme = (parsed as { theme?: unknown }).theme
      if (isThemeId(theme)) return { theme }
    }
  } catch {
    // 损坏的设置按默认处理
  }
  return { ...DEFAULT_SETTINGS }
}

export function writeSettings(settings: Settings): boolean {
  return writeLocal(STORAGE_KEYS.settings, JSON.stringify(settings))
}

/** 把主题写到 <html data-theme> 并同步 color-scheme（SSR / 测试环境静默跳过）。 */
export function applyTheme(theme: ThemeId): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.dataset.theme = theme
  root.style.colorScheme = theme === 'newspaper' ? 'light' : 'dark'
}
