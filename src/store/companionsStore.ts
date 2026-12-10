import { create } from 'zustand'
import { companionsRepository, type NamedUses, type RenameOutcome } from '../data/companions'
import { createLatestWins } from '../async/latestWins'
import { errorClass, logEvent } from '../log'
import { useActivitiesStore } from './activitiesStore'

interface CompanionsStore {
  companions: NamedUses[]
  // A load has read the list this session; a failed load leaves it as it was.
  loaded: boolean
  loadCompanions: () => Promise<void>
  renameCompanion: (id: number, name: string) => Promise<RenameOutcome>
  mergeCompanions: (fromId: number, intoId: number) => Promise<void>
  removeCompanion: (id: number) => Promise<void>
}

// A change's log detail: the companions' ids and the count of activities it touched.
type ChangeDetail = Record<string, number>

// Logs the change, by ids and counts, never a name. The activities show the companions' names:
// they are republished, which reloads the companions too.
async function logAndRepublish(message: string, detail: ChangeDetail): Promise<void> {
  logEvent('info', 'settings', message, detail)
  await useActivitiesStore.getState().republish()
}

// The companions follow the activities: every change to them (a save, an activity's or a trail's
// delete, a republish) moves the activities store's version, and the list reloads. The activities
// store never imports this one.
export const useCompanionsStore = create<CompanionsStore>((set, get) => {
  const latestLoad = createLatestWins()
  useActivitiesStore.subscribe((activities, previous) => {
    if (activities.version === previous.version) return
    get().loadCompanions().catch((error) => {
      logEvent('warn', 'settings', 'loading the companions failed', { errorClass: errorClass(error) })
    })
  })

  return {
    companions: [],
    loaded: false,
    loadCompanions: () =>
      latestLoad(() => companionsRepository.listCompanions(), (companions) => set({ companions, loaded: true })),
    renameCompanion: async (id, name) => {
      const outcome = await companionsRepository.renameCompanion(id, name)
      if (outcome.kind === 'renamed') await logAndRepublish('companion renamed', { id })
      return outcome
    },
    mergeCompanions: async (fromId, intoId) => {
      const activities = await companionsRepository.mergeCompanions(fromId, intoId)
      await logAndRepublish('companions merged', { fromId, intoId, activities })
    },
    removeCompanion: async (id) => {
      const activities = await companionsRepository.deleteCompanion(id)
      await logAndRepublish('companion deleted', { id, activities })
    },
  }
})
