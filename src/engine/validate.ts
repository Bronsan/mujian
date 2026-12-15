import type { Act, Beat, Cast, Ending, EndingSkeleton, Outline, Story } from '@shared/schema'
import { TRUST_GATE, TRUTH_GATE } from '@shared/constants'

export type ValidationResult = { ok: true } | { ok: false; issues: string[] }

function resultOf(issues: string[]): ValidationResult {
  return issues.length === 0 ? { ok: true } : { ok: false, issues }
}

/** V1：cast 恰好 3 人（由 schema 保证），id、name、color 唯一（color 忽略大小写）。 */
export function checkCastUnique(cast: Cast): string[] {
  const issues: string[] = []
  for (const field of ['id', 'name', 'color'] as const) {
    const seen = new Set<string>()
    const dup = new Set<string>()
    for (const member of cast) {
      const key = field === 'color' ? member.color.toLowerCase() : member[field]
      if (seen.has(key)) dup.add(member[field])
      seen.add(key)
    }
    if (dup.size > 0) issues.push(`cast: ${field} 重复（${[...dup].join('、')}）`)
  }
  return issues
}

/** V8 / V9：三幕顺序、最后一个结局必须兜底、archetype 与 id 唯一。 */
export function checkOutlineEndings(outline: Outline): string[] {
  const issues: string[] = []
  const indexes = outline.acts.map((act) => act.index).join(',')
  if (indexes !== '1,2,3') issues.push('outline.acts: 三幕的 index 必须依次为 1、2、3')
  const last = outline.endings[outline.endings.length - 1]
  if (!last || last.rule.length > 0) issues.push('outline.endings: 最后一个结局的 rule 必须为空数组（兜底）')
  const archetypes = outline.endings.map((ending) => ending.archetype)
  if (new Set(archetypes).size !== archetypes.length) issues.push('outline.endings: archetype 不能重复')
  const ids = outline.endings.map((ending) => ending.id)
  if (new Set(ids).size !== ids.length) issues.push('outline.endings: id 不能重复')
  return issues
}

function expectedGate(index: 2 | 3): { key: 'trust' | 'truth'; gte: number } {
  return index === 2 ? { key: 'trust', gte: TRUST_GATE } : { key: 'truth', gte: TRUTH_GATE }
}

/** V2 / V3 / V10 的节拍部分：id 唯一、speaker 合法、inner/narration 无 speaker、dialogue 有 speaker。 */
function checkBeats(beats: readonly Beat[], castIds: ReadonlySet<string>, prefix: string): string[] {
  const issues: string[] = []
  const seen = new Set<string>()
  beats.forEach((beat, index) => {
    const at = `${prefix}.beats.${index}`
    if (!beat.id.trim()) issues.push(`${at}.id 不能为空`)
    else if (seen.has(beat.id)) issues.push(`${at}.id 重复（${beat.id}）`)
    seen.add(beat.id)
    if (!beat.text.trim()) issues.push(`${at}.text 不能为空`)
    if (beat.speaker !== null && !castIds.has(beat.speaker)) {
      issues.push(`${at}.speaker 必须是 cast id 或 null（收到 ${beat.speaker}）`)
    }
    if (beat.kind === 'dialogue') {
      if (beat.speaker === null) issues.push(`${at}: dialogue 的 speaker 必须是 cast id`)
    } else if (beat.speaker !== null) {
      issues.push(`${at}: ${beat.kind} 的 speaker 必须为 null`)
    }
  })
  return issues
}

/**
 * 写幕校验（V2–V7、V10、V11）：
 * - act.index 与请求幕一致；beat/choice 的 id 唯一；
 * - speaker 只能是 cast id 或 null（dialogue 必须有 speaker，narration/inner 必须为 null）；
 * - effect delta 非 0 且 |delta| ≤ 20；
 * - 第 1 幕禁止门控；第 2 幕门控必须是 trust>=62；第 3 幕门控必须是 truth>=68；
 * - 每幕至少一个无条件选项。
 */
