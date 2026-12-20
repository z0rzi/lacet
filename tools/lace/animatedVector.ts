// Writes motion as the animators of an Android animated vector. A part of the vector is a group or a
// path with a name; its tracks are the numbers of it that change. All times are in milliseconds.

// How often a motion is read: the walking dot covers seven units of the lace in that time. Only the
// moments that straight lines between the others would miss are written.
const STEP = 2

// One number of a part. `lever` is how far the drawing moves, in its own units, when the number grows
// by one: it turns the tolerance on the drawing into one on the number.
export interface Track<Frame> {
  property: string
  lever: number
  value: (frame: Frame) => number
}

// A stretch of the motion, and what is drawn at each of the moments it was read at, its end included.
export interface Phase<Frame> {
  start: number
  lasts: number
  endless: boolean
  moments: number[]
  frames: Frame[]
}

export function readPhase<Frame>(at: (ms: number) => Frame, of: Pick<Phase<Frame>, 'start' | 'lasts' | 'endless'>): Phase<Frame> {
  const moments = [...Array.from({ length: Math.ceil(of.lasts / STEP) }, (_, i) => i * STEP), of.lasts]
  return { ...of, moments, frames: moments.map((ms) => at(of.start + ms)) }
}

export const rounded = (value: number): string => String(Number(value.toFixed(5)))

// The moments to keep so that straight lines between them stay within the tolerance at every other.
function keptBetween(first: number, last: number, moments: number[], values: number[], tolerance: number): number[] {
  let [farthest, at] = [tolerance, -1]
  for (let i = first + 1; i < last; i++) {
    const k = (moments[i] - moments[first]) / (moments[last] - moments[first])
    const off = Math.abs(values[i] - values[first] - (values[last] - values[first]) * k)
    if (off > farthest) [farthest, at] = [off, i]
  }
  if (at < 0) return []
  return [...keptBetween(first, at, moments, values, tolerance), at, ...keptBetween(at, last, moments, values, tolerance)]
}

// The moments a still number starts to move or comes to rest. They are always kept, or a stroke not yet
// drawn would already show the dot of its round cap.
function edgesOfStillness(values: number[]): number[] {
  return values.flatMap((value, i) => (i > 0 && i < values.length - 1 && (value === values[i - 1]) !== (value === values[i + 1]) ? [i] : []))
}

function keptMoments(moments: number[], values: number[], tolerance: number): number[] {
  const fixed = [0, ...edgesOfStillness(values), moments.length - 1]
  return fixed.flatMap((at, i) => (i === 0 ? [at] : [...keptBetween(fixed[i - 1], at, moments, values, tolerance), at]))
}

const LINEAR = '@android:interpolator/linear'

const timing = (start: number, lasts: number): string => `android:startOffset="${start}" android:duration="${lasts}"`

// Keyframes, for a phase that repeats. Android reads them at even steps, one per frame of the screen,
// which a slow motion bears.
function keyframes<Frame>({ property, lever, value }: Track<Frame>, { lasts, moments, frames }: Phase<Frame>, tolerance: number): string {
  const values = frames.map(value)
  const keys = keptMoments(moments, values, tolerance / lever).map(
    (i) => `<keyframe android:fraction="${rounded(moments[i] / lasts)}" android:value="${rounded(values[i])}"/>`,
  )
  return `  <propertyValuesHolder android:propertyName="${property}" android:valueType="floatType">${keys.join('')}</propertyValuesHolder>`
}

const gaps = (a: number[], b: number[]): number[] => a.map((value, n) => value - b[n])
const largest = (values: number[]): number => Math.max(...values.map(Math.abs))

// A stretch of a phase during which its numbers stay on one straight line, between the moments at its
// two ends, and how far along that line they are at each moment: from 0 to 1, past them where they swing.
interface Run {
  first: number
  last: number
  along: number[]
}

function runBetween(first: number, last: number, points: number[][], tolerance: number): Run | null {
  const way = gaps(points[last], points[first])
  const size = way.reduce((sum, value) => sum + value * value, 0)
  const done = points.slice(first, last + 1).map((point) => gaps(point, points[first]))
  // Ends much nearer each other than what lies between would leave too few decimals to the curve.
  if (size === 0 || largest(way) < Math.max(...done.map(largest)) / 2) return null
  const along = done.map((gap) => gap.reduce((sum, value, n) => sum + value * way[n], 0) / size)
  const strays = done.some((gap, i) => gap.some((value, n) => Math.abs(value - way[n] * along[i]) > tolerance))
  return strays ? null : { first, last, along }
}

