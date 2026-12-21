import type { FeatureDeclaration } from '../feature'

export const tags = {
  code: 'tags',
  name: 'Tags',
  icon: 'pricetag-outline',
  description: 'Words of your own for an outing, asked when you save it.',
  hasSwitch: true,
  startsOn: false,
  fields: [
    {
      code: 'tags',
      storage: 'links',
      pair: 'tags',
      label: 'Tags',
      noun: { one: 'tag', several: 'tags' },
      input: { kind: 'names' },
      display: { kind: 'names', rowWord: null },
    },
  ],
  sections: [{ code: 'tags', name: 'Tags', needs: 'saved-activity', headHeight: null }],
} as const satisfies FeatureDeclaration
