import type { ClassroomSeedId } from './seed'

export interface ClassroomGuide {
  /** 课堂包页面使用的课例 slug（?lesson=） */
  lesson: 'yueyang' | 'mulan' | 'shizuo'
  civic: string
  /** 三幕各一个讨论问题（按幕次取用） */
  questions: readonly [string, string, string]
}

/** D23：导演视图中的课堂提示（讨论问题 + 课程思政落点），对齐 StoryLab / LexStory 的教师引导层。 */
export const CLASSROOM_GUIDE: Record<ClassroomSeedId, ClassroomGuide> = {
  'seed-yueyang': {
    lesson: 'yueyang',
    civic: '家国情怀 · 先忧后乐',
    questions: [
      '寒士的牢骚与范仲淹的叹息，分别代表怎样的“忧”？',
      '老舟子丢过一条船的经历，为什么反而让他更懂“一船人”的分量？',
      '把“先天下之忧而忧，后天下之乐而乐”题在楼上，对今天的我们意味着什么？',
    ],
  },
  'seed-mulan': {
    lesson: 'mulan',
    civic: '责任担当 · 家国',
    questions: [
      '木兰替父从军，是“孝”、是“忠”，还是两者兼有？请用原句支撑。',
      '同袍早就认出木兰却没说破，这对“身份”与“同袍情谊”意味着什么？',
      '木兰拒绝尚书郎之位，你认为她真正想要的是什么？',
    ],
  },
  'seed-shizuo': {
    lesson: 'shizuo',
    civic: '理想与表达 · 文化自信',
    questions: [
      '子路、冉有、公西华的志向各有什么侧重？孔子为何“哂”子路？',
      '孔子为什么先让每个人把话说完，再单独回应曾点？',
      '“吾与点也”赞赏的是怎样的理想？它与治国之志矛盾吗？',
    ],
  },
}

export function classroomGuideFor(storyId: string): ClassroomGuide | null {
  return CLASSROOM_GUIDE[storyId as ClassroomSeedId] ?? null
}
