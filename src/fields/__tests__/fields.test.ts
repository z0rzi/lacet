import { FEATURES, type FeatureSwitches } from '../../features'
import type { Badge } from '../badge'
import { activityShows, fieldsOn, savedFieldValues, trailShows } from '../fields'
import { FIELDS } from '../storedFields'
import { darkColors, lightColors } from '../../theme/colors'

// A badge as what the walker reads and what a screen reader speaks.
const read = (badges: readonly Badge[]) => badges.map(({ text, spoken }) => [text, spoken])

test('the registry holds effort, rating, weather, description, people then tags, the first four stored in a column of the activity, the rating an integer', () => {
  expect(FIELDS.map((f) => [f.code, f.label])).toEqual([
    ['effort', 'Effort'],
    ['rating', 'Rating'],
    ['weather', 'Weather'],
    ['description', 'Description'],
    ['people', 'Who was there'],
    ['tags', 'Tags'],
  ])
  expect(FIELDS.map((f) => (f.storage === 'column' ? [f.column, f.columnType] : f.storage))).toEqual([
    ['effort', 'text'],
    ['rating', 'integer'],
    ['weather', 'text'],
    ['comments', 'text'],
    'links',
    'links',
  ])
})

test('effort and weather are asked with their chips and show as a badge; the rating is asked and shown as stars; the description is a multiline text shown as the description; people and tags are names', () => {
  expect(FIELDS.map((f) => [f.input.kind, f.display.kind])).toEqual([
    ['enum', 'badge'],
    ['stars', 'stars'],
    ['enum', 'badge'],
    ['text', 'description'],
    ['names', 'names'],
    ['names', 'names'],
  ])
  expect(FIELDS.map((f) => (f.input.kind === 'text' ? f.input.multiline : null))).toEqual([null, null, null, true, null, null])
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

test('effort, the rating, weather, the description, people and tags are each declared by their feature', () => {
  expect(FEATURES.flatMap((feature) => feature.fields.map((f) => [feature.code, f.code]))).toEqual([
    ['effort', 'effort'],
    ['rating', 'rating'],
    ['weather', 'weather'],
    ['description', 'description'],
    ['people', 'people'],
    ['tags', 'tags'],
  ])
})

test("a names field is named, one and several, by what one of its names is: People's a companion, Tags' a tag", () => {
  expect(FIELDS.flatMap((f) => (f.storage === 'links' ? [[f.code, f.noun]] : []))).toEqual([
    ['people', { one: 'companion', several: 'companions' }],
    ['tags', { one: 'tag', several: 'tags' }],
  ])
})

describe('the fields on, which a save form asks', () => {
  const asked = (switches: FeatureSwitches) => fieldsOn(switches).map((f) => f.code)

  test('effort, the rating, the description and people with the default switches, Weather and Tags starting off', () => {
    expect(asked({})).toEqual(['effort', 'rating', 'description', 'people'])
  })

  test("every field, in the registry's order, with Weather on: weather after the rating", () => {
    expect(asked({ weather: true })).toEqual(['effort', 'rating', 'weather', 'description', 'people'])
  })

  test('the others with Effort off', () => {
    expect(asked({ effort: false })).toEqual(['rating', 'description', 'people'])
  })

  test('the others with Rating off', () => {
    expect(asked({ rating: false })).toEqual(['effort', 'description', 'people'])
  })

  test('the others with Description off', () => {
    expect(asked({ description: false })).toEqual(['effort', 'rating', 'people'])
  })

  test('the others with People off', () => {
    expect(asked({ people: false })).toEqual(['effort', 'rating', 'description'])
  })

  test('tags last, with Tags on', () => {
    expect(asked({ tags: true })).toEqual(['effort', 'rating', 'description', 'people', 'tags'])
    expect(asked({ tags: true, people: false })).toEqual(['effort', 'rating', 'description', 'tags'])
  })

  test('none with every feature off', () => {
    expect(asked({ effort: false, rating: false, weather: false, description: false, people: false, tags: false })).toEqual([])
  })
})

describe('what an activity shows', () => {
  test('an activity with an effort shows its badge, and its description', () => {
    const shows = activityShows({ effort: 'hard', comments: 'Windy on the ridge', people: [], tags: [] }, {})
    expect(read(shows.badges)).toEqual([['Hard', 'Hard']])
    expect(shows.description).toBe('Windy on the ridge')
  })

  test('an activity with no effort and no description shows neither', () => {
    const shows = activityShows({ effort: null, comments: null, people: [], tags: [] }, {})
    expect(shows.badges).toEqual([])
    expect(shows.description).toBeNull()
  })

  test('a summary, which carries no description, shows its badge alone', () => {
    const shows = activityShows({ effort: 'easy', people: [], tags: [] }, {})
    expect(read(shows.badges)).toEqual([['Easy', 'Easy']])
    expect(shows.description).toBeNull()
  })

  test('a stored effort code the field does not know shows no badge', () => {
    for (const stored of ['', 'extreme', 'Easy', '__proto__']) {
      expect(activityShows({ effort: stored, people: [], tags: [] }, {}).badges).toEqual([])
    }
  })

  test('with Effort off, an activity with an effort shows no badge and keeps its description', () => {
    const shows = activityShows({ effort: 'hard', comments: 'Windy on the ridge', people: [], tags: [] }, { effort: false })
    expect(shows.badges).toEqual([])
    expect(shows.description).toBe('Windy on the ridge')
  })

  describe('the rating', () => {
    test('an activity rated 4 shows the badge "4 ★", spoken "rated 4 out of 5", after its effort badge', () => {
      expect(read(activityShows({ effort: 'hard', rating: 4, people: [], tags: [] }, {}).badges)).toEqual([
        ['Hard', 'Hard'], ['4 ★', 'rated 4 out of 5'],
      ])
    })

    test('each rating from 1 to 5 shows as itself', () => {
      expect([1, 2, 3, 4, 5].map((rating) => read(activityShows({ rating, people: [], tags: [] }, {}).badges))).toEqual([
        [['1 ★', 'rated 1 out of 5']],
        [['2 ★', 'rated 2 out of 5']],
        [['3 ★', 'rated 3 out of 5']],
        [['4 ★', 'rated 4 out of 5']],
        [['5 ★', 'rated 5 out of 5']],
      ])
    })

    test('an unrated activity, or one whose stored rating is out of 1 to 5, shows no rating badge', () => {
      for (const rating of [null, 0, 6, 2.5]) {
        expect(read(activityShows({ effort: 'easy', rating, people: [], tags: [] }, {}).badges)).toEqual([['Easy', 'Easy']])
      }
    })

    test('in the rating colour of the theme', () => {
      const [badge] = activityShows({ rating: 4, people: [], tags: [] }, {}).badges
      expect(badge.color(lightColors)).toBe(lightColors.rating)
      expect(badge.color(darkColors)).toBe(darkColors.rating)
    })

    test('with Rating off, no rating badge shows and the others stay', () => {
      const values = { effort: 'hard', rating: 4, weather: 'rain', people: [], tags: [] }
      expect(read(activityShows(values, { rating: false, weather: true }).badges)).toEqual([['Hard', 'Hard'], ['Rain', 'Rain']])
    })

    test('the badges read effort, rating then weather, each with its own key', () => {
      const { badges } = activityShows({ effort: 'hard', rating: 4, weather: 'rain', people: [], tags: [] }, { weather: true })
      expect(read(badges)).toEqual([['Hard', 'Hard'], ['4 ★', 'rated 4 out of 5'], ['Rain', 'Rain']])
      expect(new Set(badges.map((badge) => badge.key)).size).toBe(badges.length)
    })
  })

  describe('the weather', () => {
    const WEATHER_ON = { weather: true }

    test('an activity with weather rain shows the badge Rain after its effort badge', () => {
      expect(read(activityShows({ effort: 'hard', weather: 'rain', people: [], tags: [] }, WEATHER_ON).badges)).toEqual([
        ['Hard', 'Hard'], ['Rain', 'Rain'],
      ])
    })

    test('each weather shows its label', () => {
      const labels = ['sunny', 'cloudy', 'rain', 'snow', 'wind'].map((weather) =>
        read(activityShows({ weather, people: [], tags: [] }, WEATHER_ON).badges),
      )
      expect(labels).toEqual([[['Sunny', 'Sunny']], [['Cloudy', 'Cloudy']], [['Rain', 'Rain']], [['Snow', 'Snow']], [['Wind', 'Wind']]])
    })

    test('a stored weather code the field does not know shows no weather badge', () => {
      for (const stored of ['', 'Sunny', 'hail', '__proto__']) {
        expect(read(activityShows({ effort: 'easy', weather: stored, people: [], tags: [] }, WEATHER_ON).badges)).toEqual([['Easy', 'Easy']])
      }
    })

    test('with Weather off, the default, no weather badge shows and the effort badge stays', () => {
      expect(read(activityShows({ effort: 'hard', weather: 'rain', people: [], tags: [] }, {}).badges)).toEqual([['Hard', 'Hard']])
      expect(read(activityShows({ effort: 'hard', weather: 'rain', people: [], tags: [] }, { weather: false }).badges)).toEqual([['Hard', 'Hard']])
    })
  })

  test('with Effort on again, the stored effort shows', () => {
    expect(read(activityShows({ effort: 'hard', people: [], tags: [] }, { effort: true }).badges)).toEqual([['Hard', 'Hard']])
  })

  test('with Description off, an activity with a description shows none and keeps its badge', () => {
    const shows = activityShows({ effort: 'max', comments: 'Windy on the ridge', people: [], tags: [] }, { description: false })
    expect(read(shows.badges)).toEqual([['Max', 'Max']])
    expect(shows.description).toBeNull()
  })

  test('with Description on, an activity without a description shows none', () => {
    expect(activityShows({ effort: null, comments: null, people: [], tags: [] }, { description: true }).description).toBeNull()
  })

  describe('who was there', () => {
    const withPeople = (people: string[], switches: FeatureSwitches = {}) =>
      activityShows({ effort: null, comments: null, people, tags: [] }, switches)

    test('an activity with nobody recorded shows no line', () => {
      expect(withPeople([]).namesLine).toBeNull()
    })

    test('one or two names are all in the line', () => {
      expect(withPeople(['Ana']).namesLine).toBe('with Ana')
      expect(withPeople(['Ana', 'Ben']).namesLine).toBe('with Ana, Ben')
    })

    test('past two names, the line names the first two and counts the others', () => {
      expect(withPeople(['Ana', 'Ben', 'Cleo']).namesLine).toBe('with Ana, Ben +1')
      expect(withPeople(['Ana', 'Ben', 'Cleo', 'Dan']).namesLine).toBe('with Ana, Ben +2')
    })

    test('with People off, an activity with people shows no line, and keeps its badge', () => {
      const shows = activityShows({ effort: 'hard', comments: null, people: ['Ana', 'Ben'], tags: [] }, { people: false })
      expect(shows.namesLine).toBeNull()
      expect(read(shows.badges)).toEqual([['Hard', 'Hard']])
    })

    test('with People on again, the stored people show', () => {
      expect(withPeople(['Ana'], { people: true }).namesLine).toBe('with Ana')
    })
  })

  describe("the row's line names people only", () => {
    const TAGS_ON = { tags: true }
    const shows = (people: string[], tags: string[], switches: FeatureSwitches = TAGS_ON) =>
      activityShows({ effort: null, comments: null, people, tags }, switches)

    test('with tags beside people, the line names the people alone', () => {
      expect(shows(['Ana', 'Ben'], ['sunrise', 'snow']).namesLine).toBe('with Ana, Ben')
    })

    test('with tags and nobody, there is no line', () => {
      expect(shows([], ['sunrise']).namesLine).toBeNull()
    })

    test('with tags and People off, there is no line', () => {
      expect(shows(['Ana'], ['sunrise'], { tags: true, people: false }).namesLine).toBeNull()
    })

    test('with people and no tag, the line is the same', () => {
      expect(shows(['Ana'], []).namesLine).toBe('with Ana')
    })
  })
})

describe('what a trail shows of its family', () => {
  const rated = (...ratings: (number | null)[]) => ratings.map((rating) => ({ effort: 'hard', rating, weather: 'rain' }))

  test('a family rated 4 and 5 shows "4.5 ★", spoken "rated 4.5 out of 5 on average"', () => {
    expect(read(trailShows(rated(4, 5), {}))).toEqual([['4.5 ★', 'rated 4.5 out of 5 on average']])
  })

  test('an unrated member is left out of the average', () => {
    expect(read(trailShows(rated(4, null, 5), {}))).toEqual([['4.5 ★', 'rated 4.5 out of 5 on average']])
  })

  test('the average is rounded half up to one decimal', () => {
    expect(read(trailShows(rated(4, 4, 4, 5), {}))).toEqual([['4.3 ★', 'rated 4.3 out of 5 on average']])
    expect(read(trailShows(rated(3, 4, 4), {}))).toEqual([['3.7 ★', 'rated 3.7 out of 5 on average']])
  })

  test('a whole average keeps its decimal', () => {
    expect(read(trailShows(rated(4, 4), {}))).toEqual([['4.0 ★', 'rated 4.0 out of 5 on average']])
  })

  test('a family with no rating, and an empty family, show no badge', () => {
    expect(trailShows(rated(null, null), {})).toEqual([])
    expect(trailShows([], {})).toEqual([])
  })

  test('a stored rating out of 1 to 5 is left out of the average', () => {
    expect(read(trailShows(rated(4, 0, 6, 2.5, 5), {}))).toEqual([['4.5 ★', 'rated 4.5 out of 5 on average']])
    expect(trailShows(rated(0, 6), {})).toEqual([])
  })

  test('with Rating off, nothing shows; the effort and weather of the family never do', () => {
    expect(trailShows(rated(4, 5), { rating: false, weather: true })).toEqual([])
    expect(trailShows(rated(null), { weather: true })).toEqual([])
  })

  test('in the rating colour of the theme', () => {
    const [badge] = trailShows(rated(4), {})
    expect(badge.color(lightColors)).toBe(lightColors.rating)
    expect(badge.color(darkColors)).toBe(darkColors.rating)
  })
})

describe('the values a save form gives', () => {
  test('save every field left empty as none, since no field is required', () => {
    expect(savedFieldValues({}, {})).toEqual({ effort: null, rating: null, weather: null, comments: null, people: [], tags: [] })
    expect(savedFieldValues({ effort: null, comments: null }, {})).toEqual({ effort: null, rating: null, weather: null, comments: null, people: [], tags: [] })
    expect(savedFieldValues({}, { weather: true })).toEqual({ effort: null, rating: null, weather: null, comments: null, people: [], tags: [] })
  })

  test('save an effort and no description, or a description and no effort', () => {
    expect(savedFieldValues({ effort: 'easy' }, {})).toEqual({ effort: 'easy', rating: null, weather: null, comments: null, people: [], tags: [] })
    expect(savedFieldValues({ comments: 'a walk' }, {})).toEqual({ effort: null, rating: null, weather: null, comments: 'a walk', people: [], tags: [] })
  })

  test('carry the effort and the trimmed description', () => {
    expect(savedFieldValues({ effort: 'moderate', comments: '  Muddy  ' }, {})).toEqual({ effort: 'moderate', rating: null, weather: null, comments: 'Muddy', people: [], tags: [] })
  })

  test('save a blank description as none', () => {
    expect(savedFieldValues({ effort: 'max', comments: '   ' }, {})).toEqual({ effort: 'max', rating: null, weather: null, comments: null, people: [], tags: [] })
    expect(savedFieldValues({ effort: 'max' }, {})).toEqual({ effort: 'max', rating: null, weather: null, comments: null, people: [], tags: [] })
  })

  test('save the names selected, trimmed, one per key, the first spelling kept', () => {
    expect(savedFieldValues({ people: ['Ana', ' Zoé ', 'ana', '  '] }, {}).people).toEqual(['Ana', 'Zoé'])
    expect(savedFieldValues({ effort: 'easy' }, {}).people).toEqual([])
  })

  test('save no names with People off, names selected included', () => {
    expect(savedFieldValues({ people: ['Ana'] }, { people: false })).toEqual({ effort: null, rating: null, weather: null, comments: null, people: [], tags: [] })
  })

  test('save the tags selected with Tags on, each field its own names', () => {
    const entered = { people: ['Ana', 'snow'], tags: ['snow', ' Sunrise ', 'SNOW'] }
    expect(savedFieldValues(entered, { tags: true })).toMatchObject({ people: ['Ana', 'snow'], tags: ['snow', 'Sunrise'] })
  })

  test('save no tag with Tags off, the default, tags selected included', () => {
    expect(savedFieldValues({ people: ['Ana'], tags: ['snow'] }, {})).toMatchObject({ people: ['Ana'], tags: [] })
    expect(savedFieldValues({ tags: ['snow'] }, { tags: false }).tags).toEqual([])
  })

  test('save a field not asked as none, a value entered for it included', () => {
    const entered = { effort: 'hard', weather: 'snow', comments: 'Windy' }
    expect(savedFieldValues(entered, { effort: false })).toEqual({ effort: null, rating: null, weather: null, comments: 'Windy', people: [], tags: [] })
    expect(savedFieldValues(entered, { description: false })).toEqual({ effort: 'hard', rating: null, weather: null, comments: null, people: [], tags: [] })
  })

  test('save the rating given while Rating is on, and none with Rating off', () => {
    expect(savedFieldValues({ rating: 4 }, {})).toEqual({ effort: null, rating: 4, weather: null, comments: null, people: [], tags: [] })
    expect(savedFieldValues({ rating: 4 }, { rating: false })).toEqual({ effort: null, rating: null, weather: null, comments: null, people: [], tags: [] })
  })

  test('save the weather picked while Weather is on', () => {
    expect(savedFieldValues({ weather: 'wind' }, { weather: true })).toEqual({ effort: null, rating: null, weather: 'wind', comments: null, people: [], tags: [] })
  })
})
