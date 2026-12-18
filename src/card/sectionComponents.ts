import { featureSections } from '../features/components'
import { LinkedActivitiesSection } from './LinkedActivitiesSection'
import type { SectionComponent } from './sectionProps'
import type { SectionCode } from './sections'
import { StatsSection } from './StatsSection'

// Each section's component: the features' from the components list, the others beside the card.
export const SECTION_COMPONENTS: Readonly<Record<SectionCode, SectionComponent>> = {
  ...featureSections,
  stats: StatsSection,
  'linked-activities': LinkedActivitiesSection,
}
