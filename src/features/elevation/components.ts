import type { FeatureComponents } from '../featureComponents'
import type { elevation } from './elevation'
import { ElevationSection } from './ElevationSection'

export const elevationComponents = {
  sections: { 'elevation-graph': ElevationSection },
} satisfies FeatureComponents<typeof elevation>
