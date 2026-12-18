export const AHEAD_ICON_SIZE = 18
// At the phone's normal font size.
export const AHEAD_TEXT_LINE = 20

// An ahead line whose text does not wrap. The text follows the phone's font scale, its icon does not.
export function aheadLineHeight(fontScale: number): number {
  return Math.max(AHEAD_ICON_SIZE, AHEAD_TEXT_LINE * fontScale)
}
