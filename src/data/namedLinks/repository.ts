import type { NamedUses, RenameOutcome } from './types'

// The names of one named-links pair.
export interface NamesRepository {
  list(): Promise<NamedUses[]>
  // Another name of the pair holding the new one is answered, nothing written: the caller asks to merge.
  rename(id: number, name: string): Promise<RenameOutcome>
  // Refused into itself. Answers how many activities had `fromId`.
  merge(fromId: number, intoId: number): Promise<number>
  // The name goes with its links; its activities stay. Answers how many it was on.
  remove(id: number): Promise<number>
}
