import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

export interface ServerEnv {
  llmBaseUrl: string
  llmApiKey: string
  llmModel: string
  port: number
  demoMode: boolean
  rateLimitPer10Min: number
  /** 直接 HTTPS（可选）：证书与私钥文件路径，两者都配置时 server/index.ts 启动 HTTPS 服务 */
  tlsCertPath?: string
  tlsKeyPath?: string
  /** 监听地址（可选）；缺省时交给 Node 监听全部网卡 */
  host?: string
}

export const DEFAULT_ENV: ServerEnv = {
  llmBaseUrl: 'https://api.deepseek.com/v1',
  llmApiKey: '',
  llmModel: 'deepseek-chat',
  port: 8787,
  demoMode: false,
  rateLimitPer10Min: 30,
}

/** 读取 .env（若存在）；Node 20.12+ 才提供 process.loadEnvFile。 */
export function loadEnvFile(path: string = resolve(process.cwd(), '.env')): void {
  if (!existsSync(path)) return
  const loader = (process as NodeJS.Process & { loadEnvFile?: (filePath?: string) => void }).loadEnvFile
  if (typeof loader !== 'function') return
  try {
    loader.call(process, path)
  } catch {
    // .env 格式错误时忽略，缺失的变量走默认值
  }
}

function intOr(value: string | undefined, fallback: number): number {
  if (!value) return fallback
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) ? parsed : fallback
}

export function readEnv(source: NodeJS.ProcessEnv = process.env): ServerEnv {
  const demo = source.DEMO_MODE?.trim().toLowerCase()
  const env: ServerEnv = {
    llmBaseUrl: source.LLM_BASE_URL?.trim() || DEFAULT_ENV.llmBaseUrl,
    llmApiKey: source.LLM_API_KEY?.trim() || '',
    llmModel: source.LLM_MODEL?.trim() || DEFAULT_ENV.llmModel,
    port: intOr(source.PORT?.trim(), DEFAULT_ENV.port),
    demoMode: demo === '1' || demo === 'true',
    rateLimitPer10Min: intOr(source.RATE_LIMIT_PER_10MIN?.trim(), DEFAULT_ENV.rateLimitPer10Min),
  }
  const tlsCertPath = source.TLS_CERT_PATH?.trim()
  const tlsKeyPath = source.TLS_KEY_PATH?.trim()
  const host = source.HOST?.trim()
  if (tlsCertPath) env.tlsCertPath = tlsCertPath
  if (tlsKeyPath) env.tlsKeyPath = tlsKeyPath
  if (host) env.host = host
  return env
}

export interface TlsConfig {
  certPath: string
  keyPath: string
}

/**
 * 解析直接 HTTPS 的证书配置：
 * - 两个都未配置 → null（走 HTTP，通常由反向代理终止 TLS）
 * - 只配置了其中一个 → 抛错，避免静默退回 HTTP
 */
export function tlsConfigOf(env: ServerEnv): TlsConfig | null {
  const certPath = env.tlsCertPath?.trim()
  const keyPath = env.tlsKeyPath?.trim()
  if (!certPath && !keyPath) return null
  if (!certPath || !keyPath) throw new Error('TLS_CERT_PATH 与 TLS_KEY_PATH 需要同时配置')
  return { certPath, keyPath }
}
