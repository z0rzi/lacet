import type { FrameStroke, LaceFrame } from '../frame'
import { stillLace } from '../frame'
import { LACE } from '../geometry'
import { launchSequence, loadingSequence } from '../motion'
import { lineLength, pointAlong, polyline, type Point } from '../polyline'
import { laceStrokes } from '../strokes'
import { placed } from './support/placed'

const launch = launchSequence(LACE)
const loading = loadingSequence(LACE)
const SEQUENCES = [['the loading lace', loading], ['the launch animation', launch]] as const
const FRAME_RATE = 60

// Every 60th of a second of a sequence: the lace tied, the pause, one round of the stroll.
function moments({ at, length, pause, stroll }: typeof launch): { time: number; frame: LaceFrame }[] {
  const count = Math.ceil((length + pause + stroll) * FRAME_RATE)
  return Array.from({ length: count + 1 }, (_, i) => ({ time: i / FRAME_RATE, frame: at(i / FRAME_RATE) }))
}

function stroke({ under, over }: LaceFrame, name: FrameStroke['name']): FrameStroke {
  return [...under, ...over].find((s) => s.name === name)!
}

// The part of a stroke that shows, as points at most four units apart.
function shown({ path, from, to }: FrameStroke): Point[] {
  if (from === to) return []
  const line = polyline(path)
  const length = lineLength(line)
  const [first, last] = [from * length, to * length]
  const points = [pointAlong(line, first), pointAlong(line, last)]
  let walked = 0
  line.slice(1).forEach((end, i) => {
    const start = line[i]
    const step = distance(start, end)
    const count = Math.max(1, Math.ceil(step / 4))
    for (let n = 0; n <= count; n++) {
      const k = n / count
      const along = walked + step * k
      if (along >= first && along <= last) points.push([start[0] + (end[0] - start[0]) * k, start[1] + (end[1] - start[1]) * k])
    }
    walked += step
  })
  return points
}

const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
const controls = (path: string): number[] => (path.match(/-?[\d.]+/g) ?? []).map(Number)

function expectIcon(frame: LaceFrame) {
  for (const { name, path, width, ink } of laceStrokes(LACE)) {
    const drawn = stroke(frame, name)
    expect(drawn).toMatchObject({ from: 0, to: 1, width, ink })
    controls(path).forEach((value, i) => expect(controls(drawn.path)[i]).toBeCloseTo(value, 1))
  }
  expect(frame.trail.width).toBe(0)
  expect(frame.dot).toEqual({ x: 0, y: 0, radius: LACE.knotRadius, halo: 0 })
  for (const move of ['x', 'y', 'turn'] as const) expect(frame.stance[move]).toBeCloseTo(0, 3)
}

describe('the moments of each sequence', () => {
  test.each([
    ['the loading lace', 1.5, 1.041, loading],
    ['the launch animation', 1.108, 0.691, launch],
  ] as const)('%s lasts %d s and lets the loops go at %d s', (_, length, release, sequence) => {
    expect(sequence.length).toBeCloseTo(length, 3)
    expect(sequence.release).toBeCloseTo(release, 3)
  })

  test.each(SEQUENCES)('%s then pauses for 0.3 s and strolls by rounds of 1.8 s', (_, { at, length, pause, stroll }) => {
    expect([pause, stroll]).toEqual([0.3, 1.8])
    for (const time of [0, 0.1, 0.2, 0.299]) expect(at(length + time)).toEqual(stillLace(LACE))
    expect(at(length + 0.3 + 0.225).stance).not.toEqual(stillLace(LACE).stance)
  })
})

test.each(SEQUENCES)('%s opens on the dot at the far end of its trail, with nothing of the lace', (_, { at }) => {
  const { dot, trail, under, over } = at(0)
  expect([dot.x, dot.y]).toEqual(polyline(LACE.paths.tailTip).at(-1))
  expect(dot.halo).toBeGreaterThan(dot.radius)
  expect(trail.width).toBeGreaterThan(0)
  expect([...under, ...over].filter(({ from, to }) => from !== to)).toEqual([])
})

test.each(SEQUENCES)('%s ends on the icon, and comes to it without a jump', (_, { at, length }) => {
  expectIcon(at(length - 1e-6))
  expectIcon(at(length))
})

test.each(SEQUENCES)('what is drawn of the tail and the knot never moves in %s, its stroll aside', (_, sequence) => {
  const still = stillLace(LACE)
  let tailFrom = 1
  let arrived = false
  for (const { time, frame } of moments(sequence)) {
    const tail = stroke(frame, 'tail')
    expect(tail.path).toBe(LACE.paths.tail)
    expect(stroke(frame, 'tailTip').path).toBe(LACE.paths.tailTip)
    expect(tail.from).toBeLessThanOrEqual(tailFrom)
    tailFrom = tail.from
    arrived ||= tail.from === 0
    if (arrived) {
      expect(frame.under.filter(({ name }) => name !== 'shortTip')).toEqual(still.under.filter(({ name }) => name !== 'shortTip'))
      expect(frame.dot).toEqual(still.dot)
    }
    if (time < sequence.length) expect(frame.stance).toEqual(still.stance)
  }
  expect(arrived).toBe(true)
})

