import type { NewActivityInput, TrackPoint } from '../../activities/types'
import { openRealDatabase, type RealDatabase } from './support/realDatabase'

let mockDatabase: RealDatabase
jest.mock('../client', () => ({
  get db() {
    return mockDatabase.db
  },
}))

import { usePreferencesStore } from '../../../settings/preferencesStore'
import { useActivitiesStore } from '../../../store/activitiesStore'
import { sqliteActivitiesRepository as repository } from '../activitiesRepository'
import { sqliteNamesRepository } from '../namesRepository'

const companions = sqliteNamesRepository('companions')

const POINTS: TrackPoint[] = [
  { lat: 45.98, lng: 6.89, ele: 1460, t: 1787400001000 },
  { lat: 45.981, lng: 6.891, ele: null, t: 1787400006000 },
]

const INPUT: NewActivityInput = {
  name: 'Ridge walk', effort: 'moderate', rating: null, weather: null, sport: 'hike', comments: 'Windy', people: [], tags: [], linkedTrailId: null,
  geometry: { segments: [POINTS] },
  metrics: { distanceMeters: 140, durationSeconds: 5, elevationGainMeters: null, elevationLossMeters: null },
  startedAt: 1787400001000, endedAt: 1787400006000,
}

async function recordedSession(): Promise<number> {
  const sessionId = await repository.startSession(1787400000000, 'hike', [])
  await repository.appendPoints(sessionId, 0, POINTS)
  return sessionId
}

// An activity saved from a session of its own, with the names given and a start of its own.
async function savedWith(people: string[], startedAt = INPUT.startedAt): Promise<number> {
  return repository.saveActivity(await recordedSession(), { ...INPUT, people, startedAt })
}

const refuseDeletesOn = (table: string) =>
  mockDatabase.sqlite.exec(`CREATE TRIGGER refuse_${table}_delete BEFORE DELETE ON ${table} BEGIN SELECT RAISE(ABORT, 'refused'); END`)

const companionsAsListed = async () => (await companions.list()).map(({ name, activityStarts }) => ({ name, activityStarts }))

beforeEach(() => {
  mockDatabase = openRealDatabase()
})

describe('saving an activity from its recording session', () => {
  test('stores the activity, and the session and its points are gone', async () => {
    const sessionId = await recordedSession()

    const id = await repository.saveActivity(sessionId, INPUT)

    await expect(repository.getActivity(id)).resolves.toMatchObject({
      id, name: 'Ridge walk', effort: 'moderate', sport: 'hike', comments: 'Windy',
      geometry: { segments: [POINTS] }, startedAt: INPUT.startedAt, endedAt: INPUT.endedAt,
    })
    await expect(repository.getActiveSession()).resolves.toBeNull()
    await expect(repository.getSessionPoints(sessionId)).resolves.toEqual([])
  })

  test('a save that throws inside its transaction stores nothing, and keeps the session', async () => {
    const sessionId = await recordedSession()
    refuseDeletesOn('recording_points')

    await expect(repository.saveActivity(sessionId, INPUT)).rejects.toThrow()

    await expect(repository.listOverviewRows()).resolves.toEqual([])
    await expect(repository.getActiveSession()).resolves.toMatchObject({ id: sessionId })
    await expect(repository.getSessionPoints(sessionId)).resolves.toHaveLength(POINTS.length)
  })
})

describe("a recording session's company", () => {
  test('is read back as given when the session was created with it', async () => {
    await repository.startSession(1787400000000, 'hike', ['Zoé', 'Ana "la marcheuse"'])

    await expect(repository.getActiveSession()).resolves.toMatchObject({ company: ['Zoé', 'Ana "la marcheuse"'] })
  })

  test('is replaced by a change, which changes nothing else of the session', async () => {
    const sessionId = await repository.startSession(1787400000000, 'ride', ['Ana'])
    const before = await repository.getActiveSession()

    await repository.markCompany(sessionId, ['Ben', 'Ana'])

    await expect(repository.getActiveSession()).resolves.toEqual({ ...before, company: ['Ben', 'Ana'] })
  })

  test.each(['', 'null', '{"Ana":1}', '["Ana",3]', '["Ana"'])('that does not read as names, stored as %j, reads as none, and the session is kept', async (stored) => {
    const sessionId = await recordedSession()
    mockDatabase.sqlite.prepare('UPDATE recording_sessions SET company = ?').run(stored)

    await expect(repository.getActiveSession()).resolves.toMatchObject({ id: sessionId, company: [] })
  })

  test('leaves no companion behind when the recording is discarded', async () => {
    const sessionId = await repository.startSession(1787400000000, 'hike', ['Ana'])
    await repository.markCompany(sessionId, ['Ana', 'Ben'])

    await repository.discardSession(sessionId)

    await expect(repository.getActiveSession()).resolves.toBeNull()
    await expect(companions.list()).resolves.toEqual([])
  })
})

