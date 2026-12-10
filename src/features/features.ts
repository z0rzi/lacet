import type { Ionicons } from '@expo/vector-icons'

// What a feature brings to the app; a field names the registry's entry by its code
// (src/fields/storedFields.ts, held to this list by src/fields/__tests__/fields.test.ts).
type FeatureOutput = { kind: 'field'; field: string }

// A feature's icon, which stands for it wherever its output shows.
export type FeatureIcon = keyof typeof Ionicons.glyphMap

interface FeatureInfo {
  code: string
  name: string
  icon: FeatureIcon
  description: string
  hasSwitch: boolean
  startsOn: boolean
  outputs: readonly FeatureOutput[]
  // Whether its row opens a page of its own, reachable with the feature off too.
  hasPage: boolean
}

// The app's features, in the order the Features page lists them. The code is what is stored.
export const FEATURES = [
  {
    code: 'time',
    name: 'Time',
    icon: 'time-outline',
    description: 'How long each outing lasted.',
    hasSwitch: false,
    startsOn: true,
    outputs: [],
    hasPage: false,
  },
  {
    code: 'distance',
    name: 'Distance',
    icon: 'footsteps-outline',
    description: 'How far each outing went.',
    hasSwitch: false,
    startsOn: true,
    outputs: [],
    hasPage: false,
  },
  {
    code: 'pace',
    name: 'Pace',
    icon: 'speedometer-outline',
    description: 'Your pace or your speed while moving.',
    hasSwitch: true,
    startsOn: true,
    outputs: [],
    hasPage: false,
  },
  {
    code: 'elevation',
    name: 'Elevation',
    icon: 'trending-up-outline',
    description: 'The elevation graph, and the height climbed and descended.',
    hasSwitch: true,
    startsOn: true,
    outputs: [],
    hasPage: false,
  },
  {
    code: 'ahead',
    name: 'Ahead',
    icon: 'flag-outline',
    description: 'What is left of a trail, and its next climb.',
    hasSwitch: true,
    startsOn: true,
    outputs: [],
    hasPage: false,
  },
  {
    code: 'effort',
    name: 'Effort',
    icon: 'barbell-outline',
    description: 'How hard an outing felt, asked when you save it.',
    hasSwitch: true,
    startsOn: true,
    outputs: [{ kind: 'field', field: 'effort' }],
    hasPage: false,
  },
  {
    code: 'description',
    name: 'Description',
    icon: 'reader-outline',
    description: 'A few words about an outing, asked when you save it.',
    hasSwitch: true,
    startsOn: true,
    outputs: [{ kind: 'field', field: 'description' }],
    hasPage: false,
  },
  {
    code: 'people',
    name: 'People',
    icon: 'people-outline',
    description: 'Who was there on an outing, asked when you save it.',
    hasSwitch: true,
    startsOn: true,
    outputs: [{ kind: 'field', field: 'people' }],
    hasPage: true,
  },
] as const satisfies readonly FeatureInfo[]

export type Feature = (typeof FEATURES)[number]

type SwitchableFeature = Extract<Feature, { hasSwitch: true }>

type PagedFeature = Extract<Feature, { hasPage: true }>

export type FeatureCode = Feature['code']

export type SwitchableFeatureCode = SwitchableFeature['code']

// A feature whose row opens its page, the settings route of the same name.
export type PagedFeatureCode = PagedFeature['code']

export const SWITCHABLE_FEATURE_CODES: readonly SwitchableFeatureCode[] = FEATURES.filter(
  (f): f is SwitchableFeature => f.hasSwitch,
).map((f) => f.code)

// The features the walker turned on or off, each only while it differs from its default.
export type FeatureSwitches = Partial<Record<SwitchableFeatureCode, boolean>>

const BY_CODE = new Map<string, FeatureInfo>(FEATURES.map((f) => [f.code, f]))

export function featureInfo(code: FeatureCode): FeatureInfo {
  return BY_CODE.get(code)!
}

const isSwitchable = (code: FeatureCode): code is SwitchableFeatureCode => featureInfo(code).hasSwitch

export function featureIsOn(code: FeatureCode, switches: FeatureSwitches): boolean {
  if (!isSwitchable(code)) return true
  return switches[code] ?? featureInfo(code).startsOn
}

// A switch that would change nothing is not shown: a feature shows one once it has an output.
export function showsSwitch(feature: Feature): feature is SwitchableFeature {
  return feature.hasSwitch && feature.outputs.length > 0
}

export function hasPage(feature: Feature): feature is PagedFeature {
  return feature.hasPage
}
