import { readRepoText } from '../../../src/architecture/repoFiles'
import { polyline } from '../../../src/lace/polyline'
import { DRAWING_PATH } from '../madeFiles'
import { readDrawing } from '../readDrawing'

const drawing = readRepoText(DRAWING_PATH)

describe('reading the source drawing', () => {
  test('names each stroke for where it goes from the knot', () => {
    const { paths } = readDrawing(drawing)
    const ends = (path: string) => [polyline(path)[0], polyline(path).at(-1) ?? [NaN, NaN]]
    const reach = (path: string) => polyline(path).map(([x]) => x)
    expect(Math.max(...reach(paths.rightLoop))).toBeGreaterThan(150)
    expect(Math.min(...reach(paths.leftLoop))).toBeLessThan(-150)
    const [, [shortX, shortY]] = ends(paths.shortEnd)
    expect(shortX).toBeLessThan(-100)
    expect(shortY).toBeLessThan(100)
    const [, [, tailY]] = ends(paths.tail)
    expect(tailY).toBeGreaterThan(400)
    expect(ends(paths.shortTip)[0]).toEqual([shortX, shortY])
    expect(ends(paths.tailTip)[0][1]).toBe(tailY)
  })

  test('gives the widths, the knot and the colours', () => {
    const lace = readDrawing(drawing)
    expect([lace.laceWidth, lace.tipWidth, lace.knotRadius]).toEqual([52, 41.6, 33.8])
    expect(lace.colors).toEqual({ lace: '#E2572A', tips: '#2E3A2F', background: '#F7EEDB' })
  })

  test('places the knot in the frame', () => {
    const { frame, knotX, knotY, scale } = readDrawing(drawing)
    expect([frame, knotX, scale]).toEqual([1024, 512, 0.7836])
    expect(knotY).toBeCloseTo(400.04, 2)
  })

  test.each([
    ['a stroke is missing', (svg: string) => svg.replace('M0,0 Q-56,36 -120,80', '')],
    ['the loops are swapped', (svg: string) => svg.replace('M0,0 C40.0,-70.0', 'M0,0 C-40.0,-70.0')],
    ['a tip has left its end', (svg: string) => svg.replace('M-120,80 L', 'M-130,80 L')],
    ['the background is gone', (svg: string) => svg.replace(/<rect[^>]*>/, '')],
    ['the knot is no longer the colour of the lace', (svg: string) => svg.replace('r="33.8" fill="#E2572A"', 'r="33.8" fill="#000000"')],
  ])('refuses a drawing where %s', (_, change) => {
    const changed = change(drawing)
    expect(changed).not.toBe(drawing)
    expect(() => readDrawing(changed)).toThrow(/lace/i)
  })
})
