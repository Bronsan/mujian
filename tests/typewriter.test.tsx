import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  DEFAULT_TYPEWRITER_TIMING,
  delayAfterChar,
  isPunctuation,
  pendingTypewriterSteps,
  typewriterOffsets,
  useTypewriter,
} from '@/hooks/useTypewriter'

describe('typewriter 计时', () => {
  it('delayAfterChar：普通字 32ms，标点加 90ms，换行 160ms', () => {
    expect(delayAfterChar('你')).toBe(32)
    expect(delayAfterChar('，')).toBe(122)
    expect(delayAfterChar('。')).toBe(122)
    expect(delayAfterChar('？')).toBe(122)
    expect(delayAfterChar('…')).toBe(122)
    expect(delayAfterChar('\n')).toBe(160)
    expect(DEFAULT_TYPEWRITER_TIMING).toEqual({ speed: 32, punctuationPause: 90, lineBreakPause: 160 })
  })

  it('isPunctuation 覆盖中英文停顿符号', () => {
    for (const char of ['，', '。', '！', '？', '…', '；', '：', '、', ',', '.', '!', '?', ';', ':', '—']) {
      expect(isPunctuation(char)).toBe(true)
    }
    for (const char of ['你', 'a', ' ', '\n', '1']) {
      expect(isPunctuation(char)).toBe(false)
    }
  })

  it('typewriterOffsets：第 1 个字在 speed 后出现，之后按前一个字符的停顿推进', () => {
    expect(typewriterOffsets('')).toEqual([])
    // 你(32) → 好(64) → ，(96) → 啊(96 + 122 = 218)
    expect(typewriterOffsets('你好，啊')).toEqual([32, 64, 96, 218])
    // 甲(32) → 换行(64) → 乙(64 + 160 = 224)
    expect(typewriterOffsets('甲\n乙')).toEqual([32, 64, 224])
  })

  it('支持自定义节奏', () => {
    expect(typewriterOffsets('你好，啊', { speed: 10, punctuationPause: 50, lineBreakPause: 100 })).toEqual([10, 20, 30, 90])
  })
})

describe('pendingTypewriterSteps（暂停后恢复续排）', () => {
  const offsets = [32, 64, 96, 218]

  it('elapsed=0 时全部待排', () => {
    expect(pendingTypewriterSteps(offsets, 0)).toEqual([
      { index: 0, delay: 32 },
      { index: 1, delay: 64 },
      { index: 2, delay: 96 },
      { index: 3, delay: 218 },
    ])
  })

  it('扣除累计已过时间，已到时刻的字符不再排', () => {
    expect(pendingTypewriterSteps(offsets, 50)).toEqual([
      { index: 1, delay: 14 },
      { index: 2, delay: 46 },
      { index: 3, delay: 168 },
    ])
    expect(pendingTypewriterSteps(offsets, 64)).toEqual([
      { index: 2, delay: 32 },
      { index: 3, delay: 154 },
    ])
    expect(pendingTypewriterSteps(offsets, 96)).toEqual([{ index: 3, delay: 122 }])
  })

  it('全部已过、空列表或跳过（Infinity）时没有待排字符', () => {
    expect(pendingTypewriterSteps(offsets, 218)).toEqual([])
    expect(pendingTypewriterSteps(offsets, 500)).toEqual([])
    expect(pendingTypewriterSteps(offsets, Number.POSITIVE_INFINITY)).toEqual([])
    expect(pendingTypewriterSteps([], 0)).toEqual([])
  })
})

function Probe({ text, enabled, paused = false }: { text: string; enabled: boolean; paused?: boolean }) {
  const { shown, done } = useTypewriter(text, { enabled, paused })
  return (
    <span data-done={String(done)} data-shown={shown}>
      {shown}
    </span>
  )
}

describe('useTypewriter（SSR 首帧）', () => {
  it('enabled=false 时直接显示全文且已完成', () => {
    const html = renderToStaticMarkup(<Probe text="雨落下来。" enabled={false} />)
    expect(html).toContain('data-done="true"')
    expect(html).toContain('data-shown="雨落下来。"')
  })

  it('enabled=true 且文本非空时首帧为空、未完成', () => {
    const html = renderToStaticMarkup(<Probe text="雨落下来。" enabled={true} />)
    expect(html).toContain('data-done="false"')
    expect(html).toContain('data-shown=""')
  })

  it('空文本视为已完成', () => {
    const html = renderToStaticMarkup(<Probe text="" enabled={true} />)
    expect(html).toContain('data-done="true"')
  })

  it('paused=true 时首帧同样从空文本开始、未完成（不补全、不跳过）', () => {
    const html = renderToStaticMarkup(<Probe text="雨落下来。" enabled={true} paused={true} />)
    expect(html).toContain('data-done="false"')
    expect(html).toContain('data-shown=""')
  })
})
