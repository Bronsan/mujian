export interface SseEvent {
  event: string
  data: string
}

/**
 * 解析单个 SSE 块（块内不含空行）：
 * - 以 ':' 开头的行是注释（心跳），忽略；
 * - 多行 data: 用 '\n' 拼接；
 * - 没有 data 的块返回 null。
 */
export function parseSseBlock(block: string): SseEvent | null {
  let event = 'message'
  const dataLines: string[] = []
  for (const rawLine of block.split('\n')) {
    const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine
    if (line === '' || line.startsWith(':')) continue
    const colon = line.indexOf(':')
    const field = colon === -1 ? line : line.slice(0, colon)
    let value = colon === -1 ? '' : line.slice(colon + 1)
    if (value.startsWith(' ')) value = value.slice(1)
    if (field === 'event') event = value
    else if (field === 'data') dataLines.push(value)
  }
  if (dataLines.length === 0) return null
  return { event, data: dataLines.join('\n') }
}

export interface SseParser {
  /** 喂入任意切分的文本片段，返回本次凑齐的完整事件。 */
  push(chunk: string): SseEvent[]
  /** 流结束时调用：把缓冲区里最后一个没有空行收尾的块也解析出来。 */
  flush(): SseEvent[]
}

/**
 * 增量 SSE 解析器：按空行分帧，兼容 \r\n 与 \n；
 * 半包（跨 chunk 的一行或半行）留在缓冲区等待下一次 push。
 */
export function createSseParser(): SseParser {
  let buffer = ''

  const drain = (final: boolean): SseEvent[] => {
    // 统一换行；若 buffer 末尾是孤立的 \r，留到下一次拼接后再判断
    buffer = buffer.replace(/\r\n/g, '\n')
    const events: SseEvent[] = []
    let boundary = buffer.indexOf('\n\n')
    while (boundary !== -1) {
      const block = buffer.slice(0, boundary)
      buffer = buffer.slice(boundary + 2)
      const event = parseSseBlock(block)
      if (event) events.push(event)
      boundary = buffer.indexOf('\n\n')
    }
    if (final && buffer.trim().length > 0) {
      const event = parseSseBlock(buffer.replace(/\r\n/g, '\n'))
      if (event) events.push(event)
    }
    if (final) buffer = ''
    return events
  }

  return {
    push(chunk: string): SseEvent[] {
      if (!chunk) return []
      buffer += chunk
      return drain(false)
    },
    flush(): SseEvent[] {
      return drain(true)
    },
  }
}
