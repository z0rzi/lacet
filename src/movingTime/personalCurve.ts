import type { ActivitySummary } from '../data/activities/types'
import { factorOfFlatKmh, perBand, type BandMultipliers, type StretchBand } from '../elevation'
import { SPORT_CODES, sportInfo, type Sport } from '../sport/sport'
import { totalWalked, type OutingMeasure, type Walked } from './outingMeasure'

const WINDOW_MS = 183 * 24 * 3600 * 1000
const MAX_OUTINGS = 20
const MIN_OUTINGS = 5
const MIN_OUTING_METERS = 2000
const MIN_BAND_METERS = 500

// The walker's time over the sport's formula time, per Slope band. The formula time is Tobler's times
// `formulaFactor`. A Companion curve is the same, of the outings a companion was on.
export interface PersonalCurve {
  formulaFactor: number
  multipliers: BandMultipliers
  // The time ratio of the outings that count, all bands together.
  wholeFactor: number
  // The outings with enough ground measured, and how many of them, the fastest, the curve is made of.
  qualified: number
  counted: number
}

// The curve's time over ground of one Slope band that takes Tobler's `toblerSeconds`.
export function curveSeconds(curve: PersonalCurve, band: StretchBand, toblerSeconds: number): number {
  return toblerSeconds * curve.formulaFactor * curve.multipliers[band]
}

// The curve's time over all the ground measured of an outing.
export function curveSecondsOver(curve: PersonalCurve, measure: OutingMeasure): number {
  return Object.values(perBand((band) => curveSeconds(curve, band, measure[band].toblerSeconds)))
    .reduce((sum, seconds) => sum + seconds)
}

// Whether enough ground was measured of an outing for a curve to be learned from it.
export function qualifies(measure: OutingMeasure): boolean {
  return totalWalked(Object.values(measure)).meters >= MIN_OUTING_METERS
}

// The outings a sport's curve is read from, the most recent first: of all the saved ones for the
// walker's, of those a companion was on for theirs.
export function outingIds(summaries: ActivitySummary[], sport: Sport, now: number): number[] {
  const outings = summaries
    .filter((a) => a.sport === sport && a.metrics.distanceMeters >= MIN_OUTING_METERS)
    .sort((a, b) => b.startedAt - a.startedAt)
  const inWindow = outings.filter((a) => a.startedAt >= now - WINDOW_MS).length
  return outings.slice(0, Math.min(MAX_OUTINGS, Math.max(MIN_OUTINGS, inWindow))).map((a) => a.id)
}

// The curve of the faster half of the qualifying outings, pooled; the formula alone with none.
export function personalCurve(outings: OutingMeasure[], formulaFactor: number): PersonalCurve {
  const timeRatio = (walked: Walked): number => walked.movingSeconds / (walked.toblerSeconds * formulaFactor)
  const qualifying = outings
    .filter(qualifies)
    .map((bands) => ({ bands, whole: totalWalked(Object.values(bands)) }))
    .sort((a, b) => timeRatio(a.whole) - timeRatio(b.whole))
  const counted = qualifying.slice(0, Math.max(1, Math.floor(qualifying.length / 2)))
  const wholeFactor = counted.length === 0 ? 1 : timeRatio(totalWalked(counted.map(({ whole }) => whole)))
  return {
    formulaFactor,
    multipliers: perBand((band) => {
      const pooled = totalWalked(counted.map(({ bands }) => bands[band]))
      return pooled.meters < MIN_BAND_METERS ? wholeFactor : timeRatio(pooled)
    }),
    wholeFactor,
    qualified: qualifying.length,
    counted: counted.length,
  }
}

// The time ratio to Tobler's a sport starts from; none for a sport with no starting speed.
function startingFactor(sport: Sport): number | null {
  const kmh = sportInfo(sport).startingFlatKmh
  if (kmh === null) return null
  return kmh === 'tobler' ? 1 : factorOfFlatKmh(kmh)
}

// The sport's formula time over Tobler's: Tobler's alone for a sport with no starting speed.
export function sportFormulaFactor(sport: Sport): number {
  return startingFactor(sport) ?? 1
}

const STARTING_CURVES = new Map(
  SPORT_CODES.map((sport) => {
    const factor = startingFactor(sport)
    return [sport, factor === null ? null : personalCurve([], factor)]
  }),
)

// The curve of a sport with nothing learned: its formula alone, none for a sport with no starting
// speed. The same object at each call.
export function startingCurve(sport: Sport): PersonalCurve | null {
  return STARTING_CURVES.get(sport) ?? null
}
