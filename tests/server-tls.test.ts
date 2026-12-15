import { readFileSync } from 'node:fs'
import { createServer as createHttpsServer, request as httpsRequest } from 'node:https'
import { serve } from '@hono/node-server'
import { describe, expect, it } from 'vitest'
import { createApp } from '../server/app'
import { PROMPT_VERSION } from '../server/llm/prompts'
import { DEFAULT_ENV, readEnv, tlsConfigOf, type ServerEnv } from '../server/lib/env'

const cert = readFileSync(new URL('./fixtures/tls/cert.pem', import.meta.url))
const key = readFileSync(new URL('./fixtures/tls/key.pem', import.meta.url))

const baseEnv: ServerEnv = {
  llmBaseUrl: 'http://127.0.0.1:9/v1',
  llmApiKey: '',
  llmModel: 'test-model',
  port: 0,
  demoMode: true,
  rateLimitPer10Min: 50,
}

interface HttpsResult {
  status: number
  headers: Record<string, string | string[] | undefined>
  body: string
}

function getHttps(port: number, path: string): Promise<HttpsResult> {
  return new Promise((resolvePromise, reject) => {
    const req = httpsRequest(
      { host: '127.0.0.1', port, path, method: 'GET', rejectUnauthorized: false },
      (res) => {
        let body = ''
        res.setEncoding('utf8')
        res.on('data', (chunk: string) => {
          body += chunk
        })
        res.on('end', () => resolvePromise({ status: res.statusCode ?? 0, headers: res.headers, body }))
      },
    )
    req.on('error', reject)
    req.end()
  })
}

describe('部署：单进程 HTTPS 与 HSTS', () => {
  it('直接 HTTPS：自签证书启动，/api/health 返回 ok 且带安全响应头', async () => {
    const app = createApp({ env: baseEnv, log: () => {}, heartbeatMs: 15_000, serveStatic: false })
    const instance = serve(
      {
        fetch: app.fetch,
        port: 0,
        hostname: '127.0.0.1',
        createServer: createHttpsServer,
        serverOptions: { key, cert },
      },
      () => undefined,
    )
    const port = await new Promise<number>((resolvePromise) => {
      const address = instance.address()
      if (address && typeof address === 'object') resolvePromise(address.port)
      else instance.once('listening', () => {
        const next = instance.address()
        resolvePromise(next && typeof next === 'object' ? next.port : 0)
      })
    })
    try {
      const health = await getHttps(port, '/api/health')
      expect(health.status).toBe(200)
      expect(JSON.parse(health.body)).toEqual({ ok: true, promptVersion: PROMPT_VERSION })
      expect(health.headers['strict-transport-security']).toBe('max-age=31536000')
      expect(health.headers['x-content-type-options']).toBe('nosniff')
      expect(health.headers['referrer-policy']).toBe('no-referrer')

      const config = await getHttps(port, '/api/config')
      expect(config.status).toBe(200)
      expect(JSON.parse(config.body)).toMatchObject({ model: 'test-model', demoMode: true, hasServerKey: false })
      expect(config.headers['strict-transport-security']).toBe('max-age=31536000')
    } finally {
      const httpServer = instance as unknown as {
        closeAllConnections?: () => void
        close: (callback: () => void) => void
      }
      httpServer.closeAllConnections?.()
      await new Promise<void>((done) => httpServer.close(() => done()))
    }
  })

  it('HSTS 只在 HTTPS 场景下发：直连 HTTP 不带，反代 X-Forwarded-Proto: https 带', async () => {
    const app = createApp({ env: baseEnv, log: () => {}, serveStatic: false })

    const plain = await app.request('/api/health')
    expect(plain.status).toBe(200)
    expect(plain.headers.get('strict-transport-security')).toBeNull()

    const proxied = await app.request('/api/health', { headers: { 'x-forwarded-proto': 'https' } })
    expect(proxied.status).toBe(200)
    expect(proxied.headers.get('strict-transport-security')).toBe('max-age=31536000')

    const proxiedList = await app.request('/api/health', { headers: { 'x-forwarded-proto': 'https, http' } })
    expect(proxiedList.headers.get('strict-transport-security')).toBe('max-age=31536000')
  })

  it('env 读取：TLS_CERT_PATH / TLS_KEY_PATH / HOST 可选，缺省保持原有字段', () => {
    expect(readEnv({})).toEqual(DEFAULT_ENV)
    expect(readEnv({}).tlsCertPath).toBeUndefined()
    expect(readEnv({}).tlsKeyPath).toBeUndefined()
    expect(readEnv({}).host).toBeUndefined()

    const parsed = readEnv({
      TLS_CERT_PATH: ' /etc/mujian/cert.pem ',
      TLS_KEY_PATH: '/etc/mujian/key.pem',
      HOST: '127.0.0.1',
    })
    expect(parsed.tlsCertPath).toBe('/etc/mujian/cert.pem')
    expect(parsed.tlsKeyPath).toBe('/etc/mujian/key.pem')
    expect(parsed.host).toBe('127.0.0.1')

    expect(tlsConfigOf(DEFAULT_ENV)).toBeNull()
    expect(tlsConfigOf(parsed)).toEqual({ certPath: '/etc/mujian/cert.pem', keyPath: '/etc/mujian/key.pem' })
    expect(() => tlsConfigOf({ ...DEFAULT_ENV, tlsCertPath: '/only/cert.pem' })).toThrow(/TLS_CERT_PATH/)
    expect(() => tlsConfigOf({ ...DEFAULT_ENV, tlsKeyPath: '/only/key.pem' })).toThrow(/TLS_KEY_PATH/)
  })
})
