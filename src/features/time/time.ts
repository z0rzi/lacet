import type { FeatureDeclaration } from '../feature'

export const time = {
  code: 'time',
  name: 'Time',
  icon: 'time-outline',
  description: 'How long each outing lasted.',
  hasSwitch: false,
  startsOn: true,
  fields: [],
  sections: [],
} as const satisfies FeatureDeclaration
