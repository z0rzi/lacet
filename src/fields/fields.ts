import { effortField } from '../activities/effort'
import { featureInfo, featureIsOn, type FeatureCode, type FeatureIcon, type FeatureSwitches } from '../features/features'
import { readSomeEnumValue, someEnumField, type EnumValue, type SomeEnumField } from './enumValue'
import { distinctNames } from '../data/namedLinks/nameKey'
import {
  byLinks, readFieldValues, STORED_FIELDS, type FieldColumns, type FieldValues, type LinksValues, type StoredField,
  type StoredFields,
} from './storedFields'

// How each field of the registry (./storedFields.ts) is asked and shown, each while its feature is
// on. Input and display are each one kind among those its storage can hold: a column holds one
// value, a links field a list of names. A new kind of field is one more member.
export type ColumnInput = { kind: 'enum'; field: SomeEnumField } | { kind: 'text'; multiline: boolean }

type ColumnDisplay = { kind: 'badge'; field: SomeEnumField } | { kind: 'description' }

export type LinksInput = { kind: 'names' }

type LinksDisplay = { kind: 'names' }

interface Presentation<Input, Display> {
  feature: FeatureCode
  label: string
  input: Input
  display: Display
}

type ColumnPresentation = Presentation<ColumnInput, ColumnDisplay>

type LinksPresentation = Presentation<LinksInput, LinksDisplay>

type PresentationOf<F extends StoredField> = F extends { storage: 'column' } ? ColumnPresentation : LinksPresentation

const effort = someEnumField(effortField)

const PRESENTATION = {
  effort: {
    feature: 'effort',
    label: 'Effort',
    input: { kind: 'enum', field: effort },
    display: { kind: 'badge', field: effort },
  },
  description: {
    feature: 'description',
    label: 'Description',
    input: { kind: 'text', multiline: true },
    display: { kind: 'description' },
  },
  people: {
    feature: 'people',
    label: 'Who was there',
    input: { kind: 'names' },
    display: { kind: 'names' },
  },
} as const satisfies { [F in StoredField as F['code']]: PresentationOf<F> }

type Presented<F extends StoredField> = F extends StoredField ? F & PresentationOf<F> : never

type Field = Presented<StoredField>

// The two branches are one spread: each narrows the code to its storage's, so tsc pairs the field
// with a presentation its storage holds.
const presented = (stored: StoredField): Field =>
  stored.storage === 'column' ? { ...stored, ...PRESENTATION[stored.code] } : { ...stored, ...PRESENTATION[stored.code] }

// The values an activity keeps beside its name and sport, in the order the save form asks them.
export const FIELDS: readonly Field[] = STORED_FIELDS.map(presented)

// The fields whose feature is on, in the registry's order: what a save form asks and an activity shows.
export function fieldsOn(switches: FeatureSwitches): Field[] {
  return FIELDS.filter((field) => featureIsOn(field.feature, switches))
}

// A links field's names, under the field's label and its feature's icon.
interface ShownNames {
  label: string
  icon: FeatureIcon
  names: readonly string[]
}

interface ActivityShows {
  badges: EnumValue[]
  description: string | null
  names: ShownNames | null
  // Who was there in one line of a row: two names at most, then the count of the others.
  withLine: string | null
}

const LINE_NAMES = 2

function withLine(names: readonly string[]): string {
  const others = names.length - LINE_NAMES
  return `with ${names.slice(0, LINE_NAMES).join(', ')}${others > 0 ? ` +${others}` : ''}`
}

// What an activity shows of its field values: a field whose feature is off, without a value, or
// whose stored code its field does not know, gives nothing.
export function activityShows(values: StoredFields & LinksValues, switches: FeatureSwitches): ActivityShows {
  const shows: ActivityShows = { badges: [], description: null, names: null, withLine: null }
  for (const field of fieldsOn(switches)) {
    if (field.storage === 'links') {
      const names = values[field.code]
      if (names.length === 0) continue
      switch (field.display.kind) {
        case 'names':
          shows.names = { label: field.label, icon: featureInfo(field.feature).icon, names }
          shows.withLine = withLine(names)
          break
      }
      continue
    }
    const value = values[field.column] ?? null
    if (value === null) continue
    switch (field.display.kind) {
      case 'badge': {
        const badge = readSomeEnumValue(field.display.field, value)
        if (badge) shows.badges.push(badge)
        break
      }
      case 'description':
        shows.description = value
        break
    }
  }
  return shows
}

const blankAsNone = (text: string | null | undefined): string | null => {
  const trimmed = text?.trim() ?? ''
  return trimmed.length > 0 ? trimmed : null
}

function enteredValue(input: ColumnInput, entered: string | null | undefined): string | null {
  switch (input.kind) {
    case 'enum':
      return entered ?? null
    case 'text':
      return blankAsNone(entered)
  }
}

// What a save form holds of its fields, by kind: a column field's text or none, a links field's
// names. A field absent is one nothing was entered for.
export type EnteredValues = Readonly<Partial<FieldColumns & LinksValues>>

// The fields' values a save form gives from what was entered; a field not asked, or left empty, is
// saved as none, and a links field with no names.
export function savedFieldValues(entered: EnteredValues, switches: FeatureSwitches): FieldValues {
  const asked = fieldsOn(switches)
  const columns = asked.flatMap((field) =>
    field.storage === 'column' ? [[field.column, enteredValue(field.input, entered[field.column])]] : [],
  )
  const askedLinks = new Set(asked.flatMap((field) => (field.storage === 'links' ? [field.code] : [])))
  return readFieldValues(
    Object.fromEntries(columns),
    byLinks((field) => (askedLinks.has(field.code) ? distinctNames(entered[field.code] ?? []) : [])),
  )
}
