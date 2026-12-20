import { farEnd, moved, turned } from '../../src/lace/bow'
import { stillLace, type FrameStroke, type LaceFrame } from '../../src/lace/frame'
import type { LaceSequence } from '../../src/lace/motion'
import { lineLength, polyline } from '../../src/lace/polyline'
import type { LaceColors, LaceGeometry } from '../../src/lace/types'
import { partAttributes, pathAnimators, readPhase, rounded, target, trackAnimators, type Phase, type Track } from './animatedVector'
import { ANDROID_NAMESPACE, frameVector, inside, placed, strokeInk, VECTOR_HEADER } from './vectorDrawable'

// How far from the motion the file may be, in the lace's units: under half a pixel on the densest screen.
const TOLERANCE = 0.5

type LaceTrack = Track<LaceFrame>

const inDegrees = (radians: number): number => (radians * 180) / Math.PI
// The lever of a turn in degrees, for a drawing that reaches this far from what it turns about.
const turnLever = (reach: number): number => reach / inDegrees(1)

// A part of the vector: the lines that draw it, and those that animate it.
interface Part {
  drawing: string[]
  moving: string[]
}

interface Motion {
  still: LaceFrame
  tying: Phase<LaceFrame>
  stroll: Phase<LaceFrame>
}

// How one stroke of the still lace is drawn and animated.
type StrokePart = (stroke: FrameStroke, motion: Motion, colors: LaceColors) => Part

const pathElement = (attributes: string, path: string, color: string): string =>
  `<path ${attributes} android:pathData="${path}" ${strokeInk(color)}/>`

function trailPart({ tying }: Motion, color: string): Part {
  const tracks: LaceTrack[] = [
    { property: 'strokeWidth', lever: 1, value: ({ trail }) => trail.width },
    // Android draws a line of no width as a hairline, so the trail is hidden once it is gone.
    { property: 'strokeAlpha', lever: 10, value: ({ trail }) => (trail.width > 0 ? trail.opacity : 0) },
  ]
  const [first] = tying.frames
  return {
    drawing: [pathElement(partAttributes('trail', tracks, first), first.trail.path, color)],
    moving: target('trail', trackAnimators(tracks, tying, TOLERANCE)),
  }
}

const strokeIn = (frame: LaceFrame, name: FrameStroke['name']): FrameStroke => {
  const found = [...frame.under, ...frame.over].find((stroke) => stroke.name === name)
  if (!found) throw new Error(`The lace has no ${name}`)
  return found
}

const pathOf = (name: FrameStroke['name']) => (frame: LaceFrame): string => strokeIn(frame, name).path

function strokeTracks({ name, path }: FrameStroke): LaceTrack[] {
  const length = lineLength(polyline(path))
  return [
    { property: 'trimPathStart', lever: length, value: (frame) => strokeIn(frame, name).from },
    { property: 'trimPathEnd', lever: length, value: (frame) => strokeIn(frame, name).to },
    { property: 'strokeWidth', lever: 1, value: (frame) => strokeIn(frame, name).width },
  ]
}

// A stroke whose path stays as it is.
const strokePart: StrokePart = (stroke, { tying }, colors) => {
  const { name, path, ink } = stroke
  const tracks = strokeTracks(stroke)
  return {
    drawing: [pathElement(partAttributes(name, tracks, tying.frames[0]), path, colors[ink])],
    moving: target(name, trackAnimators(tracks, tying, TOLERANCE)),
  }
}

// The dot's way, from the knot: the tail, then its tip.
function wayOf(tail: string, tip: string): string {
  const [end, [start]] = [polyline(tail).at(-1), polyline(tip)]
  if (String(end) !== String(start)) throw new Error("The tail's tip does not start where the tail ends")
  return `${tail} ${tip.replace(/^M\S+ /, '')}`
}

// The length of the piece of the way that stands for a disc, in the lace's units: too short to be seen.
const PIECE = 0.05

