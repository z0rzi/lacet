import { Ionicons } from '@expo/vector-icons'
import { FEATURES, featureIsOn, showsSwitch } from '..'

const feature = (code: string) => FEATURES.find((f) => f.code === code)!

test('the list holds the eleven features in order, each with its name', () => {
  expect(FEATURES.map((f) => [f.code, f.name])).toEqual([
    ['time', 'Time'],
    ['distance', 'Distance'],
    ['pace', 'Pace'],
    ['elevation', 'Elevation'],
    ['ahead', 'Ahead'],
    ['effort', 'Effort'],
    ['rating', 'Rating'],
    ['weather', 'Weather'],
    ['description', 'Description'],
    ['people', 'People'],
    ['tags', 'Tags'],
  ])
})

test('every feature has a name, an icon of the Ionicons set and a description', () => {
  for (const f of FEATURES) {
    expect(f.name.trim()).not.toBe('')
    expect(f.description.trim()).not.toBe('')
    expect(Ionicons.glyphMap).toHaveProperty(f.icon)
  }
})

test('codes are unique', () => {
  expect(new Set(FEATURES.map((f) => f.code)).size).toBe(FEATURES.length)
})

test('time and distance have no switch, every feature but Weather and Tags starts on', () => {
  expect(FEATURES.filter((f) => !f.hasSwitch).map((f) => f.code)).toEqual(['time', 'distance'])
  expect(FEATURES.filter((f) => !f.startsOn).map((f) => f.code)).toEqual(['weather', 'tags'])
})

test('people declares the people field', () => {
  expect(feature('people').fields.map((f) => f.code)).toEqual(['people'])
})

test('tags declares the tags field, on the tags pair, and the tags section', () => {
  expect(feature('tags').fields).toEqual([expect.objectContaining({ code: 'tags', storage: 'links', pair: 'tags', label: 'Tags' })])
  expect(feature('tags').sections.map((section) => section.code)).toEqual(['tags'])
})

describe('whether a feature is on', () => {
  test('a feature with no switch is on whatever is stored', () => {
    expect(featureIsOn('time', {})).toBe(true)
    expect(featureIsOn('distance', { effort: false, description: false })).toBe(true)
  })

  test('a feature with a switch is on its default with nothing stored', () => {
    expect(featureIsOn('effort', {})).toBe(true)
    expect(featureIsOn('description', { effort: false })).toBe(true)
    expect(featureIsOn('people', {})).toBe(true)
    expect(featureIsOn('rating', {})).toBe(true)
    expect(featureIsOn('weather', {})).toBe(false)
    expect(featureIsOn('tags', {})).toBe(false)
  })

  test('a stored choice wins over the default', () => {
    expect(featureIsOn('effort', { effort: false })).toBe(false)
    expect(featureIsOn('description', { description: false })).toBe(false)
    expect(featureIsOn('people', { people: false })).toBe(false)
    expect(featureIsOn('rating', { rating: false })).toBe(false)
    expect(featureIsOn('weather', { weather: true })).toBe(true)
    expect(featureIsOn('tags', { tags: true })).toBe(true)
  })
})

describe('whether a row shows a switch', () => {
  test('not for a feature with no switch', () => {
    expect(showsSwitch(feature('time'))).toBe(false)
    expect(showsSwitch(feature('distance'))).toBe(false)
  })

  test('not yet for a feature with a switch but no field and no section', () => {
    expect(showsSwitch(feature('pace'))).toBe(false)
  })

  test('for a feature with a switch and a section, without a field', () => {
    expect(showsSwitch(feature('elevation'))).toBe(true)
    expect(showsSwitch(feature('ahead'))).toBe(true)
  })

  test('for a feature with a switch and a field', () => {
    expect(showsSwitch(feature('effort'))).toBe(true)
    expect(showsSwitch(feature('description'))).toBe(true)
    expect(showsSwitch(feature('people'))).toBe(true)
    expect(showsSwitch(feature('rating'))).toBe(true)
    expect(showsSwitch(feature('weather'))).toBe(true)
    expect(showsSwitch(feature('tags'))).toBe(true)
  })
})
