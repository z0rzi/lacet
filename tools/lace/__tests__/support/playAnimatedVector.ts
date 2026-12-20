import { XMLParser } from 'fast-xml-parser'
import type { Point } from '../../../../src/lace/polyline'

// Reads an Android animated vector and says what Android draws at a moment of it, by the rules of
// AnimatedVectorDrawable and hwui's VectorDrawable: a property starts from the first value of the animator
// that ends first, whatever the vector says, and each animator leaves its last value behind. Keyframes are not played as written:
// Android reads them at even steps, one per frame of the screen, and joins those by straight lines. A
// curve is played as written.

const FRAME_MS = 16

interface Element {
  tag: string
  attributes: Record<string, string>
  children: Element[]
}

type Matrix = [a: number, b: number, c: number, d: number, e: number, f: number]

export interface DrawnPath {
  name: string
  path: string
  color: string
  width: number
  alpha: number
  cap: string
  // The share of the path that shows.
  from: number
  to: number
  place: (point: Point) => Point
  // How much the place makes a length longer, between its two directions.
  scale: number
}

type RawNode = Record<string, unknown> & { ':@'?: Record<string, string> }

function elements(nodes: RawNode[]): Element[] {
  return nodes.flatMap((node) =>
    Object.keys(node)
      .filter((key) => key !== ':@' && key !== '#text' && !key.startsWith('?'))
      .map((tag) => ({ tag, attributes: node[':@'] ?? {}, children: elements(node[tag] as RawNode[]) })),
  )
}

const within = (element: Element, tag: string): Element[] =>
  element.children.flatMap((child) => [...(child.tag === tag ? [child] : []), ...within(child, tag)])

const number = (value: string | undefined, otherwise: number): number => (value === undefined ? otherwise : Number(value))
const lerp = (from: number, to: number, k: number): number => from * (1 - k) + to * k

function morph(from: string, to: string, k: number): string {
  const ends = [...to.matchAll(/-?[\d.]+/g)].map(([value]) => Number(value))
  const commands = (path: string) => path.replace(/-?[\d.]+/g, '#')
  if (commands(from) !== commands(to)) throw new Error(`"${from}" cannot be morphed into "${to}"`)
  let i = 0
  return from.replace(/-?[\d.]+/g, (value) => String(lerp(Number(value), ends[i++], k)))
}

interface Animation {
  property: string
  start: number
  lasts: number
  endless: boolean
  at: (fraction: number) => string
}

// How far along its values an animator is at a fraction of its time. Only curves made of straight lines
// are read: Android rounds any other.
function curve(animator: Element): (fraction: number) => number {
  const [path] = within(animator, 'pathInterpolator').map(({ attributes }) => attributes['android:pathData'])
  if (path === undefined) {
    if (animator.attributes['android:interpolator'] !== '@android:interpolator/linear') throw new Error('an animator has no curve')
    return (fraction) => fraction
  }
  if (!/^M0,0( L[\d.]+,-?[\d.]+)* L1,1$/.test(path)) throw new Error(`Android cannot read the curve "${path}"`)
  const points = path.split(' ').map((point) => point.slice(1).split(',').map(Number))
  if (points.some(([x], i) => i > 0 && x < points[i - 1][0])) throw new Error(`the curve "${path}" goes back in time`)
  return (fraction) => {
    if (fraction <= 0 || fraction >= 1) return fraction <= 0 ? 0 : 1
    const next = points.findIndex(([x]) => x > fraction)
    const [[x0, y0], [x1, y1]] = [points[next - 1], points[next]]
    return lerp(y0, y1, (fraction - x0) / (x1 - x0))
  }
}

function animations(animator: Element): Animation[] {
  const { attributes } = animator
  const along = curve(animator)
  const timing = {
    start: number(attributes['android:startOffset'], 0),
    lasts: Number(attributes['android:duration']),
    endless: attributes['android:repeatCount'] === 'infinite',
  }
  const held = within(animator, 'propertyValuesHolder').map(({ attributes: of, children }): Animation => {
    const keys = children.map((key) => ({ at: Number(key.attributes['android:fraction']), value: Number(key.attributes['android:value']) }))
    if (keys[0].at !== 0 || keys.at(-1)?.at !== 1) throw new Error('the keyframes do not cover the animator')
    const written = (fraction: number) => {
      const next = Math.max(1, keys.findIndex((key) => key.at >= fraction))
      const [a, b] = [keys[next - 1], keys[next]]
      return lerp(a.value, b.value, (fraction - a.at) / (b.at - a.at))
    }
    const steps = Math.max(2, Math.ceil(timing.lasts / FRAME_MS)) - 1
    const at = (fraction: number) => {
      const before = Math.min(steps - 1, Math.floor(fraction * steps))
      return String(lerp(written(before / steps), written((before + 1) / steps), fraction * steps - before))
    }
    return { ...timing, property: of['android:propertyName'], at }
  })
  if (held.length > 0) return held
  const [from, to] = [attributes['android:valueFrom'], attributes['android:valueTo']]
  const isPath = attributes['android:valueType'] === 'pathType'
  const at = (fraction: number) => (isPath ? morph(from, to, along(fraction)) : String(lerp(Number(from), Number(to), along(fraction))))
  return [{ ...timing, property: attributes['android:propertyName'], at }]
}

