import { sqliteCompanionsRepository } from '../db/companionsRepository'
import { CompanionsRepository } from './repository'

export const companionsRepository: CompanionsRepository = sqliteCompanionsRepository

export type { NamedUses, RenameOutcome } from '../namedLinks/types'
export * from './repository'
