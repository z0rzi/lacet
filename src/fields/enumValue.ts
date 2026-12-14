import type { EnumField } from '../components/enumField'

// An enum field whose value type it keeps to itself, so fields of different types share one list;
// `open` hands it back, typed, to what renders or reads it.
export interface SomeEnumField {
  open<R>(withField: <T extends string>(field: EnumField<T>) => R): R
}

export function someEnumField<T extends string>(field: EnumField<T>): SomeEnumField {
  return { open: (withField) => withField(field) }
}

// A stored code that is not one of the field's values reads as no value.
export function readEnumValue<T extends string>(field: EnumField<T>, code: string | null | undefined): T | null {
  return field.values.find((value) => value === code) ?? null
}
