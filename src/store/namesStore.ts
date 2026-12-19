import { create, type StoreApi, type UseBoundStore } from 'zustand'
import { namesRepository, type NamedUses, type RenameOutcome } from '../data/namedLinks'
import { createLatestWins } from '../async/latestWins'
import { LINKS_FIELD_OF_PAIR, type NamedLinksPairCode } from '../fields/storedFields'
import { errorClass, logEvent } from '../log'
import { useActivitiesStore } from './activitiesStore'

interface NamesStore {
  names: NamedUses[]
  // A load has read the list this session; a failed load leaves it as it was.
  loaded: boolean
  loadNames: () => Promise<void>
  rename: (id: number, name: string) => Promise<RenameOutcome>
  merge: (fromId: number, intoId: number) => Promise<void>
  remove: (id: number) => Promise<void>
}

type NamesStoreHook = UseBoundStore<StoreApi<NamesStore>>

// A change's log detail: the names' ids and the count of activities it touched.
type ChangeDetail = Record<string, number>

// Logs the change, by ids and counts, never a name. The activities show the names: they are
// republished, which reloads the names too.
async function logAndRepublish(message: string, detail: ChangeDetail): Promise<void> {
  logEvent('info', 'settings', message, detail)
  await useActivitiesStore.getState().republish()
}

// A named-links pair's names follow the activities: every change to them (a save, an activity's or a
// trail's delete, a republish) moves the activities store's version, and the list reloads. The
// activities store never imports this one. The log lines name the pair's names as its field calls them.
function createNamesStore(pair: NamedLinksPairCode): NamesStoreHook {
  const repository = namesRepository(pair)
  const { one, several } = LINKS_FIELD_OF_PAIR[pair].noun
  return create<NamesStore>((set, get) => {
    const latestLoad = createLatestWins()
    useActivitiesStore.subscribe((activities, previous) => {
      if (activities.version === previous.version) return
      get().loadNames().catch((error) => {
        logEvent('warn', 'settings', `loading the ${several} failed`, { errorClass: errorClass(error) })
      })
    })

    return {
      names: [],
      loaded: false,
      loadNames: () => latestLoad(() => repository.list(), (names) => set({ names, loaded: true })),
      rename: async (id, name) => {
        const outcome = await repository.rename(id, name)
        if (outcome.kind === 'renamed') await logAndRepublish(`${one} renamed`, { id })
        return outcome
      },
      merge: async (fromId, intoId) => {
        const activities = await repository.merge(fromId, intoId)
        await logAndRepublish(`${several} merged`, { fromId, intoId, activities })
      },
      remove: async (id) => {
        const activities = await repository.remove(id)
        await logAndRepublish(`${one} deleted`, { id, activities })
      },
    }
  })
}

// Each named-links pair's store, by the pair's code: a pair without its store does not compile.
export const NAMES_STORES: Record<NamedLinksPairCode, NamesStoreHook> = {
  companions: createNamesStore('companions'),
  tags: createNamesStore('tags'),
}
