import type { ActivitySummary, TrackPoint } from '../../data/activities/types'
import { buildElevationProfile, perBand, routeDisplay, trailAhead } from '../../elevation'
import type { Sport } from '../../sport/sport'
import { form } from '../form'
import { movingTimes } from '../movingTimes'
import { measureOuting, totalWalked, type OutingMeasure } from '../outingMeasure'
import { outingIds, personalCurve, startingCurve } from '../personalCurve'
import { trailMatcher } from '../trailMatcher'
import { pointAt, toblerSeconds, walk, type Leg } from './support/walks'

type Track = TrackPoint[][]

// The altitude a trail gives each point of a track, null off it; none without a trail.
const elesOn = (trail: Track | null, track: Track) =>
  trail === null ? [] : trailMatcher(buildElevationProfile(trail)!)(track.flat())

// The curve of a hiker, whose formula is Tobler's own, from their saved outings, all along `trail` if any.
const curveOf = (outings: Track[], formulaFactor = 1, trail: Track | null = null) =>
  personalCurve(outings.map((track) => measureOuting(track, elesOn(trail, track))), formulaFactor)

// A trail of one constant grade, 1.5 km long.
const trailOn = (grade: number) => routeDisplay('trail', [walk([{ meters: 1500, grade }])], 0)!

// The moving time over a trail of `grade` over Tobler's time on it: the factor the walker is given.
const factorOn = (grade: number, outings: Track[], live: Track = [], followed: Track | null = null) => {
  const curve = curveOf(outings)
  const { movingSeconds } = trailAhead(trailOn(grade), 0, movingTimes(curve, form(curve, live, elesOn(followed, live)), []))
  return movingSeconds! / toblerSeconds(1500, grade)
}

const outing = (...legs: Leg[]): Track => [walk(legs)]
const totalMeters = (measure: OutingMeasure) => totalWalked(Object.values(measure)).meters
const lastOf = (points: TrackPoint[]) => points[points.length - 1]

// Within 2 %: the median altitudes round off a little of each change of slope.
const expectFactor = (actual: number, expected: number) => {
  expect(actual).toBeGreaterThan(expected * 0.98)
  expect(actual).toBeLessThan(expected * 1.02)
}

describe('the curve learned from saved outings', () => {
  test.each([-0.2, -0.08, 0, 0.08, 0.2])("outings at the formula's speed leave the formula's time (grade %f)", (grade) => {
    expectFactor(factorOn(grade, [outing({ meters: 4000, grade })]), 1)
    expectFactor(factorOn(grade, [outing({ meters: 4000 })]), 1)
  })

  test("faster than the formula uphill and on it downhill, a descent keeps the formula's time", () => {
    const hills = outing({ meters: 2100, grade: 0.1, factor: 0.6 }, { meters: 2100, grade: -0.1 })
    expectFactor(factorOn(-0.1, [hills]), 1)
    expectFactor(factorOn(0.1, [hills]), 0.6)
  })

  // Each pair of grades is on the two sides of a limit: the one walked at half speed keeps it to itself.
  test.each([
    [-0.13, -0.11],
    [-0.05, -0.03],
    [0.03, 0.05],
    [0.11, 0.13],
  ])('slopes of %f and %f are learned apart', (slow, other) => {
    const both = outing({ meters: 3000, grade: slow, factor: 2 }, { meters: 3000, grade: other })
    expect(factorOn(slow, [both])).toBeGreaterThan(1.9)
    expect(factorOn(other, [both])).toBeLessThan(1.1)
  })

  test('a band with under 500 m takes the whole factor of the counted outings, and its own from 500 m', () => {
    const withClimb = (meters: number) => outing({ meters: 4500, factor: 0.8 }, { meters, grade: 0.1, factor: 1.6 })
    const thin = factorOn(0.1, [withClimb(450)])
    expect(thin).toBeGreaterThan(0.85)
    expect(thin).toBeLessThan(1)
    expect(factorOn(0.1, [withClimb(750)])).toBeGreaterThan(1.5)
    expectFactor(factorOn(-0.2, [withClimb(450)]), thin)
  })

  test("the 500 m are the counted outings' together", () => {
    const withClimb = outing({ meters: 3000, factor: 0.8 }, { meters: 300, grade: 0.1, factor: 1.6 })
    expect(factorOn(0.1, [withClimb])).toBeLessThan(1)
    expect(factorOn(0.1, [withClimb, withClimb, withClimb, withClimb])).toBeGreaterThan(1.5)
  })
})

