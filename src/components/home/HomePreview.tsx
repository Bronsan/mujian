import { useEffect, useState } from 'react'
import type { Cast, SceneSpec } from '@shared/schema'
import { STATE_KEYS } from '@shared/schema'
import { STATE_LABELS } from '@shared/constants'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { loadSeed } from '@/lib/seed'
import type { SeedId } from '@/lib/seed'
import { Scene } from '@/render/Scene'

type PreviewSeed = Extract<SeedId, 'seed-night-piano' | 'seed-zero'>

const SEEDS: Record<PreviewSeed, ReturnType<typeof loadSeed>> = {
  'seed-night-piano': loadSeed('seed-night-piano'),
  'seed-zero': loadSeed('seed-zero'),
}

const CASTS: Record<PreviewSeed, Cast> = {
  'seed-night-piano': SEEDS['seed-night-piano'].story.cast as Cast,
  'seed-zero': SEEDS['seed-zero'].story.cast as Cast,
}

const SPEAKER_NAMES: Record<PreviewSeed, Record<string, string>> = {
  'seed-night-piano': Object.fromEntries(CASTS['seed-night-piano'].map((member) => [member.id, member.name])),
  'seed-zero': Object.fromEntries(CASTS['seed-zero'].map((member) => [member.id, member.name])),
}

type StateSnapshot = Record<(typeof STATE_KEYS)[number], number>

interface PreviewAct {
  seed: PreviewSeed
  actIndex: 0 | 1 | 2
  actNo: string
  title: string
  speakerId: string
  line: string
  state: StateSnapshot
}

/** 六幕预览：两部种子（《夜半琴声》《零点协议》）的六种场景 / 调色板 / 角色组合循环演示。 */
const ACTS: readonly PreviewAct[] = [
  {
    seed: 'seed-night-piano',
    actIndex: 0,
    actNo: '第一幕',
    title: '夜半琴声',
    speakerId: 'zhouye',
    line: '别站着。坐过来，这首快弹完了。',
    state: { trust: 50, pressure: 50, truth: 50 },
  },
  {
    seed: 'seed-night-piano',
    actIndex: 1,
    actNo: '第二幕',
    title: '白天的表格',
    speakerId: 'chenwang',
    line: '原件找不到了？没关系，流程里总有补救的办法。',
    state: { trust: 62, pressure: 50, truth: 58 },
  },
  {
    seed: 'seed-night-piano',
    actIndex: 2,
    actNo: '第三幕',
    title: '公示前夜',
    speakerId: 'zhouye',
    line: '今晚这首，弹完就不弹了。你说。',
    state: { trust: 74, pressure: 50, truth: 70 },
  },
  {
    seed: 'seed-zero',
    actIndex: 0,
    actNo: '第一幕',
    title: '零点前',
    speakerId: 'luchen',
    line: '好久不见，值守工程师。别让程砚碰主控台。',
    state: { trust: 50, pressure: 50, truth: 50 },
  },
  {
    seed: 'seed-zero',
    actIndex: 1,
    actNo: '第二幕',
    title: '离线签名',
    speakerId: 'chengyan',
    line: '证据呢？一条离线日志，谁会信？',
    state: { trust: 62, pressure: 50, truth: 58 },
  },
  {
    seed: 'seed-zero',
    actIndex: 2,
    actNo: '第三幕',
    title: '零点',
    speakerId: 'luchen',
    line: '终止口令只认主控的根密钥。砸掉主控，协议才会停。',
    state: { trust: 74, pressure: 50, truth: 70 },
  },
]

/**
 * 首页舞台预览：循环六幕，逐字显示台词（Winc 式 1.06s 步进光标），
 * 场景由真实 `Scene` 组件渲染。纯装饰（aria-hidden），不影响首页表单与无障碍。
 */
export function HomePreview() {
  const [actIndex, setActIndex] = useState(0)
  const [charCount, setCharCount] = useState(0)
  const reduced = usePrefersReducedMotion()
  const act = ACTS[actIndex]

  useEffect(() => {
    if (reduced) {
      setCharCount(act.line.length)
      return
    }
    if (charCount < act.line.length) {
      const timer = window.setTimeout(() => setCharCount((count) => count + 1), charCount === 0 ? 480 : 56)
      return () => window.clearTimeout(timer)
    }
    const hold = window.setTimeout(() => {
      setActIndex((index) => (index + 1) % ACTS.length)
      setCharCount(0)
    }, 2600)
    return () => window.clearTimeout(hold)
  }, [act.line, actIndex, charCount, reduced])

  const shown = act.line.slice(0, charCount)
  const done = charCount >= act.line.length
  const scene = SEEDS[act.seed].story.acts[act.actIndex]?.scene as SceneSpec
  const cast = CASTS[act.seed]

  return (
    <div className="home__preview-pane" aria-hidden="true">
      <div className="home__pane-head home__pane-head--preview">
        <span className="home__preview-title">
          <b>{act.actNo}</b> {act.title}
        </span>
        <span className="home__preview-meta">纸剧场 · 实时 SVG</span>
      </div>

      <div className="home__stagepane-frame">
        <Scene key={actIndex} spec={scene} cast={cast} speakerId={act.speakerId} variantSeed={120 + actIndex} paused={reduced} />
        <span className="home__stagepane-chip">{act.actNo}</span>
        <div className="home__stagepane-hud">
          {STATE_KEYS.map((key) => (
            <span key={key} data-state={key}>
              <em>{STATE_LABELS[key]}</em>
              <b>{act.state[key]}</b>
            </span>
          ))}
        </div>
        <div className="home__stagepane-caption">
          <span className="home__stagepane-speaker">{SPEAKER_NAMES[act.seed][act.speakerId]}</span>
          <span className="home__stagepane-line">
            {shown}
            <i className={done ? 'home__caret home__caret--blink' : 'home__caret'} />
          </span>
        </div>
      </div>

      <div className="home__preview-foot">
        <span>点击画面或按空格推进 · 导演 D</span>
        <span className="home__preview-count">
          {String(actIndex + 1).padStart(2, '0')} / {String(ACTS.length).padStart(2, '0')} 幕
        </span>
      </div>
    </div>
  )
}
