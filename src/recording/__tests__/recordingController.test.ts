const mockSaveActivity = jest.fn()

jest.mock('../../location', () => ({
  hasBackgroundAccess: jest.fn(),
  hasForegroundAccess: jest.fn(),
  isLocationAvailable: jest.fn(),
  promptToEnableLocation: jest.fn(),
  requestBackgroundAccess: jest.fn(),
  requestForegroundAccess: jest.fn(),
  startBackgroundTracking: jest.fn(),
  stopBackgroundTracking: jest.fn(),
}))
jest.mock('../appActivity', () => ({ isAppActive: jest.fn(), whenAppActive: jest.fn() }))
jest.mock('../notificationAccess', () => ({ ensureTrackingNotificationAccess: jest.fn() }))
jest.mock('../../store/activitiesStore', () => ({
  useActivitiesStore: { getState: () => ({ saveActivity: mockSaveActivity }) },
}))
jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))
jest.mock('../../data/activities', () => ({
  activitiesRepository: {
    getActiveSession: jest.fn(),
    startSession: jest.fn(),
    discardSession: jest.fn(),
    markPaused: jest.fn(),
    markResumed: jest.fn(),
    markLinkedTrail: jest.fn(),
    markSport: jest.fn(),
    markCompany: jest.fn(),
    getSessionPoints: jest.fn(),
    getLastSegmentPoint: jest.fn(),
    appendPoints: jest.fn(),
    listOverviewRows: jest.fn(),
    getActivity: jest.fn(),
  },
}))

import * as locationPort from '../../location'
import * as appActivity from '../appActivity'
import * as notificationAccess from '../notificationAccess'
import { activitiesRepository, NewActivityInput, RecordingSession } from '../../data/activities'
import { RECORDING_OPTIONS } from '../options'
import {
  changeCompany,
  changeSport,
  discardRecording,
  ensureStreaming,
  finishRecording,
  pauseRecording,
  prepareStart,
  checkForCapture,
  linkTrailForSave,
  promptForResume,
  promptForStart,
  resumeIfActive,
  resumeRecording,
  startRecording,
} from '../recordingController'
import { useRecordingStore } from '../recordingStore'
import { logEvent } from '../../log'

const repo = jest.mocked(activitiesRepository)
const port = jest.mocked(locationPort)
const app = jest.mocked(appActivity)
const notifications = jest.mocked(notificationAccess)

const recording: RecordingSession = {
  id: 7, startedAt: 1000, linkedTrailId: null, pausedAt: null, pausedMs: 500, currentSegment: 1, segmentStartedAt: 1000, sport: 'hike', company: [],
}
const paused: RecordingSession = { ...recording, pausedAt: 4000 }

function deferred<T = void>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((settle) => {
    resolve = settle
  })
  return { promise, resolve }
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

const stopOutcomes = () =>
  jest.mocked(logEvent).mock.calls.filter((call) => call[2] === 'stream stopped' || call[2] === 'stream stop failed')
const failedStop = ['warn', 'capture', 'stream stop failed', { errorClass: 'Error' }]

// A fake database row and a fake location service. Registration flips when start or stop is called
// rather than when they settle, so an interleaving that issues a start after a pause is observable.
let row: RecordingSession | null
let registered: boolean
let calls: string[]

beforeEach(() => {
  jest.clearAllMocks()
  row = null
  registered = false
  calls = []
  useRecordingStore.setState({
    session: null,
    livePoints: [],
    locationAvailable: null,
    stream: { kind: 'stopped' },
    resumeSettled: false,
    interruption: null,
  })

  repo.getActiveSession.mockImplementation(async () => row)
  repo.startSession.mockImplementation(async (startedAt, sport, company) => {
    row = { id: 42, startedAt, linkedTrailId: null, pausedAt: null, pausedMs: 0, currentSegment: 0, segmentStartedAt: startedAt, sport, company }
    calls.push('startSession')
    return 42
  })
  repo.markPaused.mockImplementation(async (_id, pausedAt) => {
    row = row && { ...row, pausedAt }
    calls.push('markPaused')
  })
  repo.markResumed.mockImplementation(async (_id, pausedMs, currentSegment, segmentStartedAt) => {
    row = row && { ...row, pausedAt: null, pausedMs, currentSegment, segmentStartedAt }
    calls.push('markResumed')
  })
  repo.discardSession.mockImplementation(async () => {
    row = null
  })
  repo.markSport.mockImplementation(async (_id, sport) => {
    row = row && { ...row, sport }
    calls.push('markSport')
  })
  repo.markCompany.mockImplementation(async (_id, company) => {
    row = row && { ...row, company }
    calls.push('markCompany')
  })
  repo.markLinkedTrail.mockImplementation(async (_id, linkedTrailId) => {
    row = row && { ...row, linkedTrailId }
  })
  repo.getSessionPoints.mockResolvedValue([])

  port.requestForegroundAccess.mockResolvedValue(true)
  port.requestBackgroundAccess.mockResolvedValue(true)
  port.hasForegroundAccess.mockResolvedValue(true)
  port.hasBackgroundAccess.mockResolvedValue(true)
  port.isLocationAvailable.mockResolvedValue(true)
  port.promptToEnableLocation.mockResolvedValue(true)
  port.startBackgroundTracking.mockImplementation(async () => {
    registered = true
    calls.push('start')
  })
  port.stopBackgroundTracking.mockImplementation(async () => {
    const wasRunning = registered
    registered = false
    calls.push('stop')
    return wasRunning
  })

  app.isAppActive.mockReturnValue(true)
  app.whenAppActive.mockResolvedValue(undefined)
  notifications.ensureTrackingNotificationAccess.mockImplementation(async () => {
    calls.push('notification')
  })
})

