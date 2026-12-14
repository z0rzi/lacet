import { historyActivityIds, historyFactor, personalFactor, startingFactor } from '../personalFactor'
import type { ActivitySummary, TrackPoint } from '../../data/activities/types'
import type { Sport } from '../../sport/sport'

const METERS_PER_DEGREE_AT_EQUATOR = (6371000 * Math.PI) / 180
const STEP_METERS = 50

// Tobler's published speed (Tobler, 1993), the yardstick a factor of 1 means walking at.
const toblerKmh = (grade: number) => 6 * Math.exp(-3.5 * Math.abs(grade + 0.05))

const point = (meters: number, ele: number | null, seconds: number): TrackPoint => ({
  lat: 0,
  lng: meters / METERS_PER_DEGREE_AT_EQUATOR,
  ele,
  t: seconds * 1000,
})

interface Walk { meters: number; grade?: number; factor?: number; fromMeters?: number; fromSeconds?: number; ele?: (m: number) => number | null }

// A segment walked at `factor` times Tobler's time on a constant grade, a point every 50 m.
function walk({ meters, grade = 0, factor = 1, fromMeters = 0, fromSeconds = 0, ele }: Walk): TrackPoint[] {
  const stepSeconds = (STEP_METERS / 1000 / toblerKmh(grade)) * 3600 * factor
  const points: TrackPoint[] = []
  for (let m = 0; m <= meters; m += STEP_METERS) {
    const elevation = ele ? ele(m) : 500 + grade * m
    points.push(point(fromMeters + m, elevation, fromSeconds + (m / STEP_METERS) * stepSeconds))
  }
  return points
}

describe('historyFactor', () => {
  const STARTING = 0.6

  test('a track walked exactly at Tobler speed gives 1', () => {
    expect(historyFactor([[walk({ meters: 3000 })]], STARTING)).toBeCloseTo(1, 3)
    expect(historyFactor([[walk({ meters: 3000, grade: 0.12 })]], STARTING)).toBeCloseTo(1, 3)
  })

  test('a stop is left out', () => {
    const before = walk({ meters: 1500 })
    const end = before[before.length - 1]
    const stopEnd = end.t / 1000 + 30 * 60
    const stop = [point(1502, 500, end.t / 1000 + 900), point(1503, 500, stopEnd)]
    const after = walk({ meters: 1500, fromMeters: 1503, fromSeconds: stopEnd })
    expect(historyFactor([[[...before, ...stop, ...after]]], STARTING)).toBeCloseTo(1, 2)
  })

  test('steps without elevation are left out', () => {
    const climb = walk({ meters: 3000, grade: 0.1 })
    const blind = walk({ meters: 1000, factor: 3, fromMeters: 3050, fromSeconds: climb[climb.length - 1].t / 1000 + 60, ele: () => null })
    const tail = walk({ meters: 0, fromMeters: 4100, fromSeconds: blind[blind.length - 1].t / 1000 + 60 })
    expect(historyFactor([[[...climb, ...blind, ...tail]]], STARTING)).toBeCloseTo(1, 2)
  })

  test('the gap between two segments is not walked', () => {
    const before = walk({ meters: 1500 })
    const after = walk({ meters: 1500, fromMeters: 4000, fromSeconds: before[before.length - 1].t / 1000 + 3600 })
    expect(historyFactor([[before, after]], STARTING)).toBeCloseTo(1, 3)
  })

  test('altitude wander is smoothed out like the stored gain', () => {
    const wander = (m: number) => 500 + ((m / STEP_METERS) % 2) * 6
    expect(historyFactor([[walk({ meters: 3000, ele: wander })]], STARTING)).toBeCloseTo(1, 1)
  })

  test('the factor of a history is the median of its tracks', () => {
    const tracks = [1.4, 0.8, 1.1, 0.9, 1.6].map((factor) => [walk({ meters: 2500, factor })])
    expect(historyFactor(tracks, STARTING)).toBeCloseTo(1.1, 3)
    expect(historyFactor(tracks.slice(0, 4), STARTING)).toBeCloseTo(1, 3)
  })

  test('a track with under 2 km of moving steps with elevation is left out', () => {
    const short = [walk({ meters: 1500, factor: 3 })]
    const mostlyBlind = [walk({ meters: 1500, factor: 3 }), walk({ meters: 1500, fromMeters: 2000, ele: () => null })]
    const long = [walk({ meters: 2500, factor: 1.2 })]
    expect(historyFactor([short, mostlyBlind, long], STARTING)).toBeCloseTo(1.2, 3)
  })

  test('no qualifying track gives the starting factor', () => {
    expect(historyFactor([], STARTING)).toBe(STARTING)
    expect(historyFactor([[walk({ meters: 1000, factor: 2 })], [], [[]]], STARTING)).toBe(STARTING)
  })
})