// The walking dot or its halo: the round ends of a short piece of the dot's way, as wide as the disc. Its
// place is one number, its share of the way, and it follows the bends by itself.
function discPart(name: string, radius: (frame: LaceFrame) => number, { still, tying }: Motion, color: string): Part {
  const [tail, tip] = [strokeIn(still, 'tail').path, strokeIn(still, 'tailTip').path]
  const [tailLength, tipLength] = [tail, tip].map((path) => lineLength(polyline(path)))
  const length = tailLength + tipLength
  // The dot is where the lace it leaves behind starts to show.
  const place = (frame: LaceFrame) => (strokeIn(frame, 'tail').from * tailLength + strokeIn(frame, 'tailTip').from * tipLength) / length
  const tracks: LaceTrack[] = [
    // Short of the way's end by more than the piece: past it, the piece would show at the knot.
    { property: 'trimPathOffset', lever: length, value: (frame) => place(frame) * (1 - (2 * PIECE) / length) },
    { property: 'strokeWidth', lever: 1, value: (frame) => 2 * radius(frame) },
  ]
  const attributes = `${partAttributes(name, tracks, tying.frames[0])} android:trimPathEnd="${rounded(PIECE / length)}"`
  return {
    drawing: [pathElement(attributes, wayOf(tail, tip), color)],
    moving: target(name, trackAnimators(tracks, tying, TOLERANCE)),
  }
}

// How far the motion has turned a stroke about the knot, in radians.
function turnAboutTheKnot({ name, path }: FrameStroke): (frame: LaceFrame) => number {
  const [restX, restY] = farEnd(path)
  return (frame) => {
    const [x, y] = farEnd(pathOf(name)(frame))
    return Math.atan2(restX * y - restY * x, restX * x + restY * y)
  }
}

// The turn of a group that hangs from the knot and holds these strokes, from the angle it has at rest.
function turnTrack(held: FrameStroke[], turn: (frame: LaceFrame) => number, atRest: number): LaceTrack {
  const reach = Math.max(...held.flatMap(({ path }) => polyline(path)).map(([x, y]) => Math.hypot(x, y)))
  return { property: 'rotation', lever: turnLever(reach), value: (frame) => atRest + inDegrees(turn(frame)) }
}

// The short end and its tip: one piece, only ever turned about the knot. The tip is drawn with it, above
// strokes the motion lays over it but that it never touches.
const shortEndPart: StrokePart = (shortEnd, motion, colors) => {
  const { still, tying, stroll } = motion
  const held = [strokeIn(still, 'shortTip'), shortEnd]
  const tracks = [turnTrack(held, turnAboutTheKnot(shortEnd), 0)]
  const parts = held.map((stroke) => strokePart(stroke, motion, colors))
  const group = 'shortEndHangs'
  return {
    drawing: inside(`<group ${partAttributes(group, tracks, tying.frames[0])}>`, parts.flatMap(({ drawing }) => drawing), '</group>'),
    moving: [
      ...parts.flatMap(({ moving }) => moving),
      ...target(group, [tying, stroll].flatMap((phase) => trackAnimators(tracks, phase, TOLERANCE))),
    ],
  }
}

// A loop, in a group that turns it about the knot and, in the stroll, stretches it along its own axis: the
// way to its far end. It is pulled too far while it is tied for the group to stretch it, which would
// stretch the width of its stroke too. There its path changes instead, and comes back to rest before the
// stroll.
const loopPart: StrokePart = (stroke, { tying, stroll }, colors) => {
  const { name, path, ink } = stroke
  const [restX, restY] = farEnd(path)
  const restLength = Math.hypot(restX, restY)
  const axis = inDegrees(Math.atan2(restY, restX))
  const turn = turnAboutTheKnot(stroke)
  // Without its turn, a pull only moves the points of the path along straight lines.
  const pathWithoutTurn = (frame: LaceFrame): string => moved(pathOf(name)(frame), (point) => turned(point, -turn(frame)))
  const turns = [turnTrack([stroke], turn, axis)]
  const stretch: LaceTrack = { property: 'scaleX', lever: restLength, value: (frame) => Math.hypot(...farEnd(pathOf(name)(frame))) / restLength }
  const tracks = strokeTracks(stroke)
  const group = `${name}Hangs`
  const [first] = tying.frames
  return {
    drawing: inside(
      `<group ${partAttributes(group, turns, first)}><group android:rotation="${rounded(-axis)}">`,
      [pathElement(partAttributes(name, tracks, first), pathWithoutTurn(first), colors[ink])],
      '</group></group>',
    ),
    moving: [
      ...target(name, [...trackAnimators(tracks, tying, TOLERANCE), ...pathAnimators(pathWithoutTurn, tying, TOLERANCE)]),
      ...target(group, [...trackAnimators(turns, tying, TOLERANCE), ...trackAnimators([...turns, stretch], stroll, TOLERANCE)]),
    ],
  }
}

