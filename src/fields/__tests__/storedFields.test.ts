import { EFFORTS, readFieldValues, STORED_FIELDS, writeFieldValues } from '../storedFields'

test('each field is stored in a text column of the activity: effort in effort, the description in comments', () => {
  expect(STORED_FIELDS.map((f) => [f.code, f.column, f.columnType])).toEqual([
    ['effort', 'effort', 'text'],
    ['description', 'comments', 'text'],
  ])
})

test('effort stores one of its codes, in ascending order; the description stores free text', () => {
  expect(EFFORTS).toEqual(['easy', 'moderate', 'hard', 'max'])
  expect(STORED_FIELDS.map((f) => f.value.kind)).toEqual(['enum', 'text'])
})

describe('reading the stored values', () => {
  test('reads each field from its column', () => {
    expect(readFieldValues({ effort: 'hard', comments: 'Windy on the ridge' })).toEqual({ effort: 'hard', comments: 'Windy on the ridge' })
  })

  test('reads a null or absent column as none', () => {
    expect(readFieldValues({ effort: null, comments: null })).toEqual({ effort: null, comments: null })
    expect(readFieldValues({})).toEqual({ effort: null, comments: null })
  })

  test('reads a stored code the field does not know as none, without throwing', () => {
    for (const effort of ['', 'extreme', 'Easy', '__proto__']) {
      expect(readFieldValues({ effort, comments: 'kept' })).toEqual({ effort: null, comments: 'kept' })
    }
  })
})

describe('writing the values', () => {
  test('writes each field to its column, none included', () => {
    expect(writeFieldValues({ effort: 'max', comments: 'c' })).toEqual({ effort: 'max', comments: 'c' })
    expect(writeFieldValues({ effort: null, comments: null })).toEqual({ effort: null, comments: null })
  })

  test('accepts every code of an enum field, and never refuses free text', () => {
    for (const effort of [...EFFORTS, null]) {
      expect(() => writeFieldValues({ effort, comments: 'free text is never refused' })).not.toThrow()
    }
  })

  test("refuses a value that is not one of the field's codes", () => {
    expect(() => writeFieldValues({ effort: 'extreme', comments: null })).toThrow('effort')
    expect(() => writeFieldValues({ effort: 'Easy', comments: null })).toThrow('effort')
  })
})
