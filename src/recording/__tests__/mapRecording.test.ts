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
    markLinkedTrail: jest.fn(),
    markSport: jest.fn(),
    getSessionPoints: jest.fn(),
  },
}))

import * as locationPort from '../../location'
import * as appActivity from '../appActivity'
import * as notificationAccess from '../notificationAccess'
import { activitiesRepository, RecordingSession, TrackPoint } from '../../data/activities'
import { useMapStore } from '../../store/mapStore'
import { useRecordingStore } from '../recordingStore'
import { checkForCapture, promptForStart } from '../recordingController'
import { changeSportFromSheet, fieldsWithNothingEntered, loadRecording, saveFromForm, saveRecording, sessionFields, startFromMap, startFromSheet, stopForSave } from '../mapRecording'
import { usePreferencesStore } from '../../settings/preferencesStore'
import { logEvent } from '../../log'

const repo = jest.mocked(activitiesRepository)
const port = jest.mocked(locationPort)
const app = jest.mocked(appActivity)
const notifications = jest.mocked(notificationAccess)

const paused: RecordingSession = {
  id: 7, startedAt: 1000, linkedTrailId: 3, pausedAt: 61000, pausedMs: 0, currentSegment: 0, segmentStartedAt: 1000, sport: 'hike', company: [],
}

let row: RecordingSession | null

beforeEach(() => {
  jest.clearAllMocks()
  row = null
  useRecordingStore.setState({ session: null, livePoints: [], stream: { kind: 'stopped' }, locationAvailable: null })
  useMapStore.setState({ selection: { kind: 'activity', id: 12 }, pendingFit: null })

  repo.getActiveSession.mockImplementation(async () => row)
  repo.startSession.mockImplementation(async (startedAt, sport, company) => {
    row = { id: 42, startedAt, linkedTrailId: null, pausedAt: null, pausedMs: 0, currentSegment: 0, segmentStartedAt: startedAt, sport, company }
    return 42
  })
  repo.markLinkedTrail.mockImplementation(async (_id, linkedTrailId) => {
    row = row && { ...row, linkedTrailId }
  })
  repo.markSport.mockImplementation(async (_id, sport) => {
    row = row && { ...row, sport }
  })
  mockSaveActivity.mockResolvedValue(99)

  port.hasForegroundAccess.mockResolvedValue(true)
  port.hasBackgroundAccess.mockResolvedValue(true)
  port.requestForegroundAccess.mockResolvedValue(true)
  port.requestBackgroundAccess.mockResolvedValue(true)
  port.isLocationAvailable.mockResolvedValue(true)
  port.promptToEnableLocation.mockResolvedValue(true)
  port.startBackgroundTracking.mockResolvedValue(undefined)
  port.stopBackgroundTracking.mockResolvedValue(false)
  app.isAppActive.mockReturnValue(true)
  app.whenAppActive.mockResolvedValue(undefined)
  notifications.ensureTrackingNotificationAccess.mockResolvedValue(undefined)
})

const selection = () => useMapStore.getState().selection

