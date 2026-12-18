import type { FeatureDeclaration } from '../feature'

export const rating = {
  code: 'rating',
  name: 'Rating',
  icon: 'star-outline',
  description: 'How much you liked an outing, out of five stars, asked when you save it.',
  hasSwitch: true,
  startsOn: true,
  fields: [
    {
      code: 'rating',
      storage: 'column',
      column: 'rating',
      columnType: 'integer',
      value: { kind: 'stars', count: 5 },
      label: 'Rating',
      input: { kind: 'stars' },
      display: { kind: 'stars' },
    },
  ],
  sections: [],
} as const satisfies FeatureDeclaration
