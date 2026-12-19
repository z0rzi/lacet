import { EFFORTS } from '../../features/effort/effort'
import type { ActivityRow } from '../../data/activities/mapping'
import { byLinks, COLUMN_FIELDS, fieldColumnsOf, LINKS_FIELDS, readFieldValues, writeFieldValues, type FieldValues } from '../storedFields'

const NO_NAMES = { people: [], tags: [] }

const WEATHERS = ['sunny', 'cloudy', 'rain', 'snow', 'wind']

const RATINGS = [1, 2, 3, 4, 5]

test('effort, the rating, weather and the description are stored in a column of the activity, the rating an integer, the others text; people in the companions pair, tags in the tags pair', () => {
  expect(COLUMN_FIELDS.map((f) => [f.code, f.storage, f.column, f.columnType])).toEqual([
    ['effort', 'column', 'effort', 'text'],
    ['rating', 'column', 'rating', 'integer'],
    ['weather', 'column', 'weather', 'text'],
    ['description', 'column', 'comments', 'text'],
  ])
  expect(LINKS_FIELDS.map((f) => [f.code, f.storage, f.pair])).toEqual([
    ['people', 'links', 'companions'],
    ['tags', 'links', 'tags'],
  ])
})

test("each named-links pair is one links field's, which names its names in the store's log lines and on its page", () => {
  const pairs = LINKS_FIELDS.map((field) => field.pair)
  expect(new Set(pairs).size).toBe(pairs.length)
})

test('effort stores one of its codes, in ascending order; the rating a count of five stars; weather one of its five; the description stores free text', () => {
  expect(EFFORTS).toEqual(['easy', 'moderate', 'hard', 'max'])
  expect(COLUMN_FIELDS.map((f) => f.value.kind)).toEqual(['enum', 'stars', 'enum', 'text'])
  expect(COLUMN_FIELDS.find((f) => f.code === 'rating')?.value).toEqual({ kind: 'stars', count: 5 })
  expect(COLUMN_FIELDS.find((f) => f.code === 'weather')?.value).toEqual({ kind: 'enum', codes: WEATHERS })
})

test("a column field's helpers see the column fields alone, a links field's the links fields alone", () => {
  const table = { id: 'id', effort: 'effort', rating: 'rating', weather: 'weather', comments: 'comments', sport: 'sport' }
  expect(fieldColumnsOf(table)).toEqual({ effort: 'effort', rating: 'rating', weather: 'weather', comments: 'comments' })
  expect(byLinks((field) => field.pair)).toEqual({ people: 'companions', tags: 'tags' })
})

test('the field values type weather as its five codes or none', () => {
  const weathers: FieldValues['weather'][] = ['sunny', 'cloudy', 'rain', 'snow', 'wind', null]
  // @ts-expect-error tsc refuses a code the weather field does not declare; this line is the assertion
  const misspelt: FieldValues['weather'] = 'rainy'
  expect([...weathers, misspelt]).toHaveLength(7)
})

test("the field values and the activity's row type the rating as a number or none", () => {
  const values: FieldValues['rating'][] = [4, null]
  const row: ActivityRow['rating'][] = [4, null]
  // @ts-expect-error tsc refuses a rating given as text; this line is the assertion
  const text: FieldValues['rating'] = '4'
  // @ts-expect-error the row's column holds a number too; this line is the assertion
  const stored: ActivityRow['rating'] = '4'
  expect([...values, ...row, text, stored]).toHaveLength(6)
})

