import type { Beat, Character } from '@shared/schema'

interface BeatViewProps {
  beat: Beat
  cast: readonly Character[]
  /** 要显示的文本（打字机进度）；省略时显示整句 */
  text?: string
  /** 舞台模式：可见文本 aria-hidden，另附整句读屏文本（配合 aria-live 区域，不逐字播报） */
  live?: boolean
  /** 正在逐字显示（显示光标） */
  typing?: boolean
}

export function BeatView({ beat, cast, text, live = false, typing = false }: BeatViewProps) {
  const speakerName =
    beat.speaker !== null
      ? cast.find((character) => character.id === beat.speaker)?.name ?? beat.speaker
      : null
  const display = text ?? beat.text

  return (
    <div className={`beat beat--${beat.kind}${typing ? ' beat--typing' : ''}`}>
      {beat.kind === 'dialogue' && speakerName !== null && (
        <div className="beat__speaker">{speakerName}</div>
      )}
      {beat.kind === 'inner' && <div className="beat__tag">内心</div>}
      <p className="beat__text" aria-hidden={live ? true : undefined}>
        {display}
        {typing && <span className="beat__caret" aria-hidden="true" />}
      </p>
      {live && <span className="visually-hidden">{beat.text}</span>}
    </div>
  )
}