describe('startRecording', () => {
  it('only reports an existing session', async () => {
    row = recording
    await expect(startRecording(promptForStart, 'hike', [], 'tap')).resolves.toBe('already-active')
    expect(port.requestForegroundAccess).not.toHaveBeenCalled()
  })

  it('refuses to start while location is off and the prompt is declined', async () => {
    port.isLocationAvailable.mockResolvedValue(false)
    port.promptToEnableLocation.mockResolvedValue(false)
    await expect(startRecording(promptForStart, 'hike', [], 'tap')).resolves.toBe('location-off')
    expect(repo.startSession).not.toHaveBeenCalled()
    expect(port.startBackgroundTracking).not.toHaveBeenCalled()
  })

  it('starts once the user accepts the location prompt, even before a provider reports available', async () => {
    port.isLocationAvailable.mockResolvedValue(false)
    await expect(startRecording(promptForStart, 'hike', [], 'tap')).resolves.toBe('started')
    expect(port.startBackgroundTracking).toHaveBeenCalledWith(RECORDING_OPTIONS)
    expect(useRecordingStore.getState().stream).toEqual({ kind: 'stopped' })
  })

  it('titles the recording notification with the app name', async () => {
    await startRecording(promptForStart, 'hike', [], 'tap')
    expect(port.startBackgroundTracking).toHaveBeenCalledWith(
      expect.objectContaining({ notification: expect.objectContaining({ title: 'Lacet' }) }),
    )
  })

  it('asks for notification access after the location gate and before writing the session', async () => {
    await startRecording(promptForStart, 'hike', [], 'tap')
    expect(calls).toEqual(['notification', 'startSession', 'start'])
  })

  it('writes the session only once the app is active again', async () => {
    const active = deferred()
    app.whenAppActive.mockReturnValue(active.promise)
    const started = startRecording(promptForStart, 'hike', [], 'tap')
    await settle()
    expect(repo.startSession).not.toHaveBeenCalled()
    active.resolve()
    await expect(started).resolves.toBe('started')
  })

  it('keeps the session and records the fault when the start is rejected while the app is active', async () => {
    port.startBackgroundTracking.mockRejectedValue(new Error('refused'))
    await expect(startRecording(promptForStart, 'hike', [], 'tap')).resolves.toBe('started')
    expect(useRecordingStore.getState().session?.id).toBe(42)
    expect(useRecordingStore.getState().stream).toEqual({ kind: 'faulted', fault: 'start-failed' })
    expect(repo.discardSession).not.toHaveBeenCalled()
  })

  it('records no fault for a start rejected while the app is not active', async () => {
    port.startBackgroundTracking.mockRejectedValue(new Error('backgrounded'))
    app.isAppActive.mockReturnValue(false)
    await startRecording(promptForStart, 'hike', [], 'tap')
    expect(useRecordingStore.getState().stream).toEqual({ kind: 'stopped' })
  })

  it('does not hold other operations behind the location prompt', async () => {
    const prompt = deferred<boolean>()
    port.isLocationAvailable.mockResolvedValue(false)
    port.promptToEnableLocation.mockReturnValue(prompt.promise)
    const started = startRecording(promptForStart, 'hike', [], 'tap')
    await expect(ensureStreaming()).resolves.toBeUndefined()
    prompt.resolve(false)
    await expect(started).resolves.toBe('location-off')
  })

  it('does not hold other operations behind the notification request', async () => {
    const asking = deferred()
    notifications.ensureTrackingNotificationAccess.mockReturnValue(asking.promise)
    const started = startRecording(promptForStart, 'hike', [], 'tap')
    await settle()
    await expect(ensureStreaming()).resolves.toBeUndefined()
    asking.resolve()
    await expect(started).resolves.toBe('started')
  })

  it('does not hold other operations while waiting for the app to become active', async () => {
    const active = deferred()
    app.whenAppActive.mockReturnValue(active.promise)
    const started = startRecording(promptForStart, 'hike', [], 'tap')
    await settle()
    await expect(ensureStreaming()).resolves.toBeUndefined()
    active.resolve()
    await expect(started).resolves.toBe('started')
  })

  it('starts one session when Record is pressed twice before either start queues', async () => {
    const results = await Promise.all([startRecording(promptForStart, 'hike', [], 'tap'), startRecording(promptForStart, 'hike', [], 'tap')])
    expect(results).toEqual(['started', 'started'])
    expect(repo.startSession).toHaveBeenCalledTimes(1)
  })

  it('begins the first segment when the session starts', async () => {
    await startRecording(promptForStart, 'hike', [], 'tap')
    const session = useRecordingStore.getState().session
    expect(session?.segmentStartedAt).toBe(session?.startedAt)
  })

  it('creates the session with the sport chosen, in the write that creates it', async () => {
    await expect(startRecording(promptForStart, 'ride', [], 'tap')).resolves.toBe('started')
    expect(repo.startSession).toHaveBeenCalledTimes(1)
    expect(repo.startSession).toHaveBeenCalledWith(expect.any(Number), 'ride', [])
    expect(row?.sport).toBe('ride')
    expect(useRecordingStore.getState().session?.sport).toBe('ride')
  })

  it('creates the session with its company, one name per key in the order picked, in the write that creates it', async () => {
    await expect(startRecording(promptForStart, 'hike', ['Zoé', ' Ana ', 'ana', ' '], 'tap')).resolves.toBe('started')
    expect(calls).toEqual(['notification', 'startSession', 'start'])
    expect(row?.company).toEqual(['Zoé', 'Ana'])
    expect(useRecordingStore.getState().session?.company).toEqual(['Zoé', 'Ana'])
  })

  it('logs its sport, how many companions it has and its trigger, and no coordinate or name', async () => {
    await startRecording(promptForStart, 'trail-run', [], 'tap')
    row = null
    await startRecording(promptForStart, 'walk', ['Ana', 'Ben'], 'countdown')
    const started = jest.mocked(logEvent).mock.calls.filter((call) => call[2] === 'start started')
    expect(started).toEqual([
      ['info', 'recording', 'start started', { sport: 'trail-run', companions: 0, trigger: 'tap' }],
      ['info', 'recording', 'start started', { sport: 'walk', companions: 2, trigger: 'countdown' }],
    ])
  })

  it('creates no session when the gate refuses', async () => {
    port.requestForegroundAccess.mockResolvedValue(false)
    await expect(startRecording(promptForStart, 'run', [], 'tap')).resolves.toBe('permission-denied')
    expect(repo.startSession).not.toHaveBeenCalled()
    expect(useRecordingStore.getState().session).toBeNull()
  })

  it('creates one session, with the sport of the tap that won, when two starts race', async () => {
    const results = await Promise.all([startRecording(promptForStart, 'ride', [], 'tap'), startRecording(promptForStart, 'walk', [], 'tap')])
    expect(results).toEqual(['started', 'started'])
    expect(repo.startSession).toHaveBeenCalledTimes(1)
    expect(useRecordingStore.getState().session?.sport).toBe('ride')
  })
})

