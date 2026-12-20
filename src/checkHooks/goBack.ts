import { saveFormName } from '../activities/defaultName'
import { createSerialQueue } from '../async/serialQueue'
import { activitiesRepository } from '../data/activities'
import { trailsRepository } from '../data/trails'
import { savedFieldValues } from '../fields/fields'
import { errorClass, logEvent } from '../log'
import { loadRecording, saveRecording, stopForSave } from '../recording/mapRecording'
import { pauseRecording } from '../recording/recordingController'
import { usePreferencesStore } from '../settings/preferencesStore'
import { markThrownAwayByOwner, openCopy, throwCopyAway, type ThrownAwayBy } from './checkCopies'
import { stopFakePosition } from './fakePosition'
import { messageOf } from './hook'
import { removeLeftoverMaps } from './offlineMaps'
import { publishSide } from './publishedSide'

// The live recording, if any, stopped and saved as the save form would with nothing entered.
async function saveLiveRecording(): Promise<number | null> {
  if (!(await activitiesRepository.getActiveSession())) return null
  await pauseRecording()
  await stopForSave()
  const recording = await loadRecording()
  if (!recording) return null
  const { sport, linkedTrailId, startedAt } = recording.session
  const trailName = linkedTrailId === null ? null : ((await trailsRepository.getTrail(linkedTrailId))?.name ?? null)
  const fields = savedFieldValues({}, usePreferencesStore.getState().featureSwitches)
  return saveRecording(recording, { name: saveFormName(null, sport, trailName, startedAt).trim(), sport, ...fields })
}

// Well under the time adb waits for a hook's reply.
const MAP_REMOVAL_BOUND_MS = 2_000

// Started while this runtime still knows the downloads under way, which a removal ends. One still
// running past the bound goes on, and the next launch finishes what the restart cuts short.
async function removeCopysMaps(): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const bound = new Promise<void>((resolve) => {
    timer = setTimeout(() => {
      logEvent('warn', 'hooks', 'offline maps removal not waited for', { boundMs: MAP_REMOVAL_BOUND_MS })
      resolve()
    }, MAP_REMOVAL_BOUND_MS)
  })
  await Promise.race([removeLeftoverMaps(), bound])
  clearTimeout(timer)
}

export interface WentBack {
  savedActivity: number | null
  // Why the live recording was not saved; its session and track then stay in the kept copy.
  notSaved: string | null
}

// Throws the check copy away, its offline maps with it, and leaves the phone on real GPS, whoever asks:
// the next launch opens the owner's data, and this runtime stays on the copy until the app restarts. It goes
// on when the copy's database cannot be read or written. With the copy thrown away already, by an agent or
// by a return whose restart did not come, it notes that the owner takes the phone back, if it is them, and
// stops the fake position. One at a time: their tap may come while an agent gives the phone back.
export const goBackToOwnersData = (by: ThrownAwayBy): Promise<WentBack> => inTurn(() => goBack(by))

const inTurn = createSerialQueue()

async function goBack(by: ThrownAwayBy): Promise<WentBack> {
  const went: WentBack = { savedActivity: null, notSaved: null }
  if (!openCopy()) {
    if (by === 'owner') markThrownAwayByOwner(Date.now())
    publishSide()
    stopFakePosition()
    return went
  }
  try {
    went.savedActivity = await saveLiveRecording()
  } catch (error) {
    went.notSaved = messageOf(error)
    logEvent('warn', 'hooks', 'the recording on the check copy was not saved', { errorClass: errorClass(error) })
  }
  throwCopyAway(Date.now(), by)
  publishSide()
  stopFakePosition()
  await removeCopysMaps()
  return went
}