describe('startFromMap', () => {
  it('starts the recording and ends the activity view', async () => {
    await expect(startFromMap(checkForCapture, 'hike', [], 'check-hook')).resolves.toBe('started')
    expect(useRecordingStore.getState().session?.id).toBe(42)
    expect(selection()).toBeNull()
  })

  it('keeps a shown trail, as the trail the recording follows', async () => {
    useMapStore.setState({ selection: { kind: 'trail', id: 3 } })
    await startFromMap(checkForCapture, 'hike', [], 'check-hook')
    expect(selection()).toEqual({ kind: 'trail', id: 3 })
  })

  it('starts the recording with the company given', async () => {
    await startFromMap(checkForCapture, 'hike', ['Ana', 'Ben'], 'check-hook')
    expect(useRecordingStore.getState().session?.company).toEqual(['Ana', 'Ben'])
  })

  it('leaves the activity view when a recording is already active', async () => {
    row = paused
    await expect(startFromMap(checkForCapture, 'hike', [], 'check-hook')).resolves.toBe('already-active')
    expect(selection()).toEqual({ kind: 'activity', id: 12 })
  })

  describe('checking without prompting', () => {
    const noPrompt = () => {
      expect(port.requestForegroundAccess).not.toHaveBeenCalled()
      expect(port.requestBackgroundAccess).not.toHaveBeenCalled()
      expect(port.promptToEnableLocation).not.toHaveBeenCalled()
      expect(notifications.ensureTrackingNotificationAccess).not.toHaveBeenCalled()
    }
    const nothingStarted = () => {
      expect(repo.startSession).not.toHaveBeenCalled()
      expect(selection()).toEqual({ kind: 'activity', id: 12 })
    }

    it('refuses a start while location access is missing', async () => {
      port.hasForegroundAccess.mockResolvedValue(false)
      await expect(startFromMap(checkForCapture, 'hike', [], 'check-hook')).resolves.toBe('permission-missing')
      noPrompt()
      nothingStarted()
    })

    it('refuses a start while "All the time" access is missing', async () => {
      port.hasBackgroundAccess.mockResolvedValue(false)
      await expect(startFromMap(checkForCapture, 'hike', [], 'check-hook')).resolves.toBe('permission-missing')
      noPrompt()
      nothingStarted()
    })

    it('refuses a start while location is off', async () => {
      port.isLocationAvailable.mockResolvedValue(false)
      await expect(startFromMap(checkForCapture, 'hike', [], 'check-hook')).resolves.toBe('location-off')
      noPrompt()
      nothingStarted()
    })

    it('refuses a start while the app is not in front', async () => {
      app.isAppActive.mockReturnValue(false)
      await expect(startFromMap(checkForCapture, 'hike', [], 'check-hook')).resolves.toBe('app-behind')
      expect(app.whenAppActive).not.toHaveBeenCalled()
      nothingStarted()
    })
  })

  describe('prompting, as the record button does', () => {
    it('asks for a missing permission and starts once it is granted', async () => {
      port.hasForegroundAccess.mockResolvedValue(false)
      await expect(startFromMap(promptForStart, 'hike', [], 'tap')).resolves.toBe('started')
      expect(port.requestForegroundAccess).toHaveBeenCalled()
      expect(selection()).toBeNull()
    })

    it('reports a refused permission and starts nothing', async () => {
      port.requestBackgroundAccess.mockResolvedValue(false)
      await expect(startFromMap(promptForStart, 'hike', [], 'tap')).resolves.toBe('permission-denied')
      expect(repo.startSession).not.toHaveBeenCalled()
      expect(selection()).toEqual({ kind: 'activity', id: 12 })
    })
  })
})

describe('startFromSheet', () => {
  beforeEach(() => usePreferencesStore.setState({ lastSport: 'hike' }))

  it('starts the recording with the sport chosen, and stores it as the last sport used', async () => {
    await expect(startFromSheet('run', [], 'tap')).resolves.toBe('started')
    expect(useRecordingStore.getState().session?.sport).toBe('run')
    expect(usePreferencesStore.getState().lastSport).toBe('run')
  })

  it('starts the recording with the company chosen', async () => {
    await startFromSheet('run', ['Ana', 'Ben'], 'tap')
    expect(useRecordingStore.getState().session?.company).toEqual(['Ana', 'Ben'])
  })

  it('leaves the last sport used alone when the start is refused, and stores no company', async () => {
    port.requestBackgroundAccess.mockResolvedValue(false)
    await expect(startFromSheet('run', ['Ana'], 'tap')).resolves.toBe('permission-denied')
    expect(repo.startSession).not.toHaveBeenCalled()
    expect(usePreferencesStore.getState().lastSport).toBe('hike')
  })

  it('leaves the last sport used alone when a recording is already active', async () => {
    row = paused
    await expect(startFromSheet('run', [], 'tap')).resolves.toBe('already-active')
    expect(usePreferencesStore.getState().lastSport).toBe('hike')
  })

  it('starts the countdown\'s recording as it starts the tap\'s', async () => {
    await expect(startFromSheet('trail-run', [], 'countdown')).resolves.toBe('started')
    expect(useRecordingStore.getState().session?.sport).toBe('trail-run')
    expect(usePreferencesStore.getState().lastSport).toBe('trail-run')
  })

  it('creates one session when "Start now" is tapped as the countdown ends', async () => {
    const results = await Promise.all([startFromSheet('run', [], 'countdown'), startFromSheet('run', [], 'tap')])
    expect(results).toEqual(['started', 'started'])
    expect(repo.startSession).toHaveBeenCalledTimes(1)
  })
})

