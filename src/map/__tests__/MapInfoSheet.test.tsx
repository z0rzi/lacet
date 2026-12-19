jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), ...jest.requireActual('../../log/decimals'), logEvent: jest.fn() }))
jest.mock('../../async/nextFrame', () => ({ nextFrame: async () => {} }))
jest.mock('../../data/activities', () => ({
  activitiesRepository: { listOverviewRows: jest.fn(), getActivity: jest.fn() },
}))
jest.mock('../../data/trails', () => ({ trailsRepository: { getTrail: jest.fn() } }))
jest.mock('@gorhom/bottom-sheet', () => ({ __esModule: true, ...jest.requireActual('@gorhom/bottom-sheet/mock') }))
jest.mock('../../features/people/PeoplePage', () => ({ PeoplePage: () => null }))
jest.mock('../../features/tags/TagsPage', () => ({ TagsPage: () => null }))
jest.mock('../../recording/SportSheet', () => ({ SportSheet: () => null }))
jest.mock('expo-router', () => ({ useIsFocused: () => mockPhone.focused, useRouter: () => ({ push: jest.fn() }) }))
jest.mock('../../recording/appActivity', () => ({
  ...jest.requireActual('../../recording/appActivity'),
  useAppActive: () => mockPhone.active,
}))
// Both read the live position of gorhom's sheet, which its mock does not have.
jest.mock('../useSheetOpen', () => ({ useSheetOpen: () => mockPhone.open }))
jest.mock('../CardFrame', () => ({ CardFrame: ({ children }: { children: React.ReactNode }) => children }))

import BottomSheet from '@gorhom/bottom-sheet'
import { Profiler } from 'react'
import { Text } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { SHEET_SPRING } from '../../components/sheetSpring'
import { activitiesRepository } from '../../data/activities'
import type { TrackPoint } from '../../data/activities/types'
import { routeDisplay } from '../../elevation'
import { logEvent } from '../../log'
import { overviewRow, saved, savedTrail, toblerFlatKmh } from '../../movingTime/__tests__/support/savedActivities'
import { walk } from '../../movingTime/__tests__/support/walks'
import { RecordingInfoSheet } from '../../recording/RecordingInfoSheet'
import { useRecordingStore } from '../../recording/recordingStore'
import { usePreferencesStore } from '../../settings/preferencesStore'
import { useActivitiesStore } from '../../store/activitiesStore'
import { MapInfoSheet } from '../MapInfoSheet'
import { sheetRest } from '../sheetRest'
import { useGraphPuck } from '../useGraphPuck'
import { useMapCard } from '../useMapCard'

const repo = jest.mocked(activitiesRepository)

const CARD_COLLAPSED = { focused: true, active: true, open: false }
const CARD_OPEN = { ...CARD_COLLAPSED, open: true }
let mockPhone = CARD_COLLAPSED

const flat = walk([{ meters: 25000 }])
const trail = savedTrail(4, [flat])
const display = routeDisplay('trail', [flat], 0)!
const rest = sheetRest({ mode: 'recording', headHeight: 62, navRowHeight: 72, systemInset: 0 })

// The Map's card while a ride is recorded along the trail, at its start.
const card = () => (
  <MapInfoSheet mode="recording" rest={rest} head={null} onSettled={() => {}}>
    <RecordingInfoSheet sport="ride" trail={trail} display={display} puck={0} onRemoveTrail={() => {}} />
  </MapInfoSheet>
)

