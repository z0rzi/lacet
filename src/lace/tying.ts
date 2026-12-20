import { bowPaths, type BowPose, type LoopPull } from './bow'
import { between, clamp, mix, smooth } from './easing'
import { stillLace, withChanges, type LaceFrame } from './frame'
import { lineLength, pointAlong, polyline } from './polyline'
import type { LaceGeometry } from './types'

// Lengths of time are in seconds, distances in the lace's units, angles in radians.
const LENGTH = 1.5
const WALK = 0.62
const FORM = 0.23
const HOLD = 0.2

// The bow starts while the dot still covers the last steps to the knot.
const LAST_STEPS = 11
const ARRIVAL = 115

const WALKER_RADIUS = 40
const HALO = 13
const TRAIL_STEP = 27
const TRAIL_WIDTH = 10
const TRAIL_OPACITY = 0.6
// The lace comes out from under the dot at no width, and has its own after these lengths.
const TIP_GROWS_OVER = 60
const TAIL_GROWS_OVER = 26

const PULL: LoopPull = { out: 0.16, open: 0.06, up: 0.34 }
const STRETCH: LoopPull = { out: 0.1, open: -0.05, up: 0.05 }
const SHORT_END_RAISED = 0.18
// The loops appear already pulled by this share, and are fully pulled a little after they are whole.
const PULL_AT_START = 0.35
const PULL_ENDS_AFTER = 0.04
// The stretch begins a little before the loops are whole, and raises the short end by its last quarter.
const STRETCH_STARTS_BEFORE = 0.06
const RAISED_BY_STRETCH = 0.25

interface Swing {
  frequency: number
  decay: number
}

const LEFT_SWING: Swing = { frequency: 2.5, decay: 5.4 }
const RIGHT_SWING: Swing = { frequency: 2.5 * 1.06, decay: 5.4 }
const SHORT_END_SWING: Swing = { frequency: 3.2, decay: 5.6 }

// What is left of a pull some time after it was let go: from 1, with no speed, a damped swing to 0.
function letGo(time: number, { frequency, decay }: Swing, settle: number): number {
  const turn = 2 * Math.PI * frequency
  const swing = Math.cos(turn * time) + (decay / turn) * Math.sin(turn * time)
  return Math.exp(-decay * time) * swing * (1 - smooth(between(time / settle, 0.5, 1)))
}

interface Moments {
  // The moments the bow starts, is whole, and is let go.
  start: number
  whole: number
  release: number
}

interface Tying extends Moments {
  length: number
  at: (seconds: number) => LaceFrame
}

// How far the walking dot is along its way: between an even walk and one slow at both ends.
function walked(now: number, wayLength: number): number {
  const k = between(now, 0, WALK)
  return wayLength * mix(k, smooth(k), 0.55)
}

function bowMoments(wayLength: number): Moments {
  let start = 0
  while (walked(start, wayLength) <= wayLength - LAST_STEPS) start += 0.001
  const whole = start + FORM
  return { start, whole, release: whole + HOLD }
}

// The bow pulled up and held, then let go.
function bowPose(now: number, { start, whole, release }: Moments): BowPose {
  const pull = smooth(between(now, start, whole + PULL_ENDS_AFTER))
  const stretch = smooth(between(now, whole - STRETCH_STARTS_BEFORE, release))
  const held = now <= release
  const left = (swing: Swing) => letGo(now - release, swing, LENGTH - release)
  const loop = (swing: Swing): LoopPull => {
    const share = (name: keyof LoopPull) =>
      held
        ? PULL[name] * mix(PULL_AT_START, 1, pull) + STRETCH[name] * stretch
        : (PULL[name] + STRETCH[name]) * left(swing)
    return { out: share('out'), open: share('open'), up: share('up') }
  }
  return {
    right: loop(RIGHT_SWING),
    left: loop(LEFT_SWING),
    shortEnd: SHORT_END_RAISED * (held ? mix(pull, stretch, RAISED_BY_STRETCH) : left(SHORT_END_SWING)),
  }
}

// How much of each stroke of the bow is drawn: the loops together, the short end a little later.
function bowShown(now: number, { start, whole }: Moments) {
  const formed = between(now, start, whole)
  const loops = mix(formed, smooth(formed), 0.5)
  const shortEnd = between(now, mix(start, whole, 0.25), whole)
  return { loops, shortEnd: between(shortEnd, 0, 0.65), shortTip: between(shortEnd, 0.6, 1) }
}

// The lace being tied, uncut: a dot walks a dotted trail with the lace behind it, the loops are pulled
// up, held, let go.
export function laceTying(geometry: LaceGeometry): Tying {
  const { paths, laceWidth, tipWidth, knotRadius } = geometry
  const still = stillLace(geometry)
  const tail = polyline(paths.tail).reverse()
  const tailTip = polyline(paths.tailTip).reverse()
  const way = [...tailTip, ...tail.slice(1)]
  const tailTipLength = lineLength(tailTip)
  const tailLength = lineLength(tail)
  const wayLength = tailTipLength + tailLength
  const trail = Array.from({ length: Math.floor(wayLength / TRAIL_STEP) }, (_, i) => pointAlong(way, TRAIL_STEP * (i + 1)))
    .map(([x, y]) => `M${x.toFixed(2)},${y.toFixed(2)} L${(x + 0.01).toFixed(2)},${y.toFixed(2)}`)
    .join(' ')
  const moments = bowMoments(wayLength)

  const at = (now: number): LaceFrame => {
    const distance = walked(now, wayLength)
    const arrived = distance >= wayLength - 0.01
    const near = smooth(between(distance, wayLength - ARRIVAL, wayLength))
    const [x, y] = arrived ? [0, 0] : pointAlong(way, distance)
    const radius = mix(WALKER_RADIUS, knotRadius, near)
    const tailDistance = distance - tailTipLength
    const bow = bowPaths(paths, bowPose(now, moments))
    const shown = bowShown(now, moments)
    const frame = withChanges(still, {
      tailTip: { from: 1 - clamp(distance / tailTipLength), width: tipWidth * smooth(clamp(distance / TIP_GROWS_OVER)) },
      tail: { from: arrived ? 0 : 1 - clamp(tailDistance / tailLength), width: laceWidth * smooth(clamp(tailDistance / TAIL_GROWS_OVER)) },
      rightLoop: { ...bow.rightLoop, to: shown.loops },
      leftLoop: { ...bow.leftLoop, to: shown.loops },
      shortEnd: { ...bow.shortEnd, to: shown.shortEnd },
      shortTip: { ...bow.shortTip, to: shown.shortTip },
    })
    return {
      ...frame,
      trail: { path: trail, width: arrived ? 0 : TRAIL_WIDTH * (1 - near), opacity: TRAIL_OPACITY },
      dot: { x, y, radius, halo: near < 1 ? radius + HALO * (1 - near) : 0 },
    }
  }
  return { length: LENGTH, ...moments, at }
}
