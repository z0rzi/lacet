import { sampleWithin } from './bandGeometry'
import { GENTLE_GRADE_PERCENT, STEEP_GRADE_PERCENT, type ElevationProfile } from './profile'
import { segmentRanges } from './slope'
import { toblerSeconds } from './tobler'

const STRETCH_METERS = 150

// The shortest remainder cut as a stretch of its own, and the shortest run an outing is measured over.
export const MIN_STRETCH_METERS = STRETCH_METERS / 2

// The glossary's five Slope bands, which sort stretches of ground by their mean grade. The runs of one
// colour on the graph and the map (slope.ts's SlopeBand) divide grades their own way.
const STRETCH_BANDS = ['steepDown', 'gentleDown', 'flat', 'gentleUp', 'steepUp'] as const
export type StretchBand = (typeof STRETCH_BANDS)[number]

export type PerBand<T> = Record<StretchBand, T>

export function perBand<T>(valueOf: (band: StretchBand) => T): PerBand<T> {
  return Object.fromEntries(STRETCH_BANDS.map((band) => [band, valueOf(band)])) as PerBand<T>
}

// The time ratio to the formula's in each band.
export type BandMultipliers = PerBand<number>

// A grade exactly on a limit falls in the gentler band.
function stretchBand(gradePercent: number): StretchBand {
  if (gradePercent > STEEP_GRADE_PERCENT) return 'steepUp'
  if (gradePercent > GENTLE_GRADE_PERCENT) return 'gentleUp'
  if (gradePercent >= -GENTLE_GRADE_PERCENT) return 'flat'
  if (gradePercent >= -STEEP_GRADE_PERCENT) return 'gentleDown'
  return 'steepDown'
}

// A stretch of ground between two distances along it, its mean grade and Tobler's time over it.
export interface Stretch { start: number; end: number; grade: number; band: StretchBand; toblerSeconds: number }

// The profile's ground in stretches. They are cut again from the start of each segment, so none crosses
// a gap.
export function cutStretches({ samples }: ElevationProfile): Stretch[] {
  return segmentRanges(samples).flatMap(([lo, hi]) => {
    const segment = samples.slice(lo, hi + 1)
    return cutRun(samples[lo].distance, samples[hi].distance, (distance) => sampleWithin(segment, distance))
  })
}

// An altitude and the ground it is that of.
export interface AltitudeAt { distance: number; ele: number }

// Continuous ground between two distances in stretches, each on the mean grade between the altitudes
// `altitudeNear` gives for its two ends, over the ground between those altitudes.
export function cutRun(from: number, to: number, altitudeNear: (distance: number) => AltitudeAt): Stretch[] {
  return stretchBounds(from, to).map(([start, end]) => {
    const a = altitudeNear(start)
    const b = altitudeNear(end)
    const grade = (b.ele - a.ele) / (b.distance - a.distance)
    return { start, end, grade, band: stretchBand(grade * 100), toblerSeconds: toblerSeconds(end - start, grade) }
  })
}

// Every STRETCH_METERS from `from`. A remainder under MIN_STRETCH_METERS joins the stretch before it, if
// any; any other is a stretch of its own.
function stretchBounds(from: number, to: number): [number, number][] {
  if (to <= from) return []
  const count = Math.max(1, Math.floor((to - from + MIN_STRETCH_METERS) / STRETCH_METERS))
  return Array.from({ length: count }, (_, i) => [
    from + i * STRETCH_METERS,
    i === count - 1 ? to : from + (i + 1) * STRETCH_METERS,
  ])
}
