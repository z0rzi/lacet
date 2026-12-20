import { DatabaseSync, type SQLInputValue, type SQLOutputValue } from 'node:sqlite'
import { is } from 'drizzle-orm'
import { SQLiteTable, getTableConfig } from 'drizzle-orm/sqlite-core'
import { COLUMN_FIELDS, type NamedLinksPairCode } from '../../../fields/storedFields'
import bundle from '../migrations/migrations'
import * as schema from '../schema'
import { migratedDatabase, replay, type MigrationBundle } from './support/migrations'

type Row = Record<string, SQLInputValue>

function insert(db: DatabaseSync, table: string, row: Row): void {
  const columns = Object.keys(row)
  db.prepare(
    `INSERT INTO \`${table}\` (${columns.map((c) => `\`${c}\``).join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
  ).run(...Object.values(row))
}

function readAll(db: DatabaseSync, table: string): Record<string, SQLOutputValue>[] {
  return db.prepare(`SELECT * FROM \`${table}\` ORDER BY id`).all().map((row) => ({ ...row }))
}

// Each fixture goes in as soon as its table exists: the trail before 0001 rebuilds `trails`,
// the rest once 0002 has created their tables. More activities go in just before 0011 rebuilds
// `activities`, with every column the table then has.
const TRAILS_CREATED = '0000_dazzling_randall_flagg'
const ACTIVITIES_CREATED = '0002_short_cannonball'
const BEFORE_ACTIVITIES_REBUILD = '0010_sport'
const BEFORE_TAGS = '0014_rating'
const TAGS_ADDED = '0015_tags'

const TRAIL: Row = {
  id: 3, name: 'Lac Blanc', difficulty: 'hard', distance_meters: 11800.5, elevation_gain_meters: 870,
  elevation_loss_meters: 850.25, description: 'From the col', created_at: 1787300000000, updated_at: 1787300500000,
  geometry: '{"type":"LineString","coordinates":[[6.89,45.98,1460],[6.9,45.99,2352]]}',
}

const ACTIVITIES: Row[] = [
  {
    id: 1, name: 'Morning loop', effort: 'easy', comments: null, linked_trail_id: null,
    geometry: '{"type":"MultiLineString","coordinates":[[[6.1,45.2],[6.11,45.21]]]}',
    distance_meters: 1432.7, duration_seconds: 1260, elevation_gain_meters: null, elevation_loss_meters: null,
    started_at: 1787320000000, ended_at: 1787321260000, created_at: 1787321300000,
  },
  {
    id: 2, name: 'Lac Blanc, the long way', effort: 'hard', comments: 'Snow above 2200 m.\nIbex at the lake.',
    linked_trail_id: 3,
    geometry:
      '{"type":"MultiLineString","coordinates":[[[6.89,45.98,1460],[6.895,45.985,1790.5]],[[6.896,45.986,1800],[6.9,45.99,2352],[6.901,45.991,2360]],[[6.9,45.99,2352],[6.89,45.98,1460]]]}',
    distance_meters: 12950.25, duration_seconds: 19800, elevation_gain_meters: 912.4, elevation_loss_meters: 905.1,
    started_at: 1787330000000, ended_at: 1787349800000, created_at: 1787349900000,
  },
  {
    id: 5, name: "Vallon d'été", effort: 'moderate', comments: 'Windy', linked_trail_id: null,
    geometry: '{"type":"MultiLineString","coordinates":[[[6.2,45.3,900],[6.21,45.31,950]],[[6.22,45.32,990],[6.23,45.33,1010]]]}',
    distance_meters: 4210, duration_seconds: 4000, elevation_gain_meters: 110, elevation_loss_meters: null,
    started_at: 1787360000000, ended_at: 1787364000000, created_at: 1787364100000,
  },
]

