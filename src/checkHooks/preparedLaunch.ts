import { keepReadinessHold, takeReadinessHold } from '../../modules/check-hooks'
import { errorClass, logEvent } from '../log'
import { prepareNextSplash } from '../splash'
import type { PreparedLaunch } from './hooks'

// Both wait for the next launch, which uses them up: Android keeps the splash, our native module the hold.
export async function prepareLaunch({ splash, holdMs }: PreparedLaunch): Promise<void> {
  await prepareNextSplash(splash)
  keepReadinessHold(holdMs)
}

// How long this launch's readiness is held back, in ms, used up by the read. It answers at once, so the
// launch knows it before the app is ready, and never throws: a launch is held only on purpose.
export function takePreparedHold(): number {
  try {
    return takeReadinessHold()
  } catch (error) {
    logEvent('warn', 'hooks', 'reading the prepared launch failed', { errorClass: errorClass(error) })
    return 0
  }
}
