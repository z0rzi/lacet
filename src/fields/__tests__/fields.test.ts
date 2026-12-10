import { FEATURES, type FeatureSwitches } from '../../features/features'
import type { EnumValue } from '../enumValue'
import { activityShows, fieldsOn, FIELDS, savedFieldValues } from '../fields'

// A badge as the field's name and the value's label, which is what the walker reads.
const read = (badges: EnumValue[]) => badges.map((badge) => badge.open((field, value) => `${field.name} ${field.label(value)}`))

test('the registry holds effort, description then people, the first two stored in a text column of the activity', () => {
  expect(FIELDS.map((f) => [f.code, f.label])).toEqual([
    ['effort', 'Effort'],
    ['description', 'Description'],
    ['people', 'Who was there'],
  ])
  expect(FIELDS.map((f) => (f.storage === 'column' ? [f.column, f.columnType] : f.storage))).toEqual([
    ['effort', 'text'],
    ['comments', 'text'],
    'links',
  ])
})

test('effort is asked with its chips and shows as a badge; the description is a multiline text shown as the description; people are names', () => {
  expect(FIELDS.map((f) => [f.input.kind, f.display.kind])).toEqual([
    ['enum', 'badge'],
    ['text', 'description'],
    ['names', 'names'],
  ])
  expect(FIELDS.map((f) => (f.input.kind === 'text' ? f.input.multiline : null))).toEqual([null, true, null])
})

test("an enum field's chips offer exactly the codes its column stores", () => {
  const columnFields = FIELDS.filter((f) => f.storage === 'column')
  expect(columnFields.map((f) => f.input.kind === 'enum')).toEqual(columnFields.map((f) => f.value.kind === 'enum'))
  for (const field of columnFields) {
    if (field.input.kind !== 'enum' || field.value.kind !== 'enum') continue
    expect(field.input.field.open((typed) => typed.values)).toEqual(field.value.codes)
  }
})

test('codes are unique', () => {
  expect(new Set(FIELDS.map((f) => f.code)).size).toBe(FIELDS.length)
})

