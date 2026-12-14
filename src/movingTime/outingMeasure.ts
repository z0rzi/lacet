import type { TrackPoint } from '../data/activities/types'
import { elevatedRuns } from '../data/geo/metrics'
import { cutRun, lowerBound, MIN_STRETCH_METERS, perBand, upperBound, type AltitudeAt, type PerBand } from '../elevation'
import { isMovingStep } from './movingStep'
import type { TrailEles } from './trailMatcher'

const ALTITUDE_REACH_METERS = 75
const STEEPEST_BELIEVED_GRADE = 0.4

// Ground walked: its moving time, and Tobler's time over the same ground.
export interface Walked { movingSeconds: number; toblerSeconds: number; meters: number }

export type OutingMeasure = PerBand<Walked>

// What was walked in each Slope band, stretch by stretch, against Tobler's time.
// The altitudes are the trail's at the points on it, and the recorded ones elsewhere: `trailEles` goes
// along the points of all the Segments, empty for an outing along no trail. A run ends where the
// altitudes change source, and at a point with none, as at the end of a Segment. Stops, runs too short
// for a stretch of their own and stretches steeper than is believable are left out.
export function measureOuting(segments: TrackPoint[][], trailEles: TrailEles): OutingMeasure {
  const measure = perBand(nothingWalked)
  for (const { points, altitudeNear } of oneSourceRuns(segments, trailEles)) {
    const run = movingRun(points)
    const length = run[run.length - 1].distance
    if (length < MIN_STRETCH_METERS) continue
    for (const stretch of cutRun(0, length, (distance) => altitudeNear(run, distance))) {
      if (!(Math.abs(stretch.grade) <= STEEPEST_BELIEVED_GRADE)) continue
      addWalked(measure[stretch.band], {
        movingSeconds: secondsAt(run, stretch.end) - secondsAt(run, stretch.start),
        toblerSeconds: stretch.toblerSeconds,
        meters: stretch.end - stretch.start,
      })
    }
  }
  return measure
}

export function totalWalked(parts: Walked[]): Walked {
  const total = nothingWalked()
  for (const part of parts) addWalked(total, part)
  return total
}

const nothingWalked = (): Walked => ({ movingSeconds: 0, toblerSeconds: 0, meters: 0 })

function addWalked(total: Walked, part: Walked): void {
  total.movingSeconds += part.movingSeconds
  total.toblerSeconds += part.toblerSeconds
  total.meters += part.meters
}

type ElevatedRun = ReturnType<typeof elevatedRuns<TrackPoint>>['runs'][number]
type AltitudeNear = (run: MovingPoint[], distance: number) => AltitudeAt

// The runs of points with an altitude, all of one source, and how that source is read.
function oneSourceRuns(segments: TrackPoint[][], trailEles: TrailEles): { points: ElevatedRun; altitudeNear: AltitudeNear }[] {
  const pieces: { points: TrackPoint[]; altitudeNear: AltitudeNear }[] = []
  let index = 0
  for (const segment of segments) {
    let piece: (typeof pieces)[number] | undefined
    for (const point of segment) {
      const trailEle = trailEles[index++] ?? null
      const altitudeNear = trailEle === null ? medianAltitude : nearestAltitude
      if (piece?.altitudeNear !== altitudeNear) {
        piece = { points: [], altitudeNear }
        pieces.push(piece)
      }
      piece.points.push(trailEle === null ? point : { ...point, ele: trailEle })
    }
  }
  return pieces.flatMap(({ points, altitudeNear }) =>
    elevatedRuns(points).runs.map((run) => ({ points: run, altitudeNear })))
}

// A point of a run, at its ground and its time in motion since the run's start.
interface MovingPoint { distance: number; seconds: number; ele: number }

// The run's points reached in motion: a stop adds neither ground nor time, and the points recorded
// during it leave the altitudes to the ground around it.
function movingRun(points: ElevatedRun): MovingPoint[] {
  let distance = 0
  let seconds = 0
  const run: MovingPoint[] = [{ distance, seconds, ele: points[0].ele }]
  for (let i = 1; i < points.length; i++) {
    const stepMeters = points[i].distance - points[i - 1].distance
    const stepSeconds = (points[i].point.t - points[i - 1].point.t) / 1000
    if (!isMovingStep(stepMeters, stepSeconds)) continue
    distance += stepMeters
    seconds += stepSeconds
    run.push({ distance, seconds, ele: points[i].ele })
  }
  return run
}

// How recorded altitudes are read: the median within reach of `distance`, at the middle of the points it
// is taken from: at a run's end they are all on one side, and it is the altitude of the ground further
// in. The two ends of a short run each keep to their own half of it. The altitude is always a recorded
// one: the mean of the two middle ones, when one is an outlier, is a slope no limit catches. NaN where
// none was recorded within reach.
function medianAltitude(run: MovingPoint[], distance: number): AltitudeAt {
  const reach = Math.min(ALTITUDE_REACH_METERS, run[run.length - 1].distance / 2)
  const near = run.slice(lowerBound(run, distance - reach), upperBound(run, distance + reach))
  if (near.length === 0) return { distance, ele: NaN }
  const eles = near.map((point) => point.ele).sort((a, b) => a - b)
  const lower = Math.floor((near.length - 1) / 2)
  const upper = Math.ceil((near.length - 1) / 2)
  return { distance: (near[lower].distance + near[upper].distance) / 2, ele: eles[lower] }
}

// How the trail's altitudes are read, from a profile already smoothed: the nearest point's, NaN where it
// is out of reach.
function nearestAltitude(run: MovingPoint[], distance: number): AltitudeAt {
  const after = Math.min(lowerBound(run, distance), run.length - 1)
  const before = Math.max(0, after - 1)
  const nearest = distance - run[before].distance < run[after].distance - distance ? run[before] : run[after]
  const reached = Math.abs(nearest.distance - distance) <= ALTITUDE_REACH_METERS
  return { distance: nearest.distance, ele: reached ? nearest.ele : NaN }
}

function secondsAt(run: MovingPoint[], distance: number): number {
  const i = lowerBound(run, distance)
  if (i === 0) return 0
  if (i === run.length) return run[i - 1].seconds
  const a = run[i - 1]
  const b = run[i]
  return a.seconds + (b.seconds - a.seconds) * ((distance - a.distance) / (b.distance - a.distance))
}
