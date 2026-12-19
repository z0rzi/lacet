import { LINKS_FIELD_OF_PAIR, type NamedLinksPairCode } from '../fields/storedFields'
import { errorClass, logEvent } from '../log'
import type { NameChanges } from '../namedChoices/nameChanges'
import { NAMES_STORES } from './namesStore'

// A change that fails is logged, by its names' ids and never a name, and reaches its caller.
async function logged<T>(change: () => Promise<T>, failure: string, ids: Record<string, number>): Promise<T> {
  try {
    return await change()
  } catch (error) {
    logEvent('error', 'error', failure, { ...ids, errorClass: errorClass(error) })
    throw error
  }
}

// A named-links pair's rename, merge and delete, as its store makes them, its log lines naming the
// pair's names as its field calls them. A delete keeps the name's activities, without it.
export function loggedNameChanges(pair: NamedLinksPairCode): NameChanges {
  const store = () => NAMES_STORES[pair].getState()
  const { one, several } = LINKS_FIELD_OF_PAIR[pair].noun
  return {
    rename: (id, name) => logged(() => store().rename(id, name), `renaming the ${one} failed`, { id }),
    merge: (fromId, intoId) => logged(() => store().merge(fromId, intoId), `merging the ${several} failed`, { fromId, intoId }),
    remove: (id) => logged(() => store().remove(id), `deleting the ${one} failed`, { id }),
  }
}
