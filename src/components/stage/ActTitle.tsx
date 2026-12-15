import type { Act } from '@shared/schema'
import { ACT_CN, COPY } from '@/lib/copy'

interface ActTitleProps {
  act: Act
}

/** 换幕时浮在舞台中央的幕标题卡：幕次、幕名与本幕戏剧任务。 */
export function ActTitle({ act }: ActTitleProps) {
  return (
    <div className="act-title" role="presentation">
      <span className="act-title__kicker">{COPY.stage.actNo(ACT_CN[act.index - 1])}</span>
      <h2 className="act-title__name">{act.title}</h2>
      <p className="act-title__goal">{act.goal}</p>
    </div>
  )
}