// As few runs as it takes, without the moments the numbers are still before, between and after them.
function runs(points: number[][], tolerance: number): Run[] {
  const same = (a: number, b: number) => points[a].every((value, n) => value === points[b][n])
  const found: Run[] = []
  let [first, end] = [0, points.length - 1]
  while (end > 0 && same(end - 1, end)) end--
  while (first < end) {
    if (same(first, first + 1)) {
      first++
      continue
    }
    let last = end
    let run = runBetween(first, last, points, tolerance)
    while (run === null) run = runBetween(first, --last, points, tolerance)
    found.push(run)
    first = last
  }
  return found
}

// What one property goes through in a phase that plays once: its numbers at each moment, and the text
// Android reads them from.
interface Course {
  property: string
  type: string
  points: number[][]
  text: (moment: number) => string
}

// One animator per run, with the run's easing as a curve. Android plays a curve of straight lines as it is
// written, however fast the motion, and reads it at once where it would set up an animator per line.
// Nothing is written while the numbers are still, since a property keeps its last value.
function easedAnimators({ property, type, points, text }: Course, { start, moments }: Phase<unknown>, tolerance: number): string[] {
  return runs(points, tolerance).flatMap(({ first, last, along }) => {
    const [from, to] = [text(first), text(last)]
    if (from === to) return []
    const lasts = moments[last] - moments[first]
    const times = moments.slice(first, last + 1).map((moment) => moment - moments[first])
    const keys = keptMoments(times, along, tolerance / largest(gaps(points[last], points[first])))
    const open = `<objectAnimator android:propertyName="${property}" ${timing(start + moments[first], lasts)} android:valueType="${type}" android:valueFrom="${from}" android:valueTo="${to}"`
    if (keys.length === 2) return [`${open} android:interpolator="${LINEAR}"/>`]
    const curve = keys.map((i) => `${rounded(times[i] / lasts)},${rounded(along[i])}`).join(' L')
    return [`${open}><aapt:attr name="android:interpolator"><pathInterpolator android:pathData="M${curve}"/></aapt:attr></objectAnimator>`]
  })
}

// The animators of the tracks that move during a phase.
export function trackAnimators<Frame>(tracks: Track<Frame>[], phase: Phase<Frame>, tolerance: number): string[] {
  const { start, lasts, endless, frames } = phase
  const moving = tracks.filter(({ value }) => frames.some((frame) => value(frame) !== value(frames[0])))
  if (!endless) {
    return moving.flatMap(({ property, lever, value }) => {
      const values = frames.map(value)
      return easedAnimators({ property, type: 'floatType', points: values.map((v) => [v]), text: (i) => rounded(values[i]) }, phase, tolerance / lever)
    })
  }
  if (moving.length === 0) return []
  return [
    `<objectAnimator ${timing(start, lasts)} android:interpolator="${LINEAR}" android:repeatCount="infinite">`,
    ...moving.map((track) => keyframes(track, phase, tolerance)),
    '</objectAnimator>',
  ]
}

// A path that changes shape during a phase, as a chain of morphs: Android has no keyframes for a path,
// and cannot repeat a chain.
export function pathAnimators<Frame>(path: (frame: Frame) => string, phase: Phase<Frame>, tolerance: number): string[] {
  if (phase.endless) throw new Error('A chain of morphs cannot be repeated')
  const paths = phase.frames.map(path)
  const points = paths.map((p) => (p.match(/-?[\d.]+/g) ?? []).map(Number))
  return easedAnimators({ property: 'pathData', type: 'pathType', points, text: (i) => paths[i] }, phase, tolerance)
}

// Every animator of one part, side by side. Nothing for a part that does not move.
export function target(name: string, animators: string[]): string[] {
  if (animators.length === 0) return []
  return [
    `<target android:name="${name}">`,
    '  <aapt:attr name="android:animation"><set>',
    ...animators.map((line) => `    ${line}`),
    '  </set></aapt:attr>',
    '</target>',
  ]
}

// A part's name, and the numbers of its tracks at one moment, as the attributes the vector starts from.
export function partAttributes<Frame>(name: string, tracks: Track<Frame>[], frame: Frame): string {
  return [`android:name="${name}"`, ...tracks.map(({ property, value }) => `android:${property}="${rounded(value(frame))}"`)].join(' ')
}
