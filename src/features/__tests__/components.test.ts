// A stand-in for the page: under test is which page a code opens, not what the page draws.
jest.mock('../people/PeoplePage', () => ({ PeoplePage: () => null }))

import { FEATURES } from '..'
import { featurePage, hasFeaturePage } from '../components'
import { PeoplePage } from '../people/PeoplePage'

test("People's code gives its page, titled People, with its feature", () => {
  const found = featurePage('people')
  expect(found?.page).toBe(PeoplePage)
  expect(found?.title).toBe('People')
  expect(found?.feature.code).toBe('people')
})

test('a feature without a page gives none', () => {
  expect(featurePage('effort')).toBeNull()
})

test('People is the one feature that has a page', () => {
  expect(FEATURES.filter((f) => hasFeaturePage(f.code)).map((f) => f.code)).toEqual(['people'])
})

test('an unknown code gives none', () => {
  expect(featurePage('weather')).toBeNull()
  expect(featurePage('')).toBeNull()
})
