// The fields as the activity stores them, each by one of two storages: a column of the activity,
// with that column's type and the kind of value it holds, or a named-links pair, the names table
// and its join table to activities, holding a list of names. The data layer reads and writes the
// fields through this part of the registry alone; how a field is asked and shown builds on it in
// ./fields.ts. A column is named by the row's property and a pair by its code, so the registry stays
// outside the database engine.

export const EFFORTS = ['easy', 'moderate', 'hard', 'max'] as const

export type Effort = (typeof EFFORTS)[number]

interface ColumnTypes {
  text: string
}

type StoredValue = { kind: 'enum'; codes: readonly string[] } | { kind: 'text' }

interface ColumnFieldInfo {
  code: string
  storage: 'column'
  column: string
  columnType: keyof ColumnTypes
  value: StoredValue
}

interface LinksFieldInfo {
  code: string
  storage: 'links'
  pair: string
}

export const STORED_FIELDS = [
  { code: 'effort', storage: 'column', column: 'effort', columnType: 'text', value: { kind: 'enum', codes: EFFORTS } },
  { code: 'description', storage: 'column', column: 'comments', columnType: 'text', value: { kind: 'text' } },
  { code: 'people', storage: 'links', pair: 'companions' },
] as const satisfies readonly (ColumnFieldInfo | LinksFieldInfo)[]

export type StoredField = (typeof STORED_FIELDS)[number]

type ColumnField = Extract<StoredField, { storage: 'column' }>

type LinksField = Extract<StoredField, { storage: 'links' }>

type FieldColumn = ColumnField['column']

type LinksFieldCode = LinksField['code']

export type NamedLinksPairCode = LinksField['pair']

const isColumnField = (field: StoredField): field is ColumnField => field.storage === 'column'

const isLinksField = (field: StoredField): field is LinksField => field.storage === 'links'

export const COLUMN_FIELDS: readonly ColumnField[] = STORED_FIELDS.filter(isColumnField)

export const LINKS_FIELDS: readonly LinksField[] = STORED_FIELDS.filter(isLinksField)

type ValueOf<V extends StoredValue> = V extends { kind: 'enum'; codes: readonly (infer C)[] } ? C : string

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

function readValue(field: ColumnFieldInfo, stored: string | null | undefined): string | null {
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
