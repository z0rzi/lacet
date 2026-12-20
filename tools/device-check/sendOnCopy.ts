import { PhoneGone, shell, shellOnce } from './adb'
import { errorMessage } from './errorMessage'
import { onlyOnCopy, outcomeOnCopy } from './publishedSide'
import { thisPhone } from './thisPhone'

const SENDS = 5

// What any command is told now that the app left the copy; null when it is there after all, its side cut
// as it was read.
async function refusal(): Promise<string | null> {
  try {
    const look = await thisPhone.stillHeld()
    look.requireCopy()
    return null
  } catch (error) {
    if (error instanceof PhoneGone) throw error
    return errorMessage(error)
  }
}

// Runs the line on the phone until it is sent whole, again only when nothing of it stays. Refused with what
// any command is told.
async function untilSent(run: () => Promise<string>, undone: boolean): Promise<string> {
  for (let sends = 1; ; sends++) {
    const out = await run()
    const outcome = outcomeOnCopy(out)
    if (outcome === 'sent') return out
    const reason = await refusal()
    if (reason !== null) throw new Error(reason)
    if (sends === SENDS || (outcome === 'cut short' && !undone)) throw new Error('refused: the phone does not say that the app is on the check copy')
  }
}

// Sends the phone shell commands that only the check copy takes, in order, each while the app is there,
// which the phone itself tells as it takes it: the owner may take it back at any moment. Without `undo`,
// the parts sent before the app left stay.
export const sendOnCopy = (parts: string[], undo?: string) => untilSent(() => shell(onlyOnCopy(parts, undo)), undo !== undefined)

// Takes every finger off the screen; one that may still be down is said.
export async function liftFingers(lift: string): Promise<void> {
  try {
    await shell(lift)
  } catch (error) {
    console.error(`the finger may still be down: ${errorMessage(error)}`)
    throw error
  }
}

// Sends the motions of a gesture as `sendOnCopy` sends commands, but never a second time once one may have
// been sent. Whatever stops it on the way, `lift` takes the fingers off.
export async function gestureOnCopy(motions: string[], lift: string, timeoutMs: number): Promise<void> {
  const run = () =>
    shellOnce(onlyOnCopy(motions, lift), timeoutMs).catch(async (error: unknown) => {
      await liftFingers(lift).catch(() => undefined)
      throw error
    })
  await untilSent(run, false)
}