describe('prepareStart', () => {
  it('reports an existing session, asking nothing', async () => {
    row = recording
    await expect(prepareStart(promptForStart)).resolves.toBe('already-active')
    expect(port.requestForegroundAccess).not.toHaveBeenCalled()
  })

  it('runs the prompts and answers ready, writing no session', async () => {
    await expect(prepareStart(promptForStart)).resolves.toBe('ready')
    expect(port.requestForegroundAccess).toHaveBeenCalled()
    expect(notifications.ensureTrackingNotificationAccess).toHaveBeenCalled()
    expect(repo.startSession).not.toHaveBeenCalled()
    expect(port.startBackgroundTracking).not.toHaveBeenCalled()
  })

  it('answers the refusal, writing no session', async () => {
    port.isLocationAvailable.mockResolvedValue(false)
    port.promptToEnableLocation.mockResolvedValue(false)
    await expect(prepareStart(promptForStart)).resolves.toBe('location-off')
    expect(repo.startSession).not.toHaveBeenCalled()
  })
})

describe('ensureStreaming', () => {
  beforeEach(() => {
    row = recording
    useRecordingStore.setState({ session: recording })
  })

  it('does not restart a live stream', async () => {
    useRecordingStore.setState({ stream: { kind: 'live' } })
    await ensureStreaming()
    expect(port.startBackgroundTracking).not.toHaveBeenCalled()
  })

  it('starts a stream that is not live and marks it live', async () => {
    await ensureStreaming()
    expect(port.startBackgroundTracking).toHaveBeenCalledTimes(1)
    expect(useRecordingStore.getState().stream).toEqual({ kind: 'live' })
  })

  it('does not mark a start live when location went away during it', async () => {
    port.isLocationAvailable.mockResolvedValueOnce(true).mockResolvedValueOnce(false)
    await ensureStreaming()
    expect(port.startBackgroundTracking).toHaveBeenCalledTimes(1)
    expect(useRecordingStore.getState().stream).toEqual({ kind: 'stopped' })
  })

  it('never starts while no location provider is available', async () => {
    port.isLocationAvailable.mockResolvedValue(false)
    await ensureStreaming()
    expect(port.startBackgroundTracking).not.toHaveBeenCalled()
    expect(useRecordingStore.getState().locationAvailable).toBe(false)
  })

  it('reports a missing foreground permission without starting', async () => {
    port.hasForegroundAccess.mockResolvedValue(false)
    await ensureStreaming()
    expect(port.startBackgroundTracking).not.toHaveBeenCalled()
    expect(useRecordingStore.getState().stream).toEqual({ kind: 'faulted', fault: 'permission-missing' })
  })

  it('restarts capture once a stale permission fault clears', async () => {
    useRecordingStore.setState({ stream: { kind: 'faulted', fault: 'permission-missing' } })
    await ensureStreaming()
    expect(port.startBackgroundTracking).toHaveBeenCalledTimes(1)
    expect(useRecordingStore.getState().stream).toEqual({ kind: 'live' })
  })

  it('retries a failed start and clears the fault when it succeeds', async () => {
    port.startBackgroundTracking.mockRejectedValueOnce(new Error('refused'))
    await ensureStreaming()
    expect(useRecordingStore.getState().stream).toEqual({ kind: 'faulted', fault: 'start-failed' })
    await ensureStreaming()
    expect(useRecordingStore.getState().stream).toEqual({ kind: 'live' })
  })

  it('does nothing while paused', async () => {
    row = paused
    await ensureStreaming()
    expect(port.startBackgroundTracking).not.toHaveBeenCalled()
  })

  it('moves a live stream to faulted when the foreground permission is missing', async () => {
    useRecordingStore.setState({ stream: { kind: 'live' } })
    port.hasForegroundAccess.mockResolvedValue(false)
    await ensureStreaming()
    expect(useRecordingStore.getState().stream).toEqual({ kind: 'faulted', fault: 'permission-missing' })
  })

  it('issues a start once permission returns, after a revoke while recording live', async () => {
    useRecordingStore.setState({ stream: { kind: 'live' } })
    port.hasForegroundAccess.mockResolvedValue(false)
    await ensureStreaming()
    port.hasForegroundAccess.mockResolvedValue(true)
  port.hasBackgroundAccess.mockResolvedValue(true)
    await ensureStreaming()
    expect(port.startBackgroundTracking).toHaveBeenCalledTimes(1)
  })

  it('collapses triggers that arrive while one recovery is already queued', async () => {
    port.startBackgroundTracking.mockRejectedValue(new Error('refused'))
    await Promise.all([ensureStreaming(), ensureStreaming(), ensureStreaming()])
    expect(port.startBackgroundTracking).toHaveBeenCalledTimes(1)
  })

  it('leaves no running stream when a pause lands while a recovery is checking location', async () => {
    const check = deferred<boolean>()
    port.isLocationAvailable.mockReturnValueOnce(check.promise)
    const recovery = ensureStreaming()
    const pause = pauseRecording()
    await settle()
    check.resolve(true)
    await Promise.all([recovery, pause])
    expect(registered).toBe(false)
    expect(calls).toEqual(['start', 'markPaused', 'stop'])
  })

  it('starts nothing when it is queued behind a pause', async () => {
    const committing = deferred()
    repo.markPaused.mockImplementationOnce(async (_id, pausedAt) => {
      await committing.promise
      row = row && { ...row, pausedAt }
    })
    const pause = pauseRecording()
    const recovery = ensureStreaming()
    await settle()
    committing.resolve()
    await Promise.all([pause, recovery])
    expect(port.startBackgroundTracking).not.toHaveBeenCalled()
  })
})

