import type { StrokeChanges } from './frame'
import { polyline, type Point } from './polyline'
import type { LacePaths } from './types'

// How a loop is pulled from its rest: longer and fatter by a share of itself, and turned up about the
// knot by an angle in radians.
export interface LoopPull {
  out: number
  open: number
  up: number
}

export interface BowPose {
  right: LoopPull
  left: LoopPull
  // The angle the short end is raised by about the knot, in radians.
  shortEnd: number
}

const rounded = (value: number): string => String(Math.round(value * 100) / 100)

// A path of M, L, Q and C commands with each of its points moved. Its commands stay as they are, so
// that two poses of one stroke can be morphed into each other.
export function moved(path: string, move: (point: Point) => Point): string {
  if (/[^MLQC\d\s.,-]/.test(path)) throw new Error(`The lace's bow cannot be moved along "${path}"`)
  return path.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => move([Number(x), Number(y)]).map(rounded).join(','))
}

export const turned = ([x, y]: Point, angle: number): Point => [
  x * Math.cos(angle) - y * Math.sin(angle),
  x * Math.sin(angle) + y * Math.cos(angle),
]

// The far end of a stroke of the bow: where its first curve or line ends. A loop's second curve comes
// back from there.
export function farEnd(path: string): Point {
  const [first] = path.match(/^M[^A-Z]+[LQC][^A-Z]+/) ?? []
  const end = first && polyline(first).at(-1)
  if (!end) throw new Error(`The lace's bow cannot be read: "${path}"`)
  return end
}

function pulled(path: string, { out, open, up }: LoopPull): string {
  const [endX, endY] = farEnd(path)
  const side = Math.sign(endX)
  const axis = Math.atan2(endY, Math.abs(endX))
  return moved(path, ([x, y]) => {
    const [along, across] = turned([x * side, y], -axis)
    const [pulledX, pulledY] = turned([along * (1 + out), across * (1 + open)], axis - up)
    return [pulledX * side, pulledY]
  })
}

// What a pose of the bow changes of the lace: the loops, and the short end with its tip.
export function bowPaths({ rightLoop, leftLoop, shortEnd, shortTip }: LacePaths, pose: BowPose): StrokeChanges {
  return {
    rightLoop: { path: pulled(rightLoop, pose.right) },
    leftLoop: { path: pulled(leftLoop, pose.left) },
    shortEnd: { path: moved(shortEnd, (point) => turned(point, pose.shortEnd)) },
    shortTip: { path: moved(shortTip, (point) => turned(point, pose.shortEnd)) },
  }
}
