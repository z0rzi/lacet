import type { NAMES_STORES } from '../../namesStore'

// What tsc accepts and refuses of the record of the named-links pairs' stores. `tsc --noEmit` is the
// test: jest does not collect this folder.

type NamesStores = typeof NAMES_STORES

declare const stores: NamesStores

export const everyPairsStore: NamesStores = { companions: stores.companions, tags: stores.tags }

// @ts-expect-error a pair left without its store
export const pairLeftWithoutStore: NamesStores = { companions: stores.companions }

// @ts-expect-error a pair with no store
export const pairWithoutStore: NamesStores = {}
