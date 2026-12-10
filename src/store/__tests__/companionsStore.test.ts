jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))
jest.mock('../../data/companions', () => ({
  companionsRepository: { listCompanions: jest.fn(), renameCompanion: jest.fn(), mergeCompanions: jest.fn(), deleteCompanion: jest.fn() },
}))
jest.mock('../../data/activities', () => ({ activitiesRepository: { listOverviewRows: jest.fn(async () => []) } }))

import { companionsRepository, type NamedUses } from '../../data/companions'
import { logEvent } from '../../log'
import { useActivitiesStore } from '../activitiesStore'
import { useCompanionsStore } from '../companionsStore'

const repository = companionsRepository as jest.Mocked<typeof companionsRepository>

const ana: NamedUses = { id: 1, name: 'Ana', activityStarts: [10, 20] }
const ben: NamedUses = { id: 2, name: 'Ben', activityStarts: [] }

const settled = () => new Promise((resolve) => setImmediate(resolve))

beforeEach(async () => {
  useActivitiesStore.setState({ activities: [], version: 0 })
  await settled()
  useCompanionsStore.setState({ companions: [], loaded: false })
  jest.clearAllMocks()
})

test('loads each companion with its id, name and the starts of its activities', async () => {
  repository.listCompanions.mockResolvedValue([ana, ben])
  await useCompanionsStore.getState().loadCompanions()
  expect(useCompanionsStore.getState().companions).toEqual([ana, ben])
  expect(useCompanionsStore.getState().loaded).toBe(true)
})

test("reloads whenever the activities store's version changes", async () => {
  repository.listCompanions.mockResolvedValue([ana])
  useActivitiesStore.setState({ version: 1 })
  await settled()
  expect(useCompanionsStore.getState().companions).toEqual([ana])
})

test('does not reload when the activities change nothing of their version', async () => {
  useActivitiesStore.setState({ activities: [] })
  await settled()
  expect(repository.listCompanions).not.toHaveBeenCalled()
})

test('a failed load keeps the previous list and reaches its caller', async () => {
  useCompanionsStore.setState({ companions: [ana] })
  repository.listCompanions.mockRejectedValue(new TypeError('disk'))
  await expect(useCompanionsStore.getState().loadCompanions()).rejects.toThrow('disk')
  expect(useCompanionsStore.getState().companions).toEqual([ana])
  expect(useCompanionsStore.getState().loaded).toBe(false)
})

test('a reload that follows the activities and fails keeps the previous list and logs a warn line', async () => {
  useCompanionsStore.setState({ companions: [ana] })
  repository.listCompanions.mockRejectedValue(new TypeError('disk'))
  useActivitiesStore.setState({ version: 1 })
  await settled()
  expect(useCompanionsStore.getState().companions).toEqual([ana])
  expect(logEvent).toHaveBeenCalledWith('warn', 'settings', 'loading the companions failed', { errorClass: 'TypeError' })
})

const anna: NamedUses = { id: 3, name: 'Anna', activityStarts: [30] }

describe('renaming a companion', () => {
  test('renames it, republishes the activities, which reloads the companions, and logs its id', async () => {
    useCompanionsStore.setState({ companions: [anna] })
    repository.renameCompanion.mockResolvedValue({ kind: 'renamed' })
    repository.listCompanions.mockResolvedValue([{ ...anna, name: 'Ana' }])

    await expect(useCompanionsStore.getState().renameCompanion(3, 'Ana')).resolves.toEqual({ kind: 'renamed' })
    await settled()

    expect(repository.renameCompanion).toHaveBeenCalledWith(3, 'Ana')
    expect(useActivitiesStore.getState().version).toBe(1)
    expect(useCompanionsStore.getState().companions).toEqual([{ ...anna, name: 'Ana' }])
    expect(logEvent).toHaveBeenCalledWith('info', 'settings', 'companion renamed', { id: 3 })
  })

  test("onto another's name answers it, and changes and logs nothing", async () => {
    useCompanionsStore.setState({ companions: [ana, anna] })
    repository.renameCompanion.mockResolvedValue({ kind: 'taken', id: 1 })

    await expect(useCompanionsStore.getState().renameCompanion(3, 'ana')).resolves.toEqual({ kind: 'taken', id: 1 })
    await settled()

    expect(useActivitiesStore.getState().version).toBe(0)
    expect(useCompanionsStore.getState().companions).toEqual([ana, anna])
    expect(logEvent).not.toHaveBeenCalled()
  })
})

test('merging a companion merges it, republishes the activities, and logs both ids and the count', async () => {
  useCompanionsStore.setState({ companions: [ana, anna] })
  repository.mergeCompanions.mockResolvedValue(1)
  repository.listCompanions.mockResolvedValue([ana])

  await useCompanionsStore.getState().mergeCompanions(3, 1)
  await settled()

  expect(repository.mergeCompanions).toHaveBeenCalledWith(3, 1)
  expect(useActivitiesStore.getState().version).toBe(1)
  expect(useCompanionsStore.getState().companions).toEqual([ana])
  expect(logEvent).toHaveBeenCalledWith('info', 'settings', 'companions merged', { fromId: 3, intoId: 1, activities: 1 })
})

test('removing a companion deletes it, then republishes the activities, which reloads the companions, and logs its id and count', async () => {
  useCompanionsStore.setState({ companions: [ana, ben] })
  repository.deleteCompanion.mockResolvedValue(2)
  repository.listCompanions.mockResolvedValue([ben])
  await useCompanionsStore.getState().removeCompanion(1)
  await settled()
  expect(repository.deleteCompanion).toHaveBeenCalledWith(1)
  expect(useActivitiesStore.getState().version).toBe(1)
  expect(useCompanionsStore.getState().companions).toEqual([ben])
  expect(logEvent).toHaveBeenCalledWith('info', 'settings', 'companion deleted', { id: 1, activities: 2 })
})

describe('a change that fails', () => {
  test.each([
    ['renaming', () => useCompanionsStore.getState().renameCompanion(1, 'Anna'), () => repository.renameCompanion],
    ['merging', () => useCompanionsStore.getState().mergeCompanions(1, 2), () => repository.mergeCompanions],
    ['deleting', () => useCompanionsStore.getState().removeCompanion(1), () => repository.deleteCompanion],
  ] as const)('%s reaches its caller, and keeps the list and the activities', async (_, change, write) => {
    useCompanionsStore.setState({ companions: [ana, ben] })
    write().mockRejectedValue(new TypeError('disk'))

    await expect(change()).rejects.toThrow('disk')
    await settled()

    expect(useActivitiesStore.getState().version).toBe(0)
    expect(useCompanionsStore.getState().companions).toEqual([ana, ben])
    expect(logEvent).not.toHaveBeenCalledWith('info', expect.anything(), expect.anything(), expect.anything())
  })
})
