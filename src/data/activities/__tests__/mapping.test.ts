import {
  activityMetricsFromSegments, buildNewActivityInput, deserializeActivityGeometry,
  groupPointsBySegment, inputToActivityValues, lastTrackPoint, pointsToInsertValues,
  rowToActivity, rowToLivePoint, rowToSession, rowToSummary, serializeActivityGeometry,
} from '../mapping'
import { NewActivityInput, TrackPoint } from '../types'

const pts: TrackPoint[] = [
  { lat: 0, lng: 0, ele: 100, t: 1000 },
  { lat: 0, lng: 0.001, ele: 110, t: 4000 },
  { lat: 0, lng: 0.002, ele: 105, t: 7000 },
]

const segs: TrackPoint[][] = [
  [{ lat: 0, lng: 0, ele: 100, t: 1000 }, { lat: 0, lng: 0.001, ele: 110, t: 4000 }],
  [{ lat: 0, lng: 0.5, ele: 105, t: 60000 }],
]

describe('activity geometry (de)serialize', () => {
  it('round-trips segments', () => {
    expect(deserializeActivityGeometry(serializeActivityGeometry({ segments: segs }))).toEqual({ segments: segs })
  })
  it('upcasts legacy { points } to a single segment', () => {
    expect(deserializeActivityGeometry(JSON.stringify({ points: pts }))).toEqual({ segments: [pts] })
  })
  it('legacy empty points -> no segments', () => {
    expect(deserializeActivityGeometry(JSON.stringify({ points: [] }))).toEqual({ segments: [] })
  })
  it('defaults missing geometry to { segments: [] }', () => {
    expect(deserializeActivityGeometry('{}')).toEqual({ segments: [] })
  })
})

describe('groupPointsBySegment', () => {
  it('groups rows by segment ascending, preserving order within a segment', () => {
    const rows = [
      { id: 1, sessionId: 1, lat: 0, lng: 0, ele: null, t: 10, segment: 0 },
      { id: 2, sessionId: 1, lat: 0, lng: 1, ele: null, t: 20, segment: 0 },
      { id: 3, sessionId: 1, lat: 0, lng: 2, ele: null, t: 30, segment: 1 },
    ]
    expect(groupPointsBySegment(rows)).toEqual([
      [{ lat: 0, lng: 0, ele: null, t: 10 }, { lat: 0, lng: 1, ele: null, t: 20 }],
      [{ lat: 0, lng: 2, ele: null, t: 30 }],
    ])
  })
})

describe('lastTrackPoint', () => {
  it('returns the last point of the last non-empty segment', () => {
    expect(lastTrackPoint(segs)).toEqual({ lat: 0, lng: 0.5, ele: 105, t: 60000 })
  })
  it('is null for no points', () => {
    expect(lastTrackPoint([])).toBeNull()
  })
})

describe('rowToLivePoint', () => {
  it('maps a point row to a segment-tagged live point', () => {
    expect(rowToLivePoint({ id: 1, sessionId: 2, lat: 1, lng: 2, ele: null, t: 5, segment: 3 }))
      .toEqual({ lat: 1, lng: 2, ele: null, t: 5, segment: 3 })
  })
})

describe('rowToSession', () => {
  it('maps a recording session row including its sport and pause + segment fields', () => {
    expect(
      rowToSession({ id: 3, startedAt: 10, linkedTrailId: null, pausedAt: null, pausedMs: 0, currentSegment: 0, segmentStartedAt: 10, sport: 'run', company: '["Ana"]' }),
    ).toEqual({ id: 3, startedAt: 10, linkedTrailId: null, pausedAt: null, pausedMs: 0, currentSegment: 0, segmentStartedAt: 10, sport: 'run', company: ['Ana'] })
  })
  it('maps a paused session on a later segment', () => {
    expect(
      rowToSession({ id: 3, startedAt: 10, linkedTrailId: 2, pausedAt: 500, pausedMs: 120, currentSegment: 2, segmentStartedAt: 300, sport: 'hike', company: '[]' }),
    ).toEqual({ id: 3, startedAt: 10, linkedTrailId: 2, pausedAt: 500, pausedMs: 120, currentSegment: 2, segmentStartedAt: 300, sport: 'hike', company: [] })
  })
  it('reads a session whose stored sport is not a code as a hike', () => {
    const row = { id: 3, startedAt: 10, linkedTrailId: null, pausedAt: null, pausedMs: 0, currentSegment: 0, segmentStartedAt: 10, sport: 'swim', company: '[]' }
    expect(rowToSession(row).sport).toBe('hike')
  })
})

describe('activityMetricsFromSegments', () => {
  it('computes distance, moving duration, elevation over segments', () => {
    const m = activityMetricsFromSegments([pts], 1000, 7000, 2000)
    expect(m.distanceMeters).toBeGreaterThan(0)
    expect(m.durationSeconds).toBe(4)
    expect(m.elevationGainMeters).toBe(10)
    expect(m.elevationLossMeters).toBe(5)
  })
  it('excludes the break leg between segments from distance', () => {
    const near = [{ lat: 0, lng: 0, ele: null, t: 0 }, { lat: 0, lng: 0.001, ele: null, t: 1000 }]
    const far = [{ lat: 0, lng: 1, ele: null, t: 2000 }, { lat: 0, lng: 1.001, ele: null, t: 3000 }]
    const twoSeg = activityMetricsFromSegments([near, far], 0, 3000, 0)
    const oneSeg = activityMetricsFromSegments([[...near, ...far]], 0, 3000, 0)
    expect(twoSeg.distanceMeters).toBeLessThan(oneSeg.distanceMeters)
  })
  it('never returns a negative duration', () => {
    expect(activityMetricsFromSegments([pts], 7000, 1000, 0).durationSeconds).toBe(0)
  })
})

