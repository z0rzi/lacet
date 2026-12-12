import { EFFORTS } from '../../features/effort/effort'
import { byColumn, byLinks, COLUMN_FIELDS, LINKS_FIELDS, readFieldValues, writeFieldValues } from '../storedFields'

const NO_NAMES = { people: [] }

test('effort and the description are stored in a text column of the activity; people in the companions pair', () => {
  expect(COLUMN_FIELDS.map((f) => [f.code, f.storage, f.column, f.columnType])).toEqual([
    ['effort', 'column', 'effort', 'text'],
    ['description', 'column', 'comments', 'text'],
  ])
  expect(LINKS_FIELDS.map((f) => [f.code, f.storage, f.pair])).toEqual([['people', 'links', 'companions']])
})

test('effort stores one of its codes, in ascending order; the description stores free text', () => {
  expect(EFFORTS).toEqual(['easy', 'moderate', 'hard', 'max'])
  expect(COLUMN_FIELDS.map((f) => f.value.kind)).toEqual(['enum', 'text'])
})

test("a column field's helpers see the column fields alone, a links field's the links fields alone", () => {
  expect(byColumn((field) => field.code)).toEqual({ effort: 'effort', comments: 'description' })
  expect(byLinks((field) => field.pair)).toEqual({ people: 'companions' })
})

describe('reading the stored values', () => {
  test('reads each field from its column', () => {
    expect(readFieldValues({ effort: 'hard', comments: 'Windy on the ridge' }, NO_NAMES)).toEqual({
      effort: 'hard', comments: 'Windy on the ridge', people: [],
    })
  })

  test('carries the names the links give', () => {
    expect(readFieldValues({ effort: null, comments: null }, { people: ['Ana', 'Ben'] })).toEqual({
      effort: null, comments: null, people: ['Ana', 'Ben'],
    })
  })

  test('reads a null or absent column as none', () => {
    expect(readFieldValues({ effort: null, comments: null }, NO_NAMES)).toEqual({ effort: null, comments: null, people: [] })
    expect(readFieldValues({}, NO_NAMES)).toEqual({ effort: null, comments: null, people: [] })
  })

  test('reads a stored code the field does not know as none, without throwing', () => {
    for (const effort of ['', 'extreme', 'Easy', '__proto__']) {
      expect(readFieldValues({ effort, comments: 'kept' }, NO_NAMES)).toEqual({ effort: null, comments: 'kept', people: [] })
    }
  })
})

describe('writing the values', () => {
  test('writes each column field to its column, none included, and nothing of the links fields', () => {
    expect(writeFieldValues({ effort: 'max', comments: 'c' })).toEqual({ effort: 'max', comments: 'c' })
    expect(writeFieldValues({ effort: null, comments: null })).toEqual({ effort: null, comments: null })
    const values = { effort: 'easy', comments: null, people: ['Ana'] }
    expect(writeFieldValues(values)).toEqual({ effort: 'easy', comments: null })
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
