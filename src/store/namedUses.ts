import { useStore } from 'zustand'
import type { NamedUses } from '../data/namedLinks/types'
import type { NamedLinksPairCode } from '../fields/storedFields'
import { NAMES_STORES } from './namesStore'

// Where a names input finds its choices: its named-links pair's store, read as its names and their uses.
export function useNamedUses(pair: NamedLinksPairCode): readonly NamedUses[] {
  return useStore(NAMES_STORES[pair], (s) => s.names)
}
