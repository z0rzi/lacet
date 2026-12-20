import { addActivityFrom, missingFromOpenedSide, type MissingFromOpenedSide, type Recovered } from '../data/db/checkHooks/keptActivities'
import { errorClass, logEvent } from '../log'
import { useActivitiesStore } from '../store/activitiesStore'
import { deleteKeptCopy, keptCopies } from './checkCopies'
import { messageOf } from './hook'

const KEPT_FOR_MS = 7 * 24 * 60 * 60_000

// A check copy thrown away, named by when it was: what it holds that the owner's data does not, or why
// it cannot be read.
export type LeftOnCopy = ({ copy: number } & MissingFromOpenedSide) | { copy: number; unreadable: string }

// An activity of a kept copy: the copy, and the activity's id there.
export interface LeftActivity {
  copy: number
  id: number
}

const logged = (message: string, error: unknown) => logEvent('warn', 'hooks', message, { errorClass: errorClass(error) })

// When each kept copy was thrown away, the last one first. It opens none, so it answers at once however
// many are kept.
export const keptCopyTimes = (): number[] => keptCopies().map(({ thrownAwayAt }) => thrownAwayAt)

function folderOf(copy: number): string {
  const kept = keptCopies().find(({ thrownAwayAt }) => thrownAwayAt === copy)
  if (!kept) throw new Error('that check copy is no longer kept')
  return kept.path
}

export async function leftOnCopy(copy: number): Promise<LeftOnCopy> {
  try {
    return { copy, ...(await missingFromOpenedSide(folderOf(copy))) }
  } catch (error) {
    logged('a kept check copy was not read', error)
    return { copy, unreadable: messageOf(error) }
  }
}

// Adds it to the owner's data, once however often it is asked. An activity added is there whatever
// becomes of the reload that shows it.
export async function recoverActivity({ copy, id }: LeftActivity): Promise<Recovered> {
  const recovered = await addActivityFrom(folderOf(copy), id)
  if (recovered.added) {
    await useActivitiesStore.getState().republish().catch((error: unknown) => logged('the activity recovered is not shown yet', error))
  }
  return recovered
}

// Deletes, at a launch, the copies thrown away seven days ago or more. Never throws: one that stays is
// tried again at the next launch.
export function deleteOldCopies(): void {
  try {
    const old = keptCopies().filter(({ thrownAwayAt }) => Date.now() - thrownAwayAt >= KEPT_FOR_MS)
    for (const { thrownAwayAt } of old) {
      try {
        deleteKeptCopy(thrownAwayAt)
      } catch (error) {
        logged('an old check copy was not deleted', error)
      }
    }
  } catch (error) {
    logged('the old check copies were not looked for', error)
  }
}
