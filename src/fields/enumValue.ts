import type { EnumField } from '../components/enumField'

// An enum field whose value type it keeps to itself, so fields of different types share one list;
// `open` hands it back, typed, to what renders or reads it.
export interface SomeEnumField {
  open<R>(withField: <T extends string>(field: EnumField<T>) => R): R
}

export function someEnumField<T extends string>(field: EnumField<T>): SomeEnumField {
  return { open: (withField) => withField(field) }
}

// One value with the field that labels and colours it, paired where it is made, so a row of badges
// may mix fields.
export interface EnumValue {
  open<R>(withValue: <T extends string>(field: EnumField<T>, value: T) => R): R
}

export function enumValue<T extends string>(field: EnumField<T>, value: T): EnumValue {
  return { open: (withValue) => withValue(field, value) }
}

// A stored code that is not one of the field's values reads as no value.
export function readEnumValue<T extends string>(field: EnumField<T>, code: string | null | undefined): T | null {
  return field.values.find((value) => value === code) ?? null
}

// The value a stored code names in a field whose type it keeps to itself, or none for a code the
// field does not know.
export function readSomeEnumValue(field: SomeEnumField, code: string): EnumValue | null {
  return field.open((typed) => {
    const known = readEnumValue(typed, code)
    return known === null ? null : enumValue(typed, known)
  })
}
