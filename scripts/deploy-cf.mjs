#!/usr/bin/env node
// 构建静态演示站并部署到 Cloudflare Pages 项目 mujian（生产分支 main）。
// 用法：pnpm deploy:cf
// 需要本机已通过 `npx wrangler login` 登录，或设置 CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID。
import { spawnSync } from 'node:child_process'
import { copyFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function run(command, extraEnv = {}) {
  const result = spawnSync(command, {
    cwd: root,
    stdio: 'inherit',
    shell: true,
    env: { ...process.env, WRANGLER_HIDE_BANNER: 'true', ...extraEnv },
  })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}

console.log('[deploy:cf] 1/3 构建静态演示站（VITE_STATIC_DEMO=1）…')
run('pnpm build', { VITE_STATIC_DEMO: '1' })

copyFileSync(resolve(root, 'dist/index.html'), resolve(root, 'dist/404.html'))
console.log('[deploy:cf] 2/3 已生成 dist/404.html 回退页')

console.log('[deploy:cf] 3/3 上传到 Cloudflare Pages 项目 mujian…')
run('npx --yes wrangler@4.177.0 pages deploy dist --project-name=mujian --branch=main --commit-dirty=true')
console.log('[deploy:cf] 完成：https://mujian.lokumi.cloud')
