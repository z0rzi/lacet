import { FEATURES, type Feature } from '../features'
import type { ColumnFieldDeclaration, ColumnTypes } from './field'
import { readStars } from './starsValue'

// The fields as the activity stores them: the features' fields, read through their storage (./field.ts).
// The data layer reads and writes the fields through this part of the registry; how a field is asked
// and shown builds on it in ./fields.ts. Neither loads a component, so the data layer may load either
// (its gate: src/architecture/dataLayerReach.ts).

export type Field = Feature['fields'][number]

// A feature's fields as one element type: flatMap cannot infer one from each feature's own fields tuple.
export const fieldsOf = (feature: Feature): readonly Field[] => feature.fields

// Every field, whatever the switches, in the feature list's order.
export const FIELDS: readonly Field[] = FEATURES.flatMap(fieldsOf)

export type ColumnField = Extract<Field, { storage: 'column' }>

export type LinksField = Extract<Field, { storage: 'links' }>

type FieldColumn = ColumnField['column']

type LinksFieldCode = LinksField['code']

export type NamedLinksPairCode = LinksField['pair']

const isColumnField = (field: Field): field is ColumnField => field.storage === 'column'

const isLinksField = (field: Field): field is LinksField => field.storage === 'links'

export const COLUMN_FIELDS: readonly ColumnField[] = FIELDS.filter(isColumnField)

export const LINKS_FIELDS: readonly LinksField[] = FIELDS.filter(isLinksField)

// An enum field's value is one of its codes; any other field's, what its column type holds.
type ValueOf<F extends ColumnField> = F['value'] extends { kind: 'enum'; codes: readonly (infer C)[] } ? C : ColumnTypes[F['columnType']]

type ColumnValues = { [F in ColumnField as F['column']]: ValueOf<F> | null }

// The links fields' names, keyed by the field's code: none is an empty list.
export type LinksValues = { [F in LinksField as F['code']]: readonly string[] }

// An activity's field values: a column field's is none when none was given, or when the stored
// code is not one of its field's.
export type FieldValues = ColumnValues & LinksValues

// The column fields' values as their columns hold them.
export type FieldColumns = { [F in ColumnField as F['column']]: ColumnTypes[F['columnType']] | null }

// A holder of some of the column fields' columns; a field absent is one it does not carry.
export type StoredFields = Readonly<Partial<FieldColumns>>

function keyed<F, K extends string, V>(fields: readonly F[], keyOf: (field: F) => K, valueOf: (field: F) => V): Record<K, V> {
  // Built from the registry's own fields, every one of them, which tsc cannot follow through entries.
  return Object.fromEntries(fields.map((field) => [keyOf(field), valueOf(field)])) as Record<K, V>
}

// One value per column field, under its column.
function byColumn<V>(valueOf: (field: ColumnField) => V): Record<FieldColumn, V> {
  return keyed(COLUMN_FIELDS, (field) => field.column, valueOf)
}

// A table's columns of the column fields, each under its own type.
export function fieldColumnsOf<T extends Record<FieldColumn, unknown>>(table: T): Pick<T, FieldColumn> {
  // Each field's own column of the table, which tsc cannot follow through byColumn.
  return byColumn((field) => table[field.column]) as Pick<T, FieldColumn>
}

// The links field each named-links pair stores, which declares what one of its names is called.
export const LINKS_FIELD_OF_PAIR: Record<NamedLinksPairCode, LinksField> = keyed(LINKS_FIELDS, (field) => field.pair, (field) => field)

// What one name of a links field is called: "companion", "tag".
export type NameNoun = LinksField['noun']['one']

// The links field each word for one name calls its names by.
export const LINKS_FIELD_OF_NOUN: Record<NameNoun, LinksField> = keyed(LINKS_FIELDS, (field) => field.noun.one, (field) => field)

// One value per links field, under its code.
export function byLinks<V>(valueOf: (field: LinksField) => V): Record<LinksFieldCode, V> {
  return keyed(LINKS_FIELDS, (field) => field.code, valueOf)
}

type ColumnValue = ColumnTypes[keyof ColumnTypes]

function readValue(field: ColumnFieldDeclaration, stored: ColumnValue | null | undefined): ColumnValue | null {
  if (stored === null || stored === undefined) return null
  switch (field.value.kind) {
    case 'enum':
      return field.value.codes.find((code) => code === stored) ?? null
    case 'text':
      return typeof stored === 'string' ? stored : null
    case 'stars':
      return readStars(field.value, stored)
  }
}

function expected(field: ColumnFieldDeclaration): string {
  switch (field.value.kind) {
    case 'enum':
      return `one of ${field.value.codes.join(', ')}`
    case 'text':
      return 'text'
    case 'stars':
      return `a whole number from 1 to ${field.value.count}`
  }
}

// The fields' values: each column field read by its kind, a stored code its field does not know, or
// a rating out of its stars, reading as none, beside the names the data layer read from the links.
export function readFieldValues(stored: StoredFields, links: LinksValues): FieldValues {
  // Each column holds what its own field's kind reads, which tsc cannot follow through byColumn.
  const columns = byColumn((field) => readValue(field, stored[field.column])) as ColumnValues
  return { ...columns, ...links }
}

// The column fields' values as their columns store them. A value its field would not read back, a
// code not one of its enum field's or a rating out of its stars, is refused; free text never is.
export function writeFieldValues(values: StoredFields): FieldColumns {
  // Each column is given back the value its own field holds, which tsc cannot follow through byColumn.
  return byColumn((field) => {
    const value = values[field.column] ?? null
    if (value !== null && readValue(field, value) === null) {
      throw new Error(`${field.code} must be ${expected(field)}, not ${value}`)
    }
    return value
  }) as FieldColumns
}