describe('the outings that count', () => {
  const at = (factor: number, meters = 3000) => outing({ meters, factor })

  test.each([
    [1, [1.3], 1.3],
    [2, [1.3, 0.9], 0.9],
    [3, [1.3, 0.9, 1.1], 0.9],
    [4, [1.3, 0.9, 1.1, 1.5], 1],
    [5, [1.3, 0.9, 1.1, 1.5, 1.4], 1],
  ])('of %i outings, the faster half', (_, factors, expected) => {
    expectFactor(factorOn(0, factors.map((factor) => at(factor))), expected)
  })

  test('a slow outing added to four faster ones changes nothing', () => {
    const four = [outing({ meters: 3000, grade: 0.1, factor: 0.8 }), at(0.9), at(1), at(1.1)]
    expect(curveOf([...four, at(2)]).multipliers).toEqual(curveOf(four).multipliers)
  })

  test('the faster half is taken by whole factor, whatever the relief', () => {
    // The climb takes longer than the flat, at a better factor.
    expectFactor(factorOn(0, [outing({ meters: 3000, grade: 0.15, factor: 0.7 }), at(0.9)]), 0.7)
  })

  test('outings are pooled by what was walked, not outing by outing', () => {
    expectFactor(factorOn(0, [at(1, 6000), at(0.7, 3000), at(2), at(2)]), 0.9)
  })

  test('one with under 2 km measured does not qualify, however fast', () => {
    const blind = walk([{ meters: 3000, factor: 0.5 }], { meters: 1900 }).map((p) => ({ ...p, ele: null }))
    const mostlyBlind = [[...walk([{ meters: 1890, factor: 0.5 }]), ...blind]]
    expectFactor(factorOn(0, [at(0.5, 1900), mostlyBlind, at(1.2, 2100)]), 1.2)
  })

  test.each([[[]], [[at(2, 1000)]], [[[]]], [[[[]]]], [[[[pointAt(0, 500, 0)]]]]])(
    "with none qualifying, the curve is the formula's alone",
    (outings: Track[]) => {
      expect(curveOf(outings, 0.6)).toMatchObject({ formulaFactor: 0.6, multipliers: perBand(() => 1), qualified: 0, counted: 0 })
    },
  )

  test('a curve says how many outings qualified and how many count', () => {
    expect(curveOf([at(1), at(1.2), at(1.4), at(1.1), at(1.3), at(1, 500)])).toMatchObject({ qualified: 5, counted: 2 })
  })

  test.each([
    [0, [], true],
    [1, [1], true],
    [2, [1, 1.2], true],
    [3, [1, 1.2, 1.4], false],
    [5, [1, 1.2, 1.4, 1.1, 1.3], false],
  ])('with %i qualifying, however few of them count, the times are rough below 3', (_, factors, rough) => {
    expect(trailAhead(trailOn(0), 0, movingTimes(curveOf(factors.map((factor) => at(factor))), 1, [])).rough).toBe(rough)
  })

  test('one that does not qualify leaves the times rough', () => {
    expect(trailAhead(trailOn(0), 0, movingTimes(curveOf([at(1), at(1.2), at(1, 1900)]), 1, [])).rough).toBe(true)
  })

  test("a sport's times are the walker's own whatever its formula starts from", () => {
    const curve = curveOf([at(0.6)], 0.5)
    expectFactor(curve.multipliers.flat, 1.2)
    expectFactor(trailAhead(trailOn(0), 0, movingTimes(curve, 1, [])).movingSeconds! / toblerSeconds(1500, 0), 0.6)
  })
})

