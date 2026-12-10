import type { NamedUses, RenameOutcome } from '../data/namedLinks/types'

// A name of a named-links pair, with how many activities it is on.
export interface ListedName {
  id: number
  name: string
  count: number
}

// The changes the page makes; each rejects when it fails, the names left as they were.
export interface NameChanges {
  // Another name holding the new one is answered, nothing written, and the page asks to merge.
  rename: (id: number, name: string) => Promise<RenameOutcome>
  merge: (fromId: number, intoId: number) => Promise<void>
  remove: (id: number) => Promise<void>
}

// Each name of a pair as the page lists it: its count is the number of its activities.
export function listedNames(uses: readonly NamedUses[]): ListedName[] {
  return uses.map(({ id, name, activityStarts }) => ({ id, name, count: activityStarts.length }))
}
