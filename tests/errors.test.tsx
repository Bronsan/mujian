import { afterEach, describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import type { ReactElement } from 'react'
import { ErrorBoundary, ErrorScreen } from '@/components/ErrorBoundary'
import { ErrorSheet } from '@/components/ErrorSheet'
import { RehearsalView } from '@/components/rehearsal/RehearsalView'
import { InterludeView } from '@/components/InterludeView'
import { useStoryStore } from '@/store/useStoryStore'
import type { StoryStore } from '@/store/useStoryStore'
import { COPY } from '@/lib/copy'

function snapshot(): void {
  Object.assign(useStoryStore.getInitialState(), useStoryStore.getState())
}

function arrange(patch: Partial<StoryStore>): void {
  useStoryStore.setState(patch)
  snapshot()
}

afterEach(() => {
  useStoryStore.getState().reset()
  snapshot()
})

const noop = (): void => undefined

describe('ErrorScreen', () => {
  it('默认标题「舞台出了点状况」，带重试与回首页', () => {
    const html = renderToStaticMarkup(
      <ErrorScreen message="渲染炸了" onRetry={noop} onHome={noop} />,
    )
    expect(html).toContain('role="alert"')
    expect(html).toContain(COPY.errors.boundaryTitle)
    expect(html).toContain('渲染炸了')
    expect(html).toContain('error-screen__retry')
    expect(html).toContain(COPY.errors.retry)
    expect(html).toContain('error-screen__home')
    expect(html).toContain(COPY.errors.home)
  })

  it('支持自定义标题与按钮文案；不传回首页时不渲染 home 按钮', () => {
    const html = renderToStaticMarkup(
      <ErrorScreen title="自定义故障" message="详情" homeLabel="关闭" />,
    )
    expect(html).toContain('自定义故障')
    expect(html).not.toContain('error-screen__retry')
    expect(html).not.toContain('error-screen__home')
  })
})

describe('ErrorSheet', () => {
  it('展示标题、错误信息、详情、错误码、卡住的阶段、提示与出口按钮', () => {
    const html = renderToStaticMarkup(
      <ErrorSheet
        kicker="第二幕"
        title={COPY.interlude.failed}
        error={{ code: 'LLM_TIMEOUT', message: '模型响应超时', detail: ['原因甲', '原因乙'] }}
        where="卡在「选角」"
        hint={COPY.errors.interludeHint}
        retryLabel={COPY.interlude.retry}
        onRetry={noop}
        seedLabel={COPY.interlude.useSeed}
        onUseSeed={noop}
        extra={<button type="button">取消</button>}
      />,
    )
    expect(html).toContain('role="alert"')
    expect(html).toContain('第二幕')
    expect(html).toContain(COPY.interlude.failed)
    expect(html).toContain('模型响应超时')
    expect(html).toContain('原因甲')
    expect(html).toContain('原因乙')
    expect(html).toContain(`${COPY.errors.codeLabel} · LLM_TIMEOUT`)
    expect(html).toContain('卡在「选角」')
    expect(html).toContain(COPY.errors.interludeHint)
    expect(html).toContain(COPY.interlude.retry)
    expect(html).toContain(COPY.interlude.useSeed)
    expect(html).toContain('取消')
  })

  it('没有错误对象时显示兜底文案，不显示错误码', () => {
    const html = renderToStaticMarkup(
      <ErrorSheet
        title="卡住了"
        error={null}
        retryLabel="重试"
        onRetry={noop}
        seedLabel="用预置剧目继续"
        onUseSeed={noop}
      />,
    )
    expect(html).toContain(COPY.errors.unknown)
    expect(html).not.toContain('error-sheet__code')
    expect(html).not.toContain('error-sheet__where')
    expect(html).not.toContain('error-sheet__hint')
  })
})

describe('ErrorBoundary', () => {
  it('无错误时渲染子节点', () => {
    const boundary = new ErrorBoundary({ children: <p>正常内容</p> })
    const html = renderToStaticMarkup(boundary.render() as ReactElement)
    expect(html).toContain('正常内容')
    expect(html).not.toContain('role="alert"')
  })

  it('捕获错误后显示「舞台出了点状况」、错误信息、重试与回首页', () => {
    const boundary = new ErrorBoundary({ children: <p>正常内容</p>, onHome: noop })
    boundary.state = ErrorBoundary.getDerivedStateFromError(new Error('组件树崩了'))
    const html = renderToStaticMarkup(boundary.render() as ReactElement)
    expect(html).toContain('role="alert"')
    expect(html).toContain(COPY.errors.boundaryTitle)
    expect(html).toContain('组件树崩了')
    expect(html).toContain(COPY.errors.retry)
    expect(html).toContain(COPY.errors.home)
    expect(html).not.toContain('正常内容')
  })

  it('空错误信息用兜底文案；导演视图兜底页可自定义标题与按钮', () => {
    const boundary = new ErrorBoundary({
      children: null,
      title: COPY.errors.directorBoundaryTitle,
      onHome: noop,
      homeLabel: COPY.director.close,
    })
    boundary.state = ErrorBoundary.getDerivedStateFromError(new Error(''))
    const html = renderToStaticMarkup(boundary.render() as ReactElement)
    expect(html).toContain(COPY.errors.directorBoundaryTitle)
    expect(html).toContain(COPY.errors.unknown)
    expect(html).toContain(COPY.director.close)
  })

  it('未提供 onHome 时只有重试按钮', () => {
    const boundary = new ErrorBoundary({ children: null })
    boundary.state = ErrorBoundary.getDerivedStateFromError(new Error('x'))
    const html = renderToStaticMarkup(boundary.render() as ReactElement)
    expect(html).toContain(COPY.errors.retry)
    expect(html).not.toContain('error-screen__home')
  })
})

describe('失败态视图（ErrorSheet 接线）', () => {
  it('排练失败：卡住了、错误码、出口提示与「导演」入口都在', () => {
    arrange({
      phase: 'rehearsal',
      premise: '末班校车抛锚。',
      tone: '温暖',
      rehearsal: {
        status: 'error',
        stage: 'cast',
        brief: null,
        cast: null,
        outline: null,
        error: { code: 'NETWORK', message: '无法连接服务，请检查网络' },
      },
    })
    const html = renderToStaticMarkup(<RehearsalView />)
    expect(html).toContain('role="alert"')
    expect(html).toContain(COPY.rehearsal.stuck)
    expect(html).toContain('无法连接服务，请检查网络')
    expect(html).toContain(`${COPY.errors.codeLabel} · NETWORK`)
    expect(html).toContain('卡在「选角」')
    expect(html).toContain(COPY.errors.rehearsalHint)
    expect(html).toContain(COPY.rehearsal.retry)
    expect(html).toContain(COPY.rehearsal.useSeed)
    expect(html).toContain(COPY.director.openAria)
  })

  it('幕间失败：这一幕没写出来、错误码、出口提示与「导演」入口都在', () => {
    arrange({
      phase: 'interlude',
      actIndex: 3,
      interlude: {
        status: 'error',
        error: { code: 'LLM_TIMEOUT', message: '模型响应超时' },
        draft: '',
      },
    })
    const html = renderToStaticMarkup(<InterludeView />)
    expect(html).toContain('role="alert"')
    expect(html).toContain(COPY.interlude.failed)
    expect(html).toContain('模型响应超时')
    expect(html).toContain(`${COPY.errors.codeLabel} · LLM_TIMEOUT`)
    expect(html).toContain(COPY.errors.interludeHint)
    expect(html).toContain(COPY.interlude.retry)
    expect(html).toContain(COPY.interlude.useSeed)
    expect(html).toContain('第三幕')
    expect(html).toContain(COPY.director.openAria)
  })
})
