import { activitiesRepository } from '../data/activities'
import { copyDatabaseInto } from '../data/db/client'
import { settingsOf, settingsStorage } from '../data/settings/settingsStorage'
import { errorClass, logEvent } from '../log'
import { useOfflineStore } from '../map/offline/offlineStore'
import type { OfflineController } from '../map/provider/types'
import { checkCopyIn, COPY_SETTING_KEYS, deleteUnfinishedCopy, markCopyOpen, openCopy, startCopy, throwCopyAway } from './checkCopies'
import { messageOf, RECORDING_LIVE } from './hook'
import { writeOwnersPacks } from './offlineMaps'

// Clearing what a failed copy left is tried whole; what stays is cleared by the next copy.
async function clearFailedCopy(): Promise<void> {
  const logged = (error: unknown) => logEvent('warn', 'hooks', 'a failed check copy was not cleared', { errorClass: errorClass(error) })
  try {
    deleteUnfinishedCopy()
  } catch (error) {
    logged(error)
  }
  await settingsOf(COPY_SETTING_KEYS).replaceAll([]).catch(logged)
}

async function listedPacks(offline: OfflineController): Promise<string[]> {
  try {
    return (await offline.listPacks()).map(({ id }) => id)
  } catch (error) {
    throw new Error(`the offline maps cannot be listed: ${messageOf(error)}`, { cause: error })
  }
}

// A download under way may not be listed yet.
const downloadingPacks = () => Object.entries(useOfflineStore.getState().progress).flatMap(([id, { failed }]) => (failed ? [] : [id]))

// Copies the whole database and every stored setting, lists the owner's offline maps beside them, then
// marks the copy for the next launch to open. This runtime stays on the owner's data until the app
// restarts.
export async function makeCheckCopy(offline: OfflineController): Promise<void> {
  try {
    // Open with this runtime on the owner's data: the restart on that copy did not come.
    if (openCopy()) throwCopyAway(Date.now(), 'agent')
    const folder = startCopy()
    const side = checkCopyIn(folder)
    copyDatabaseInto(`${folder}/${side.databaseName}`)
    await settingsOf(side).replaceAll(await settingsStorage.entries())
    const listed = await listedPacks(offline)
    // Read last, from the durable session: a restart on the copy would end the owner's recording.
    if (await activitiesRepository.getActiveSession()) throw new Error(RECORDING_LIVE)
    writeOwnersPacks(folder, [...listed, ...downloadingPacks()])
    markCopyOpen(Date.now())
  } catch (error) {
    await clearFailedCopy()
    throw error
  }
}