describe('a start through a check hook', () => {
  it('leaves the last sport used alone', async () => {
    usePreferencesStore.setState({ lastSport: 'walk' })
    await expect(startFromMap(checkForCapture, 'ride', [], 'check-hook')).resolves.toBe('started')
    expect(useRecordingStore.getState().session?.sport).toBe('ride')
    expect(usePreferencesStore.getState().lastSport).toBe('walk')
  })
})

describe('changeSportFromSheet', () => {
  beforeEach(() => {
    row = paused
    useRecordingStore.setState({ session: paused })
    usePreferencesStore.setState({ lastSport: 'walk' })
  })

  it("changes the session's sport, and stores it as the last sport used", async () => {
    await expect(changeSportFromSheet('ride')).resolves.toBe('changed')
    expect(useRecordingStore.getState().session?.sport).toBe('ride')
    expect(usePreferencesStore.getState().lastSport).toBe('ride')
  })

  it('leaves the last sport used alone when the write fails', async () => {
    repo.markSport.mockRejectedValue(new Error('db gone'))
    await expect(changeSportFromSheet('ride')).resolves.toBe('failed')
    expect(useRecordingStore.getState().session?.sport).toBe('hike')
    expect(usePreferencesStore.getState().lastSport).toBe('walk')
  })
})

describe('a trail switch while recording', () => {
  it("leaves the session's sport as it was, through the stop that links it", async () => {
    row = { ...paused, sport: 'ride', linkedTrailId: null }
    useRecordingStore.setState({ session: row })
    useMapStore.setState({ selection: { kind: 'trail', id: 5 } })
    await stopForSave()
    expect(row).toMatchObject({ linkedTrailId: 5, sport: 'ride' })
    expect(useRecordingStore.getState().session).toMatchObject({ linkedTrailId: 5, sport: 'ride' })
    expect(repo.markSport).not.toHaveBeenCalled()
  })
})

describe('stopForSave', () => {
  beforeEach(() => {
    row = { ...paused, linkedTrailId: null }
    useRecordingStore.setState({ session: row })
  })

  it('links the trail the recording followed', async () => {
    useMapStore.setState({ selection: { kind: 'trail', id: 3 } })
    await stopForSave()
    expect(repo.markLinkedTrail).toHaveBeenCalledWith(7, 3)
    expect(useRecordingStore.getState().session?.linkedTrailId).toBe(3)
  })

  it('links no trail when the recording followed none', async () => {
    useMapStore.setState({ selection: null })
    await stopForSave()
    expect(repo.markLinkedTrail).toHaveBeenCalledWith(7, null)
  })
})

