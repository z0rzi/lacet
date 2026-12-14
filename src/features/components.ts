import type { ComponentType } from 'react'
import { FEATURES, type FeatureCode } from '.'
import { elevationComponents } from './elevation/components'
import type { FeatureComponents, FeatureDeclaration, FeaturePageProps } from './feature'
import { peopleComponents } from './people/components'

type ComponentsByCode = { readonly [C in FeatureCode]?: FeatureComponents }

// Each folder's components file, by its feature's code. Only the screens read it: the feature list
// (./index.ts) never does, so neither does the data layer.
const COMPONENTS = {
  elevation: elevationComponents,
  people: peopleComponents,
} satisfies ComponentsByCode

type Components = typeof COMPONENTS

// The codes of the features with a page.
export type FeaturePageCode = {
  [C in keyof Components]: Components[C] extends { page: unknown } ? C : never
}[keyof Components]

export function hasFeaturePage(code: FeatureCode): code is FeaturePageCode {
  const components: ComponentsByCode = COMPONENTS
  return components[code]?.page !== undefined
}

// The elevation graph and its fixed height, for the map card.
export const elevationGraph = COMPONENTS.elevation.graph

interface FeaturePage {
  title: string
  feature: FeatureDeclaration
  page: ComponentType<FeaturePageProps>
}

// The page a feature's code opens, under the feature's name: none for an unknown code or a feature
// without a page.
export function featurePage(code: string): FeaturePage | null {
  const feature = FEATURES.find((f) => f.code === code)
  if (!feature || !hasFeaturePage(feature.code)) return null
  return { title: feature.name, feature, page: COMPONENTS[feature.code].page }
}