const ACTIVITIES_BEFORE_REBUILD: Row[] = [
  {
    id: 7, name: 'Ridge run', effort: 'max', sport: 'trail-run', comments: 'Fast descent', linked_trail_id: 3,
    geometry: '{"segments":[[{"lat":45.98,"lng":6.89,"ele":1460,"t":1787500000000},{"lat":45.99,"lng":6.9,"ele":2352,"t":1787503000000}],[{"lat":45.99,"lng":6.9,"ele":2350,"t":1787503600000}]]}',
    overview_geometry: '{"type":"MultiLineString","coordinates":[[[6.89,45.98],[6.9,45.99]]]}',
    start_lat: 45.98, start_lng: 6.89,
    distance_meters: 9050.5, duration_seconds: 3500, elevation_gain_meters: 892, elevation_loss_meters: 2.5,
    started_at: 1787500000000, ended_at: 1787503600000, created_at: 1787503700000,
  },
  {
    id: 9, name: 'Evening ride', effort: 'easy', sport: 'ride', comments: null, linked_trail_id: null,
    geometry: '{"segments":[]}', overview_geometry: null, start_lat: null, start_lng: null,
    distance_meters: 0, duration_seconds: 60, elevation_gain_meters: null, elevation_loss_meters: null,
    started_at: 1787600000000, ended_at: 1787600060000, created_at: 1787600070000,
  },
]

const COMPANIONS: Row[] = [
  { id: 4, name: 'Zoé', name_key: 'zoé' },
  { id: 6, name: 'Ben', name_key: 'ben' },
]

const COMPANION_LINKS: Row[] = [
  { activity_id: 2, companion_id: 4 },
  { activity_id: 7, companion_id: 4 },
  { activity_id: 7, companion_id: 6 },
]

const SESSION: Row = { id: 1, started_at: 1787400000000, ended_at: null, linked_trail_id: 3 }

const POINTS: Row[] = [
  { id: 1, session_id: 1, lat: 45.98, lng: 6.89, ele: 1460.5, t: 1787400001000 },
  { id: 2, session_id: 1, lat: 45.981, lng: 6.891, ele: null, t: 1787400006000 },
]

function migratedWithFixtures(): DatabaseSync {
  const db = new DatabaseSync(':memory:')
  replay(db, { through: TRAILS_CREATED })
  insert(db, 'trails', TRAIL)
  replay(db, { after: TRAILS_CREATED, through: ACTIVITIES_CREATED })
  for (const activity of ACTIVITIES) insert(db, 'activities', activity)
  insert(db, 'recording_sessions', SESSION)
  for (const point of POINTS) insert(db, 'recording_points', point)
  replay(db, { after: ACTIVITIES_CREATED, through: BEFORE_ACTIVITIES_REBUILD })
  for (const activity of ACTIVITIES_BEFORE_REBUILD) insert(db, 'activities', activity)
  replay(db, { after: BEFORE_ACTIVITIES_REBUILD, through: BEFORE_TAGS })
  for (const companion of COMPANIONS) insert(db, 'companions', companion)
  for (const link of COMPANION_LINKS) insert(db, 'activity_companions', link)
  replay(db, { after: BEFORE_TAGS })
  return db
}

describe('replaying the migrations', () => {
  test('every migration the journal lists runs on an empty database', () => {
    const db = new DatabaseSync(':memory:')
    expect(() => replay(db)).not.toThrow()
    expect(bundle.journal.entries.length).toBeGreaterThan(0)
  })

  test('a statement that fails stops the replay, names its migration and rolls the run back', () => {
    const db = new DatabaseSync(':memory:')
    const broken: MigrationBundle = {
      journal: { entries: [{ idx: 0, tag: '0000_broken' }] },
      migrations: { m0000: 'CREATE TABLE `a` (`id` integer);--> statement-breakpoint\nALTER TABLE `b` ADD `c` text;' },
    }
    expect(() => replay(db, {}, broken)).toThrow(/0000_broken/)
    expect(db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all()).toEqual([])
  })

  test('a bound that is not a journal tag is refused, instead of replaying everything', () => {
    const db = new DatabaseSync(':memory:')
    expect(() => replay(db, { through: '0002_no_such_tag' })).toThrow('No migration 0002_no_such_tag in the journal')
  })

  test('a journal entry with no bundled SQL stops the replay', () => {
    const db = new DatabaseSync(':memory:')
    const missing: MigrationBundle = { journal: { entries: [{ idx: 0, tag: '0000_absent' }] }, migrations: {} }
    expect(() => replay(db, {}, missing)).toThrow('Missing migration: 0000_absent')
  })
})

