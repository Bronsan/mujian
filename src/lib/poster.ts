import { toPng } from 'html-to-image'
import { POSTER } from '@shared/constants'

const ILLEGAL_FILE_CHARS = /[\\/:*?"<>|\u0000-\u001f\u007f]/g

/** 去掉文件名里不允许的字符（Windows / macOS 通用）；全空时回落「未命名」。 */
export function sanitizeFileNamePart(input: string): string {
  const cleaned = input.replace(ILLEGAL_FILE_CHARS, '_').replace(/\s+/g, ' ').trim()
  return cleaned.length > 0 ? cleaned : '未命名'
}

/** 海报文件名：幕间-${story.title}-${ending.title}.png（docs/06 §12）。 */
export function posterFileName(storyTitle: string, endingTitle: string): string {
  return `幕间-${sanitizeFileNamePart(storyTitle)}-${sanitizeFileNamePart(endingTitle)}.png`
}

/** 海报上的生成日期：YYYY.MM.DD */
export function formatPosterDate(timestamp: number): string {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return ''
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}.${month}.${day}`
}

/**
 * 导出前确保海报用到的三个字重已就绪（字体同源 public/fonts，否则 html-to-image 会把字回退成系统字体）。
 * 无 document.fonts（测试环境）时直接返回。
 */
export async function waitForPosterFonts(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return
  const fonts = document.fonts
  try {
    await Promise.all([
      fonts.load('700 96px "Noto Serif SC"', '幕间'),
      fonts.load('600 36px "Noto Serif SC"', '幕间'),
      fonts.load('400 20px "LXGW WenKai"', '幕间'),
    ])
    await fonts.ready
  } catch {
    // 字体加载失败时继续导出：回退字体仍可读（docs/12 兼容矩阵）
  }
}

/** html-to-image 的导出参数：离屏节点 540×720 CSS px，2x 像素比 → 1080×1440 PNG。 */
type PosterExportOptions = NonNullable<Parameters<typeof toPng>[1]>

export const POSTER_EXPORT_OPTIONS: PosterExportOptions = {
  pixelRatio: POSTER.pixelRatio,
  width: POSTER.viewWidth,
  height: POSTER.viewHeight,
  cacheBust: true,
}

/** 把离屏海报节点导出为 PNG data URL。 */
export async function renderPosterPng(node: HTMLElement): Promise<string> {
  await waitForPosterFonts()
  return toPng(node, POSTER_EXPORT_OPTIONS)
}

/** 触发浏览器下载（a[download] + data URL）。 */
export function downloadDataUrl(dataUrl: string, filename: string): void {
  const link = document.createElement('a')
  link.href = dataUrl
  link.download = filename
  link.rel = 'noopener'
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  link.remove()
}

/** 兜底等待上限：后台标签页 / 被节流的 webview 里 rAF 可能一直不回调，不能让导出永远挂起。 */
export const NEXT_PAINT_FALLBACK = 120

/** 等两帧（或最多 120ms），确保刚挂载的离屏海报已完成布局与绘制。 */
export function nextPaint(): Promise<void> {
  return new Promise((resolve) => {
    let settled = false
    const finish = (): void => {
      if (settled) return
      settled = true
      resolve()
    }
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => {
        requestAnimationFrame(finish)
      })
    }
    setTimeout(finish, NEXT_PAINT_FALLBACK)
  })
}
