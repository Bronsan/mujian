import { memo, useMemo } from 'react'
import type { CSSProperties } from 'react'
import { mulberry32, randRange } from '@/lib/hash'
import type { SceneTheme } from '../palette'

interface FXLayerProps {
  theme: SceneTheme
  seed: number
  hasRain: boolean
}

interface DustParticle {
  x: number
  y: number
  r: number
  duration: number
  delay: number
  drift: number
  peak: number
}

function buildDust(seed: number, count: number): DustParticle[] {
  const rand = mulberry32((seed ^ 0x51ed270b) >>> 0)
  const particles: DustParticle[] = []
  for (let i = 0; i < count; i += 1) {
    particles.push({
      x: randRange(rand, 130, 1470),
      y: randRange(rand, 180, 820),
      r: randRange(rand, 1.6, 4),
      duration: randRange(rand, 9, 15),
      delay: -randRange(rand, 0, 15),
      drift: randRange(rand, -36, 36),
      peak: randRange(rand, 0.28, 0.55),
    })
  }
  return particles
}

function buildRain(seed: number): string {
  const rand = mulberry32((seed ^ 0x9e3779b1) >>> 0)
  const parts: string[] = []
  for (let i = 0; i < 40; i += 1) {
    const x = Math.round(randRange(rand, -40, 1640))
    const y = Math.round(randRange(rand, -80, 960))
    parts.push(`M${x} ${y}l-8 26`)
  }
  return parts.join('')
}

/** z6 · 特效：浮尘（按 mood 定量）与雨线（仅 props 含 rain 时）。 */
export const FXLayer = memo(function FXLayer({ theme, seed, hasRain }: FXLayerProps) {
  const dust = useMemo(() => buildDust(seed, theme.dust), [seed, theme.dust])
  const rainPath = useMemo(() => (hasRain ? buildRain(seed) : ''), [hasRain, seed])

  return (
    <g data-layer="fx">
      {hasRain && (
        <>
          <path
            className="scene__rain scene__rain--a"
            d={rainPath}
            fill="none"
            stroke={theme.rim}
            strokeWidth="2"
            strokeLinecap="round"
            opacity={theme.rainOpacity}
          />
          <path
            className="scene__rain scene__rain--b"
            d={rainPath}
            fill="none"
            stroke={theme.rim}
            strokeWidth="2"
            strokeLinecap="round"
            opacity={theme.rainOpacity}
          />
        </>
      )}
      {dust.map((particle, index) => (
        <circle
          key={index}
          className="scene__dust"
          cx={particle.x.toFixed(1)}
          cy={particle.y.toFixed(1)}
          r={particle.r.toFixed(2)}
          fill={theme.dustColor}
          style={
            {
              animationDuration: `${particle.duration.toFixed(2)}s`,
              animationDelay: `${particle.delay.toFixed(2)}s`,
              '--drift-x': `${particle.drift.toFixed(0)}px`,
              '--dust-peak': particle.peak.toFixed(2),
            } as CSSProperties
          }
        />
      ))}
    </g>
  )
})