describe('reading the stored values', () => {
  test('reads each field from its column', () => {
    expect(readFieldValues({ effort: 'hard', rating: 4, weather: 'rain', comments: 'Windy on the ridge' }, NO_NAMES)).toEqual({
      effort: 'hard', rating: 4, weather: 'rain', comments: 'Windy on the ridge', people: [], tags: [],
    })
  })

  test('reads each stored rating from 1 to 5 as itself', () => {
    for (const rating of RATINGS) {
      expect(readFieldValues({ rating }, NO_NAMES).rating).toBe(rating)
    }
  })

  test('reads a stored rating out of 1 to 5, or not a whole number, as none, without throwing', () => {
    for (const rating of [0, 6, 2.5, -1]) {
      expect(readFieldValues({ effort: 'easy', rating }, NO_NAMES)).toEqual({ effort: 'easy', rating: null, weather: null, comments: null, people: [], tags: [] })
    }
    // @ts-expect-error the column types a rating as a number; a text one is what this reads
    expect(readFieldValues({ rating: '4' }, NO_NAMES).rating).toBeNull()
  })

  test('reads each stored weather code as itself', () => {
    for (const weather of WEATHERS) {
      expect(readFieldValues({ weather }, NO_NAMES).weather).toBe(weather)
    }
  })

  test('carries the names the links give', () => {
    expect(readFieldValues({ effort: null, comments: null }, { people: ['Ana', 'Ben'], tags: ['sunrise'] })).toEqual({
      effort: null, rating: null, weather: null, comments: null, people: ['Ana', 'Ben'], tags: ['sunrise'],
    })
  })

  test('reads a null or absent column as none', () => {
    expect(readFieldValues({ effort: null, rating: null, weather: null, comments: null }, NO_NAMES)).toEqual({
      effort: null, rating: null, weather: null, comments: null, people: [], tags: [],
    })
    expect(readFieldValues({}, NO_NAMES)).toEqual({ effort: null, rating: null, weather: null, comments: null, people: [], tags: [] })
  })

  test('reads a stored code the field does not know as none, without throwing', () => {
    for (const effort of ['', 'extreme', 'Easy', '__proto__']) {
      expect(readFieldValues({ effort, comments: 'kept' }, NO_NAMES)).toEqual({ effort: null, rating: null, weather: null, comments: 'kept', people: [], tags: [] })
    }
    for (const weather of ['', 'Sunny', 'hail', '__proto__']) {
      expect(readFieldValues({ effort: 'easy', weather }, NO_NAMES)).toEqual({ effort: 'easy', rating: null, weather: null, comments: null, people: [], tags: [] })
    }
  })
})

describe('writing the values', () => {
  test('writes each column field to its column, none included, and nothing of the links fields', () => {
    expect(writeFieldValues({ effort: 'max', rating: 3, weather: 'snow', comments: 'c' })).toEqual({ effort: 'max', rating: 3, weather: 'snow', comments: 'c' })
    expect(writeFieldValues({ effort: null, rating: null, weather: null, comments: null })).toEqual({ effort: null, rating: null, weather: null, comments: null })
    const values = { effort: 'easy', comments: null, people: ['Ana'], tags: ['sunrise'] }
    expect(writeFieldValues(values)).toEqual({ effort: 'easy', rating: null, weather: null, comments: null })
  })

  test('accepts every code of an enum field, and never refuses free text', () => {
    for (const effort of [...EFFORTS, null]) {
      expect(() => writeFieldValues({ effort, comments: 'free text is never refused' })).not.toThrow()
    }
    for (const weather of [...WEATHERS, null]) {
      expect(writeFieldValues({ weather }).weather).toBe(weather)
    }
  })

  test('accepts a rating from 1 to 5, and none', () => {
    for (const rating of [...RATINGS, null]) {
      expect(writeFieldValues({ rating }).rating).toBe(rating)
    }
  })

  test('refuses a rating out of 1 to 5, or not a whole number', () => {
    for (const rating of [0, 6, 2.5]) {
      expect(() => writeFieldValues({ rating })).toThrow('rating')
    }
  })

  test("refuses a value that is not one of the field's codes", () => {
    expect(() => writeFieldValues({ effort: 'extreme', comments: null })).toThrow('effort')
    expect(() => writeFieldValues({ effort: 'Easy', comments: null })).toThrow('effort')
    for (const weather of ['Sunny', 'hail', '__proto__']) {
      expect(() => writeFieldValues({ weather })).toThrow('weather')
    }
  })
})
