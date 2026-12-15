export interface ParseSuccess {
  ok: true
  value: unknown
}

export interface ParseFailure {
  ok: false
  error: string
}

export type ParseResult = ParseSuccess | ParseFailure

/** 去掉 BOM 与 Markdown 代码围栏（```json ... ```）。 */
export function stripCodeFence(text: string): string {
  const trimmed = text.replace(/^\uFEFF/, '').trim()
  const fenced = trimmed.match(/```(?:json|JSON)?\s*([\s\S]*?)```/)
  return (fenced ? fenced[1] : trimmed).trim()
}

function tryParse(text: string): ParseResult {
  try {
    return { ok: true, value: JSON.parse(text) }
  } catch {
    return { ok: false, error: 'JSON 语法错误' }
  }
}

/** 从第一个 open 字符开始做括号配对（忽略字符串内的括号），返回第一段完整结构。 */
function findBalanced(text: string, open: '{' | '[', close: '}' | ']'): string | null {
  const start = text.indexOf(open)
  if (start === -1) return null
  let depth = 0
  let inString = false
  let escaped = false
  for (let i = start; i < text.length; i += 1) {
    const ch = text[i]
    if (inString) {
      if (escaped) escaped = false
      else if (ch === '\\') escaped = true
      else if (ch === '"') inString = false
      continue
    }
    if (ch === '"') {
      inString = true
      continue
    }
    if (ch === open) depth += 1
    else if (ch === close) {
      depth -= 1
      if (depth === 0) return text.slice(start, i + 1)
    }
  }
  return null
}

/**
 * 从模型原始输出中提取 JSON：
 * 1. 直接解析（去围栏后）；
 * 2. 截取第一段配平的 {...} 或 [...]（按 prefer 决定先后）。
 * prefer='object' 时不会退回内部的数组（例如被截断的对象里恰好有配平的数组），
 * 而是明确报告 JSON 不完整，避免误报成「收到数组」。
 */
export function extractJson(raw: string, prefer: 'object' | 'array' = 'object'): ParseResult {
  const cleaned = stripCodeFence(raw)
  if (!cleaned) return { ok: false, error: '输出为空' }

  const direct = tryParse(cleaned)
  if (direct.ok) return direct

  const objectText = findBalanced(cleaned, '{', '}')
  const arrayText = findBalanced(cleaned, '[', ']')
  if (prefer === 'object') {
    if (!objectText) return { ok: false, error: 'JSON 不完整（可能被截断）' }
    const parsed = tryParse(objectText)
    return parsed.ok ? parsed : { ok: false, error: '无法解析为 JSON' }
  }
  for (const candidate of [arrayText, objectText]) {
    if (!candidate) continue
    const parsed = tryParse(candidate)
    if (parsed.ok) return parsed
  }
  return { ok: false, error: '无法解析为 JSON' }
}

/** 数组输出兼容：接受顶层数组，或 JSON 模式下的 { "items": [...] }。 */
export function unwrapItems(value: unknown): unknown {
  if (Array.isArray(value)) return value
  if (typeof value === 'object' && value !== null) {
    const items = (value as Record<string, unknown>).items
    if (Array.isArray(items)) return items
  }
  return value
}

/** 对象输出兼容：模型把单个对象包在单元素数组里时（[{...}]）取出它。 */
export function unwrapObject(value: unknown): unknown {
  if (Array.isArray(value) && value.length === 1) {
    const first = value[0]
    if (typeof first === 'object' && first !== null && !Array.isArray(first)) return first
  }
  return value
}
