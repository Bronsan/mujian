import type { Cast } from '@shared/schema'
import { COPY, SILHOUETTE_LABELS } from '@/lib/copy'

interface CastPanelProps {
  cast: Cast | null
}

/** 角色卡：姓名、定位、身份、欲望、声线，以及只在导演视图出现的「秘密」。 */
export function CastPanel({ cast }: CastPanelProps) {
  if (!cast) return <p className="director-empty">{COPY.director.emptyCast}</p>
  const fields = COPY.rehearsal.castFields
  return (
    <ul className="director-cast">
      {cast.map((member) => (
        <li key={member.id} className="director-cast__card" style={{ borderTopColor: member.color }}>
          <div className="director-cast__head">
            <span className="director-cast__name">{member.name}</span>
            <span className="director-cast__role">{member.role}</span>
            <span className="director-cast__silhouette">{SILHOUETTE_LABELS[member.silhouette]}</span>
          </div>
          <dl className="director-cast__fields">
            <div className="director-cast__field">
              <dt>{fields.identity}</dt>
              <dd>{member.identity}</dd>
            </div>
            <div className="director-cast__field">
              <dt>{fields.desire}</dt>
              <dd>{member.desire}</dd>
            </div>
            <div className="director-cast__field">
              <dt>{COPY.director.voice}</dt>
              <dd>{member.voice}</dd>
            </div>
            <div className="director-cast__field director-cast__field--secret">
              <dt>{COPY.director.secret}</dt>
              <dd>{member.secret}</dd>
            </div>
          </dl>
        </li>
      ))}
    </ul>
  )
}
