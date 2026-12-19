import type { FeatureComponents } from '../featureComponents'
import type { elevation } from './elevation'
import { ElevationPage } from './ElevationPage'
import { ElevationSection } from './ElevationSection'

export const elevationComponents = {
  page: ElevationPage,
  sections: { 'elevation-graph': ElevationSection },
} satisfies FeatureComponents<typeof elevation>
