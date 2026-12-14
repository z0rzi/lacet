import { pipRow, sheetHeaderHeight } from '../sheetHeader'

// The graph is 62 dp tall, with 12 dp of the card under it.
const GRAPH = 62

describe('the card header', () => {
  test('over a graph, the pip row is laid out 20 dp and its 44 dp target reaches 24 dp down over the plot', () => {
    expect(pipRow(GRAPH)).toEqual({ height: 20, slop: 24 })
  })
  test('a graph sits between the pip row and a 12 dp gap, so it never rests on the card\'s bottom edge', () => {
    expect(sheetHeaderHeight(GRAPH)).toBe(94)
  })
  test('a taller graph rests the card higher by as much', () => {
    expect(sheetHeaderHeight(GRAPH + 38)).toBe(132)
  })
  test('with no graph, the pip row is laid out as tall as its 44 dp target and reaches over nothing', () => {
    expect(pipRow(null)).toEqual({ height: 44, slop: 0 })
    expect(sheetHeaderHeight(null)).toBe(44)
  })
})
