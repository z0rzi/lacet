import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { drizzle } from 'drizzle-orm/expo-sqlite'
import bundle from '../migrations/migrations'
import * as schema from '../schema'
import { replay } from './support/migrations'
import { openDatabaseFile, openFileAsIs, openInMemory, recordMigrated, type RealDatabase } from './support/realDatabase'

let mockOwners: RealDatabase
const mockOpen = openFileAsIs
const mockOpenBytes = openInMemory
jest.mock('../client', () => ({
  get db() {
    return mockOwners.db
  },
}))
jest.mock('expo-sqlite', () => ({
  openDatabaseSync: (name: string, _options: unknown, directory: string) => mockOpen(`${directory}/${name}`).client,
  deserializeDatabaseSync: (bytes: Uint8Array) => mockOpenBytes(bytes).client,
}))

import { sqliteActivitiesRepository as repository } from '../activitiesRepository'
import { addActivityFrom, missingFromOpenedSide } from '../checkHooks/keptActivities'

const TRACK = '{"segments":[[{"lat":45.98,"lng":6.89,"ele":1460,"t":1000},{"lat":45.99,"lng":6.9,"ele":null,"t":6000}]]}'

let root: string

type Contents = Record<string, Record<string, unknown>[]>

// Every table of a database file, with its rows.
function contents(path: string): Contents {
  const sqlite = new DatabaseSync(path, { readOnly: true })
  try {
    const tables = sqlite.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all()
    return Object.fromEntries(tables.map(({ name }) => [String(name), sqlite.prepare(`SELECT * FROM "${String(name)}"`).all().map((row) => ({ ...row }))]))
  } finally {
    sqlite.close()
  }
}

const ownersPath = () => join(root, 'onfoot.db')
const owners = () => contents(ownersPath())

// The folder of a kept copy of the owner's data as it is now, after these writes on the copy.
function keptCopy(name: string, writes = ''): string {
  const folder = join(root, name)
  mkdirSync(folder)
  mockOwners.sqlite.exec(`VACUUM INTO '${folder}/onfoot.db'`)
  const copy = new DatabaseSync(join(folder, 'onfoot.db'))
  copy.exec(writes)
  copy.close()
  return folder
}

const A_HIKE = `
  INSERT INTO activities (id, name, effort, rating, weather, sport, comments, linked_trail_id, geometry, overview_geometry, start_lat, start_lng, distance_meters, duration_seconds, elevation_gain_meters, elevation_loss_meters, started_at, ended_at, created_at)
    VALUES (20, 'Morning hike', 'hard', 4, 'snow', 'trail-run', 'Windy', 1, '${TRACK}', '{"type":"MultiLineString","coordinates":[]}', 45.98, 6.89, 11800.5, 5400, 870, null, 1000, 6000, 7000);`

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'kept-activities-'))
  const { sqlite, client } = openDatabaseFile(ownersPath())
  mockOwners = { sqlite, db: drizzle(client, { schema }) }
  sqlite.exec(`
    INSERT INTO trails (id, name, difficulty, distance_meters, geometry, created_at, updated_at) VALUES (1, 'Lac Blanc', 'hard', 11800, '{"segments":[]}', 500, 500);
    INSERT INTO activities (id, name, linked_trail_id, geometry, distance_meters, duration_seconds, started_at, ended_at, created_at) VALUES (1, 'Sunday walk', 1, '{"segments":[]}', 10, 20, 1, 2, 3);
    INSERT INTO companions (id, name, name_key) VALUES (1, 'Ana', 'ana');
    INSERT INTO activity_companions (activity_id, companion_id) VALUES (1, 1);
    INSERT INTO tags (id, name, name_key) VALUES (1, 'Sunrise', 'sunrise');
    INSERT INTO activity_tags (activity_id, tag_id) VALUES (1, 1);
  `)
})

afterEach(() => {
  mockOwners.sqlite.close()
  rmSync(root, { recursive: true, force: true })
})

