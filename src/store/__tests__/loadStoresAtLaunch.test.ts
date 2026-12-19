jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))
jest.mock('../../data/trails', () => ({ trailsRepository: { listOverviewRows: jest.fn() } }))
jest.mock('../../data/activities', () => ({ activitiesRepository: { listOverviewRows: jest.fn() } }))
jest.mock('../../data/namedLinks', () => {
  const repositories = new Map<string, object>()
  return {
    namesRepository: (pair: string) => {
      if (!repositories.has(pair)) repositories.set(pair, { list: jest.fn() })
      return repositories.get(pair)
    },
  }
})

import { loadStoresAtLaunch } from '../loadStoresAtLaunch'
import { useTrailsStore } from '../trailsStore'
import { useActivitiesStore } from '../activitiesStore'
import { TrailOverviewRow, trailsRepository } from '../../data/trails'
import { ActivityOverviewRow, activitiesRepository } from '../../data/activities'
import { namesRepository, type NamedUses } from '../../data/namedLinks'
import { NAMES_STORES } from '../namesStore'
import { logEvent } from '../../log'

const trailsRepo = trailsRepository as jest.Mocked<typeof trailsRepository>
const activitiesRepo = activitiesRepository as jest.Mocked<typeof activitiesRepository>
const companionsRepo = namesRepository('companions') as jest.Mocked<ReturnType<typeof namesRepository>>
const tagsRepo = namesRepository('tags') as jest.Mocked<ReturnType<typeof namesRepository>>

const trail: TrailOverviewRow = {
  id: 1, name: 'T1', difficulty: 'easy', sport: 'hike',
  metrics: { distanceMeters: 0, elevationGainMeters: 0, elevationLossMeters: 0 }, createdAt: 1,
  overviewGeometry: null, start: null,
}
const activity: ActivityOverviewRow = {
  id: 2, name: 'A2', effort: 'easy', rating: null, weather: null, sport: 'hike', comments: null, people: [], tags: [],
  metrics: { distanceMeters: 0, durationSeconds: 0, elevationGainMeters: 0, elevationLossMeters: 0 },
  linkedTrailId: null, startedAt: 2, createdAt: 2, overviewGeometry: null, start: null,
}

const companion: NamedUses = { id: 3, name: 'Ana', activityStarts: [2] }
const tag: NamedUses = { id: 3, name: 'sunrise', activityStarts: [2] }

beforeEach(() => {
  jest.clearAllMocks()
  useTrailsStore.setState({ trails: [], version: 0 })
  useActivitiesStore.setState({ activities: [], version: 0 })
  NAMES_STORES.companions.setState({ names: [] })
  NAMES_STORES.tags.setState({ names: [] })
  companionsRepo.list.mockResolvedValue([companion])
  tagsRepo.list.mockResolvedValue([tag])
})

test('the launch load fills every store', async () => {
  trailsRepo.listOverviewRows.mockResolvedValue([trail])
  activitiesRepo.listOverviewRows.mockResolvedValue([activity])
  await loadStoresAtLaunch()
  expect(useTrailsStore.getState().trails).toEqual([trail])
  expect(useActivitiesStore.getState().activities).toEqual([activity])
  expect(NAMES_STORES.companions.getState().names).toEqual([companion])
  expect(NAMES_STORES.tags.getState().names).toEqual([tag])
})

test('a store failing to load is logged and the other still loads', async () => {
  trailsRepo.listOverviewRows.mockRejectedValue(new Error('db'))
  activitiesRepo.listOverviewRows.mockResolvedValue([activity])
  await expect(loadStoresAtLaunch()).resolves.toBeUndefined()
  expect(useActivitiesStore.getState().activities).toEqual([activity])
  expect(logEvent).toHaveBeenCalledWith('warn', 'map', 'loading the trails at launch failed', { errorClass: 'Error' })
})

test("the companions failing to load are logged by name, and the other stores still load", async () => {
  trailsRepo.listOverviewRows.mockResolvedValue([trail])
  activitiesRepo.listOverviewRows.mockResolvedValue([activity])
  companionsRepo.list.mockRejectedValue(new TypeError('db'))
  await expect(loadStoresAtLaunch()).resolves.toBeUndefined()
  expect(useTrailsStore.getState().trails).toEqual([trail])
  expect(logEvent).toHaveBeenCalledWith('warn', 'map', 'loading the companions at launch failed', { errorClass: 'TypeError' })
})

test('the tags failing to load are logged by name, and the companions still load', async () => {
  trailsRepo.listOverviewRows.mockResolvedValue([trail])
  activitiesRepo.listOverviewRows.mockResolvedValue([activity])
  tagsRepo.list.mockRejectedValue(new TypeError('db'))
  await expect(loadStoresAtLaunch()).resolves.toBeUndefined()
  expect(NAMES_STORES.companions.getState().names).toEqual([companion])
  expect(logEvent).toHaveBeenCalledWith('warn', 'map', 'loading the tags at launch failed', { errorClass: 'TypeError' })
})
