import type { FeatureDeclaration } from '../feature'

export const description = {
  code: 'description',
  name: 'Description',
  icon: 'reader-outline',
  description: 'A few words about an outing, asked when you save it.',
  hasSwitch: true,
  startsOn: true,
  fields: [
    {
      code: 'description',
      storage: 'column',
      column: 'comments',
      columnType: 'text',
      value: { kind: 'text' },
      label: 'Description',
      input: { kind: 'text', multiline: true },
      display: { kind: 'description' },
    },
  ],
  sections: [{ code: 'description', name: 'Description', needs: null, headHeight: null }],
} as const satisfies FeatureDeclaration
