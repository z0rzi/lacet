import type { TrackPoint } from '../../../data/activities/types'

const METERS_PER_DEGREE_AT_EQUATOR = (6371000 * Math.PI) / 180
// The app records a point every 10 m.
const STEP_METERS = 10

// Tobler's published time (Tobler, 1993) in seconds over `meters`, the yardstick a factor of 1 walks at.
export const toblerSeconds = (meters: number, grade: number) =>
  meters / ((6 * Math.exp(-3.5 * Math.abs(grade + 0.05))) / 3.6)

export interface Leg { meters: number; grade?: number; factor?: number }

// One segment along the equator over the legs one after the other, each on a constant grade and walked
// at `factor` times Tobler's time.
export function walk(legs: Leg[], from: { meters?: number; ele?: number; seconds?: number } = {}): TrackPoint[] {
  let { meters: at = 0, ele = 500, seconds = 0 } = from
  const points: TrackPoint[] = [pointAt(at, ele, seconds)]
  for (const { meters, grade = 0, factor = 1 } of legs) {
    for (let i = 0; i < meters / STEP_METERS; i++) {
      at += STEP_METERS
      ele += grade * STEP_METERS
      seconds += toblerSeconds(STEP_METERS, grade) * factor
      points.push(pointAt(at, ele, seconds))
    }
  }
  return points
}

export const pointAt = (meters: number, ele: number | null, seconds: number): TrackPoint => ({
  lat: 0,
  lng: meters / METERS_PER_DEGREE_AT_EQUATOR,
  ele,
  t: seconds * 1000,
})
