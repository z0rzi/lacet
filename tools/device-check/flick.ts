import { checkFlickMs, planFlick } from './flickPlan'
import { displaySize, requireForeground } from './screen'
import type { Point } from './screenPoint'
import { sendOnCopy } from './sendOnCopy'

export async function flick(from: Point, to: Point, ms: number): Promise<string> {
  checkFlickMs(ms)
  await requireForeground()
  await sendOnCopy([planFlick(from, to, ms, await displaySize())])
  return `flicked ${from.x},${from.y} to ${to.x},${to.y} in ${ms} ms`
}
