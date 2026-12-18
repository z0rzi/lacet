import type { FeatureDeclaration } from '../feature'

export const distance = {
  code: 'distance',
  name: 'Distance',
  icon: 'footsteps-outline',
  description: 'How far each outing went.',
  hasSwitch: false,
  startsOn: true,
  fields: [],
  sections: [],
} as const satisfies FeatureDeclaration
