import type { NamedUses, RenameOutcome } from '../namedLinks/types'

export interface CompanionsRepository {
  listCompanions(): Promise<NamedUses[]>
  // Another companion holding the new name is answered, nothing written: the caller asks to merge.
  renameCompanion(id: number, name: string): Promise<RenameOutcome>
  // Refused into itself. Answers how many activities had `fromId`.
  mergeCompanions(fromId: number, intoId: number): Promise<number>
  // The companion goes with its links; its activities stay. Answers how many it was on.
  deleteCompanion(id: number): Promise<number>
}