describe('resumeRecording', () => {
  beforeEach(() => {
    row = paused
    useRecordingStore.setState({ session: paused })
  })

  it('commits the resume, then starts the stream', async () => {
    await expect(resumeRecording(promptForResume)).resolves.toBe('resumed')
    expect(calls).toEqual(['markResumed', 'start'])
    expect(useRecordingStore.getState().session?.pausedAt).toBeNull()
    expect(useRecordingStore.getState().stream).toEqual({ kind: 'live' })
  })

  it('begins the next segment at the moment of the resume', async () => {
    const clock = jest.spyOn(Date, 'now').mockReturnValue(9000)
    try {
      await resumeRecording(promptForResume)
    } finally {
      clock.mockRestore()
    }
    expect(repo.markResumed).toHaveBeenCalledWith(7, 5500, 2, 9000)
    expect(useRecordingStore.getState().session?.segmentStartedAt).toBe(9000)
  })

  it('stays paused when location access is refused', async () => {
    port.requestForegroundAccess.mockResolvedValue(false)
    await expect(resumeRecording(promptForResume)).resolves.toBe('permission-denied')
    expect(repo.markResumed).not.toHaveBeenCalled()
    expect(port.startBackgroundTracking).not.toHaveBeenCalled()
    expect(useRecordingStore.getState().session).toEqual(paused)
  })

  it('stays paused when "All the time" location access is refused', async () => {
    port.requestBackgroundAccess.mockResolvedValue(false)
    await expect(resumeRecording(promptForResume)).resolves.toBe('permission-denied')
    expect(repo.markResumed).not.toHaveBeenCalled()
    expect(port.startBackgroundTracking).not.toHaveBeenCalled()
  })

  it('stays paused while location is off and the prompt is declined', async () => {
    port.isLocationAvailable.mockResolvedValue(false)
    port.promptToEnableLocation.mockResolvedValue(false)
    await expect(resumeRecording(promptForResume)).resolves.toBe('location-off')
    expect(repo.markResumed).not.toHaveBeenCalled()
    expect(port.startBackgroundTracking).not.toHaveBeenCalled()
    expect(useRecordingStore.getState().session).toEqual(paused)
  })

  it('resumes once the user accepts the location prompt', async () => {
    port.isLocationAvailable.mockResolvedValueOnce(false)
    await expect(resumeRecording(promptForResume)).resolves.toBe('resumed')
    expect(repo.markResumed).toHaveBeenCalledTimes(1)
    expect(port.startBackgroundTracking).toHaveBeenCalledWith(RECORDING_OPTIONS)
  })

  it('commits the resume and starts nothing when location still reads off after the prompt was accepted', async () => {
    port.isLocationAvailable.mockResolvedValue(false)
    await expect(resumeRecording(promptForResume)).resolves.toBe('resumed')
    expect(repo.markResumed).toHaveBeenCalledTimes(1)
    expect(port.startBackgroundTracking).not.toHaveBeenCalled()
    expect(useRecordingStore.getState().locationAvailable).toBe(false)
  })

  it('does not hold a discard behind the location prompt', async () => {
    const prompt = deferred<boolean>()
    port.isLocationAvailable.mockResolvedValue(false)
    port.promptToEnableLocation.mockReturnValue(prompt.promise)
    const resumed = resumeRecording(promptForResume)
    await settle()
    await expect(discardRecording(7)).resolves.toBeUndefined()
    prompt.resolve(false)
    await expect(resumed).resolves.toBe('location-off')
  })

  it('writes the resume only once the app is active again', async () => {
    const active = deferred()
    app.whenAppActive.mockReturnValue(active.promise)
    const resumed = resumeRecording(promptForResume)
    await settle()
    expect(repo.markResumed).not.toHaveBeenCalled()
    active.resolve()
    await expect(resumed).resolves.toBe('resumed')
  })

  it('asks nothing when no session is paused', async () => {
    row = recording
    await expect(resumeRecording(promptForResume)).resolves.toBe('resumed')
    expect(port.requestForegroundAccess).not.toHaveBeenCalled()
    expect(repo.markResumed).not.toHaveBeenCalled()
  })

  it('resumes once when Resume is pressed twice before either resume queues', async () => {
    const results = await Promise.all([resumeRecording(promptForResume), resumeRecording(promptForResume)])
    expect(results).toEqual(['resumed', 'resumed'])
    expect(repo.markResumed).toHaveBeenCalledTimes(1)
  })

  it('keeps the resume when the start is rejected, recording the fault', async () => {
    port.startBackgroundTracking.mockRejectedValue(new Error('refused'))
    await expect(resumeRecording(promptForResume)).resolves.toBe('resumed')
    expect(useRecordingStore.getState().session?.pausedAt).toBeNull()
    expect(useRecordingStore.getState().stream).toEqual({ kind: 'faulted', fault: 'start-failed' })
  })

  describe('through the gate that prompts for nothing', () => {
    it('resumes when access, location and the app in front are there', async () => {
      await expect(resumeRecording(checkForCapture)).resolves.toBe('resumed')
      expect(calls).toEqual(['markResumed', 'start'])
      expect(port.requestForegroundAccess).not.toHaveBeenCalled()
      expect(port.requestBackgroundAccess).not.toHaveBeenCalled()
    })

    it('stays paused on a missing permission, asking nothing', async () => {
      port.hasBackgroundAccess.mockResolvedValue(false)
      await expect(resumeRecording(checkForCapture)).resolves.toBe('permission-missing')
      expect(port.requestBackgroundAccess).not.toHaveBeenCalled()
      expect(repo.markResumed).not.toHaveBeenCalled()
      expect(useRecordingStore.getState().session).toEqual(paused)
    })

    it('stays paused with location off, offering no prompt', async () => {
      port.isLocationAvailable.mockResolvedValue(false)
      await expect(resumeRecording(checkForCapture)).resolves.toBe('location-off')
      expect(port.promptToEnableLocation).not.toHaveBeenCalled()
      expect(repo.markResumed).not.toHaveBeenCalled()
    })

    it('stays paused with the app behind, waiting for nothing', async () => {
      app.isAppActive.mockReturnValue(false)
      await expect(resumeRecording(checkForCapture)).resolves.toBe('app-behind')
      expect(app.whenAppActive).not.toHaveBeenCalled()
      expect(repo.markResumed).not.toHaveBeenCalled()
    })
  })
})

