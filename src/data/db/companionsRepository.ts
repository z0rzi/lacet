import { CompanionsRepository } from '../companions/repository'
import { deleteName, listNamedUses, mergeNames, NAMED_LINKS_PAIRS, renameName } from './namedLinks'

const pair = NAMED_LINKS_PAIRS.companions

export const sqliteCompanionsRepository: CompanionsRepository = {
  listCompanions: () => listNamedUses(pair),
  renameCompanion: (id, name) => renameName(pair, id, name),
  mergeCompanions: (fromId, intoId) => mergeNames(pair, fromId, intoId),
  deleteCompanion: (id) => deleteName(pair, id),
}
