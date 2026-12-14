import type { TrackPoint } from '../data/activities/types'
import { perBand } from '../elevation'
import { measureOuting, totalWalked } from './outingMeasure'
import { curveSeconds, type PersonalCurve } from './personalCurve'
import type { TrailEles } from './trailMatcher'

const BLEND_METERS = 2000
const MIN_FORM = 0.5
const MAX_FORM = 2

// The time of the outing in progress over the curve's for the same ground, coming in from 1 over the
// first BLEND_METERS measured. `trailEles` is the trail being followed's, as measureOuting takes it.
export function form(curve: PersonalCurve, live: TrackPoint[][], trailEles: TrailEles): number {
  const measure = measureOuting(live, trailEles)
  const { meters, movingSeconds } = totalWalked(Object.values(measure))
  if (meters === 0) return 1
  const predictedSeconds = Object.values(perBand((band) => curveSeconds(curve, band, measure[band].toblerSeconds)))
    .reduce((sum, seconds) => sum + seconds)
  const weight = Math.min(1, meters / BLEND_METERS)
  return Math.min(MAX_FORM, Math.max(MIN_FORM, 1 - weight + (weight * movingSeconds) / predictedSeconds))
}
