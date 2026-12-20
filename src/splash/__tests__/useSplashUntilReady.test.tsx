import * as ExpoSplash from 'expo-splash-screen'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { setFadeRelease } from '../../../modules/splash'
import { activitiesRepository } from '../../data/activities'
import type { RecordingSession } from '../../data/activities/types'
import { useMapStore } from '../../store/mapStore'
import { holdReadinessBack } from '../heldReadiness'
import { useSplashUntilReady } from '../useSplashUntilReady'

jest.mock('expo-splash-screen', () => ({ hide: jest.fn() }))
jest.mock('../../../modules/splash', () => ({ setFadeRelease: jest.fn(), splashModuleMissing: false }))
jest.mock('../../data/activities', () => ({ activitiesRepository: { getActiveSession: jest.fn() } }))
jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))

const getActiveSession = jest.mocked(activitiesRepository.getActiveSession)
const hide = jest.mocked(ExpoSplash.hide)
const releases = () => jest.mocked(setFadeRelease).mock.calls.map(([ms]) => ms)

function Root({ databaseFailed }: { databaseFailed: boolean }) {
  useSplashUntilReady(databaseFailed)
  return null
}

let root: ReactTestRenderer
const open = (databaseFailed = false) =>
  act(() => {
    root = create(<Root databaseFailed={databaseFailed} />)
  })
const decideCamera = () => act(() => useMapStore.getState().startFollow(Symbol('mount'), 'position'))
const promisesSettle = () => act(async () => {})

beforeEach(() => {
  jest.useFakeTimers()
  jest.clearAllMocks()
  getActiveSession.mockResolvedValue(null)
  useMapStore.setState({ launchMount: null })
})

afterEach(() => {
  act(() => root.unmount())
  jest.useRealTimers()
})

test('the splash is held until the launch camera is decided, then let go in that same turn, before any read', () => {
  open()
  expect(hide).not.toHaveBeenCalled()
  // No promise settles in here: what waited for one would not have run yet.
  decideCamera()
  expect(hide).toHaveBeenCalledTimes(1)
  expect(releases()).toEqual([691])
  expect(hide.mock.invocationCallOrder[0]).toBeLessThan(getActiveSession.mock.invocationCallOrder[0])
})

test('a live recording, read once the splash is let go, makes a fade still waiting start', async () => {
  getActiveSession.mockResolvedValue({ id: 7, pausedAt: null } as RecordingSession)
  open()
  decideCamera()
  expect(releases()).toEqual([691])
  await promisesSettle()
  expect(releases()).toEqual([691, 0])
  expect(hide).toHaveBeenCalledTimes(1)
})

test('a database that failed lets it go at once, without being read', async () => {
  open(true)
  expect(hide).toHaveBeenCalledTimes(1)
  await promisesSettle()
  expect(getActiveSession).not.toHaveBeenCalled()
})

describe('with readiness held back', () => {
  test('the splash is let go that long after the launch camera is decided, on that launch alone', () => {
    const letGo = holdReadinessBack(3000)
    open()
    act(() => jest.advanceTimersByTime(5000))
    decideCamera()
    act(() => jest.advanceTimersByTime(2999))
    expect(hide).not.toHaveBeenCalled()
    act(() => jest.advanceTimersByTime(1))
    expect(hide).toHaveBeenCalledTimes(1)

    act(() => root.unmount())
    letGo()
    open()
    expect(hide).toHaveBeenCalledTimes(2)
  })

  test('a database that failed lets it go at once', () => {
    const letGo = holdReadinessBack(3000)
    open(true)
    expect(hide).toHaveBeenCalledTimes(1)
    letGo()
  })
})
