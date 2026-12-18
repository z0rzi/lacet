import { checkWholeMs } from './duration'
import type { DisplaySize } from './phoneState'
import { requireOnScreen, type Point } from './screenPoint'

export const DEFAULT_FLICK_MS = 80
const MIN_FLICK_MS = 10
const MAX_FLICK_MS = 500

export function checkFlickMs(ms: number): void {
  checkWholeMs('--ms', ms, MIN_FLICK_MS, MAX_FLICK_MS)
}

// The `adb shell` line of a flick: a swipe short enough that the finger lifts at speed, which the
// app reads as a fling.
export function planFlick(from: Point, to: Point, ms: number, display: DisplaySize): string {
  requireOnScreen(from, display)
  requireOnScreen(to, display)
  return `input swipe ${from.x} ${from.y} ${to.x} ${to.y} ${ms}`
}
