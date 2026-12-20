import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { setFadeRelease, setNextSplashStill } from '../../../modules/splash'
import { activitiesRepository } from '../../data/activities'
import type { NewActivityInput, RecordingSession } from '../../data/activities/types'
import { logEvent } from '../../log'
import { discardRecording, finishRecording, pauseRecording, resumeIfActive, startRecording } from '../../recording/recordingController'
import { useRecordingStore } from '../../recording/recordingStore'
import { holdReadinessBack } from '../heldReadiness'
import { prepareNextSplash } from '../splash'
import { useNextSplash } from '../useNextSplash'

const mockSaveActivity = jest.fn()

jest.mock('expo-splash-screen', () => ({ preventAutoHideAsync: jest.fn(), hide: jest.fn() }))
jest.mock('../../../modules/splash', () => ({ setFadeRelease: jest.fn(), setNextSplashStill: jest.fn(async () => {}) }))
jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))
jest.mock('../../location', () => ({
  hasForegroundAccess: jest.fn(async () => true),
  isLocationAvailable: jest.fn(async () => true),
  startBackgroundTracking: jest.fn(async () => {}),
  stopBackgroundTracking: jest.fn(async () => false),
}))
let mockActive = true
let mockLeaves: (() => void) | null = null
jest.mock('../../recording/appActivity', () => ({
  isAppActive: () => mockActive,
  whenAppActive: async () => {},
  onAppLeavesForeground: (listener: () => void) => {
    mockLeaves = listener
    return () => {
      mockLeaves = null
    }
  },
}))
jest.mock('../../recording/notificationAccess', () => ({ ensureTrackingNotificationAccess: jest.fn() }))
jest.mock('../../store/activitiesStore', () => ({ useActivitiesStore: { getState: () => ({ saveActivity: mockSaveActivity }) } }))
jest.mock('../../data/activities', () => ({
  activitiesRepository: {
    getActiveSession: jest.fn(),
    startSession: jest.fn(),
    discardSession: jest.fn(),
    markPaused: jest.fn(),
    markResumed: jest.fn(),
    getSessionPoints: jest.fn(async () => []),
  },
}))

const RECORDING: RecordingSession = {
  id: 7, startedAt: 1000, linkedTrailId: null, pausedAt: null, pausedMs: 0, currentSegment: 0, segmentStartedAt: 1000, sport: 'hike', company: [],
}
const repository = jest.mocked(activitiesRepository)
const native = jest.mocked(setNextSplashStill)

// Whether each choice the native part was given is the still splash.
const choices = () => native.mock.calls.map(([still]) => still)
const releases = () => jest.mocked(setFadeRelease).mock.calls.map(([ms]) => ms)

function Root() {
  useNextSplash()
  return null
}

let row: RecordingSession | null
let root: ReactTestRenderer

const mount = () =>
  act(async () => {
    root = create(<Root />)
  })
const resume = () => act(async () => void (await resumeIfActive().catch(() => {})))
const pass = (ms: number) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)))
// Long enough for the launch to be over.
const launchEnds = () => pass(3000)
const launch = async (recording: RecordingSession | null) => {
  row = recording
  await mount()
  await resume()
  await launchEnds()
}
// The app goes behind, as on the way to the app switcher.
const leave = () =>
  act(async () => {
    mockActive = false
    mockLeaves?.()
  })
const close = () => act(async () => root.unmount())
const start = () => act(async () => void (await startRecording(async () => 'ready', 'hike', [], 'tap')))

beforeEach(() => {
  jest.useFakeTimers()
  jest.clearAllMocks()
  mockActive = true
  useRecordingStore.setState({ session: null, livePoints: [], resumeSettled: false, interruption: null })
  repository.getActiveSession.mockImplementation(async () => row)
  repository.startSession.mockImplementation(async () => {
    row = RECORDING
    return RECORDING.id
  })
  repository.discardSession.mockImplementation(async () => {
    row = null
  })
  mockSaveActivity.mockImplementation(async () => {
    row = null
    return 31
  })
})

afterEach(() => {
  act(() => root.unmount())
  jest.useRealTimers()
})

test('a launch chooses once it knows whether a recording is live', async () => {
  await mount()
  await launchEnds()
  expect(choices()).toEqual([])
  await resume()
  await launchEnds()
  expect(choices()).toEqual([false])
})

test('the choice and its read of the recording wait until the launch is over', async () => {
  row = null
  await mount()
  await resume()
  const reads = repository.getActiveSession.mock.calls.length
  await pass(2999)
  expect(repository.getActiveSession).toHaveBeenCalledTimes(reads)
  expect(choices()).toEqual([])
  await pass(1)
  expect(choices()).toEqual([false])
})

test('an app closed before its launch is over chooses nothing', async () => {
  row = null
  await mount()
  await resume()
  act(() => root.unmount())
  await launchEnds()
  expect(choices()).toEqual([])
})

test('a launch held back chooses after the hold too', async () => {
  const letGo = holdReadinessBack(5000)
  row = null
  await mount()
  await resume()
  await pass(7999)
  expect(choices()).toEqual([])
  await pass(1)
  expect(choices()).toEqual([false])
  letGo()
})

test('a recording started before the launch is over is chosen for at once', async () => {
  row = null
  await mount()
  await resume()
  await start()
  expect(choices()).toEqual([true])
  await launchEnds()
  expect(choices()).toEqual([true, true])
})

test.each([
  ['live', RECORDING],
  ['paused', { ...RECORDING, pausedAt: 2000 }],
])('a launch with a %s recording chooses the still splash', async (_, recording) => {
  await launch(recording)
  expect(choices()).toEqual([true])
})

