import { sampleAt, type ElevationProfile, type ElevationSample } from './profile'
import type { RouteDisplay } from './routeDisplay'
import { smoothProfile, TRAIL_SMOOTHING_METERS } from './slope'
import { cutStretches, type Stretch, type StretchBand } from './stretches'

const MIN_CLIMB_GAIN_METERS = 20
const MIN_CLIMB_GRADE = 0.04
const MAX_CLIMB_DROP_METERS = 10
const CLIMB_FLAT_METERS = 300

// The moving times of an outing, as their caller reads them: the time over ground of one Slope band that
// takes Tobler's `toblerSeconds`, and whether the times are Rough times.
export interface MovingTimes {
  over: (band: StretchBand, toblerSeconds: number) => number
  rough: boolean
}

// A moving time is null where the outing has none.
type ClimbAhead =
  | { kind: 'next'; distanceMeters: number; movingSeconds: number | null; heightMeters: number }
  | { kind: 'climbing'; heightMeters: number; movingSeconds: number | null }
  | { kind: 'none' }

export interface TrailAhead {
  leftMeters: number
  movingSeconds: number | null
  // Whether the moving times, the climb's included, are Rough times; false where there are none.
  rough: boolean
  climb: ClimbAhead
}

// Distances along the profile of a climb's foot and top.
interface Climb { foot: number; top: number }

// The trail's smoothed profile, its climbs and its stretches.
interface Course { profile: ElevationProfile; climbs: Climb[]; stretches: Stretch[] }

// One course per route display, which useRouteDisplay keeps across renders and fix batches, so the
// puck moving along a trail never smooths its profile, finds its climbs or cuts its stretches again.
const courses = new WeakMap<RouteDisplay, Course>()

function courseOf(display: RouteDisplay): Course {
  let course = courses.get(display)
  if (!course) {
    const profile = smoothProfile(display.profile, TRAIL_SMOOTHING_METERS)
    course = { profile, climbs: findClimbs(profile), stretches: cutStretches(profile) }
    courses.set(display, course)
  }
  return course
}

// What is left of a trail from `alongMeters` along its profile, counted toward the trail's own end,
// with the moving times of the outing, if it has any.
export function trailAhead(display: RouteDisplay, alongMeters: number, times: MovingTimes | null): TrailAhead {
  const { profile, climbs, stretches } = courseOf(display)
  const at = Math.min(alongMeters, profile.totalDistance)
  const eleAt = (d: number) => sampleAt(profile, d).ele
  const timeTo = (d: number) => (times === null ? null : movingSeconds(stretches, at, d, times))
  const climb = climbs.find((c) => c.top > at)
  return {
    leftMeters: profile.totalDistance - at,
    movingSeconds: timeTo(profile.totalDistance),
    rough: times !== null && times.rough,
    climb: climbAhead(climb, at, eleAt, timeTo),
  }
}

// The moving time from `from` to `to` along the profile. A part of a stretch takes its share of the
// stretch's time, and a gap between segments takes none.
function movingSeconds(stretches: Stretch[], from: number, to: number, times: MovingTimes): number {
  let seconds = 0
  for (const { start, end, band, toblerSeconds } of stretches) {
    const walked = Math.min(end, to) - Math.max(start, from)
    if (walked > 0) seconds += times.over(band, toblerSeconds * (walked / (end - start)))
  }
  return seconds
}

function climbAhead(
  climb: Climb | undefined,
  at: number,
  eleAt: (d: number) => number,
  timeTo: (d: number) => number | null,
): ClimbAhead {
  if (!climb) return { kind: 'none' }
  if (climb.foot <= at) {
    return { kind: 'climbing', heightMeters: eleAt(climb.top) - eleAt(at), movingSeconds: timeTo(climb.top) }
  }
  return {
    kind: 'next',
    distanceMeters: climb.foot - at,
    movingSeconds: timeTo(climb.foot),
    heightMeters: eleAt(climb.top) - eleAt(climb.foot),
  }
}

// A climb is a climbing stretch, or several joined: the next stretch joins when the ground between
// is shorter than CLIMB_FLAT_METERS, never falls more than MAX_CLIMB_DROP_METERS below the climb's
// top so far, and the climb to the end of that stretch still averages MIN_CLIMB_GRADE. Its foot is
// its first stretch's start, its top its last stretch's end. It counts when it gains at least
// MIN_CLIMB_GAIN_METERS. Nothing spans a gap between segments.
function findClimbs({ samples }: ElevationProfile): Climb[] {
  const found: Climb[] = []
  const keep = ({ start, end }: ClimbingStretch) => {
    if (samples[end].ele - samples[start].ele >= MIN_CLIMB_GAIN_METERS) {
      found.push({ foot: samples[start].distance, top: samples[end].distance })
    }
  }
  let climb: ClimbingStretch | undefined
  for (const stretch of climbingStretches(samples)) {
    if (climb && joins(samples, climb, stretch)) {
      climb = { start: climb.start, end: stretch.end }
    } else {
      if (climb) keep(climb)
      climb = stretch
    }
  }
  if (climb) keep(climb)
  return found
}

// Sample indices bounding a run of steps each rising at least at MIN_CLIMB_GRADE.
interface ClimbingStretch { start: number; end: number }

function climbingStretches(samples: ElevationSample[]): ClimbingStretch[] {
  const stretches: ClimbingStretch[] = []
  let i = 0
  while (i < samples.length - 1) {
    if (!rises(samples[i], samples[i + 1])) {
      i++
      continue
    }
    let end = i + 1
    while (end < samples.length - 1 && rises(samples[end], samples[end + 1])) end++
    stretches.push({ start: i, end })
    i = end
  }
  return stretches
}

function joins(samples: ElevationSample[], climb: ClimbingStretch, next: ClimbingStretch): boolean {
  const top = samples[climb.end]
  const start = samples[next.start]
  if (top.segment !== start.segment || start.distance - top.distance >= CLIMB_FLAT_METERS) return false
  for (let k = climb.end + 1; k <= next.start; k++) {
    if (top.ele - samples[k].ele > MAX_CLIMB_DROP_METERS) return false
  }
  return rises(samples[climb.start], samples[next.end])
}

// Whether the profile rises at least at MIN_CLIMB_GRADE from a to b, on one segment.
function rises(a: ElevationSample, b: ElevationSample): boolean {
  const span = b.distance - a.distance
  return a.segment === b.segment && span > 0 && b.ele - a.ele >= MIN_CLIMB_GRADE * span
}