describe('what is measured of an outing', () => {
  const flat = (factor: number) => outing({ meters: 2400, factor })[0]

  test('a stop is left out', () => {
    const before = flat(1)
    const end = lastOf(before).t / 1000
    const stop = [pointAt(2402, 530, end + 900), pointAt(2403, 530, end + 1800)]
    const after = walk([{ meters: 2400 }], { meters: 2403, seconds: end + 1800 })
    expectFactor(factorOn(0, [[[...before, ...stop, ...after]]]), 1)
  })

  test('the altitudes wandering during a stop leave the slopes as they were', () => {
    const before = walk([{ meters: 1050, grade: 0.1 }])
    const end = lastOf(before)
    const stop = Array.from({ length: 40 }, (_, i) => pointAt(1050 + i * 0.1, end.ele! + 30, end.t / 1000 + (i + 1) * 60))
    const after = walk([{ meters: 1050, grade: 0.1 }], { meters: 1054, ele: end.ele!, seconds: lastOf(stop).t / 1000 })
    const unbroken = curveOf([outing({ meters: 2100, grade: 0.1 })]).wholeFactor
    expect(curveOf([[[...before, ...stop, ...after]]]).wholeFactor).toBeCloseTo(unbroken, 2)
  })

  test('the gap between two Segments is not walked', () => {
    const before = flat(1)
    const after = walk([{ meters: 2400 }], { meters: 4000, ele: 900, seconds: lastOf(before).t / 1000 + 600 })
    expectFactor(factorOn(0, [[before, after]]), 1)
  })

  test('ground with no altitude is left out', () => {
    const before = flat(1)
    const blind = walk([{ meters: 1000, factor: 3 }], { meters: 2410, seconds: lastOf(before).t / 1000 + 10 })
    const after = walk([{ meters: 2400 }], { meters: 3420, ele: 900, seconds: lastOf(blind).t / 1000 + 10 })
    expectFactor(factorOn(0, [[[...before, ...blind.map((p) => ({ ...p, ele: null })), ...after]]]), 1)
  })

  test('a run under 75 m is left out', () => {
    const crumbs = Array.from({ length: 10 }, (_, i) => walk([{ meters: 70, factor: 3 }], { meters: 3000 + i * 200 }))
    expectFactor(factorOn(0, [[flat(1), ...crumbs]]), 1)
  })

  test('a stretch steeper than 40 % either way counts in neither time', () => {
    const cliff = (grade: number) => outing({ meters: 2400 }, { meters: 300, grade, factor: 0.1 }, { meters: 2400 })
    expectFactor(curveOf([cliff(0.5)]).wholeFactor, 1)
    expectFactor(curveOf([cliff(-0.5)]).wholeFactor, 1)
  })

  test.each([0.39, -0.39])('a slope of %f is believed', (grade) => {
    expect(curveOf([outing({ meters: 3000, grade })])).toMatchObject({ qualified: 1 })
  })

  test.each([0.41, -0.41])('a slope of %f is not', (grade) => {
    expect(curveOf([outing({ meters: 3000, grade })])).toMatchObject({ qualified: 0 })
  })

  test.each([0.2, 0.1, -0.1, -0.2])('an outing in short Segments has the slopes of a whole one (grade %f)', (grade) => {
    for (const meters of [80, 150, 300]) {
      const segments = Array.from({ length: Math.ceil(3000 / meters) }, (_, i) =>
        walk([{ meters, grade }], { meters: i * 1000, seconds: i * 10000 }))
      expect(curveOf([segments]).wholeFactor).toBeCloseTo(1, 1)
    }
  })

  test('a step over ground with no altitude within reach of a stretch end throws nothing', () => {
    const sparse = [pointAt(0, 500, 0), pointAt(1000, 500, 700), pointAt(2000, 500, 1400), pointAt(3000, 500, 2100)]
    expect(curveOf([[sparse], [flat(1.2)]])).toMatchObject({ qualified: 1 })
  })
})

