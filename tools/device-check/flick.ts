import { shell } from './adb'
import { checkFlickMs, planFlick } from './flickPlan'
import { displaySize, requireForeground } from './screen'
import type { Point } from './screenPoint'

export async function flick(from: Point, to: Point, ms: number): Promise<string> {
  checkFlickMs(ms)
  await requireForeground()
  await shell(planFlick(from, to, ms, await displaySize()))
  return `flicked ${from.x},${from.y} to ${to.x},${to.y} in ${ms} ms`
}
