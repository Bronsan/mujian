import type { Cast } from '@shared/schema'
import { shade } from '@/render/palette'
import {
  SILHOUETTE_DETAILS,
  SILHOUETTE_FACES,
  SILHOUETTE_HIGHLIGHTS,
  SILHOUETTE_PATHS,
  SILHOUETTE_SHADOWS,
} from '@/render/silhouettes'

interface CastRowProps {
  cast: Cast
  /** 墨线色（剪影描边与线稿细节），固定色值以便海报导出时与页面一致 */
  ink?: string
  className?: string
}

/**
 * 角色剪影一排：复用纸剧场的 5 套纸雕剪影（主剪影 + 暗面 + 受光高光 + 线稿细节 + 五官）。
 * 全部用 SVG 属性着色，html-to-image 克隆 SVG 子树时不依赖 CSS。
 */
export function CastRow({ cast, ink = '#241c15', className }: CastRowProps) {
  const classes = ['cast-row', className].filter(Boolean).join(' ')
  return (
    <ul className={classes} aria-label="登场角色">
      {cast.map((member) => (
        <li key={member.id} className="cast-row__item" data-silhouette={member.silhouette}>
          <svg className="cast-row__svg" viewBox="0 0 140 300" aria-hidden="true" focusable="false">
            <path d={SILHOUETTE_PATHS[member.silhouette]} fill={member.color} stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
            <path d={SILHOUETTE_SHADOWS[member.silhouette]} fill={shade(member.color, -0.5)} opacity="0.28" />
            <path d={SILHOUETTE_HIGHLIGHTS[member.silhouette]} fill="#ffffff" opacity="0.16" />
            <path
              d={SILHOUETTE_DETAILS[member.silhouette]}
              fill="none"
              stroke={ink}
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.58"
            />
            <path
              d={SILHOUETTE_FACES[member.silhouette]}
              fill="none"
              stroke={ink}
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.82"
            />
          </svg>
          <span className="cast-row__name">{member.name}</span>
        </li>
      ))}
    </ul>
  )
}
