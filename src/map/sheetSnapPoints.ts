import type { SheetRest } from './sheetRest'

// How high up the window the open card's top may reach; details beyond it scroll.
const OPEN_TOP_MAX_RATIO = 0.8

export interface SheetMeasure {
  // The state's resting position: the first snap point.
  rest: SheetRest
  // The head's full form as it lays out, uncropped, whatever it is with no head.
  headLayoutHeight: number
  // The state's details as they lay out, unclipped.
  detailsHeight: number
  windowHeight: number
}

// What the resting card crops of its head, uncovered as it opens. Less than a dp is the rounding of a
// head of its fixed height to the pixel grid, and a head that draws less than it, not laid out yet or
// failed, keeps its place: neither grows.
function headGrowth(headHeight: number | null, layoutHeight: number): number {
  const growth = headHeight === null ? 0 : layoutHeight - headHeight
  return growth < 1 ? 0 : growth
}

// Whether the resting card crops nothing of its head. Known only once the head is laid out: until then
// it may have more than its place holds.
export function headFits(headHeight: number, layoutHeight: number): boolean {
  return layoutHeight > 0 && headGrowth(headHeight, layoutHeight) === 0
}

// Open, the card is its pip row, its head's full form when it has one, the details from `detailsTop`
// down, and the pinned nav row. The nav card's open point only keeps the snap points one shape across
// states: nothing reaches it.
export function sheetSnapPoints({ rest, headLayoutHeight, detailsHeight, windowHeight }: SheetMeasure): {
  rest: number
  detailsTop: number
  open: number
} {
  const cap = windowHeight * OPEN_TOP_MAX_RATIO - rest.bottomInset
  const detailsTop = rest.height + headGrowth(rest.headHeight, headLayoutHeight)
  const fitted = Math.min(detailsTop + detailsHeight + rest.navRowHeight, cap)
  return { rest: rest.height, detailsTop, open: Math.max(fitted, rest.height + 1) }
}

// The snap points in force. The card takes up a new measurement as it comes, open or collapsed, save
// while it is dragged: gorhom answers new snap points with an animation the drag then overrides, and the
// card would be left where it is let go, its index naming a snap point it is not at.
export function appliedSnapPoints(
  applied: (string | number)[],
  measured: (string | number)[],
  dragged: boolean,
): (string | number)[] {
  'worklet'
  return dragged ? applied : measured
}