describe('pauseRecording', () => {
  it('commits the pause even when the stream cannot be stopped', async () => {
    row = recording
    useRecordingStore.setState({ session: recording, stream: { kind: 'live' } })
    port.stopBackgroundTracking.mockRejectedValue(new Error('service already gone'))
    await expect(pauseRecording()).resolves.toBeUndefined()
    expect(useRecordingStore.getState().session?.pausedAt).toEqual(expect.any(Number))
    expect(useRecordingStore.getState().stream).toEqual({ kind: 'stopped' })
    expect(stopOutcomes()).toEqual([failedStop])
  })

  it('logs the stream stopped once the stop succeeds', async () => {
    row = recording
    registered = true
    useRecordingStore.setState({ session: recording, stream: { kind: 'live' } })
    await pauseRecording()
    expect(stopOutcomes()).toEqual([['info', 'capture', 'stream stopped']])
  })

  it('discards a recorded fault, not only a live stream', async () => {
    row = recording
    useRecordingStore.setState({ session: recording, stream: { kind: 'faulted', fault: 'permission-missing' } })
    await expect(pauseRecording()).resolves.toBeUndefined()
    expect(useRecordingStore.getState().stream).toEqual({ kind: 'stopped' })
  })
})

describe('changeSport', () => {
  it.each([
    ['recording', recording],
    ['paused', paused],
  ])("writes the sport to a %s session's row and the store's session, and nothing else of it", async (_, session) => {
    row = session
    useRecordingStore.setState({ session })
    await expect(changeSport('ride')).resolves.toBe('changed')
    expect(row).toEqual({ ...session, sport: 'ride' })
    expect(useRecordingStore.getState().session).toEqual({ ...session, sport: 'ride' })
  })

  it('logs the old and the new sport, and no coordinate', async () => {
    row = recording
    useRecordingStore.setState({ session: recording })
    await changeSport('trail-run')
    const changed = jest.mocked(logEvent).mock.calls.filter((call) => call[1] === 'recording')
    expect(changed).toEqual([['info', 'recording', 'sport changed', { from: 'hike', to: 'trail-run' }]])
  })

  it("leaves the store's sport as it was and logs a warning when the write fails", async () => {
    row = recording
    useRecordingStore.setState({ session: recording })
    repo.markSport.mockRejectedValue(new Error('db gone'))
    await expect(changeSport('ride')).resolves.toBe('failed')
    expect(useRecordingStore.getState().session).toEqual(recording)
    expect(logEvent).toHaveBeenCalledWith('warn', 'recording', 'sport change failed', { from: 'hike', to: 'ride', errorClass: 'Error' })
  })

  it('writes nothing when the session already has the sport', async () => {
    row = recording
    useRecordingStore.setState({ session: recording })
    await expect(changeSport('hike')).resolves.toBe('unchanged')
    expect(repo.markSport).not.toHaveBeenCalled()
  })

  it('writes nothing when there is no session', async () => {
    await expect(changeSport('ride')).resolves.toBe('unchanged')
    expect(repo.markSport).not.toHaveBeenCalled()
    expect(useRecordingStore.getState().session).toBeNull()
  })

  it('waits for a pause in progress, and keeps the pause', async () => {
    row = recording
    useRecordingStore.setState({ session: recording })
    const pausing = deferred()
    repo.markPaused.mockImplementation(async (_id, pausedAt) => {
      await pausing.promise
      row = row && { ...row, pausedAt }
      calls.push('markPaused')
    })
    const pause = pauseRecording()
    const change = changeSport('ride')
    await settle()
    expect(repo.markSport).not.toHaveBeenCalled()
    pausing.resolve()
    await Promise.all([pause, change])
    expect(calls).toEqual(['markPaused', 'stop', 'markSport'])
    expect(useRecordingStore.getState().session).toMatchObject({ pausedAt: expect.any(Number), sport: 'ride' })
  })
})

