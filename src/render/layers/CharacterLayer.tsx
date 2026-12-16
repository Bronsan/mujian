import { memo } from 'react'
import type { CSSProperties } from 'react'
import { shade } from '../palette'
import type { SceneTheme } from '../palette'
import type { ActorPlacement, PlayerPlacement } from '../layout'
import {
  PLAYER_DETAILS,
  PLAYER_HIGHLIGHT,
  PLAYER_PATH,
  PLAYER_SHADOW,
  SILHOUETTE_BACK_DETAILS,
  SILHOUETTE_BACK_HIGHLIGHTS,
  SILHOUETTE_BACK_PATHS,
  SILHOUETTE_BACK_SHADOWS,
  SILHOUETTE_DETAILS,
  SILHOUETTE_FACES,
  SILHOUETTE_HIGHLIGHTS,
  SILHOUETTE_PATHS,
  SILHOUETTE_SHADOWS,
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
 * 每位角色由 5 层叠成：主剪影（纵向明暗渐变）→ 暗面 → 高光 → 线稿 → 五官（仅正面）。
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
          <linearGradient key={actor.id} id={`actor-${uid}-${actor.id}`} x1="0.15" y1="0" x2="0.85" y2="1">
            <stop offset="0" stopColor={shade(actor.color, 0.12)} />
            <stop offset="0.55" stopColor={actor.color} />
            <stop offset="1" stopColor={shade(actor.color, -0.32)} />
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
              <ellipse className="scene__actor-cast" cx="0" cy="-2" rx="44" ry="7.5" fill={theme.ink} opacity=".34" />
              <g className="scene__actor-breathe" style={{ '--breath-delay': `${actor.breathDelay.toFixed(2)}s` } as CSSProperties}>
                <g className="scene__actor-body">
                  <path
                    d={actor.speaker ? SILHOUETTE_PATHS[actor.silhouette] : SILHOUETTE_BACK_PATHS[actor.silhouette]}
                    transform="translate(-70 -300)"
                    fill={`url(#actor-${uid}-${actor.id})`}
                    stroke={theme.ink}
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                  <path
                    d={actor.speaker ? SILHOUETTE_SHADOWS[actor.silhouette] : SILHOUETTE_BACK_SHADOWS[actor.silhouette]}
                    transform="translate(-70 -300)"
                    fill={theme.ink}
                    opacity=".26"
                  />
                  <path
                    d={actor.speaker ? SILHOUETTE_HIGHLIGHTS[actor.silhouette] : SILHOUETTE_BACK_HIGHLIGHTS[actor.silhouette]}
                    transform="translate(-70 -300)"
                    fill="#ffffff"
                    opacity=".15"
                  />
                  <path
                    d={actor.speaker ? SILHOUETTE_DETAILS[actor.silhouette] : SILHOUETTE_BACK_DETAILS[actor.silhouette]}
                    transform="translate(-70 -300)"
                    fill="none"
                    stroke={theme.ink}
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity=".6"
                  />
                  {actor.speaker && (
                    <path
                      className="scene__actor-face"
                      d={SILHOUETTE_FACES[actor.silhouette]}
                      transform="translate(-70 -300)"
                      fill="none"
                      stroke={theme.ink}
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity=".82"
                    />
                  )}
                </g>
              </g>
            </g>
          </g>
        </g>
      ))}

      {player && (
        <g className="scene__player" data-present="true">
          <defs>
            <linearGradient id={`player-${uid}`} x1="0.1" y1="0" x2="0.9" y2="1">
              <stop offset="0" stopColor={theme.far} />
              <stop offset="1" stopColor={theme.ink} />
            </linearGradient>
          </defs>
          <g transform={`translate(${player.x} ${player.y}) scale(${player.scale})`}>
            <g className="scene__player-body">
              <path
                d={PLAYER_PATH}
                transform="translate(-100 -260)"
                fill={`url(#player-${uid})`}
                stroke={theme.rim}
                strokeWidth="3.4"
                strokeLinejoin="round"
                opacity=".96"
              />
              <path d={PLAYER_SHADOW} transform="translate(-100 -260)" fill={theme.ink} opacity=".34" />
              <path d={PLAYER_HIGHLIGHT} transform="translate(-100 -260)" fill={theme.rim} opacity=".2" />
              <path
                d={PLAYER_DETAILS}
                transform="translate(-100 -260)"
                fill="none"
                stroke={theme.rim}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity=".5"
              />
            </g>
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
              opacity={actor.speaker ? 1 : 0.78}
            >
              <rect
                x="-36"
                y="0"
                width="72"
                height="25"
                rx="1.5"
                fill="var(--paper)"
                stroke="var(--ink)"
                strokeWidth="1"
              />
              <path d="M-36 1H36" stroke="var(--accent)" strokeWidth={actor.speaker ? '2.2' : '0'} opacity=".9" />
              <path d="M-36 0l8 0l-8 8z" fill="var(--paper-2)" opacity=".9" />
              <text x="0" y="17.5" textAnchor="middle" fontSize="14.5" fontWeight="600" letterSpacing="1.6" fill="var(--ink)">
                {actor.name}
              </text>
              {actor.speaker && <path d="M0 -8V-1" stroke="var(--accent)" strokeWidth="2.4" />}
            </g>
          ))}
        </g>
      )}
    </g>
  )
})
