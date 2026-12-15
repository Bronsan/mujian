import { Ending, SceneSpec } from '@shared/schema'
import type { Act, Archetype, EndingSkeleton } from '@shared/schema'

export interface FallbackEndingCopy {
  title: string
  quote: string
  beats: readonly [string, string, string]
}

/** 结局请求失败时的内置结局模板（保留当前故事与状态，只替换结局文本）。 */
export const FALLBACK_ENDING_COPY: Record<Archetype, FallbackEndingCopy> = {
  坦白: {
    title: '把话说出口',
    beats: [
      '你终于把那句话说了出来。声音不大，却让房间里所有的声音都停了一拍。',
      '对方没有立刻回答，只是伸出手，把你递过去的东西接住了。',
      '雨还在下。可你第一次觉得，天亮不是一件需要等的事。',
    ],
    quote: '说出口的那一秒，戏才真正开始。',
  },
  余温: {
    title: '余温',
    beats: [
      '事情没有变好，也没有变得更坏。',
      '你们谁都没有再提那个晚上，只是各自把灯留着。',
      '有些话没有说出口，但桌上的茶，还是有人续了第二杯。',
    ],
    quote: '灯还亮着，就还不算散场。',
  },
  崩解: {
    title: '雨停之前',
    beats: [
      '你听见心里有什么东西轻轻响了一声，像一根绷得太久的弦。',
      '周围的声音退得很远，你只记得自己还站在原地。',
      '雨停之前，先有人把伞举到了你头顶。',
    ],
    quote: '雨停之前，先有人把伞举到了你头顶。',
  },
  未寄出的信: {
    title: '未寄出的信',
    beats: [
      '那封信最后还是留在了抽屉里。',
      '你把它压在一本不会再翻开的书下，像压住一句没来得及说的话。',
      '有些真相不必被谁听见，它只要被你自己承认过一次。',
    ],
    quote: '没寄出的信，也有它抵达的方式。',
  },
}

const DEFAULT_SCENE: SceneSpec = SceneSpec.parse({
  palette: 'noir',
  location: 'rooftop',
  time: 'night',
  props: ['moon'],
  mood: 'calm',
  focus: '舞台只剩一束光',
})

/**
 * 纯函数：按命中的结局骨架生成内置结局。
 * id 必须等于骨架 id（整剧校验要求），场景优先复用第一幕。
 */
export function buildFallbackEnding(skeleton: EndingSkeleton, story: { acts: readonly Act[] }): Ending {
  const copy = FALLBACK_ENDING_COPY[skeleton.archetype]
  const firstAct = story.acts[0]
  const title = skeleton.title.trim() ? skeleton.title : copy.title
  return Ending.parse({
    id: skeleton.id,
    title,
    archetype: skeleton.archetype,
    scene: firstAct ? { ...firstAct.scene } : DEFAULT_SCENE,
    beats: copy.beats.map((text, index) => ({
      id: `${skeleton.id}-fallback-${index + 1}`,
      speaker: null,
      kind: 'narration',
      text,
    })),
    quote: copy.quote,
  })
}