describe('changeCompany', () => {
  const withAna: RecordingSession = { ...recording, company: ['Ana'] }

  beforeEach(() => {
    row = withAna
    useRecordingStore.setState({ session: withAna })
  })

  it.each([
    ['recording', withAna],
    ['paused', { ...withAna, pausedAt: 4000 }],
  ])("writes the company to a %s session's row and the store's session, and nothing else of it", async (_, session) => {
    row = session
    useRecordingStore.setState({ session })
    await expect(changeCompany(['Ana', 'Ben', 'ben '])).resolves.toBe('changed')
    expect(row).toEqual({ ...session, company: ['Ana', 'Ben'] })
    expect(useRecordingStore.getState().session).toEqual({ ...session, company: ['Ana', 'Ben'] })
  })

  it('logs how many companions there were and are, and no name', async () => {
    await changeCompany([])
    const changed = jest.mocked(logEvent).mock.calls.filter((call) => call[1] === 'recording')
    expect(changed).toEqual([['info', 'recording', 'company changed', { from: 1, to: 0 }]])
  })

  it("leaves the store's company as it was and logs a warning with the counts when the write fails", async () => {
    repo.markCompany.mockRejectedValue(new Error('db gone'))
    await expect(changeCompany(['Ana', 'Ben'])).resolves.toBe('failed')
    expect(useRecordingStore.getState().session).toEqual(withAna)
    expect(logEvent).toHaveBeenCalledWith('warn', 'recording', 'company change failed', { from: 1, to: 2, errorClass: 'Error' })
  })

  it('writes nothing when the session already has the company', async () => {
    await expect(changeCompany(['Ana', 'ana'])).resolves.toBe('unchanged')
    expect(repo.markCompany).not.toHaveBeenCalled()
  })

  it('replaces a companion with another', async () => {
    await expect(changeCompany(['Ben'])).resolves.toBe('changed')
    expect(row?.company).toEqual(['Ben'])
  })

  it('writes nothing when there is no session', async () => {
    row = null
    useRecordingStore.setState({ session: null })
    await expect(changeCompany(['Ana'])).resolves.toBe('unchanged')
    expect(repo.markCompany).not.toHaveBeenCalled()
    expect(useRecordingStore.getState().session).toBeNull()
  })

  it('waits for a pause in progress, and keeps the pause', async () => {
    const pausing = deferred()
    repo.markPaused.mockImplementation(async (_id, pausedAt) => {
      await pausing.promise
      row = row && { ...row, pausedAt }
      calls.push('markPaused')
    })
    const pause = pauseRecording()
    const change = changeCompany(['Ana', 'Ben'])
    await settle()
    expect(repo.markCompany).not.toHaveBeenCalled()
    pausing.resolve()
    await Promise.all([pause, change])
    expect(calls).toEqual(['markPaused', 'stop', 'markCompany'])
    expect(useRecordingStore.getState().session).toMatchObject({ pausedAt: expect.any(Number), company: ['Ana', 'Ben'] })
  })
})

describe('linkTrailForSave', () => {
  it("links the trail and leaves the session's sport as it was", async () => {
    row = { ...recording, sport: 'ride' }
    useRecordingStore.setState({ session: row })
    await linkTrailForSave(5)
    expect(row).toEqual({ ...recording, sport: 'ride', linkedTrailId: 5 })
    expect(useRecordingStore.getState().session).toEqual({ ...recording, sport: 'ride', linkedTrailId: 5 })
  })
})

