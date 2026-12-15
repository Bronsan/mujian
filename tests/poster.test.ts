import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POSTER } from '@shared/constants'

vi.mock('html-to-image', () => ({ toPng: vi.fn() }))

import { toPng } from 'html-to-image'
import {
  NEXT_PAINT_FALLBACK,
  POSTER_EXPORT_OPTIONS,
  downloadDataUrl,
  formatPosterDate,
  nextPaint,
  posterFileName,
  renderPosterPng,
  sanitizeFileNamePart,
  waitForPosterFonts,
} from '@/lib/poster'

const mockToPng = vi.mocked(toPng)

beforeEach(() => {
  mockToPng.mockReset()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('海报文件名', () => {
  it('幕间-片名-结局.png', () => {
    expect(posterFileName('夜半琴声', '余温')).toBe('幕间-夜半琴声-余温.png')
    expect(posterFileName('雨夜十一点的琴房', '把话说出口')).toBe('幕间-雨夜十一点的琴房-把话说出口.png')
  })

  it('去掉跨平台非法字符并压缩空白；全空回落「未命名」', () => {
    expect(sanitizeFileNamePart('a/b\\c:d*e?f"g<h>i|j')).toBe('a_b_c_d_e_f_g_h_i_j')
    expect(sanitizeFileNamePart('  多余   空白  ')).toBe('多余 空白')
    // 控制字符（含换行 / 制表）同样属于非法字符 → 下划线
    expect(sanitizeFileNamePart('多余\n换行\t制表')).toBe('多余_换行_制表')
    expect(sanitizeFileNamePart('')).toBe('未命名')
    expect(sanitizeFileNamePart('   ')).toBe('未命名')
    expect(sanitizeFileNamePart('\u0000\u001f')).toBe('__')
    expect(posterFileName(' bad/name ', '  ')).toBe('幕间-bad_name-未命名.png')
  })
})

describe('formatPosterDate', () => {
  it('本地时区 YYYY.MM.DD，月日补零', () => {
    expect(formatPosterDate(new Date(2026, 11, 15, 23, 59, 59).getTime())).toBe('2026.12.15')
    expect(formatPosterDate(new Date(2026, 0, 5, 0, 0, 0).getTime())).toBe('2026.01.05')
    expect(formatPosterDate(1797000000000)).toMatch(/^\d{4}\.\d{2}\.\d{2}$/)
  })

  it('无效时间返回空字符串', () => {
    expect(formatPosterDate(Number.NaN)).toBe('')
  })
})

describe('导出尺寸常量', () => {
  it('1080×1440 设计稿 ÷ 2 视口 × 2 像素比', () => {
    expect(POSTER).toEqual({ width: 1080, height: 1440, viewWidth: 540, viewHeight: 720, scale: 0.5, pixelRatio: 2 })
    expect(POSTER_EXPORT_OPTIONS).toEqual({ pixelRatio: 2, width: 540, height: 720, cacheBust: true })
    expect(POSTER.viewWidth * POSTER.pixelRatio).toBe(POSTER.width)
    expect(POSTER.viewHeight * POSTER.pixelRatio).toBe(POSTER.height)
  })
})

describe('waitForPosterFonts', () => {
  it('无 document 时直接返回', async () => {
    await expect(waitForPosterFonts()).resolves.toBeUndefined()
  })

  it('按海报用到的三个字重加载字体并等待 fonts.ready', async () => {
    const order: string[] = []
    let resolveReady: () => void = () => undefined
    const ready = new Promise<void>((resolve) => {
      resolveReady = resolve
    })
    const load = vi.fn((font: string, text: string) => {
      order.push(`${font}|${text}`)
      return Promise.resolve([])
    })
    vi.stubGlobal('document', {
      fonts: {
        load,
        ready: ready.then(() => {
          order.push('ready')
        }),
      },
    })
    const pending = waitForPosterFonts()
    await Promise.resolve()
    await Promise.resolve()
    expect(order).toEqual([
      '700 96px "Noto Serif SC"|幕间',
      '600 36px "Noto Serif SC"|幕间',
      '400 20px "LXGW WenKai"|幕间',
    ])
    resolveReady()
    await pending
    expect(order.at(-1)).toBe('ready')
  })

  it('字体加载失败时吞掉异常，不阻断导出', async () => {
    const load = vi.fn(() => Promise.reject(new Error('font blocked')))
    vi.stubGlobal('document', { fonts: { load, ready: Promise.resolve() } })
    await expect(waitForPosterFonts()).resolves.toBeUndefined()
    expect(load).toHaveBeenCalledTimes(3)
  })
})

describe('renderPosterPng', () => {
  it('先等字体就绪，再以 540×720 @2x + cacheBust 调用 toPng', async () => {
    const order: string[] = []
    const load = vi.fn(() => {
      order.push('font')
      return Promise.resolve([])
    })
    vi.stubGlobal('document', { fonts: { load, ready: Promise.resolve() } })
    mockToPng.mockImplementation(async () => {
      order.push('toPng')
      return 'data:image/png;base64,AAAA'
    })
    const node = { tagName: 'DIV' } as unknown as HTMLElement
    const result = await renderPosterPng(node)
    expect(result).toBe('data:image/png;base64,AAAA')
    expect(mockToPng).toHaveBeenCalledTimes(1)
    expect(mockToPng).toHaveBeenCalledWith(node, { pixelRatio: 2, width: 540, height: 720, cacheBust: true })
    expect(order[0]).toBe('font')
    expect(order.at(-1)).toBe('toPng')
  })

  it('toPng 抛错时原样抛出，由调用方提示失败', async () => {
    mockToPng.mockRejectedValue(new Error('canvas tainted'))
    await expect(renderPosterPng({} as HTMLElement)).rejects.toThrow('canvas tainted')
  })
})

describe('downloadDataUrl', () => {
  it('创建隐藏 a[download]，append → click → remove', async () => {
    const order: string[] = []
    const link = {
      href: '',
      download: '',
      rel: '',
      style: {} as CSSStyleDeclaration,
      click: vi.fn(() => order.push('click')),
      remove: vi.fn(() => order.push('remove')),
    }
    const appendChild = vi.fn(() => order.push('append'))
    vi.stubGlobal('document', {
      createElement: vi.fn((tag: string) => {
        order.push(`create:${tag}`)
        return link
      }),
      body: { appendChild },
    })
    downloadDataUrl('data:image/png;base64,BBBB', '幕间-夜半琴声-余温.png')
    expect(order).toEqual(['create:a', 'append', 'click', 'remove'])
    expect(link.href).toBe('data:image/png;base64,BBBB')
    expect(link.download).toBe('幕间-夜半琴声-余温.png')
    expect(link.style.display).toBe('none')
    expect(appendChild).toHaveBeenCalledWith(link)
  })
})

describe('nextPaint', () => {
  it('无 requestAnimationFrame 时由兜底计时器兑现（120ms）', async () => {
    vi.useFakeTimers()
    let done = false
    const pending = nextPaint().then(() => {
      done = true
    })
    await vi.advanceTimersByTimeAsync(NEXT_PAINT_FALLBACK - 1)
    expect(done).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    await pending
    expect(done).toBe(true)
  })

  it('有 requestAnimationFrame 时等两帧（兜底计时器未到即兑现）', async () => {
    vi.useFakeTimers()
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      frames.push(cb)
      return frames.length
    })
    let done = false
    const pending = nextPaint().then(() => {
      done = true
    })
    expect(frames).toHaveLength(1)
    frames.shift()?.(0)
    await Promise.resolve()
    expect(done).toBe(false)
    expect(frames).toHaveLength(1)
    frames.shift()?.(16)
    await pending
    expect(done).toBe(true)
  })

  it('rAF 被节流（一直不回调）时兜底计时器仍会兑现，导出不会永远挂起', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('requestAnimationFrame', () => 1)
    let done = false
    const pending = nextPaint().then(() => {
      done = true
    })
    await vi.advanceTimersByTimeAsync(NEXT_PAINT_FALLBACK)
    await pending
    expect(done).toBe(true)
  })
})
