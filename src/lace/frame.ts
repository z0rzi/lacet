import { polyline } from './polyline'
import { laceStrokes, type LaceStroke } from './strokes'
import type { LaceGeometry, LacePaths } from './types'

// A stroke and the part of it that shows, as two shares of its length from the knot. Nothing shows
// when they are equal: a round cap would leave a dot there.
export interface FrameStroke extends LaceStroke {
  from: number
  to: number
}

// The whole logo's offset from its place, in the frame's units, and its turn in degrees around the
// foot of the lace.
interface Stance {
  x: number
  y: number
  turn: number
  footX: number
  footY: number
}

// The lace's drawing at one moment, back to front: the trail, the strokes `under` the walking dot, the
// dot's halo in the colour of the background, the strokes `over` it, the dot. All but the stance is in
// the lace's own units, with the knot at 0,0.
export interface LaceFrame {
  stance: Stance
  trail: { path: string; width: number; opacity: number }
  under: FrameStroke[]
  over: FrameStroke[]
  dot: { x: number; y: number; radius: number; halo: number }
}

export type StrokeChanges = Partial<Record<keyof LacePaths, Partial<Pick<FrameStroke, 'path' | 'from' | 'to' | 'width'>>>>

const OVER_THE_DOT: (keyof LacePaths)[] = ['rightLoop', 'leftLoop', 'shortEnd']

function atRest({ knotX, knotY, scale, tipWidth, paths }: LaceGeometry): Stance {
  const lowest = Math.max(...polyline(paths.tailTip).map(([, y]) => y)) + tipWidth / 2
  return { x: 0, y: 0, turn: 0, footX: knotX, footY: knotY + lowest * scale }
}

// The finished lace: the icon's drawing.
export function stillLace(geometry: LaceGeometry): LaceFrame {
  const strokes = laceStrokes(geometry).map((stroke): FrameStroke => ({ ...stroke, from: 0, to: 1 }))
  return {
    stance: atRest(geometry),
    trail: { path: '', width: 0, opacity: 0 },
    under: strokes.filter(({ name }) => !OVER_THE_DOT.includes(name)),
    over: strokes.filter(({ name }) => OVER_THE_DOT.includes(name)),
    dot: { x: 0, y: 0, radius: geometry.knotRadius, halo: 0 },
  }
}

export function withChanges(frame: LaceFrame, changes: StrokeChanges): LaceFrame {
  const change = (stroke: FrameStroke): FrameStroke => ({ ...stroke, ...changes[stroke.name] })
  return { ...frame, under: frame.under.map(change), over: frame.over.map(change) }
}
