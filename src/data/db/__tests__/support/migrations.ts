import { DatabaseSync } from 'node:sqlite'
import bundle from '../../migrations/migrations'

export interface MigrationBundle {
  journal: { entries: readonly { idx: number; tag: string }[] }
  migrations: Record<string, string | undefined>
}

// Replays as the app's migrator does: the journal's order, one SQL text per entry under `m<idx>`,
// split on the statement breakpoint, the whole run in one transaction. `after` and `through` are
// journal tags bounding the range, so fixture rows can be inserted between two migrations; each
// call is then one update of the app, from the version that stored the rows.
export function replay(
  db: DatabaseSync,
  range: { after?: string; through?: string } = {},
  { journal, migrations }: MigrationBundle = bundle,
): void {
  const tags = journal.entries.map((entry) => entry.tag)
  for (const bound of [range.after, range.through]) {
    if (bound !== undefined && !tags.includes(bound)) throw new Error(`No migration ${bound} in the journal`)
  }
  const first = range.after === undefined ? 0 : tags.indexOf(range.after) + 1
  const last = range.through === undefined ? tags.length - 1 : tags.indexOf(range.through)
  db.exec('BEGIN')
  try {
    for (const entry of journal.entries.slice(first, last + 1)) {
      const sql = migrations[`m${entry.idx.toString().padStart(4, '0')}`]
      if (!sql) throw new Error(`Missing migration: ${entry.tag}`)
      for (const statement of sql.split('--> statement-breakpoint')) {
        try {
          db.exec(statement)
        } catch (error) {
          throw new Error(`Migration ${entry.tag} failed on:\n${statement.trim()}`, { cause: error })
        }
      }
    }
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

// An in-memory database every migration has run on.
export function migratedDatabase(): DatabaseSync {
  const db = new DatabaseSync(':memory:')
  replay(db)
  return db
}
