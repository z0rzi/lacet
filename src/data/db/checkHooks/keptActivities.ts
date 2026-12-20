import { and, asc, eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/expo-sqlite'
import { migrate } from 'drizzle-orm/expo-sqlite/migrator'
import { deserializeDatabaseSync, openDatabaseSync } from 'expo-sqlite'
import { ownersData } from '../../side/sides'
import { db, type Database } from '../client'
import migrations from '../migrations/migrations'
import { linkEveryField, readLinksByActivity } from '../namedLinks'
import * as schema from '../schema'

const { activities, recordingSessions, trails } = schema

// An activity of a kept copy, by its id there.
interface KeptActivity {
  id: number
  name: string
  distanceMeters: number
}

// What a kept copy holds that the opened side does not.
export interface MissingFromOpenedSide {
  // The oldest first.
  activities: KeptActivity[]
  // A recording that could not be saved as the copy was thrown away: its points are there, with no activity.
  unsavedRecording: boolean
}

// The activity in the opened side's data, added now or there before.
export interface Recovered {
  id: number
  name: string
  added: boolean
}

// The migrator goes by the time of the last migration alone, and would run this build's on top of ones
// it does not know.
function requireKnownSchema(kept: Database): void {
  // Every row is read: a statement left half-read keeps a migration from dropping a table.
  const [last] = kept.values<[number]>(sql`SELECT created_at FROM __drizzle_migrations ORDER BY created_at DESC LIMIT 1`)
  if (!migrations.journal.entries.some(({ when }) => when === Number(last?.[0]))) {
    throw new Error('made by a newer build, or by one of another branch: it is read by such a build alone')
  }
}

// The whole database of the kept copy in this folder.
function bytesOf(folder: string): Uint8Array {
  const file = openDatabaseSync(ownersData.databaseName, { useNewConnection: true }, folder)
  try {
    return file.serializeSync()
  } finally {
    file.closeSync()
  }
}

// Reads a kept copy in memory, brought up to date there when an older build made it: its file stays
// readable by the build that made it, and nothing done here reaches the side the app is on.
async function reading<T>(folder: string, read: (kept: Database) => Promise<T>): Promise<T> {
  const client = deserializeDatabaseSync(bytesOf(folder))
  try {
    const kept = drizzle(client, { schema })
    requireKnownSchema(kept)
    await migrate(kept, migrations)
    return await read(kept)
  } finally {
    client.closeSync()
  }
}

const times = { startedAt: activities.startedAt, endedAt: activities.endedAt }
const timesKey = ({ startedAt, endedAt }: { startedAt: number; endedAt: number }) => `${startedAt}-${endedAt}`

// The activities of a kept copy that the opened side has none of with the same start and end, and
// whether a recording is left there unsaved.
export async function missingFromOpenedSide(folder: string): Promise<MissingFromOpenedSide> {
  const held = new Set((await db.select(times).from(activities)).map(timesKey))
  return reading(folder, async (kept) => {
    const onCopy = await kept.select({ id: activities.id, name: activities.name, distanceMeters: activities.distanceMeters, ...times }).from(activities).orderBy(asc(activities.startedAt))
    const sessions = await kept.select({ id: recordingSessions.id }).from(recordingSessions)
    return {
      activities: onCopy.filter((activity) => !held.has(timesKey(activity))).map(({ id, name, distanceMeters }) => ({ id, name, distanceMeters })),
      unsavedRecording: sessions.length > 0,
    }
  })
}

// Adds an activity of a kept copy to the opened side in one transaction, its row as the copy holds it,
// its names linked as a save links them. Answers the activity already there, nothing written, when one
// has the same start and end.
export async function addActivityFrom(folder: string, id: number): Promise<Recovered> {
  const { activity, trail, links } = await reading(folder, async (kept) => {
    const [found] = await kept.select().from(activities).where(eq(activities.id, id)).limit(1)
    if (!found) throw new Error(`the kept copy holds no activity ${id}`)
    const linked = found.linkedTrailId === null ? [] : await kept.select().from(trails).where(eq(trails.id, found.linkedTrailId)).limit(1)
    return { activity: found, trail: linked[0], links: (await readLinksByActivity(id, kept))(id) }
  })
  const { id: _, ...row } = activity
  return db.transaction((tx) => {
    const sameTimes = and(eq(activities.startedAt, row.startedAt), eq(activities.endedAt, row.endedAt))
    const held = tx.select({ id: activities.id, name: activities.name }).from(activities).where(sameTimes).get()
    if (held) return { ...held, added: false }
    // The two sides may each have given the same id to a trail of their own.
    const sameTrail = trail && tx.select({ id: trails.id }).from(trails).where(and(eq(trails.id, trail.id), eq(trails.createdAt, trail.createdAt))).get()
    const [inserted] = tx
      .insert(activities)
      .values({ ...row, linkedTrailId: sameTrail?.id ?? null })
      .returning({ id: activities.id, name: activities.name })
      .all()
    linkEveryField(tx, inserted.id, links)
    return { ...inserted, added: true }
  })
}
