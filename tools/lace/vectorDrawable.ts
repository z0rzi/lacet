import { laceStrokes } from '../../src/lace/strokes'
import type { LaceColors, LaceGeometry } from '../../src/lace/types'

// What every Android vector of the lace writes the same way.

// Android's canvas for a splash icon. Whoever draws the lace elsewhere gives it a size of its own.
const CANVAS_DP = 288

export const VECTOR_HEADER = `<?xml version="1.0" encoding="utf-8"?>
<!-- Made from the lace's drawing by \`npm run lace\`. -->`

// What the root element of a file declares.
export const ANDROID_NAMESPACE = 'xmlns:android="http://schemas.android.com/apk/res/android"'

// A stroke's colour, with round caps and joins.
export const strokeInk = (color: string): string =>
  `android:strokeColor="${color}" android:strokeLineCap="round" android:strokeLineJoin="round"`

// A disc around 0,0, as two half circles.
const discPath = (radius: number): string =>
  `M-${radius},0 A${radius},${radius} 0 1 0 ${radius},0 A${radius},${radius} 0 1 0 -${radius},0`

// The finished lace in its own units, with the knot at 0,0.
export function stillParts(geometry: LaceGeometry, inks: Pick<LaceColors, 'lace' | 'tips'>): string[] {
  return [
    ...laceStrokes(geometry).map(
      ({ path, width, ink }) => `<path android:pathData="${path}" android:strokeWidth="${width}" ${strokeInk(inks[ink])}/>`,
    ),
    `<path android:pathData="${discPath(geometry.knotRadius)}" android:fillColor="${inks.lace}"/>`,
  ]
}

// An element around the lines of what it holds, one step further in.
export const inside = (open: string, lines: string[], close: string): string[] => [open, ...lines.map((line) => `  ${line}`), close]

// Places what is drawn in the lace's own units, with the knot at 0,0, in the drawing's frame.
export const placed = ({ knotX, knotY, scale }: LaceGeometry, lines: string[]): string[] =>
  inside(`<group android:translateX="${knotX}" android:translateY="${knotY}" android:scaleX="${scale}" android:scaleY="${scale}">`, lines, '</group>')

// The vector of the drawing's whole frame, with the attributes that its place in the file asks for.
export const frameVector = ({ frame: side }: LaceGeometry, lines: string[], ...attributes: string[]): string[] =>
  inside(
    `<${['vector', ...attributes].join(' ')} android:width="${CANVAS_DP}dp" android:height="${CANVAS_DP}dp" android:viewportWidth="${side}" android:viewportHeight="${side}">`,
    lines,
    '</vector>',
  )
