import * as ExpoSplash from 'expo-splash-screen'
import { setFadeRelease, setNextSplashStill } from '../../../modules/splash'
import { activitiesRepository } from '../../data/activities'
import type { RecordingSession } from '../../data/activities/types'
import { logEvent } from '../../log'
import { chooseNextSplash, fadeAtOnceIfRecording, hideSplash, holdSplash } from '../splash'

jest.mock('expo-splash-screen', () => ({ preventAutoHideAsync: jest.fn(() => Promise.resolve(true)), hide: jest.fn() }))
let mockModuleMissing = false
jest.mock('../../../modules/splash', () => ({
  setFadeRelease: jest.fn(),
  setNextSplashStill: jest.fn(async () => {}),
  get splashModuleMissing() {
    return mockModuleMissing
  },
}))
jest.mock('../../data/activities', () => ({ activitiesRepository: { getActiveSession: jest.fn() } }))
jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))

const native = jest.mocked(setFadeRelease)
const expoHide = jest.mocked(ExpoSplash.hide)
const getActiveSession = jest.mocked(activitiesRepository.getActiveSession)
const SESSION = { id: 7, pausedAt: null } as RecordingSession

beforeEach(() => {
  jest.clearAllMocks()
  mockModuleMissing = false
  getActiveSession.mockResolvedValue(null)
})

test('the splash is held by Expo', () => {
  holdSplash()
  expect(ExpoSplash.preventAutoHideAsync).toHaveBeenCalledTimes(1)
  expect(expoHide).not.toHaveBeenCalled()
})

test('the fade waits for the release of the launch animation, as told before the splash is hidden', () => {
  hideSplash()
  expect(native.mock.calls).toEqual([[691]])
  expect(expoHide).toHaveBeenCalledTimes(1)
  expect(native.mock.invocationCallOrder[0]).toBeLessThan(expoHide.mock.invocationCallOrder[0])
  expect(logEvent).not.toHaveBeenCalled()
})

test.each([
  ['live', SESSION],
  ['paused', { ...SESSION, pausedAt: 1 }],
])('with a %s recording, a splash already let go waits for nothing more', async (_, session) => {
  getActiveSession.mockResolvedValue(session)
  hideSplash()
  await fadeAtOnceIfRecording()
  expect(native.mock.calls).toEqual([[691], [0]])
})

test('without a recording, the fade keeps the release it was told', async () => {
  hideSplash()
  await fadeAtOnceIfRecording()
  expect(native.mock.calls).toEqual([[691]])
})

test('a recording that cannot be read leaves the fade its release, with one warning', async () => {
  getActiveSession.mockRejectedValue(new RangeError('locked'))
  hideSplash()
  await fadeAtOnceIfRecording()
  expect(native.mock.calls).toEqual([[691]])
  expect(jest.mocked(logEvent).mock.calls).toEqual([
    ['warn', 'launch', 'reading the recording for the splash failed', { errorClass: 'RangeError' }],
  ])
})

test('without the native module, or when it throws, Expo hides the splash and one warning is logged', () => {
  native.mockImplementationOnce(() => {
    throw new TypeError('no module')
  })
  hideSplash()
  expect(expoHide).toHaveBeenCalledTimes(1)
  expect(jest.mocked(logEvent).mock.calls).toEqual([
    ['warn', 'launch', 'the splash could not be told what to wait for', { errorClass: 'TypeError' }],
  ])
})

test('a module that refuses every word on the fade is logged once a launch, and the next splash is chosen all the same', async () => {
  getActiveSession.mockResolvedValue(SESSION)
  native.mockImplementation(() => {
    throw new TypeError('no main thread')
  })
  const launch = async () => {
    hideSplash()
    await fadeAtOnceIfRecording()
    await chooseNextSplash()
  }
  const REFUSED = ['warn', 'launch', 'the splash could not be told what to wait for', { errorClass: 'TypeError' }]
  await launch()
  expect(jest.mocked(logEvent).mock.calls).toEqual([REFUSED])
  expect(jest.mocked(setNextSplashStill).mock.calls).toEqual([[true]])
  await launch()
  expect(jest.mocked(logEvent).mock.calls).toEqual([REFUSED, REFUSED])
  native.mockReset()
})

test('a launch without the native module logs one warning, though it also looks for a recording and chooses the next splash', async () => {
  mockModuleMissing = true
  getActiveSession.mockResolvedValue(SESSION)
  native.mockImplementationOnce(() => {
    throw new Error('the splash module is missing')
  })
  hideSplash()
  await fadeAtOnceIfRecording()
  await chooseNextSplash()
  expect(logEvent).toHaveBeenCalledTimes(1)
})
