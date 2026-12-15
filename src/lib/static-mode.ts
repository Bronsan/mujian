/**
 * GitHub Pages 等纯静态部署：构建时注入 VITE_STATIC_DEMO=1。
 * 此时没有 Node 服务（/api/* 不存在），开演不请求模型，直接按前提关键词切到最贴近的内置种子。
 */
export function isStaticDemo(): boolean {
  return import.meta.env.VITE_STATIC_DEMO === '1'
}
