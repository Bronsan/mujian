import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { INITIAL_STATE } from '@shared/constants'
import type { PathEntry, StateMap } from '@shared/schema'
import { applyEffects } from '@/engine/state'
import { COPY } from '@/lib/copy'
import { CastRow } from '@/components/ending/CastRow'
import { EndingCard } from '@/components/ending/EndingCard'
import { PosterFrame, titleFontSize } from '@/components/ending/PosterFrame'
import { StateChart, TREND_BOX } from '@/components/ending/StateChart'
import { seed } from './helpers/server-fixtures'

const story = seed.story
const ending = seed.endings.find((item) => item.archetype === '余温')
if (!ending) throw new Error('seed 缺少余温结局')

function walk(picks: Array<[1 | 2 | 3, string]>): { path: PathEntry[]; state: StateMap } {
  let state: StateMap = { ...INITIAL_STATE }
  const path = picks.map(([actIndex, choiceId]) => {
    const choice = story.acts
      .find((item) => item.index === actIndex)
      ?.choices.find((item) => item.id === choiceId)
    if (!choice) throw new Error(`seed 缺少选项 ${choiceId}`)
    state = applyEffects(state, choice.effects)
    return {
      actIndex,
      choiceId: choice.id,
      text: choice.text,
      effects: Object.fromEntries(choice.effects.map((effect) => [effect.key, effect.delta])),
      stateAfter: state,
    }
  })
  return { path, state }
}

const pathB = walk([
  [1, 'c1a'],
  [2, 'c2a'],
  [3, 'c3b'],
])

describe('StateChart', () => {
  it('暗场默认：三条折线（信任/压力/真相）+ 起点与三幕横轴 + 图例', () => {
    const html = renderToStaticMarkup(<StateChart path={pathB.path} state={pathB.state} />)
    expect(html).toContain('class="trend trend--screen"')
    expect(html).toContain('viewBox="0 0 420 232"')
    expect(html).toContain(`aria-label="${COPY.ending.trendAria(pathB.state.trust, pathB.state.pressure, pathB.state.truth)}"`)
    expect(html).toContain('aria-label="状态折线：信任 38，压力 52，真相 30"')

    // 三条折线：data-state + 写死的 SVG 描边色（html-to-image 需要）
    expect((html.match(/<polyline /g) ?? []).length).toBe(3)
    expect(html).toMatch(/<polyline data-state="trust" points="[^"]+" fill="none" stroke="#c9a86a" stroke-width="2.6"/)
    expect(html).toMatch(/<polyline data-state="pressure" points="[^"]+" fill="none" stroke="#d4553f" stroke-width="2.6"/)
    expect(html).toMatch(/<polyline data-state="truth" points="[^"]+" fill="none" stroke="#7e9aa6" stroke-width="2.6"/)

    // 每条线 4 个点（起 + 三幕）
    expect((html.match(/<circle /g) ?? []).length).toBe(12)
    const points = html.match(/points="([^"]+)"/g) ?? []
    expect(points).toHaveLength(3)
    for (const pointsAttr of points) expect(pointsAttr.split(' ')).toHaveLength(4)

    // 横轴：起 / 第一幕 / 第二幕 / 第三幕
    for (const label of ['起', '第一幕', '第二幕', '第三幕']) expect(html).toContain(`>${label}</text>`)
    // 网格线 0 / 50 / 100
    expect((html.match(/<line /g) ?? []).length).toBe(3)

    // 图例：三项，含标签与当前值
    expect(html).toContain('class="trend-legend"')
    expect((html.match(/class="trend-legend__item"/g) ?? []).length).toBe(3)
    expect(html).toContain(`>${pathB.state.trust}</span>`)
    expect(html).toContain(`>${pathB.state.pressure}</span>`)
    expect(html).toContain(`>${pathB.state.truth}</span>`)
    expect(html).toContain('background-color:#c9a86a')
  })

  it('海报纸面版：variant=paper 用加深色，hideLegend 不渲染图例', () => {
    const html = renderToStaticMarkup(<StateChart path={pathB.path} state={pathB.state} variant="paper" hideLegend />)
    expect(html).toContain('class="trend trend--paper"')
    expect(html).toContain('stroke="#8a6f3f"')
    expect(html).toContain('stroke="#9e3325"')
    expect(html).toContain('stroke="#4f6a74"')
    expect(html).not.toContain('trend-legend')
    // 深色网格与刻度
    expect(html).toContain('stroke="#241c15"')
    expect(html).toContain('fill="#4a3c2f"')
  })

  it('空路径：三条线各只有起点一个点，横轴只有「起」', () => {
    const html = renderToStaticMarkup(<StateChart path={[]} state={INITIAL_STATE} />)
    expect((html.match(/<polyline /g) ?? []).length).toBe(3)
    expect((html.match(/<circle /g) ?? []).length).toBe(3)
    expect((html.match(/<text /g) ?? []).length).toBe(1)
    expect(html).toContain('>起</text>')
  })

  it('折线点坐标与 trend 工具一致（信任线从 50 到 38）', () => {
    const html = renderToStaticMarkup(<StateChart path={pathB.path} state={pathB.state} />)
    // trust: [50, 38, 38, 38] → x 30/150/270/390；y 116 / 138.56 / 138.56 / 138.56
    expect(html).toContain('points="30,116 150,138.56 270,138.56 390,138.56"')
    // 画布常量与 viewBox 一致
    expect(TREND_BOX).toEqual({ width: 420, height: 232, padX: 30, padY: 22 })
  })
})

