import { memo } from 'react'
import type { ComponentType } from 'react'
import type { Location } from '@shared/schema'
import { BusstopPreset } from './Busstop'
import { FrontierPreset } from './Frontier'
import { HallPreset } from './Hall'
import { LakePreset } from './Lake'
import { PavilionPreset } from './Pavilion'
import { ClassroomPreset } from './Classroom'
import { CorridorPreset } from './Corridor'
import { CourtyardPreset } from './Courtyard'
import { DormPreset } from './Dorm'
import { GatePreset } from './Gate'
import { GenericPreset } from './Generic'
import { LibraryPreset } from './Library'
import { RooftopPreset } from './Rooftop'
import { StairwellPreset } from './Stairwell'
import { StudioPreset } from './Studio'
import type { PresetProps } from './types'

/** 全部 14 个地点各有专门预设（D4 的 6 个 + D8 补齐的 4 个 + D19 课堂文史 4 个）。 */
export const PRESET_LOCATIONS: readonly Location[] = [
  'rooftop',
  'classroom',
  'corridor',
  'dorm',
  'studio',
  'stairwell',
  'courtyard',
  'library',
  'gate',
  'busstop',
  'pavilion',
  'lake',
  'frontier',
  'hall',
]

const PRESETS: Partial<Record<Location, ComponentType<PresetProps>>> = {
  rooftop: RooftopPreset,
  classroom: ClassroomPreset,
  corridor: CorridorPreset,
  dorm: DormPreset,
  studio: StudioPreset,
  stairwell: StairwellPreset,
  courtyard: CourtyardPreset,
  library: LibraryPreset,
  gate: GatePreset,
  busstop: BusstopPreset,
  pavilion: PavilionPreset,
  lake: LakePreset,
  frontier: FrontierPreset,
  hall: HallPreset,
}

export interface LocationPresetProps {
  location: Location
  theme: PresetProps['theme']
  seed: number
}

/** 按 location 取背景预设；未知地点走通用拱券兜底。 */
export const LocationPreset = memo(function LocationPreset({ location, theme, seed }: LocationPresetProps) {
  const Preset = PRESETS[location] ?? GenericPreset
  return <Preset theme={theme} seed={seed} />
})
