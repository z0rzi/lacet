import { bowPaths, type BowPose } from './bow'
import { between, clamp, mix, smooth } from './easing'
import { stillLace, withChanges, type LaceFrame } from './frame'
import type { LaceGeometry } from './types'

// The shoe moves as one solid piece. The loops and the short end hang on springs that feel its
// acceleration, so they lag, fly up and bounce by themselves. One round is worked out from rest to
// rest, then only read.
export const STROLL_LENGTH = 1.8
const STEPS = [
  { at: 0.05, side: 1 },
  { at: 0.95, side: -1 },
]
const STEP_LASTS = 0.54
// The share of a step that goes up; it comes down faster towards its end.
const RISE = 0.46
const REST_OVER = 0.4

// A step's height and sway in the frame's units, and its tilt in degrees.
const LIFT = 13
const SWAY = 6
const TILT = 1.6

const RATE = 600
const SAMPLES = Math.round(STROLL_LENGTH * RATE)
// A soft sole spreads a landing over this many samples to each side.
const SOLE = 13

// The highest angle each part reaches, in radians, and the lowest it hangs to.
const SHORT_END_FLIES = 0.13
const SHORT_END_HANGS = 0.075
const LOOPS_FLY = 0.075
const LOOPS_HANG = 0.07
const LOOPS_SWAY = 0.025
// A loop gets longer as it flies up.
const LOOP_STRETCH = 0.25

interface Spring {
  frequency: number
  dampingRatio: number
}

const stride = (k: number): number => {
  if (k <= 0 || k >= 1) return 0
  return k < RISE ? smooth(k / RISE) : 1 - ((k - RISE) / (1 - RISE)) ** 2
}

const samples = (value: (i: number) => number): number[] => Array.from({ length: SAMPLES + 1 }, (_, i) => value(i))

function softened(values: number[]): number[] {
  const sums = [0]
  for (const value of values) sums.push(sums[sums.length - 1] + value)
  return samples((i) => (sums[Math.min(values.length, i + SOLE + 1)] - sums[Math.max(0, i - SOLE)]) / (2 * SOLE + 1))
}

const acceleration = (values: number[]): number[] =>
  samples((i) => ((values[i + 1] ?? 0) - 2 * values[i] + (values[i - 1] ?? 0)) * RATE * RATE)

// How far something hung on a spring is from its rest while its hook moves.
function hung(hook: number[], { frequency, dampingRatio }: Spring): number[] {
  const turn = 2 * Math.PI * frequency
  let offset = 0
  let speed = 0
  return acceleration(hook).map((push) => {
    speed += (-turn * turn * offset - 2 * dampingRatio * turn * speed - push) / RATE
    offset += speed / RATE
    return offset
  })
}

const scaledTo = (peak: number, values: number[], size: (value: number) => number = (value) => value): number[] => {
  const highest = values.reduce((top, value) => Math.max(top, size(value)), 0)
  return values.map((value) => (value * peak) / highest)
}

const hangingTo = (lowest: number, value: number): number => (value < 0 ? -lowest * Math.tanh(-value / lowest) : value)

export type Stroll = (seconds: number) => LaceFrame

// The waiting motion: one round of small slow steps on the spot, right then left.
export function laceStroll(geometry: LaceGeometry): Stroll {
  const still = stillLace(geometry)
  const steps = (weight: (side: number) => number) =>
    softened(softened(samples((i) => STEPS.reduce((sum, { at, side }) => sum + weight(side) * stride((i / RATE - at) / STEP_LASTS), 0))))
  const height = steps(() => 1)
  const sway = steps((side) => side)
  const shortEnd = scaledTo(SHORT_END_FLIES, hung(height, { frequency: 2.5, dampingRatio: 0.2 }))
  const left = scaledTo(LOOPS_FLY, hung(height, { frequency: 3, dampingRatio: 0.2 }))
  const right = scaledTo(LOOPS_FLY, hung(height, { frequency: 3.35, dampingRatio: 0.2 }))
  const sideways = scaledTo(LOOPS_SWAY, hung(sway, { frequency: 3, dampingRatio: 0.22 }), Math.abs)

  return (seconds) => {
    const place = clamp(seconds / STROLL_LENGTH) * SAMPLES
    const before = Math.min(SAMPLES - 1, Math.floor(place))
    const read = (value: (i: number) => number) => mix(value(before), value(before + 1), place - before)
    const calm = (i: number) => 1 - smooth(between(i / RATE, STROLL_LENGTH - REST_OVER, STROLL_LENGTH - 0.02))
    const loop = (up: number) => ({ out: LOOP_STRETCH * up, open: 0, up })
    const pose: BowPose = {
      shortEnd: read((i) => hangingTo(SHORT_END_HANGS, shortEnd[i]) * calm(i)),
      left: loop(read((i) => (hangingTo(LOOPS_HANG, left[i]) + sideways[i]) * calm(i))),
      right: loop(read((i) => (hangingTo(LOOPS_HANG, right[i]) - sideways[i]) * calm(i))),
    }
    const stance = {
      ...still.stance,
      x: SWAY * read((i) => sway[i]),
      y: -LIFT * read((i) => height[i]),
      turn: TILT * read((i) => sway[i]),
    }
    return { ...withChanges(still, bowPaths(geometry.paths, pose)), stance }
  }
}