describe('an outing along a trail', () => {
  const measureOn = (trail: Track | null, track: Track) => measureOuting(track, elesOn(trail, track))
  const withEles = (track: Track, eleOf: (ele: number, i: number) => number | null): Track =>
    track.map((points) => points.map((p, i) => ({ ...p, ele: eleOf(p.ele!, i) })))
  // The same ground `meters` to the north: 25 m off a trail, it is no longer on it.
  const aside = (points: TrackPoint[], meters: number) => points.map((p) => ({ ...p, lat: p.lat + meters / 111195 }))

  const hill = outing({ meters: 1500, grade: 0.1, factor: 0.6 }, { meters: 1500, grade: -0.1 })

  test('has the slopes of the trail, whatever its recorded altitudes', () => {
    const onTrail = measureOn(hill, hill)
    expectFactor(onTrail.gentleUp.movingSeconds / onTrail.gentleUp.toblerSeconds, 0.6)
    expectFactor(onTrail.gentleDown.movingSeconds / onTrail.gentleDown.toblerSeconds, 1)
    expect(measureOn(hill, withEles(hill, () => null))).toEqual(onTrail)
    expect(measureOn(hill, withEles(hill, (ele, i) => (i % 3 === 0 ? ele + 400 : null)))).toEqual(onTrail)
  })

  test.each([
    [24, 0.1],
    [26, 0.2],
  ])('at %i m from the trail, has slopes of %f', (meters, grade) => {
    const track = [aside(walk([{ meters: 3000, grade: 0.2 }]), meters)]
    const trail = outing({ meters: 3000, grade: 0.1 })
    expect(totalMeters(measureOn(trail, track))).toBeCloseTo(3000, 0)
    expect(measureOn(trail, track)[grade === 0.1 ? 'gentleUp' : 'steepUp'].meters).toBeCloseTo(3000, 0)
  })

  test("reads the trail's altitudes smoothed", () => {
    // 8 m up then down at every other point: unsmoothed, over 5 % from one stretch end to the next.
    const jagged = withEles(outing({ meters: 3000 }), (ele, i) => ele + (i % 2 === 0 ? 4 : -4))
    const measure = measureOn(jagged, jagged)
    expect(measure.flat.meters).toBeCloseTo(3000, 0)
  })

  test('a stretch of trail steeper than 40 % counts in neither time', () => {
    const steep = outing({ meters: 3000, grade: 0.45 })
    expect(totalMeters(measureOn(steep, steep))).toBe(0)
  })

  // Flat ground at 500 m on the trail and 550 m on the phone, the trail left for a part of it.
  const flatTrail = outing({ meters: 6000 })
  const leaving = (from: number, to: number) => {
    const [points] = withEles(flatTrail, (ele) => ele + 50)
    const at = (meters: number) => meters / 10
    return [[...points.slice(0, at(from)), ...aside(points.slice(at(from), at(to)), 100), ...points.slice(at(to))]]
  }

  test('a stretch never mixes the two sources, 50 m apart', () => {
    for (const from of [1990, 2000, 2070, 2130]) {
      const measure = measureOn(flatTrail, leaving(from, from + 1000))
      expect(measure.flat.meters).toBe(totalMeters(measure))
      expect(measure.flat.meters).toBeGreaterThan(5950)
    }
  })

  test('a run of one source under 75 m is left out', () => {
    expect(totalMeters(measureOn(flatTrail, leaving(2000, 2080)))).toBeCloseTo(5910, -1)
    expect(totalMeters(measureOn(flatTrail, leaving(2000, 2090)))).toBeCloseTo(5980, -1)
  })

  // Back to the start from `meters` along the trail's way out, with no altitude recorded.
  const homeFrom = (meters: number, out: TrackPoint[]): Track =>
    [walk([{ meters }]).map((p, i) => ({ ...p, lng: out[meters / 10 - i].lng, ele: null }))]

  test('walked backwards, its climbs are descents', () => {
    const [out] = outing({ meters: 2000, grade: 0.15 }, { meters: 1000 })
    const measure = measureOn([out], homeFrom(3000, out))
    expect(measure.steepUp.meters).toBe(0)
    expect(measure.steepDown.meters).toBeGreaterThan(1900)
    expectFactor(measure.steepDown.toblerSeconds, toblerSeconds(measure.steepDown.meters, -0.15))
  })

  test('that goes out and back, the pass matched changes nothing', () => {
    const [out] = outing({ meters: 2000, grade: 0.1 }, { meters: 1000 })
    const back = [...out].reverse().slice(1)
    // Started halfway home, the outing is matched to the way out; from the turnaround, to the way home.
    for (const from of [1800, 3000]) {
      const track = homeFrom(from, out)
      const oneWay = measureOn([out], track)
      const measure = measureOn([[...out, ...back]], track)
      expect(measure.gentleDown.meters).toBeGreaterThan(1700)
      for (const band of ['gentleDown', 'flat'] as const) {
        expect(measure[band].meters).toBeCloseTo(oneWay[band].meters, 3)
        expect(measure[band].toblerSeconds).toBeCloseTo(oneWay[band].toblerSeconds, 0)
      }
    }
  })

  test('across a gap in the trail, each side keeps its own altitudes', () => {
    const before = walk([{ meters: 1500, grade: 0.1 }])
    const after = walk([{ meters: 1500, grade: 0.1 }], { meters: 1540, ele: 900 })
    const track = [walk([{ meters: 1500 }]), walk([{ meters: 1500 }], { meters: 1540, seconds: 3000 })]
    const measure = measureOn([before, after], track)
    expect(measure.gentleUp.meters).toBe(totalMeters(measure))
    expect(measure.gentleUp.meters).toBeCloseTo(3000, 0)
  })

  test('a stretch with an end over 75 m from any point is not measured', () => {
    const [points] = flatTrail
    // No point between 2000 m and 3010 m: the stretches from 1950 m to 3000 m are left out.
    const silent = [[...points.slice(0, 201), ...points.slice(301)]]
    expect(totalMeters(measureOn(flatTrail, silent))).toBeCloseTo(4950, 0)
  })
})

