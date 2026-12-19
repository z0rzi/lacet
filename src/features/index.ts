import { ahead } from './ahead/ahead'
import { description } from './description/description'
import { distance } from './distance/distance'
import { effort } from './effort/effort'
import { elevation } from './elevation/elevation'
import type { FeatureDeclaration } from './feature'
import { pace } from './pace/pace'
import { people } from './people/people'
import { rating } from './rating/rating'
import { tags } from './tags/tags'
import { time } from './time/time'
import { weather } from './weather/weather'

// Offered here because effort's folder is closed to other code.
export { EFFORTS, type Effort } from './effort/effort'

// The app's features, each declared in its own folder, in the order the Features page lists them.
// The code is what is stored.
export const FEATURES = [time, distance, pace, elevation, ahead, effort, rating, weather, description, people, tags] as const

export type Feature = (typeof FEATURES)[number]

type SwitchableFeature = Extract<Feature, { hasSwitch: true }>

export type FeatureCode = Feature['code']

export type SwitchableFeatureCode = SwitchableFeature['code']

export const SWITCHABLE_FEATURE_CODES: readonly SwitchableFeatureCode[] = FEATURES.filter(
  (f): f is SwitchableFeature => f.hasSwitch,
).map((f) => f.code)

// The features the walker turned on or off, each only while it differs from its default.
export type FeatureSwitches = Partial<Record<SwitchableFeatureCode, boolean>>

const BY_CODE = new Map<string, FeatureDeclaration>(FEATURES.map((f) => [f.code, f]))

export function featureInfo(code: FeatureCode): FeatureDeclaration {
  return BY_CODE.get(code)!
}

const isSwitchable = (code: FeatureCode): code is SwitchableFeatureCode => featureInfo(code).hasSwitch

export function featureIsOn(code: FeatureCode, switches: FeatureSwitches): boolean {
  if (!isSwitchable(code)) return true
  return switches[code] ?? featureInfo(code).startsOn
}

// A switch that would change nothing is not shown: a feature shows one once it has a field
// or a section.
export function showsSwitch(feature: Feature): feature is SwitchableFeature {
  return feature.hasSwitch && (feature.fields.length > 0 || feature.sections.length > 0)
}
