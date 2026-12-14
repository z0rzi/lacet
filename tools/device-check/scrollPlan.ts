import { hasArea, type Bounds, type UiNode } from './uiDump'

// Down brings the rows below, up the rows above.
export type ScrollDirection = 'down' | 'up'

const SWIPE_MS = 600
// Enough travel, whatever the phone's density, for a list to take the touch as a drag and move.
const MIN_DRAG_PX = 100

const area = (b: Bounds) => (b.right - b.left) * (b.bottom - b.top)

export interface Swipe { x: number; from: number; to: number; ms: number }

// A drag, not a fling, over a third of the largest list on screen, inside it: what was on screen
// before keeps part of its place after, so a list read page by page misses no row. Null when
// nothing on screen scrolls. An open keyboard takes a drag across it as a swipe-typed word, so only
// the part of a list above it counts, and a part too short to drag is refused.
export function scrollSwipe(nodes: UiNode[], direction: ScrollDirection, keyboard: Bounds | null): Swipe | null {
  const lists = nodes.filter((n) => n.scrollable && hasArea(n.bounds)).map((n) => n.bounds)
  if (lists.length === 0) return null
  const inReach = keyboard === null ? lists : lists.map((b) => ({ ...b, bottom: Math.min(b.bottom, keyboard.top) }))
  const { left, top, right, bottom } = inReach.reduce((a, b) => (area(b) > area(a) ? b : a))
  const height = bottom - top
  const x = Math.round((left + right) / 2)
  const [low, high] = [top + Math.round(height * 0.7), top + Math.round(height * 0.35)]
  if (keyboard !== null && low - high < MIN_DRAG_PX) throw new Error('the keyboard leaves no room to scroll above it: close it with `back` first')
  const [from, to] = direction === 'down' ? [low, high] : [high, low]
  return { x, from, to, ms: SWIPE_MS }
}