describe('discardRecording', () => {
  it('still discards when the stream cannot be stopped, and logs the failed stop', async () => {
    row = paused
    useRecordingStore.setState({ session: paused, stream: { kind: 'live' } })
    port.stopBackgroundTracking.mockRejectedValue(new Error('service already gone'))
    await expect(discardRecording(7)).resolves.toBeUndefined()
    expect(row).toBeNull()
    expect(useRecordingStore.getState().session).toBeNull()
    expect(useRecordingStore.getState().stream).toEqual({ kind: 'stopped' })
    expect(stopOutcomes()).toEqual([failedStop])
  })

  it('marks the stream dead before the database write, even when the write rejects', async () => {
    row = paused
    useRecordingStore.setState({ stream: { kind: 'live' } })
    repo.discardSession.mockRejectedValue(new Error('db gone'))
    await expect(discardRecording(7)).rejects.toThrow('db gone')
    expect(useRecordingStore.getState().stream).toEqual({ kind: 'stopped' })
  })

  it('logs the stream stopped once the stop succeeds', async () => {
    row = paused
    registered = true
    await discardRecording(7)
    expect(stopOutcomes()).toEqual([['info', 'capture', 'stream stopped']])
  })
})

describe('resumeIfActive', () => {
  it('stops an orphaned stream when there is no session', async () => {
    registered = true
    await resumeIfActive()
    expect(registered).toBe(false)
    expect(stopOutcomes()).toEqual([['info', 'capture', 'stream stopped']])
    expect(useRecordingStore.getState().resumeSettled).toBe(true)
  })

  it('logs no stop when there is no session and no stream was running', async () => {
    await resumeIfActive()
    expect(port.stopBackgroundTracking).toHaveBeenCalledTimes(1)
    expect(stopOutcomes()).toEqual([])
  })

  it('logs a failed stop of an orphaned stream and still settles', async () => {
    port.stopBackgroundTracking.mockRejectedValue(new Error('service already gone'))
    await expect(resumeIfActive()).resolves.toEqual({ action: 'none', sessionId: null })
    expect(stopOutcomes()).toEqual([failedStop])
    expect(useRecordingStore.getState().resumeSettled).toBe(true)
  })

  it('leaves a session the running process already holds untouched, and says it was held, not cut', async () => {
    row = recording
    const lastPointAt = new Date(2026, 8, 14, 13, 56).getTime()
    useRecordingStore.setState({
      session: recording,
      stream: { kind: 'live' },
      livePoints: [{ lat: 0, lng: 0, ele: null, t: lastPointAt, segment: 1 }],
    })
    const clock = jest.spyOn(Date, 'now').mockReturnValue(lastPointAt + 10 * 60_000)
    try {
      await expect(resumeIfActive()).resolves.toEqual({ action: 'held', sessionId: 7 })
    } finally {
      clock.mockRestore()
    }
    expect(repo.getSessionPoints).not.toHaveBeenCalled()
    expect(repo.markResumed).not.toHaveBeenCalled()
    expect(useRecordingStore.getState().interruption).toBeNull()
    expect(port.startBackgroundTracking).not.toHaveBeenCalled()
    expect(useRecordingStore.getState().resumeSettled).toBe(true)
  })

  it('continues the segment with no announcement when the last point is 30 s old, and restarts capture', async () => {
    row = recording
    const reopenedAt = new Date(2026, 8, 14, 14, 40).getTime()
    const points = [{ lat: 0, lng: 0, ele: null, t: reopenedAt - 30_000, segment: 1 }]
    repo.getSessionPoints.mockResolvedValue(points)
    const clock = jest.spyOn(Date, 'now').mockReturnValue(reopenedAt)
    try {
      await expect(resumeIfActive()).resolves.toEqual({ action: 'continue', sessionId: 7 })
    } finally {
      clock.mockRestore()
    }
    expect(repo.markResumed).not.toHaveBeenCalled()
    expect(useRecordingStore.getState().session).toEqual(recording)
    expect(useRecordingStore.getState().livePoints).toEqual(points)
    expect(useRecordingStore.getState().interruption).toBeNull()
    expect(jest.mocked(logEvent).mock.calls.map((call) => call[2])).not.toContain('detected an interruption')
    expect(port.startBackgroundTracking).toHaveBeenCalledTimes(1)
  })

  it('cuts after a real gap: a new segment just after the last point, the gap announced from it, capture restarted', async () => {
    row = recording
    const lastPointAt = new Date(2026, 8, 14, 13, 56).getTime()
    const reopenedAt = new Date(2026, 8, 14, 14, 40).getTime()
    repo.getSessionPoints.mockResolvedValue([{ lat: 0, lng: 0, ele: null, t: lastPointAt, segment: 1 }])
    const clock = jest.spyOn(Date, 'now').mockReturnValue(reopenedAt)
    try {
      await expect(resumeIfActive()).resolves.toEqual({ action: 'resume', sessionId: 7 })
    } finally {
      clock.mockRestore()
    }
    expect(repo.markResumed).toHaveBeenCalledWith(7, 500, 2, lastPointAt + 1)
    expect(useRecordingStore.getState().session?.segmentStartedAt).toBe(lastPointAt + 1)
    expect(useRecordingStore.getState().session?.currentSegment).toBe(2)
    expect(useRecordingStore.getState().interruption).toEqual({ since: lastPointAt, until: reopenedAt })
    expect(jest.mocked(logEvent)).toHaveBeenCalledWith('warn', 'launch', 'detected an interruption', { from: '13:56', to: '14:40' })
    expect(port.startBackgroundTracking).toHaveBeenCalledTimes(1)
    expect(repo.appendPoints).not.toHaveBeenCalled()
  })

  it('announces the gap from the segment start when the segment holds no point', async () => {
    const segmentStartedAt = new Date(2026, 8, 14, 10, 0).getTime()
    const reopenedAt = new Date(2026, 8, 14, 10, 30).getTime()
    row = { ...recording, segmentStartedAt }
    repo.getSessionPoints.mockResolvedValue([{ lat: 0, lng: 0, ele: null, t: segmentStartedAt - 60_000, segment: 0 }])
    const clock = jest.spyOn(Date, 'now').mockReturnValue(reopenedAt)
    try {
      await resumeIfActive()
    } finally {
      clock.mockRestore()
    }
    expect(useRecordingStore.getState().interruption).toEqual({ since: segmentStartedAt, until: reopenedAt })
    expect(useRecordingStore.getState().session?.segmentStartedAt).toBe(segmentStartedAt + 1)
  })

  it('hydrates a paused session without announcing or starting anything', async () => {
    row = paused
    await resumeIfActive()
    expect(useRecordingStore.getState().session).toEqual(paused)
    expect(useRecordingStore.getState().interruption).toBeNull()
    expect(port.startBackgroundTracking).not.toHaveBeenCalled()
  })

  it('hydrates the sport a session was started with', async () => {
    await startRecording(promptForStart, 'ride', [], 'tap')
    useRecordingStore.setState({ session: null })
    await resumeIfActive()
    expect(useRecordingStore.getState().session?.sport).toBe('ride')
  })

  it('hydrates the company a session was last given', async () => {
    await startRecording(promptForStart, 'hike', ['Ana'], 'tap')
    await changeCompany(['Ana', 'Ben'])
    useRecordingStore.setState({ session: null })
    await resumeIfActive()
    expect(useRecordingStore.getState().session?.company).toEqual(['Ana', 'Ben'])
  })

  it('settles launch handling even when it fails', async () => {
    repo.getActiveSession.mockRejectedValueOnce(new Error('db gone'))
    await expect(resumeIfActive()).rejects.toThrow('db gone')
    expect(useRecordingStore.getState().resumeSettled).toBe(true)
  })
})