describe('the activities only a kept copy holds', () => {
  test("are those the owner's side has none of with the same start and end", async () => {
    const folder = keptCopy('kept', `${A_HIKE}
      UPDATE activities SET name = 'Renamed' WHERE id = 1;
      INSERT INTO activities (id, name, geometry, distance_meters, duration_seconds, started_at, ended_at, created_at) VALUES (21, 'Same start', '{}', 30, 1, 1, 9, 9);`)
    await expect(missingFromOpenedSide(folder)).resolves.toEqual({ activities: [
      { id: 21, name: 'Same start', distanceMeters: 30 },
      { id: 20, name: 'Morning hike', distanceMeters: 11800.5 },
    ], unsavedRecording: false })
  })

  test('come with whether a recording was left there unsaved', async () => {
    const folder = keptCopy('kept', 'INSERT INTO recording_sessions (started_at) VALUES (1000)')
    await expect(missingFromOpenedSide(folder)).resolves.toEqual({ activities: [], unsavedRecording: true })
  })

  test("are read with neither side's rows changed", async () => {
    const folder = keptCopy('kept', A_HIKE)
    const before = [owners(), contents(join(folder, 'onfoot.db'))]
    await missingFromOpenedSide(folder)
    expect([owners(), contents(join(folder, 'onfoot.db'))]).toEqual(before)
  })
})

describe("adding an activity of a kept copy to the owner's data", () => {
  test('brings its track, every field, its companions, its tags and its trail, and changes no other row', async () => {
    const folder = keptCopy('kept', `${A_HIKE}
      UPDATE activities SET name = 'Renamed', linked_trail_id = NULL WHERE id = 1;
      UPDATE trails SET name = 'Renamed';
      UPDATE companions SET name = 'ANA';
      INSERT INTO companions (id, name, name_key) VALUES (5, 'Ben', 'ben');
      INSERT INTO activity_companions (activity_id, companion_id) VALUES (20, 1), (20, 5);
      UPDATE tags SET name = 'SUNRISE';
      INSERT INTO tags (id, name, name_key) VALUES (7, 'windy', 'windy'), (8, 'on no activity', 'on no activity');
      INSERT INTO activity_tags (activity_id, tag_id) VALUES (20, 1), (20, 7);`)
    const [hike] = contents(join(folder, 'onfoot.db')).activities.filter(({ id }) => id === 20)
    const before = owners()

    const added = await addActivityFrom(folder, 20)

    expect(added).toEqual({ id: 2, name: 'Morning hike', added: true })
    const after = owners()
    expect(after).toEqual({
      ...before,
      activities: [...before.activities, { ...hike, id: 2 }],
      companions: [...before.companions, { id: expect.any(Number), name: 'Ben', name_key: 'ben' }],
      activity_companions: [...before.activity_companions, { activity_id: 2, companion_id: 1 }, { activity_id: 2, companion_id: after.companions[1].id }],
      tags: [...before.tags, { id: expect.any(Number), name: 'windy', name_key: 'windy' }],
      activity_tags: [...before.activity_tags, { activity_id: 2, tag_id: 1 }, { activity_id: 2, tag_id: after.tags[1].id }],
    })
    await expect(repository.getActivity(2)).resolves.toMatchObject({ people: ['Ana', 'Ben'], tags: ['Sunrise', 'windy'], rating: 4, weather: 'snow', effort: 'hard' })
    await expect(missingFromOpenedSide(folder)).resolves.toEqual({ activities: [], unsavedRecording: false })
  })

  test('a second time adds nothing, from another copy that holds it too', async () => {
    const first = keptCopy('first', A_HIKE)
    const second = keptCopy('second', A_HIKE.replace('(20,', '(33,'))
    await addActivityFrom(first, 20)
    const before = owners()
    await expect(addActivityFrom(first, 20)).resolves.toEqual({ id: 2, name: 'Morning hike', added: false })
    await expect(addActivityFrom(second, 33)).resolves.toMatchObject({ id: 2, added: false })
    expect(owners()).toEqual(before)
  })

  test.each([
    ['deleted since', 'DELETE FROM trails'],
    ['replaced by another that took its id', 'DELETE FROM trails; INSERT INTO trails (id, name, difficulty, distance_meters, geometry, created_at, updated_at) VALUES (1, \'Col\', \'easy\', 1, \'{}\', 900, 900)'],
  ])('leaves it unlinked when its trail was %s on the owner\'s side', async (_, since) => {
    const folder = keptCopy('kept', A_HIKE)
    mockOwners.sqlite.exec(since)
    const { id } = await addActivityFrom(folder, 20)
    await expect(repository.getActivity(id)).resolves.toMatchObject({ linkedTrailId: null })
  })

  test('that fails half-way adds nothing at all', async () => {
    const folder = keptCopy('kept', `${A_HIKE}
      INSERT INTO companions (id, name, name_key) VALUES (5, 'Ben', 'ben');
      INSERT INTO activity_companions (activity_id, companion_id) VALUES (20, 5);`)
    mockOwners.sqlite.exec("CREATE TRIGGER refuse BEFORE INSERT ON activity_companions BEGIN SELECT RAISE(ABORT, 'disk I/O error'); END")
    const before = owners()
    await expect(addActivityFrom(folder, 20)).rejects.toThrow()
    expect(owners()).toEqual(before)
  })

  test('is refused for an activity the copy does not hold', async () => {
    const folder = keptCopy('kept')
    await expect(addActivityFrom(folder, 20)).rejects.toThrow('the kept copy holds no activity 20')
  })
})

