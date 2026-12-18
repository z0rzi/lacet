import { pipRow, sheetHeaderHeight } from '../sheetHeader'

// The head is 62 dp tall, as the elevation graph is, with 12 dp of the card under it.
const HEAD = 62

describe('the card header', () => {
  test('over a head, the pip row is laid out 20 dp and its 44 dp target reaches 24 dp down over it', () => {
    expect(pipRow(HEAD)).toEqual({ height: 20, slop: 24 })
  })
  test('a head sits between the pip row and a 12 dp gap, so it never rests on the card\'s bottom edge', () => {
    expect(sheetHeaderHeight(HEAD)).toBe(94)
  })
  test('a taller head rests the card higher by as much', () => {
    expect(sheetHeaderHeight(HEAD + 38)).toBe(132)
  })
  test('with no head, the pip row is laid out as tall as its 44 dp target and reaches over nothing', () => {
    expect(pipRow(null)).toEqual({ height: 44, slop: 0 })
    expect(sheetHeaderHeight(null)).toBe(44)
  })
})
