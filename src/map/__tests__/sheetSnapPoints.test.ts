import { appliedSnapPoints, headFits, sheetSnapPoints } from '../sheetSnapPoints'
import { sheetRest } from '../sheetRest'

// Pip row 44 dp alone, 20 dp over a 62 dp head and its 12 dp gap; nav row 72 dp; a 48 dp button
// bar, taller than the 16 dp margin, so a 48 dp bottom inset.
const rest = (mode: 'free' | 'trail', headHeight: number | null, navRowHeight = 72) =>
  sheetRest({ mode, headHeight, navRowHeight, systemInset: 48 })
const base = { rest: rest('trail', null), headLayoutHeight: 0, detailsHeight: 200, windowHeight: 800 }

describe('sheetSnapPoints', () => {
  test('the first snap point is the resting card, collapsed', () => {
    expect(sheetSnapPoints(base).rest).toBe(44)
  })
  test('the first snap point is the resting card, the nav card', () => {
    expect(sheetSnapPoints({ ...base, rest: rest('free', null) }).rest).toBe(72)
  })
  test('open fits the pip row, the details and the nav row', () => {
    expect(sheetSnapPoints(base).open).toBe(316)
  })
  test('open fits the head too when it has one', () => {
    expect(sheetSnapPoints({ ...base, rest: rest('trail', 62) }).open).toBe(366)
  })
  test('with no details the open card is the pip row and the nav row', () => {
    expect(sheetSnapPoints({ ...base, detailsHeight: 0 }).open).toBe(116)
  })
  test("open is capped so the card's top sits at 80% of the window, its bottom inset counted", () => {
    const { open } = sheetSnapPoints({ ...base, detailsHeight: 2000 })
    expect(open).toBe(592)
    expect(open + base.rest.bottomInset).toBe(640)
  })
  test('open stays above the resting position on a window too short for its cap', () => {
    const points = sheetSnapPoints({ ...base, rest: rest('trail', null, 0), detailsHeight: 0, windowHeight: 60 })
    expect(points.open).toBeGreaterThan(points.rest)
  })
})

describe('a head that grows', () => {
  // Cropped to 49 dp at rest, laid out 100 dp tall.
  const grown = { ...base, rest: rest('trail', 49), headLayoutHeight: 100 }

  test('rests the card on its fixed height alone, however tall it lays out', () => {
    for (const headLayoutHeight of [0, 49, 100, 900]) {
      expect(sheetSnapPoints({ ...grown, headLayoutHeight }).rest).toBe(81)
    }
  })
  test('counts whole in the open card, the details starting a gap under it', () => {
    expect(sheetSnapPoints(grown)).toEqual({ rest: 81, detailsTop: 132, open: 404 })
  })
  test("stops the open card at 80% of the window, the details starting no higher", () => {
    expect(sheetSnapPoints({ ...grown, detailsHeight: 2000 })).toEqual({ rest: 81, detailsTop: 132, open: 592 })
  })
})

describe('a head that does not grow', () => {
  const still = { ...base, rest: rest('trail', 62) }

  test('starts the details where the resting card ends', () => {
    expect(sheetSnapPoints({ ...still, headLayoutHeight: 62 })).toEqual({ rest: 94, detailsTop: 94, open: 366 })
  })
  test('is one laid out less than a dp taller, which is the rounding to the pixel grid', () => {
    expect(sheetSnapPoints({ ...still, headLayoutHeight: 62.18 })).toEqual({ rest: 94, detailsTop: 94, open: 366 })
  })
  test('keeps its fixed height open when it draws less: not laid out yet, or one that threw', () => {
    expect(sheetSnapPoints({ ...still, headLayoutHeight: 0 })).toEqual({ rest: 94, detailsTop: 94, open: 366 })
  })
})

test('with no head, the details start under the pip row, whatever head was laid out before', () => {
  expect(sheetSnapPoints({ ...base, headLayoutHeight: 100 })).toEqual({ rest: 44, detailsTop: 44, open: 316 })
})

describe('headFits', () => {
  test('is a head laid out at its fixed height, the rounding to the pixel grid aside, or under it', () => {
    expect(headFits(62, 62)).toBe(true)
    expect(headFits(62, 62.18)).toBe(true)
    expect(headFits(62, 40)).toBe(true)
  })
  test('is not one that grows', () => {
    expect(headFits(49, 100)).toBe(false)
  })
  test('is not one that is not laid out yet', () => {
    expect(headFits(62, 0)).toBe(false)
  })
})

describe('appliedSnapPoints', () => {
  const applied = [94, 300]
  const grown = [94, 420]
  const shrunk = [94, 250]

  test('a card no finger holds takes the new measurement, open or collapsed, grown or shrunk', () => {
    expect(appliedSnapPoints(applied, grown, false)).toEqual(grown)
    expect(appliedSnapPoints(applied, shrunk, false)).toEqual(shrunk)
  })
  test('a dragged card keeps the snap points it was picked up with', () => {
    expect(appliedSnapPoints(applied, grown, true)).toEqual(applied)
  })
})
