import { getTableName } from 'drizzle-orm'
import type { NewActivityInput } from '../../activities/types'
import { LINKS_FIELDS } from '../../../fields/storedFields'
import { openRealDatabase, type RealDatabase } from './support/realDatabase'

let mockDatabase: RealDatabase
jest.mock('../client', () => ({
  get db() {
    return mockDatabase.db
  },
}))

import { sqliteActivitiesRepository as activities } from '../activitiesRepository'
import { NAMED_LINKS_PAIRS } from '../namedLinks'
import { sqliteNamesRepository } from '../namesRepository'

const INPUT: NewActivityInput = {
  name: 'Ridge walk', effort: null, rating: null, weather: null, sport: 'hike', comments: null, people: [], tags: [], linkedTrailId: null,
  geometry: { segments: [] },
  metrics: { distanceMeters: 0, durationSeconds: 0, elevationGainMeters: null, elevationLossMeters: null },
  startedAt: 1, endedAt: 2,
}

beforeEach(() => {
  mockDatabase = openRealDatabase()
})

describe.each(LINKS_FIELDS.map((field) => [field.noun.several, field] as const))('the %s', (_, field) => {
  const repository = sqliteNamesRepository(field.pair)
  const table = getTableName(NAMED_LINKS_PAIRS[field.pair].names)

  async function savedWith(names: string[], startedAt: number): Promise<number> {
    return activities.saveActivity(await activities.startSession(startedAt, 'hike', []), { ...INPUT, [field.code]: names, startedAt })
  }

  const withNames = (names: string[]) => ({ [field.code]: names })

  const idOf = async (name: string) => (await repository.list()).find((listed) => listed.name === name)!.id

  describe('as listed', () => {
    test('each with its id, name and the start of each activity it was on, sorted by key', async () => {
      await savedWith(['Zoé', 'ben'], 10)
      await savedWith(['Élodie', 'Ben'], 20)

      const listed = await repository.list()

      expect(listed.map(({ name, activityStarts }) => ({ name, starts: [...activityStarts].sort() }))).toEqual([
        { name: 'ben', starts: [10, 20] },
        { name: 'Élodie', starts: [20] },
        { name: 'Zoé', starts: [10] },
      ])
      expect(new Set(listed.map((use) => use.id)).size).toBe(3)
    })
  })

  describe('renaming one', () => {
    test('to a free name gives it the name, so a later save in another case links to it', async () => {
      const first = await savedWith(['Anna'], 10)
      const id = await idOf('Anna')

      await expect(repository.rename(id, '  Ana ')).resolves.toEqual({ kind: 'renamed' })
      const second = await savedWith(['ana'], 20)

      await expect(repository.list()).resolves.toEqual([{ id, name: 'Ana', activityStarts: [10, 20] }])
      await expect(activities.getActivity(first)).resolves.toMatchObject(withNames(['Ana']))
      await expect(activities.getActivity(second)).resolves.toMatchObject(withNames(['Ana']))
    })

    test('in case only keeps the name and its links, with the new spelling', async () => {
      const activity = await savedWith(['ana'], 10)
      const id = await idOf('ana')

      await expect(repository.rename(id, 'Ana')).resolves.toEqual({ kind: 'renamed' })

      await expect(repository.list()).resolves.toEqual([{ id, name: 'Ana', activityStarts: [10] }])
      await expect(activities.getActivity(activity)).resolves.toMatchObject(withNames(['Ana']))
    })

    test("onto another's name writes nothing and answers that name's id", async () => {
      await savedWith(['Anna', 'Ana'], 10)
      const before = await repository.list()

      await expect(repository.rename(await idOf('Anna'), 'ANA')).resolves.toEqual({ kind: 'taken', id: await idOf('Ana') })

      await expect(repository.list()).resolves.toEqual(before)
    })

    test('to a blank name is refused', async () => {
      await savedWith(['Ana'], 10)

      await expect(repository.rename(await idOf('Ana'), '  ')).rejects.toThrow()

      await expect(repository.list()).resolves.toMatchObject([{ name: 'Ana' }])
    })
  })

  describe('merging one into another', () => {
    test('leaves each activity that had either with the one merged into, once, its spelling kept, and the other gone', async () => {
      const withAnna = await savedWith(['Anna', 'Ben'], 10)
      const withAna = await savedWith(['Ana'], 20)
      const withBoth = await savedWith(['Anna', 'Ana'], 30)
      const into = await idOf('Ana')

      await expect(repository.merge(await idOf('Anna'), into)).resolves.toBe(2)

      const listed = await repository.list()
      expect(listed.map(({ id, name, activityStarts }) => ({ id, name, starts: [...activityStarts].sort() }))).toEqual([
        { id: into, name: 'Ana', starts: [10, 20, 30] },
        { id: await idOf('Ben'), name: 'Ben', starts: [10] },
      ])
      await expect(activities.getActivity(withAnna)).resolves.toMatchObject(withNames(['Ana', 'Ben']))
      await expect(activities.getActivity(withAna)).resolves.toMatchObject(withNames(['Ana']))
      await expect(activities.getActivity(withBoth)).resolves.toMatchObject(withNames(['Ana']))
    })

    test('into itself is refused, and changes nothing', async () => {
      const activity = await savedWith(['Ana'], 10)
      const id = await idOf('Ana')

      await expect(repository.merge(id, id)).rejects.toThrow()

      await expect(repository.list()).resolves.toEqual([{ id, name: 'Ana', activityStarts: [10] }])
      await expect(activities.getActivity(activity)).resolves.toMatchObject(withNames(['Ana']))
    })

    test('into a name that no longer exists is refused, and changes nothing', async () => {
      const activity = await savedWith(['Anna'], 10)
      const id = await idOf('Anna')

      await expect(repository.merge(id, id + 1)).rejects.toThrow()

      await expect(repository.list()).resolves.toEqual([{ id, name: 'Anna', activityStarts: [10] }])
      await expect(activities.getActivity(activity)).resolves.toMatchObject(withNames(['Anna']))
    })

    test('in one transaction: a merge that fails keeps both names and every link', async () => {
      const activity = await savedWith(['Anna', 'Ana'], 10)
      const before = await repository.list()
      mockDatabase.sqlite.exec(`CREATE TRIGGER refuse BEFORE DELETE ON ${table} BEGIN SELECT RAISE(ABORT, 'refused'); END`)

      await expect(repository.merge(await idOf('Anna'), await idOf('Ana'))).rejects.toThrow()

      await expect(repository.list()).resolves.toEqual(before)
      await expect(activities.getActivity(activity)).resolves.toMatchObject(withNames(['Ana', 'Anna']))
    })
  })

  describe('deleting one', () => {
    test('removes it and its links, keeps the activities, with their other names, and counts them', async () => {
      const first = await savedWith(['Ana', 'Ben'], 10)
      const second = await savedWith(['Ana'], 20)

      await expect(repository.remove(await idOf('Ana'))).resolves.toBe(2)

      await expect(repository.list()).resolves.toMatchObject([{ name: 'Ben', activityStarts: [10] }])
      await expect(activities.getActivity(first)).resolves.toMatchObject(withNames(['Ben']))
      await expect(activities.getActivity(second)).resolves.toMatchObject(withNames([]))
    })

    test('removes its links and itself in one transaction: a delete that fails keeps both', async () => {
      const id = await savedWith(['Ana'], 10)
      mockDatabase.sqlite.exec(`CREATE TRIGGER refuse BEFORE DELETE ON ${table} BEGIN SELECT RAISE(ABORT, 'refused'); END`)

      await expect(repository.remove(await idOf('Ana'))).rejects.toThrow()

      await expect(activities.getActivity(id)).resolves.toMatchObject(withNames(['Ana']))
    })
  })
})

