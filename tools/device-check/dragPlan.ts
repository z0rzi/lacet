import type { DisplaySize } from './phoneState'
import { requireOnScreen, type Point } from './screenPoint'

const MOVES = 10
const MAX_HOLD_MS = 10_000

export function checkHold(holdMs: number): void {
  if (!Number.isInteger(holdMs) || holdMs < 0 || holdMs > MAX_HOLD_MS) throw new Error(`--hold must be a whole number of milliseconds from 0 to ${MAX_HOLD_MS}`)
}

// The `adb shell` lines of a drag: the first leaves the finger down at its end, the second takes it off.
export interface DragPlan { pressAndMove: string; lift: string }

const motion = (action: 'DOWN' | 'MOVE' | 'UP', p: Point) => `input motionevent ${action} ${p.x} ${p.y}`

// One finger along a straight line, in several moves: a gesture claims the drag on one and follows
// the finger on the next.
export function planDrag(from: Point, to: Point, display: DisplaySize): DragPlan {
  requireOnScreen(from, display)
  requireOnScreen(to, display)
  const between = (a: number, b: number, i: number) => Math.round(a + ((b - a) * i) / MOVES)
  const moves = Array.from({ length: MOVES }, (_, i) => motion('MOVE', { x: between(from.x, to.x, i + 1), y: between(from.y, to.y, i + 1) }))
  return { pressAndMove: [motion('DOWN', from), ...moves].join(' && '), lift: motion('UP', to) }
}
