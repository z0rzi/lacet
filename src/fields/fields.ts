import { FEATURES, featureIsOn, type FeatureSwitches } from '../features'
import { averageStarsBadge, readEnumBadge, starsBadge, type Badge } from './badge'
import { averageStars, readStars } from './starsValue'
import { distinctNames } from '../data/namedLinks/nameKey'
import {
  byLinks, fieldsOf, readFieldValues, type ColumnField, type Field, type FieldColumns, type FieldValues, type LinksValues,
  type StoredFields,
} from './storedFields'

// How the fields are asked and shown, each while its feature is on, as each declares it (./field.ts).

// The fields whose feature is on, in the feature list's order: what a save form asks and an activity shows.
export function fieldsOn(switches: FeatureSwitches): Field[] {
  return FEATURES.filter((feature) => featureIsOn(feature.code, switches)).flatMap(fieldsOf)
}

interface ActivityShows {
  badges: Badge[]
  description: string | null
  // A names field's line on a row, opened by the word its display declares: two names at most, then
  // the count of the others. "with Ana, Ben +2" is People's.
  namesLine: string | null
}

const LINE_NAMES = 2

function namesLine(word: string, names: readonly string[]): string {
  const others = names.length - LINE_NAMES
  return `${word} ${names.slice(0, LINE_NAMES).join(', ')}${others > 0 ? ` +${others}` : ''}`
}

// What an activity shows of its field values: a field whose feature is off, without a value, or
// whose stored value its field does not read, gives nothing.
export function activityShows(values: StoredFields & LinksValues, switches: FeatureSwitches): ActivityShows {
  const shows: ActivityShows = { badges: [], description: null, namesLine: null }
  for (const field of fieldsOn(switches)) {
    if (field.storage === 'links') {
      const names = values[field.code]
      if (names.length === 0) continue
      switch (field.display.kind) {
        case 'names':
          if (field.display.rowWord !== null) shows.namesLine = namesLine(field.display.rowWord, names)
          break
      }
      continue
    }
    if (field.columnType === 'integer') {
      const stars = readStars(field.value, values[field.column])
      if (stars === null) continue
      switch (field.display.kind) {
        case 'stars':
          shows.badges.push(starsBadge(field, stars))
          break
      }
      continue
    }
    const value = values[field.column] ?? null
    if (value === null) continue
    switch (field.display.kind) {
      case 'badge': {
        const badge = readEnumBadge(field.display.field, value)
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

// What a trail shows of its family's field values (its linked activities'): a count of stars, the
// average of the members' that read as one. A field whose feature is off, no member with a value, or
// a kind with no average gives nothing.
export function trailShows(family: readonly StoredFields[], switches: FeatureSwitches): Badge[] {
  const badges: Badge[] = []
  for (const field of fieldsOn(switches)) {
    if (field.storage !== 'column' || field.columnType !== 'integer') continue
    switch (field.display.kind) {
      case 'stars': {
        const counts = family.flatMap((values) => readStars(field.value, values[field.column]) ?? [])
        const average = averageStars(counts)
        if (average !== null) badges.push(averageStarsBadge(field, average))
        break
      }
    }
  }
  return badges
}

const blankAsNone = (text: string | null | undefined): string | null => {
  const trimmed = text?.trim() ?? ''
  return trimmed.length > 0 ? trimmed : null
}

// What a save form holds of its fields, by kind: a column field's value as its column holds it or
// none, a links field's names. A field absent is one nothing was entered for.
export type EnteredValues = Readonly<Partial<FieldColumns & LinksValues>>

function enteredValue(field: ColumnField, entered: EnteredValues): FieldColumns[ColumnField['column']] {
  if (field.columnType === 'integer') {
    switch (field.input.kind) {
      case 'stars':
        return entered[field.column] ?? null
    }
  }
  switch (field.input.kind) {
    case 'enum':
      return entered[field.column] ?? null
    case 'text':
      return blankAsNone(entered[field.column])
  }
}

// The fields' values a save form gives from what was entered; a field not asked, or left empty, is
// saved as none, and a links field with no names.
export function savedFieldValues(entered: EnteredValues, switches: FeatureSwitches): FieldValues {
  const asked = fieldsOn(switches)
  const columns = asked.flatMap((field) =>
    field.storage === 'column' ? [[field.column, enteredValue(field, entered)]] : [],
  )
  const askedLinks = new Set(asked.flatMap((field) => (field.storage === 'links' ? [field.code] : [])))
  return readFieldValues(
    Object.fromEntries(columns),
    byLinks((field) => (askedLinks.has(field.code) ? distinctNames(entered[field.code] ?? []) : [])),
  )
}
