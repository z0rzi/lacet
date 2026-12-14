import type { RenameOutcome } from '../data/namedLinks/types'
import { errorClass, logEvent } from '../log'
import { useCompanionsStore } from './companionsStore'

// A companion's rename, merge and delete, as the store makes them. A failed one is logged, by its
// companions' ids and never a name, and reaches its caller.
async function logged<T>(change: () => Promise<T>, failure: string, ids: Record<string, number>): Promise<T> {
  try {
    return await change()
  } catch (error) {
    logEvent('error', 'error', failure, { ...ids, errorClass: errorClass(error) })
    throw error
  }
}

const store = () => useCompanionsStore.getState()

export const renameCompanion = (id: number, name: string): Promise<RenameOutcome> =>
  logged(() => store().renameCompanion(id, name), 'renaming the companion failed', { id })

export const mergeCompanions = (fromId: number, intoId: number): Promise<void> =>
  logged(() => store().mergeCompanions(fromId, intoId), 'merging the companions failed', { fromId, intoId })

// Its activities stay, without it.
export const deleteCompanion = (id: number): Promise<void> =>
  logged(() => store().removeCompanion(id), 'deleting the companion failed', { id })
