import type { ChatMessage } from './types'

/** 05 §3.6 修复提示词。 */
export function buildRepairPrompt(errors: string[], rawOutput: string): string {
  const snippet = rawOutput.slice(0, 800)
  return `你上一次的输出无法解析为合法 JSON，或不符合 schema。
错误：${errors.join('；') || '未知错误'}
原始输出片段：${snippet}

请只输出修正后的 JSON，不要解释，不要 Markdown 代码块。字段、长度、枚举必须完全符合要求。`
}

/** 修复请求：保留原始对话，追加模型上次输出与修复指令。 */
export function buildRepairMessages(original: ChatMessage[], rawOutput: string, errors: string[]): ChatMessage[] {
  return [
    ...original,
    { role: 'assistant', content: rawOutput.slice(0, 1600) || '(空输出)' },
    { role: 'user', content: buildRepairPrompt(errors, rawOutput) },
  ]
}
