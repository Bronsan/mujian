import { TRACE_EXCERPT_MAX } from '@shared/constants'
import type { TraceEntry, TraceStage } from '@shared/schema'
import { ACT_CN, COPY } from './copy'

/** 幕间实时轨迹：三行，每行固定宽度，取最新 token 的末尾部分。 */
export const TRACE_LINE_COUNT = 3
export const TRACE_LINE_WIDTH = 22

export type TraceLines = [string, string, string]

export function buildTraceLines(raw: string): TraceLines {
  const clean = raw.replace(/[\u0000-\u001f\s]+/g, ' ').trim()
  if (!clean) return [COPY.interlude.waitingLine, '', '']
  const tail = clean.slice(-TRACE_LINE_WIDTH * TRACE_LINE_COUNT)
  const lines: string[] = []
  for (let i = 0; i < TRACE_LINE_COUNT; i += 1) {
    lines.push(tail.slice(i * TRACE_LINE_WIDTH, (i + 1) * TRACE_LINE_WIDTH))
  }
  return [lines[0] ?? '', lines[1] ?? '', lines[2] ?? '']
}

/**
 * 幕间「可读草稿」：从流式 JSON 片段中抽取叙事字段（title / goal / text / quote / oneLine / logline），
 * 不把原始 JSON 括号与键名直接展示给学生。没有可识别字段时回退到 buildTraceLines。
 */
export function buildDraftLines(raw: string): TraceLines {
  const clean = raw.replace(/[\u0000-\u001f\s]+/g, ' ').trim()
  if (!clean) return [COPY.interlude.waitingLine, '', '']
  const values: string[] = []
  const re = /"(?:title|goal|text|quote|oneLine|logline)"\s*:\s*"((?:[^"\\]|\\.)*)/g
  let match: RegExpExecArray | null
  while ((match = re.exec(clean)) !== null) {
    const value = match[1]
      .replace(/\\n/g, ' ')
      .replace(/\\t/g, ' ')
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, '\\')
      .replace(/\s+/g, ' ')
      .trim()
    if (value) values.push(value)
  }
  if (values.length === 0) return buildTraceLines(raw)
  const preview = values.slice(-2).join(' · ').replace(/\s+/g, ' ').trim()
  const tail = preview.slice(-TRACE_LINE_WIDTH * TRACE_LINE_COUNT)
  const lines: string[] = []
  for (let i = 0; i < TRACE_LINE_COUNT; i += 1) {
    lines.push(tail.slice(i * TRACE_LINE_WIDTH, (i + 1) * TRACE_LINE_WIDTH))
  }
  return [lines[0] ?? '', lines[1] ?? '', lines[2] ?? '']
}

/* ------------------------------------------------------------------ */
/* 导演轨迹（D7）                                                      */
/* ------------------------------------------------------------------ */

/** 清洗模型原始流式输出并截成一段摘要：控制字符与空白折叠为单个空格，超长截断加省略号。 */
export function summarizeRawOutput(raw: string, max: number = TRACE_EXCERPT_MAX): string {
  const clean = raw.replace(/[\u0000-\u001f\s]+/g, ' ').trim()
  if (!clean) return ''
  const limit = Math.max(1, max)
  if (clean.length <= limit) return clean
  return `${clean.slice(0, limit - 1)}…`
}

/** 阶段中文名：读本 / 选角 / 分幕 / 第一幕（第二幕…）/ 结局。 */
export function traceStageLabel(stage: TraceStage, actIndex?: number): string {
  if (stage === 'act') {
    const cn = actIndex !== undefined ? ACT_CN[actIndex - 1] : undefined
    return cn ? COPY.stage.actNo(cn) : COPY.director.stages.act
  }
  return COPY.director.stages[stage]
}

/** 耗时格式：不足 1 秒用毫秒，否则保留一位小数的秒。 */
export function formatTraceMs(ms: number): string {
  const safe = Math.max(0, Math.round(ms))
  if (safe < 1000) return `${safe} ms`
  return `${(safe / 1000).toFixed(1)} s`
}

/** 轨迹条目的结果文案：首次通过 / 修复 N 次后通过 / 失败 / 改用内置模板。 */
export function traceOutcomeLabel(entry: Pick<TraceEntry, 'outcome' | 'attempts'>): string {
  if (entry.outcome === 'error') return COPY.director.outcomes.error
  if (entry.outcome === 'fallback') return COPY.director.outcomes.fallback
  const repairs = Math.max(0, entry.attempts - 1)
  return repairs === 0 ? COPY.director.outcomes.firstTry : COPY.director.outcomeRepaired(repairs)
}

export interface TraceSummary {
  /** 轨迹条数（含失败与兜底） */
  count: number
  /** 服务端修复过的次数之和（attempts - 1） */
  repairs: number
  /** 失败条数 */
  failed: number
  /** 成功生成的耗时合计（毫秒） */
  totalMs: number
  /** 最近一条记录 */
  last: TraceEntry | null
}

export function summarizeTrace(trace: readonly TraceEntry[]): TraceSummary {
  let repairs = 0
  let failed = 0
  let totalMs = 0
  for (const entry of trace) {
    if (entry.outcome === 'ok') {
      repairs += Math.max(0, entry.attempts - 1)
      totalMs += entry.ms
    } else if (entry.outcome === 'error') {
      failed += 1
    }
  }
  return { count: trace.length, repairs, failed, totalMs, last: trace.length > 0 ? trace[trace.length - 1] : null }
}
