import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from '@/App'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { applyTheme, readSettings } from '@/lib/settings'
import '@/styles/fonts.css'
import '@/styles/tokens.css'
import '@/styles/global.css'

// 在首帧渲染前把本机保存的皮肤写到 <html data-theme>
applyTheme(readSettings().theme)

const container = document.getElementById('root')
if (!container) {
  throw new Error('找不到 #root 挂载点')
}

createRoot(container).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
