import { readFileSync } from 'node:fs'
import { createServer as createHttpsServer } from 'node:https'
import { serve } from '@hono/node-server'
import { createApp } from './app'
import { loadEnvFile, readEnv, tlsConfigOf } from './lib/env'

loadEnvFile()
const env = readEnv()

let tls: { cert: Buffer; key: Buffer } | null = null
try {
  const paths = tlsConfigOf(env)
  if (paths) {
    tls = {
      cert: readFileSync(paths.certPath),
      key: readFileSync(paths.keyPath),
    }
  }
} catch (error) {
  console.error(`[mujian] TLS 配置无效：${error instanceof Error ? error.message : String(error)}`)
  process.exit(1)
}

const app = createApp({ env, serveStatic: true })
const listen = env.host ? { port: env.port, hostname: env.host } : { port: env.port }
const keyState = env.llmApiKey ? 'env' : 'none'

const server = tls
  ? serve(
      {
        fetch: app.fetch,
        ...listen,
        createServer: createHttpsServer,
        serverOptions: { key: tls.key, cert: tls.cert },
      },
      (info) => {
        console.log(`[mujian] api ready on https://localhost:${info.port} (model=${env.llmModel}, key=${keyState}, tls=cert)`)
      },
    )
  : serve({ fetch: app.fetch, ...listen }, (info) => {
      console.log(`[mujian] api ready on http://localhost:${info.port} (model=${env.llmModel}, key=${keyState}, tls=off)`)
    })

/** 优雅退出：停止接收新连接，最长等待 5s 让在途 SSE 结束。 */
function shutdown(signal: string): void {
  console.log(`[mujian] ${signal} received, shutting down`)
  const timer = setTimeout(() => process.exit(0), 5000)
  timer.unref()
  server.close(() => process.exit(0))
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
