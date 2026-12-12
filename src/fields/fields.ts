import { FEATURES, featureIsOn, type FeatureSwitches } from '../features'
import type { FeatureIcon } from '../features/feature'
import { readSomeEnumValue, type EnumValue } from './enumValue'
import type { ColumnInput } from './field'
import { distinctNames } from '../data/namedLinks/nameKey'
import {
  byLinks, fieldsOf, readFieldValues, type Field, type FieldColumns, type FieldValues, type LinksValues, type StoredFields,
} from './storedFields'

// How the fields are asked and shown, each while its feature is on, as each declares it (./field.ts).

const featuresOn = (switches: FeatureSwitches) => FEATURES.filter((feature) => featureIsOn(feature.code, switches))

// The fields whose feature is on, in the feature list's order: what a save form asks and an activity shows.
export function fieldsOn(switches: FeatureSwitches): Field[] {
  return featuresOn(switches).flatMap(fieldsOf)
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
  for (const feature of featuresOn(switches)) {
    for (const field of feature.fields) {
      if (field.storage === 'links') {
        const names = values[field.code]
        if (names.length === 0) continue
        switch (field.display.kind) {
          case 'names':
            shows.names = { label: field.label, icon: feature.icon, names }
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
