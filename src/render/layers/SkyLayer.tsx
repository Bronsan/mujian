import { memo, useMemo } from 'react'
import { mulberry32, randRange } from '@/lib/hash'
import type { SceneTheme } from '../palette'

interface SkyLayerProps {
  theme: SceneTheme
  seed: number
  uid: string
}

function cloudPath(cx: number, cy: number, w: number, h: number): string {
  const x0 = cx - w / 2
  const x1 = cx + w / 2
  return [
    `M${x0.toFixed(0)} ${cy.toFixed(0)}`,
    `Q${(x0 - 8).toFixed(0)} ${(cy - h * 0.5).toFixed(0)} ${(cx - w * 0.28).toFixed(0)} ${(cy - h * 0.45).toFixed(0)}`,
    `Q${(cx - w * 0.2).toFixed(0)} ${(cy - h * 1.05).toFixed(0)} ${cx.toFixed(0)} ${(cy - h * 0.9).toFixed(0)}`,
    `Q${(cx + w * 0.22).toFixed(0)} ${(cy - h * 1.1).toFixed(0)} ${(cx + w * 0.32).toFixed(0)} ${(cy - h * 0.5).toFixed(0)}`,
    `Q${(x1 + 10).toFixed(0)} ${(cy - h * 0.45).toFixed(0)} ${x1.toFixed(0)} ${cy.toFixed(0)}Z`,
  ].join('')
}

/** z1 · 天空：三段渐变、地平线光晕、星点、三层纸片云与缓慢色温呼吸。 */
export const SkyLayer = memo(function SkyLayer({ theme, seed, uid }: SkyLayerProps) {
  const skyId = `sky-${uid}`
  const glowId = `skyglow-${uid}`
  const { starsPath, clouds } = useMemo(() => {
    const rand = mulberry32((seed ^ 0x2545f491) >>> 0)
    let stars = ''
    for (let i = 0; i < theme.stars; i += 1) {
      const x = randRange(rand, 130, 1470)
      const y = randRange(rand, 84, 360)
      stars += `M${x.toFixed(1)} ${y.toFixed(1)}h0.01`
    }
    const cloudA = {
      d: cloudPath(randRange(rand, 240, 460), randRange(rand, 150, 210), randRange(rand, 180, 240), randRange(rand, 34, 48)),
      cls: 'scene__cloud scene__cloud--a',
      op: 0.46,
    }
    const cloudB = {
      d: cloudPath(randRange(rand, 1040, 1320), randRange(rand, 120, 190), randRange(rand, 150, 210), randRange(rand, 28, 40)),
      cls: 'scene__cloud scene__cloud--b',
      op: 0.38,
    }
    // 高层薄云：更长、更淡，贴近地平线，拉出景深
    const cloudC = {
      d: cloudPath(randRange(rand, 600, 1000), randRange(rand, 330, 410), randRange(rand, 420, 560), randRange(rand, 18, 26)),
      cls: 'scene__cloud scene__cloud--c',
      op: 0.22,
    }
    return { starsPath: stars, clouds: [cloudA, cloudB, cloudC] }
  }, [seed, theme.stars])

  return (
    <g data-layer="sky" className="scene__layer-parallax scene__p-sky">
      <defs>
        <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={theme.skyTop} />
          <stop offset="0.52" stopColor={theme.skyMid} />
          <stop offset="1" stopColor={theme.skyBottom} />
        </linearGradient>
        <radialGradient id={glowId} cx="0.5" cy="0.9" r="0.72">
          <stop offset="0" stopColor={theme.glow} stopOpacity="0.5" />
          <stop offset="0.42" stopColor={theme.glow} stopOpacity="0.18" />
          <stop offset="1" stopColor={theme.glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="1600" height="720" fill={`url(#${skyId})`} />
      <rect x="0" y="0" width="1600" height="720" fill={`url(#${glowId})`} />
      {starsPath !== '' && (
        <path className="scene__stars" d={starsPath} fill="none" stroke={theme.rim} strokeWidth="3.2" strokeLinecap="round" opacity=".6" />
      )}
      {clouds.map((cloud, index) => (
        <path key={index} className={cloud.cls} d={cloud.d} fill={theme.cloud} opacity={cloud.op} />
      ))}
      <rect className="scene__sky-breathe" x="0" y="0" width="1600" height="700" fill={theme.glow} opacity=".05" />
    </g>
  )
})