describe('personalFactor', () => {
  test('the history factor alone before the hike has a moving step', () => {
    expect(personalFactor(1.5, [])).toBeCloseTo(1.5, 3)
    expect(personalFactor(1.5, [[point(0, 500, 0)]])).toBeCloseTo(1.5, 3)
  })

  test('the history blends into the hike over its first 2 km', () => {
    expect(personalFactor(1.5, [walk({ meters: 1000 })])).toBeCloseTo(1.25, 3)
    expect(personalFactor(1.5, [walk({ meters: 2000 })])).toBeCloseTo(1, 3)
    expect(personalFactor(1.5, [walk({ meters: 5000, factor: 0.8 })])).toBeCloseTo(0.8, 3)
  })

  test('none without a history factor, however far the hike has gone', () => {
    expect(personalFactor(null, [])).toBeNull()
    expect(personalFactor(null, [walk({ meters: 5000 })])).toBeNull()
  })

  // The speed on the flat a factor means.
  const flatKmh = (factor: number | null) => (factor === null ? null : toblerKmh(0) / factor)

  test('the factor is never slower than twice Tobler\'s time', () => {
    expect(personalFactor(3, [])).toBe(2)
  })

  test('a factor faster than 10 km/h on the flat is kept', () => {
    expect(flatKmh(personalFactor(0.4, []))).toBeCloseTo(12.6, 1)
    expect(flatKmh(personalFactor(1, [walk({ meters: 3000, factor: 0.3 })]))).toBeCloseTo(16.8, 1)
  })

  test('a factor faster than 20 km/h on the flat is clamped there', () => {
    expect(flatKmh(personalFactor(0.1, []))).toBeCloseTo(20, 6)
    expect(flatKmh(personalFactor(1, [walk({ meters: 3000, factor: 0.2 })]))).toBeCloseTo(20, 6)
  })
})

describe('historyActivityIds', () => {
  const summary = (id: number, startedAt: number, distanceMeters: number, sport: Sport = 'hike'): ActivitySummary => ({
    id,
    name: `Activity ${id}`,
    effort: 'moderate',
    rating: null,
    weather: null,
    sport,
    comments: null,
    people: [],
    metrics: { distanceMeters, durationSeconds: 3600, elevationGainMeters: 100, elevationLossMeters: 100 },
    linkedTrailId: null,
    startedAt,
    createdAt: startedAt,
  })

  test('the five most recent activities of 2 km or more', () => {
    const summaries = [
      summary(1, 100, 5000),
      summary(2, 700, 1999),
      summary(3, 600, 2000),
      summary(4, 200, 8000),
      summary(5, 500, 3000),
      summary(6, 400, 4000),
      summary(7, 300, 9000),
    ]
    expect(historyActivityIds(summaries, 'hike')).toEqual([3, 5, 6, 7, 4])
  })

  test('only the activities of the sport given', () => {
    const summaries = [
      summary(1, 100, 5000, 'run'),
      summary(2, 200, 5000, 'hike'),
      summary(3, 300, 5000, 'run'),
      summary(4, 400, 5000, 'ride'),
      summary(5, 500, 1000, 'run'),
    ]
    expect(historyActivityIds(summaries, 'run')).toEqual([3, 1])
    expect(historyActivityIds(summaries, 'hike')).toEqual([2])
    expect(historyActivityIds(summaries, 'trail-run')).toEqual([])
  })

  test('the five most recent of the sport, however many of another sport are more recent', () => {
    const hikes = [1, 2, 3, 4, 5, 6].map((id) => summary(id, id, 3000, 'hike'))
    const runs = [11, 12, 13, 14, 15, 16].map((id) => summary(id, id, 3000, 'run'))
    expect(historyActivityIds([...runs, ...hikes], 'hike')).toEqual([6, 5, 4, 3, 2])
  })

  test('no activity, no history', () => {
    expect(historyActivityIds([], 'hike')).toEqual([])
  })
})

describe('startingFactor', () => {
  test('the starting factors are 5, 5, 10 and 8.5 km/h on the flat against Tobler, and ride has none', () => {
    const flatKmh = (factor: number | null) => (factor === null ? null : toblerKmh(0) / factor)
    expect(flatKmh(startingFactor('walk'))).toBeCloseTo(5, 6)
    expect(flatKmh(startingFactor('hike'))).toBeCloseTo(5, 1)
    expect(flatKmh(startingFactor('run'))).toBeCloseTo(10, 6)
    expect(flatKmh(startingFactor('trail-run'))).toBeCloseTo(8.5, 6)
    expect(startingFactor('ride')).toBeNull()
  })

  test("a hike starts on Tobler's formula itself", () => {
    expect(startingFactor('hike')).toBe(1)
  })
})