describe('an activity saved with names', () => {
  test('stores each name as a companion linked to the activity, read back with the activity', async () => {
    const id = await savedWith(['Ana', 'Ben'])

    await expect(repository.getActivity(id)).resolves.toMatchObject({ people: ['Ana', 'Ben'] })
    await expect(companionsAsListed()).resolves.toEqual([
      { name: 'Ana', activityStarts: [INPUT.startedAt] },
      { name: 'Ben', activityStarts: [INPUT.startedAt] },
    ])
  })

  test('stores "Ana" and "ana" given in one save as one companion, linked once', async () => {
    const id = await savedWith(['Ana', 'ana', ' ANA '])

    await expect(repository.getActivity(id)).resolves.toMatchObject({ people: ['Ana'] })
    await expect(companionsAsListed()).resolves.toEqual([{ name: 'Ana', activityStarts: [INPUT.startedAt] }])
  })

  test('links a name typed in another case to the companion already stored, which keeps its spelling', async () => {
    await savedWith(['Élodie'], 1)
    const id = await savedWith(['élodie'], 2)

    await expect(repository.getActivity(id)).resolves.toMatchObject({ people: ['Élodie'] })
    await expect(companionsAsListed()).resolves.toEqual([{ name: 'Élodie', activityStarts: [1, 2] }])
  })

  test('a save with no names stores the activity and no companion', async () => {
    const id = await savedWith([])

    await expect(repository.getActivity(id)).resolves.toMatchObject({ id, people: [], tags: [] })
    await expect(companions.list()).resolves.toEqual([])
  })

  test('a save that throws after its links stores no companion and no link', async () => {
    await savedWith(['Ben'], 1)
    const sessionId = await recordedSession()
    refuseDeletesOn('recording_points')

    await expect(repository.saveActivity(sessionId, { ...INPUT, people: ['Ana', 'Ben'] })).rejects.toThrow()

    await expect(companionsAsListed()).resolves.toEqual([{ name: 'Ben', activityStarts: [1] }])
  })

  test("the overview rows and the activity carry each activity's names, sorted by key", async () => {
    const first = await savedWith(['Zoé', 'ben', 'Élodie'], 1)
    const second = await savedWith(['Ana'], 2)
    const none = await savedWith([], 3)

    const rows = await repository.listOverviewRows()
    expect(rows.map(({ id, people }) => ({ id, people }))).toEqual([
      { id: none, people: [] },
      { id: second, people: ['Ana'] },
      { id: first, people: ['ben', 'Élodie', 'Zoé'] },
    ])
    await expect(repository.getActivity(first)).resolves.toMatchObject({ people: ['ben', 'Élodie', 'Zoé'] })
  })
})

describe('deleting an activity with names', () => {
  test('removes the activity and its links, and keeps the companions', async () => {
    const id = await savedWith(['Ana', 'Ben'], 1)
    const kept = await savedWith(['Ana'], 2)

    await repository.deleteActivity(id)

    await expect(repository.getActivity(id)).resolves.toBeNull()
    await expect(repository.getActivity(kept)).resolves.toMatchObject({ people: ['Ana'] })
    await expect(companionsAsListed()).resolves.toEqual([
      { name: 'Ana', activityStarts: [2] },
      { name: 'Ben', activityStarts: [] },
    ])
  })

  test('removes its links and itself in one transaction: a delete that fails keeps both', async () => {
    const id = await savedWith(['Ana'])
    refuseDeletesOn('activities')

    await expect(repository.deleteActivity(id)).rejects.toThrow()

    await expect(repository.getActivity(id)).resolves.toMatchObject({ people: ['Ana'] })
  })
})

describe('with Tags off', () => {
  test("an activity's stored tags are still read, by the activities' load and by the activity itself", async () => {
    usePreferencesStore.setState({ featureSwitches: { tags: false } })
    const id = await repository.saveActivity(await recordedSession(), { ...INPUT, people: ['Ana'], tags: ['snow', 'sunrise'] })

    await useActivitiesStore.getState().loadActivities()

    expect(useActivitiesStore.getState().activities.map(({ id, tags }) => ({ id, tags }))).toEqual([{ id, tags: ['snow', 'sunrise'] }])
    await expect(repository.getActivity(id)).resolves.toMatchObject({ people: ['Ana'], tags: ['snow', 'sunrise'] })
  })
})
