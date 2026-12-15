import { STATE_KEYS } from '@shared/schema'
import type { PathEntry, StateKey, StateMap } from '@shared/schema'
import { STATE_LABELS } from '@shared/constants'
import { buildTrendSeries, polylinePoints, trendPoints, trendY } from '@/engine/trend'
import type { TrendBox } from '@/engine/trend'
import { ACT_CN, COPY } from '@/lib/copy'

/** SVG 画布坐标（viewBox 420×232，随容器等比缩放） */
export const TREND_BOX: TrendBox = { width: 420, height: 232, padX: 30, padY: 22 }

const GRID_VALUES = [0, 50, 100] as const

/** 折线颜色写死在 SVG 属性里（而不是 CSS class），这样 html-to-image 克隆 SVG 子树时样式不丢。 */
const SCREEN_COLORS: Record<StateKey, string> = {
  trust: '#c9a86a',
  pressure: '#d4553f',
  truth: '#7e9aa6',
}

const PAPER_COLORS: Record<StateKey, string> = {
  trust: '#8a6f3f',
  pressure: '#9e3325',
  truth: '#4f6a74',
}

interface StateChartProps {
  path: readonly PathEntry[]
  state: StateMap
  /** screen：暗场结局页；paper：海报（浅色纸面，颜色加深） */
  variant?: 'screen' | 'paper'
  /** 隐藏 HTML 图例（海报可在外部自排） */
  hideLegend?: boolean
  className?: string
}

/**
 * 状态折线：三条从 50 出发的折线（信任 / 压力 / 真相），每次选择一个圆点，横轴为「起 → 第一幕 → 第二幕 → 第三幕」。
 * 纯 SVG + 固定配色属性，屏幕与海报导出（html-to-image）两种场景渲染结果一致。
 */
export function StateChart({ path, state, variant = 'screen', hideLegend = false, className }: StateChartProps) {
  const series = buildTrendSeries(path)
  const pointsByKey = series.map((item) => trendPoints(item.values, TREND_BOX))
  const labels = [COPY.ending.trendStart, ...path.map((entry) => `第${ACT_CN[entry.actIndex - 1]}幕`)]
  const colors = variant === 'paper' ? PAPER_COLORS : SCREEN_COLORS
  const paper = variant === 'paper'
  const gridColor = paper ? '#241c15' : '#f2e7d5'
  const tickColor = paper ? '#4a3c2f' : '#9a8870'
  const dotFill = paper ? '#f2e7d5' : '#17110d'
  const classes = ['trend', `trend--${variant}`, className].filter(Boolean).join(' ')

  return (
    <div className={classes}>
      <svg
        className="trend__svg"
        viewBox={`0 0 ${TREND_BOX.width} ${TREND_BOX.height}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={COPY.ending.trendAria(state.trust, state.pressure, state.truth)}
      >
        {GRID_VALUES.map((value) => (
          <line
            key={value}
            x1={TREND_BOX.padX}
            x2={TREND_BOX.width - TREND_BOX.padX}
            y1={trendY(value, TREND_BOX)}
            y2={trendY(value, TREND_BOX)}
            stroke={gridColor}
            strokeOpacity={value === 50 ? 0.3 : 0.14}
            strokeWidth="1"
            strokeDasharray={value === 50 ? '4 5' : undefined}
          />
        ))}

        {series.map((item, index) => (
          <polyline
            key={item.key}
            data-state={item.key}
            points={polylinePoints(pointsByKey[index])}
            fill="none"
            stroke={colors[item.key]}
            strokeWidth="2.6"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}

        {series.map((item, index) => (
          <g key={`dots-${item.key}`} data-state={item.key}>
            {pointsByKey[index].map((point, pointIndex) => (
              <circle
                key={pointIndex}
                cx={point.x}
                cy={point.y}
                r={pointIndex === 0 ? 3.2 : 4.4}
                fill={dotFill}
                stroke={colors[item.key]}
                strokeWidth="2.2"
                fillOpacity={pointIndex === 0 ? 0.85 : 1}
              />
            ))}
          </g>
        ))}

        {labels.map((label, index) => {
          const anchor = pointsByKey[0]?.[index]
          if (!anchor) return null
          const x = Math.max(TREND_BOX.padX, Math.min(TREND_BOX.width - TREND_BOX.padX, anchor.x))
          return (
            <text
              key={`${label}-${index}`}
              x={x}
              y={TREND_BOX.height - 5}
              textAnchor="middle"
              fill={tickColor}
              fontSize="12"
              letterSpacing="1"
              fontFamily="'Noto Serif SC', 'Songti SC', 'SimSun', serif"
            >
              {label}
            </text>
          )
        })}
      </svg>

      {!hideLegend && (
        <ul className="trend-legend" aria-hidden="true">
          {STATE_KEYS.map((key) => (
            <li key={key} className="trend-legend__item" data-state={key}>
              <span className="trend-legend__swatch" style={{ backgroundColor: colors[key] }} />
              <span className="trend-legend__label">{STATE_LABELS[key]}</span>
              <span className="trend-legend__value">{state[key]}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
