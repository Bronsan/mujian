import type { PresetProps } from './types'

/**
 * 通用兜底背景：三连拱券纸片。
 * 10 个地点都已有专门预设（D8 起）；它仍作为未知 / 未来地点的兜底，
 * 保证任何合法 SceneSpec 都有完整、不空的画面。
 */
export function GenericPreset({ theme }: PresetProps) {
  return (
    <g data-preset="generic">
      <rect x="104" y="64" width="1392" height="600" fill={theme.near} />
      <rect x="104" y="64" width="1392" height="120" fill={theme.far} opacity=".3" />
      <path
        d="M186 664V330Q186 236 336 236Q486 236 486 330V664ZM620 664V300Q620 180 800 180Q980 180 980 300V664ZM1114 664V330Q1114 236 1264 236Q1414 236 1414 330V664Z"
        fill={theme.mid}
      />
      <path
        d="M232 664V344Q232 284 336 284Q440 284 440 344V664ZM668 664V312Q668 228 800 228Q932 228 932 312V664ZM1160 664V344Q1160 284 1264 284Q1368 284 1368 344V664Z"
        fill={theme.far}
        opacity=".55"
      />
      <path d="M104 560H186M486 560H620M980 560H1114M1414 560H1496" stroke={theme.rim} strokeWidth="4" opacity=".25" fill="none" />
      <rect x="104" y="656" width="1392" height="8" fill={theme.rim} opacity=".2" />
    </g>
  )
}
