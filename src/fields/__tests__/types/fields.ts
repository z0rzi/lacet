import { savedFieldValues, type EnteredValues } from '../../fields'
import type { FieldValues, NamedLinksPairCode } from '../../storedFields'

// What tsc accepts and refuses of the types derived from the features' fields. `tsc --noEmit` is the
// test: jest does not collect this folder.

export const readColumn = (values: FieldValues) => values.comments

// @ts-expect-error a misspelt column
export const readMisspeltColumn = (values: FieldValues) => values.comment

export const entered: EnteredValues = { comments: 'Muddy', people: ['Ana'] }

// @ts-expect-error a misspelt column
export const enteredMisspeltColumn: EnteredValues = { comment: 'Muddy' }

export const savedColumn = savedFieldValues({}, {}).effort

// @ts-expect-error an unknown key
export const savedUnknownKey = savedFieldValues({}, {}).efort

export const pairCode: NamedLinksPairCode = 'companions'

// @ts-expect-error the field's code is not its pair's
export const fieldCodeAsPairCode: NamedLinksPairCode = 'people'
