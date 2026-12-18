import type { Cast } from '@shared/schema'
import { shade } from '@/render/palette'
import { figureFor, SILHOUETTE_FACES } from '@/render/silhouettes'
import type { Costume } from '@/render/silhouettes'

interface CastRowProps {
  cast: Cast
  /** 墨线色（剪影描边与线稿细节），固定色值以便海报导出时与页面一致 */
  ink?: string
  /** 服饰版本：时装 / 古装（按结局场景地点推导） */
  costume?: Costume
  /** 点睛部位的颜色（腰带 / 披帛 / 护心镜），固定色值以便海报导出 */
  accent?: string
  className?: string
}

/**
 * 角色剪影一排：复用纸剧场的 5 套纸雕剪影（主剪影 + 暗面 + 受光高光 + 线稿细节 + 五官）。
 * 全部用 SVG 属性着色，html-to-image 克隆 SVG 子树时不依赖 CSS。
 */
export function CastRow({ cast, ink = '#241c15', costume = 'modern', accent = '#b5553a', className }: CastRowProps) {
  const classes = ['cast-row', className].filter(Boolean).join(' ')
  return (
    <ul className={classes} aria-label="登场角色">
      {cast.map((member) => {
        const figure = figureFor(costume, member.silhouette, 'front')
        return (
        <li key={member.id} className="cast-row__item" data-silhouette={member.silhouette} data-costume={costume}>
          <svg className="cast-row__svg" viewBox="0 0 140 300" aria-hidden="true" focusable="false">
            <path d={figure.path} fill={member.color} stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
            {figure.accent !== '' && (
              <path d={figure.accent} fill={accent} stroke={ink} strokeWidth="1.6" strokeLinejoin="round" />
            )}
            <path d={figure.shadows} fill={shade(member.color, -0.5)} opacity="0.28" />
            <path d={figure.highlights} fill="#ffffff" opacity="0.16" />
            <path
              d={figure.details}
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
        )
      })}
    </ul>
  )
}
