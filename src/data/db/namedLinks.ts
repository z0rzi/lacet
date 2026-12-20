import { eq, inArray, sql } from 'drizzle-orm'
import { byLinks, LINKS_FIELDS, type LinksValues, type NamedLinksPairCode } from '../../fields/storedFields'
import { distinctNames, nameKey } from '../namedLinks/nameKey'
import { namedUses, namesByActivity } from '../namedLinks/mapping'
import type { NamedUses, RenameOutcome } from '../namedLinks/types'
import { db, type Database } from './client'
import { activities, activityCompanions, activityTags, companions, tags, type LinksTable, type NamesTable } from './schema'

// A names table and its join table to activities; the link operations below work on any pair.
interface NamedLinksPair {
  names: NamesTable
  links: LinksTable
}

export const NAMED_LINKS_PAIRS: Record<NamedLinksPairCode, NamedLinksPair> = {
  companions: { names: companions, links: activityCompanions },
  tags: { names: tags, links: activityTags },
}

// The transaction of the activity's own write, which the links' writes join.
type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

// Links the activity to each name, one per key: a name whose key has no row yet is stored as given,
// a name whose key has one is linked to it, its spelling kept.
function linkNames(tx: Transaction, { names, links }: NamedLinksPair, activityId: number, given: readonly string[]): void {
  const keyed = distinctNames(given).map((name) => ({ name, nameKey: nameKey(name) }))
  // Drizzle refuses an insert of no values.
  if (keyed.length === 0) return
  tx.insert(names).values(keyed).onConflictDoNothing().run()
  const ids = tx
    .select({ id: names.id })
    .from(names)
    .where(inArray(names.nameKey, keyed.map((entry) => entry.nameKey)))
    .all()
  tx.insert(links).values(ids.map(({ id }) => ({ activityId, nameId: id }))).onConflictDoNothing().run()
}

function unlinkActivity(tx: Transaction, { links }: NamedLinksPair, activityId: number): void {
  tx.delete(links).where(eq(links.activityId, activityId)).run()
}

// The names of every activity, or of one, each list sorted by key.
async function readNamesByActivity({ names, links }: NamedLinksPair, from: Database, activityId?: number): Promise<Map<number, string[]>> {
  const rows = await from
    .select({ activityId: links.activityId, name: names.name })
    .from(links)
    .innerJoin(names, eq(names.id, links.nameId))
    .where(activityId === undefined ? undefined : eq(links.activityId, activityId))
  return namesByActivity(rows)
}

// Each links field's names, stored in its pair inside the activity's own write.
export function linkEveryField(tx: Transaction, activityId: number, values: LinksValues): void {
  for (const field of LINKS_FIELDS) linkNames(tx, NAMED_LINKS_PAIRS[field.pair], activityId, values[field.code])
}

// Every links field's links of the activity, removed inside its delete; the names stay.
export function unlinkEveryField(tx: Transaction, activityId: number): void {
  for (const field of LINKS_FIELDS) unlinkActivity(tx, NAMED_LINKS_PAIRS[field.pair], activityId)
}

// Each links field's names of every activity, or of one, read in one query per field, then looked
// up by activity: an activity with no link has none. They are the opened side's, unless another
// database is given.
export async function readLinksByActivity(activityId?: number, from: Database = db): Promise<(id: number) => LinksValues> {
  const read = new Map<string, Map<number, string[]>>()
  for (const field of LINKS_FIELDS) read.set(field.code, await readNamesByActivity(NAMED_LINKS_PAIRS[field.pair], from, activityId))
  return (id) => byLinks((field) => read.get(field.code)?.get(id) ?? [])
}

// Every name with the starts of its activities, sorted by key.
export async function listNamedUses({ names, links }: NamedLinksPair): Promise<NamedUses[]> {
  const rows = await db
    .select({ id: names.id, name: names.name, startedAt: activities.startedAt })
    .from(names)
    .leftJoin(links, eq(links.nameId, names.id))
    .leftJoin(activities, eq(activities.id, links.activityId))
  return namedUses(rows)
}

// Decided inside the transaction from the new name's key, so a stale list cannot reach the unique
// index: a key no other name holds renames it, a case-only change keeping it the same name; a key
// another name holds writes nothing and answers that name.
export async function renameName({ names }: NamedLinksPair, id: number, given: string): Promise<RenameOutcome> {
  const name = given.trim()
  const key = nameKey(name)
  if (key.length === 0) throw new Error('a name cannot be blank')
  return db.transaction((tx) => {
    const holder = tx.select({ id: names.id }).from(names).where(eq(names.nameKey, key)).get()
    if (holder !== undefined && holder.id !== id) return { kind: 'taken', id: holder.id }
    tx.update(names).set({ name, nameKey: key }).where(eq(names.id, id)).run()
    return { kind: 'renamed' }
  })
}

// Every activity of `fromId` gets `intoId` once, then `fromId` goes; `intoId` keeps its spelling.
// Answers how many activities had `fromId`.
export async function mergeNames({ names, links }: NamedLinksPair, fromId: number, intoId: number): Promise<number> {
  if (fromId === intoId) throw new Error('a name cannot be merged into itself')
  return db.transaction((tx) => {
    if (tx.select({ id: names.id }).from(names).where(eq(names.id, intoId)).get() === undefined) {
      throw new Error('the name merged into does not exist')
    }
    tx.insert(links)
      .select(tx.select({ activityId: links.activityId, nameId: sql<number>`${intoId}`.as('into_id') }).from(links).where(eq(links.nameId, fromId)))
      .onConflictDoNothing()
      .run()
    const { changes } = tx.delete(links).where(eq(links.nameId, fromId)).run()
    tx.delete(names).where(eq(names.id, fromId)).run()
    return changes
  })
}

// The name goes with its links; its activities stay. Answers how many activities it was on.
export async function deleteName({ names, links }: NamedLinksPair, id: number): Promise<number> {
  return db.transaction((tx) => {
    const { changes } = tx.delete(links).where(eq(links.nameId, id)).run()
    tx.delete(names).where(eq(names.id, id)).run()
    return changes
  })
}
