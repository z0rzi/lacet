jest.mock('../../location', () => ({
  defineBackgroundFixHandler: jest.fn(),
  isLocationAvailable: jest.fn(async () => true),
  startBackgroundTracking: jest.fn(async () => {}),
  stopBackgroundTracking: jest.fn(async () => false),
}))
jest.mock('../appActivity', () => ({ isAppActive: () => true, whenAppActive: async () => {} }))
jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))
jest.mock('../personalFactor', () => ({ ...jest.requireActual('../personalFactor'), historyActivityIds: () => [], historyFactor: () => 1 }))
jest.mock('../../data/activities', () => ({
  activitiesRepository: {
    getActiveSession: jest.fn(),
    getSessionPoints: jest.fn(),
    getLastSegmentPoint: jest.fn(),
    appendPoints: jest.fn(),
    markResumed: jest.fn(),
    listOverviewRows: jest.fn(async () => []),
  },
}))

import * as locationPort from '../../location'
import { activitiesRepository, LiveTrackPoint, RecordingSession } from '../../data/activities'
import type { LocationFix } from '../../location'
import '../locationTask'
import { logEvent } from '../../log'
import { resumeIfActive } from '../recordingController'
import { useRecordingStore } from '../recordingStore'

const repo = jest.mocked(activitiesRepository)
const handleFixes = jest.mocked(locationPort.defineBackgroundFixHandler).mock.calls[0][0]

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

it('keeps a delivery stored between the relaunch reading the track and showing it', async () => {
  const now = Date.now()
  const session: RecordingSession = {
    id: 7, startedAt: now - 60_000, linkedTrailId: null, pausedAt: null, pausedMs: 0, currentSegment: 0, segmentStartedAt: now - 60_000, sport: 'hike',
  }
  const stored: LiveTrackPoint[] = [{ lat: 45, lng: 6, ele: null, t: now - 5_000, segment: 0 }]
  let releaseRead!: () => void
  const read = new Promise<void>((resolve) => {
    releaseRead = resolve
  })
  repo.getActiveSession.mockResolvedValue(session)
  repo.getLastSegmentPoint.mockImplementation(async () => stored[stored.length - 1])
  repo.appendPoints.mockImplementation(async (_id, segment, points) => {
    stored.push(...points.map((p) => ({ lat: p.lat, lng: p.lng, ele: p.ele, t: p.t, segment })))
  })
  repo.getSessionPoints.mockImplementation(async () => {
    const snapshot = [...stored]
    await read
    return snapshot
  })

  const relaunch = resumeIfActive()
  await settle()
  expect(repo.getSessionPoints).toHaveBeenCalled()
  const fix: LocationFix = { lat: 45, lng: 6, ele: null, t: now, accuracy: 5 }
  const delivery = handleFixes([fix])
  await settle()
  releaseRead()
  await relaunch
  await delivery

  expect(useRecordingStore.getState().livePoints.map((p) => p.t)).toEqual([now - 5_000, now])
})

it('shows the recording once its wait behind a delivery that never settles passes the bound', async () => {
  jest.useFakeTimers()
  try {
    useRecordingStore.setState({ session: null, livePoints: [], resumeSettled: false })
    repo.getSessionPoints.mockClear()
    const now = Date.now()
    const session: RecordingSession = {
      id: 8, startedAt: now - 60_000, linkedTrailId: null, pausedAt: null, pausedMs: 0, currentSegment: 0, segmentStartedAt: now - 60_000, sport: 'hike',
    }
    const stored: LiveTrackPoint[] = [{ lat: 45, lng: 6, ele: null, t: now - 5_000, segment: 0 }]
    let releaseDelivery!: () => void
    const hung = new Promise<void>((resolve) => {
      releaseDelivery = resolve
    })
    repo.getActiveSession.mockResolvedValue(session)
    repo.getLastSegmentPoint.mockImplementationOnce(async () => {
      await hung
      return stored[stored.length - 1]
    })
    repo.getSessionPoints.mockImplementation(async () => [...stored])

    const delivery = handleFixes([{ lat: 45, lng: 6, ele: null, t: now, accuracy: 5 }])
    const relaunch = resumeIfActive()
    await jest.advanceTimersByTimeAsync(1_000)
    expect(useRecordingStore.getState().resumeSettled).toBe(false)

    await jest.advanceTimersByTimeAsync(10_000)
    expect(useRecordingStore.getState().resumeSettled).toBe(true)
    await expect(relaunch).resolves.toEqual({ action: 'continue', sessionId: 8 })
    expect(useRecordingStore.getState().session).toEqual(session)
    expect(useRecordingStore.getState().livePoints).toEqual(stored)
    expect(jest.mocked(logEvent)).toHaveBeenCalledWith('error', 'launch', expect.stringContaining('timed out'), { boundMs: expect.any(Number) })

    releaseDelivery()
    await delivery
    await jest.advanceTimersByTimeAsync(0)
    expect(repo.getSessionPoints).toHaveBeenCalledTimes(1)
  } finally {
    jest.useRealTimers()
  }
})
