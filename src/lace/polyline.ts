import { mix } from './easing'

export type Point = [x: number, y: number]

const CURVE_STEPS = 48
// The longest step along an arc, in radians.
const ARC_STEP = Math.PI / 48

const ARGUMENTS: Record<string, number> = { M: 2, L: 2, Q: 4, C: 6, A: 7 }

const onSegment = (a: Point, b: Point, k: number): Point => [mix(a[0], b[0], k), mix(a[1], b[1], k)]

// A Bezier curve of any degree, by de Casteljau's construction.
function onCurve(controls: Point[], k: number): Point {
  let points = controls
  while (points.length > 1) points = points.slice(1).map((p, i) => onSegment(points[i], p, k))
  return points[0]
}

function curve(controls: Point[]): Point[] {
  return Array.from({ length: CURVE_STEPS }, (_, i) => onCurve(controls, (i + 1) / CURVE_STEPS))
}

// A circle's arc between two points, as SVG describes it.
function arc(from: Point, to: Point, radius: number, large: boolean, clockwise: boolean): Point[] {
  const dx = to[0] - from[0]
  const dy = to[1] - from[1]
  const chord = Math.hypot(dx, dy)
  const r = Math.max(radius, chord / 2)
  const away = (Math.sqrt(r * r - (chord / 2) ** 2) / chord) * (large === clockwise ? -1 : 1)
  const cx = (from[0] + to[0]) / 2 - dy * away
  const cy = (from[1] + to[1]) / 2 + dx * away
  const start = Math.atan2(from[1] - cy, from[0] - cx)
  let sweep = Math.atan2(to[1] - cy, to[0] - cx) - start
  if (clockwise && sweep < 0) sweep += 2 * Math.PI
  if (!clockwise && sweep > 0) sweep -= 2 * Math.PI
  const steps = Math.ceil(Math.abs(sweep) / ARC_STEP)
  return Array.from({ length: steps }, (_, i) => {
    const angle = start + (sweep * (i + 1)) / steps
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)]
  })
}

// One stroke's path data as a line of points. It reads what the lace is drawn with: absolute M, L,
// Q, C, and A on a circle.
export function polyline(path: string): Point[] {
  const points: Point[] = []
  for (const [, command, rest] of path.matchAll(/([A-Za-z])([^A-Za-z]*)/g)) {
    const numbers = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number)
    const here = points.at(-1)
    if (numbers.length !== ARGUMENTS[command] || (command === 'M') !== (here === undefined)) {
      throw new Error(`The lace's path cannot be read at "${command}${rest}"`)
    }
    const pairs = Array.from({ length: numbers.length >> 1 }, (_, i): Point => [numbers[2 * i], numbers[2 * i + 1]])
    if (here === undefined || command === 'L') points.push(pairs[0])
    else if (command !== 'A') points.push(...curve([here, ...pairs]))
    else {
      const [rx, ry, , large, clockwise, x, y] = numbers
      if (rx !== ry) throw new Error(`The lace's path holds an arc that is not a circle's: "${command}${rest}"`)
      points.push(...arc(here, [x, y], rx, large === 1, clockwise === 1))
    }
  }
  return points
}

export function lineLength(points: Point[]): number {
  return points.slice(1).reduce((length, [x, y], i) => length + Math.hypot(x - points[i][0], y - points[i][1]), 0)
}

// The point of a line at a distance from its start, or the end it would pass.
export function pointAlong(points: Point[], distance: number): Point {
  let left = Math.max(0, distance)
  for (let i = 1; i < points.length; i++) {
    const step = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])
    if (step > 0 && left <= step) return onSegment(points[i - 1], points[i], left / step)
    left -= step
  }
  return points[points.length - 1]
}
