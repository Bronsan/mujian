import { useEffect, useState } from 'react'
import { useStoryStore } from '@/store/useStoryStore'
import { COPY } from '@/lib/copy'
import { SEED_LIBRARY } from '@/lib/seed'
import { THEMES } from '@/lib/settings'
import { readLocal, removeLocal, writeLocal, STORAGE_KEYS } from '@/lib/storage'

interface SettingsSheetProps {
  open: boolean
  onClose: () => void
}

const THEME_LABELS = {
  theatre: COPY.settings.themeTheatre,
  newspaper: COPY.settings.themeNewspaper,
} as const

const THEME_NOTES = {
  theatre: COPY.settings.themeTheatreNote,
  newspaper: COPY.settings.themeNewspaperNote,
} as const

/** 设置浮层：主题皮肤、自填 API Key（仅本机）与演示模式入口。 */
export function SettingsSheet({ open, onClose }: SettingsSheetProps) {
  const useSeed = useStoryStore((s) => s.useSeed)
  const theme = useStoryStore((s) => s.theme)
  const setTheme = useStoryStore((s) => s.setTheme)
  const [draft, setDraft] = useState('')
  const [feedback, setFeedback] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setDraft(readLocal(STORAGE_KEYS.llmKey) ?? '')
    setFeedback(null)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  const handleSave = () => {
    const value = draft.trim()
    if (!value) {
      removeLocal(STORAGE_KEYS.llmKey)
      setDraft('')
      setFeedback(COPY.settings.cleared)
      return
    }
    const ok = writeLocal(STORAGE_KEYS.llmKey, value)
    setFeedback(ok ? COPY.settings.saved : COPY.settings.saveFailed)
  }

  const handleClear = () => {
    removeLocal(STORAGE_KEYS.llmKey)
    setDraft('')
    setFeedback(COPY.settings.cleared)
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <section
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onClick={(event) => event.stopPropagation()}
      >
        <span className="sheet__tape" aria-hidden="true" />
        <header className="sheet__head">
          <h2 id="settings-title" className="sheet__title">
            {COPY.settings.title}
          </h2>
          <button type="button" className="sheet__close" aria-label={COPY.settings.close} onClick={onClose}>
            ×
          </button>
        </header>

        <div className="sheet__section">
          <h3>{COPY.settings.themeTitle}</h3>
          <p>{COPY.settings.themeDesc}</p>
          <div className="theme-picker" role="radiogroup" aria-label={COPY.settings.themeTitle}>
            {THEMES.map((item) => (
              <button
                key={item}
                type="button"
                role="radio"
                aria-checked={theme === item}
                className="theme-option"
                data-theme-option={item}
                onClick={() => setTheme(item)}
              >
                <span className="theme-option__swatch" aria-hidden="true" />
                <span className="theme-option__body">
                  <span className="theme-option__label">{THEME_LABELS[item]}</span>
                  <span className="theme-option__note">{THEME_NOTES[item]}</span>
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="sheet__section">
          <h3>{COPY.settings.keyTitle}</h3>
          <p>{COPY.settings.keyDesc}</p>
          <div className="sheet__row">
            <input
              type="password"
              className="sheet__input"
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value)
                setFeedback(null)
              }}
              placeholder={COPY.settings.keyPlaceholder}
              autoComplete="off"
              aria-label={COPY.settings.keyTitle}
            />
            <button type="button" className="btn btn--secondary" onClick={handleSave}>
              {COPY.settings.save}
            </button>
            <button type="button" className="btn btn--ghost" onClick={handleClear}>
              {COPY.settings.clear}
            </button>
          </div>
          {feedback && (
            <p className="sheet__feedback" role="status">
              {feedback}
            </p>
          )}
        </div>

        <div className="sheet__section">
          <h3>{COPY.settings.demoTitle}</h3>
          <p>{COPY.settings.demoDesc}</p>
          <div className="sheet__seeds">
            {SEED_LIBRARY.map((meta) => (
              <button
                key={meta.id}
                type="button"
                className="btn btn--secondary sheet__seed"
                aria-label={COPY.settings.demoSeedAria(meta.title)}
                onClick={() => {
                  onClose()
                  useSeed(meta.id)
                }}
              >
                <span className="sheet__seed-title">《{meta.title}》</span>
                <span className="sheet__seed-genre">{meta.genre}</span>
              </button>
            ))}
          </div>
        </div>

        <footer className="sheet__foot">{COPY.settings.version}</footer>
      </section>
    </div>
  )
}