describe('buildNewActivityInput', () => {
  const session = { id: 9, startedAt: 1000, linkedTrailId: 42, pausedAt: 7000, pausedMs: 2000, currentSegment: 0, segmentStartedAt: 1000, sport: 'trail-run' as const, company: [] }
  const form = { name: 'Morning walk', effort: 'moderate' as const, rating: null, weather: null, sport: 'ride' as const, comments: 'nice', people: [], tags: [] }
  it('assembles the input with the form\'s sport, whatever the recording\'s; endedAt is the pause moment, geometry is segments', () => {
    const input = buildNewActivityInput(session, [pts], form)
    expect(input).toMatchObject({
      name: 'Morning walk', effort: 'moderate', comments: 'nice', people: [], sport: 'ride',
      linkedTrailId: 42, startedAt: 1000, endedAt: 7000,
      geometry: { segments: [pts] },
    })
    expect(input.metrics.durationSeconds).toBe(4)
  })
  it('carries a form with no effort as an input with none', () => {
    expect(buildNewActivityInput(session, [pts], { ...form, effort: null }).effort).toBeNull()
  })
  it('falls back to the last point time when not paused', () => {
    const input = buildNewActivityInput({ ...session, pausedAt: null }, [pts], form)
    expect(input.endedAt).toBe(7000)
  })
})

describe('inputToActivityValues / pointsToInsertValues', () => {
  const input: NewActivityInput = {
    name: 'A', effort: 'hard', rating: null, weather: null, sport: 'ride', comments: null, people: [], tags: [], linkedTrailId: null,
    geometry: { segments: [pts] },
    metrics: { distanceMeters: 12, durationSeconds: 6, elevationGainMeters: 10, elevationLossMeters: 5 },
    startedAt: 1000, endedAt: 7000,
  }
  it('flattens input to insert values with createdAt', () => {
    const v = inputToActivityValues(input, 9999)
    expect(v).toMatchObject({
      name: 'A', effort: 'hard', sport: 'ride', comments: null, linkedTrailId: null,
      distanceMeters: 12, durationSeconds: 6, elevationGainMeters: 10, elevationLossMeters: 5,
      startedAt: 1000, endedAt: 7000, createdAt: 9999,
    })
    expect(JSON.parse(v.geometry)).toEqual({ segments: [pts] })
  })
  it('writes the overview geometry and its start point', () => {
    const v = inputToActivityValues(input, 9999)
    expect(JSON.parse(v.overviewGeometry!)).toEqual({ type: 'MultiLineString', coordinates: [[[0, 0], [0.002, 0]]] })
    expect([v.startLat, v.startLng]).toEqual([0, 0])
  })
  it('writes an input with no effort as a null column', () => {
    expect(inputToActivityValues({ ...input, effort: null }, 9999).effort).toBeNull()
  })
  it('refuses an effort that is not one of the field\'s codes', () => {
    const extreme = 'extreme' as NewActivityInput['effort']
    expect(() => inputToActivityValues({ ...input, effort: extreme }, 9999)).toThrow('effort')
  })
  it('maps points to per-row insert values with segment', () => {
    expect(pointsToInsertValues(7, 2, [pts[0]])).toEqual([{ sessionId: 7, segment: 2, lat: 0, lng: 0, ele: 100, t: 1000 }])
  })
})

describe('rowToSummary / rowToActivity', () => {
  const row = {
    id: 1, name: 'A', effort: 'max', rating: null, weather: null, sport: 'walk', comments: 'c', linkedTrailId: 3,
    geometry: JSON.stringify({ segments: [pts] }),
    distanceMeters: 12, durationSeconds: 6, elevationGainMeters: 10, elevationLossMeters: 5,
    startedAt: 1000, endedAt: 7000, createdAt: 9999,
    overviewGeometry: null, startLat: null, startLng: null,
  }
  const links = { people: ['Ana'], tags: ['sunrise'] }
  it('summary carries the sport, the description, each links field\'s names, metrics + link, no geometry', () => {
    expect(rowToSummary(row, links)).toEqual({
      id: 1, name: 'A', effort: 'max', rating: null, weather: null, sport: 'walk', comments: 'c', people: ['Ana'], tags: ['sunrise'],
      metrics: { distanceMeters: 12, durationSeconds: 6, elevationGainMeters: 10, elevationLossMeters: 5 },
      linkedTrailId: 3, startedAt: 1000, createdAt: 9999,
    })
  })
  it('reads an activity whose stored sport is not a code as a hike', () => {
    expect(rowToSummary({ ...row, sport: '' }, links).sport).toBe('hike')
    expect(rowToActivity({ ...row, sport: 'unicycle' }, links).sport).toBe('hike')
  })
  it('reads a null effort column as an activity with no effort', () => {
    expect(rowToSummary({ ...row, effort: null }, links).effort).toBeNull()
    expect(rowToActivity({ ...row, effort: null }, links).effort).toBeNull()
  })
  it('reads an activity whose stored effort is not a code as one with no effort, without throwing', () => {
    for (const effort of ['', 'extreme', 'Easy']) {
      expect(rowToSummary({ ...row, effort }, links).effort).toBeNull()
      expect(rowToActivity({ ...row, effort }, links).effort).toBeNull()
    }
  })
  it('activity adds geometry, endedAt', () => {
    const a = rowToActivity(row, links)
    expect(a.geometry).toEqual({ segments: [pts] })
    expect(a.endedAt).toBe(7000)
  })
})
