import { useStoryStore } from '@/store/useStoryStore'
import { COPY } from '@/lib/copy'

interface DirectorToggleProps {
  className?: string
  /** 是否显示快捷键提示（kbd D） */
  showKey?: boolean
}

/** 「导演」入口按钮：任意阶段可点，打开右侧导演视图（也可按 D）。 */
export function DirectorToggle({ className, showKey = true }: DirectorToggleProps) {
  const open = useStoryStore((s) => s.directorOpen)
  const toggleDirector = useStoryStore((s) => s.toggleDirector)
  const classes = ['director-toggle', className].filter(Boolean).join(' ')

  return (
    <button
      type="button"
      className={classes}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-label={COPY.director.openAria}
      onClick={() => toggleDirector(true)}
    >
      <span className="director-toggle__label">{COPY.director.open}</span>
      {showKey && (
        <kbd className="director-toggle__kbd" aria-hidden="true">
          D
        </kbd>
      )}
    </button>
  )
}
