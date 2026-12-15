import { buildStagePrompt, PROMPT_VERSION, type StageInputs, type StoryStage } from './prompts'
import { validateStage, type StageOutputs } from './validate'
import { buildRepairMessages } from './repair'
import { StageError, type ChatMessage, type LlmBackend } from './types'

export interface GenerateOptions<S extends StoryStage> {
  stage: S
  input: StageInputs[S]
  backend: LlmBackend
  model: string
  signal?: AbortSignal
  onDelta?: (text: string) => void
  now?: () => number
}

export interface GenerateResult<T> {
  data: T
  meta: {
    ms: number
    attempts: number
    model: string
    promptVersion: string
  }
}

/**
 * 单阶段生成：正常请求 → 解析 + schema + 业务校验；
 * 失败时带错误信息修复一次（温度 0.4）；仍失败则抛 StageError（fallback: true）。
 */
export async function generateStage<S extends StoryStage>(
  options: GenerateOptions<S>,
): Promise<GenerateResult<StageOutputs[S]>> {
  const { stage, input, backend, model, signal, onDelta } = options
  const now = options.now ?? Date.now
  const started = now()
  const prompt = buildStagePrompt(stage, input)
  const baseMessages: ChatMessage[] = [
    { role: 'system', content: prompt.system },
    { role: 'user', content: prompt.user },
  ]

  const runOnce = async (messages: ChatMessage[], temperature: number) => {
    const tracker: { finishReason: string | null } = { finishReason: null }
    const raw = await backend.streamChat({
      model,
      messages,
      temperature,
      maxTokens: prompt.maxTokens,
      timeoutMs: prompt.timeoutMs,
      jsonMode: prompt.jsonMode,
      signal,
      onDelta,
      onFinish: (reason) => {
        tracker.finishReason = reason
      },
    })
    return { raw, finishReason: tracker.finishReason }
  }

  const truncated = (finishReason: string | null) => finishReason === 'length'

  const first = await runOnce(baseMessages, prompt.temperature)
  let checked = validateStage(stage, first.raw, input)
  let attempts = 1

  if (!checked.ok) {
    const issues = [...checked.issues]
    if (truncated(first.finishReason)) {
      issues.unshift('输出因达到 max_tokens 上限被截断：请大幅精简每个字段的措辞，确保完整闭合所有括号和引号')
    }
    const repairMessages = buildRepairMessages(baseMessages, first.raw, issues)
    const second = await runOnce(repairMessages, 0.4)
    attempts = 2
    checked = validateStage(stage, second.raw, input)
    if (!checked.ok) {
      const detail = [...checked.issues]
      if (truncated(second.finishReason)) detail.unshift('输出因达到 max_tokens 上限被截断')
      throw new StageError(checked.code, checked.code === 'BAD_JSON' ? '模型输出无法解析为 JSON' : '模型输出不符合结构', {
        detail,
        fallback: true,
      })
    }
  }

  return {
    data: checked.data as StageOutputs[S],
    meta: {
      ms: Math.max(0, now() - started),
      attempts,
      model,
      promptVersion: PROMPT_VERSION,
    },
  }
}
