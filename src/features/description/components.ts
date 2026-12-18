import type { FeatureComponents } from '../featureComponents'
import type { description } from './description'
import { DescriptionSection } from './DescriptionSection'

export const descriptionComponents = {
  sections: { description: DescriptionSection },
} satisfies FeatureComponents<typeof description>
