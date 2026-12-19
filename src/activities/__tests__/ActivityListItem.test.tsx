jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))

import { Text } from 'react-native'
import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer'
import type { ActivitySummary } from '../../data/activities/types'
import { usePreferencesStore } from '../../settings/preferencesStore'
import { ActivityListItem } from '../ActivityListItem'

const DESCRIPTION = 'Fog until the col, then sun on the ridge'

const activity = (comments: string | null, people: string[] = [], tags: string[] = []): ActivitySummary => ({
  id: 7, name: 'Ridge loop', effort: 'moderate', rating: null, weather: null, sport: 'hike', comments, people, tags,
  metrics: { distanceMeters: 8000, durationSeconds: 7200, elevationGainMeters: 600, elevationLossMeters: 600 },
  linkedTrailId: 3, startedAt: 0, createdAt: 0,
})

let root: ReactTestRenderer

function row(
  comments: string | null,
  inFamily: boolean,
  { onSelect = () => {}, people = [], tags = [] }: { onSelect?: (id: number) => void; people?: string[]; tags?: string[] } = {},
) {
  act(() => {
    root = create(
      <ActivityListItem activity={activity(comments, people, tags)} onSelect={onSelect} variant="compact" inFamily={inFamily} />,
    )
  })
}

const descriptionTexts = (node: ReactTestInstance = root.root) =>
  node.findAllByType(Text).filter((text) => text.props.children === DESCRIPTION)

// The row's texts, each as the words it shows.
const words = () =>
  root.root.findAllByType(Text).map((text) => [text.props.children].flat(2).filter((child) => typeof child === 'string'))

beforeEach(() => usePreferencesStore.setState({ featureSwitches: {} }))

afterEach(() => act(() => root.unmount()))

test("a family list row shows the activity's description, on two lines at most", () => {
  row(DESCRIPTION, true)
  expect(descriptionTexts().map((text) => text.props.numberOfLines)).toEqual([2])
})

test("a tap on a family list row's description opens the activity, as a tap on the row does", () => {
  const onSelect = jest.fn()
  row(DESCRIPTION, true, { onSelect })
  const [pressable] = root.root.findAll(
    (node) => node.props.accessibilityLabel === 'Show Ridge loop on map' && node.props.onPress !== undefined,
    { deep: false },
  )
  expect(descriptionTexts(pressable)).toHaveLength(1)
  act(() => {
    pressable.props.onPress()
  })
  expect(onSelect).toHaveBeenCalledWith(7)
})

test('a family list row of an activity with no description shows the same texts as before', () => {
  row(null, true)
  const withNone = words()
  act(() => root.unmount())
  usePreferencesStore.setState({ featureSwitches: { description: false } })
  row(DESCRIPTION, true)
  expect(words()).toEqual(withNone)
})

test('with the Description feature off, a family list row shows no description', () => {
  usePreferencesStore.setState({ featureSwitches: { description: false } })
  row(DESCRIPTION, true)
  expect(descriptionTexts()).toHaveLength(0)
})

test('a row of the Activities list shows no description', () => {
  row(DESCRIPTION, false)
  expect(descriptionTexts()).toHaveLength(0)
})

describe('who was there', () => {
  const withLines = () => words().flat().filter((word) => word.startsWith('with '))

  test.each([false, true])('a row of four people reads "with Ana, Ben +2" (in a family: %s)', (inFamily) => {
    row(null, inFamily, { people: ['Ana', 'Ben', 'Cleo', 'Dan'] })
    expect(withLines()).toEqual(['with Ana, Ben +2'])
  })

  test('a row of one person names them', () => {
    row(null, false, { people: ['Ana'] })
    expect(withLines()).toEqual(['with Ana'])
  })

  test('a row with nobody recorded shows the same texts as a row with people and People off', () => {
    row(null, false)
    const withNobody = words()
    act(() => root.unmount())
    usePreferencesStore.setState({ featureSwitches: { people: false } })
    row(null, false, { people: ['Ana', 'Ben'] })
    expect(words()).toEqual(withNobody)
    expect(withLines()).toEqual([])
  })

  test.each([false, true])('with Tags on, a row with tags shows the same texts as one without, its line naming people only (in a family: %s)', (inFamily) => {
    usePreferencesStore.setState({ featureSwitches: { tags: true } })
    row(null, inFamily, { people: ['Ana'] })
    const withoutTags = words()
    act(() => root.unmount())
    row(null, inFamily, { people: ['Ana'], tags: ['sunrise', 'snow'] })
    expect(words()).toEqual(withoutTags)
    expect(withLines()).toEqual(['with Ana'])
    act(() => root.unmount())
    row(null, inFamily, { tags: ['sunrise'] })
    expect(withLines()).toEqual([])
  })
})
