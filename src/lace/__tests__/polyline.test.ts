import { lineLength, pointAlong, polyline, type Point } from '../polyline'

const farthest = (points: Point[], from: Point) => Math.max(...points.map(([x, y]) => Math.hypot(x - from[0], y - from[1])))
const nearest = (points: Point[], to: Point) => Math.min(...points.map(([x, y]) => Math.hypot(x - to[0], y - to[1])))

describe('a path as a line of points', () => {
  test('a straight stroke is its two ends', () => {
    expect(polyline('M-120,80 L-186.4,125.7')).toEqual([[-120, 80], [-186.4, 125.7]])
  })

  test('a curve passes through its middle and ends on its end', () => {
    const quadratic = polyline('M0,0 Q10,20 20,0')
    expect(nearest(quadratic, [10, 10])).toBeCloseTo(0, 6)
    expect(quadratic.at(-1)).toEqual([20, 0])
    const cubic = polyline('M0,0 C0,40 40,40 40,0')
    expect(nearest(cubic, [20, 30])).toBeCloseTo(0, 6)
  })

  test('an arc bulges to the side its sweep says, and stays on its circle', () => {
    const right = polyline('M0,0 A10,10 0 0 1 0,20')
    expect(nearest(right, [10, 10])).toBeCloseTo(0, 6)
    expect(farthest(right, [0, 10])).toBeCloseTo(10, 6)
    const left = polyline('M0,0 A10,10 0 0 0 0,20')
    expect(nearest(left, [-10, 10])).toBeCloseTo(0, 6)
  })

  test('a large arc takes the long way round', () => {
    expect(nearest(polyline('M10,0 A10,10 0 1 1 0,-10'), [-10, 0])).toBeLessThan(0.5)
    expect(nearest(polyline('M10,0 A10,10 0 0 0 0,-10'), [7.071, -7.071])).toBeLessThan(0.5)
  })

  test.each(['M0,0 l10,10', 'M0,0 L10', 'L10,10', 'M0,0 A10,20 0 0 1 0,20'])('refuses %s', (path) => {
    expect(() => polyline(path)).toThrow(/lace's path/)
  })
})

describe('a length along a line', () => {
  const corner: Point[] = [[0, 0], [3, 4], [3, 14]]

  test('is the sum of its steps', () => expect(lineLength(corner)).toBe(15))

  test.each([
    [0, [0, 0]],
    [2.5, [1.5, 2]],
    [10, [3, 9]],
    [20, [3, 14]],
  ])('%d from its start is %p', (distance, point) => expect(pointAlong(corner, distance)).toEqual(point))
})
