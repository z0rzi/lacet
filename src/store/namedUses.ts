import type { NamedUses } from '../data/namedLinks/types'
import type { NamedLinksPairCode } from '../fields/storedFields'
import { useCompanionsStore } from './companionsStore'

const useCompanionUses = (): readonly NamedUses[] => useCompanionsStore((s) => s.companions)

// Where a names input finds its choices: each named-links pair's store, read as its names and their uses.
// Each entry is one store selector, so the hook looked up here calls the same hooks on every render.
const USES_BY_PAIR: Record<NamedLinksPairCode, () => readonly NamedUses[]> = {
  companions: useCompanionUses,
}

// The names a named-links pair knows, each with the starts of its activities.
export function useNamedUses(pair: NamedLinksPairCode): readonly NamedUses[] {
  return USES_BY_PAIR[pair]()
}
