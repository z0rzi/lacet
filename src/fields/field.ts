import type { SomeEnumField } from './enumValue'

// A field as its feature declares it: how the activity stores it and how it is asked and shown, in
// one entry, so a field cannot be asked without being saved. It is stored by one of two storages: a
// column of the activity, with that column's type and the kind of value it holds, or a named-links
// pair, the names table and its join table to activities, holding a list of names. Input and display
// are each one kind among those its storage can hold: a text column holds a code or free text, an
// integer column a count of stars, a links field a list of names. A new kind of field is one more
// member. A column is named by the row's property and a pair by its code, so the declaration stays
// outside the database engine.

export interface ColumnTypes {
  text: string
  integer: number
}

interface TextColumn {
  columnType: 'text'
  value: { kind: 'enum'; codes: readonly string[] } | { kind: 'text' }
  input: { kind: 'enum'; field: SomeEnumField } | { kind: 'text'; multiline: boolean }
  display: { kind: 'badge'; field: SomeEnumField } | { kind: 'description' }
}

// A count of stars, from 1 to the field's count.
interface IntegerColumn {
  columnType: 'integer'
  value: { kind: 'stars'; count: number }
  input: { kind: 'stars' }
  display: { kind: 'stars' }
}

type LinksInput = { kind: 'names' }

// The names under the field's label on the card and, after the word that opens it, in one line of a
// row; a field with no word has no line.
type LinksDisplay = { kind: 'names'; rowWord: string | null }

export type ColumnFieldDeclaration = {
  code: string
  storage: 'column'
  column: string
  label: string
} & (TextColumn | IntegerColumn)

interface LinksFieldDeclaration {
  code: string
  storage: 'links'
  pair: string
  label: string
  // What one name is called, lower-case, one and several: "companion", "companions".
  noun: { one: string; several: string }
  input: LinksInput
  display: LinksDisplay
}

export type StarsValue = IntegerColumn['value']

export type StarsFieldDeclaration = Extract<ColumnFieldDeclaration, { columnType: 'integer' }>

export type FieldDeclaration = ColumnFieldDeclaration | LinksFieldDeclaration
