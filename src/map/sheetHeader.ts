// The pip, and the inset above and below it.
export const PIP_HEIGHT = 4
export const PIP_INSET = 8
const PIP_COMPACT_HEIGHT = PIP_INSET + PIP_HEIGHT + PIP_INSET
const PIP_TOUCH_HEIGHT = 44
// The card under the head, so the head never rests on the card's bottom edge and the open card's
// details start as far below it as they are from each other.
const HEAD_BOTTOM_GAP = 12

// The pip row's laid-out height, and how far its touch target reaches below it. Over a head it is just
// room for the pip, its target reaching down over the head's top; with nothing under it but the
// details, it is laid out as tall as its target.
export function pipRow(headHeight: number | null): { height: number; slop: number } {
  return headHeight !== null
    ? { height: PIP_COMPACT_HEIGHT, slop: PIP_TOUCH_HEIGHT - PIP_COMPACT_HEIGHT }
    : { height: PIP_TOUCH_HEIGHT, slop: 0 }
}

// What the collapsed card shows: the pip row, and the head and its gap under it when there is one.
export function sheetHeaderHeight(headHeight: number | null): number {
  return pipRow(headHeight).height + (headHeight !== null ? headHeight + HEAD_BOTTOM_GAP : 0)
}
