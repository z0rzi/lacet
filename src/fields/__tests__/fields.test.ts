import { FEATURES, type FeatureSwitches } from '../../features/features'
import type { EnumValue } from '../enumValue'
import { activityShows, fieldsOn, FIELDS, savedFieldValues } from '../fields'

// A badge as the field's name and the value's label, which is what the walker reads.
const read = (badges: EnumValue[]) => badges.map((badge) => badge.open((field, value) => `${field.name} ${field.label(value)}`))

test('the registry holds effort then description, each stored in a text column of the activity', () => {
  expect(FIELDS.map((f) => [f.code, f.column, f.columnType, f.label])).toEqual([
    ['effort', 'effort', 'text', 'Effort'],
    ['description', 'comments', 'text', 'Description'],
  ])
})

test('effort is asked with its chips and shows as a badge; the description is a multiline text shown as the description', () => {
  expect(FIELDS.map((f) => [f.input.kind, f.display.kind])).toEqual([
    ['enum', 'badge'],
    ['text', 'description'],
  ])
  expect(FIELDS.map((f) => (f.input.kind === 'text' ? f.input.multiline : null))).toEqual([null, true])
})

test("an enum field's chips offer exactly the codes its column stores", () => {
  expect(FIELDS.map((f) => f.input.kind === 'enum')).toEqual(FIELDS.map((f) => f.value.kind === 'enum'))
  for (const field of FIELDS) {
    if (field.input.kind !== 'enum' || field.value.kind !== 'enum') continue
    expect(field.input.field.open((typed) => typed.values)).toEqual(field.value.codes)
  }
})

test('codes are unique', () => {
  expect(new Set(FIELDS.map((f) => f.code)).size).toBe(FIELDS.length)
})

test('effort belongs to the Effort feature and the description to the Description feature', () => {
  expect(FIELDS.map((f) => [f.code, f.feature])).toEqual([
    ['effort', 'effort'],
    ['description', 'description'],
  ])
})

test("each field is an output of its feature, and each feature's field output is a field of the registry", () => {
  const declared = FEATURES.flatMap((feature) =>
    feature.outputs.flatMap((output) => (output.kind === 'field' ? [[feature.code, output.field]] : [])),
  )
  expect(declared).toEqual(FIELDS.map((f) => [f.feature, f.code]))
})

describe('the fields on, which a save form asks', () => {
  const asked = (switches: FeatureSwitches) => fieldsOn(switches).map((f) => f.code)

  test('every field, in the registry\'s order, with both features on', () => {
    expect(asked({})).toEqual(['effort', 'description'])
  })

  test('the description alone with Effort off', () => {
    expect(asked({ effort: false })).toEqual(['description'])
  })

  test('effort alone with Description off', () => {
    expect(asked({ description: false })).toEqual(['effort'])
  })

  test('none with both off', () => {
    expect(asked({ effort: false, description: false })).toEqual([])
  })
})

describe('what an activity shows', () => {
  test('an activity with an effort shows its badge, and its description', () => {
    const shows = activityShows({ effort: 'hard', comments: 'Windy on the ridge' }, {})
    expect(read(shows.badges)).toEqual(['Effort Hard'])
    expect(shows.description).toBe('Windy on the ridge')
  })

  test('an activity with no effort and no description shows neither', () => {
    const shows = activityShows({ effort: null, comments: null }, {})
    expect(shows.badges).toEqual([])
    expect(shows.description).toBeNull()
  })

  test('a summary, which carries no description, shows its badge alone', () => {
    const shows = activityShows({ effort: 'easy' }, {})
    expect(read(shows.badges)).toEqual(['Effort Easy'])
    expect(shows.description).toBeNull()
  })

  test('a stored effort code the field does not know shows no badge', () => {
    for (const stored of ['', 'extreme', 'Easy', '__proto__']) {
      expect(activityShows({ effort: stored }, {}).badges).toEqual([])
    }
  })

  test('with Effort off, an activity with an effort shows no badge and keeps its description', () => {
    const shows = activityShows({ effort: 'hard', comments: 'Windy on the ridge' }, { effort: false })
    expect(shows.badges).toEqual([])
    expect(shows.description).toBe('Windy on the ridge')
  })

  test('with Effort on again, the stored effort shows', () => {
    expect(read(activityShows({ effort: 'hard' }, { effort: true }).badges)).toEqual(['Effort Hard'])
  })

  test('with Description off, an activity with a description shows none and keeps its badge', () => {
    const shows = activityShows({ effort: 'max', comments: 'Windy on the ridge' }, { description: false })
    expect(read(shows.badges)).toEqual(['Effort Max'])
    expect(shows.description).toBeNull()
  })

  test('with Description on, an activity without a description shows none', () => {
    expect(activityShows({ effort: null, comments: null }, { description: true }).description).toBeNull()
  })
})

describe('the values a save form gives', () => {
  test('save every field left empty as none, since no field is required', () => {
    expect(savedFieldValues({}, {})).toEqual({ effort: null, comments: null })
    expect(savedFieldValues({ effort: null, comments: null }, {})).toEqual({ effort: null, comments: null })
  })

  test('save an effort and no description, or a description and no effort', () => {
    expect(savedFieldValues({ effort: 'easy' }, {})).toEqual({ effort: 'easy', comments: null })
    expect(savedFieldValues({ comments: 'a walk' }, {})).toEqual({ effort: null, comments: 'a walk' })
  })

  test('carry the effort and the trimmed description', () => {
    expect(savedFieldValues({ effort: 'moderate', comments: '  Muddy  ' }, {})).toEqual({ effort: 'moderate', comments: 'Muddy' })
  })

  test('save a blank description as none', () => {
    expect(savedFieldValues({ effort: 'max', comments: '   ' }, {})).toEqual({ effort: 'max', comments: null })
    expect(savedFieldValues({ effort: 'max' }, {})).toEqual({ effort: 'max', comments: null })
  })

  test('save a field not asked as none, a value entered for it included', () => {
    const entered = { effort: 'hard', comments: 'Windy' }
    expect(savedFieldValues(entered, { effort: false })).toEqual({ effort: null, comments: 'Windy' })
    expect(savedFieldValues(entered, { description: false })).toEqual({ effort: 'hard', comments: null })
  })
})
