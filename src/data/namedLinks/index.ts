import type { NamedLinksPairCode } from '../../fields/storedFields'
import { sqliteNamesRepository } from '../db/namesRepository'
import type { NamesRepository } from './repository'

export const namesRepository: (pair: NamedLinksPairCode) => NamesRepository = sqliteNamesRepository

export type { NamedUses, RenameOutcome } from './types'
export * from './repository'
