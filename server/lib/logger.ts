export type LogFn = (line: string) => void

/** 服务端日志：只记阶段、耗时、尝试次数、错误码，不记故事正文与 Key。 */
export function createLogger(write: (line: string) => void = (line) => console.log(line)): LogFn {
  return (line) => write(`[mujian] ${line}`)
}