export function validateAct(act: Act, cast: Cast, index: 1 | 2 | 3): ValidationResult {
  const issues: string[] = []
  const castIds = new Set(cast.map((member) => member.id))

  if (act.index !== index) issues.push(`act.index 应为 ${index}（收到 ${act.index}）`)
  if (!act.title.trim()) issues.push('act.title 不能为空')
  if (!act.goal.trim()) issues.push('act.goal 不能为空')

  issues.push(...checkBeats(act.beats, castIds, 'act'))

  const choiceIds = new Set<string>()
  let gatedCount = 0
  let unconditionalCount = 0
  act.choices.forEach((choice, i) => {
    const at = `choices.${i}`
    if (!choice.id.trim()) issues.push(`${at}.id 不能为空`)
    else if (choiceIds.has(choice.id)) issues.push(`${at}.id 重复（${choice.id}）`)
    choiceIds.add(choice.id)
    if (!choice.text.trim()) issues.push(`${at}.text 不能为空`)
    if (choice.effects.length === 0) issues.push(`${at}.effects 不能为空`)
    choice.effects.forEach((effect, j) => {
      if (!Number.isInteger(effect.delta)) issues.push(`${at}.effects.${j}.delta 必须是整数`)
      else if (effect.delta === 0) issues.push(`${at}.effects.${j}.delta 不能为 0`)
      else if (Math.abs(effect.delta) > 20) issues.push(`${at}.effects.${j}.delta 超出范围 [-20, 20]`)
    })

    const gates = choice.requires ?? []
    if (gates.length === 0) {
      unconditionalCount += 1
      return
    }
    gatedCount += 1
    if (index === 1) {
      issues.push(`${at}.requires: 第 1 幕不允许出现门控选项`)
      return
    }
    const expected = expectedGate(index)
    const matches = gates.length === 1 && gates[0].key === expected.key && gates[0].gte === expected.gte
    if (!matches) {
      issues.push(`${at}.requires 必须是 [{"key":"${expected.key}","gte":${expected.gte}}]`)
    }
  })

  if (index === 2 || index === 3) {
    if (gatedCount === 0) {
      const expected = expectedGate(index)
      issues.push(`第 ${index} 幕必须有一个 requires 为 [{"key":"${expected.key}","gte":${expected.gte}}] 的门控选项`)
    }
  }
  if (unconditionalCount === 0) issues.push('每幕至少保留一个无条件选项')

  return resultOf(issues)
}

/** 结局校验：archetype / id 必须与服务端判定的骨架一致，节拍 speaker 规则同写幕。 */
export function validateEnding(
  ending: Ending,
  cast: Cast,
  expected: Pick<EndingSkeleton, 'id' | 'archetype'>,
): ValidationResult {
  const issues: string[] = []
  const castIds = new Set(cast.map((member) => member.id))
  if (ending.archetype !== expected.archetype) {
    issues.push(`ending.archetype 必须为「${expected.archetype}」（收到「${ending.archetype}」）`)
  }
  if (ending.id !== expected.id) {
    issues.push(`ending.id 必须为「${expected.id}」（收到「${ending.id}」）`)
  }
  if (!ending.title.trim()) issues.push('ending.title 不能为空')
  if (!ending.quote.trim()) issues.push('ending.quote 不能为空')
  issues.push(...checkBeats(ending.beats, castIds, 'ending'))
  return resultOf(issues)
}

/** 整部故事校验：角色唯一、大纲结局规则、已生成各幕（按 1..n 顺序）、结局（若有）。 */
export function validateStory(story: Story): ValidationResult {
  const issues: string[] = []
  issues.push(...checkCastUnique(story.cast))
  issues.push(...checkOutlineEndings(story.outline))

  if (story.acts.length > 3) issues.push('acts 最多 3 幕')
  story.acts.forEach((act, i) => {
    const expectedIndex = (i + 1) as 1 | 2 | 3
    if (act.index !== expectedIndex) issues.push(`acts.${i}.index 应为 ${expectedIndex}（收到 ${act.index}）`)
    const check = validateAct(act, story.cast, expectedIndex)
    if (!check.ok) issues.push(...check.issues.map((issue) => `acts.${i}: ${issue}`))
  })

  if (story.ending) {
    const skeleton = story.outline.endings.find((item) => item.id === story.ending?.id)
    if (!skeleton) {
      issues.push(`ending.id 必须对应 outline.endings 中的骨架（收到 ${story.ending.id}）`)
    } else {
      const check = validateEnding(story.ending, story.cast, skeleton)
      if (!check.ok) issues.push(...check.issues.map((issue) => `ending: ${issue}`))
    }
  }

  return resultOf(issues)
}
