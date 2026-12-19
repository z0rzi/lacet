import type { Effort, FeatureSwitches, SwitchableFeatureCode } from '../..'
import type { FeaturePageCode } from '../../components'
import type { FeatureDeclaration } from '../../feature'

// What tsc accepts and refuses of a feature's declaration and of the types derived from the two lists.
// `tsc --noEmit` is the test: jest does not collect this folder.

const FEATURE = { code: 'notes', name: 'Notes', icon: 'flag-outline', description: 'Notes.', hasSwitch: true, startsOn: true, sections: [] } as const

const TEXT_INPUT = { kind: 'text', multiline: false } as const
const NAMES_INPUT = { kind: 'names' } as const

const TEXT_COLUMN = {
  code: 'notes', storage: 'column', column: 'notes', columnType: 'text', value: { kind: 'text' }, label: 'Notes', display: { kind: 'description' },
} as const

const STARS_COLUMN = {
  code: 'stars', storage: 'column', column: 'stars', columnType: 'integer', value: { kind: 'stars', count: 5 }, label: 'Stars', display: { kind: 'stars' },
} as const

// A names field with no word opening a line on a row.
const LINKS = {
  code: 'dogs', storage: 'links', pair: 'dogs', label: 'Dogs', noun: { one: 'dog', several: 'dogs' }, display: { kind: 'names', rowWord: null },
} as const

export const everyFieldShape = {
  ...FEATURE,
  fields: [{ ...TEXT_COLUMN, input: TEXT_INPUT }, { ...STARS_COLUMN, input: { kind: 'stars' } }, { ...LINKS, input: NAMES_INPUT }],
} as const satisfies FeatureDeclaration

const { storage: _column, ...COLUMN_WITHOUT_STORAGE } = TEXT_COLUMN
const { storage: _links, ...LINKS_WITHOUT_STORAGE } = LINKS
const { noun: _noun, ...LINKS_WITHOUT_NOUN } = LINKS

// @ts-expect-error a column field without its storage
export const columnWithoutStorage = { ...FEATURE, fields: [{ ...COLUMN_WITHOUT_STORAGE, input: TEXT_INPUT }] } as const satisfies FeatureDeclaration

// @ts-expect-error a links field without its storage
export const linksWithoutStorage = { ...FEATURE, fields: [{ ...LINKS_WITHOUT_STORAGE, input: NAMES_INPUT }] } as const satisfies FeatureDeclaration

// @ts-expect-error a links field that does not say what one name is called
export const linksWithoutNoun = { ...FEATURE, fields: [{ ...LINKS_WITHOUT_NOUN, input: NAMES_INPUT }] } as const satisfies FeatureDeclaration

// @ts-expect-error a text column field given a links input
export const textColumnWithLinksInput = { ...FEATURE, fields: [{ ...TEXT_COLUMN, input: NAMES_INPUT }] } as const satisfies FeatureDeclaration

// @ts-expect-error an integer column field given a links input
export const integerColumnWithLinksInput = { ...FEATURE, fields: [{ ...STARS_COLUMN, input: NAMES_INPUT }] } as const satisfies FeatureDeclaration

export const effort: Effort = 'easy'

// @ts-expect-error a label is not an effort
export const effortLabel: Effort = 'Easy'

export const switchableCode: SwitchableFeatureCode = 'people'

// @ts-expect-error Time has no switch
export const codeWithoutSwitch: SwitchableFeatureCode = 'time'

export const switches: FeatureSwitches = { people: false }

// @ts-expect-error Time has no switch
export const storedUnswitchableCode: FeatureSwitches = { time: false }

export const pageCode: FeaturePageCode = 'people'

// @ts-expect-error Elevation has a component, and no page
export const codeWithoutPage: FeaturePageCode = 'elevation'
