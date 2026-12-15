import type { ZodError } from 'zod'
import { Act, Brief, Cast, Ending, Outline } from '../../shared/schema'
import type { EndingSkeleton } from '../../shared/schema'
import { validateAct, validateEnding } from '../../src/engine/validate'
import type { ActInput, EndingInput, StageInputs, StoryStage } from './prompts'
import { extractJson, unwrapItems, unwrapObject } from './parse'

export interface StageOutputs {
  brief: Brief
  cast: Cast
  outline: Outline
  act: Act
  ending: Ending
}

export type ValidationFailure = {
  ok: false
  code: 'BAD_JSON' | 'SCHEMA_INVALID'
  issues: string[]
}

export type ValidationResult<T> = { ok: true; data: T } | ValidationFailure

export function formatZodIssues(error: ZodError): string[] {
  return error.issues.map((issue) => `${issue.path.length > 0 ? issue.path.join('.') : '(root)'}: ${issue.message}`)
}

const MARKDOWN_PREFIX = /^(?:#{1,6}\s+|[-*]\s+)/

/** V10：递归去掉每个字符串开头的 Markdown 标记（#、*、-）并修剪首尾空白。 */
export function cleanMarkdown<T>(value: T): T {
  if (typeof value === 'string') {
    let text = value.trim()
    while (MARKDOWN_PREFIX.test(text)) {
      text = text.replace(MARKDOWN_PREFIX, '').trim()
    }
    return text as unknown as T
  }
  if (Array.isArray(value)) {
    return value.map((item) => cleanMarkdown(item)) as unknown as T
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [key, item] of Object.entries(value)) {
      out[key] = cleanMarkdown(item)
    }
    return out as T
  }
  return value
}

/** V1：cast 恰好 3 人（由 schema 保证），id、name、color 唯一。 */
export function checkCastUniqueness(cast: Cast): string[] {
  const issues: string[] = []
  const fields = ['id', 'name', 'color'] as const
  for (const field of fields) {
    const seen = new Set<string>()
    const dup = new Set<string>()
    for (const member of cast) {
      const key = field === 'color' ? member[field].toLowerCase() : member[field]
      if (seen.has(key)) dup.add(member[field])
      seen.add(key)
    }
    if (dup.size > 0) issues.push(`cast: ${field} 重复（${[...dup].join('、')}）`)
  }
  return issues
}

/** V8 / V9 与三幕顺序：最后一个结局必须兜底、archetype 不重复、index 依次为 1/2/3。 */
export function checkOutlineRules(outline: Outline): string[] {
  const issues: string[] = []
  const indexes = outline.acts.map((act) => act.index).join(',')
  if (indexes !== '1,2,3') issues.push('acts: 三幕的 index 必须依次为 1、2、3')
  const lastEnding = outline.endings[outline.endings.length - 1]
  if (!lastEnding || lastEnding.rule.length > 0) {
    issues.push('endings: 最后一个结局的 rule 必须为空数组（兜底）')
  }
  const archetypes = outline.endings.map((ending) => ending.archetype)
  if (new Set(archetypes).size !== archetypes.length) {
    issues.push('endings: archetype 不能重复')
  }
  const ids = outline.endings.map((ending) => ending.id)
  if (new Set(ids).size !== ids.length) {
    issues.push('endings: id 不能重复')
  }
  return issues
}

export function validateBrief(raw: string): ValidationResult<Brief> {
  const parsed = extractJson(raw, 'object')
  if (!parsed.ok) return { ok: false, code: 'BAD_JSON', issues: [parsed.error] }
  const result = Brief.safeParse(cleanMarkdown(unwrapObject(parsed.value)))
  if (!result.success) return { ok: false, code: 'SCHEMA_INVALID', issues: formatZodIssues(result.error) }
  return { ok: true, data: result.data }
}

export function validateCast(raw: string): ValidationResult<Cast> {
  const parsed = extractJson(raw, 'array')
  if (!parsed.ok) return { ok: false, code: 'BAD_JSON', issues: [parsed.error] }
  const result = Cast.safeParse(cleanMarkdown(unwrapItems(parsed.value)))
  if (!result.success) return { ok: false, code: 'SCHEMA_INVALID', issues: formatZodIssues(result.error) }
  const issues = checkCastUniqueness(result.data)
  if (issues.length > 0) return { ok: false, code: 'SCHEMA_INVALID', issues }
  return { ok: true, data: result.data }
}

export function validateOutline(raw: string): ValidationResult<Outline> {
  const parsed = extractJson(raw, 'object')
  if (!parsed.ok) return { ok: false, code: 'BAD_JSON', issues: [parsed.error] }
  const result = Outline.safeParse(cleanMarkdown(unwrapObject(parsed.value)))
  if (!result.success) return { ok: false, code: 'SCHEMA_INVALID', issues: formatZodIssues(result.error) }
  const issues = checkOutlineRules(result.data)
  if (issues.length > 0) return { ok: false, code: 'SCHEMA_INVALID', issues }
  return { ok: true, data: result.data }
}

/** 写幕输出：zod（V3–V5、V11）+ 引擎业务规则（V2、V6、V7、门控与无条件选项）。 */
export function validateActOutput(raw: string, cast: Cast, index: 1 | 2 | 3): ValidationResult<Act> {
  const parsed = extractJson(raw, 'object')
  if (!parsed.ok) return { ok: false, code: 'BAD_JSON', issues: [parsed.error] }
  const result = Act.safeParse(cleanMarkdown(unwrapObject(parsed.value)))
  if (!result.success) return { ok: false, code: 'SCHEMA_INVALID', issues: formatZodIssues(result.error) }
  const check = validateAct(result.data, cast, index)
  if (!check.ok) return { ok: false, code: 'SCHEMA_INVALID', issues: check.issues }
  return { ok: true, data: result.data }
}

/** 结局输出：zod + 引擎规则（archetype / id 必须与服务端判定一致）。 */
export function validateEndingOutput(
  raw: string,
  cast: Cast,
  expected: Pick<EndingSkeleton, 'id' | 'archetype'>,
): ValidationResult<Ending> {
  const parsed = extractJson(raw, 'object')
  if (!parsed.ok) return { ok: false, code: 'BAD_JSON', issues: [parsed.error] }
  const result = Ending.safeParse(cleanMarkdown(unwrapObject(parsed.value)))
  if (!result.success) return { ok: false, code: 'SCHEMA_INVALID', issues: formatZodIssues(result.error) }
  const check = validateEnding(result.data, cast, expected)
  if (!check.ok) return { ok: false, code: 'SCHEMA_INVALID', issues: check.issues }
  return { ok: true, data: result.data }
}

export function validateStage<S extends StoryStage>(
  stage: S,
  raw: string,
  input: StageInputs[S],
): ValidationResult<StageOutputs[S]> {
  if (stage === 'brief') return validateBrief(raw) as ValidationResult<StageOutputs[S]>
  if (stage === 'cast') return validateCast(raw) as ValidationResult<StageOutputs[S]>
  if (stage === 'outline') return validateOutline(raw) as ValidationResult<StageOutputs[S]>
  if (stage === 'act') {
    const actInput = input as ActInput
    return validateActOutput(raw, actInput.cast, actInput.index) as ValidationResult<StageOutputs[S]>
  }
  const endingInput = input as EndingInput
  return validateEndingOutput(raw, endingInput.cast, endingInput.skeleton) as ValidationResult<StageOutputs[S]>
}
