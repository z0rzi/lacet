import type { MapMode } from './mapMode'
import { MapTokens } from '../theme/tokens'
import { sheetHeaderHeight } from './sheetHeader'

// Where the map card rests in a state: the nav card when nothing is shown and idle, which neither
// collapses nor opens; otherwise the detail card collapsed on its pip row, with its head under it when
// it has one.
export type SheetRestKind = 'nav' | 'detail'

export interface SheetRest {
  kind: SheetRestKind
  // The card's own height: gorhom's first snap point, measured from the card's bottom edge.
  height: number
  // From the window's bottom to the card's bottom edge: the side margin, the system inset lying inside
  // it, or the system inset when taller.
  bottomInset: number
  // From the window's bottom to the resting card's top edge: the region the camera keeps clear.
  covered: number
  // The nav row: the nav card itself, and the open detail card's footer, pinned under the details.
  navRowHeight: number
  // The fixed height of the head the card holds, or null for none.
  headHeight: number | null
}

export function sheetRest({
  mode,
  headHeight,
  navRowHeight,
  systemInset,
}: {
  mode: MapMode
  // The fixed height of the head the state's card has, or null for none; the nav card never holds one.
  headHeight: number | null
  // The nav card is that row.
  navRowHeight: number
  // The system's bottom inset (gesture or button bar).
  systemInset: number
}): SheetRest {
  const bottomInset = Math.max(MapTokens.overlayPadding, systemInset)
  const nav = mode === 'free'
  const heldHead = nav ? null : headHeight
  const height = nav ? navRowHeight : sheetHeaderHeight(heldHead)
  return {
    kind: nav ? 'nav' : 'detail',
    height,
    bottomInset,
    covered: height + bottomInset,
    navRowHeight,
    headHeight: heldHead,
  }
}
