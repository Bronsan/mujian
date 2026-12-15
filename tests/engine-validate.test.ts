import type { Act, Ending, Outline, Story } from '@shared/schema'
import { describe, expect, it } from 'vitest'
import {
  checkCastUnique,
  checkOutlineEndings,
  validateAct,
  validateEnding,
  validateStory,
} from '@/engine/validate'
import { seed } from './helpers/server-fixtures'

function cloneAct(index: 1 | 2 | 3): Act {
  return structuredClone(seed.story.acts[index - 1])
}

function issuesOf(result: { ok: true } | { ok: false; issues: string[] }): string {
  return result.ok ? '' : result.issues.join(' | ')
}

describe('engine/validate: 种子数据', () => {
  it('种子三幕、四个预写结局与整部故事都通过校验', () => {
    for (const act of seed.story.acts) {
      expect(validateAct(act, seed.story.cast, act.index)).toEqual({ ok: true })
    }
    for (const skeleton of seed.story.outline.endings) {
      const ending = seed.endings.find((item) => item.id === skeleton.id)
      expect(ending).toBeDefined()
      expect(validateEnding(ending as Ending, seed.story.cast, skeleton)).toEqual({ ok: true })
    }
    const story: Story = { ...seed.story, ending: seed.endings[1] }
    expect(validateStory(story)).toEqual({ ok: true })
    expect(checkCastUnique(seed.story.cast)).toEqual([])
    expect(checkOutlineEndings(seed.story.outline)).toEqual([])
  })
})

