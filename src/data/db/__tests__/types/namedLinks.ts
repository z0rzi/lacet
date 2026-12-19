import type { NAMED_LINKS_PAIRS } from '../../namedLinks'
import type { activityCompanions, activityTags, companions, tags } from '../../schema'

// What tsc accepts and refuses of the record of the named-links pairs' tables. `tsc --noEmit` is the
// test: jest does not collect this folder.

type Pairs = typeof NAMED_LINKS_PAIRS

declare const names: typeof companions
declare const links: typeof activityCompanions
declare const tagNames: typeof tags
declare const tagLinks: typeof activityTags

export const everyPairsTables: Pairs = { companions: { names, links }, tags: { names: tagNames, links: tagLinks } }

// @ts-expect-error a pair left without its tables
export const pairLeftWithoutTables: Pairs = { companions: { names, links } }

// @ts-expect-error a pair with no tables
export const pairWithoutTables: Pairs = {}

// @ts-expect-error a pair with no join table
export const pairWithoutLinks: Pairs = { companions: { names }, tags: { names: tagNames, links: tagLinks } }
