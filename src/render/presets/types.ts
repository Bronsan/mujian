import type { SceneTheme } from '../palette'

/** 地点背景预设的输入：调色主题 + 确定性种子（同一场景每次渲染一致）。 */
export interface PresetProps {
  theme: SceneTheme
  seed: number
}
