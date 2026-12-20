import { readRepoText } from '../../../src/architecture/repoFiles'
import { stillLace, type FrameStroke, type LaceFrame } from '../../../src/lace/frame'
import { LACE } from '../../../src/lace/geometry'
import { laceLooks } from '../../../src/lace/looks'
import { launchSequence, loadingSequence } from '../../../src/lace/motion'
import { lineLength, pointAlong, polyline, type Point } from '../../../src/lace/polyline'
import { laceStrokes } from '../../../src/lace/strokes'
import { placed } from '../../../src/lace/__tests__/support/placed'
import { getColors } from '../../../src/theme/colors'
import { distanceToSegment } from '../drawPicture'
import { playAnimatedVector, type DrawnPath } from './support/playAnimatedVector'

const looks = laceLooks(LACE.colors)
const launch = launchSequence(LACE)
const loading = loadingSequence(LACE)
const LOADING_LACE = 'modules/loading-lace/android/src/main/res/drawable/loading_lace'
const onApp = (mode: 'light' | 'dark') => ({ ...looks[mode], background: getColors(mode).background })

// Every 60th of a second of the lace being tied, the pause and two rounds of the stroll, in seconds.
const momentsOf = ({ length, pause, stroll }: typeof launch) =>
  Array.from({ length: Math.ceil((length + pause + 2 * stroll) * 60) }, (_, i) => i / 60)

// Points evenly spread over the part of a stroke that shows.
function spread(path: string, from: number, to: number): Point[] {
  const line = polyline(path)
  const length = lineLength(line)
  return Array.from({ length: 13 }, (_, i) => pointAlong(line, length * (from + ((to - from) * i) / 12)))
}

const strokeShows = ({ under, over }: LaceFrame, name: string): boolean =>
  [...under, ...over].some((stroke) => stroke.name === name && stroke.from !== stroke.to)

const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])

const named = (drawn: DrawnPath[], name: string): DrawnPath => {
  const found = drawn.find((path) => path.name === name)
  if (!found) throw new Error(`nothing is named ${name}`)
  return found
}

// How far a drawn stroke is from the motion's, in the frame's units (1024 to a canvas of 288 dp).
function strokeError(drawn: DrawnPath, { path, from, to, width }: FrameStroke, frame: LaceFrame): number {
  const wanted = spread(path, from, to).map((point) => placed(point, frame.stance))
  const found = spread(drawn.path, drawn.from, drawn.to).map(drawn.place)
  return Math.max(Math.abs(drawn.width * drawn.scale - width * LACE.scale), ...found.map((point, i) => distance(point, wanted[i])))
}

// A disc is drawn as a very short piece of a line, with round ends.
function discError({ path, from, to, width, scale, cap, place }: DrawnPath, x: number, y: number, radius: number, frame: LaceFrame): number {
  expect([cap, from < to]).toEqual(['round', true])
  const line = polyline(path)
  const length = lineLength(line)
  const center = placed([x, y], frame.stance)
  const off = [from, to].map((share) => distance(place(pointAlong(line, length * share)), center))
  return Math.max(...off) + Math.abs((width / 2) * scale - radius * LACE.scale)
}

function circleError(drawn: DrawnPath, x: number, y: number, radius: number, frame: LaceFrame): number {
  const center = placed([x, y], frame.stance)
  return Math.max(...polyline(drawn.path).map((point) => Math.abs(distance(drawn.place(point), center) - radius * LACE.scale)))
}

