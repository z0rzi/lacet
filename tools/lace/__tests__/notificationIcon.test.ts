import { readRepoText } from '../../../src/architecture/repoFiles'
import { polyline } from '../../../src/lace/polyline'
import { DRAWING_PATH } from '../madeFiles'
import { notificationIcon } from '../notificationIcon'
import { readDrawing } from '../readDrawing'

const icon = notificationIcon(readDrawing(readRepoText(DRAWING_PATH)))
const values = (name: string) => [...icon.matchAll(new RegExp(`android:${name}="([^"]+)"`, 'g'))].map(([, value]) => value)

describe('the status bar icon', () => {
  test('is the six strokes and the knot in white, on nothing', () => {
    expect(values('strokeColor')).toEqual(Array.from({ length: 6 }, () => '#FFFFFFFF'))
    expect(values('fillColor')).toEqual(['#FFFFFFFF'])
    expect(values('pathData')).toHaveLength(7)
  })

  test('holds the whole lace, with the margin of a status bar icon', () => {
    const [side] = values('viewportHeight').map(Number)
    const [dx] = values('translateX').map(Number)
    const [dy] = values('translateY').map(Number)
    const widths = values('strokeWidth').map(Number)
    const edges = widths.flatMap((width, i) =>
      polyline(values('pathData')[i]).flatMap(([x, y]) => [x + dx - width / 2, x + dx + width / 2, y + dy - width / 2, y + dy + width / 2]),
    )
    const margin = side / 24
    expect(Math.min(...edges)).toBeCloseTo(margin, 1)
    expect(Math.max(...edges)).toBeCloseTo(side - margin, 1)
  })
})
