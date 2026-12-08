// The fields as the activity stores them: each field's column, that column's type and the kind of
// value it holds. The data layer reads and writes the fields through this part of the registry
// alone; how a field is asked and shown builds on it in ./fields.ts. A column is named by the row's
// property, so the registry stays outside the database engine.

export const EFFORTS = ['easy', 'moderate', 'hard', 'max'] as const

export type Effort = (typeof EFFORTS)[number]

interface ColumnTypes {
  text: string
}

type StoredValue = { kind: 'enum'; codes: readonly string[] } | { kind: 'text' }

interface StoredFieldInfo {
  code: string
  column: string
  columnType: keyof ColumnTypes
  value: StoredValue
}

export const STORED_FIELDS = [
  { code: 'effort', column: 'effort', columnType: 'text', value: { kind: 'enum', codes: EFFORTS } },
  { code: 'description', column: 'comments', columnType: 'text', value: { kind: 'text' } },
] as const satisfies readonly StoredFieldInfo[]

type StoredField = (typeof STORED_FIELDS)[number]

export type StoredFieldCode = StoredField['code']

type FieldColumn = StoredField['column']

type ValueOf<V extends StoredValue> = V extends { kind: 'enum'; codes: readonly (infer C)[] } ? C : string

// An activity's field values: none when none was given, or when the stored code is not one of its
// field's.
export type FieldValues = { [F in StoredField as F['column']]: ValueOf<F['value']> | null }

// The fields' values as their columns hold them.
export type FieldColumns = { [F in StoredField as F['column']]: ColumnTypes[F['columnType']] | null }

// A holder of some of the fields' columns; a field absent is one it does not carry.
export type StoredFields = Readonly<Partial<FieldColumns>>

// One value per field, under its column.
export function byColumn<V>(valueOf: (field: StoredField) => V): Record<FieldColumn, V> {
  // Built from the registry's own columns, every one of them, which tsc cannot follow through entries.
  return Object.fromEntries(STORED_FIELDS.map((field) => [field.column, valueOf(field)])) as Record<FieldColumn, V>
}

function readValue(field: StoredFieldInfo, stored: string | null | undefined): string | null {
  if (stored === null || stored === undefined) return null
  switch (field.value.kind) {
    case 'enum':
      return field.value.codes.find((code) => code === stored) ?? null
    case 'text':
      return stored
  }
}

// The fields' values, each read by its kind: a stored code its field does not know reads as none.
export function readFieldValues(stored: StoredFields): FieldValues {
  // Each column holds what its own field's kind reads, which tsc cannot follow through byColumn.
  return byColumn((field) => readValue(field, stored[field.column])) as FieldValues
}

// The fields' values as their columns store them. A value that is not one of its enum field's codes
// is refused; free text never is.
export function writeFieldValues(values: StoredFields): FieldColumns {
  return byColumn((field) => {
    const value = values[field.column] ?? null
    if (field.value.kind === 'enum' && value !== null && readValue(field, value) === null) {
      throw new Error(`${field.code} must be one of ${field.value.codes.join(', ')}, not ${value}`)
    }
    return value
  })
}