describe('a kept copy made by another build', () => {
  // The migration the copy's own build ended with, before the one that rebuilds `activities`.
  const OLDER = '0010_sport'

  function olderCopy(): string {
    const folder = join(root, 'older')
    mkdirSync(folder)
    const copy = new DatabaseSync(join(folder, 'onfoot.db'))
    replay(copy, { through: OLDER })
    recordMigrated(copy, bundle.journal.entries.find(({ tag }) => tag === OLDER)?.when ?? 0)
    copy.exec(`INSERT INTO activities (id, name, effort, sport, geometry, distance_meters, duration_seconds, started_at, ended_at, created_at) VALUES (20, 'Morning hike', 'hard', 'run', '${TRACK}', 11800.5, 5400, 1000, 6000, 7000)`)
    copy.close()
    return folder
  }

  test("is brought up to date when older, with its own file and the owner's data unchanged, then gives its activities", async () => {
    const folder = olderCopy()
    const files = () => [ownersPath(), join(folder, 'onfoot.db')].map((path) => readFileSync(path).toString('base64'))
    const before = files()
    await expect(missingFromOpenedSide(folder)).resolves.toEqual({ activities: [{ id: 20, name: 'Morning hike', distanceMeters: 11800.5 }], unsavedRecording: false })
    expect(files()).toEqual(before)

    const { id } = await addActivityFrom(folder, 20)
    await expect(repository.getActivity(id)).resolves.toMatchObject({ name: 'Morning hike', effort: 'hard', rating: null, sport: 'run', startedAt: 1000 })
  })

  test.each([
    ['newer', 1],
    ['from another branch', -1],
  ])('is refused when %s, and left as it is', async (_, offset) => {
    const folder = keptCopy('kept', A_HIKE)
    const copy = new DatabaseSync(join(folder, 'onfoot.db'))
    copy.exec('DELETE FROM __drizzle_migrations')
    recordMigrated(copy, bundle.journal.entries[bundle.journal.entries.length - 1].when + offset)
    copy.close()
    const before = contents(join(folder, 'onfoot.db'))
    await expect(missingFromOpenedSide(folder)).rejects.toThrow('made by a newer build, or by one of another branch')
    await expect(addActivityFrom(folder, 20)).rejects.toThrow('made by a newer build, or by one of another branch')
    expect(contents(join(folder, 'onfoot.db'))).toEqual(before)
  })
})
