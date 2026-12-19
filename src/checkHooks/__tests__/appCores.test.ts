jest.mock('../../log', () => ({
  ...jest.requireActual('../../log/errorClass'),
  ...jest.requireActual('../../log/launchDetail'),
  logEvent: jest.fn(),
}))
jest.mock('../../data/trails', () => ({ trailsRepository: {} }))
jest.mock('../../data/activities', () => ({ activitiesRepository: {} }))
jest.mock('../../data/namedLinks', () => {
  const repositories = { companions: { list: jest.fn() }, tags: { list: jest.fn() } }
  return { namesRepository: (pair: keyof typeof repositories) => repositories[pair] }
})
jest.mock('../../store/loggedNameChanges', () => {
  const changes = { remove: jest.fn(async () => {}) }
  return { loggedNameChanges: jest.fn(() => changes) }
})
jest.mock('../../recording/mapRecording', () => ({ ...jest.requireActual('../../recording/mapRecording'), saveRecording: jest.fn(async () => 31) }))
jest.mock('../../../modules/check-hooks', () => ({ hookFolder: jest.fn() }))
jest.mock('../../trails/deleteTrail', () => ({ deleteTrail: jest.fn(async () => ({ wasRecordedAlong: false })) }))
jest.mock('../../activities/deleteActivity', () => ({ deleteActivity: jest.fn(async () => {}) }))
jest.mock('../../trails/importTrail', () => ({ importTrail: jest.fn(async () => ({ ok: true, id: 31 })) }))
// The snapshot's files are native: the hook folder, the database engine, the app's storage.
jest.mock('../snapshot', () => ({ takeSnapshot: jest.fn() }))
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '1.0.0', extra: { build: { commit: 'c7f942b', uncommitted: '', fingerprint: '5f0c1a2b' } } } },
}))

import { hookFolder } from '../../../modules/check-hooks'
import { deleteActivity } from '../../activities/deleteActivity'
import type { OfflineController } from '../../map/provider/types'
import { deleteTrail } from '../../trails/deleteTrail'
import { importTrail } from '../../trails/importTrail'
import { useOfflineStore } from '../../map/offline/offlineStore'
import { useRecordingStore } from '../../recording/recordingStore'
import { namesRepository } from '../../data/namedLinks'
import { loggedNameChanges } from '../../store/loggedNameChanges'
import { useActivitiesStore } from '../../store/activitiesStore'
import { NAMES_STORES } from '../../store/namesStore'
import { useMapStore } from '../../store/mapStore'
import { useTrailsStore } from '../../store/trailsStore'
import { appCores, loadingNow } from '../appCores'

const controller: OfflineController = {
  downloadPack: async () => {},
  resumePack: async () => {},
  deletePack: async () => {},
  listPacks: async () => [],
  subscribe: () => () => {},
}
const cores = appCores(controller)

const session = { id: 4, startedAt: 1, linkedTrailId: null, pausedAt: 9, pausedMs: 0, currentSegment: 0, segmentStartedAt: 1, sport: 'hike' as const }

beforeEach(() => {
  useMapStore.setState({ selection: null, followMode: 'off', launchMount: Symbol('launch mount') })
  useRecordingStore.setState({ session: null, resumeSettled: true })
  useTrailsStore.setState({ loaded: true })
  useActivitiesStore.setState({ loaded: true })
  NAMES_STORES.companions.setState({ loaded: true })
  NAMES_STORES.tags.setState({ loaded: true })
  useOfflineStore.setState({ loaded: true })
})

describe("the app's state, read for the state hook", () => {
  it('reads the selection, the modes, the phase and the build', () => {
    useMapStore.setState({ selection: { kind: 'activity', id: 3 }, followMode: 'positionAndBearing' })
    expect(cores.readState()).toEqual({
      selection: { kind: 'activity', id: 3 },
      mapMode: 'activity',
      followMode: 'positionAndBearing',
      recording: 'idle',
      build: { commit: 'c7f942b', uncommitted: '', fingerprint: '5f0c1a2b' },
    })
  })

  it('reads a paused recording as the map in recording mode', () => {
    useMapStore.setState({ selection: { kind: 'trail', id: 2 } })
    useRecordingStore.setState({ session })
    expect(cores.readState()).toMatchObject({ mapMode: 'recording', recording: 'paused', selection: { kind: 'trail', id: 2 } })
  })
})

