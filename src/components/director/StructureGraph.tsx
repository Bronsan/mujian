import { INITIAL_STATE, STATE_LABELS } from '@shared/constants'
import type { Act, Choice, Outline, PathEntry, StateMap } from '@shared/schema'
import { meetsGates } from '@/engine/state'
import { simulatePaths } from '@/engine/graph'
import { ACT_CN, COPY } from '@/lib/copy'

export type ActColumnStatus = 'done' | 'current' | 'writing' | 'pending'

interface StructureGraphProps {
  outline: Outline
  /** 已经写出来的幕（可能只有第一幕，或三幕齐全） */
  acts: readonly Act[]
  state: StateMap
  path: readonly PathEntry[]
  /** 当前幕：舞台为正在演的一幕，幕间为正在写的一幕；其余为 null */
  currentAct: 1 | 2 | 3 | null
  /** 当前幕的语义：playing（正在演）/ writing（正在写） */
  currentMode: 'playing' | 'writing' | null
}

/** 第 index 幕开始时的状态：第一幕是初始值；已经走过的幕取路径里的终值；还没到的幕用当前状态。 */
function stateAtAct(index: 1 | 2 | 3, state: StateMap, path: readonly PathEntry[]): StateMap {
  if (index === 1) return INITIAL_STATE
  if (path.length >= index - 1) return path[index - 2].stateAfter
  return state
}

function statusLabel(status: ActColumnStatus): string {
  if (status === 'current') return COPY.director.actCurrent
  if (status === 'writing') return COPY.director.actWriting
  if (status === 'pending') return COPY.director.actPending
  return COPY.director.actDone
}

function statusFor(index: 1 | 2 | 3, hasAct: boolean, currentAct: 1 | 2 | 3 | null, currentMode: 'playing' | 'writing' | null): ActColumnStatus {
  if (currentAct === index) return currentMode === 'writing' ? 'writing' : 'current'
  return hasAct ? 'done' : 'pending'
}

function effectText(choice: Choice): string {
  return choice.effects
    .map((effect) => `${STATE_LABELS[effect.key]} ${effect.delta > 0 ? '+' : ''}${effect.delta}`)
    .join(' · ')
}

function ChoiceRow({
  choice,
  actIndex,
  state,
  path,
}: {
  choice: Choice
  actIndex: 1 | 2 | 3
  state: StateMap
  path: readonly PathEntry[]
}) {
  const gates = choice.requires ?? []
  const gated = gates.length > 0
  const open = meetsGates(state, gates)
  const chosen = path.some((entry) => entry.actIndex === actIndex && entry.choiceId === choice.id)
  const classes = ['director-choice', gated ? (open ? 'director-choice--open' : 'director-choice--locked') : '', chosen ? 'director-choice--chosen' : '']
    .filter(Boolean)
    .join(' ')

  return (
    <li className={classes} data-chosen={chosen || undefined} data-gate={gated ? (open ? 'open' : 'locked') : undefined}>
      <div className="director-choice__row">
        <span className="director-choice__text">{choice.text}</span>
        {chosen && <span className="director-choice__badge director-choice__badge--chosen">{COPY.director.chosen}</span>}
        {gated && (
          <span className={`director-choice__badge director-choice__badge--${open ? 'open' : 'locked'}`}>
            {open ? COPY.director.unlocked : COPY.director.locked}
          </span>
        )}
      </div>
      {gated && (
        <p className="director-choice__gate">
          {gates.map((gate) => COPY.director.gateNeed(STATE_LABELS[gate.key], gate.gte)).join(' · ')}
        </p>
      )}
      <p className="director-choice__effects">{effectText(choice)}</p>
    </li>
  )
}

/**
 * 结构图：三列（三幕），每列列出节拍数与选项；当前幕高亮；门控项标锁定 / 解锁；
 * 三幕齐全后在底部统计结局分布，不可达结局给出告警。
 */
export function StructureGraph({ outline, acts, state, path, currentAct, currentMode }: StructureGraphProps) {
  const byIndex = new Map<number, Act>()
  for (const act of acts) byIndex.set(act.index, act)
  const complete = ([1, 2, 3] as const).every((index) => byIndex.has(index))
  const simulation = complete ? simulatePaths(outline, acts) : null
  const nameOf = (id: string): string => {
    const skeleton = outline.endings.find((item) => item.id === id)
    return skeleton ? skeleton.title || skeleton.archetype : id
  }

  return (
    <div className="director-structure">
      <ol className="director-structure__acts">
        {([1, 2, 3] as const).map((index) => {
          const act = byIndex.get(index)
          const plan = outline.acts.find((item) => item.index === index)
          const status = statusFor(index, Boolean(act), currentAct, currentMode)
          const actState = stateAtAct(index, state, path)
          const classes = [
            'director-structure__act',
            status === 'current' || status === 'writing' ? 'director-structure__act--current' : '',
            status === 'pending' ? 'director-structure__act--pending' : '',
          ]
            .filter(Boolean)
            .join(' ')
          const title = act?.title ?? plan?.title ?? ''
          return (
            <li key={index} className={classes} data-status={status}>
              <div className="director-structure__act-head">
                <span className="director-structure__act-no">{COPY.stage.actNo(ACT_CN[index - 1])}</span>
                <span className="director-structure__status">{statusLabel(status)}</span>
              </div>
              <p className="director-structure__act-title">{title ? `《${title}》` : '—'}</p>
              {act ? (
                <>
                  <p className="director-structure__counts">
                    {COPY.director.beats(act.beats.length)} · {COPY.director.choices(act.choices.length)}
                  </p>
                  <ul className="director-structure__choices">
                    {act.choices.map((choice) => (
                      <ChoiceRow key={choice.id} choice={choice} actIndex={index} state={actState} path={path} />
                    ))}
                  </ul>
                </>
              ) : (
                <>
                  <p className="director-structure__todo">{COPY.director.notYet}</p>
                  {plan && (
                    <>
                      <p className="director-structure__plan">{plan.goal}</p>
                      <p className="director-structure__plan director-structure__plan--turn">{plan.turn}</p>
                    </>
                  )}
                </>
              )}
            </li>
          )
        })}
      </ol>

      <div className="director-endings">
        <p className="director-endings__title">{COPY.director.endingDistTitle}</p>
        {simulation ? (
          <>
            <ul className="director-endings__list">
              {outline.endings.map((skeleton) => {
                const count = simulation.endings[skeleton.id] ?? 0
                const label = skeleton.title || skeleton.archetype
                return (
                  <li
                    key={skeleton.id}
                    className="director-endings__item"
                    data-unreachable={count === 0 || undefined}
                    aria-label={COPY.director.endingDistItem(label, count)}
                  >
                    <span className="director-endings__name">{label}</span>
                    <span className="director-endings__count">{count}</span>
                  </li>
                )
              })}
            </ul>
            {simulation.unreachable.length > 0 && (
              <p className="director-endings__warn" role="status">
                {COPY.director.unreachable(simulation.unreachable.map(nameOf).join('、'))}
              </p>
            )}
          </>
        ) : (
          <p className="director-endings__pending">{COPY.director.endingDistPending}</p>
        )}
      </div>
    </div>
  )
}
