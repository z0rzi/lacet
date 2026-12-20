import { polyline, type Point } from '../../src/lace/polyline'
import { laceStrokes } from '../../src/lace/strokes'
import type { LaceColors, LaceGeometry } from '../../src/lace/types'

// A square image of the drawing's whole frame. Without a background it is transparent around the
// lace; without inks it is the background alone.
export interface Picture {
  size: number
  background: string | null
  inks: Pick<LaceColors, 'lace' | 'tips'> | null
}

interface Stroke {
  points: Point[]
  radius: number
}

const channels = (hex: string): number[] => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16))

export function distanceToSegment(x: number, y: number, start: Point, end: Point): number {
  const dx = end[0] - start[0]
  const dy = end[1] - start[1]
  const length = dx * dx + dy * dy
  const k = length === 0 ? 0 : Math.max(0, Math.min(1, ((x - start[0]) * dx + (y - start[1]) * dy) / length))
  return Math.hypot(x - start[0] - k * dx, y - start[1] - k * dy)
}

// How much of each pixel the strokes cover, from 0 to 1. A round-capped, round-joined stroke is every
// point closer to its line than its radius, so a pixel's share follows from the distance of its centre.
function coverage(strokes: Stroke[], size: number): Float64Array {
  const covered = new Float64Array(size * size)
  for (const { points, radius } of strokes) {
    const reach = radius + 1
    points.forEach((end, i) => {
      const start = points[Math.max(0, i - 1)]
      const left = Math.max(0, Math.floor(Math.min(start[0], end[0]) - reach))
      const right = Math.min(size - 1, Math.ceil(Math.max(start[0], end[0]) + reach))
      const top = Math.max(0, Math.floor(Math.min(start[1], end[1]) - reach))
      const bottom = Math.min(size - 1, Math.ceil(Math.max(start[1], end[1]) + reach))
      for (let y = top; y <= bottom; y++) {
        for (let x = left; x <= right; x++) {
          const share = Math.min(1, radius + 0.5 - distanceToSegment(x + 0.5, y + 0.5, start, end))
          if (share > covered[y * size + x]) covered[y * size + x] = share
        }
      }
    })
  }
  return covered
}

// Lays a colour over the pixels, by its share of each.
function paint(pixels: Float64Array, color: string, share: (pixel: number) => number): void {
  const rgb = channels(color)
  for (let pixel = 0; pixel < pixels.length / 4; pixel++) {
    const over = share(pixel)
    if (over <= 0) continue
    const under = pixels[pixel * 4 + 3] * (1 - over)
    const alpha = over + under
    rgb.forEach((value, c) => {
      pixels[pixel * 4 + c] = (value * over + pixels[pixel * 4 + c] * under) / alpha
    })
    pixels[pixel * 4 + 3] = alpha
  }
}

// The image's pixels, four bytes each: red, green, blue, alpha.
export function drawPicture(geometry: LaceGeometry, { size, background, inks }: Picture): Buffer {
  const pixels = new Float64Array(size * size * 4)
  if (background !== null) paint(pixels, background, () => 1)
  if (inks !== null) {
    const { frame, knotX, knotY, scale, knotRadius } = geometry
    const unit = size / frame
    const place = ([x, y]: Point): Point => [(knotX + x * scale) * unit, (knotY + y * scale) * unit]
    const stroke = (points: Point[], radius: number): Stroke => ({ points: points.map(place), radius: radius * scale * unit })
    const strokes = laceStrokes(geometry)
    const knot = stroke([[0, 0]], knotRadius)
    for (const ink of ['tips', 'lace'] as const) {
      const own = strokes.filter((s) => s.ink === ink).map(({ path, width }) => stroke(polyline(path), width / 2))
      const covered = coverage(ink === 'lace' ? [...own, knot] : own, size)
      paint(pixels, inks[ink], (pixel) => covered[pixel])
    }
  }
  return Buffer.from(pixels.map((value, i) => Math.round(i % 4 === 3 ? value * 255 : value)))
}
