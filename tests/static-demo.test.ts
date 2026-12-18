import { afterEach, describe, expect, it, vi } from 'vitest'
import { COPY } from '@/lib/copy'
import { isStaticDemo } from '@/lib/static-mode'
import { useStoryStore } from '@/store/useStoryStore'

describe('静态演示站（VITE_STATIC_DEMO=1）', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    useStoryStore.getState().reset()
  })

  it('未设置构建标记时 isStaticDemo 为 false', () => {
    vi.stubEnv('VITE_STATIC_DEMO', '')
    expect(isStaticDemo()).toBe(false)
  })

  it('开演不请求模型，按前提关键词直接切到最贴近的种子并提示', async () => {
    vi.stubEnv('VITE_STATIC_DEMO', '1')
    useStoryStore.getState().reset()
    expect(isStaticDemo()).toBe(true)

    await useStoryStore.getState().start('零点前七分钟，主控室收到一条最高权限指令。', '克制')
    const state = useStoryStore.getState()
    expect(state.phase).toBe('stage')
    expect(state.story.id).toBe('seed-zero')
    expect(state.actIndex).toBe(1)
    expect(state.path).toEqual([])
    expect(state.notice).toBe(COPY.notices.staticDemo)
    expect(state.rehearsal).toBeNull()
  })

  it('D19：点击课堂实例后开演，静态演示直接进入对应课堂剧本（不是无关种子）', async () => {
    vi.stubEnv('VITE_STATIC_DEMO', '1')
    for (const [index, expectedId, title] of [
      [0, 'seed-yueyang', '岳阳楼记'],
      [1, 'seed-mulan', '木兰诗'],
      [2, 'seed-shizuo', '论语·侍坐'],
    ] as const) {
      useStoryStore.getState().reset()
      await useStoryStore.getState().start(COPY.classroomExamples[index].premise, '温暖')
      const state = useStoryStore.getState()
      expect(state.phase).toBe('stage')
      expect(state.story.id).toBe(expectedId)
      expect(state.story.brief.title).toBe(title)
      expect(state.story.acts).toHaveLength(3)
      expect(state.notice).toBe(COPY.notices.staticDemo)
    }
  })

  it('静态演示下仍可用种子设置入口切换其它剧目', () => {
    vi.stubEnv('VITE_STATIC_DEMO', '1')
    useStoryStore.getState().useSeed('seed-overtime')
    const state = useStoryStore.getState()
    expect(state.phase).toBe('stage')
    expect(state.story.id).toBe('seed-overtime')
  })
})
