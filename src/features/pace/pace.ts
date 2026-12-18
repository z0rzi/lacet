import type { FeatureDeclaration } from '../feature'

export const pace = {
  code: 'pace',
  name: 'Pace',
  icon: 'speedometer-outline',
  description: 'Your pace or your speed while moving.',
  hasSwitch: true,
  startsOn: true,
  fields: [],
  sections: [],
} as const satisfies FeatureDeclaration
