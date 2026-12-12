import { FEATURES, type Feature } from '../features'
import type { ColumnFieldDeclaration, ColumnTypes } from './field'

// The fields as the activity stores them: the features' fields, read through their storage (./field.ts).
// The data layer reads and writes the fields through this part of the registry; how a field is asked
// and shown builds on it in ./fields.ts. Neither loads a component, so the data layer may load either
// (its gate: src/architecture/dataLayerReach.ts).

export type Field = Feature['fields'][number]

// A feature's fields as one element type: flatMap cannot infer one from each feature's own fields tuple.
export const fieldsOf = (feature: Feature): readonly Field[] => feature.fields

// Every field, whatever the switches, in the feature list's order.
export const FIELDS: readonly Field[] = FEATURES.flatMap(fieldsOf)

type ColumnField = Extract<Field, { storage: 'column' }>

type LinksField = Extract<Field, { storage: 'links' }>

type FieldColumn = ColumnField['column']

type LinksFieldCode = LinksField['code']

export type NamedLinksPairCode = LinksField['pair']

const isColumnField = (field: Field): field is ColumnField => field.storage === 'column'

const isLinksField = (field: Field): field is LinksField => field.storage === 'links'

export const COLUMN_FIELDS: readonly ColumnField[] = FIELDS.filter(isColumnField)

export const LINKS_FIELDS: readonly LinksField[] = FIELDS.filter(isLinksField)

type ValueOf<V extends ColumnFieldDeclaration['value']> = V extends { kind: 'enum'; codes: readonly (infer C)[] } ? C : string

type ColumnValues = { [F in ColumnField as F['column']]: ValueOf<F['value']> | null }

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
export function byColumn<V>(valueOf: (field: ColumnField) => V): Record<FieldColumn, V> {
  return keyed(COLUMN_FIELDS, (field) => field.column, valueOf)
}

// One value per links field, under its code.
export function byLinks<V>(valueOf: (field: LinksField) => V): Record<LinksFieldCode, V> {
  return keyed(LINKS_FIELDS, (field) => field.code, valueOf)
}

function readValue(field: ColumnFieldDeclaration, stored: string | null | undefined): string | null {
  if (stored === null || stored === undefined) return null
  switch (field.value.kind) {
    case 'enum':
      return field.value.codes.find((code) => code === stored) ?? null
    case 'text':
      return stored
  }
}

// The fields' values: each column field read by its kind, a stored code its field does not know
// reading as none, beside the names the data layer read from the links.
export function readFieldValues(stored: StoredFields, links: LinksValues): FieldValues {
  // Each column holds what its own field's kind reads, which tsc cannot follow through byColumn.
  const columns = byColumn((field) => readValue(field, stored[field.column])) as ColumnValues
  return { ...columns, ...links }
}

// The column fields' values as their columns store them. A value that is not one of its enum
// field's codes is refused; free text never is.
export function writeFieldValues(values: StoredFields): FieldColumns {
  return byColumn((field) => {
    const value = values[field.column] ?? null
    if (field.value.kind === 'enum' && value !== null && readValue(field, value) === null) {
      throw new Error(`${field.code} must be one of ${field.value.codes.join(', ')}, not ${value}`)
    }
    return value
  })
}