test('a launch onto a live JavaScript runtime chooses again', async () => {
  await launch(RECORDING)
  await act(async () => root.unmount())
  await mount()
  await launchEnds()
  expect(choices()).toEqual([true, true])
})

test('a start chooses the still splash, and a pause leaves it', async () => {
  await launch(null)
  await start()
  expect(choices()).toEqual([false, true])
  await act(() => pauseRecording())
  expect(choices()).toEqual([false, true])
})

test.each([
  ['save', () => finishRecording(RECORDING, { sport: 'hike' } as NewActivityInput)],
  ['discard', () => discardRecording(RECORDING.id)],
])('a %s chooses the normal splash', async (_, end) => {
  await launch(RECORDING)
  await act(async () => void (await end()))
  expect(choices()).toEqual([true, false])
})

test('each choice tells what a splash that leaves before JavaScript speaks waits for', async () => {
  await launch(null)
  await start()
  await act(() => discardRecording(RECORDING.id))
  expect(releases()).toEqual([691, 0, 691])
})

test('an app left before its launch is over chooses as it leaves, once', async () => {
  row = null
  await mount()
  await resume()
  await pass(1000)
  await leave()
  expect(choices()).toEqual([false])
  await launchEnds()
  await leave()
  expect(choices()).toEqual([false])
})

test('a launch onto a live JavaScript runtime waits until it is over, though Android has yet to say the app is in front', async () => {
  await launch(null)
  await close()
  mockActive = false
  await mount()
  mockActive = true
  expect(choices()).toEqual([false])
  await launchEnds()
  expect(choices()).toEqual([false, false])
})

test('an app left before the resume is over chooses once it is, waiting for no timer', async () => {
  row = null
  await mount()
  await leave()
  expect(choices()).toEqual([])
  await resume()
  expect(choices()).toEqual([false])
  await launchEnds()
  expect(choices()).toEqual([false])
})

describe('a splash prepared for the next launch', () => {
  const openOnto = async (recording: RecordingSession | null) => {
    row = recording
    await mount()
    await resume()
  }

  test('holds when it is prepared before the launch is over', async () => {
    await openOnto(null)
    await pass(1000)
    await prepareNextSplash('still')
    await launchEnds()
    expect(choices()).toEqual([true])
    expect(releases()).toEqual([691])
  })

  test('holds when the app is left', async () => {
    await openOnto(null)
    await prepareNextSplash('still')
    await leave()
    expect(choices()).toEqual([true])
  })

  test('holds when it is prepared while the app is choosing', async () => {
    await openOnto(null)
    let read = (_: RecordingSession | null) => {}
    repository.getActiveSession.mockImplementationOnce(() => new Promise((resolve) => (read = resolve)))
    await launchEnds()
    await prepareNextSplash('still')
    await act(async () => read(null))
    expect(choices()).toEqual([true])
  })

  test('is used up by that launch, once it is over', async () => {
    await launch(null)
    await prepareNextSplash('still')
    await close()
    await mount()
    await launchEnds()
    expect(choices()).toEqual([false, true, false])
  })

  test('is used up by that launch, left before it is over', async () => {
    await launch(null)
    await prepareNextSplash('still')
    await close()
    await mount()
    await pass(1000)
    await leave()
    expect(choices()).toEqual([false, true, false])
  })

  test('gives way to a recording that starts, then to one that ends', async () => {
    await launch(null)
    await prepareNextSplash('normal')
    await start()
    expect(choices()).toEqual([false, false, true])
    await prepareNextSplash('still')
    await act(() => discardRecording(RECORDING.id))
    expect(choices()).toEqual([false, false, true, true, false])
  })

  test('refused, leaves the choice to the app', async () => {
    await openOnto(null)
    native.mockRejectedValueOnce(new RangeError('no theme'))
    await expect(prepareNextSplash('still')).rejects.toThrow('no theme')
    await launchEnds()
    expect(choices()).toEqual([true, false])
  })
})

const REFUSED = ['warn', 'launch', 'the next splash could not be chosen', { errorClass: 'RangeError' }]
const warnings = () => jest.mocked(logEvent).mock.calls.filter(([level]) => level === 'warn')

test('a launch whose resume fails still chooses for the recording that is live', async () => {
  repository.getSessionPoints.mockRejectedValueOnce(new Error('locked'))
  row = RECORDING
  await mount()
  await resume()
  await launchEnds()
  expect(useRecordingStore.getState()).toMatchObject({ session: null, resumeSettled: true })
  expect(choices()).toEqual([true])
  expect(releases()).toEqual([0])
})

test('a recording that cannot be read leaves the splash chosen before, with one warning', async () => {
  repository.getActiveSession.mockRejectedValue(new RangeError('locked'))
  await mount()
  await resume()
  await launchEnds()
  expect(choices()).toEqual([])
  expect(warnings()).toEqual([REFUSED])
})

test('a choice refused at launch writes one warning and the launch goes on', async () => {
  native.mockRejectedValueOnce(new RangeError('no theme'))
  await launch(null)
  expect(warnings()).toEqual([REFUSED])
  expect(useRecordingStore.getState().resumeSettled).toBe(true)
})

test('a choice refused at a start writes one warning and the recording goes on', async () => {
  await launch(null)
  native.mockRejectedValueOnce(new RangeError('no activity'))
  await start()
  expect(warnings()).toEqual([REFUSED])
  expect(useRecordingStore.getState()).toMatchObject({ session: { id: RECORDING.id }, stream: { kind: 'live' } })
})
