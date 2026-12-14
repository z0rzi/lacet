// Stand-ins for the components: under test is what the list gives, not what it draws.
jest.mock('../people/PeoplePage', () => ({ PeoplePage: () => null }))
jest.mock('../elevation/ElevationGraph', () => ({ ElevationGraph: () => null }))

import { FEATURES } from '..'
import { elevationGraph, featurePage, hasFeaturePage } from '../components'
import { ElevationGraph } from '../elevation/ElevationGraph'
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

test("Elevation's code opens no page, though the feature has a component", () => {
  expect(hasFeaturePage('elevation')).toBe(false)
  expect(featurePage('elevation')).toBeNull()
})

test("the list gives Elevation's graph and its height, 62 dp", () => {
  expect(elevationGraph.component).toBe(ElevationGraph)
  expect(elevationGraph.height).toBe(62)
})

test('People is the one feature that has a page', () => {
  expect(FEATURES.filter((f) => hasFeaturePage(f.code)).map((f) => f.code)).toEqual(['people'])
})

test('an unknown code gives none', () => {
  expect(featurePage('weather')).toBeNull()
  expect(featurePage('')).toBeNull()
})
