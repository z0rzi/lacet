// Stand-ins for the components: under test is what the list gives, not what it draws.
jest.mock('../people/PeoplePage', () => ({ PeoplePage: () => null }))
jest.mock('../tags/TagsPage', () => ({ TagsPage: () => null }))
jest.mock('../elevation/ElevationSection', () => ({ ElevationSection: () => null }))
jest.mock('../ahead/AheadSection', () => ({ AheadSection: () => null }))

import { FEATURES } from '..'
import { AheadSection } from '../ahead/AheadSection'
import { featurePage, featureSections, hasFeaturePage } from '../components'
import { DescriptionSection } from '../description/DescriptionSection'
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

test("Elevation's code opens no page, though the feature has a component", () => {
  expect(hasFeaturePage('elevation')).toBe(false)
  expect(featurePage('elevation')).toBeNull()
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

test('People and Tags are the features that have a page', () => {
  expect(FEATURES.filter((f) => hasFeaturePage(f.code)).map((f) => f.code)).toEqual(['people', 'tags'])
})

test('an unknown code gives none', () => {
  expect(featurePage('weather')).toBeNull()
  expect(featurePage('')).toBeNull()
})
