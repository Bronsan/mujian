/**
 * 舞台朗读（D23）：使用浏览器内置 Web Speech API，不请求网络、不依赖音频素材。
 * 用于课堂朗读与阅读辅助；不支持的环境静默退化（调用方根据 isSpeechSupported 隐藏按钮）。
 */
export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.speechSynthesis !== 'undefined' &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  )
}

export function speakText(text: string, onEnd?: () => void): boolean {
  if (!isSpeechSupported()) return false
  const content = text.trim()
  if (!content) return false
  try {
    const synth = window.speechSynthesis
    synth.cancel()
    const utterance = new window.SpeechSynthesisUtterance(content)
    utterance.lang = 'zh-CN'
    utterance.rate = 0.95
    utterance.onend = () => onEnd?.()
    utterance.onerror = () => onEnd?.()
    synth.speak(utterance)
    return true
  } catch {
    return false
  }
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return
  try {
    window.speechSynthesis.cancel()
  } catch {
    // 某些浏览器在页面不可见时会抛错；朗读只是增强功能，静默忽略
  }
}
