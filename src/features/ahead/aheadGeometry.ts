export const AHEAD_ICON_SIZE = 18
// At the phone's normal font size.
export const AHEAD_TEXT_LINE = 20
export const AHEAD_LINE_GAP = 4

// An ahead line whose text does not wrap. The text follows the phone's font scale, its icon does not.
export function aheadLineHeight(fontScale: number): number {
  return Math.max(AHEAD_ICON_SIZE, AHEAD_TEXT_LINE * fontScale)
}

// The trail's end and the next climb, neither wrapped.
export function aheadLinesHeight(fontScale: number): number {
  return 2 * aheadLineHeight(fontScale) + AHEAD_LINE_GAP
}
