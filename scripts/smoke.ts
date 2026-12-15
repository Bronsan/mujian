import { resolveEnding } from '../src/engine/endings'
import type { Act, Brief, Cast, Ending, EndingSkeleton, Outline, StateMap } from '@shared/schema'

/**
 * 部署冒烟检查（D9）：对一个已启动的实例做只读健康检查。
 * 默认不调用上游模型；加 --llm 会按真实顺序把五个故事端点各跑一次（消耗模型额度）。
 *
 * 用法：pnpm smoke [baseUrl] [--llm]
 */

const USAGE = `用法：pnpm smoke [baseUrl] [--llm]

  baseUrl   服务地址（默认 http://127.0.0.1:8787，也可用环境变量 SMOKE_BASE_URL）
  --llm     额外按顺序调用五个故事端点（brief → cast → outline → act → ending），会消耗模型额度
  -h, --help`

const PREMISE = '保研公示前夜，我的申请表被撕碎了，而深夜的天台传来琴声。'

interface SseEvent {
  event: string
  data: string
}

interface DonePayload {
  data: unknown
  meta: { ms?: number; attempts?: number; model?: string; promptVersion?: string }
}

function parseSse(text: string): SseEvent[] {
  const events: SseEvent[] = []
  for (const block of text.replace(/\r\n/g, '\n').split('\n\n')) {
    let event = 'message'
    const dataLines: string[] = []
    for (const line of block.split('\n')) {
      if (line === '' || line.startsWith(':')) continue
      const colon = line.indexOf(':')
      const field = colon === -1 ? line : line.slice(0, colon)
      let value = colon === -1 ? '' : line.slice(colon + 1)
      if (value.startsWith(' ')) value = value.slice(1)
      if (field === 'event') event = value
      else if (field === 'data') dataLines.push(value)
    }
    if (dataLines.length > 0) events.push({ event, data: dataLines.join('\n') })
  }
  return events
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

async function postStage<T>(base: string, stage: string, body: unknown): Promise<{ data: T; meta: DonePayload['meta'] }> {
  const res = await fetch(`${base}/api/story/${stage}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (res.status !== 200) {
    throw new Error(`POST /api/story/${stage} → ${res.status} ${(await res.text()).slice(0, 200)}`)
  }
  const events = parseSse(await res.text())
  const errorEvent = events.find((event) => event.event === 'error')
  assert(!errorEvent, `POST /api/story/${stage} 返回 error 事件：${errorEvent?.data.slice(0, 200)}`)
  const done = events.filter((event) => event.event === 'done').at(-1)
  assert(done, `POST /api/story/${stage} 未收到 done 事件`)
  const payload = JSON.parse(done.data) as DonePayload
  return { data: payload.data as T, meta: payload.meta }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2)
  if (args.includes('-h') || args.includes('--help')) {
    console.log(USAGE)
    return
  }
  const withLlm = args.includes('--llm')
  const positional = args.filter((arg) => !arg.startsWith('--'))
  const base = (positional[0] ?? process.env.SMOKE_BASE_URL ?? 'http://127.0.0.1:8787').replace(/\/+$/, '')
  let failures = 0

  const check = async (name: string, fn: () => Promise<string | void>): Promise<void> => {
    try {
      const detail = await fn()
      console.log(`[smoke] ✓ ${name}${detail ? ` — ${detail}` : ''}`)
    } catch (error) {
      failures += 1
      console.error(`[smoke] ✗ ${name} — ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  console.log(`[smoke] 目标：${base}${withLlm ? '（含 --llm：会调用模型服务并消耗额度）' : ''}`)

  await check('GET /api/health 返回 ok 与安全响应头', async () => {
    const res = await fetch(`${base}/api/health`)
    assert(res.status === 200, `status ${res.status}`)
    const json = (await res.json()) as { ok?: unknown; promptVersion?: unknown }
    assert(json.ok === true, `ok=${String(json.ok)}`)
    assert(typeof json.promptVersion === 'string' && json.promptVersion.length > 0, '缺少 promptVersion')
    assert(res.headers.get('x-content-type-options') === 'nosniff', '缺少 X-Content-Type-Options')
    assert(res.headers.get('referrer-policy') === 'no-referrer', '缺少 Referrer-Policy')
    const hsts = res.headers.get('strict-transport-security')
    return `ok=true promptVersion=${json.promptVersion}${hsts ? ` hsts=${hsts}` : ''}`
  })

  await check('GET /api/config 返回契约字段且不泄露密钥', async () => {
    const res = await fetch(`${base}/api/config`)
    assert(res.status === 200, `status ${res.status}`)
    const text = await res.text()
    const json = JSON.parse(text) as Record<string, unknown>
    assert(typeof json.model === 'string', '缺少 model')
    assert(typeof json.demoMode === 'boolean', '缺少 demoMode')
    assert(typeof json.hasServerKey === 'boolean', '缺少 hasServerKey')
    assert(typeof json.promptVersion === 'string', '缺少 promptVersion')
    assert(!/api[_-]?key|llm_api_key|x-llm-key|base_?url/i.test(text), '响应疑似包含密钥或上游地址')
    return `model=${String(json.model)} demoMode=${String(json.demoMode)} hasServerKey=${String(json.hasServerKey)}`
  })

  let html = ''
  let assetUrls: string[] = []
  await check('GET / 返回前端页面并引用构建资源', async () => {
    const res = await fetch(`${base}/`)
    assert(res.status === 200, `status ${res.status}`)
    const type = res.headers.get('content-type') ?? ''
    assert(type.includes('text/html'), `content-type=${type}`)
    html = await res.text()
    assert(html.includes('id="root"'), '缺少 #root 挂载点')
    assetUrls = [...new Set([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1]))]
    assert(assetUrls.length > 0, '页面未引用 /assets/ 资源')
    return `html ${html.length} B，引用资源 ${assetUrls.length} 个`
  })

  await check('GET 静态资源可访问', async () => {
    const url = assetUrls.find((item) => item.endsWith('.js')) ?? assetUrls[0]
    assert(url, '没有可检查的静态资源')
    const res = await fetch(`${base}${url}`)
    assert(res.status === 200, `${url} status ${res.status}`)
    const body = await res.arrayBuffer()
    assert(body.byteLength > 0, `${url} 内容为空`)
    return `${url} ${body.byteLength} B ${res.headers.get('content-type') ?? ''}`.trim()
  })

  await check('非 /api 路由回退到前端页面（SPA fallback）', async () => {
    const res = await fetch(`${base}/director?from=smoke`)
    assert(res.status === 200, `status ${res.status}`)
    const text = await res.text()
    assert(text.includes('id="root"'), '未回退到 index.html')
    return `/director → index.html`
  })

  await check('GET /api/unknown 返回 404 JSON', async () => {
    const res = await fetch(`${base}/api/does-not-exist`)
    assert(res.status === 404, `status ${res.status}`)
    const json = (await res.json()) as { code?: unknown }
    assert(json.code === 'NOT_FOUND', `code=${String(json.code)}`)
    return 'code=NOT_FOUND'
  })

  await check('五个故事端点对空请求体返回 400（不触达上游）', async () => {
    for (const stage of ['brief', 'cast', 'outline', 'act', 'ending']) {
      const res = await fetch(`${base}/api/story/${stage}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      })
      assert(res.status === 400, `/api/story/${stage} status ${res.status}`)
      const json = (await res.json()) as { code?: unknown }
      assert(json.code === 'BAD_REQUEST', `/api/story/${stage} code=${String(json.code)}`)
    }
    return 'brief / cast / outline / act / ending → 400 BAD_REQUEST'
  })

  if (withLlm) {
    let brief: Brief | null = null
    let cast: Cast | null = null
    let outline: Outline | null = null
    await check('POST /api/story/brief（--llm）', async () => {
      const result = await postStage<Brief>(base, 'brief', { premise: PREMISE, tone: '克制' })
      assert(result.data && typeof result.data.title === 'string', 'brief 结果缺少 title')
      brief = result.data
      return `《${result.data.title}》 ms=${result.meta.ms ?? '?'} attempts=${result.meta.attempts ?? '?'}`
    })
    await check('POST /api/story/cast（--llm）', async () => {
      assert(brief, 'brief 未成功，跳过')
      const result = await postStage<Cast>(base, 'cast', { brief })
      assert(Array.isArray(result.data) && result.data.length > 0, 'cast 结果为空')
      cast = result.data
      return `${result.data.length} 个角色 ms=${result.meta.ms ?? '?'}`
    })
    await check('POST /api/story/outline（--llm）', async () => {
      assert(brief && cast, 'brief / cast 未成功，跳过')
      const result = await postStage<Outline>(base, 'outline', { brief, cast })
      assert(Array.isArray(result.data?.acts) && result.data.acts.length > 0, 'outline.acts 为空')
      outline = result.data
      return `${result.data.acts.length} 幕 ${result.data.endings.length} 个结局骨架 ms=${result.meta.ms ?? '?'}`
    })
    await check('POST /api/story/act（--llm）', async () => {
      assert(brief && cast && outline, 'outline 未成功，跳过')
      const state: StateMap = { trust: 50, pressure: 50, truth: 50 }
      const result = await postStage<Act>(base, 'act', {
        brief,
        cast,
        outline,
        index: 1,
        state,
        path: [],
        previousSummary: '',
      })
      assert(Array.isArray(result.data?.beats) && result.data.beats.length > 0, 'act.beats 为空')
      return `第 1 幕《${result.data.title}》 节拍 ${result.data.beats.length} 个 ms=${result.meta.ms ?? '?'}`
    })
    await check('POST /api/story/ending（--llm）', async () => {
      assert(brief && cast && outline, 'outline 未成功，跳过')
      const state: StateMap = { trust: 50, pressure: 50, truth: 50 }
      const skeleton = resolveEnding(state, outline.endings as readonly EndingSkeleton[])
      const result = await postStage<Ending>(base, 'ending', {
        brief,
        cast,
        outline,
        state,
        path: [],
        archetype: skeleton.archetype,
        endingId: skeleton.id,
      })
      assert(Array.isArray(result.data?.beats) && result.data.beats.length > 0, 'ending.beats 为空')
      return `《${result.data.title}》（${result.data.archetype}） ms=${result.meta.ms ?? '?'}`
    })
  } else {
    console.log('[smoke] 跳过五个故事端点的真实生成（加 --llm 可跑完整五阶段，会消耗模型额度）')
  }

  if (failures > 0) {
    console.error(`[smoke] 未通过：${failures} 项失败`)
    process.exitCode = 1
    return
  }
  console.log('[smoke] 全部通过')
}

main().catch((error) => {
  console.error(`[smoke] 运行失败：${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
})
