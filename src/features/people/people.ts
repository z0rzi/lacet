import type { FeatureDeclaration } from '../feature'

export const people = {
  code: 'people',
  name: 'People',
  icon: 'people-outline',
  description: 'Who was there on an outing, asked when you save it.',
  hasSwitch: true,
  startsOn: true,
  fields: [
    {
      code: 'people',
      storage: 'links',
      pair: 'companions',
      label: 'Who was there',
      noun: { one: 'companion', several: 'companions' },
      input: { kind: 'names' },
      display: { kind: 'names', rowWord: 'with' },
    },
  ],
  sections: [{ code: 'people', name: 'Who was there', needs: 'saved-activity', headHeight: null }],
} as const satisfies FeatureDeclaration
