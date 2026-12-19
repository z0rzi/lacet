import type { ComponentType } from 'react'
import type { SectionComponent } from '../card/sectionProps'
import { FEATURES, type Feature, type FeatureCode } from '.'
import { aheadComponents } from './ahead/components'
import { descriptionComponents } from './description/components'
import { elevationComponents } from './elevation/components'
import type { FeatureDeclaration, FeaturePageProps } from './feature'
import type { FeatureComponents } from './featureComponents'
import { peopleComponents } from './people/components'
import { tagsComponents } from './tags/components'

type WithSections = Extract<Feature, { sections: readonly [unknown, ...unknown[]] }>

// A feature that declares a section has an entry, which gives each one's component.
type ComponentsByCode = { readonly [F in WithSections as F['code']]: FeatureComponents<F> } & {
  readonly [F in Exclude<Feature, WithSections> as F['code']]?: FeatureComponents<F>
}

// Each folder's components file, by its feature's code. Only the screens read it: the feature list
// (./index.ts) never does, so neither does the data layer.
const COMPONENTS = {
  elevation: elevationComponents,
  ahead: aheadComponents,
  description: descriptionComponents,
  people: peopleComponents,
  tags: tagsComponents,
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

type FeatureSectionCode = Feature['sections'][number]['code']

// The component of each section a feature declares, by the section's code, for the cards.
export const featureSections = Object.fromEntries(
  Object.values(COMPONENTS).flatMap((components) => ('sections' in components ? Object.entries(components.sections) : [])),
  // ComponentsByCode holds every feature to the sections it declares, which tsc cannot follow through entries.
) as Record<FeatureSectionCode, SectionComponent>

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
