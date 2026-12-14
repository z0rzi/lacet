jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), ...jest.requireActual('../../log/decimals'), logEvent: jest.fn() }))
jest.mock('../../async/nextFrame', () => ({ nextFrame: async () => {} }))
jest.mock('../../data/activities', () => ({
  activitiesRepository: { listOverviewRows: jest.fn(), getActivity: jest.fn() },
}))
jest.mock('../../data/trails', () => ({ trailsRepository: { getTrail: jest.fn() } }))
jest.mock('@gorhom/bottom-sheet', () => ({ __esModule: true, ...jest.requireActual('@gorhom/bottom-sheet/mock') }))
jest.mock('../../features/people/PeoplePage', () => ({ PeoplePage: () => null }))
jest.mock('../../recording/SportSheet', () => ({ SportSheet: () => null }))
jest.mock('expo-router', () => ({ useIsFocused: () => mockPhone.focused, useRouter: () => ({ push: jest.fn() }) }))
jest.mock('../../recording/appActivity', () => ({
  ...jest.requireActual('../../recording/appActivity'),
  useAppActive: () => mockPhone.active,
}))
// Both read the live position of gorhom's sheet, which its mock does not have.
jest.mock('../useSheetOpen', () => ({ useSheetOpen: () => mockPhone.open }))
jest.mock('../CardFrame', () => ({ CardFrame: ({ children }: { children: React.ReactNode }) => children }))

import { Text } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { activitiesRepository } from '../../data/activities'
import { routeDisplay } from '../../elevation'
import { logEvent } from '../../log'
import { overviewRow, saved, savedTrail, toblerFlatKmh } from '../../movingTime/__tests__/support/savedActivities'
import { walk } from '../../movingTime/__tests__/support/walks'
import { RecordingInfoSheet } from '../../recording/RecordingInfoSheet'
import { useRecordingStore } from '../../recording/recordingStore'
import { useActivitiesStore } from '../../store/activitiesStore'
import { MapInfoSheet } from '../MapInfoSheet'
import { sheetRest } from '../sheetRest'

const repo = jest.mocked(activitiesRepository)

const CARD_COLLAPSED = { focused: true, active: true, open: false }
const CARD_OPEN = { ...CARD_COLLAPSED, open: true }
let mockPhone = CARD_COLLAPSED

const flat = walk([{ meters: 25000 }])
const trail = savedTrail(4, [flat])
const display = routeDisplay('trail', [flat], 0)!
const rest = sheetRest({ mode: 'recording', graphHeight: 62, navRowHeight: 72, systemInset: 0 })

// The Map's card while a ride is recorded along the trail, at its start.
const card = () => (
  <MapInfoSheet mode="recording" rest={rest} display={display} puck={0} onSettled={() => {}}>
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