describe('saveRecording', () => {
  const segments: TrackPoint[][] = [[
    { lat: 45, lng: 6, ele: 1000, t: 1000 },
    { lat: 45.01, lng: 6, ele: 1100, t: 31000 },
  ]]

  beforeEach(() => {
    row = paused
    useRecordingStore.setState({ session: paused })
    useMapStore.setState({ selection: { kind: 'trail', id: 3 } })
  })

  it('saves the activity built from the session, ending when it paused', async () => {
    await saveRecording({ session: paused, segments }, { name: 'Morning', effort: 'hard', rating: null, weather: null, sport: 'ride', comments: 'windy', people: [], tags: [] })
    expect(mockSaveActivity).toHaveBeenCalledWith(7, expect.objectContaining({
      name: 'Morning',
      effort: 'hard',
      sport: 'ride',
      comments: 'windy',
      people: [], tags: [],
      linkedTrailId: 3,
      geometry: { segments },
      startedAt: 1000,
      endedAt: 61000,
    }))
  })

  it('finishes the recording and shows the new activity, answering its id', async () => {
    await expect(saveRecording({ session: paused, segments }, { name: 'Morning', effort: 'easy', rating: null, weather: null, sport: 'hike', comments: null, people: [], tags: [] })).resolves.toBe(99)
    expect(useRecordingStore.getState().session).toBeNull()
    expect(selection()).toEqual({ kind: 'activity', id: 99 })
  })

  it('leaves the last sport used as it is, as a check hook saves', async () => {
    usePreferencesStore.setState({ lastSport: 'walk' })
    await saveRecording({ session: paused, segments }, { name: 'Morning', effort: 'easy', rating: null, weather: null, sport: 'ride', comments: null, people: [], tags: [] })
    expect(usePreferencesStore.getState().lastSport).toBe('walk')
  })

  it("logs the sport saved and the recording's, as the form and a check hook save", async () => {
    await saveRecording({ session: paused, segments }, { name: 'Morning', effort: 'easy', rating: null, weather: null, sport: 'ride', comments: null, people: [], tags: [] })
    const finished = jest.mocked(logEvent).mock.calls.filter((call) => call[2] === 'finished')
    expect(finished).toEqual([['info', 'recording', 'finished', { sessionId: 7, sport: 'ride', from: 'hike' }]])
  })
})

describe("a save's fields before anything is entered", () => {
  const withCompany: RecordingSession = { ...paused, company: ['Zoé', 'Ana'] }

  afterEach(() => usePreferencesStore.setState({ featureSwitches: {} }))

  it("open the form on the session's company", () => {
    expect(sessionFields(withCompany)).toEqual({ people: ['Zoé', 'Ana'] })
  })

  it("keep the session's company, and nothing else", () => {
    expect(fieldsWithNothingEntered(withCompany)).toEqual({ effort: null, rating: null, weather: null, comments: null, people: ['Zoé', 'Ana'], tags: [] })
  })

  it('hold no company with People off', () => {
    usePreferencesStore.setState({ featureSwitches: { people: false } })
    expect(fieldsWithNothingEntered(withCompany).people).toEqual([])
  })
})

describe('saveFromForm', () => {
  const segments: TrackPoint[][] = [[{ lat: 45, lng: 6, ele: 1000, t: 1000 }]]

  beforeEach(() => {
    row = paused
    useRecordingStore.setState({ session: paused })
    usePreferencesStore.setState({ lastSport: 'walk' })
  })

  it('saves the activity and makes its sport the last sport used', async () => {
    await expect(saveFromForm({ session: paused, segments }, { name: 'Morning', effort: 'easy', rating: null, weather: null, sport: 'ride', comments: null, people: [], tags: [] })).resolves.toBe(99)
    expect(mockSaveActivity).toHaveBeenCalledWith(7, expect.objectContaining({ sport: 'ride' }))
    expect(usePreferencesStore.getState().lastSport).toBe('ride')
  })

  it('leaves the last sport used when the save fails', async () => {
    mockSaveActivity.mockRejectedValueOnce(new Error('disk full'))
    await expect(saveFromForm({ session: paused, segments }, { name: 'Morning', effort: 'easy', rating: null, weather: null, sport: 'ride', comments: null, people: [], tags: [] })).rejects.toThrow('disk full')
    expect(usePreferencesStore.getState().lastSport).toBe('walk')
  })
})

describe('loadRecording', () => {
  it('loads the session with its points, one list a segment', async () => {
    row = paused
    repo.getSessionPoints.mockResolvedValue([
      { lat: 45, lng: 6, ele: 1000, t: 1000, segment: 0 },
      { lat: 45.01, lng: 6, ele: 1100, t: 31000, segment: 1 },
    ])
    await expect(loadRecording()).resolves.toEqual({
      session: paused,
      segments: [[{ lat: 45, lng: 6, ele: 1000, t: 1000 }], [{ lat: 45.01, lng: 6, ele: 1100, t: 31000 }]],
    })
    expect(repo.getSessionPoints).toHaveBeenCalledWith(7)
  })

  it('finds none once the recording has ended', async () => {
    await expect(loadRecording()).resolves.toBeNull()
    expect(repo.getSessionPoints).not.toHaveBeenCalled()
  })
})
