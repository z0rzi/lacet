jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))
jest.mock('../../data/activities', () => ({
  activitiesRepository: { listOverviewRows: jest.fn(), getActivity: jest.fn() },
}))

import { recordingPhase } from '../recordingPhase'
import { useRecordingStore } from '../recordingStore'
import { LiveTrackPoint, RecordingSession, TrackPoint } from '../../data/activities/types'
import { selectLiveSegments } from '../liveSegments'
import { activitiesRepository, type Activity } from '../../data/activities'
import { logEvent } from '../../log'
import type { Sport } from '../../sport/sport'

const p = (t: number): TrackPoint => ({ lat: 0, lng: t, ele: null, t })
const lp = (t: number, segment: number): LiveTrackPoint => ({ ...p(t), segment })
const recordingSession: RecordingSession = {
  id: 7, startedAt: 1000, linkedTrailId: null, pausedAt: null, pausedMs: 0, currentSegment: 0, segmentStartedAt: 1000, sport: 'hike',
}
const pausedSession: RecordingSession = {
  id: 7, startedAt: 1000, linkedTrailId: 3, pausedAt: 4000, pausedMs: 0, currentSegment: 1, segmentStartedAt: 1000, sport: 'hike',
}

beforeEach(() => {
  jest.mocked(activitiesRepository).listOverviewRows.mockResolvedValue([])
  useRecordingStore.setState({
    session: null,
    livePoints: [],
    locationAvailable: null,
    stream: { kind: 'stopped' },
    resumeSettled: false,
    interruption: null,
    historyFactor: 1,
  })
})

describe('recordingStore', () => {
  it('beginSession sets the session (recording) + empty live points', () => {
    useRecordingStore.getState().beginSession(recordingSession)
    expect(useRecordingStore.getState().session).toEqual(recordingSession)
    expect(recordingPhase(useRecordingStore.getState().session)).toBe('recording')
    expect(useRecordingStore.getState().livePoints).toEqual([])
  })
  it('hydrate loads a session + its tagged points', () => {
    useRecordingStore.getState().hydrate(recordingSession, [lp(1, 0), lp(2, 0)])
    expect(useRecordingStore.getState().livePoints).toEqual([lp(1, 0), lp(2, 0)])
  })
  it('setSession replaces the session without touching live points', () => {
    useRecordingStore.getState().hydrate(recordingSession, [lp(1, 0)])
    useRecordingStore.getState().setSession(pausedSession)
    expect(recordingPhase(useRecordingStore.getState().session)).toBe('paused')
    expect(useRecordingStore.getState().livePoints).toEqual([lp(1, 0)])
  })
  it('appendLivePoints tags points with their segment, in order', () => {
    useRecordingStore.getState().beginSession(recordingSession)
    useRecordingStore.getState().appendLivePoints(0, [p(1), p(2)])
    useRecordingStore.getState().appendLivePoints(1, [p(3)])
    expect(useRecordingStore.getState().livePoints).toEqual([lp(1, 0), lp(2, 0), lp(3, 1)])
  })
  it('grouping the live points yields one array per segment', () => {
    useRecordingStore.getState().beginSession(recordingSession)
    useRecordingStore.getState().appendLivePoints(0, [p(1), p(2)])
    useRecordingStore.getState().appendLivePoints(1, [p(3)])
    expect(selectLiveSegments(useRecordingStore.getState())).toEqual([[p(1), p(2)], [p(3)]])
  })
  it('appending into the same segment across calls extends that segment', () => {
    useRecordingStore.getState().beginSession(recordingSession)
    useRecordingStore.getState().appendLivePoints(0, [p(1)])
    useRecordingStore.getState().appendLivePoints(0, [p(2)])
    expect(selectLiveSegments(useRecordingStore.getState())).toEqual([[p(1), p(2)]])
  })
  it('appendLivePoints with [] is a no-op (same reference)', () => {
    useRecordingStore.getState().beginSession(recordingSession)
    const before = useRecordingStore.getState().livePoints
    useRecordingStore.getState().appendLivePoints(0, [])
    expect(useRecordingStore.getState().livePoints).toBe(before)
  })
  it('reset returns to idle + clears everything', () => {
    useRecordingStore.getState().hydrate(recordingSession, [lp(1, 0)])
    useRecordingStore.getState().reset()
    expect(useRecordingStore.getState().session).toBeNull()
    expect(recordingPhase(useRecordingStore.getState().session)).toBe('idle')
    expect(useRecordingStore.getState().livePoints).toEqual([])
  })
})

