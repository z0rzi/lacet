import { pluggedIn } from '../../modules/check-hooks'
import { openedSide } from '../data/side/openedSide'
import { errorClass, logEvent } from '../log'
import { onAppOpened } from '../recording/appActivity'
import { useRecordingStore } from '../recording/recordingStore'
import { agentSessionRecord, liveSession } from './agentSession'
import { ownerTookBackAt } from './checkCopies'
import { agentSessionLive } from './hook'
import { freePhoneFromAgent, takePhoneBack } from './takePhoneBack'

const cores = { liveSession, agentSession: agentSessionRecord }

const logged = (message: string, error: unknown) => logEvent('warn', 'hooks', message, { errorClass: errorClass(error) })

// A battery that cannot be read counts as plugged in: the app stays on the copy, its tag shown.
function unplugged(): boolean {
  try {
    return pluggedIn() === false
  } catch (error) {
    logged('the battery was not read', error)
    return false
  }
}

// On a check copy, takes the app back to the owner's data once it is opened on an unplugged phone, the
// one a forgotten copy is found on, and plugged in too when a return begun before did not come to its
// end. The phone is the owner's from that moment. A recording started through the screen may be the
// owner's hike, so while one is live the app stays, and goes back once it has ended. Returns the stop.
export function goBackOnceOpenedUnplugged({ databaseOpened }: { databaseOpened: boolean }): () => void {
  if (openedSide.name !== 'copy') return () => {}
  let due = false
  // The session last looked at: the store changes with every point recorded.
  let judged: number | null | undefined

  const goBackIfFree = async () => {
    if (databaseOpened) {
      if (!useRecordingStore.getState().resumeSettled) return
      const live = liveSession()?.id ?? null
      if (live === judged) return
      judged = live
      if (live !== null && !(await agentSessionLive(cores))) return
    }
    due = false
    await takePhoneBack('unplugged')
  }
  const check = () => {
    if (due) goBackIfFree().catch((error: unknown) => logged('the app stays on the check copy', error))
  }

  const stopOpened = onAppOpened(() => {
    if (ownerTookBackAt() === null && !unplugged()) return
    freePhoneFromAgent()
    due = true
    judged = undefined
    check()
  })
  const stopRecording = useRecordingStore.subscribe(check)
  return () => {
    stopOpened()
    stopRecording()
  }
}