describe('altitudes far off their neighbours', () => {
  // Centred on 900 m, where two stretches meet, 2.1 km long: two stretches left out are too many to qualify.
  test.each([
    [7, 'outvoted by the others within 75 m either side', 1],
    [9, 'not outvoted, so the stretches they bound are left out', 0],
  ])('%i in a row are %s', (count, _, qualified) => {
    const track = walk([{ meters: 2100 }]).map((p, i) => (Math.abs(i - 90) <= (count - 1) / 2 ? { ...p, ele: 900 } : p))
    expect(curveOf([[track]])).toMatchObject({ qualified })
  })

  // 2.4 km over a hill, the points 10 m apart: enough to qualify with two stretches left out.
  const hill = walk([{ meters: 600, factor: 0.9 }, { meters: 600, grade: 0.12, factor: 0.9 }, { meters: 1200, grade: -0.12, factor: 0.9 }])
  const whole = curveOf([[hill]]).wholeFactor
  const withAltitudes = (altitudeOf: (i: number, ele: number) => number): Track =>
    [hill.map((p, i) => ({ ...p, ele: altitudeOf(i, p.ele!) }))]
  // Wherever they fall among the stretches, at the track's two ends too.
  const starts = Array.from({ length: hill.length - 9 }, (_, i) => i)
  const worst = (altitudeOf: (start: number) => (i: number, ele: number) => number) =>
    Math.max(...starts.map((start) => Math.abs(curveOf([withAltitudes(altitudeOf(start))]).wholeFactor / whole - 1)))

  test.each([150, -150, 400, -400])('a value held over 10 fixes, %i m off, moves the whole factor by under 5 %%', (off) => {
    const held = (start: number) => (i: number, ele: number) => (i >= start && i < start + 10 ? hill[start].ele! + off : ele)
    expect(worst(held)).toBeLessThan(0.05)
  })

  test.each([150, -150, 400, -400])('one alternating with the true altitude over 10 fixes, %i m off, too', (off) => {
    const alternating = (count: number) => (start: number) => (i: number, ele: number) =>
      i >= start && i < start + count && (i - start) % 2 === 0 ? ele + off : ele
    expect(worst(alternating(10))).toBeLessThan(0.05)
    expect(worst(alternating(20))).toBeLessThan(0.05)
  })
})

describe('the moving times', () => {
  const curve = { ...startingCurve('hike')!, multipliers: { ...perBand(() => 1), gentleUp: 0.8 } }

  test("are the band's multiplier, the sport's formula and the Form on Tobler's time", () => {
    expect(movingTimes(curve, 1, [])!.over('flat', 100)).toBeCloseTo(100)
    expect(movingTimes(curve, 1, [])!.over('gentleUp', 100)).toBeCloseTo(80)
    expect(movingTimes(curve, 2, [])!.over('gentleUp', 100)).toBeCloseTo(160)
    expect(movingTimes({ ...curve, formulaFactor: 0.5 }, 2, [])!.over('gentleUp', 100)).toBeCloseTo(80)
  })

  test('are none without a curve', () => {
    expect(movingTimes(null, 1, [])).toBeNull()
  })
})

