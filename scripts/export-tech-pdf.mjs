#!/usr/bin/env node
// 将 docs/19-national-tech-doc.md 导出为 A4 PDF（≤30 页）：无第三方依赖的轻量 Markdown → HTML → Edge/Chrome headless print。
// 用法：pnpm doc:pdf
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const srcPath = join(root, 'docs', '19-national-tech-doc.md')
const outDir = join(root, 'deliverables')
const outPath = join(outDir, 'mujian-national-tech-doc.pdf')

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function inline(text) {
  // 保护行内代码中的竖线等字符
  const codes = []
  let s = text.replace(/`([^`]+)`/g, (_, code) => {
    codes.push(code)
    return `\u0000${codes.length - 1}\u0000`
  })
  s = esc(s)
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
  s = s.replace(/&lt;(https?:\/\/[^&]+?)&gt;/g, '<a href="$1">$1</a>')
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[Number(i)])}</code>`)
  return s
}

function mdToHtml(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n')
  const out = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (/^```/.test(line)) {
      const buf = []
      i += 1
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++])
      i += 1
      out.push(`<pre><code>${esc(buf.join('\n'))}</code></pre>`)
      continue
    }
    if (/^#{1,4}\s/.test(line)) {
      const m = /^(#{1,4})\s+(.*)$/.exec(line)
      const lvl = m[1].length
      out.push(`<h${lvl}>${inline(m[2])}</h${lvl}>`)
      i += 1
      continue
    }
    if (/^\s*\|/.test(line)) {
      const rows = []
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(lines[i++].trim())
      const parse = (row) => row.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim())
      const header = parse(rows[0])
      const body = rows.slice(2).map(parse)
      out.push('<table><thead><tr>' + header.map((c) => `<th>${inline(c)}</th>`).join('') + '</tr></thead><tbody>' +
        body.map((r) => '<tr>' + r.map((c) => `<td>${inline(c)}</td>`).join('') + '</tr>').join('') + '</tbody></table>')
      continue
    }
    if (/^\s*-\s+/.test(line)) {
      const items = []
      while (i < lines.length && /^\s*-\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*-\s+/, ''))
      out.push('<ul>' + items.map((t) => `<li>${inline(t)}</li>`).join('') + '</ul>')
      continue
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = []
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*\d+\.\s+/, ''))
      out.push('<ol>' + items.map((t) => `<li>${inline(t)}</li>`).join('') + '</ol>')
      continue
    }
    if (/^>\s?/.test(line)) {
      const buf = []
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''))
      out.push(`<blockquote>${buf.map(inline).join('<br>')}</blockquote>`)
      continue
    }
    if (/^---+$/.test(line.trim())) {
      out.push('<hr>')
      i += 1
      continue
    }
    if (line.trim() === '') {
      i += 1
      continue
    }
    const para = [line]
    i += 1
    while (i < lines.length && lines[i].trim() !== '' && !/^(#{1,4}\s|```|\s*\||\s*-\s+|\s*\d+\.\s+|>\s?|---+$)/.test(lines[i])) para.push(lines[i++])
    out.push(`<p>${inline(para.join(' '))}</p>`)
  }
  return out.join('\n')
}

const md = readFileSync(srcPath, 'utf8')
const body = mdToHtml(md)
const css = `
@page { size: A4; margin: 16mm 15mm 16mm 15mm; }
* { box-sizing: border-box; }
body { margin: 0; color: #171614; font-family: "Noto Serif SC", "Songti SC", "SimSun", Georgia, serif; font-size: 10.5pt; line-height: 1.65; }
h1 { font-size: 19pt; margin: 0 0 8pt; letter-spacing: .02em; }
h2 { font-size: 13.5pt; margin: 16pt 0 6pt; padding-bottom: 3pt; border-bottom: 1px solid #cfcabf; break-after: avoid; }
h3 { font-size: 11.5pt; margin: 10pt 0 4pt; break-after: avoid; }
p { margin: 0 0 6pt; text-align: justify; }
ul, ol { margin: 0 0 7pt; padding-left: 1.35em; }
li { margin: 2pt 0; }
table { width: 100%; border-collapse: collapse; margin: 5pt 0 9pt; font-size: 8.8pt; line-height: 1.5; }
th, td { border: 1px solid #d8d3c8; padding: 4pt 5pt; vertical-align: top; text-align: left; }
th { background: #f2efe7; font-weight: 600; }
tr { break-inside: avoid; }
code { font-family: "Cascadia Mono", Consolas, monospace; font-size: 8.8pt; background: #f2efe7; padding: 0 2pt; border-radius: 2pt; }
pre { background: #f4f1e9; border: 1px solid #ddd7ca; border-radius: 4pt; padding: 7pt 9pt; font-size: 8.5pt; line-height: 1.5; white-space: pre-wrap; word-break: break-word; break-inside: avoid; }
pre code { background: transparent; padding: 0; }
blockquote { margin: 6pt 0 8pt; padding: 5pt 9pt; border-left: 2.5pt solid #c86a2b; background: #faf4ec; font-size: 9.8pt; }
blockquote p { margin: 0; }
a { color: #9a4d1c; text-decoration: none; word-break: break-all; }
hr { border: 0; border-top: 1px solid #d8d3c8; margin: 10pt 0; }
strong { font-weight: 700; }
`
const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>幕间 Interlude · 国赛技术文档</title><style>${css}</style></head><body>${body}</body></html>`

const edges = [
  process.env.EDGE_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean)
const browser = edges.find((p) => existsSync(p))
if (!browser) {
  console.error('[pdf] 未找到 Edge / Chrome；请设置 EDGE_PATH 环境变量，或直接用浏览器打开临时 HTML 打印为 PDF。')
  process.exit(1)
}
mkdirSync(outDir, { recursive: true })
const tmp = mkdtempSync(join(tmpdir(), 'mujian-pdf-'))
const htmlPath = join(tmp, 'tech-doc.html')
writeFileSync(htmlPath, html, 'utf8')
try {
  execFileSync(browser, [
    '--headless=new', '--disable-gpu', '--no-pdf-header-footer',
    `--print-to-pdf=${outPath}`, pathToFileURL(htmlPath).href,
  ], { stdio: ['ignore', 'ignore', 'inherit'], timeout: 120000 })
  console.log(`[pdf] 已生成 ${outPath}`)
} finally {
  rmSync(tmp, { recursive: true, force: true })
}