let root: ReactTestRenderer
// Lets a read asked for land.
const after = (change: () => void) =>
  act(async () => {
    change()
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
const turn = (phone: typeof mockPhone) =>
  after(() => {
    mockPhone = phone
    root.update(card())
  })
const curveLines = () => jest.mocked(logEvent).mock.calls.map(([, , message]) => message).filter((message) => message.startsWith('personal curve'))
const endLine = () =>
  root.root.findAllByType(Text).map((node) => node.props.children).find((text) => typeof text === 'string' && text.startsWith('Trail end'))
const changeActivities = () => after(() => useActivitiesStore.setState((s) => ({ version: s.version + 1 })))

// Three saved rides at `kmh` on the flat.
const saveRidesAt = (kmh: number) => {
  const rides = [1, 2, 3].map((id) => saved(id, toblerFlatKmh / kmh, 'ride'))
  repo.listOverviewRows.mockImplementation(async () => rides.map(overviewRow))
  repo.getActivity.mockImplementation(async (id) => rides.find((ride) => ride.id === id) ?? null)
}

beforeEach(async () => {
  useRecordingStore.getState().reset()
  saveRidesAt(25)
  // A version no earlier test read at: the curve is to be read again.
  await changeActivities()
  mockPhone = CARD_COLLAPSED
  await after(() => {
    root = create(card())
  })
})

afterEach(() => {
  act(() => root.unmount())
  jest.mocked(logEvent).mockClear()
})

test('the card moves on the spring every sheet shares', () => {
  expect(root.root.findByType(BottomSheet).props.animationConfigs).toBe(SHEET_SPRING)
})

describe("the walker's outings behind the card of a recording", () => {
  test('are read when the card opens, not while it is collapsed', async () => {
    expect(curveLines()).toEqual([])
    await turn(CARD_OPEN)
    expect(curveLines()).toEqual(['personal curve read'])
    expect(endLine()).toBe('Trail end in 1 h 00 (25.0 km)')
  })

  test('are not read again when it opens again with nothing changed', async () => {
    await turn(CARD_OPEN)
    await turn(CARD_COLLAPSED)
    await turn(CARD_OPEN)
    expect(curveLines()).toEqual(['personal curve read'])
  })

  test('are read again at the next opening when they changed while it was collapsed', async () => {
    await turn(CARD_OPEN)
    await turn(CARD_COLLAPSED)
    saveRidesAt(12.5)
    await changeActivities()
    expect(curveLines()).toEqual(['personal curve read'])
    expect(endLine()).toBe('Trail end in 1 h 00 (25.0 km)')
    await turn(CARD_OPEN)
    expect(curveLines()).toEqual(['personal curve read', 'personal curve read'])
    expect(endLine()).toBe('Trail end in 2 h 00 (25.0 km)')
  })

  test('are read again at the next opening after a failed read', async () => {
    repo.listOverviewRows.mockRejectedValueOnce(new TypeError('database is locked'))
    await turn(CARD_OPEN)
    await turn(CARD_COLLAPSED)
    expect(curveLines()).toEqual(['personal curve read failed'])
    await turn(CARD_OPEN)
    expect(curveLines()).toEqual(['personal curve read failed', 'personal curve read'])
  })

  test.each([
    ['the Map is covered', { ...CARD_OPEN, focused: false }],
    ['the app is in the background', { ...CARD_OPEN, active: false }],
  ])('are not read while %s, its card left open', async (_, unseen) => {
    await turn(unseen)
    expect(curveLines()).toEqual([])
    await turn(CARD_OPEN)
    expect(curveLines()).toEqual(['personal curve read'])
  })
})

// The same ride's card with Elevation off, built as the Map builds it.
function AheadHeadCard({ puck }: { puck: number | null | undefined }) {
  const { rest: headRest, head, details } = useMapCard({
    mode: 'recording',
    trail,
    activity: null,
    recordingSport: 'ride',
    display,
    puck,
    systemInset: 0,
    onSelectActivity: () => {},
    onViewLinkedTrail: () => {},
    onRemoveTrail: () => {},
  })
  return (
    <MapInfoSheet mode="recording" rest={headRest} head={head} onSettled={() => {}}>
      {details}
    </MapInfoSheet>
  )
}

describe("the walker's outings with the ahead lines as the card's head", () => {
  const turnHead = (phone: typeof mockPhone) =>
    after(() => {
      mockPhone = phone
      root.update(<AheadHeadCard puck={0} />)
    })

  beforeEach(() => after(() => usePreferencesStore.setState({ featureSwitches: { elevation: false } })))
  afterEach(() => after(() => usePreferencesStore.setState({ featureSwitches: {} })))

  test('are read while it is collapsed on the visible Map, and not again when it opens', async () => {
    await turnHead(CARD_COLLAPSED)
    expect(curveLines()).toEqual(['personal curve read'])
    expect(endLine()).toBe('Trail end in 1 h 00 (25.0 km)')
    await turnHead(CARD_OPEN)
    expect(curveLines()).toEqual(['personal curve read'])
  })

  test.each([
    ['the Map is covered', { ...CARD_COLLAPSED, focused: false }],
    ['the app is in the background', { ...CARD_COLLAPSED, active: false }],
  ])('are not read while %s, and are once it is seen again', async (_, unseen) => {
    await turnHead(unseen)
    expect(curveLines()).toEqual([])
    await turnHead(CARD_COLLAPSED)
    expect(curveLines()).toEqual(['personal curve read'])
  })
})

describe("the walk's place on the trail, with the ahead lines as the card's head", () => {
  // The first line at each commit of the card, what the phone draws in passing included.
  let said: string[]
  const place = () => {
    const [line] = root.root
      .findAllByType(Text)
      .map((node) => node.props.children)
      .filter((text) => typeof text === 'string' && /^(Trail end in|Not on the trail)/.test(text))
    return /\((.*)\)/.exec(line)?.[1] ?? line
  }

  function FollowedCard() {
    const livePoints = useRecordingStore((s) => s.livePoints)
    return (
      <Profiler id="card" onRender={() => said.push(place())}>
        <AheadHeadCard puck={useGraphPuck('recording', display, livePoints)} />
      </Profiler>
    )
  }
  const turnTo = (phone: typeof mockPhone) =>
    after(() => {
      mockPhone = phone
      root.update(<FollowedCard />)
    })

  // The ride so far: one point every 10 m of the trail, then any of `astray`.
  const rideTo = (meters: number, astray: TrackPoint[] = []) =>
    after(() =>
      useRecordingStore.setState({
        livePoints: [...flat.slice(0, meters / 10 + 1), ...astray].map((point) => ({ ...point, segment: 0 })),
      }),
    )
  const farOff = [{ ...flat[0], lat: 1 }]

  beforeEach(async () => {
    said = []
    await after(() => usePreferencesStore.setState({ featureSwitches: { elevation: false } }))
  })
  afterEach(() => after(() => usePreferencesStore.setState({ featureSwitches: {} })))

  test('is said from the first time the lines are drawn', async () => {
    await rideTo(10000)
    await turnTo(CARD_COLLAPSED)
    expect(new Set(said)).toEqual(new Set(['15.0 km']))
  })

  test.each([
    ['the Map is covered', { ...CARD_COLLAPSED, focused: false }],
    ['the app is in the background', { ...CARD_COLLAPSED, active: false }],
  ])('holds while %s, points coming in, and is the new one as soon as it is seen again', async (_, unseen) => {
    await rideTo(10000)
    await turnTo(CARD_COLLAPSED)
    said = []
    await turnTo(unseen)
    await rideTo(20000)
    expect(new Set(said)).toEqual(new Set(['15.0 km']))
    said = []
    await turnTo(CARD_COLLAPSED)
    expect(new Set(said)).toEqual(new Set(['5.0 km']))
  })

  test('is not said at all, off the trail neither, until the Map is first seen', async () => {
    await rideTo(10000)
    await turnTo({ ...CARD_COLLAPSED, active: false })
    expect(new Set(said)).toEqual(new Set([undefined]))
    said = []
    await turnTo(CARD_COLLAPSED)
    expect(new Set(said)).toEqual(new Set(['15.0 km']))
  })

  test('is none once off the trail, which holds unseen too, until the walk is back on it', async () => {
    await rideTo(10000, farOff)
    await turnTo(CARD_COLLAPSED)
    await turnTo({ ...CARD_COLLAPSED, focused: false })
    await rideTo(20000)
    expect(new Set(said)).toEqual(new Set(['Not on the trail']))
    said = []
    await turnTo(CARD_COLLAPSED)
    expect(new Set(said)).toEqual(new Set(['5.0 km']))
  })
})