test('effort, the description and people each belong to their feature', () => {
  expect(FIELDS.map((f) => [f.code, f.feature])).toEqual([
    ['effort', 'effort'],
    ['description', 'description'],
    ['people', 'people'],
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

  test("every field, in the registry's order, with every feature on", () => {
    expect(asked({})).toEqual(['effort', 'description', 'people'])
  })

  test('the others with Effort off', () => {
    expect(asked({ effort: false })).toEqual(['description', 'people'])
  })

  test('the others with Description off', () => {
    expect(asked({ description: false })).toEqual(['effort', 'people'])
  })

  test('the others with People off', () => {
    expect(asked({ people: false })).toEqual(['effort', 'description'])
  })

  test('none with every feature off', () => {
    expect(asked({ effort: false, description: false, people: false })).toEqual([])
  })
})

describe('what an activity shows', () => {
  test('an activity with an effort shows its badge, and its description', () => {
    const shows = activityShows({ effort: 'hard', comments: 'Windy on the ridge', people: [] }, {})
    expect(read(shows.badges)).toEqual(['Effort Hard'])
    expect(shows.description).toBe('Windy on the ridge')
  })

  test('an activity with no effort and no description shows neither', () => {
    const shows = activityShows({ effort: null, comments: null, people: [] }, {})
    expect(shows.badges).toEqual([])
    expect(shows.description).toBeNull()
  })

  test('a summary, which carries no description, shows its badge alone', () => {
    const shows = activityShows({ effort: 'easy', people: [] }, {})
    expect(read(shows.badges)).toEqual(['Effort Easy'])
    expect(shows.description).toBeNull()
  })

  test('a stored effort code the field does not know shows no badge', () => {
    for (const stored of ['', 'extreme', 'Easy', '__proto__']) {
      expect(activityShows({ effort: stored, people: [] }, {}).badges).toEqual([])
    }
  })

  test('with Effort off, an activity with an effort shows no badge and keeps its description', () => {
    const shows = activityShows({ effort: 'hard', comments: 'Windy on the ridge', people: [] }, { effort: false })
    expect(shows.badges).toEqual([])
    expect(shows.description).toBe('Windy on the ridge')
  })

  test('with Effort on again, the stored effort shows', () => {
    expect(read(activityShows({ effort: 'hard', people: [] }, { effort: true }).badges)).toEqual(['Effort Hard'])
  })

  test('with Description off, an activity with a description shows none and keeps its badge', () => {
    const shows = activityShows({ effort: 'max', comments: 'Windy on the ridge', people: [] }, { description: false })
    expect(read(shows.badges)).toEqual(['Effort Max'])
    expect(shows.description).toBeNull()
  })

  test('with Description on, an activity without a description shows none', () => {
    expect(activityShows({ effort: null, comments: null, people: [] }, { description: true }).description).toBeNull()
  })

  describe('who was there', () => {
    const withPeople = (people: string[], switches: FeatureSwitches = {}) =>
      activityShows({ effort: null, comments: null, people }, switches)

    test('an activity with nobody recorded shows no names and no line', () => {
      expect(withPeople([])).toMatchObject({ names: null, withLine: null })
    })

    test("one name shows it, under the field's label and its feature's icon, and the line names it", () => {
      expect(withPeople(['Ana'])).toMatchObject({
        names: { label: 'Who was there', icon: 'people-outline', names: ['Ana'] },
        withLine: 'with Ana',
      })
    })

    test('two names show both, and the line names both', () => {
      expect(withPeople(['Ana', 'Ben'])).toMatchObject({ names: { names: ['Ana', 'Ben'] }, withLine: 'with Ana, Ben' })
    })

    test('past two names, the line names the first two and counts the others', () => {
      expect(withPeople(['Ana', 'Ben', 'Cleo']).withLine).toBe('with Ana, Ben +1')
      expect(withPeople(['Ana', 'Ben', 'Cleo', 'Dan'])).toMatchObject({
        names: { names: ['Ana', 'Ben', 'Cleo', 'Dan'] },
        withLine: 'with Ana, Ben +2',
      })
    })

    test('with People off, an activity with people shows no names and no line, and keeps its badge', () => {
      const shows = activityShows({ effort: 'hard', comments: null, people: ['Ana', 'Ben'] }, { people: false })
      expect(shows).toMatchObject({ names: null, withLine: null })
      expect(read(shows.badges)).toEqual(['Effort Hard'])
    })

    test('with People on again, the stored people show', () => {
      expect(withPeople(['Ana'], { people: true }).withLine).toBe('with Ana')
    })
  })
})

describe('the values a save form gives', () => {
  test('save every field left empty as none, since no field is required', () => {
    expect(savedFieldValues({}, {})).toEqual({ effort: null, comments: null, people: [] })
    expect(savedFieldValues({ effort: null, comments: null }, {})).toEqual({ effort: null, comments: null, people: [] })
  })

  test('save an effort and no description, or a description and no effort', () => {
    expect(savedFieldValues({ effort: 'easy' }, {})).toEqual({ effort: 'easy', comments: null, people: [] })
    expect(savedFieldValues({ comments: 'a walk' }, {})).toEqual({ effort: null, comments: 'a walk', people: [] })
  })

  test('carry the effort and the trimmed description', () => {
    expect(savedFieldValues({ effort: 'moderate', comments: '  Muddy  ' }, {})).toEqual({ effort: 'moderate', comments: 'Muddy', people: [] })
  })

  test('save a blank description as none', () => {
    expect(savedFieldValues({ effort: 'max', comments: '   ' }, {})).toEqual({ effort: 'max', comments: null, people: [] })
    expect(savedFieldValues({ effort: 'max' }, {})).toEqual({ effort: 'max', comments: null, people: [] })
  })

  test('save the names selected, trimmed, one per key, the first spelling kept', () => {
    expect(savedFieldValues({ people: ['Ana', ' Zoé ', 'ana', '  '] }, {}).people).toEqual(['Ana', 'Zoé'])
    expect(savedFieldValues({ effort: 'easy' }, {}).people).toEqual([])
  })

  test('save no names with People off, names selected included', () => {
    expect(savedFieldValues({ people: ['Ana'] }, { people: false })).toEqual({ effort: null, comments: null, people: [] })
  })

  test('save a field not asked as none, a value entered for it included', () => {
    const entered = { effort: 'hard', comments: 'Windy' }
    expect(savedFieldValues(entered, { effort: false })).toEqual({ effort: null, comments: 'Windy', people: [] })
    expect(savedFieldValues(entered, { description: false })).toEqual({ effort: 'hard', comments: null, people: [] })
  })
})
