import { DatabaseSync, type SQLInputValue, type StatementSync } from 'node:sqlite'
import { drizzle, type ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite'
import type { SQLiteDatabase } from 'expo-sqlite'
import * as schema from '../../schema'
import bundle from '../../migrations/migrations'
import { migratedDatabase, replay } from './migrations'

export interface RealDatabase {
  sqlite: DatabaseSync
  db: ExpoSQLiteDatabase<typeof schema>
}

// The statement runs when drizzle reads its result, which it does once per call: the changes of a
// write, or the rows of a read.
function lazyResult(statement: StatementSync, params: SQLInputValue[]) {
  let ran: ReturnType<StatementSync['run']> | undefined
  const run = () => (ran ??= statement.run(...params))
  return {
    get changes() {
      return Number(run().changes)
    },
    get lastInsertRowId() {
      return Number(run().lastInsertRowid)
    },
    getAllSync: () => rows(statement, false, params),
    // One step, as expo-sqlite takes: the statement stays open on the rows after.
    getFirstSync: () => {
      statement.setReturnArrays(false)
      return statement.iterate(...params).next().value ?? null
    },
  }
}

function rows(statement: StatementSync, asArrays: boolean, params: SQLInputValue[]) {
  statement.setReturnArrays(asArrays)
  return statement.all(...params)
}

// The synchronous calls drizzle's expo-sqlite driver and the app's client make, over node:sqlite.
function expoClientOver(sqlite: DatabaseSync): SQLiteDatabase {
  const client = {
    prepareSync: (sql: string) => {
      const statement = sqlite.prepare(sql)
      return {
        executeSync: (params: SQLInputValue[]) => lazyResult(statement, params),
        executeForRawResultSync: (params: SQLInputValue[]) => ({ getAllSync: () => rows(statement, true, params) }),
      }
    },
    runSync: (sql: string, params: SQLInputValue[]) => sqlite.prepare(sql).run(...params),
    serializeSync: () => sqlite.serialize(),
    closeSync: () => sqlite.close(),
  }
  // The driver calls `prepareSync`, the app's own code the others; the rest of expo-sqlite's
  // database is native code.
  return client as unknown as SQLiteDatabase
}

// A migrated in-memory database, and the drizzle database the repositories run on over it, through
// the driver the app uses. node:sqlite opens with foreign keys on and the phone's expo-sqlite with
// them off; the schema declares no foreign key, so the two behave alike. Declaring one would make
// these tests enforce a constraint the phone ignores.
export function openRealDatabase(): RealDatabase {
  const sqlite = migratedDatabase()
  return { sqlite, db: drizzle(expoClientOver(sqlite), { schema }) }
}

// The migrations' record as the app's migrator keeps it, its last one applied at `when`.
export function recordMigrated(sqlite: DatabaseSync, when: number): void {
  sqlite.exec('CREATE TABLE IF NOT EXISTS __drizzle_migrations (id INTEGER PRIMARY KEY, hash TEXT NOT NULL, created_at NUMERIC)')
  sqlite.prepare("INSERT INTO __drizzle_migrations (hash, created_at) VALUES ('', ?)").run(when)
}

// A database file as the app opens it at a launch: every migration has run on it once. It is given
// with its expo client, which `src/data/db/client.ts` opens.
export function openDatabaseFile(path: string): { sqlite: DatabaseSync; client: SQLiteDatabase } {
  const { sqlite, client } = openFileAsIs(path)
  const migrated = sqlite.prepare("SELECT 1 FROM sqlite_master WHERE name = '__drizzle_migrations'").get()
  if (!migrated) {
    replay(sqlite)
    recordMigrated(sqlite, Math.max(...bundle.journal.entries.map(({ when }) => when)))
  }
  return { sqlite, client }
}

// A database file as expo-sqlite opens it, made empty when there is none.
export function openFileAsIs(path: string): { sqlite: DatabaseSync; client: SQLiteDatabase } {
  const sqlite = new DatabaseSync(path)
  return { sqlite, client: expoClientOver(sqlite) }
}

// A database in memory holding these bytes of one, as expo-sqlite opens it.
export function openInMemory(bytes: Uint8Array): { sqlite: DatabaseSync; client: SQLiteDatabase } {
  const sqlite = new DatabaseSync(':memory:')
  sqlite.deserialize(bytes)
  return { sqlite, client: expoClientOver(sqlite) }
}
