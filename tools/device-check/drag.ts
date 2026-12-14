import { serial, shell, sleep } from './adb'
import { checkHold, planDrag } from './dragPlan'
import { holdDrag } from './holdDrag'
import { shot } from './look'
import { displaySize, readScreen, requireForeground } from './screen'
import type { Point } from './screenPoint'

const DRAG_TIMEOUT_MS = 30_000

// The screen is read once before the finger goes down, so a reader that has to start, or cannot,
// does so with no finger on the screen.
export async function drag(name: string, from: Point, to: Point, holdMs: number): Promise<string> {
  checkHold(holdMs)
  const id = await serial()
  await requireForeground()
  const plan = planDrag(from, to, await displaySize())
  await readScreen(id)
  const seen = await holdDrag(plan, holdMs, {
    requireFront: requireForeground,
    send: (script) => shell(script, DRAG_TIMEOUT_MS),
    sleep,
    shot: () => shot(name),
    report: console.error,
  })
  return `dragged ${from.x},${from.y} to ${to.x},${to.y}; held ${holdMs} ms, then until this was taken:\n${seen}`
}