describe.each([
  ['the animated splash in light mode', 'assets/images/splash-lace.xml', launch, looks.light],
  ['the animated splash in dark mode', 'assets/images/splash-lace-dark.xml', launch, looks.dark],
  ['the loading lace in light mode', `${LOADING_LACE}.xml`, loading, onApp('light')],
  ['the loading lace in dark mode', `${LOADING_LACE}_dark.xml`, loading, onApp('dark')],
])('%s', (_, path, sequence, { lace, tips, background }) => {
  const play = playAnimatedVector(readRepoText(path))
  const moments = momentsOf(sequence)

  test('draws its sequence, the pause and the stroll as the motion gives them', () => {
    let worst = { error: 0, at: '' }
    const note = (error: number, name: string, time: number) => {
      if (error > worst.error) worst = { error, at: `${name} at ${time.toFixed(3)} s` }
    }
    for (const time of moments) {
      const frame = sequence.at(time)
      const drawn = play(time * 1000)
      for (const stroke of [...frame.under, ...frame.over]) {
        if (stroke.from !== stroke.to) note(strokeError(named(drawn, stroke.name), stroke, frame), stroke.name, time)
      }
      const { x, y, radius, halo } = frame.dot
      note(discError(named(drawn, 'dot'), x, y, radius, frame), 'dot', time)
      note(discError(named(drawn, 'halo'), x, y, halo, frame), 'halo', time)
      const trail = named(drawn, 'trail')
      if (frame.trail.width > 0) expect(trail.path).toBe(frame.trail.path)
      note(Math.abs(trail.width * trail.scale - frame.trail.width * LACE.scale), 'trail', time)
    }
    // About a pixel of the densest screen.
    expect(worst.error < 1 ? '' : `${worst.error} off, ${worst.at}`).toBe('')
  })

  test('draws nothing of a stroke that has not started, nor of the trail once the dot has arrived', () => {
    for (const time of moments) {
      const frame = sequence.at(time)
      const drawn = play(time * 1000)
      for (const { name, from, to } of [...frame.under, ...frame.over]) {
        // The file holds the motion every 2 ms, so a stroke may start that much early.
        if (from !== to || strokeShows(sequence.at(time + 0.002), name)) continue
        const stroke = named(drawn, name)
        expect([name, time, stroke.to - stroke.from]).toEqual([name, time, 0])
      }
      if (time > sequence.release) expect(named(drawn, 'trail').alpha).toBe(0)
    }
  })

  // Android reads every animator and keyframe as the app's process starts, so they cost the map time.
  test('stays light', () => {
    const xml = readRepoText(path)
    const count = (tag: string) => xml.split(`<${tag} `).length - 1
    expect(count('objectAnimator')).toBeLessThanOrEqual(40)
    expect(count('pathInterpolator')).toBeLessThanOrEqual(40)
    expect(count('keyframe')).toBeLessThanOrEqual(400)
  })

  test('lays them from back to front, in its own colours', () => {
    expect(play(0).map(({ name, color }) => [name, color])).toEqual([
      ['trail', tips],
      ['tailTip', tips],
      ['tail', lace],
      ['halo', background],
      ['rightLoop', lace],
      ['leftLoop', lace],
      ['shortTip', tips],
      ['shortEnd', lace],
      ['dot', lace],
    ])
  })
})

// The files draw the short tip with the short end, above strokes the motion lays over it.
test.each([
  ['launch animation', launch],
  ['loading lace', loading],
])('the short tip of the %s touches nothing but the short end, so its place in the order is not seen', (_, sequence) => {
  let closest = Infinity
  for (const time of momentsOf(sequence)) {
    const frame = sequence.at(time)
    if (!strokeShows(frame, 'shortTip')) continue
    const strokes = [...frame.under, ...frame.over]
    const tip = strokes.find(({ name }) => name === 'shortTip')
    if (!tip) throw new Error('the motion has no short tip')
    const others = strokes.filter(({ name }) => name !== 'shortTip' && name !== 'shortEnd')
    const { x, y, halo } = frame.dot
    for (const point of spread(tip.path, 0, 1)) {
      for (const { path, width } of others) {
        const line = polyline(path)
        const gap = Math.min(...line.slice(1).map((to, i) => distanceToSegment(point[0], point[1], line[i], to)))
        closest = Math.min(closest, gap - (width + tip.width) / 2)
      }
      closest = Math.min(closest, distance(point, [x, y]) - halo - tip.width / 2)
    }
  }
  expect(closest).toBeGreaterThan(0)
})

describe.each([
  ['light', `${LOADING_LACE}_still.xml`],
  ['dark', `${LOADING_LACE}_still_dark.xml`],
] as const)('the still loading lace in %s mode', (mode, path) => {
  // Android draws a vector without animators as one whose animators never start.
  const drawn = playAnimatedVector(readRepoText(path))(0)

  test('is the finished lace, in its own colours', () => {
    const { lace, tips } = looks[mode]
    const still = stillLace(LACE)
    const strokes = laceStrokes(LACE)
    strokes.forEach((stroke, i) => {
      expect(drawn[i]).toMatchObject({ path: stroke.path, color: stroke.ink === 'tips' ? tips : lace })
      expect(strokeError(drawn[i], { ...stroke, from: 0, to: 1 }, still)).toBeLessThan(0.1)
    })
    expect(drawn).toHaveLength(strokes.length + 1)
    expect(drawn[strokes.length].color).toBe(lace)
    expect(circleError(drawn[strokes.length], 0, 0, LACE.knotRadius, still)).toBeLessThan(0.1)
  })
})