describe('the Form', () => {
  const history = [outing({ meters: 3000, factor: 1.5 })]

  test('is 1 with nothing measured yet', () => {
    expectFactor(factorOn(0, history), 1.5)
    expectFactor(factorOn(0, history, [[]]), 1.5)
    expectFactor(factorOn(0, history, [[pointAt(0, 500, 0)]]), 1.5)
  })

  test("comes to the outing's own pace over its first 2 km", () => {
    expect(factorOn(0, history, outing({ meters: 1000 }))).toBeCloseTo(1.25, 2)
    expectFactor(factorOn(0, history, outing({ meters: 2000 })), 1)
    expectFactor(factorOn(0, history, outing({ meters: 5000, factor: 1.2 })), 1.2)
  })

  test('bends the whole curve by the pace on the slopes walked', () => {
    const hills = [outing({ meters: 2100, grade: 0.1, factor: 0.6 }, { meters: 2100, grade: -0.1 })]
    const slowDay = outing({ meters: 2400, grade: 0.1, factor: 0.9 })
    expectFactor(factorOn(0.1, hills, slowDay), 0.9)
    expectFactor(factorOn(-0.1, hills, slowDay), 1.5)
  })

  test('reads the trail being followed, whatever the recorded altitudes', () => {
    const climb = outing({ meters: 3000, grade: 0.1, factor: 1.2 })
    const blind = climb.map((points) => points.map((p, i) => ({ ...p, ele: i % 2 === 0 ? 900 : null })))
    expectFactor(factorOn(0, history, blind, climb), 1.2)
    expectFactor(factorOn(0, history, blind), 1.5)
  })

  test('stays within 0.5 to 2', () => {
    expectFactor(factorOn(0, history, outing({ meters: 3000, factor: 6 })), 3)
    expectFactor(factorOn(0, history, outing({ meters: 3000, factor: 0.3 })), 0.75)
  })

  test('a stop leaves it where it was', () => {
    const before = walk([{ meters: 1500, factor: 1.2 }])
    const end = lastOf(before).t / 1000
    const stopped = [[...before, pointAt(1502, 500, end + 1800), pointAt(1503, 500, end + 3600)]]
    expect(factorOn(0, history, stopped)).toBeCloseTo(factorOn(0, history, [before]), 6)
  })
})

describe('the outings read', () => {
  const DAY = 24 * 3600 * 1000
  const NOW = 1000 * DAY
  const summary = (id: number, daysAgo: number, { meters = 5000, sport = 'hike' as Sport } = {}): ActivitySummary => ({
    id,
    name: `Activity ${id}`,
    effort: 'moderate',
    rating: null,
    weather: null,
    sport,
    comments: null,
    people: [], tags: [],
    metrics: { distanceMeters: meters, durationSeconds: 3600, elevationGainMeters: 100, elevationLossMeters: 100 },
    linkedTrailId: null,
    startedAt: NOW - daysAgo * DAY,
    createdAt: NOW,
  })
  const read = (summaries: ActivitySummary[], sport: Sport = 'hike') => outingIds(summaries, sport, NOW)

  test('are those of the last 183 days, the most recent first', () => {
    const inside = [183, 10, 90, 1, 50, 120].map((days) => summary(days, days))
    expect(read([...inside, summary(900, 184), summary(901, 400)])).toEqual([1, 10, 50, 90, 120, 183])
  })

  test('are at most the 20 most recent', () => {
    const daily = Array.from({ length: 30 }, (_, i) => summary(i, i))
    expect(read([...daily].reverse())).toEqual(Array.from({ length: 20 }, (_, i) => i))
  })

  test('with fewer than 5 in the window, are the 5 most recent whatever their age', () => {
    const rare = [10, 100, 300, 500, 700, 900].map((days) => summary(days, days))
    expect(read(rare)).toEqual([10, 100, 300, 500, 700])
    expect(read(rare.slice(3))).toEqual([500, 700, 900])
  })

  test('are 2 km long or more', () => {
    expect(read([summary(1, 1, { meters: 1999 }), summary(2, 2, { meters: 2000 })])).toEqual([2])
  })

  test("are the sport's alone, for the window and its floor of 5", () => {
    const runs = [1, 2, 3, 4, 5, 6].map((days) => summary(days, days, { sport: 'run' }))
    const hikes = [10, 300, 400].map((days) => summary(days, days))
    expect(read([...runs, ...hikes])).toEqual([10, 300, 400])
    expect(read([...runs, ...hikes], 'trail-run')).toEqual([])
  })
})

describe('the curve of a sport with nothing learned', () => {
  test.each([
    ['walk', 5],
    ['hike', 5],
    ['run', 10],
    ['trail-run', 8.5],
  ] as const)('gives a %s %f km/h on the flat', (sport, kmh) => {
    const { movingSeconds } = trailAhead(trailOn(0), 0, movingTimes(startingCurve(sport), 1, []))
    expect((1.5 / movingSeconds!) * 3600).toBeCloseTo(kmh, 1)
  })

  test('is none for a ride', () => {
    expect(startingCurve('ride')).toBeNull()
  })
})