describe('rows stored before the later migrations', () => {
  const addedByLaterMigrations = { overview_geometry: null, start_lat: null, start_lng: null, sport: 'hike' }
  const addedAfterRebuild = { weather: null, rating: null }

  test('every activity comes through with every column as inserted', () => {
    const db = migratedWithFixtures()
    expect(readAll(db, 'activities')).toEqual([
      ...ACTIVITIES.map((activity) => ({ ...activity, ...addedByLaterMigrations, ...addedAfterRebuild })),
      ...ACTIVITIES_BEFORE_REBUILD.map((activity) => ({ ...activity, ...addedAfterRebuild })),
    ])
  })

  test('the count of activities is unchanged', () => {
    const db = migratedWithFixtures()
    expect(db.prepare('SELECT count(*) AS n FROM activities').get()).toEqual({
      n: ACTIVITIES.length + ACTIVITIES_BEFORE_REBUILD.length,
    })
  })

  test('an activity with no effort can then be stored', () => {
    const db = migratedWithFixtures()
    const { id: _, ...stored } = ACTIVITIES_BEFORE_REBUILD[0]
    insert(db, 'activities', { ...stored, effort: null })
    expect(db.prepare('SELECT effort FROM activities ORDER BY id DESC LIMIT 1').get()).toEqual({ effort: null })
  })

  test('the trail comes through, and the activity linked to it stays linked', () => {
    const db = migratedWithFixtures()
    expect(readAll(db, 'trails')).toEqual([{ ...TRAIL, ...addedByLaterMigrations }])
    expect(db.prepare('SELECT linked_trail_id FROM activities WHERE id = 2').get()).toEqual({ linked_trail_id: 3 })
  })

  test('the companions and their links to activities come through', () => {
    const db = migratedWithFixtures()
    expect(readAll(db, 'companions')).toEqual(COMPANIONS)
    expect(db.prepare('SELECT * FROM activity_companions ORDER BY activity_id, companion_id').all().map((row) => ({ ...row }))).toEqual(COMPANION_LINKS)
  })

  test('the recording session, its company empty, and its points come through', () => {
    const db = migratedWithFixtures()
    expect(readAll(db, 'recording_sessions')).toEqual([{
      ...SESSION, singleton: 1, paused_at: null, paused_ms: 0, current_segment: 0,
      segment_started_at: SESSION.started_at, sport: 'hike', company: '[]',
    }])
    expect(readAll(db, 'recording_points')).toEqual(POINTS.map((point) => ({ ...point, segment: 0 })))
  })
})

describe('the migrated tables against the schema', () => {
  interface ColumnShape {
    name: string
    type: string
    notNull: boolean
    primaryKey: boolean
    default: string | null
  }

  const byName = (a: ColumnShape, b: ColumnShape) => a.name.localeCompare(b.name)

  function sqlLiteral(value: unknown): string | null {
    if (value === undefined) return null
    return typeof value === 'string' ? `'${value}'` : String(value)
  }

  const declaredTables = Object.values<unknown>(schema)
    .filter((value): value is SQLiteTable => is(value, SQLiteTable))
    .map((table) => getTableConfig(table))

  function migratedColumns(db: DatabaseSync, table: string): ColumnShape[] {
    return db.prepare(`PRAGMA table_info(\`${table}\`)`).all().map((column) => ({
      name: String(column.name),
      type: String(column.type).toLowerCase(),
      notNull: column.notnull === 1,
      primaryKey: column.pk !== 0,
      default: column.dflt_value === null ? null : String(column.dflt_value),
    })).sort(byName)
  }

  test('the migrations create exactly the tables the schema declares', () => {
    const tables = migratedDatabase()
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
      .all()
      .map((row) => row.name)
    expect(tables).toEqual(declaredTables.map((table) => table.name).sort())
  })

  test.each(declaredTables.map((table) => [table.name, table] as const))(
    '%s has the columns the schema declares, with their types, nullability and defaults',
    (name, table) => {
      const expected: ColumnShape[] = table.columns.map((column) => ({
        name: column.name,
        type: column.getSQLType().toLowerCase(),
        notNull: column.notNull,
        primaryKey: column.primary,
        default: sqlLiteral(column.default),
      })).sort(byName)
      expect(migratedColumns(migratedDatabase(), name)).toEqual(expected)
    },
  )

  test.each(COLUMN_FIELDS.map((field) => [field.code, field] as const))(
    'the %s field has a nullable column of its declared type on activities',
    (_code, field) => {
      const column = migratedColumns(migratedDatabase(), 'activities').find((c) => c.name === schema.activities[field.column].name)
      expect(column).toMatchObject({ type: field.columnType, notNull: false })
    },
  )
})