describe('CastRow', () => {
  it('每个角色一个剪影 SVG + 名字；颜色取角色色，描边取 ink', () => {
    const html = renderToStaticMarkup(<CastRow cast={story.cast} />)
    expect(html).toContain('class="cast-row"')
    expect((html.match(/class="cast-row__item"/g) ?? []).length).toBe(story.cast.length)
    expect((html.match(/class="cast-row__svg"/g) ?? []).length).toBe(story.cast.length)
    for (const member of story.cast) {
      expect(html).toContain(`class="cast-row__name">${member.name}</span>`)
      expect(html).toContain(`fill="${member.color}" stroke="#241c15"`)
    }
  })

  it('ink 可覆盖（海报用同一墨色）；className 合并到根节点', () => {
    const html = renderToStaticMarkup(<CastRow cast={story.cast} ink="#111111" className="extra" />)
    expect(html).toContain('class="cast-row extra"')
    expect(html).toContain('stroke="#111111"')
    expect(html).not.toContain('stroke="#241c15"')
  })
})

describe('EndingCard', () => {
  it('纸面结局卡：胶带、片名行、结局标题、原型印章、引语、角色剪影', () => {
    const html = renderToStaticMarkup(<EndingCard story={story} ending={ending} />)
    expect(html).toMatch(/^<article class="ending-card" aria-label="夜半琴声 · 结局 余温">/)
    expect(html).toContain('class="ending-card__tape" aria-hidden="true"')
    expect(html).toContain(`class="ending-card__play">${story.brief.title}</p>`)
    expect(html).toContain(`class="ending-card__kind">${story.brief.genre} · ${COPY.poster.kind}</p>`)
    expect(html).toContain(`class="ending__title ending-card__title">${ending.title}</h1>`)
    expect(html).toContain(`class="ending__stamp ending-card__stamp" aria-label="结局原型：${ending.archetype}">${ending.archetype}</span>`)
    expect(html).toContain(`class="ending__quote ending-card__quote">${ending.quote}</blockquote>`)
    expect(html).toContain('class="cast-row ending-card__cast"')
  })

  it('className 追加到根节点', () => {
    const html = renderToStaticMarkup(<EndingCard story={story} ending={ending} className="extra" />)
    expect(html).toContain('class="ending-card extra"')
  })
})

