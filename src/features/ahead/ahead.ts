import type { FeatureDeclaration } from '../feature'

export const ahead = {
  code: 'ahead',
  name: 'Ahead',
  icon: 'flag-outline',
  description: 'What is left of a trail, and its next climb.',
  hasSwitch: true,
  startsOn: true,
  fields: [],
} as const satisfies FeatureDeclaration