describe('engine/validate: 写幕规则', () => {
  it('act.index 必须与请求的幕序号一致', () => {
    const act = cloneAct(2)
    const result = validateAct(act, seed.story.cast, 1)
    expect(result.ok).toBe(false)
    expect(issuesOf(result)).toContain('act.index 应为 1（收到 2）')
  })

  it('V2：speaker 只能是 cast id 或 null，且与 kind 匹配', () => {
    const unknown = cloneAct(1)
    unknown.beats[0] = { ...unknown.beats[0], speaker: 'ghost' }
    expect(issuesOf(validateAct(unknown, seed.story.cast, 1))).toContain('speaker 必须是 cast id 或 null（收到 ghost）')

    const narrationSpeaker = cloneAct(1)
    narrationSpeaker.beats[0] = { ...narrationSpeaker.beats[0], speaker: 'zhouye' }
    expect(issuesOf(validateAct(narrationSpeaker, seed.story.cast, 1))).toContain('narration 的 speaker 必须为 null')

    const innerSpeaker = cloneAct(1)
    const innerIndex = innerSpeaker.beats.findIndex((beat) => beat.kind === 'inner')
    expect(innerIndex).toBeGreaterThanOrEqual(0)
    innerSpeaker.beats[innerIndex] = { ...innerSpeaker.beats[innerIndex], speaker: 'zhouye' }
    expect(issuesOf(validateAct(innerSpeaker, seed.story.cast, 1))).toContain('inner 的 speaker 必须为 null')

    const dialogueNull = cloneAct(1)
    const dialogueIndex = dialogueNull.beats.findIndex((beat) => beat.kind === 'dialogue')
    dialogueNull.beats[dialogueIndex] = { ...dialogueNull.beats[dialogueIndex], speaker: null }
    expect(issuesOf(validateAct(dialogueNull, seed.story.cast, 1))).toContain('dialogue 的 speaker 必须是 cast id')
  })

  it('beat.id / choice.id 不能为空或重复', () => {
    const dupBeat = cloneAct(1)
    dupBeat.beats[1] = { ...dupBeat.beats[1], id: dupBeat.beats[0].id }
    expect(issuesOf(validateAct(dupBeat, seed.story.cast, 1))).toContain('id 重复')

    const dupChoice = cloneAct(1)
    dupChoice.choices[1] = { ...dupChoice.choices[1], id: dupChoice.choices[0].id }
    expect(issuesOf(validateAct(dupChoice, seed.story.cast, 1))).toContain('choices.1.id 重复')

    const emptyChoiceId = cloneAct(1)
    emptyChoiceId.choices[0] = { ...emptyChoiceId.choices[0], id: '  ' }
    expect(issuesOf(validateAct(emptyChoiceId, seed.story.cast, 1))).toContain('choices.0.id 不能为空')
  })

  it('V5：effect delta 不能为 0、必须是整数、|delta| ≤ 20', () => {
    const zero = cloneAct(1)
    zero.choices[0] = { ...zero.choices[0], effects: [{ key: 'trust', delta: 0 }] }
    expect(issuesOf(validateAct(zero, seed.story.cast, 1))).toContain('delta 不能为 0')

    const tooBig = cloneAct(1)
    tooBig.choices[0] = { ...tooBig.choices[0], effects: [{ key: 'trust', delta: 21 }] }
    expect(issuesOf(validateAct(tooBig, seed.story.cast, 1))).toContain('超出范围 [-20, 20]')

    const fraction = cloneAct(1)
    fraction.choices[0] = { ...fraction.choices[0], effects: [{ key: 'trust', delta: 8.5 }] }
    expect(issuesOf(validateAct(fraction, seed.story.cast, 1))).toContain('必须是整数')
  })

  it('V6：第 1 幕不允许门控选项', () => {
    const gated = cloneAct(1)
    gated.choices[0] = { ...gated.choices[0], requires: [{ key: 'trust', gte: 62 }] }
    const result = validateAct(gated, seed.story.cast, 1)
    expect(result.ok).toBe(false)
    expect(issuesOf(result)).toContain('第 1 幕不允许出现门控选项')
  })

  it('V6：第 2 幕必须恰好有一个 trust>=62 的门控选项，第 3 幕必须恰好有 truth>=68', () => {
    const noGate2 = cloneAct(2)
    noGate2.choices[2] = { ...noGate2.choices[2], requires: undefined }
    expect(issuesOf(validateAct(noGate2, seed.story.cast, 2))).toContain(
      '第 2 幕必须有一个 requires 为 [{"key":"trust","gte":62}] 的门控选项',
    )

    const wrongGate2 = cloneAct(2)
    wrongGate2.choices[2] = { ...wrongGate2.choices[2], requires: [{ key: 'trust', gte: 61 }] }
    expect(issuesOf(validateAct(wrongGate2, seed.story.cast, 2))).toContain('choices.2.requires 必须是')

    const truthGateInAct2 = cloneAct(2)
    truthGateInAct2.choices[2] = { ...truthGateInAct2.choices[2], requires: [{ key: 'truth', gte: 68 }] }
    expect(issuesOf(validateAct(truthGateInAct2, seed.story.cast, 2))).toContain('choices.2.requires 必须是')

    const noGate3 = cloneAct(3)
    noGate3.choices[2] = { ...noGate3.choices[2], requires: undefined }
    expect(issuesOf(validateAct(noGate3, seed.story.cast, 3))).toContain(
      '第 3 幕必须有一个 requires 为 [{"key":"truth","gte":68}] 的门控选项',
    )

    const trustGateInAct3 = cloneAct(3)
    trustGateInAct3.choices[2] = { ...trustGateInAct3.choices[2], requires: [{ key: 'trust', gte: 62 }] }
    expect(issuesOf(validateAct(trustGateInAct3, seed.story.cast, 3))).toContain('choices.2.requires 必须是')
  })

  it('门控只能是单条件；多个 requires 视为不合法', () => {
    const twoGates = cloneAct(2)
    twoGates.choices[2] = {
      ...twoGates.choices[2],
      requires: [
        { key: 'trust', gte: 62 },
        { key: 'pressure', gte: 10 },
      ],
    }
    const result = validateAct(twoGates, seed.story.cast, 2)
    expect(result.ok).toBe(false)
    expect(issuesOf(result)).toContain('choices.2.requires 必须是')
  })

  it('V7：每幕至少一个无条件选项', () => {
    const act = cloneAct(2)
    act.choices[0] = { ...act.choices[0], requires: [{ key: 'trust', gte: 62 }] }
    act.choices[1] = { ...act.choices[1], requires: [{ key: 'trust', gte: 62 }] }
    // choices[2] 仍是门控选项 → 全部被门控
    expect(issuesOf(validateAct(act, seed.story.cast, 2))).toContain('每幕至少保留一个无条件选项')
  })
})

