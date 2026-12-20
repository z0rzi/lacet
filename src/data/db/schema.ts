import { index, integer, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'
import { DEFAULT_SPORT } from '../../sport/sport'

export const trails = sqliteTable('trails', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  difficulty: text('difficulty').notNull(),
  sport: text('sport').notNull().default(DEFAULT_SPORT),
  distanceMeters: real('distance_meters').notNull(),
  elevationGainMeters: real('elevation_gain_meters'),
  elevationLossMeters: real('elevation_loss_meters'),
  description: text('description'),
  geometry: text('geometry').notNull(),
  overviewGeometry: text('overview_geometry'),
  startLat: real('start_lat'),
  startLng: real('start_lng'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

export const activities = sqliteTable('activities', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  effort: text('effort'),
  rating: integer('rating'),
  weather: text('weather'),
  sport: text('sport').notNull().default(DEFAULT_SPORT),
  comments: text('comments'),
  linkedTrailId: integer('linked_trail_id'),
  geometry: text('geometry').notNull(),
  overviewGeometry: text('overview_geometry'),
  startLat: real('start_lat'),
  startLng: real('start_lng'),
  distanceMeters: real('distance_meters').notNull(),
  durationSeconds: integer('duration_seconds').notNull(),
  elevationGainMeters: real('elevation_gain_meters'),
  elevationLossMeters: real('elevation_loss_meters'),
  startedAt: integer('started_at').notNull(),
  endedAt: integer('ended_at').notNull(),
  createdAt: integer('created_at').notNull(),
})

// A named-links pair: a names table and its join table to activities, each declared by its function
// below, so every pair names its columns alike (`nameKey`, `nameId`) and the link operations
// (./namedLinks.ts) take any pair. A name's key (src/data/namedLinks/nameKey.ts) is computed in the
// app, SQLite folding ASCII alone. The join table has no id, so links copy from one name to another
// with an insert ... select, which drizzle takes only when the selected columns are the table's.
function namesTable(name: string) {
  return sqliteTable(
    name,
    {
      id: integer('id').primaryKey({ autoIncrement: true }),
      name: text('name').notNull(),
      nameKey: text('name_key').notNull(),
    },
    (table) => ({
      nameKeyUnique: uniqueIndex(`${name}_name_key_unique`).on(table.nameKey),
    }),
  )
}

// `name` is what one row of the names table is, which its column and its index are named by.
function linksTable(table: string, name: string) {
  return sqliteTable(
    table,
    {
      activityId: integer('activity_id').notNull(),
      nameId: integer(`${name}_id`).notNull(),
    },
    (columns) => ({
      pairUnique: uniqueIndex(`${table}_pair_unique`).on(columns.activityId, columns.nameId),
      nameIndex: index(`${table}_${name}_idx`).on(columns.nameId),
    }),
  )
}

export type NamesTable = ReturnType<typeof namesTable>

export type LinksTable = ReturnType<typeof linksTable>

export const companions = namesTable('companions')

export const activityCompanions = linksTable('activity_companions', 'companion')

export const tags = namesTable('tags')

export const activityTags = linksTable('activity_tags', 'tag')

// The singleton column carries a constant 1 and is uniquely indexed, so at most one
// recording session can ever exist — the durable "an unfinished activity exists" invariant
// enforced structurally, not by convention.
export const recordingSessions = sqliteTable(
  'recording_sessions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    startedAt: integer('started_at').notNull(),
    endedAt: integer('ended_at'),
    linkedTrailId: integer('linked_trail_id'),
    pausedAt: integer('paused_at'),
    pausedMs: integer('paused_ms').notNull().default(0),
    currentSegment: integer('current_segment').notNull().default(0),
    segmentStartedAt: integer('segment_started_at').notNull().default(0),
    sport: text('sport').notNull().default(DEFAULT_SPORT),
    // A JSON list of names, as typed: a name is a companion only once an activity is saved with it.
    company: text('company').notNull().default('[]'),
    singleton: integer('singleton').notNull().default(1),
  },
  (table) => ({
    singletonUnique: uniqueIndex('recording_sessions_singleton_unique').on(table.singleton),
  }),
)

export const recordingPoints = sqliteTable('recording_points', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  sessionId: integer('session_id').notNull(),
  lat: real('lat').notNull(),
  lng: real('lng').notNull(),
  ele: real('ele'),
  t: integer('t').notNull(),
  segment: integer('segment').notNull().default(0),
})

// The index on t serves both the newest-first viewer and the retention trim.
export const debugLog = sqliteTable(
  'debug_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    t: integer('t').notNull(),
    level: text('level').notNull(),
    area: text('area').notNull(),
    message: text('message').notNull(),
    detail: text('detail'),
  },
  (table) => ({
    tIndex: index('debug_log_t_idx').on(table.t),
  }),
)