describe('stream state', () => {
  const observed = { locationAvailable: true, stream: { kind: 'faulted', fault: 'start-failed' } as const }
  const streamState = () => {
    const s = useRecordingStore.getState()
    return { locationAvailable: s.locationAvailable, stream: s.stream }
  }

  it('setStreamState merges only the given fields', () => {
    useRecordingStore.getState().setStreamState({ locationAvailable: true })
    useRecordingStore.getState().setStreamState({ stream: { kind: 'faulted', fault: 'permission-missing' } })
    expect(streamState()).toEqual({ locationAvailable: true, stream: { kind: 'faulted', fault: 'permission-missing' } })
  })
  it('beginSession clears the stream state', () => {
    useRecordingStore.getState().setStreamState(observed)
    useRecordingStore.getState().beginSession(recordingSession)
    expect(streamState()).toEqual({ locationAvailable: null, stream: { kind: 'stopped' } })
  })
  it('hydrate clears the stream state', () => {
    useRecordingStore.getState().setStreamState(observed)
    useRecordingStore.getState().hydrate(recordingSession, [])
    expect(streamState()).toEqual({ locationAvailable: null, stream: { kind: 'stopped' } })
  })
  it('reset clears the stream state', () => {
    useRecordingStore.getState().setStreamState(observed)
    useRecordingStore.getState().reset()
    expect(streamState()).toEqual({ locationAvailable: null, stream: { kind: 'stopped' } })
  })
  it('stays settled across a reset once launch handling has settled', () => {
    useRecordingStore.getState().markResumeSettled()
    useRecordingStore.getState().reset()
    expect(useRecordingStore.getState().resumeSettled).toBe(true)
  })
  it('reset drops an interruption not yet announced, since its recording is gone', () => {
    useRecordingStore.getState().announceInterruption({ since: 1000, until: 2000 })
    useRecordingStore.getState().reset()
    expect(useRecordingStore.getState().interruption).toBeNull()
  })
})

