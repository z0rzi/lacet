import type { MaterialCommunityIcons } from '@expo/vector-icons'
import type { EnumField } from '../components/enumField'
import type { PaceSpeedMode } from '../settings/paceSpeedMode'

// A sport is a set of settings, read as values and never compared to its code outside this file
// (ADR 0005, enforced by src/architecture/sportCodes.ts). The code is what is stored.
interface SportInfo {
  code: string
  name: string
  titleForm: string
  icon: keyof typeof MaterialCommunityIcons.glyphMap
  // The speed on the flat the estimate starts from with no history, 'tobler' for Tobler's own
  // (about 5 km/h); none where Tobler's walking formula does not describe the sport.
  startingFlatKmh: number | 'tobler' | null
  defaultPaceSpeed: PaceSpeedMode
}

const SPORTS = [
  { code: 'walk', name: 'Walk', titleForm: 'Walking', icon: 'walk', startingFlatKmh: 5, defaultPaceSpeed: 'pace' },
  { code: 'hike', name: 'Hike', titleForm: 'Hiking', icon: 'hiking', startingFlatKmh: 'tobler', defaultPaceSpeed: 'pace' },
  { code: 'run', name: 'Run', titleForm: 'Running', icon: 'run', startingFlatKmh: 10, defaultPaceSpeed: 'pace' },
  { code: 'trail-run', name: 'Trail run', titleForm: 'Trail running', icon: 'run-fast', startingFlatKmh: 8.5, defaultPaceSpeed: 'pace' },
  { code: 'ride', name: 'Ride', titleForm: 'Riding', icon: 'bike', startingFlatKmh: null, defaultPaceSpeed: 'speed' },
] as const satisfies readonly SportInfo[]

export type Sport = (typeof SPORTS)[number]['code']

export const SPORT_CODES: readonly Sport[] = SPORTS.map((s) => s.code)

export const DEFAULT_SPORT: Sport = 'hike'

const BY_CODE = new Map<string, SportInfo>(SPORTS.map((s) => [s.code, s]))

const isSport = (value: string): value is Sport => BY_CODE.has(value)

export function sportInfo(sport: Sport): SportInfo {
  return BY_CODE.get(sport)!
}

// A stored value that is not one of the codes reads as the default sport.
export function readSport(stored: string): Sport {
  return isSport(stored) ? stored : DEFAULT_SPORT
}

export const sportField: EnumField<Sport> = {
  name: 'Sport',
  values: SPORT_CODES,
  label: (sport) => sportInfo(sport).name,
  color: (_sport, colors) => colors.controlAccent,
  icon: (sport) => sportInfo(sport).icon,
}
