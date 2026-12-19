// Stand-ins for the components: under test is what the list gives, not what it draws.
jest.mock('../people/PeoplePage', () => ({ PeoplePage: () => null }))
jest.mock('../tags/TagsPage', () => ({ TagsPage: () => null }))
jest.mock('../elevation/ElevationPage', () => ({ ElevationPage: () => null }))
jest.mock('../elevation/ElevationSection', () => ({ ElevationSection: () => null }))
jest.mock('../ahead/AheadSection', () => ({ AheadSection: () => null }))

import { FEATURES } from '..'
import { AheadSection } from '../ahead/AheadSection'
import { featurePage, featureSections, hasFeaturePage } from '../components'
import { DescriptionSection } from '../description/DescriptionSection'
import { ElevationPage } from '../elevation/ElevationPage'
import { ElevationSection } from '../elevation/ElevationSection'
import { PeoplePage } from '../people/PeoplePage'
import { PeopleSection } from '../people/PeopleSection'
import { TagsPage } from '../tags/TagsPage'
import { TagsSection } from '../tags/TagsSection'

test("People's code gives its page, titled People, with its feature", () => {
  const found = featurePage('people')
  expect(found?.page).toBe(PeoplePage)
  expect(found?.title).toBe('People')
  expect(found?.feature.code).toBe('people')
})

test("Tags' code gives its page, titled Tags, with its feature", () => {
  const found = featurePage('tags')
  expect(found?.page).toBe(TagsPage)
  expect(found?.title).toBe('Tags')
  expect(found?.feature.code).toBe('tags')
})

test('a feature without a page gives none', () => {
  expect(featurePage('effort')).toBeNull()
})

test("Elevation's code gives its page, titled Elevation, with its feature", () => {
  const found = featurePage('elevation')
  expect(found?.page).toBe(ElevationPage)
  expect(found?.title).toBe('Elevation')
  expect(found?.feature.code).toBe('elevation')
})

test('a feature with a section and no page gives none', () => {
  expect(hasFeaturePage('ahead')).toBe(false)
  expect(featurePage('ahead')).toBeNull()
})

test('every section a feature declares has its component, and no component is of a section not declared', () => {
  expect(FEATURES.flatMap((f) => f.sections.map((section) => section.code)).sort()).toEqual(Object.keys(featureSections).sort())
  expect(featureSections).toEqual({
    'elevation-graph': ElevationSection,
    ahead: AheadSection,
    description: DescriptionSection,
    people: PeopleSection,
    tags: TagsSection,
  })
})

test('Elevation, People and Tags are the features that have a page', () => {
  expect(FEATURES.filter((f) => hasFeaturePage(f.code)).map((f) => f.code)).toEqual(['elevation', 'people', 'tags'])
})

test('an unknown code gives none', () => {
  expect(featurePage('weather')).toBeNull()
  expect(featurePage('')).toBeNull()
})