describe('finishRecording', () => {
  const input: NewActivityInput = {
    name: 'Walk',
    effort: 'moderate',
    rating: null,
    weather: null,
    sport: 'hike',
    comments: null,
    people: [], tags: [],
    linkedTrailId: null,
    geometry: { segments: [] },
    metrics: { distanceMeters: 0, durationSeconds: 0, elevationGainMeters: 0, elevationLossMeters: 0 },
    startedAt: 1000,
    endedAt: 2000,
  }

  beforeEach(() => {
    row = paused
    useRecordingStore.setState({ session: paused })
    mockSaveActivity.mockImplementation(async () => {
      calls.push('save')
      return 99
    })
  })

  it('stops the stream before saving, then clears the recording', async () => {
    registered = true
    await expect(finishRecording(paused, input)).resolves.toBe(99)
    expect(calls).toEqual(['stop', 'save'])
    expect(registered).toBe(false)
    expect(useRecordingStore.getState().session).toBeNull()
  })

  it('still saves when the stream cannot be stopped', async () => {
    port.stopBackgroundTracking.mockRejectedValue(new Error('service already gone'))
    await expect(finishRecording(paused, input)).resolves.toBe(99)
    expect(mockSaveActivity).toHaveBeenCalledWith(7, input)
    expect(stopOutcomes()).toEqual([failedStop])
  })

  it('marks the stream dead before the database write, even when the write rejects', async () => {
    registered = true
    useRecordingStore.setState({ stream: { kind: 'live' } })
    mockSaveActivity.mockRejectedValue(new Error('db gone'))
    await expect(finishRecording(paused, input)).rejects.toThrow('db gone')
    expect(useRecordingStore.getState().stream).toEqual({ kind: 'stopped' })
  })

  const finished = () => jest.mocked(logEvent).mock.calls.filter((call) => call[2] === 'finished')

  it('logs the sport the activity is saved with, and no coordinate', async () => {
    await finishRecording(paused, input)
    expect(finished()).toEqual([['info', 'recording', 'finished', { sessionId: 7, sport: 'hike' }]])
  })

  it("logs the session's sport too when the save changes it", async () => {
    await finishRecording(paused, { ...input, sport: 'ride' })
    expect(finished()).toEqual([['info', 'recording', 'finished', { sessionId: 7, sport: 'ride', from: 'hike' }]])
  })
})

describe('the saved activities', () => {
  it('are not read by a recording with no screen, from its start or relaunch to a change of sport', async () => {
    await startRecording(promptForStart, 'hike', [], 'tap')
    await pauseRecording()
    await resumeRecording(promptForResume)
    await changeSport('run')
    useRecordingStore.setState({ session: null })
    await resumeIfActive()
    await settle()
    expect(useRecordingStore.getState().session).toMatchObject({ sport: 'run' })
    expect(repo.listOverviewRows).not.toHaveBeenCalled()
    expect(repo.getActivity).not.toHaveBeenCalled()
  })
})
