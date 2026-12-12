import type { SomeEnumField } from './enumValue'

// A field as its feature declares it: how the activity stores it and how it is asked and shown, in
// one entry, so a field cannot be asked without being saved. It is stored by one of two storages: a
// column of the activity, with that column's type and the kind of value it holds, or a named-links
// pair, the names table and its join table to activities, holding a list of names. Input and display
// are each one kind among those its storage can hold: a column holds one value, a links field a list
// of names. A new kind of field is one more member. A column is named by the row's property and a
// pair by its code, so the declaration stays outside the database engine.

export interface ColumnTypes {
  text: string
}

type StoredValue = { kind: 'enum'; codes: readonly string[] } | { kind: 'text' }

export type ColumnInput = { kind: 'enum'; field: SomeEnumField } | { kind: 'text'; multiline: boolean }

type ColumnDisplay = { kind: 'badge'; field: SomeEnumField } | { kind: 'description' }

export type LinksInput = { kind: 'names' }

type LinksDisplay = { kind: 'names' }

export interface ColumnFieldDeclaration {
  code: string
  storage: 'column'
  column: string
  columnType: keyof ColumnTypes
  value: StoredValue
  label: string
  input: ColumnInput
  display: ColumnDisplay
}

interface LinksFieldDeclaration {
  code: string
  storage: 'links'
  pair: string
  label: string
  input: LinksInput
  display: LinksDisplay
}

export type FieldDeclaration = ColumnFieldDeclaration | LinksFieldDeclaration
