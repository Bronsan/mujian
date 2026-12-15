import type { Beat, Character } from '@shared/schema'
import { BeatView } from '@/components/BeatView'

interface BeatPlayerProps {
  beat: Beat
  cast: readonly Character[]
  /** 打字机当前已显示的文本 */
  text: string
  typing: boolean
}

/** 舞台节拍播放器：把打字机结果交给 BeatView，并以读屏友好的方式附整句文本。 */
export function BeatPlayer({ beat, cast, text, typing }: BeatPlayerProps) {
  return <BeatView beat={beat} cast={cast} text={text} live typing={typing} />
}
