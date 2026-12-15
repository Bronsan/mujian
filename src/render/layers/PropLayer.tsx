import { memo } from 'react'
import type { CSSProperties } from 'react'
import type { Prop } from '@shared/schema'
import { PROP_SYMBOL_PREFIX, symbolFor } from '../props/symbols'
import type { SceneLayout } from '../layout'

interface PropLayerProps {
  layout: SceneLayout
}

function symbolHref(prop: Prop): string {
  return `#${PROP_SYMBOL_PREFIX}${symbolFor(prop)}`
}

/** z3 · 道具：天空道具（月亮）→ 横贯栏杆 → 落地/墙面纸片，按槽位轻微上浮入场。 */
export const PropLayer = memo(function PropLayer({ layout }: PropLayerProps) {
  const { skyProps, band, props } = layout
  return (
    <g data-layer="props" className="scene__layer-parallax scene__p-props">
      {skyProps.map((item) => {
        const size = 64 * item.scale
        return (
          <g key={`sky-${item.prop}`} className="scene__prop" style={{ '--prop-delay': '80ms' } as CSSProperties}>
            <use
              href={symbolHref(item.prop)}
              x={item.x - size / 2}
              y={item.y - size / 2}
              width={size}
              height={size}
            />
          </g>
        )
      })}

      {band && (
        <g className="scene__prop" style={{ '--prop-delay': '60ms' } as CSSProperties}>
          {Array.from({ length: band.count }, (_, index) => {
            const size = 64 * band.scale
            return (
              <use
                key={index}
                href={symbolHref(band.prop)}
                x={band.x + index * size}
                y={band.y - size}
                width={size}
                height={size}
              />
            )
          })}
        </g>
      )}

      {props.map((item, index) => {
        const size = 64 * item.scale
        return (
          <g
            key={`${item.station}-${item.prop}-${index}`}
            className="scene__prop"
            data-prop={item.prop}
            data-station={item.station}
            style={{ '--prop-delay': `${140 + index * 80}ms` } as CSSProperties}
          >
            <use
              href={symbolHref(item.prop)}
              x={item.x - size / 2}
              y={item.y - size}
              width={size}
              height={size}
              transform={`rotate(${item.rotation.toFixed(2)} ${item.x} ${item.y})`}
            />
          </g>
        )
      })}
    </g>
  )
})
