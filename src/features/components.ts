import { FEATURES, type FeatureCode } from '.'
import type { FeatureComponents, FeatureDeclaration } from './feature'
import { peopleComponents } from './people/components'

// Each folder's components file, by its feature's code. Only the screens read it: the feature list
// (./index.ts) never does, so neither does the data layer.
const COMPONENTS = {
  people: peopleComponents,
} satisfies { readonly [C in FeatureCode]?: FeatureComponents }

// The codes of the features with a page.
export type FeaturePageCode = keyof typeof COMPONENTS

export function hasFeaturePage(code: FeatureCode): code is FeaturePageCode {
  return Object.hasOwn(COMPONENTS, code)
}

interface FeaturePage {
  title: string
  feature: FeatureDeclaration
  page: FeatureComponents['page']
}

// The page a feature's code opens, under the feature's name: none for an unknown code or a feature
// without a page.
export function featurePage(code: string): FeaturePage | null {
  const feature = FEATURES.find((f) => f.code === code)
  if (!feature || !hasFeaturePage(feature.code)) return null
  return { title: feature.name, feature, page: COMPONENTS[feature.code].page }
}