// The short tip has no part of its own: it is drawn with the short end.
const STROKE_PARTS: Record<FrameStroke['name'], StrokePart | null> = {
  rightLoop: loopPart,
  leftLoop: loopPart,
  shortEnd: shortEndPart,
  shortTip: null,
  tail: strokePart,
  tailTip: strokePart,
}

// The whole logo, which moves and turns around the foot of the lace in the stroll.
function shoePart(inner: string[], { still, stroll }: Motion, { frame: side, scale }: LaceGeometry): Part {
  const { footX, footY } = still.stance
  const tracks: LaceTrack[] = [
    { property: 'translateX', lever: 1 / scale, value: ({ stance }) => stance.x },
    { property: 'translateY', lever: 1 / scale, value: ({ stance }) => stance.y },
    { property: 'rotation', lever: turnLever(side / 2 / scale), value: ({ stance }) => stance.turn },
  ]
  return {
    drawing: inside(`<group ${partAttributes('shoe', tracks, still)} android:pivotX="${footX}" android:pivotY="${rounded(footY)}">`, inner, '</group>'),
    moving: target('shoe', trackAnimators(tracks, stroll, TOLERANCE)),
  }
}

function readMotion(geometry: LaceGeometry, { at, length, pause, stroll }: LaceSequence): Motion {
  // Whole milliseconds, rounded up so that the tying has ended on the still lace and the stroll starts
  // from it.
  const strolls = Math.ceil((length + pause) * 1000)
  return {
    still: stillLace(geometry),
    tying: readPhase((ms) => at(ms / 1000), { start: 0, lasts: Math.ceil(length * 1000), endless: false }),
    stroll: readPhase((ms) => at(length + pause + (ms - strolls) / 1000), { start: strolls, lasts: stroll * 1000, endless: true }),
  }
}

// A sequence of the motion as an Android animated vector: the lace tied, the pause, then the stroll
// without end.
export function animatedLace(geometry: LaceGeometry, colors: LaceColors, sequence: LaceSequence): string {
  const motion = readMotion(geometry, sequence)
  const strokes = (list: FrameStroke[]): Part[] =>
    list.flatMap((stroke) => {
      const part = STROKE_PARTS[stroke.name]
      return part ? [part(stroke, motion, colors)] : []
    })
  // From back to front.
  const parts = [
    trailPart(motion, colors.tips),
    ...strokes(motion.still.under),
    discPart('halo', ({ dot }) => dot.halo, motion, colors.background),
    ...strokes(motion.still.over),
    discPart('dot', ({ dot }) => dot.radius, motion, colors.lace),
  ]
  const shoe = shoePart(placed(geometry, parts.flatMap(({ drawing }) => drawing)), motion, geometry)
  const vector = frameVector(geometry, shoe.drawing)
  const body = [...inside('<aapt:attr name="android:drawable">', vector, '</aapt:attr>'), ...[shoe, ...parts].flatMap(({ moving }) => moving)]
  return [
    VECTOR_HEADER,
    ...inside(`<animated-vector ${ANDROID_NAMESPACE} xmlns:aapt="http://schemas.android.com/aapt">`, body, '</animated-vector>'),
    '',
  ].join('\n')
}