describe('the companions and the tags side by side', () => {
  const companions = sqliteNamesRepository('companions')
  const tags = sqliteNamesRepository('tags')

  async function savedWith(people: string[], tagged: string[], startedAt: number): Promise<number> {
    return activities.saveActivity(await activities.startSession(startedAt, 'hike', []), { ...INPUT, people, tags: tagged, startedAt })
  }

  const namesOf = async (repository: typeof companions) =>
    (await repository.list()).map(({ name, activityStarts }) => ({ name, starts: [...activityStarts].sort() }))

  const listed = async () => ({ companions: await namesOf(companions), tags: await namesOf(tags) })

  const idOf = async (repository: typeof companions, name: string) => (await repository.list()).find((use) => use.name === name)!.id

  test('one save stores the people as companions and the tags as tags, each read back in its own field', async () => {
    const id = await savedWith(['Ana', 'Ben'], ['sunrise', 'snow'], 10)

    await expect(activities.getActivity(id)).resolves.toMatchObject({ people: ['Ana', 'Ben'], tags: ['snow', 'sunrise'] })
    await expect(listed()).resolves.toEqual({
      companions: [{ name: 'Ana', starts: [10] }, { name: 'Ben', starts: [10] }],
      tags: [{ name: 'snow', starts: [10] }, { name: 'sunrise', starts: [10] }],
    })
  })

  test('the same name given as a companion and as a tag is two rows, one of each', async () => {
    const id = await savedWith(['Snow'], ['snow'], 10)

    await expect(activities.getActivity(id)).resolves.toMatchObject({ people: ['Snow'], tags: ['snow'] })
    await expect(listed()).resolves.toEqual({ companions: [{ name: 'Snow', starts: [10] }], tags: [{ name: 'snow', starts: [10] }] })
  })

  test('renaming a tag leaves the companion of the same name as it was', async () => {
    await savedWith(['snow'], ['snow'], 10)

    await expect(tags.rename(await idOf(tags, 'snow'), 'Snow')).resolves.toEqual({ kind: 'renamed' })

    await expect(listed()).resolves.toEqual({ companions: [{ name: 'snow', starts: [10] }], tags: [{ name: 'Snow', starts: [10] }] })
  })

  test('renaming a companion onto a name only a tag holds renames it', async () => {
    await savedWith(['Ana'], ['sunrise'], 10)

    await expect(companions.rename(await idOf(companions, 'Ana'), 'Sunrise')).resolves.toEqual({ kind: 'renamed' })

    await expect(listed()).resolves.toEqual({ companions: [{ name: 'Sunrise', starts: [10] }], tags: [{ name: 'sunrise', starts: [10] }] })
  })

  test('merging two tags leaves the companions as they were', async () => {
    await savedWith(['Ana', 'Anna'], ['snow', 'snowy'], 10)

    await tags.merge(await idOf(tags, 'snowy'), await idOf(tags, 'snow'))

    await expect(listed()).resolves.toEqual({
      companions: [{ name: 'Ana', starts: [10] }, { name: 'Anna', starts: [10] }],
      tags: [{ name: 'snow', starts: [10] }],
    })
  })

  test('deleting a companion leaves the tags as they were', async () => {
    const id = await savedWith(['Ana'], ['Ana'], 10)

    await expect(companions.remove(await idOf(companions, 'Ana'))).resolves.toBe(1)

    await expect(activities.getActivity(id)).resolves.toMatchObject({ people: [], tags: ['Ana'] })
    await expect(listed()).resolves.toEqual({ companions: [], tags: [{ name: 'Ana', starts: [10] }] })
  })

  test("deleting the activity removes both kinds of links, and keeps the companions and the tags", async () => {
    const id = await savedWith(['Ana'], ['sunrise'], 10)
    const kept = await savedWith(['Ana'], ['sunrise'], 20)

    await activities.deleteActivity(id)

    await expect(listed()).resolves.toEqual({ companions: [{ name: 'Ana', starts: [20] }], tags: [{ name: 'sunrise', starts: [20] }] })
    await expect(activities.getActivity(kept)).resolves.toMatchObject({ people: ['Ana'], tags: ['sunrise'] })
  })
})