const end = ({ start, lasts, endless }: Animation) => (endless ? Infinity : start + lasts)

function valueAt(animation: Animation, ms: number): string {
  const since = ms - animation.start
  if (ms >= end(animation)) return animation.at(1)
  return animation.at((since % animation.lasts) / animation.lasts)
}

const times = ([a, b, c, d, e, f]: Matrix, [g, h, i, j, k, l]: Matrix): Matrix => [
  a * g + c * h, b * g + d * h, a * i + c * j, b * i + d * j, a * k + c * l + e, b * k + d * l + f,
]

function groupMatrix(of: Record<string, string>): Matrix {
  const value = (name: string, otherwise: number) => number(of[`android:${name}`], otherwise)
  const [pivotX, pivotY, turn] = [value('pivotX', 0), value('pivotY', 0), (value('rotation', 0) * Math.PI) / 180]
  const back: Matrix = [1, 0, 0, 1, -pivotX, -pivotY]
  const stretch: Matrix = [value('scaleX', 1), 0, 0, value('scaleY', 1), 0, 0]
  const rotate: Matrix = [Math.cos(turn), Math.sin(turn), -Math.sin(turn), Math.cos(turn), 0, 0]
  const move: Matrix = [1, 0, 0, 1, value('translateX', 0) + pivotX, value('translateY', 0) + pivotY]
  return times(move, times(rotate, times(stretch, back)))
}

// The share of a path that shows. An offset moves both ends, and past the path's end they start again.
function shown(of: Record<string, string>): { from: number; to: number } {
  const offset = number(of['android:trimPathOffset'], 0)
  const from = number(of['android:trimPathStart'], 0) + offset
  const to = number(of['android:trimPathEnd'], 1) + offset
  if (from < 0 || to < from || to > 1 || (to === 1 && offset !== 0)) throw new Error('the part of a path that shows is cut in two')
  return { from, to }
}

export function playAnimatedVector(xml: string): (ms: number) => DrawnPath[] {
  const parser = new XMLParser({ preserveOrder: true, ignoreAttributes: false, attributeNamePrefix: '' })
  const [root] = elements(parser.parse(xml) as RawNode[])
  const [vector] = root.tag === 'vector' ? [root] : within(root, 'vector')
  const targets = new Map(
    within(root, 'target').map((target) => [
      target.attributes['android:name'],
      within(target, 'objectAnimator').flatMap(animations).sort((a, b) => end(a) - end(b)),
    ]),
  )
  const names = new Set([...within(vector, 'group'), ...within(vector, 'path')].map(({ attributes }) => attributes['android:name']))
  for (const name of targets.keys()) if (!names.has(name)) throw new Error(`nothing is named ${name}`)

  return (ms) => {
    const now = (element: Element): Record<string, string> => {
      const all = targets.get(element.attributes['android:name']) ?? []
      const values = [
        ...[...all].reverse().map((a) => [`android:${a.property}`, a.at(0)]),
        ...all.filter(({ start }) => start <= ms).map((a) => [`android:${a.property}`, valueAt(a, ms)]),
      ]
      return { ...element.attributes, ...Object.fromEntries(values) }
    }
    const draw = (element: Element, matrix: Matrix): DrawnPath[] => {
      const of = now(element)
      if (element.tag === 'group') return element.children.flatMap((child) => draw(child, times(matrix, groupMatrix(of))))
      const [a, b, c, d, e, f] = matrix
      const filled = of['android:fillColor'] !== undefined
      return [
        {
          name: of['android:name'],
          path: of['android:pathData'],
          color: of[filled ? 'android:fillColor' : 'android:strokeColor'],
          width: number(of['android:strokeWidth'], 0),
          alpha: number(of['android:strokeAlpha'], 1),
          cap: of['android:strokeLineCap'],
          ...shown(of),
          place: ([x, y]) => [a * x + c * y + e, b * x + d * y + f],
          scale: Math.sqrt(Math.abs(a * d - b * c)),
        },
      ]
    }
    return vector.children.flatMap((child) => draw(child, [1, 0, 0, 1, 0, 0]))
  }
}
