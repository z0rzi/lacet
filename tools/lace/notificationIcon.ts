import { polyline } from '../../src/lace/polyline'
import { laceStrokes } from '../../src/lace/strokes'
import type { LaceGeometry } from '../../src/lace/types'
import { stillParts, VECTOR_HEADER } from './vectorDrawable'

const ICON_DP = 24
// The lace is drawn 22 dp tall, which leaves the margin Android asks of a status bar icon.
const LACE_DP = 22
const WHITE = '#FFFFFFFF'

const rounded = (value: number): number => Number(value.toFixed(2))

// The whole lace, tips included, as an Android vector drawable: white on transparent, for Android to
// tint. Its units are the lace's own, so it holds the drawing's strokes as they are.
export function notificationIcon(geometry: LaceGeometry): string {
  const strokes = laceStrokes(geometry)
  const edges = strokes.flatMap(({ path, width }) => polyline(path).flatMap(([x, y]) => [[x - width / 2, y - width / 2], [x + width / 2, y + width / 2]]))
  const [left, right] = [Math.min(...edges.map(([x]) => x)), Math.max(...edges.map(([x]) => x))]
  const [top, bottom] = [Math.min(...edges.map(([, y]) => y)), Math.max(...edges.map(([, y]) => y))]
  const side = (Math.max(right - left, bottom - top) * ICON_DP) / LACE_DP
  const lines = stillParts(geometry, { lace: WHITE, tips: WHITE }).map((line) => `    ${line}`)
  return `${VECTOR_HEADER}
<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="${ICON_DP}dp" android:height="${ICON_DP}dp" android:viewportWidth="${rounded(side)}" android:viewportHeight="${rounded(side)}">
  <group android:translateX="${rounded(side / 2 - (left + right) / 2)}" android:translateY="${rounded(side / 2 - (top + bottom) / 2)}">
${lines.join('\n')}
  </group>
</vector>
`
}
