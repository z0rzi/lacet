import type { NamedLinksPairCode } from '../../fields/storedFields'
import type { NamesRepository } from '../namedLinks/repository'
import { deleteName, listNamedUses, mergeNames, NAMED_LINKS_PAIRS, renameName } from './namedLinks'

export function sqliteNamesRepository(code: NamedLinksPairCode): NamesRepository {
  const pair = NAMED_LINKS_PAIRS[code]
  return {
    list: () => listNamedUses(pair),
    rename: (id, name) => renameName(pair, id, name),
    merge: (fromId, intoId) => mergeNames(pair, fromId, intoId),
    remove: (id) => deleteName(pair, id),
  }
}
