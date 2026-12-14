import type { DisplaySize } from './phoneState'

export interface Point { x: number; y: number }

export function requireOnScreen(at: Point, display: DisplaySize): void {
  if (at.x < 0 || at.y < 0 || at.x >= display.width || at.y >= display.height) {
    throw new Error(`${at.x},${at.y} is off the screen (${display.width}x${display.height})`)
  }
}
