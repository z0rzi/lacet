jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))
jest.mock('../../data/activities', () => ({ activitiesRepository: {} }))

import { Text } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import type { ActivityOverviewRow } from '../../data/activities/types'
import type { TrailSummary } from '../../data/trails/types'
import { usePreferencesStore } from '../../settings/preferencesStore'
import { useActivitiesStore } from '../../store/activitiesStore'
import { TrailSummaryRow } from '../TrailSummaryRow'

const TRAIL: TrailSummary = {
  id: 3, name: 'Ridge loop', difficulty: 'hard', sport: 'hike',
  metrics: { distanceMeters: 8000, elevationGainMeters: 600, elevationLossMeters: 600 }, createdAt: 0,
}

const outing = (id: number, linkedTrailId: number | null, rating: number | null): ActivityOverviewRow => ({
  id, name: `Outing ${id}`, effort: null, rating, weather: null, sport: 'hike', comments: null, people: [], tags: [],
  metrics: { distanceMeters: 8000, durationSeconds: 7200, elevationGainMeters: 600, elevationLossMeters: 600 },
  linkedTrailId, startedAt: id, createdAt: id, overviewGeometry: null, start: null,
})

let root: ReactTestRenderer

function row() {
  act(() => {
    root = create(<TrailSummaryRow trail={TRAIL} />)
  })
}

// What a screen reader speaks of each of the row's badges.
const spokenBadges = () =>
  root.root.findAllByType(Text).flatMap((text) => (typeof text.props.children === 'string' && text.props.accessibilityLabel
    ? [[text.props.children, text.props.accessibilityLabel]]
    : []))

beforeEach(() => {
  usePreferencesStore.setState({ featureSwitches: {} })
  useActivitiesStore.setState({ activities: [outing(1, 3, 4), outing(2, 3, 5), outing(3, 8, 1), outing(4, null, 1)] })
})

afterEach(() => act(() => root.unmount()))

test("a trail's summary row shows its difficulty, then its family's average rating, from the stores", () => {
  row()
  expect(spokenBadges()).toEqual([['Hard', 'Hard'], ['4.5 ★', 'rated 4.5 out of 5 on average']])
})

test("a new rating in the trail's family shows at once", () => {
  row()
  act(() => useActivitiesStore.setState((s) => ({ activities: [...s.activities, outing(5, 3, 1)] })))
  expect(spokenBadges()).toEqual([['Hard', 'Hard'], ['3.3 ★', 'rated 3.3 out of 5 on average']])
})

test('with Rating off, the row shows the difficulty alone', () => {
  usePreferencesStore.setState({ featureSwitches: { rating: false } })
  row()
  expect(spokenBadges()).toEqual([['Hard', 'Hard']])
})
