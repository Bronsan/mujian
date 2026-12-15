import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { serve } from '@hono/node-server'
import { TONES, type Tone } from '../shared/constants'
import { createApp } from '../server/app'
import { loadEnvFile, readEnv } from '../server/lib/env'
import { ApiError } from '../src/net/client'
import { generateStory, pickFirst, pickLast } from '../src/net/pipeline'

const USAGE = `用法：pnpm m1 [选项] "<前提>"

选项：
  --premise <文本>   故事前提（1–120 字）；也可直接写成位置参数
  --tone <基调>      克制 | 温暖 | 悬疑（默认：克制）
  --pick <策略>      first | last（默认：first；last 会选中门控选项）
  --out <文件>       额外把生成的故事 JSON 写入文件
  -h, --help         显示帮助`

interface CliOptions {
  premise: string
  tone: Tone
  pick: 'first' | 'last'
  out?: string
}

type ParsedArgs =
  | { kind: 'help' }
  | { kind: 'error'; message: string }
  | { kind: 'ok'; options: CliOptions }

function parseArgs(argv: string[]): ParsedArgs {
  let premise: string | undefined
  let tone = '克制'
  let pick = 'first'
  let out: string | undefined
  const positional: string[] = []

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '-h' || arg === '--help') return { kind: 'help' }

    const eq = arg.indexOf('=')
    const flag = eq === -1 ? arg : arg.slice(0, eq)
    if (flag === '--premise' || flag === '--tone' || flag === '--pick' || flag === '--out') {
      let value: string | undefined
      if (eq !== -1) {
        value = arg.slice(eq + 1)
      } else {
        value = argv[i + 1]
        if (value !== undefined && !value.startsWith('--')) i += 1
        else value = undefined
      }
      if (value === undefined || value.trim() === '') return { kind: 'error', message: `${flag} 需要一个值` }
      if (flag === '--premise') premise = value
      else if (flag === '--tone') tone = value.trim()
      else if (flag === '--pick') pick = value.trim()
      else out = value
      continue
    }
    if (arg.startsWith('-')) return { kind: 'error', message: `未知选项：${arg}` }
    positional.push(arg)
  }

  if (premise === undefined && positional.length > 0) premise = positional.join(' ')
  const trimmed = (premise ?? '').trim()
  if (!trimmed) return { kind: 'error', message: '缺少故事前提' }
  if (trimmed.length > 120) return { kind: 'error', message: '前提不能超过 120 字' }
  if (!(TONES as readonly string[]).includes(tone)) {
    return { kind: 'error', message: `tone 必须是 ${TONES.join(' / ')}` }
  }
  if (pick !== 'first' && pick !== 'last') return { kind: 'error', message: 'pick 必须是 first 或 last' }

  return {
    kind: 'ok',
    options: { premise: trimmed, tone: tone as Tone, pick, ...(out !== undefined ? { out } : {}) },
  }
}

const STAGE_LABELS: Record<string, string> = {
  brief: '读本',
  cast: '选角',
  outline: '分幕',
  act: '写幕',
  ending: '结局',
}

async function main(): Promise<number> {
  const parsed = parseArgs(process.argv.slice(2))
  if (parsed.kind === 'help') {
    console.log(USAGE)
    return 0
  }
  if (parsed.kind === 'error') {
    console.error(`[m1] ${parsed.message}\n\n${USAGE}`)
    return 1
  }
  const options = parsed.options

  loadEnvFile()
  const env = readEnv()
  if (!env.llmApiKey) {
    console.error('[m1] 未找到 LLM_API_KEY：请先在 .env 或环境变量中配置')
    return 1
  }

  const app = createApp({
    env,
    serveStatic: false,
    log: (line) => console.log(`  [api] ${line}`),
  })

  let server: ReturnType<typeof serve> | undefined
  const port = await new Promise<number>((resolvePort) => {
    server = serve({ fetch: app.fetch, port: 0, hostname: '127.0.0.1' }, (info) => resolvePort(info.port))
  })
  const closeServer = async () => {
    const instance = server as unknown as
      | { closeAllConnections?: () => void; close: (callback: () => void) => void }
      | undefined
    if (!instance) return
    instance.closeAllConnections?.()
    await new Promise<void>((done) => instance.close(() => done()))
  }

  console.log(`[m1] 前提：${options.premise}`)
  console.log(`[m1] 基调：${options.tone} · 选选项策略：${options.pick} · 模型：${env.llmModel}`)
  console.log('[m1] 开始生成（brief → cast → outline → act1 → act2 → act3 → ending）…')

  try {
    const result = await generateStory({
      premise: options.premise,
      tone: options.tone,
      pick: options.pick === 'last' ? pickLast : pickFirst,
      baseUrl: `http://127.0.0.1:${port}`,
      onMeta: (meta) => {
        const label = meta.stage === 'act' ? `写第 ${meta.actIndex} 幕` : (STAGE_LABELS[meta.stage] ?? meta.stage)
        console.log(`  · ${label}：${meta.ms}ms（尝试 ${meta.attempts} 次）`)
      },
    })
    const { story, finalState, skeleton } = result

    console.log('')
    console.log(`《${story.brief.title}》 ${story.brief.logline}`)
    console.log(`类型：${story.brief.genre} · 基调：${story.brief.tone}`)
    console.log(`角色：${story.cast.map((member) => `${member.name}（${member.role}）`).join('、')}`)
    for (const act of story.acts) {
      console.log(`第 ${act.index} 幕《${act.title}》 ${act.beats.length} 拍 / ${act.choices.length} 选项 — ${act.goal}`)
      const step = result.path.find((item) => item.actIndex === act.index)
      if (step) {
        const state = step.stateAfter
        console.log(
          `  选择：${step.choiceId}「${step.text}」 → 信任 ${state.trust} / 压力 ${state.pressure} / 真相 ${state.truth}`,
        )
      }
    }
    if (story.ending) {
      console.log(`结局［${story.ending.archetype}］《${story.ending.title}》：${story.ending.quote}`)
    }
    console.log(`判定骨架：${skeleton.id}（${skeleton.archetype}）`)
    console.log(
      `终值：信任 ${finalState.trust} / 压力 ${finalState.pressure} / 真相 ${finalState.truth} · 整剧校验：通过 · 总耗时 ${(
        result.totalMs / 1000
      ).toFixed(1)}s`,
    )

    if (options.out) {
      const outPath = resolve(process.cwd(), options.out)
      writeFileSync(outPath, `${JSON.stringify(story, null, 2)}\n`, 'utf8')
      console.log(`已写入：${outPath}`)
    }
    return 0
  } catch (error) {
    if (error instanceof ApiError) {
      const detail = error.detail.length > 0 ? `（${error.detail.join('；')}）` : ''
      console.error(`[m1] 生成失败：${error.code} ${error.message}${detail}`)
    } else {
      console.error(`[m1] 生成失败：${error instanceof Error ? error.message : String(error)}`)
    }
    return 1
  } finally {
    await closeServer()
  }
}

main()
  .then((code) => {
    process.exitCode = code
  })
  .catch((error: unknown) => {
    console.error(`[m1] 未预期错误：${error instanceof Error ? error.message : String(error)}`)
    process.exitCode = 1
  })
