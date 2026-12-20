import { perBand } from '../elevation'
import { totalWalked, type OutingMeasure } from './outingMeasure'
import { curveSeconds, curveSecondsOver, personalCurve, qualifies, type PersonalCurve } from './personalCurve'
import type { SavedOuting } from './savedOutings'

// Above the rounding of the sums behind two equal times, far under any difference in pace.
const ROUNDING = 1e-9

// A companion's time over the sport's formula time, per Slope band: the Personal curve's computation over
// the outings they were on.
export interface CompanionCurve extends PersonalCurve {
  // The qualifying outings that had them as the only companion.
  alone: OutingMeasure[]
}

export function companionCurve(outings: SavedOuting[], formulaFactor: number): CompanionCurve {
  return {
    ...personalCurve(outings.map(({ measure }) => measure), formulaFactor),
    alone: outings.filter(({ companionCount, measure }) => companionCount === 1 && qualifies(measure)).map(({ measure }) => measure),
  }
}

// Whether an outing alone with them took longer than the walker's curve gives for its ground. Until one
// has, their curve is a floor: they were at least that fast.
export function hasSetThePace(companion: CompanionCurve, walker: PersonalCurve): boolean {
  return companion.alone.some((measure) =>
    isLonger(totalWalked(Object.values(measure)).movingSeconds, curveSecondsOver(walker, measure)))
}

// Whether the companion's curve gives a longer time than the walker's in at least one Slope band.
export function isSlowerSomewhere(companion: CompanionCurve, walker: PersonalCurve): boolean {
  return Object.values(perBand((band) => isLonger(curveSeconds(companion, band, 1), curveSeconds(walker, band, 1))))
    .includes(true)
}

const isLonger = (seconds: number, than: number): boolean => seconds > than * (1 + ROUNDING)
