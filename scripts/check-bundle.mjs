#!/usr/bin/env node
// 构建产物预算检查（D9/D10）：首屏 JS gzip < 300KB、CSS 报告、导演视图独立懒加载、五部种子已打包。
// 用法：pnpm build && pnpm check:bundle
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const dist = join(root, 'dist')
const indexPath = join(dist, 'index.html')
const FIRST_SCREEN_JS_BUDGET = 300 * 1024

function fail(message) {
  console.error(`[bundle] ✗ ${message}`)
  process.exit(1)
}

function kb(bytes) {
  return `${(bytes / 1024).toFixed(2)} kB`
}

function gzipSize(buffer) {
  return gzipSync(buffer, { level: 9 }).length
}

function assetFile(url) {
  return join(dist, url.replace(/^\//, '').split('?')[0])
}

if (!existsSync(indexPath)) fail('未找到 dist/index.html，请先运行 pnpm build')

const html = readFileSync(indexPath)
const htmlText = html.toString('utf8')

// 首屏资源：<script src> 与 <link rel="modulepreload|stylesheet" href>
const scriptUrls = [...htmlText.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map((match) => match[1])
const linkTags = [...htmlText.matchAll(/<link\b[^>]*>/g)].map((match) => match[0])
const preloadUrls = linkTags
  .filter((tag) => /\brel="modulepreload"/.test(tag))
  .map((tag) => /\bhref="([^"]+)"/.exec(tag)?.[1])
  .filter(Boolean)
const styleUrls = linkTags
  .filter((tag) => /\brel="stylesheet"/.test(tag))
  .map((tag) => /\bhref="([^"]+)"/.exec(tag)?.[1])
  .filter(Boolean)

const firstScreenJs = [...new Set([...scriptUrls, ...preloadUrls].filter((url) => url.endsWith('.js')))]
const firstScreenCss = [...new Set(styleUrls.filter((url) => url.endsWith('.css')))]

const report = []
let firstJsGzip = 0
let firstJsRaw = 0
for (const url of firstScreenJs) {
  const file = assetFile(url)
  if (!existsSync(file)) fail(`index.html 引用的脚本不存在：${url}`)
  const buffer = readFileSync(file)
  const gz = gzipSize(buffer)
  firstJsGzip += gz
  firstJsRaw += buffer.length
  report.push(`  - ${url}  raw ${kb(buffer.length)}  gzip ${kb(gz)}`)
}

let firstCssGzip = 0
const cssLines = []
for (const url of firstScreenCss) {
  const file = assetFile(url)
  if (!existsSync(file)) fail(`index.html 引用的样式不存在：${url}`)
  const buffer = readFileSync(file)
  const gz = gzipSize(buffer)
  firstCssGzip += gz
  cssLines.push(`  - ${url}  raw ${kb(buffer.length)}  gzip ${kb(gz)}`)
}

// 其余 assets/*.js 均为按需懒加载 chunk
const assetsDir = join(dist, 'assets')
const allAssets = existsSync(assetsDir) ? readdirSync(assetsDir) : []
const firstScreenFiles = new Set(firstScreenJs.map((url) => url.split('/').pop()))
const lazyChunks = []
for (const name of allAssets) {
  if (!name.endsWith('.js') || firstScreenFiles.has(name)) continue
  const buffer = readFileSync(join(assetsDir, name))
  lazyChunks.push({ name, raw: buffer.length, gz: gzipSize(buffer) })
}

// 种子剧本内容应打进构建产物（断网 / 兜底不依赖网络请求）
const allJsFiles = allAssets.filter((name) => name.endsWith('.js'))
const bundledText = allJsFiles.map((name) => readFileSync(join(assetsDir, name), 'utf8')).join('\n')
const builtinTitles = ['《夜半琴声》', '《最后一班校车》', '《第七个工位》', '《零点协议》', '《加时赛》']
const classroomTitles = ['岳阳楼记', '木兰诗', '论语·侍坐']
const seedTitles = [...builtinTitles, ...classroomTitles]
const seedMarkers = [
  ...builtinTitles.map((title) => [title.slice(1, -1), title]),
  ...classroomTitles.map((title) => [title, title]),
  ['seed-night-piano', 'seed-night-piano'],
  ['seed-bus', 'seed-bus'],
  ['seed-desk', 'seed-desk'],
  ['seed-zero', 'seed-zero'],
  ['seed-overtime', 'seed-overtime'],
  ['seed-yueyang', 'seed-yueyang'],
  ['seed-mulan', 'seed-mulan'],
  ['seed-shizuo', 'seed-shizuo'],
  ['把话说出口', '结局「把话说出口」'],
]
const missingSeeds = seedMarkers.filter(([marker]) => !bundledText.includes(marker)).map(([, label]) => label)

const directorLazy = lazyChunks.some((chunk) => chunk.name.startsWith('DirectorOverlay-'))

console.log('[bundle] 首屏 JS（index.html 直接加载）')
for (const line of report) console.log(line)
console.log(
  `[bundle] 首屏 JS 合计 raw ${kb(firstJsRaw)} / gzip ${kb(firstJsGzip)}（预算 ${kb(FIRST_SCREEN_JS_BUDGET)} gzip）${
    firstJsGzip <= FIRST_SCREEN_JS_BUDGET ? ' ✓' : ' ✗ 超预算'
  }`,
)

console.log('[bundle] 首屏 CSS（仅报告）')
for (const line of cssLines) console.log(line)
console.log(`[bundle] 首屏 CSS 合计 gzip ${kb(firstCssGzip)}`)

console.log(`[bundle] 懒加载 chunk ${lazyChunks.length} 个（未进首屏）`)
for (const chunk of lazyChunks) {
  console.log(`  - assets/${chunk.name}  raw ${kb(chunk.raw)}  gzip ${kb(chunk.gz)}`)
}
console.log(`[bundle] 导演视图独立懒加载 chunk：${directorLazy ? '✓' : '✗ 未找到 DirectorOverlay-*.js'}`)

if (missingSeeds.length === 0) {
  console.log(`[bundle] 五部种子 + 三部课堂实例剧本已打包：✓（${seedTitles.join(' / ')}；8 个 seed id 均在产物内）`)
} else {
  console.log(`[bundle] 五部种子 + 三部课堂实例剧本已打包：✗ 缺少 ${missingSeeds.join('、')}`)
}

const problems = []
if (firstJsGzip > FIRST_SCREEN_JS_BUDGET) problems.push(`首屏 JS gzip ${kb(firstJsGzip)} 超过 ${kb(FIRST_SCREEN_JS_BUDGET)}`)
if (!directorLazy) problems.push('未找到导演视图懒加载 chunk（DirectorOverlay-*.js）')
if (missingSeeds.length > 0) problems.push(`种子内容未打包：${missingSeeds.join('、')}`)
if (problems.length > 0) {
  console.error(`[bundle] 未通过：${problems.join('；')}`)
  process.exit(1)
}

console.log(`[bundle] 通过（index.html ${kb(html.length)}）`)
