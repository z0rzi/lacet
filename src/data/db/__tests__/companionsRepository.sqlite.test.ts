import type { NewActivityInput } from '../../activities/types'
import { openRealDatabase, type RealDatabase } from './support/realDatabase'

let mockDatabase: RealDatabase
jest.mock('../client', () => ({
  get db() {
    return mockDatabase.db
  },
}))

import { sqliteActivitiesRepository as activities } from '../activitiesRepository'
import { sqliteCompanionsRepository as repository } from '../companionsRepository'

const INPUT: NewActivityInput = {
  name: 'Ridge walk', effort: null, rating: null, weather: null, sport: 'hike', comments: null, people: [], linkedTrailId: null,
  geometry: { segments: [] },
  metrics: { distanceMeters: 0, durationSeconds: 0, elevationGainMeters: null, elevationLossMeters: null },
  startedAt: 1, endedAt: 2,
}

async function savedWith(people: string[], startedAt: number): Promise<number> {
  return activities.saveActivity(await activities.startSession(startedAt, 'hike'), { ...INPUT, people, startedAt })
}

const idOf = async (name: string) => (await repository.listCompanions()).find((companion) => companion.name === name)!.id

beforeEach(() => {
  mockDatabase = openRealDatabase()
})

describe('the companions as listed', () => {
  test('each with its id, name and the start of each activity it was on, sorted by key', async () => {
    await savedWith(['Zoé', 'ben'], 10)
    await savedWith(['Élodie', 'Ben'], 20)

    const listed = await repository.listCompanions()

    expect(listed.map(({ name, activityStarts }) => ({ name, starts: [...activityStarts].sort() }))).toEqual([
      { name: 'ben', starts: [10, 20] },
      { name: 'Élodie', starts: [20] },
      { name: 'Zoé', starts: [10] },
    ])
    expect(new Set(listed.map((companion) => companion.id)).size).toBe(3)
  })
})

describe('renaming a companion', () => {
  test('to a free name gives it the name, so a later save in another case links to it', async () => {
    const first = await savedWith(['Anna'], 10)
    const id = await idOf('Anna')

    await expect(repository.renameCompanion(id, '  Ana ')).resolves.toEqual({ kind: 'renamed' })
    const second = await savedWith(['ana'], 20)

    await expect(repository.listCompanions()).resolves.toEqual([{ id, name: 'Ana', activityStarts: [10, 20] }])
    await expect(activities.getActivity(first)).resolves.toMatchObject({ people: ['Ana'] })
    await expect(activities.getActivity(second)).resolves.toMatchObject({ people: ['Ana'] })
  })

  test('in case only keeps the companion and its links, with the new spelling', async () => {
    const activity = await savedWith(['ana'], 10)
    const id = await idOf('ana')

    await expect(repository.renameCompanion(id, 'Ana')).resolves.toEqual({ kind: 'renamed' })

    await expect(repository.listCompanions()).resolves.toEqual([{ id, name: 'Ana', activityStarts: [10] }])
    await expect(activities.getActivity(activity)).resolves.toMatchObject({ people: ['Ana'] })
  })

  test("onto another's name writes nothing and answers that companion's id", async () => {
    await savedWith(['Anna', 'Ana'], 10)
    const before = await repository.listCompanions()

    await expect(repository.renameCompanion(await idOf('Anna'), 'ANA')).resolves.toEqual({ kind: 'taken', id: await idOf('Ana') })

    await expect(repository.listCompanions()).resolves.toEqual(before)
  })

  test('to a blank name is refused', async () => {
    await savedWith(['Ana'], 10)

    await expect(repository.renameCompanion(await idOf('Ana'), '  ')).rejects.toThrow()

    await expect(repository.listCompanions()).resolves.toMatchObject([{ name: 'Ana' }])
  })
})

describe('merging a companion into another', () => {
  test('leaves each activity that had either with the one merged into, once, its spelling kept, and the other gone', async () => {
    const withAnna = await savedWith(['Anna', 'Ben'], 10)
    const withAna = await savedWith(['Ana'], 20)
    const withBoth = await savedWith(['Anna', 'Ana'], 30)
    const into = await idOf('Ana')

    await expect(repository.mergeCompanions(await idOf('Anna'), into)).resolves.toBe(2)

    const listed = await repository.listCompanions()
    expect(listed.map(({ id, name, activityStarts }) => ({ id, name, starts: [...activityStarts].sort() }))).toEqual([
      { id: into, name: 'Ana', starts: [10, 20, 30] },
      { id: await idOf('Ben'), name: 'Ben', starts: [10] },
    ])
    await expect(activities.getActivity(withAnna)).resolves.toMatchObject({ people: ['Ana', 'Ben'] })
    await expect(activities.getActivity(withAna)).resolves.toMatchObject({ people: ['Ana'] })
    await expect(activities.getActivity(withBoth)).resolves.toMatchObject({ people: ['Ana'] })
  })

  test('into itself is refused, and changes nothing', async () => {
    const activity = await savedWith(['Ana'], 10)
    const id = await idOf('Ana')

    await expect(repository.mergeCompanions(id, id)).rejects.toThrow()

    await expect(repository.listCompanions()).resolves.toEqual([{ id, name: 'Ana', activityStarts: [10] }])
    await expect(activities.getActivity(activity)).resolves.toMatchObject({ people: ['Ana'] })
  })

  test('into a companion that no longer exists is refused, and changes nothing', async () => {
    const activity = await savedWith(['Anna'], 10)
    const id = await idOf('Anna')

    await expect(repository.mergeCompanions(id, id + 1)).rejects.toThrow()

    await expect(repository.listCompanions()).resolves.toEqual([{ id, name: 'Anna', activityStarts: [10] }])
    await expect(activities.getActivity(activity)).resolves.toMatchObject({ people: ['Anna'] })
  })

  test('in one transaction: a merge that fails keeps both companions and every link', async () => {
    const activity = await savedWith(['Anna', 'Ana'], 10)
    const before = await repository.listCompanions()
    mockDatabase.sqlite.exec("CREATE TRIGGER refuse BEFORE DELETE ON companions BEGIN SELECT RAISE(ABORT, 'refused'); END")

    await expect(repository.mergeCompanions(await idOf('Anna'), await idOf('Ana'))).rejects.toThrow()

    await expect(repository.listCompanions()).resolves.toEqual(before)
    await expect(activities.getActivity(activity)).resolves.toMatchObject({ people: ['Ana', 'Anna'] })
  })
})

describe('deleting a companion', () => {
  test('removes it and its links, keeps the activities, with their other names, and counts them', async () => {
    const first = await savedWith(['Ana', 'Ben'], 10)
    const second = await savedWith(['Ana'], 20)

    await expect(repository.deleteCompanion(await idOf('Ana'))).resolves.toBe(2)

    await expect(repository.listCompanions()).resolves.toMatchObject([{ name: 'Ben', activityStarts: [10] }])
    await expect(activities.getActivity(first)).resolves.toMatchObject({ people: ['Ben'] })
    await expect(activities.getActivity(second)).resolves.toMatchObject({ people: [] })
  })

  test('removes its links and itself in one transaction: a delete that fails keeps both', async () => {
    const id = await savedWith(['Ana'], 10)
    mockDatabase.sqlite.exec("CREATE TRIGGER refuse BEFORE DELETE ON companions BEGIN SELECT RAISE(ABORT, 'refused'); END")

    await expect(repository.deleteCompanion(await idOf('Ana'))).rejects.toThrow()

    await expect(activities.getActivity(id)).resolves.toMatchObject({ people: ['Ana'] })
  })
})
