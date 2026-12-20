import { screenAgrees, targetAgrees } from './settled'
import { centre, findByLabel, labelsOf, type Bounds, type UiNode } from './uiDump'

export type TapTarget = { kind: 'still'; bounds: Bounds } | { kind: 'missing' | 'refused'; reason: string }

// The button of the check copy's tag, drawn above every screen: a touch on it takes the app back to the
// owner's data, and the phone from the agent.
export const OWNERS_BUTTON = 'Back to my data'

function underOwnersButton(bounds: Bounds, nodes: UiNode[]): boolean {
  const { x, y } = centre(bounds)
  return nodes.some((node) => {
    const { left, top, right, bottom } = node.bounds
    return labelsOf(node).includes(OWNERS_BUTTON) && x >= left && x <= right && y >= top && y <= bottom
  })
}

// The judge of the reads before a tap: the target once two reads agree on its bounds, so a tap
// during an animation does not land beside it; refused where the touch would land on the owner's button;
// missing once the screen settled without it.
export function tapTarget(label: string, current: UiNode[], previous: UiNode[] | null): TapTarget | null {
  if (previous === null) return null
  const bounds = targetAgrees(label, previous, current)
  if (bounds && underOwnersButton(bounds, current)) {
    return { kind: 'refused', reason: `"${label}" not tapped: "${OWNERS_BUTTON}" is the owner's button, and the touch would land on it` }
  }
  if (bounds) return { kind: 'still', bounds }
  const match = findByLabel(current, label)
  if (match.node === null && screenAgrees(previous, current)) return { kind: 'missing', reason: `no "${label}" on screen; labels seen: ${match.seen.join(' | ')}` }
  return null
}

// Why a target that never stood still across two reads inside the cap is not tapped.
export function targetAtCap(label: string, capS: number, polled: { read: UiNode[] | null; last: string }): string {
  if (polled.read && findByLabel(polled.read, label).node) return `"${label}" still moving after ${capS} s: not tapped`
  return `no "${label}" on screen after ${capS} s; ${polled.last}`
}
