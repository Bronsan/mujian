#!/usr/bin/env node
// 评委快速通道：零 Key / 零网络构建静态演示站并在本机预览（默认 ?demo=1）。
// 用法：pnpm demo    （构建后打开 http://127.0.0.1:4173/?demo=1；Ctrl+C 退出）
import { spawn, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const viteBin = fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url))
const env = { ...process.env, VITE_STATIC_DEMO: '1' }

console.log('[demo] 构建静态演示站（VITE_STATIC_DEMO=1，无需模型 Key / 网络）…')
const build = spawnSync(process.execPath, [viteBin, 'build'], { stdio: 'inherit', env })
if (build.status !== 0) process.exit(build.status ?? 1)

const port = process.env.DEMO_PORT || '4173'
console.log(`\n[demo] 静态演示站： http://127.0.0.1:${port}/?demo=1`)
console.log(`[demo] 课堂剧场：   http://127.0.0.1:${port}/?demo=1&seed=yueyang`)
console.log('[demo] 可试 8 部剧目：yueyang / mulan / shizuo / zero / overtime / bus / desk / piano')
console.log('[demo] 按 Ctrl+C 结束预览\n')

const preview = spawn(
  process.execPath,
  [viteBin, 'preview', '--port', port, '--strictPort', '--host', '127.0.0.1', '--open', '/?demo=1'],
  { stdio: 'inherit', env },
)
preview.on('exit', (code) => process.exit(code ?? 0))
process.on('SIGINT', () => preview.kill('SIGINT'))
process.on('SIGTERM', () => preview.kill('SIGTERM'))