describe("the write hooks' cores, bound to the app's", () => {
  it("deletes a trail with the map's offline controller, an activity on its own", async () => {
    await cores.deleteItem('trail', 5)
    await cores.deleteItem('activity', 12)
    expect(deleteTrail).toHaveBeenCalledWith(controller, 5)
    expect(deleteActivity).toHaveBeenCalledWith(12)
  })

  it('deletes a companion as the People page does', async () => {
    await cores.deleteItem('companion', 4)
    expect(loggedNameChanges).toHaveBeenCalledWith('companions')
    expect(loggedNameChanges('companions').remove).toHaveBeenCalledWith(4)
  })

  it('deletes a tag as the Tags page does', async () => {
    await cores.deleteItem('tag', 6)
    expect(loggedNameChanges).toHaveBeenCalledWith('tags')
    expect(loggedNameChanges('tags').remove).toHaveBeenCalledWith(6)
  })

  it('saves a recording, then reads the companions and the tags it named, so cleanup finds them', async () => {
    NAMES_STORES.companions.setState({ names: [] })
    NAMES_STORES.tags.setState({ names: [] })
    jest.mocked(namesRepository('companions').list).mockResolvedValue([{ id: 4, name: 'DEVCHECK Ana', activityStarts: [1] }])
    jest.mocked(namesRepository('tags').list).mockResolvedValue([{ id: 6, name: 'DEVCHECK snow', activityStarts: [1] }])
    const recording = { session, segments: [] }
    const fields = { name: 'DEVCHECK climb', sport: 'hike' as const, effort: null, rating: null, weather: null, comments: null, people: ['DEVCHECK Ana'], tags: ['DEVCHECK snow'] }
    await expect(cores.saveRecording(recording, fields)).resolves.toBe(31)
    expect(cores.listed('companion')).toMatchObject([{ id: 4, name: 'DEVCHECK Ana' }])
    expect(cores.listed('tag')).toMatchObject([{ id: 6, name: 'DEVCHECK snow' }])
  })

  it.each(['companions', 'tags'] as const)('fails a save whose %s cannot be read, rather than letting cleanup read an old list', async (pair) => {
    jest.mocked(namesRepository('companions').list).mockResolvedValue([])
    jest.mocked(namesRepository('tags').list).mockResolvedValue([])
    jest.mocked(namesRepository(pair).list).mockRejectedValue(new Error('disk'))
    const recording = { session, segments: [] }
    await expect(cores.saveRecording(recording, { name: 'DEVCHECK climb', sport: 'hike', effort: null, rating: null, weather: null, comments: null, people: [], tags: [] })).rejects.toThrow('disk')
  })

  it('imports a file of the hook folder by its URI', async () => {
    jest.mocked(hookFolder).mockReturnValue('/storage/emulated/0/Android/data/com.zorzi.onfootrn/files/hooks')
    await expect(cores.importTrail({ file: 'import.gpx', name: 'DEVCHECK climb', difficulty: 'hard', sport: 'run' })).resolves.toEqual({ ok: true, id: 31 })
    expect(importTrail).toHaveBeenCalledWith({
      uri: 'file:///storage/emulated/0/Android/data/com.zorzi.onfootrn/files/hooks/import.gpx',
      name: 'DEVCHECK climb',
      difficulty: 'hard',
      sport: 'run',
    })
  })

  it('fails an import while shared storage is unmounted', async () => {
    jest.mocked(hookFolder).mockReturnValue(null)
    await expect(cores.importTrail({ file: 'import.gpx', name: 'DEVCHECK climb', difficulty: 'hard', sport: 'hike' })).rejects.toThrow(
      'the hook folder is unavailable: shared storage is not mounted',
    )
  })
})

describe('the recording live, read for the recording guards', () => {
  it('is none while idle', () => {
    expect(cores.liveSession()).toBeNull()
  })

  it.each([
    ['paused', 9, true],
    ['recording', null, false],
  ])('reads a %s session by its id', (_, pausedAt, paused) => {
    useRecordingStore.setState({ session: { ...session, pausedAt } })
    expect(cores.liveSession()).toEqual({ id: 4, paused })
  })
})

describe('what the app still loads, read from the stores', () => {
  it('is nothing once every store has loaded', () => {
    expect(loadingNow()).toEqual([])
  })

  it('names the stores still loading', () => {
    useMapStore.setState({ launchMount: null })
    useOfflineStore.setState({ loaded: false })
    NAMES_STORES.companions.setState({ loaded: false })
    useRecordingStore.setState({ resumeSettled: false })
    expect(loadingNow()).toEqual(['launch', 'companions', 'offline packs', 'recording'])
  })

  it('names the tags while their store loads', () => {
    NAMES_STORES.tags.setState({ loaded: false })
    expect(loadingNow()).toEqual(['tags'])
  })
})

describe('the items the list hook reads', () => {
  it('are the trails store for trails and the activities store for activities', () => {
    const overview = { metrics: { distanceMeters: 0, durationSeconds: 0, elevationGainMeters: 0, elevationLossMeters: 0 }, createdAt: 1, overviewGeometry: null, start: null }
    useTrailsStore.setState({ trails: [{ ...overview, id: 5, name: 'DEVCHECK climb', difficulty: 'easy', sport: 'hike' }] })
    useActivitiesStore.setState({ activities: [{ ...overview, id: 12, name: 'Sunday walk', effort: 'easy', rating: null, weather: null, sport: 'hike', comments: null, people: [], tags: [], linkedTrailId: null, startedAt: 1 }] })
    expect(cores.listed('trail')).toMatchObject([{ id: 5, name: 'DEVCHECK climb' }])
    expect(cores.listed('activity')).toMatchObject([{ id: 12, name: 'Sunday walk' }])
  })

  it('are the companions store for companions, which cleanup deletes', () => {
    NAMES_STORES.companions.setState({ names: [{ id: 4, name: 'DEVCHECK Ana', activityStarts: [] }] })
    expect(cores.listed('companion')).toMatchObject([{ id: 4, name: 'DEVCHECK Ana' }])
  })

  it('are the tags store for tags, which cleanup deletes', () => {
    NAMES_STORES.tags.setState({ names: [{ id: 6, name: 'DEVCHECK snow', activityStarts: [] }] })
    expect(cores.listed('tag')).toMatchObject([{ id: 6, name: 'DEVCHECK snow' }])
  })
})
