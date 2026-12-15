import { describe, expect, it } from 'vitest'
import { TRACE_EXCERPT_MAX } from '@shared/constants'
import type { TraceEntry } from '@shared/schema'
import { COPY } from '@/lib/copy'
import {
  formatTraceMs,
  summarizeRawOutput,
  summarizeTrace,
  traceOutcomeLabel,
  traceStageLabel,
} from '@/lib/trace'

function entry(partial: Partial<TraceEntry>): TraceEntry {
  return {
    id: 't1',
    stage: 'brief',
    outcome: 'ok',
    ms: 100,
    attempts: 1,
    excerpt: '',
    at: 0,
    ...partial,
  }
}

describe('summarizeRawOutput', () => {
  it('控制字符与空白折叠为单个空格并去掉首尾空白', () => {
    expect(summarizeRawOutput('  {"id":\n "act-1"}\t\t你好  ')).toBe('{"id": "act-1"} 你好')
    expect(summarizeRawOutput('   \n\t\r ')).toBe('')
    expect(summarizeRawOutput('')).toBe('')
  })

  it('超过上限时截断并加省略号，长度不超过上限', () => {
    const raw = '雨'.repeat(20)
    const short = summarizeRawOutput(raw, 8)
    expect(short).toBe(`${'雨'.repeat(7)}…`)
    expect(short.length).toBe(8)
    // 恰好等于上限不截断
    expect(summarizeRawOutput(raw, 20)).toBe(raw)
    // 默认上限为 TRACE_EXCERPT_MAX
    const long = summarizeRawOutput('雨'.repeat(300))
    expect(long.length).toBe(TRACE_EXCERPT_MAX)
    expect(long.endsWith('…')).toBe(true)
    expect(long.startsWith('雨'.repeat(TRACE_EXCERPT_MAX - 1))).toBe(true)
  })
})

describe('traceStageLabel', () => {
  it('读本 / 选角 / 分幕 / 第 N 幕 / 结局；写幕缺少幕次时用通称', () => {
    expect(traceStageLabel('brief')).toBe('读本')
    expect(traceStageLabel('cast')).toBe('选角')
    expect(traceStageLabel('outline')).toBe('分幕')
    expect(traceStageLabel('ending')).toBe('结局')
    expect(traceStageLabel('act', 1)).toBe('第一幕')
    expect(traceStageLabel('act', 2)).toBe('第二幕')
    expect(traceStageLabel('act', 3)).toBe('第三幕')
    expect(traceStageLabel('act')).toBe(COPY.director.stages.act)
  })
})

describe('formatTraceMs', () => {
  it('不足 1 秒用毫秒，否则保留一位小数的秒；负数归零', () => {
    expect(formatTraceMs(0)).toBe('0 ms')
    expect(formatTraceMs(420)).toBe('420 ms')
    expect(formatTraceMs(999)).toBe('999 ms')
    expect(formatTraceMs(1000)).toBe('1.0 s')
    expect(formatTraceMs(1420)).toBe('1.4 s')
    expect(formatTraceMs(12345)).toBe('12.3 s')
    expect(formatTraceMs(-30)).toBe('0 ms')
  })
})

describe('traceOutcomeLabel', () => {
  it('首次通过 / 修复 N 次后通过 / 失败 / 改用内置模板', () => {
    expect(traceOutcomeLabel({ outcome: 'ok', attempts: 1 })).toBe(COPY.director.outcomes.firstTry)
    expect(traceOutcomeLabel({ outcome: 'ok', attempts: 2 })).toBe('修复 1 次后通过')
    expect(traceOutcomeLabel({ outcome: 'ok', attempts: 3 })).toBe('修复 2 次后通过')
    expect(traceOutcomeLabel({ outcome: 'error', attempts: 1 })).toBe('失败')
    expect(traceOutcomeLabel({ outcome: 'fallback', attempts: 2 })).toBe('改用内置模板')
  })
})

describe('summarizeTrace', () => {
  it('空轨迹', () => {
    expect(summarizeTrace([])).toEqual({ count: 0, repairs: 0, failed: 0, totalMs: 0, last: null })
  })

  it('统计条数、修复次数、失败条数、成功耗时合计与最近一条', () => {
    const trace: TraceEntry[] = [
      entry({ id: 't1', stage: 'brief', ms: 400, attempts: 1 }),
      entry({ id: 't2', stage: 'cast', ms: 900, attempts: 2 }),
      entry({ id: 't3', stage: 'act', actIndex: 2, outcome: 'error', ms: 3000, attempts: 1 }),
      entry({ id: 't4', stage: 'ending', outcome: 'fallback', ms: 2000, attempts: 2 }),
    ]
    const summary = summarizeTrace(trace)
    expect(summary.count).toBe(4)
    // 仅 ok 条目计入修复次数与耗时：cast 修复 1 次；400 + 900
    expect(summary.repairs).toBe(1)
    expect(summary.failed).toBe(1)
    expect(summary.totalMs).toBe(1300)
    expect(summary.last).toBe(trace[3])
  })
})
