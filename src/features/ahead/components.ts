import type { FeatureComponents } from '../featureComponents'
import type { ahead } from './ahead'
import { AheadSection } from './AheadSection'

export const aheadComponents = {
  sections: { ahead: AheadSection },
} satisfies FeatureComponents<typeof ahead>
