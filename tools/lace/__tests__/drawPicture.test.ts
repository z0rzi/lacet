import { readRepoText } from '../../../src/architecture/repoFiles'
import { drawPicture, type Picture } from '../drawPicture'
import { DRAWING_PATH, laceImages } from '../madeFiles'
import { readDrawing } from '../readDrawing'

const lace = readDrawing(readRepoText(DRAWING_PATH))
const pictures = laceImages(lace.colors)

// Android shows at least the circle of 66 dp at the centre of an adaptive icon's 108 dp.
const SAFE_RADIUS = 33 / 108
const CREAM = [0xf7, 0xee, 0xdb, 255]
const ORANGE = [0xe2, 0x57, 0x2a, 255]
const GREEN = [0x2e, 0x3a, 0x2f, 255]
const CLEAR = [0, 0, 0, 0]

const SIZE = 512
const drawn = new Map<string, Buffer>()
const draw = (path: string): Buffer => {
  const pixels = drawn.get(path) ?? drawPicture(lace, { ...pictures[path], size: SIZE })
  drawn.set(path, pixels)
  return pixels
}
// A pixel of a picture, at a place given in the frame of the drawing (1024 across).
const at = (pixels: Buffer, x: number, y: number) => {
  const start = (Math.round((y * SIZE) / 1024) * SIZE + Math.round((x * SIZE) / 1024)) * 4
  return [...pixels.subarray(start, start + 4)]
}

const KNOT = [512, 400] as const
// The middle of each tip, from the owner's drawing.
const SHORT_TIP = [392, 481] as const
const TAIL_TIP = [629, 765] as const
const CORNER = [4, 4] as const

const ICON = 'assets/images/icon.png'
const FOREGROUND = 'assets/images/android-icon-foreground.png'
const BACKGROUND = 'assets/images/android-icon-background.png'
const MONOCHROME = 'assets/images/android-icon-monochrome.png'
const SPLASH = 'assets/images/splash-icon.png'
const SPLASH_DARK = 'assets/images/splash-icon-dark.png'

function drawnRadius(pixels: Buffer): number {
  let radius = 0
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (pixels[(y * SIZE + x) * 4 + 3] > 0) radius = Math.max(radius, Math.hypot(x + 0.5 - SIZE / 2, y + 0.5 - SIZE / 2))
    }
  }
  return radius / SIZE
}

describe('what the images show', () => {
  test.each([
    [ICON, CREAM, ORANGE, GREEN],
    [FOREGROUND, CLEAR, ORANGE, GREEN],
    [SPLASH, CLEAR, ORANGE, GREEN],
    [SPLASH_DARK, CLEAR, ORANGE, CREAM],
    [MONOCHROME, CLEAR, [255, 255, 255, 255], [255, 255, 255, 255]],
    [BACKGROUND, CREAM, CREAM, CREAM],
  ])('%s', (path, background, knot, tips) => {
    const pixels = draw(path)
    expect(at(pixels, ...CORNER)).toEqual(background)
    expect(at(pixels, ...KNOT)).toEqual(knot)
    expect(at(pixels, ...SHORT_TIP)).toEqual(tips)
    expect(at(pixels, ...TAIL_TIP)).toEqual(tips)
  })

  test.each([FOREGROUND, MONOCHROME])("%s keeps the whole lace inside Android's safe zone", (path) => {
    const radius = drawnRadius(draw(path))
    expect(radius).toBeGreaterThan(0.25)
    expect(radius).toBeLessThanOrEqual(SAFE_RADIUS)
  })

  test('an edge is smooth, not stepped', () => {
    const pixels = draw(FOREGROUND)
    const alphas = new Set(Array.from({ length: SIZE * SIZE }, (_, i) => pixels[i * 4 + 3]))
    expect(alphas.size).toBeGreaterThan(50)
  })

  test('a picture of another size is the same picture', () => {
    const small: Picture = { ...pictures[ICON], size: 48 }
    const pixels = drawPicture(lace, small)
    expect(pixels).toHaveLength(48 * 48 * 4)
    expect([...pixels.subarray(0, 4)]).toEqual(CREAM)
  })
})