describe('the update that brings tags', () => {
  const objects = (db: DatabaseSync) =>
    new Map(
      db.prepare("SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%'").all()
        .map((row) => [String(row.name), `${String(row.type)}: ${String(row.sql)}`]),
    )

  test('adds the tags and their links to activities, with their three indexes, and changes no other table or index', () => {
    const db = new DatabaseSync(':memory:')
    replay(db, { through: BEFORE_TAGS })
    const before = objects(db)
    replay(db, { after: BEFORE_TAGS, through: TAGS_ADDED })
    const after = objects(db)
    for (const [name, sql] of before) expect([name, after.get(name)]).toEqual([name, sql])
    expect([...after.keys()].filter((name) => !before.has(name)).sort()).toEqual([
      'activity_tags', 'activity_tags_pair_unique', 'activity_tags_tag_idx', 'tags', 'tags_name_key_unique',
    ])
  })
})

// Each named-links pair's tables, by its code: the names table, its join table and the join table's
// column of the name.
const PAIR_TABLES: Record<NamedLinksPairCode, { names: string; links: string; nameColumn: string }> = {
  companions: { names: 'companions', links: 'activity_companions', nameColumn: 'companion_id' },
  tags: { names: 'tags', links: 'activity_tags', nameColumn: 'tag_id' },
}

describe.each(Object.entries(PAIR_TABLES))('the %s and their links to activities', (_, { names, links, nameColumn }) => {
  const indexes = (db: DatabaseSync, table: string) =>
    db.prepare(`PRAGMA index_list(\`${table}\`)`).all().map((index) => ({
      columns: db.prepare(`PRAGMA index_info(\`${String(index.name)}\`)`).all().map((column) => column.name),
      unique: index.unique === 1,
    }))

  test("a name's key is unique", () => {
    expect(indexes(migratedDatabase(), names)).toEqual([{ columns: ['name_key'], unique: true }])
  })

  test('a link is unique per activity and name, and the links are indexed by name', () => {
    expect(indexes(migratedDatabase(), links)).toEqual(expect.arrayContaining([
      { columns: ['activity_id', nameColumn], unique: true },
      { columns: [nameColumn], unique: false },
    ]))
    expect(indexes(migratedDatabase(), links)).toHaveLength(2)
  })

  test('a second name with the same key is refused', () => {
    const db = migratedWithFixtures()
    insert(db, names, { id: 1, name: 'Ana', name_key: 'ana' })
    expect(() => insert(db, names, { id: 2, name: 'ANA', name_key: 'ana' })).toThrow(/UNIQUE/)
  })

  test('a second link between the same activity and name is refused', () => {
    const db = migratedWithFixtures()
    insert(db, names, { id: 1, name: 'Ana', name_key: 'ana' })
    insert(db, links, { activity_id: 2, [nameColumn]: 1 })
    expect(() => insert(db, links, { activity_id: 2, [nameColumn]: 1 })).toThrow(/UNIQUE/)
  })
})
