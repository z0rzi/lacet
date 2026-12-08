import { effortField } from '../activities/effort'
import { featureIsOn, type FeatureCode, type FeatureSwitches } from '../features/features'
import { readSomeEnumValue, someEnumField, type EnumValue, type SomeEnumField } from './enumValue'
import {
  readFieldValues, STORED_FIELDS, type FieldValues, type StoredFieldCode, type StoredFields,
} from './storedFields'

// How each stored field (./storedFields.ts) is asked and shown, each while its feature is on. Input
// and display are each one kind among several: a new kind of field is one more member.
export type FieldInput = { kind: 'enum'; field: SomeEnumField } | { kind: 'text'; multiline: boolean }

type FieldDisplay = { kind: 'badge'; field: SomeEnumField } | { kind: 'description' }

interface FieldPresentation {
  feature: FeatureCode
  label: string
  input: FieldInput
  display: FieldDisplay
}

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
} as const satisfies Record<StoredFieldCode, FieldPresentation>

type Field = (typeof STORED_FIELDS)[number] & FieldPresentation

// The values an activity keeps beside its name and sport, in the order the save form asks them.
export const FIELDS: readonly Field[] = STORED_FIELDS.map((stored) => ({ ...stored, ...PRESENTATION[stored.code] }))

// The fields whose feature is on, in the registry's order: what a save form asks and an activity shows.
export function fieldsOn(switches: FeatureSwitches): Field[] {
  return FIELDS.filter((field) => featureIsOn(field.feature, switches))
}

interface ActivityShows {
  badges: EnumValue[]
  description: string | null
}

// What an activity shows of its fields: a field whose feature is off, without a value, or whose
// stored code its field does not know, gives nothing.
export function activityShows(stored: StoredFields, switches: FeatureSwitches): ActivityShows {
  const shows: ActivityShows = { badges: [], description: null }
  for (const field of fieldsOn(switches)) {
    const value = stored[field.column] ?? null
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

function enteredValue(input: FieldInput, entered: string | null | undefined): string | null {
  switch (input.kind) {
    case 'enum':
      return entered ?? null
    case 'text':
      return blankAsNone(entered)
  }
}

// The fields' values a save form gives; a field not asked, or left empty, is saved as none.
export function savedFieldValues(entered: StoredFields, switches: FeatureSwitches): FieldValues {
  const asked = fieldsOn(switches).map((field) => [field.column, enteredValue(field.input, entered[field.column])])
  return readFieldValues(Object.fromEntries(asked))
}
