/** 结局分享文案与一键复制（优先 Clipboard API，受限环境回退到 execCommand）。 */
export const SHARE_URL = 'https://mujian.lokumi.cloud'

export function buildShareText(storyTitle: string, endingTitle: string, quote: string): string {
  return `我在《幕间 Interlude》演完了一出三幕短剧《${storyTitle}》，结局是「${endingTitle}」：“${quote}” 你也来给一句古诗文、课文或自己的日记，开演属于你的幕布剧：${SHARE_URL}`
}

export async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // 继续尝试回退方案
    }
  }
  if (typeof document === 'undefined') return false
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.left = '-9999px'
    area.style.top = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  } catch {
    return false
  }
}
