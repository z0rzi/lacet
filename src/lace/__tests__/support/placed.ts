import type { LaceFrame } from '../../frame'
import { LACE } from '../../geometry'
import type { Point } from '../../polyline'

// Where a point of the lace is in the frame, once the whole logo has moved and turned.
export function placed([x, y]: Point, { footX, footY, turn, ...stance }: LaceFrame['stance']): Point {
  const angle = (turn * Math.PI) / 180
  const dx = LACE.knotX + x * LACE.scale - footX
  const dy = LACE.knotY + y * LACE.scale - footY
  return [
    footX + dx * Math.cos(angle) - dy * Math.sin(angle) + stance.x,
    footY + dx * Math.sin(angle) + dy * Math.cos(angle) + stance.y,
  ]
}
