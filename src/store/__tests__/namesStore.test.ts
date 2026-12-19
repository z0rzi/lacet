jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))
jest.mock('../../data/namedLinks', () => {
  const repositories = new Map<string, object>()
  return {
    namesRepository: (pair: string) => {
      if (!repositories.has(pair)) repositories.set(pair, { list: jest.fn(), rename: jest.fn(), merge: jest.fn(), remove: jest.fn() })
      return repositories.get(pair)
    },
  }
})
jest.mock('../../data/activities', () => ({ activitiesRepository: { listOverviewRows: jest.fn(async () => []) } }))

import { namesRepository, type NamedUses } from '../../data/namedLinks'
import type { NamedLinksPairCode } from '../../fields/storedFields'
import { logEvent } from '../../log'
import { useActivitiesStore } from '../activitiesStore'
import { NAMES_STORES } from '../namesStore'

// Each pair's log lines, word for word.
const LINES: Record<NamedLinksPairCode, { renamed: string; merged: string; deleted: string; loadFailed: string }> = {
  companions: {
    renamed: 'companion renamed',
    merged: 'companions merged',
    deleted: 'companion deleted',
    loadFailed: 'loading the companions failed',
  },
  tags: {
    renamed: 'tag renamed',
    merged: 'tags merged',
    deleted: 'tag deleted',
    loadFailed: 'loading the tags failed',
  },
}

const ana: NamedUses = { id: 1, name: 'Ana', activityStarts: [10, 20] }
const ben: NamedUses = { id: 2, name: 'Ben', activityStarts: [] }
const anna: NamedUses = { id: 3, name: 'Anna', activityStarts: [30] }

const settled = () => new Promise((resolve) => setImmediate(resolve))

describe.each(Object.entries(LINES) as [NamedLinksPairCode, (typeof LINES)[NamedLinksPairCode]][])("the %s' store", (pair, lines) => {
  const store = NAMES_STORES[pair]
  const repository = namesRepository(pair) as jest.Mocked<ReturnType<typeof namesRepository>>

  beforeEach(async () => {
    useActivitiesStore.setState({ activities: [], version: 0 })
    await settled()
    store.setState({ names: [], loaded: false })
    jest.clearAllMocks()
  })

  test('loads each name with its id, name and the starts of its activities', async () => {
    repository.list.mockResolvedValue([ana, ben])
    await store.getState().loadNames()
    expect(store.getState().names).toEqual([ana, ben])
    expect(store.getState().loaded).toBe(true)
  })

  test("reloads whenever the activities store's version changes", async () => {
    repository.list.mockResolvedValue([ana])
    useActivitiesStore.setState({ version: 1 })
    await settled()
    expect(store.getState().names).toEqual([ana])
  })

  test('does not reload when the activities change nothing of their version', async () => {
    useActivitiesStore.setState({ activities: [] })
    await settled()
    expect(repository.list).not.toHaveBeenCalled()
  })

  test('a failed load keeps the previous list and reaches its caller', async () => {
    store.setState({ names: [ana] })
    repository.list.mockRejectedValue(new TypeError('disk'))
    await expect(store.getState().loadNames()).rejects.toThrow('disk')
    expect(store.getState().names).toEqual([ana])
    expect(store.getState().loaded).toBe(false)
  })

  test('a reload that follows the activities and fails keeps the previous list and logs a warn line', async () => {
    store.setState({ names: [ana] })
    repository.list.mockRejectedValue(new TypeError('disk'))
    useActivitiesStore.setState({ version: 1 })
    await settled()
    expect(store.getState().names).toEqual([ana])
    expect(logEvent).toHaveBeenCalledWith('warn', 'settings', lines.loadFailed, { errorClass: 'TypeError' })
  })

  describe('renaming a name', () => {
    test('renames it, republishes the activities, which reloads the names, and logs its id', async () => {
      store.setState({ names: [anna] })
      repository.rename.mockResolvedValue({ kind: 'renamed' })
      repository.list.mockResolvedValue([{ ...anna, name: 'Ana' }])

      await expect(store.getState().rename(3, 'Ana')).resolves.toEqual({ kind: 'renamed' })
      await settled()

      expect(repository.rename).toHaveBeenCalledWith(3, 'Ana')
      expect(useActivitiesStore.getState().version).toBe(1)
      expect(store.getState().names).toEqual([{ ...anna, name: 'Ana' }])
      expect(logEvent).toHaveBeenCalledWith('info', 'settings', lines.renamed, { id: 3 })
    })

    test("onto another's name answers it, and changes and logs nothing", async () => {
      store.setState({ names: [ana, anna] })
      repository.rename.mockResolvedValue({ kind: 'taken', id: 1 })

      await expect(store.getState().rename(3, 'ana')).resolves.toEqual({ kind: 'taken', id: 1 })
      await settled()

      expect(useActivitiesStore.getState().version).toBe(0)
      expect(store.getState().names).toEqual([ana, anna])
      expect(logEvent).not.toHaveBeenCalled()
    })
  })

  test('merging a name merges it, republishes the activities, and logs both ids and the count', async () => {
    store.setState({ names: [ana, anna] })
    repository.merge.mockResolvedValue(1)
    repository.list.mockResolvedValue([ana])

    await store.getState().merge(3, 1)
    await settled()

    expect(repository.merge).toHaveBeenCalledWith(3, 1)
    expect(useActivitiesStore.getState().version).toBe(1)
    expect(store.getState().names).toEqual([ana])
    expect(logEvent).toHaveBeenCalledWith('info', 'settings', lines.merged, { fromId: 3, intoId: 1, activities: 1 })
  })

  test('removing a name deletes it, then republishes the activities, which reloads the names, and logs its id and count', async () => {
    store.setState({ names: [ana, ben] })
    repository.remove.mockResolvedValue(2)
    repository.list.mockResolvedValue([ben])
    await store.getState().remove(1)
    await settled()
    expect(repository.remove).toHaveBeenCalledWith(1)
    expect(useActivitiesStore.getState().version).toBe(1)
    expect(store.getState().names).toEqual([ben])
    expect(logEvent).toHaveBeenCalledWith('info', 'settings', lines.deleted, { id: 1, activities: 2 })
  })

  describe('a change that fails', () => {
    test.each([
      ['renaming', () => store.getState().rename(1, 'Anna'), () => repository.rename],
      ['merging', () => store.getState().merge(1, 2), () => repository.merge],
      ['deleting', () => store.getState().remove(1), () => repository.remove],
    ] as const)('%s reaches its caller, and keeps the list and the activities', async (_, change, write) => {
      store.setState({ names: [ana, ben] })
      write().mockRejectedValue(new TypeError('disk'))

      await expect(change()).rejects.toThrow('disk')
      await settled()

      expect(useActivitiesStore.getState().version).toBe(0)
      expect(store.getState().names).toEqual([ana, ben])
      expect(logEvent).not.toHaveBeenCalledWith('info', expect.anything(), expect.anything(), expect.anything())
    })
  })
})
