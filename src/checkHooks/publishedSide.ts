import { openedSide } from '../data/side/openedSide'
import type { DataSide } from '../data/side/sides'
import { errorClass, logEvent } from '../log'
import { currentRecordingPhase, useRecordingStore } from '../recording/recordingStore'
import { lastReturns, openCopy, ownerTookBackAt } from './checkCopies'
import { writeHookFile } from './hookFolder'

const FILE = 'side.json'

// What adb reads of the app without waking it. Times are the phone's clock, in milliseconds: the
// toolkit reads that clock beside the file to turn one into a duration.
interface PublishedSide {
  side: DataSide['name']
  // When the app went to this side; null on the owner's data with no kept copy to tell it.
  since: number | null
  // A recording is live on this side, paused included; null when the database did not open to tell it.
  recording: boolean | null
  // When the owner last took the phone back; null with no kept copy to tell it.
  ownerTookBackAt: number | null
}

// The copy is said only by a runtime that is on it, that the next launch finds again, and whose phone
// the owner has not taken back: otherwise it is the owner's data, so nothing is sent for the copy to what
// is the owner's.
function currentSide(): PublishedSide {
  const { resumeSettled } = useRecordingStore.getState()
  const recording = resumeSettled ? currentRecordingPhase() !== 'idle' : null
  const copy = openedSide.name === 'copy' ? openCopy() : null
  const { any, byOwner } = lastReturns()
  if (!copy) return { side: 'owner', since: any, recording: openedSide.name === 'owner' ? recording : false, ownerTookBackAt: byOwner }
  const tookBackAt = ownerTookBackAt()
  if (tookBackAt !== null) return { side: 'owner', since: tookBackAt, recording, ownerTookBackAt: tookBackAt }
  return { side: 'copy', since: copy.since, recording, ownerTookBackAt: byOwner }
}

// A failure never stops a change of side: the next launch writes the file again.
export function publishSide(): void {
  try {
    writeHookFile(FILE, JSON.stringify(currentSide()))
  } catch (error) {
    logEvent('warn', 'hooks', 'side not published', { errorClass: errorClass(error) })
  }
}

// Publishes the side at this launch, once it knows whether a recording is live, then each time one
// starts or ends; at once when the database did not open, as it then never knows. Returns the stop.
export function keepSidePublished({ databaseOpened }: { databaseOpened: boolean }): () => void {
  if (!databaseOpened) {
    publishSide()
    return () => {}
  }
  let published: boolean | null = null
  const update = () => {
    if (!useRecordingStore.getState().resumeSettled) return
    const recording = currentRecordingPhase() !== 'idle'
    if (recording === published) return
    published = recording
    publishSide()
  }
  update()
  return useRecordingStore.subscribe(update)
}
