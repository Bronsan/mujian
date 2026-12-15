import { memo } from 'react'
import type { CSSProperties } from 'react'
import { shade } from '../palette'
import type { SceneTheme } from '../palette'
import type { ActorPlacement, PlayerPlacement } from '../layout'
import {
  PLAYER_DETAILS,
  PLAYER_HIGHLIGHT,
  PLAYER_PATH,
  SILHOUETTE_BACK_DETAILS,
  SILHOUETTE_BACK_HIGHLIGHTS,
  SILHOUETTE_BACK_PATHS,
  SILHOUETTE_DETAILS,
  SILHOUETTE_FACES,
  SILHOUETTE_HIGHLIGHTS,
  SILHOUETTE_PATHS,
} from '../silhouettes'

interface CharacterLayerProps {
  actors: ActorPlacement[]
  player: PlayerPlacement | null
  theme: SceneTheme
  showNameplates: boolean
  uid: string
}

/**
 * z5 · 角色：5 套剪影的正面 / 背面两版 + 纸签名牌 + 主角背影（叙述 / 内心）。
 * 说话人正面朝向观众（五官 + 衣服正面线稿）；其余角色背对观众（后脑 / 背面线稿）。
 */
export const CharacterLayer = memo(function CharacterLayer({
  actors,
  player,
  theme,
  showNameplates,
  uid,
}: CharacterLayerProps) {
  return (
    <g data-layer="characters">
      <defs>
        {actors.map((actor) => (
          <linearGradient key={actor.id} id={`actor-${uid}-${actor.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={actor.color} />
            <stop offset="1" stopColor={shade(actor.color, -0.28)} />
          </linearGradient>
        ))}
      </defs>

      {actors.map((actor) => (
        <g
          key={actor.id}
          className="scene__actor"
          data-actor={actor.id}
          data-silhouette={actor.silhouette}
          data-speaker={actor.speaker ? 'true' : 'false'}
          data-facing={actor.speaker ? 'front' : 'back'}
          style={{ '--enter-dir': actor.enterDir, '--enter-delay': `${actor.enterDelay}ms` } as CSSProperties}
        >
          <g transform={`translate(${actor.x} ${actor.y}) scale(${actor.scale})`}>
            <g className="scene__actor-fade" style={{ opacity: actor.opacity }}>
              <ellipse cx="0" cy="-4" rx="46" ry="8" fill={theme.ink} opacity=".32" />
              <g className="scene__actor-breathe" style={{ '--breath-delay': `${actor.breathDelay.toFixed(2)}s` } as CSSProperties}>
                <path
                  d={actor.speaker ? SILHOUETTE_PATHS[actor.silhouette] : SILHOUETTE_BACK_PATHS[actor.silhouette]}
                  transform="translate(-70 -300)"
                  fill={`url(#actor-${uid}-${actor.id})`}
                  stroke={theme.ink}
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path
                  d={actor.speaker ? SILHOUETTE_HIGHLIGHTS[actor.silhouette] : SILHOUETTE_BACK_HIGHLIGHTS[actor.silhouette]}
                  transform="translate(-70 -300)"
                  fill="#ffffff"
                  opacity=".11"
                />
                <path
                  d={actor.speaker ? SILHOUETTE_DETAILS[actor.silhouette] : SILHOUETTE_BACK_DETAILS[actor.silhouette]}
                  transform="translate(-70 -300)"
                  fill="none"
                  stroke={theme.ink}
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity=".52"
                />
                {actor.speaker && (
                  <path
                    className="scene__actor-face"
                    d={SILHOUETTE_FACES[actor.silhouette]}
                    transform="translate(-70 -300)"
                    fill="none"
                    stroke={theme.ink}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity=".78"
                  />
                )}
              </g>
            </g>
          </g>
        </g>
      ))}

      {player && (
        <g className="scene__player" data-present="true">
          <defs>
            <linearGradient id={`player-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={theme.far} />
              <stop offset="1" stopColor={theme.ink} />
            </linearGradient>
          </defs>
          <g transform={`translate(${player.x} ${player.y}) scale(${player.scale})`}>
            <path
              d={PLAYER_PATH}
              transform="translate(-100 -260)"
              fill={`url(#player-${uid})`}
              stroke={theme.rim}
              strokeWidth="4"
              strokeLinejoin="round"
              opacity=".95"
            />
            <path
              d={PLAYER_HIGHLIGHT}
              transform="translate(-100 -260)"
              fill={theme.rim}
              opacity=".16"
            />
            <path
              d={PLAYER_DETAILS}
              transform="translate(-100 -260)"
              fill="none"
              stroke={theme.rim}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity=".45"
            />
          </g>
        </g>
      )}

      {showNameplates && (
        <g className="scene__nameplates">
          {actors.map((actor) => (
            <g
              key={actor.id}
              className="scene__nameplate"
              transform={`translate(${actor.x} ${actor.y + 12})`}
              opacity={actor.speaker ? 1 : 0.8}
            >
              <rect x="-34" y="0" width="68" height="26" rx="2" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.2" />
              <path d="M-34 0l10 0l-10 9z" fill="var(--paper-2)" />
              <text x="0" y="18" textAnchor="middle" fontSize="15" fontWeight="600" letterSpacing="1.5" fill="var(--ink)">
                {actor.name}
              </text>
              {actor.speaker && <path d="M0 -7V0" stroke="var(--accent)" strokeWidth="2.5" />}
            </g>
          ))}
        </g>
      )}
    </g>
  )
})