// On the still lace the gap is 41 units.
test.each(SEQUENCES)('the short end keeps clear of the bend below it through %s and the stroll', (_, sequence) => {
  const bend = shown(stroke(stillLace(LACE), 'tail')).filter(([x]) => x < 0)
  const gap = (frame: LaceFrame) =>
    Math.min(
      ...(['shortEnd', 'shortTip'] as const).flatMap((name) => {
        const part = stroke(frame, name)
        return shown(part).flatMap((p) => bend.map((q) => distance(p, q) - (part.width + LACE.laceWidth) / 2))
      }),
    )
  const gaps = moments(sequence).map(({ frame }) => gap(frame))
  expect(Math.min(...gaps)).toBeGreaterThan(20)
})

// Android shows the middle of a splash icon: a circle of two thirds of its canvas.
test.each(SEQUENCES)('nothing of %s or the stroll leaves the circle Android shows of a splash icon', (_, sequence) => {
  const middle: Point = [LACE.frame / 2, LACE.frame / 2]
  const reach = moments(sequence).map(({ frame }) => {
    const far = (point: Point, radius: number) => distance(placed(point, frame.stance), middle) + radius * LACE.scale
    return Math.max(
      far([frame.dot.x, frame.dot.y], frame.dot.radius),
      ...[...frame.under, ...frame.over].flatMap((s) => shown(s).map((point) => far(point, s.width / 2))),
      ...[...frame.trail.path.matchAll(/M(\S+),(\S+)/g)].map(([, x, y]) => far([Number(x), Number(y)], frame.trail.width / 2)),
    )
  })
  expect(Math.max(...reach)).toBeLessThan(LACE.frame / 3)
})

describe('the stroll', () => {
  const { at, length, pause, stroll } = launch
  const strolling = (time: number) => at(length + pause + time)

  test('starts and ends on the icon, and repeats', () => {
    expectIcon(strolling(0))
    expectIcon(strolling(stroll - 1e-6))
    const [once, later] = [strolling(0.5), strolling(0.5 + 4 * stroll)]
    expect(later.stance.x).toBeCloseTo(once.stance.x, 6)
    expect(stroke(later, 'leftLoop').path).toBe(stroke(once, 'leftLoop').path)
  })

  test('does not jump from one 60th of a second to the next', () => {
    for (let i = 0; i < 2 * stroll * FRAME_RATE; i++) {
      const [a, b] = [strolling(i / FRAME_RATE), strolling((i + 1) / FRAME_RATE)]
      const ends = [a, b].map((frame) => polyline(stroke(frame, 'shortTip').path).at(-1)!)
      expect(distance(ends[0], ends[1])).toBeLessThan(8)
      expect(Math.abs(a.stance.y - b.stance.y)).toBeLessThan(2)
    }
  })
})

// Read from the owner's pages, final-cut.html (3b and 4c) and idle-walk.html (6f): the dot's place, the
// ends of the loops and of the short end, the stance.
describe("the owner's own drawing", () => {
  const pages = { '3b': loading, '4c': launch }
  const loopEnd = (path: string) => controls(path).slice(6, 8)
  const expectNear = (found: number[], wanted: number[]) =>
    wanted.forEach((value, i) => expect(Math.abs(found[i] - value)).toBeLessThan(0.1))

  test.each([
    ['3b', 0.35, [-36.73, 259.7]],
    ['3b', 0.6, [19.26, 13.66]],
    ['4c', 0.07388, [15.12, 456.21]],
    ['4c', 0.25858, [130.6, 99.09]],
  ] as const)('%s at %d s has the dot at %p', (cut, time, dot) => {
    const { x, y } = pages[cut].at(time).dot
    expectNear([x, y], [...dot])
  })

  test.each([
    ['3b', 0.85, [185.16, -180.18], [-185.16, -180.18], [-201.91, 98.88]],
    ['3b', 1.1, [200.24, -157.04], [-199.61, -161.21], [-196.06, 110.03]],
    ['4c', 0.62797, [188.13, -198.57], [-188.13, -198.57], [-205.18, 91.92]],
    ['4c', 0.81267, [196.5, -74.8], [-198.09, -81.66], [-177.66, 137.78]],
  ] as const)('%s at %d s holds the bow as they do', (cut, time, right, left, short) => {
    const frame = pages[cut].at(time)
    expectNear(loopEnd(stroke(frame, 'rightLoop').path), [...right])
    expectNear(loopEnd(stroke(frame, 'leftLoop').path), [...left])
    expectNear(controls(stroke(frame, 'shortTip').path).slice(2), [...short])
  })

  test.each([
    [0.225, [4.7, -10.18, 1.253], [200.11, -91.39], [-200.97, -86.46], [-180.76, 133.68]],
    [0.45, [4.35, -9.43, 1.161], [200.52, -89.12], [-199.58, -94.17], [-194.48, 112.79]],
    [0.675, [0, 0, 0], [201.08, -85.74], [-201.82, -80.7], [-178.19, 137.09]],
    [1.125, [-4.7, -10.18, -1.253], [200.39, -89.89], [-200.34, -90.12], [-179.36, 135.55]],
  ])('the stroll at %d s stands as they do', (time, stance, right, left, short) => {
    const { at, length, pause } = loading
    const frame = at(length + pause + time)
    expectNear([frame.stance.x, frame.stance.y, frame.stance.turn], stance)
    expectNear(loopEnd(stroke(frame, 'rightLoop').path), right)
    expectNear(loopEnd(stroke(frame, 'leftLoop').path), left)
    expectNear(controls(stroke(frame, 'shortTip').path).slice(2), short)
  })
})
