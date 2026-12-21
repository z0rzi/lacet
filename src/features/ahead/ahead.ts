import type { FeatureDeclaration } from '../feature'
import { aheadLineHeight } from './aheadGeometry'

export const ahead = {
  code: 'ahead',
  name: 'Ahead',
  icon: 'flag-outline',
  description: 'What is left of a trail, and its next climb.',
  hasSwitch: true,
  startsOn: true,
  fields: [],
  sections: [{ code: 'ahead', name: 'Ahead', needs: 'trail-ahead', headHeight: aheadLineHeight }],
} as const satisfies FeatureDeclaration
