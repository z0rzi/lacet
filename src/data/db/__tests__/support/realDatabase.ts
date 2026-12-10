import type { DatabaseSync, SQLInputValue, StatementSync } from 'node:sqlite'
import { drizzle, type ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite'
import type { SQLiteDatabase } from 'expo-sqlite'
import * as schema from '../../schema'
import { migratedDatabase } from './migrations'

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
    getFirstSync: () => rows(statement, false, params)[0] ?? null,
  }
}

function rows(statement: StatementSync, asArrays: boolean, params: SQLInputValue[]) {
  statement.setReturnArrays(asArrays)
  return statement.all(...params)
}

// The synchronous calls drizzle's expo-sqlite driver makes on its client, over node:sqlite.
function expoClientOver(sqlite: DatabaseSync): SQLiteDatabase {
  const client = {
    prepareSync: (sql: string) => {
      const statement = sqlite.prepare(sql)
      return {
        executeSync: (params: SQLInputValue[]) => lazyResult(statement, params),
        executeForRawResultSync: (params: SQLInputValue[]) => ({ getAllSync: () => rows(statement, true, params) }),
      }
    },
  }
  // The driver calls `prepareSync` alone; the rest of expo-sqlite's database is native code.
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
