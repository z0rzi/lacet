import type { FeatureDeclaration } from '../feature'

export const distance = {
  code: 'distance',
  name: 'Distance',
  icon: 'footsteps-outline',
  description: 'How far each outing went.',
  hasSwitch: false,
  startsOn: true,
  fields: [],
} as const satisfies FeatureDeclaration
