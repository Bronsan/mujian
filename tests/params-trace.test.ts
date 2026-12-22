import { describe, expect, it } from 'vitest'
import { readLaunchParams } from '@/lib/params'
import { buildDraftLines, buildTraceLines, TRACE_LINE_COUNT, TRACE_LINE_WIDTH } from '@/lib/trace'
import { COPY } from '@/lib/copy'

describe('readLaunchParams', () => {
  it('解析 demo / premise / tone', () => {
    const premise = '保研公示前夜，天台传来琴声。'
    const search = `?demo=1&premise=${encodeURIComponent(premise)}&tone=${encodeURIComponent('悬疑')}`
    expect(readLaunchParams(search)).toEqual({ demo: true, premise, tone: '悬疑' })
  })

  it('缺省与非法参数被忽略', () => {
    expect(readLaunchParams('')).toEqual({ demo: false })
    expect(readLaunchParams('?demo=0&premise=%20%20&tone=搞笑')).toEqual({ demo: false })
    expect(readLaunchParams('?tone=温暖')).toEqual({ demo: false, tone: '温暖' })
  })

  it('premise 去掉首尾空白，超长截到 120 字', () => {
    const long = '雨'.repeat(130)
    const result = readLaunchParams(`?premise=${encodeURIComponent(`  ${long}  `)}`)
    expect(result.premise).toHaveLength(120)
    expect(result.premise).toBe('雨'.repeat(120))
  })

  it('D8/D10：?seed= 支持短别名与完整种子 id，非法值忽略', () => {
    expect(readLaunchParams('?demo=1&seed=bus')).toEqual({ demo: true, seed: 'seed-bus' })
    expect(readLaunchParams('?demo=1&seed=desk')).toEqual({ demo: true, seed: 'seed-desk' })
    expect(readLaunchParams('?demo=1&seed=piano')).toEqual({ demo: true, seed: 'seed-night-piano' })
    expect(readLaunchParams('?demo=1&seed=night-piano')).toEqual({ demo: true, seed: 'seed-night-piano' })
    expect(readLaunchParams('?demo=1&seed=seed-bus')).toEqual({ demo: true, seed: 'seed-bus' })
    expect(readLaunchParams('?seed=seed-desk')).toEqual({ demo: false, seed: 'seed-desk' })
    expect(readLaunchParams('?demo=1&seed=zero')).toEqual({ demo: true, seed: 'seed-zero' })
    expect(readLaunchParams('?demo=1&seed=overtime')).toEqual({ demo: true, seed: 'seed-overtime' })
    expect(readLaunchParams('?demo=1&seed=seed-zero')).toEqual({ demo: true, seed: 'seed-zero' })
    expect(readLaunchParams('?seed=seed-overtime')).toEqual({ demo: false, seed: 'seed-overtime' })
    // D19：课堂实例直达
    expect(readLaunchParams('?demo=1&seed=yueyang')).toEqual({ demo: true, seed: 'seed-yueyang' })
    expect(readLaunchParams('?demo=1&seed=mulan')).toEqual({ demo: true, seed: 'seed-mulan' })
    expect(readLaunchParams('?demo=1&seed=shizuo')).toEqual({ demo: true, seed: 'seed-shizuo' })
    expect(readLaunchParams('?seed=seed-shizuo')).toEqual({ demo: false, seed: 'seed-shizuo' })
    expect(readLaunchParams('?demo=1&seed=western')).toEqual({ demo: true })
    expect(readLaunchParams('?seed=')).toEqual({ demo: false })
  })
})

describe('buildTraceLines', () => {
  it('空内容显示等待文案，占三行', () => {
    expect(buildTraceLines('')).toEqual([COPY.interlude.waitingLine, '', ''])
    expect(buildTraceLines('  \n\t \r\n ')).toEqual([COPY.interlude.waitingLine, '', ''])
    expect(TRACE_LINE_COUNT).toBe(3)
  })

  it('空白与控制符折叠为单个空格', () => {
    expect(buildTraceLines('{"a":\n  1,')).toEqual(['{"a": 1,', '', ''])
  })

  it('只保留末尾 66 个字符并切成三行', () => {
    const raw = Array.from({ length: 80 }, (_, i) => String.fromCharCode(0x4e00 + i)).join('')
    const lines = buildTraceLines(raw)
    expect(lines).toHaveLength(3)
    expect(lines.every((line) => line.length === TRACE_LINE_WIDTH)).toBe(true)
    expect(lines.join('')).toBe(raw.slice(-TRACE_LINE_WIDTH * TRACE_LINE_COUNT))
  })

  it('不足一行时放在第一行', () => {
    expect(buildTraceLines('短句')).toEqual(['短句', '', ''])
  })
})

describe('buildDraftLines（幕间可读草稿）', () => {
  it('从流式 JSON 片段抽取叙事字段，不暴露 JSON 括号与键名', () => {
    expect(buildDraftLines('')).toEqual([COPY.interlude.waitingLine, '', ''])
    expect(buildDraftLines('{"id":"act-2","title":"灯下的信').join('')).toContain('灯下的信')
    const streamed = '{"title":"白天的表格","goal":"找到原件","beats":[{"text":"原件找不到了？","kind":"dialogue"},{"text":"流程里总有补救的办法'
    const lines = buildDraftLines(streamed)
    expect(lines).toHaveLength(3)
    const text = lines.join('')
    expect(text).toContain('流程里总有补救的办法')
    expect(text).not.toContain('{')
    expect(text).not.toContain('"kind"')
    // 非 JSON 文本回退到原轨迹
    expect(buildDraftLines('短句')).toEqual(buildTraceLines('短句'))
  })
})
