import type { FeatureDeclaration } from '../feature'

export const elevation = {
  code: 'elevation',
  name: 'Elevation',
  icon: 'trending-up-outline',
  description: 'The elevation graph, and the height climbed and descended.',
  hasSwitch: true,
  startsOn: true,
  fields: [],
} as const satisfies FeatureDeclaration