describe('engine/validate: 结局与整剧', () => {
  it('结局的 archetype 与 id 必须匹配服务端判定的骨架', () => {
    const confess = seed.endings.find((item) => item.archetype === '坦白')!
    const breakSkeleton = seed.story.outline.endings.find((item) => item.id === 'e_break')!
    const wrongArchetype = validateEnding(confess, seed.story.cast, breakSkeleton)
    expect(wrongArchetype.ok).toBe(false)
    expect(issuesOf(wrongArchetype)).toContain('ending.archetype 必须为「崩解」')

    const wrongId = validateEnding(
      { ...confess, id: 'e_other' },
      seed.story.cast,
      { id: 'e_confess', archetype: '坦白' },
    )
    expect(wrongId.ok).toBe(false)
    expect(issuesOf(wrongId)).toContain('ending.id 必须为「e_confess」')
  })

  it('结局节拍与文案规则', () => {
    const ending = structuredClone(seed.endings[0])
    ending.quote = '   '
    expect(issuesOf(validateEnding(ending, seed.story.cast, ending))).toContain('ending.quote 不能为空')

    const badSpeaker = structuredClone(seed.endings[0])
    badSpeaker.beats[0] = { ...badSpeaker.beats[0], speaker: 'nobody' }
    expect(issuesOf(validateEnding(badSpeaker, seed.story.cast, badSpeaker))).toContain(
      'ending.beats.0.speaker 必须是 cast id 或 null（收到 nobody）',
    )

    const dupBeat = structuredClone(seed.endings[0])
    dupBeat.beats[1] = { ...dupBeat.beats[1], id: dupBeat.beats[0].id }
    expect(issuesOf(validateEnding(dupBeat, seed.story.cast, dupBeat))).toContain('ending.beats.1.id 重复')
  })

  it('validateStory 检查各幕顺序与结局 id 是否来自 outline', () => {
    const story: Story = { ...seed.story, ending: seed.endings[0] }
    expect(validateStory(story)).toEqual({ ok: true })

    const wrongOrder: Story = { ...story, acts: [story.acts[1], story.acts[0], story.acts[2]] }
    const orderResult = validateStory(wrongOrder)
    expect(orderResult.ok).toBe(false)
    expect(issuesOf(orderResult)).toContain('acts.0.index 应为 1')

    const unknownEnding: Story = { ...story, ending: { ...seed.endings[0], id: 'e_unknown' } }
    const endingResult = validateStory(unknownEnding)
    expect(endingResult.ok).toBe(false)
    expect(issuesOf(endingResult)).toContain('ending.id 必须对应 outline.endings 中的骨架')

    const badEndingArchetype: Story = {
      ...story,
      ending: { ...seed.endings[0], archetype: '坦白' },
    }
    // archetype 与 seed.endings[0].id (e_break) 的骨架不一致
    expect(validateStory(badEndingArchetype).ok).toBe(false)
  })

  it('checkOutlineEndings 与 checkCastUnique 报告重复项', () => {
    const outline: Outline = structuredClone(seed.story.outline)
    outline.endings[outline.endings.length - 1].rule = [{ key: 'trust', gte: 99 }]
    expect(checkOutlineEndings(outline).join(' ')).toContain('兜底')

    const dupArchetype: Outline = structuredClone(seed.story.outline)
    dupArchetype.endings[3] = { ...dupArchetype.endings[3], archetype: dupArchetype.endings[0].archetype }
    expect(checkOutlineEndings(dupArchetype).join(' ')).toContain('archetype 不能重复')

    const cast = seed.story.cast.map((member) => ({ ...member }))
    cast[2] = { ...cast[2], name: cast[0].name }
    expect(checkCastUnique(cast).join(' ')).toContain('name 重复')

    const sameColor = seed.story.cast.map((member) => ({ ...member }))
    sameColor[2] = { ...sameColor[2], color: sameColor[0].color.toUpperCase() }
    expect(checkCastUnique(sameColor).join(' ')).toContain('color 重复')
  })
})
