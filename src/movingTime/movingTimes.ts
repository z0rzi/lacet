import type { MovingTimes } from '../elevation'
import { hasSetThePace, isSlowerSomewhere, type CompanionCurve } from './companionCurve'
import { curveSeconds, type PersonalCurve } from './personalCurve'

const MIN_LEARNED_OUTINGS = 3

// The moving times of an outing: over ground of one Slope band, the slowest of the walker's, their curve
// bent by their Form, and each companion's, their curve alone. None when the walker has no curve. They are
// Rough times when too few outings stand behind the walker's curve, or when a companion who never set the
// pace is slower than it somewhere.
export function movingTimes(
  curve: PersonalCurve | null,
  form: number,
  companionCurves: readonly CompanionCurve[],
): MovingTimes | null {
  if (curve === null) return null
  return {
    over: (band, toblerSeconds) =>
      Math.max(
        form * curveSeconds(curve, band, toblerSeconds),
        ...companionCurves.map((companion) => curveSeconds(companion, band, toblerSeconds)),
      ),
    rough:
      curve.qualified < MIN_LEARNED_OUTINGS ||
      companionCurves.some((companion) => isSlowerSomewhere(companion, curve) && !hasSetThePace(companion, curve)),
  }
}