describe('PosterFrame', () => {
  it('片名字号：≤8 字 96、≤12 字 86、更长 76（按字符数而非字节）', () => {
    expect(titleFontSize('夜半琴声')).toBe(96)
    expect(titleFontSize('一二三四五六七八')).toBe(96)
    expect(titleFontSize('一二三四五六七八九')).toBe(86)
    expect(titleFontSize('一二三四五六七八九十十一')).toBe(86)
    expect(titleFontSize('一二三四五六七八九十十一二')).toBe(76)
    expect(titleFontSize('🎭🎭🎭🎭🎭🎭🎭🎭')).toBe(96)
  })

  it('海报 1080×1440 设计稿：外框 SVG、报头、片名、结局、剪影 + 折线、三枚印章、页脚', () => {
    const html = renderToStaticMarkup(<PosterFrame story={story} ending={ending} path={pathB.path} state={pathB.state} />)
    expect(html).toContain('class="poster" data-poster')
    expect(html).toContain(`aria-label="${story.brief.title} · ${ending.title} 海报"`)

    // 外框：SVG 属性写色（不依赖 CSS 变量），viewBox 1080×1440
    expect(html).toContain('class="poster__frame" viewBox="0 0 1080 1440"')
    expect(html).toContain('<rect x="32" y="32" width="1016" height="1376" fill="none" stroke="#241c15" stroke-opacity="0.62" stroke-width="2.5"')
    const frameStart = html.indexOf('class="poster__frame"')
    const frameHtml = html.slice(frameStart, html.indexOf('</svg>', frameStart))
    expect((frameHtml.match(/<rect /g) ?? []).length).toBe(2)
    // 四角菱形 + 顶部菱形 = 5 条 path
    expect((frameHtml.match(/<path /g) ?? []).length).toBe(5)
    expect((frameHtml.match(/fill="#9e3325"/g) ?? []).length).toBe(5)

    // 报头 + 片名
    expect(html).toContain(`<span class="poster__brand">${COPY.poster.brand}</span>`)
    expect(html).toContain(`<span class="poster__genre">${story.brief.genre} · ${COPY.poster.kind}</span>`)
    expect(html).toContain(`<h1 class="poster__title" style="font-size:96px">${story.brief.title}</h1>`)

    // 结局标题 + 印章 + 引语
    expect(html).toContain(`<span class="poster__ending-kicker">${COPY.poster.endingLabel}</span>`)
    expect(html).toContain(`<h2 class="poster__ending-title">${ending.title}</h2>`)
    expect(html).toContain(`<span class="poster__stamp">${ending.archetype}</span>`)
    expect(html).toContain(`<blockquote class="poster__quote">${ending.quote}</blockquote>`)

    // 中部：剪影一排 + 纸面折线（无图例）
    expect(html).toContain('class="poster__cast"')
    expect(html).toContain('class="cast-row poster__cast-row"')
    expect((html.match(/class="cast-row__item"/g) ?? []).length).toBe(story.cast.length)
    expect(html).toContain(`<p class="poster__section-label">${COPY.ending.trendTitle}</p>`)
    expect(html).toContain('class="trend trend--paper poster__chart"')
    expect(html).not.toContain('trend-legend')
    expect((html.match(/<polyline /g) ?? []).length).toBe(3)

    // 三枚状态终值印章：数值来自 state，倾斜角各不相同
    expect((html.match(/class="poster__seal"/g) ?? []).length).toBe(3)
    expect(html).toContain('data-state="trust" style="transform:rotate(-6deg)"')
    expect(html).toContain('data-state="pressure" style="transform:rotate(2deg)"')
    expect(html).toContain('data-state="truth" style="transform:rotate(-4deg)"')
    expect(html).toContain(`<span class="poster__seal-value">${pathB.state.trust}</span>`)
    expect(html).toContain(`<span class="poster__seal-value">${pathB.state.pressure}</span>`)
    expect(html).toContain(`<span class="poster__seal-value">${pathB.state.truth}</span>`)

    // 页脚：品牌副标 + 日期
    expect(html).toContain(`<span class="poster__footer-brand">${COPY.poster.brand} · ${COPY.poster.footer}</span>`)
    expect((html.match(/class="poster__footer-date"/g) ?? []).length).toBe(1)
    expect(html).toMatch(/<span class="poster__footer-date">\d{4}\.\d{2}\.\d{2}<\/span>/)
  })

  it('页脚日期：种子剧本取导出当天，生成剧目取 story.createdAt', () => {
    vi.useFakeTimers()
    try {
      vi.setSystemTime(new Date(2026, 11, 15, 10, 0, 0))
      const fromSeed = renderToStaticMarkup(
        <PosterFrame story={story} ending={ending} path={pathB.path} state={pathB.state} />,
      )
      expect(fromSeed).toContain('<span class="poster__footer-date">2026.12.15</span>')

      const generatedAt = new Date(2026, 11, 14, 9, 0, 0).getTime()
      const fromModel = renderToStaticMarkup(
        <PosterFrame
          story={{ ...story, fallback: false, createdAt: generatedAt }}
          ending={ending}
          path={pathB.path}
          state={pathB.state}
        />,
      )
      expect(fromModel).toContain('<span class="poster__footer-date">2026.12.14</span>')
    } finally {
      vi.useRealTimers()
    }
  })
})