describe('history factor', () => {
  const repo = jest.mocked(activitiesRepository)
  const METERS_PER_DEGREE_AT_EQUATOR = (6371000 * Math.PI) / 180
  // Tobler's flat speed (Tobler, 1993): 6 · e^(−0.175) km/h.
  const toblerFlatSecondsPer50m = (0.05 / (6 * Math.exp(-0.175))) * 3600

  // A saved 3 km flat activity walked at `factor` times Tobler's time, a point every 50 m.
  const saved = (id: number, factor: number, sport: Sport = 'hike'): Activity => ({
    id,
    name: `Activity ${id}`,
    effort: 'moderate',
    rating: null,
    weather: null,
    sport,
    comments: null,
    people: [],
    linkedTrailId: null,
    metrics: { distanceMeters: 3000, durationSeconds: 3600, elevationGainMeters: 0, elevationLossMeters: 0 },
    geometry: {
      segments: [Array.from({ length: 61 }, (_, i) => ({
        lat: 0,
        lng: (i * 50) / METERS_PER_DEGREE_AT_EQUATOR,
        ele: 500,
        t: i * toblerFlatSecondsPer50m * factor * 1000,
      }))],
    },
    startedAt: id,
    createdAt: id,
    endedAt: id + 1,
  })

  const overviewRow = (activity: Activity) => ({ ...activity, overviewGeometry: null, start: null })
  // Saved hikes walked at 1.5 times Tobler's time and runs at 0.6.
  const history = [saved(1, 1.5, 'hike'), saved(2, 0.6, 'run')]

  const saveHistory = (activities: Activity[]) => {
    repo.listOverviewRows.mockResolvedValue(activities.map(overviewRow))
    repo.getActivity.mockImplementation(async (id) => activities.find((a) => a.id === id) ?? null)
  }

  beforeEach(() => {
    jest.clearAllMocks()
    saveHistory(history)
  })

  const settle = () => new Promise((resolve) => setTimeout(resolve, 0))
  const factor = () => useRecordingStore.getState().historyFactor
  // The speed on the flat a factor means, against Tobler's flat speed (Tobler, 1993).
  const flatKmh = (f: number | null) => (f === null ? null : 6 * Math.exp(-0.175) / f)

  it('is 1 before anything is read', () => {
    expect(factor()).toBe(1)
  })
  it('is read from the saved activities when a session begins', async () => {
    useRecordingStore.getState().beginSession(recordingSession)
    await settle()
    expect(factor()).toBeCloseTo(1.5, 3)
  })
  it('is read when a relaunch hydrates a session', async () => {
    useRecordingStore.getState().hydrate(pausedSession, [])
    await settle()
    expect(factor()).toBeCloseTo(1.5, 3)
  })
  it('is read again when the session\'s next segment begins', async () => {
    useRecordingStore.getState().hydrate(pausedSession, [])
    await settle()
    useRecordingStore.getState().setSession({ ...pausedSession, pausedAt: null, currentSegment: 2 })
    await settle()
    expect(repo.listOverviewRows).toHaveBeenCalledTimes(2)
  })
  it('is not read again when the session changes within its segment', async () => {
    useRecordingStore.getState().beginSession(recordingSession)
    await settle()
    useRecordingStore.getState().setSession({ ...recordingSession, linkedTrailId: 3 })
    useRecordingStore.getState().setSession({ ...recordingSession, linkedTrailId: 3, pausedAt: 4000 })
    await settle()
    expect(repo.listOverviewRows).toHaveBeenCalledTimes(1)
  })
  it('is read from the saved activities of the session\'s sport alone', async () => {
    useRecordingStore.getState().beginSession({ ...recordingSession, sport: 'run' })
    await settle()
    expect(factor()).toBeCloseTo(0.6, 3)
  })
  it.each([
    ['walk', 5],
    ['hike', 5],
    ['trail-run', 8.5],
    ['run', 10],
  ] as const)('with no saved %s, starts from %f km/h on the flat', async (sport, kmh) => {
    saveHistory([])
    useRecordingStore.getState().beginSession({ ...recordingSession, sport })
    await settle()
    expect(flatKmh(factor())).toBeCloseTo(kmh, 1)
  })
  it('starts from the sport\'s starting factor until the read resolves', () => {
    useRecordingStore.getState().beginSession({ ...recordingSession, sport: 'run' })
    expect(flatKmh(factor())).toBeCloseTo(10, 6)
  })
  it('falls back to the sport\'s starting factor and logs a warning when the read fails', async () => {
    repo.listOverviewRows.mockRejectedValue(new Error('database is locked'))
    useRecordingStore.getState().beginSession({ ...recordingSession, sport: 'run' })
    await settle()
    expect(flatKmh(factor())).toBeCloseTo(10, 6)
    expect(logEvent).toHaveBeenCalledWith('warn', 'recording', 'personal factor history read failed', { errorClass: 'Error' })
  })
  it('is none for a sport with no starting factor, whatever its history', async () => {
    saveHistory([...history, saved(3, 0.3, 'ride')])
    useRecordingStore.getState().beginSession({ ...recordingSession, sport: 'ride' })
    await settle()
    expect(factor()).toBeNull()
  })
  it('is read again when the session\'s sport changes', async () => {
    useRecordingStore.getState().beginSession(recordingSession)
    await settle()
    useRecordingStore.getState().setSession({ ...recordingSession, sport: 'run' })
    await settle()
    expect(factor()).toBeCloseTo(0.6, 3)
  })
  it('starts from the new sport\'s starting factor until the read after a change resolves', async () => {
    useRecordingStore.getState().beginSession(recordingSession)
    await settle()
    useRecordingStore.getState().setSession({ ...recordingSession, sport: 'run' })
    expect(flatKmh(factor())).toBeCloseTo(10, 6)
  })
  it('drops a read that resolves after a further change of sport', async () => {
    const reads: (() => void)[] = []
    repo.listOverviewRows.mockImplementation(
      () => new Promise((resolve) => reads.push(() => resolve(history.map(overviewRow)))),
    )
    useRecordingStore.getState().beginSession(recordingSession)
    useRecordingStore.getState().setSession({ ...recordingSession, sport: 'run' })
    reads[1]()
    await settle()
    reads[0]()
    await settle()
    expect(factor()).toBeCloseTo(0.6, 3)
  })
  it('is dropped with the recording', async () => {
    useRecordingStore.getState().beginSession(recordingSession)
    await settle()
    useRecordingStore.getState().reset()
    expect(factor()).toBe(1)
  })
  it('ignores a read that resolves after its recording ended', async () => {
    useRecordingStore.getState().beginSession(recordingSession)
    useRecordingStore.getState().reset()
    await settle()
    expect(factor()).toBe(1)
  })
})
