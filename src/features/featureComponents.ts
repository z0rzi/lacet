import type { ComponentType } from 'react'
import type { SectionComponent } from '../card/sectionProps'
import type { FeatureDeclaration, FeaturePageProps } from './feature'

type SectionCodeOf<F extends FeatureDeclaration> = F['sections'][number]['code']

// The component of each section the feature declares, and of no other.
type SectionsOf<F extends FeatureDeclaration> = [SectionCodeOf<F>] extends [never]
  ? { sections?: never }
  : { sections: { readonly [C in SectionCodeOf<F>]: SectionComponent } }

// A feature's own components, gathered by its folder's components file and, from there, by the
// components list (./components.ts). Apart from the declaration's shape (./feature.ts): a section's
// component takes the card's subject, whose types are read from the declarations.
export type FeatureComponents<F extends FeatureDeclaration> = SectionsOf<F> & {
  // Its settings page, which its row on the Features page opens, whether it is on or off.
  page?: ComponentType<FeaturePageProps>
}
