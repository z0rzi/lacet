import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { openDatabaseFile, openInMemory } from '../../data/db/__tests__/support/realDatabase'
import type { MapProvider, OfflineController } from '../../map/provider/types'
import { fileSystemOnDisk } from './support/fileSystemOnDisk'

let mockRoot: string
let mockStorageMounted: boolean
let mockFailingWrite: boolean
let mockRestart: () => void
// Whether the phone is plugged in, as Android tells the app.
let mockPluggedIn: () => boolean | null
// What the app publishes, and whether the copy is still open, each time it stops the fake position.
const mockMockStops: { side: unknown; copyOpen: boolean }[] = []
let mockStopMock: () => boolean
let mockAppState: 'active' | 'background'
const mockAppStateListeners = new Set<(state: string) => void>()
const mockToasts: string[] = []
const mockOpened: DatabaseSync[] = []
const mockStored = new Map<string, string>()
const mockFileSystem = fileSystemOnDisk
const mockOpenBytes = openInMemory
const mockOpen = (name: string, directory: string | undefined) => {
  const path = join(directory ?? join(mockRoot, 'SQLite'), name)
  mkdirSync(dirname(path), { recursive: true })
  const { sqlite, client } = openDatabaseFile(path)
  mockOpened.push(sqlite)
  return client
}

jest.mock('expo', () => ({ reloadAppAsync: async () => mockRestart() }))
jest.mock('expo-sqlite', () => ({
  openDatabaseSync: (name: string, _options: unknown, directory?: string) => mockOpen(name, directory),
  deserializeDatabaseSync: (bytes: Uint8Array) => mockOpenBytes(bytes).client,
}))
jest.mock('expo-file-system', () => mockFileSystem(() => mockRoot))
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: async (key: string) => mockStored.get(key) ?? null,
  setItem: async (key: string, text: string) => void mockStored.set(key, text),
  removeItem: async (key: string) => void mockStored.delete(key),
  getAllKeys: async () => [...mockStored.keys()],
  multiGet: async (keys: string[]) => keys.map((key) => [key, mockStored.get(key) ?? null]),
  multiSet: async (entries: [string, string][]) => {
    if (mockFailingWrite) throw new Error('database or disk is full')
    for (const [key, text] of entries) mockStored.set(key, text)
  },
  multiRemove: async (keys: string[]) => keys.forEach((key) => mockStored.delete(key)),
}))
jest.mock('../../../modules/check-hooks', () => ({ hookFolder: () => (mockStorageMounted ? `${mockRoot}/hooks` : null), pluggedIn: () => mockPluggedIn(), stopMockPosition: () => mockStopMock() }))
jest.mock('../../components/toast', () => ({ showToast: (message: string) => mockToasts.push(message) }))
jest.mock('react-native', () => {
  const actual = jest.requireActual('react-native')
  const descriptors = Object.getOwnPropertyDescriptors(actual)
  descriptors.AppState = {
    enumerable: true,
    configurable: true,
    value: {
      get currentState() {
        return mockAppState
      },
      addEventListener: (type: string, listener: (state: string) => void) => {
        if (type === 'change') mockAppStateListeners.add(listener)
        return { remove: () => mockAppStateListeners.delete(listener) }
      },
    },
  }
  return Object.create(Object.getPrototypeOf(actual), descriptors)
})
jest.mock('../../location', () => ({ stopBackgroundTracking: jest.fn(async () => true) }))
jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))

const flagBefore = process.env.EXPO_PUBLIC_DEBUG_CHECK_HOOKS
const START = 1787400000000

// The phone's offline maps, by pack id, in the one store both sides share and every launch finds
// again. The value says which download made the map.
const phoneMaps = new Map<string, string>()
// What the map SDK does at the next calls: its delete answers a success it did not have.
let deletesFail: boolean
let listingFails: boolean
let downloading: string
const mapSdk: OfflineController = {
  downloadPack: async ({ id }) => void phoneMaps.set(id, downloading),
  deletePack: async (id) => {
    if (!deletesFail) phoneMaps.delete(id)
  },
  resumePack: async (id) => void phoneMaps.set(id, `${phoneMaps.get(id)}, resumed`),
  listPacks: async () => {
    if (listingFails) throw new Error('tile store unavailable')
    return [...phoneMaps.keys()].map((id) => ({ id, state: 'complete' as const, percentage: 100, sizeBytes: 1 }))
  },
  subscribe: () => () => {},
}
const map = (id: string) => ({ id, styleUrl: 'u', bounds: [[1, 1], [0, 0]] as [[number, number], [number, number]], minZoom: 10, maxZoom: 16 })
const SETTINGS = {
  'onfoot-map': JSON.stringify({ state: { selection: null, lastCamera: { center: [6.89, 45.98], zoom: 14, heading: 0, pitch: 0 } }, version: 0 }),
  'onfoot-preferences': JSON.stringify({ state: { lastSport: 'run' }, version: 0 }),
  'onfoot-agent-session': '42',
}

// A launch of the app: its modules loaded afresh over what the phone's storage holds, in a build with
// the check hooks.
function launch() {
  let app!: ReturnType<typeof modules>
  const modules = () => {
    /* eslint-disable @typescript-eslint/no-require-imports -- jest.isolateModules needs a synchronous load, and this jest setup rejects dynamic import() */
    const { openedSide } = require('../../data/side/openedSide') as typeof import('../../data/side/openedSide')
    const { activitiesRepository } = require('../../data/activities') as typeof import('../../data/activities')
    const { trailsRepository } = require('../../data/trails') as typeof import('../../data/trails')
    const { settingsStorage } = require('../../data/settings/settingsStorage') as typeof import('../../data/settings/settingsStorage')
    const { useRecordingStore } = require('../../recording/recordingStore') as typeof import('../../recording/recordingStore')
    const { useMapStore } = require('../../store/mapStore') as typeof import('../../store/mapStore')
    const { makeCheckCopy } = require('../makeCopy') as typeof import('../makeCopy')
    const { goBackToOwnersData } = require('../goBack') as typeof import('../goBack')
    const { restartOnOtherSide } = require('../restart') as typeof import('../restart')
    const { takePhoneBack } = require('../takePhoneBack') as typeof import('../takePhoneBack')
    const { goBackOnceOpenedUnplugged } = require('../unpluggedOpening') as typeof import('../unpluggedOpening')
    const { agentSessionRecord } = require('../agentSession') as typeof import('../agentSession')
    const { keepSidePublished } = require('../publishedSide') as typeof import('../publishedSide')
    const { keepingOwnersMaps, removeLeftoverMaps } = require('../offlineMaps') as typeof import('../offlineMaps')
    const { useOfflineStore } = require('../../map/offline/offlineStore') as typeof import('../../map/offline/offlineStore')
    const { deleteOldCopies, keptCopyTimes, leftOnCopy, recoverActivity } = require('../keptCopies') as typeof import('../keptCopies')
    const { useActivitiesStore } = require('../../store/activitiesStore') as typeof import('../../store/activitiesStore')
    const { deleteTrail } = require('../../trails/deleteTrail') as typeof import('../../trails/deleteTrail')
    /* eslint-enable @typescript-eslint/no-require-imports */
    const { offline } = keepingOwnersMaps({ offline: mapSdk } as MapProvider)
    return {
      deleteOldCopies, keptCopyTimes, leftOnCopy, recoverActivity, useActivitiesStore, offline, useOfflineStore, deleteTrail: (id: number) => deleteTrail(offline, id), removeLeftoverMaps,
      side: openedSide.name, activitiesRepository, trailsRepository, settingsStorage, useRecordingStore, useMapStore,
      makeCheckCopy: () => makeCheckCopy(offline), restartOnOtherSide, goBackToOwnersData, takePhoneBack, goBackOnceOpenedUnplugged, agentSessionRecord, keepSidePublished, sqlite: mockOpened[mockOpened.length - 1],
    }
  }
  jest.isolateModules(() => {
    app = modules()
  })
  return app
}

// What a launch does once the app has loaded: the recording is known, then the side is published.
function launched() {
  const app = launch()
  app.useRecordingStore.getState().markResumeSettled()
  app.keepSidePublished({ databaseOpened: true })
  return app
}

// Every table of a database file, its internal ones included, with its rows.
function contents(path: string): Record<string, unknown[]> {
  const sqlite = new DatabaseSync(path, { readOnly: true })
  try {
    const tables = sqlite.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all() as { name: string }[]
    return Object.fromEntries(tables.map(({ name }) => [name, sqlite.prepare(`SELECT * FROM "${name}"`).all()]))
  } finally {
    sqlite.close()
  }
}

const ownersFile = () => join(mockRoot, 'SQLite', 'onfoot.db')
const copiesFolder = () => join(mockRoot, 'check-copies')
const copies = () => (existsSync(copiesFolder()) ? readdirSync(copiesFolder()) : [])
const published = (): unknown => JSON.parse(readFileSync(join(mockRoot, 'hooks', 'side.json'), 'utf8'))
const settingsOfOwner = () => Object.fromEntries([...mockStored].filter(([key]) => key in SETTINGS))

const TRAIL = {
  name: 'Col de la Croix', difficulty: 'easy' as const, sport: 'hike' as const, description: null,
  geometry: { segments: [[{ lat: 45.98, lng: 6.89, ele: 1460 }, { lat: 45.99, lng: 6.9, ele: 1500 }]], waypoints: [] },
  metrics: { distanceMeters: 1400, elevationGainMeters: 40, elevationLossMeters: 0 },
}

const recordOn = async (app: ReturnType<typeof launch>, company: readonly string[] = []) => {
  const id = await app.activitiesRepository.startSession(START, 'hike', company)
  await app.activitiesRepository.appendPoints(id, 0, [
    { lat: 45.98, lng: 6.89, ele: 1460, t: START + 1000 },
    { lat: 45.981, lng: 6.891, ele: 1465, t: START + 6000 },
  ])
  app.useRecordingStore.getState().beginSession({ id, startedAt: START, linkedTrailId: null, pausedAt: null, pausedMs: 0, currentSegment: 0, segmentStartedAt: START, sport: 'hike', company })
  return id
}

beforeEach(async () => {
  process.env.EXPO_PUBLIC_DEBUG_CHECK_HOOKS = '1'
  mockRoot = mkdtempSync(join(tmpdir(), 'check-copy-'))
  mkdirSync(join(mockRoot, 'hooks'))
  mockStorageMounted = true
  mockFailingWrite = false
  mockRestart = () => {}
  mockPluggedIn = () => true
  mockAppState = 'active'
  mockAppStateListeners.clear()
  mockToasts.length = 0
  mockMockStops.length = 0
  mockStopMock = () => {
    mockMockStops.push({ side: (published() as { side: unknown }).side, copyOpen: copies().some((name) => name.startsWith('open-')) })
    return true
  }
  mockStored.clear()
  phoneMaps.clear()
  deletesFail = false
  listingFails = false
  downloading = 'the owner'
  for (const [key, text] of Object.entries(SETTINGS)) mockStored.set(key, text)
  const app = launch()
  const trailId = await app.trailsRepository.createTrail(TRAIL)
  app.sqlite.exec(`
    INSERT INTO activities (name, sport, linked_trail_id, geometry, distance_meters, duration_seconds, started_at, ended_at, created_at)
      VALUES ('Sunday walk', 'hike', ${trailId}, '{"segments":[]}', 10, 20, 1, 2, 3);
    INSERT INTO companions (name, name_key) VALUES ('Ana', 'ana');
    INSERT INTO activity_companions (activity_id, companion_id) VALUES (1, 1);
    INSERT INTO tags (name, name_key) VALUES ('sunrise', 'sunrise');
    INSERT INTO activity_tags (activity_id, tag_id) VALUES (1, 1);
    INSERT INTO debug_log (t, level, area, message) VALUES (1, 'info', 'launch', 'cold start');
  `)
})
afterEach(() => {
  for (const sqlite of mockOpened.splice(0)) if (sqlite.isOpen) sqlite.close()
  rmSync(mockRoot, { recursive: true, force: true })
  if (flagBefore === undefined) delete process.env.EXPO_PUBLIC_DEBUG_CHECK_HOOKS
  else process.env.EXPO_PUBLIC_DEBUG_CHECK_HOOKS = flagBefore
})

describe('making the check copy', () => {
  it('has the next launch open a copy that holds every table and every stored setting, the last camera included', async () => {
    const owners = contents(ownersFile())
    await launch().makeCheckCopy()

    const app = launch()
    expect(app.side).toBe('copy')
    expect(Object.keys(owners)).toEqual(expect.arrayContaining(['__drizzle_migrations', 'activities', 'activity_companions', 'activity_tags', 'companions', 'debug_log', 'recording_points', 'recording_sessions', 'sqlite_sequence', 'tags', 'trails']))
    expect(contents(join(copiesFolder(), copies()[0], 'onfoot.db'))).toEqual(owners)
    expect(Object.fromEntries(await app.settingsStorage.entries())).toEqual(SETTINGS)
  })

  it("leaves the app that made it on the owner's data until it restarts", async () => {
    const app = launched()
    await app.makeCheckCopy()
    await app.trailsRepository.createTrail({ ...TRAIL, name: 'Late' })
    expect(contents(ownersFile()).trails).toHaveLength(2)
    await recordOn(app)
    expect(published()).toMatchObject({ side: 'owner', recording: true })
  })

  it.each([['recording', null], ['paused', START + 9000]])('is refused while a session is %s, and leaves no copy', async (_, pausedAt) => {
    const app = launch()
    const id = await recordOn(app)
    if (pausedAt) await app.activitiesRepository.markPaused(id, pausedAt)
    await expect(app.makeCheckCopy()).rejects.toThrow('a recording is live')
    expect(copies()).toEqual([])
    expect(launch().side).toBe('owner')
  })

  it("that fails half-way says why, leaves no copy, and the app stays on the owner's data", async () => {
    mockFailingWrite = true
    await expect(launch().makeCheckCopy()).rejects.toThrow('database or disk is full')
    expect(copies()).toEqual([])
    expect([...mockStored.keys()].sort()).toEqual(Object.keys(SETTINGS).sort())
    expect(launch().side).toBe('owner')
  })

  it('never opens a copy left unfinished by an app that died, and deletes it with the next one', async () => {
    const unfinished = join(copiesFolder(), 'unfinished')
    mkdirSync(unfinished, { recursive: true })
    writeFileSync(join(unfinished, 'onfoot.db'), 'half a database')
    mockStored.set('check-copy:onfoot-left-over', '1')
    const app = launch()
    expect(app.side).toBe('owner')

    await app.makeCheckCopy()
    expect(copies()).toEqual([expect.stringMatching(/^open-\d+$/)])
    const onCopy = launch()
    expect(onCopy.side).toBe('copy')
    expect(Object.fromEntries(await onCopy.settingsStorage.entries())).toEqual(SETTINGS)
  })
})

describe('going back', () => {
  const onTheCopy = async () => {
    await launch().makeCheckCopy()
    return launched()
  }

  it("after writes on the copy, opens the owner's database and settings unchanged, and keeps the copy", async () => {
    const owners = contents(ownersFile())
    const app = await onTheCopy()
    await app.trailsRepository.deleteTrail(1)
    await app.trailsRepository.createTrail({ ...TRAIL, name: 'Crest climb' })
    app.sqlite.exec("UPDATE activities SET name = 'Renamed'; DELETE FROM companions")
    await app.settingsStorage.setItem('onfoot-preferences', 'changed')
    await app.settingsStorage.removeItem('onfoot-agent-session')

    await app.goBackToOwnersData('agent')

    expect(contents(ownersFile())).toEqual(owners)
    expect(settingsOfOwner()).toEqual(SETTINGS)
    const back = launch()
    expect(back.side).toBe('owner')
    expect(Object.fromEntries(await back.settingsStorage.entries())).toEqual(SETTINGS)
    expect(copies()).toEqual([expect.stringMatching(/^kept-\d+$/)])
    expect(contents(join(copiesFolder(), copies()[0], 'onfoot.db')).trails).toMatchObject([{ name: 'Crest climb' }])
  })

  it('by an agent leaves the phone on real GPS, once no position is sent any more', async () => {
    const app = await onTheCopy()
    await app.goBackToOwnersData('agent')
    expect(mockMockStops).toEqual([{ side: 'owner', copyOpen: false }])
    await app.goBackToOwnersData('agent')
    expect(mockMockStops).toHaveLength(2)
  })

  it("keeps each copy apart, and a new one starts from the owner's data again", async () => {
    const first = await onTheCopy()
    await first.trailsRepository.deleteTrail(1)
    await first.goBackToOwnersData('agent')
    const second = await onTheCopy()
    await expect(second.trailsRepository.getTrail(1)).resolves.toMatchObject({ name: 'Col de la Croix' })
    jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 1000)
    await second.goBackToOwnersData('agent')
    jest.restoreAllMocks()
    expect(copies()).toHaveLength(2)
  })

  it('first saves a recording live on the copy there, under the name the save form offers', async () => {
    const app = await onTheCopy()
    await recordOn(app)
    app.useMapStore.setState({ selection: { kind: 'trail', id: 1 } })

    await expect(app.goBackToOwnersData('agent')).resolves.toEqual({ savedActivity: 2, notSaved: null })

    const kept = contents(join(copiesFolder(), copies()[0], 'onfoot.db'))
    expect(kept.activities).toMatchObject([{ name: 'Sunday walk' }, { name: 'Hike along Col de la Croix', sport: 'hike', linked_trail_id: 1, started_at: START }])
    expect(kept.recording_sessions).toEqual([])
    expect(contents(ownersFile()).activities).toHaveLength(1)
  })

  it('saves that recording with the company it has', async () => {
    const app = await onTheCopy()
    await recordOn(app, ['Zoé', 'ana'])

    await app.goBackToOwnersData('agent')

    const kept = contents(join(copiesFolder(), copies()[0], 'onfoot.db'))
    expect(kept.companions).toMatchObject([{ id: 1, name: 'Ana' }, { id: 2, name: 'Zoé' }])
    expect(kept.activity_companions).toEqual(expect.arrayContaining([{ activity_id: 2, companion_id: 1 }, { activity_id: 2, companion_id: 2 }]))
    expect(contents(ownersFile()).companions).toHaveLength(1)
  })

  it('does not need the database: a recording that cannot be saved is named and stays in the kept copy', async () => {
    const app = await onTheCopy()
    await recordOn(app)
    app.sqlite.exec("CREATE TRIGGER refuse BEFORE INSERT ON activities BEGIN SELECT RAISE(ABORT, 'disk I/O error'); END")
    await expect(app.goBackToOwnersData('agent')).resolves.toEqual({ savedActivity: null, notSaved: expect.stringContaining('disk I/O error') })
    expect(launch().side).toBe('owner')
    expect(contents(join(copiesFolder(), copies()[0], 'onfoot.db')).recording_points).toHaveLength(2)
  })
})

describe('what the copies thrown away still hold', () => {
  const DAY = 24 * 60 * 60_000
  const at = (time: number) => jest.spyOn(Date, 'now').mockReturnValue(time)
  afterEach(() => jest.restoreAllMocks())

  // A copy thrown away at this time, after what was done on it.
  async function thrownAway(time: number, onCopy: (app: ReturnType<typeof launch>) => Promise<unknown> = async () => {}) {
    at(time)
    await launch().makeCheckCopy()
    const app = launched()
    await onCopy(app)
    await app.goBackToOwnersData('agent')
  }

  const leftOnEach = (app: ReturnType<typeof launch>) => Promise.all(app.keptCopyTimes().map(app.leftOnCopy))

  it('tells which copies are kept without opening any', async () => {
    await thrownAway(START)
    const app = launched()
    const opened = mockOpened.length
    expect(app.keptCopyTimes()).toEqual([START])
    expect(mockOpened).toHaveLength(opened)
  })

  it('lists the hike recorded on each, and brings one back, shown at once', async () => {
    await thrownAway(START, (app) => recordOn(app))
    await thrownAway(START + DAY)
    const app = launched()
    const distanceMeters = expect.any(Number) as number
    expect(app.keptCopyTimes()).toEqual([START + DAY, START])
    await expect(leftOnEach(app)).resolves.toEqual([
      { copy: START + DAY, activities: [], unsavedRecording: false },
      { copy: START, activities: [{ id: 2, name: expect.stringMatching(/hike/i) as string, distanceMeters }], unsavedRecording: false },
    ])

    await expect(app.recoverActivity({ copy: START, id: 2 })).resolves.toMatchObject({ id: 2, added: true })

    expect(app.useActivitiesStore.getState().activities.map(({ startedAt }) => startedAt)).toEqual([START, 1])
    await expect(leftOnEach(app)).resolves.toEqual([{ copy: START + DAY, activities: [], unsavedRecording: false }, { copy: START, activities: [], unsavedRecording: false }])
    await expect(app.recoverActivity({ copy: START, id: 2 })).resolves.toMatchObject({ id: 2, added: false })
  })

  it('says why a copy cannot be read, and lists the others', async () => {
    await thrownAway(START, (app) => recordOn(app))
    await thrownAway(START + DAY)
    writeFileSync(join(copiesFolder(), `kept-${START + DAY}`, 'onfoot.db'), 'not a database, as its first bytes tell whoever opens it')
    await expect(leftOnEach(launched())).resolves.toEqual([
      { copy: START + DAY, unreadable: expect.stringContaining('not a database') as string },
      { copy: START, activities: [expect.objectContaining({ id: 2 })], unsavedRecording: false },
    ])
  })

  it('is refused for a copy no longer kept, which is listed as one that cannot be read', async () => {
    await expect(launched().leftOnCopy(START)).resolves.toEqual({ copy: START, unreadable: 'that check copy is no longer kept' })
    await expect(launched().recoverActivity({ copy: START, id: 2 })).rejects.toThrow('that check copy is no longer kept')
  })

  it('goes with each copy at the first launch seven days after it was thrown away, whoever threw it away', async () => {
    await thrownAway(START)
    await thrownAway(START + DAY)
    at(START + 2 * DAY)
    await launch().makeCheckCopy()
    await launched().goBackToOwnersData('owner')

    at(START + 7 * DAY - 1)
    launched().deleteOldCopies()
    expect(copies()).toHaveLength(3)
    at(START + 7 * DAY)
    launched().deleteOldCopies()
    expect(copies().sort()).toEqual([`kept-${START + DAY}`, `kept-${START + 2 * DAY}-owner`])
    at(START + 9 * DAY)
    launched().deleteOldCopies()
    expect(copies()).toEqual([])
  })

  it('never goes with the copy that is open', async () => {
    at(START)
    await launch().makeCheckCopy()
    at(START + 30 * DAY)
    launched().deleteOldCopies()
    expect(copies()).toEqual([`open-${START}`])
  })
})

describe('a restart that does not happen', () => {
  const failing = () => {
    mockRestart = () => {
      throw new Error('no activity')
    }
  }

  it("leaves no copy to open after make-copy, so the owner's next launch is on their data", async () => {
    const app = launched()
    await app.makeCheckCopy()
    failing()
    await expect(app.restartOnOtherSide()).rejects.toThrow('no activity')
    expect(launch().side).toBe('owner')
  })

  it('is asked again by a second go-back, which throws nothing more away', async () => {
    await launch().makeCheckCopy()
    const app = launched()
    await app.goBackToOwnersData('owner')
    failing()
    await expect(app.restartOnOtherSide()).rejects.toThrow('no activity')
    const [kept] = copies()
    await expect(app.goBackToOwnersData('agent')).resolves.toEqual({ savedActivity: null, notSaved: null })
    expect(copies()).toEqual([kept])
  })

  it('never lets a second make-copy leave two copies open', async () => {
    const app = launched()
    await app.makeCheckCopy()
    await app.trailsRepository.deleteTrail(1)
    await app.makeCheckCopy()
    expect(copies().filter((name) => name.startsWith('open-'))).toHaveLength(1)
    await expect(launch().trailsRepository.getTrail(1)).resolves.toBeNull()
  })
})

// What the app does at once after an event, timers aside.
const settled = async () => {
  for (let turn = 0; turn < 50; turn++) await new Promise(setImmediate)
}

describe('the owner takes the phone back', () => {
  const onTheCopy = async () => {
    await launch().makeCheckCopy()
    return launched()
  }

  it('by one tap: the app restarts on their data, and says since when', async () => {
    const app = await onTheCopy()
    mockRestart = jest.fn()
    const before = Date.now()
    await app.takePhoneBack('tag')
    expect(mockRestart).toHaveBeenCalledTimes(1)
    const { ownerTookBackAt } = published() as { ownerTookBackAt: number }
    expect(ownerTookBackAt).toBeGreaterThanOrEqual(before)
    expect(launch().side).toBe('owner')
  })

  it('with the phone on real GPS first: once no position is sent any more, and before the copy is thrown away', async () => {
    const app = await onTheCopy()
    await app.takePhoneBack('tag')
    expect(mockMockStops[0]).toEqual({ side: 'owner', copyOpen: true })
  })

  it.each([
    ['is refused', () => { throw new Error('not allowed') }],
    ['finds none running', () => false],
  ])('all the same when stopping the fake position %s', async (_, stop) => {
    const app = await onTheCopy()
    mockStopMock = stop
    mockRestart = jest.fn()
    await app.takePhoneBack('tag')
    expect(mockRestart).toHaveBeenCalledTimes(1)
    expect(mockToasts).toEqual([])
  })

  it('once, however often they tap', async () => {
    const app = await onTheCopy()
    mockRestart = jest.fn()
    await Promise.all([app.takePhoneBack('tag'), app.takePhoneBack('tag')])
    expect(mockRestart).toHaveBeenCalledTimes(1)
    expect(mockToasts).toEqual([])
  })

  it('while an agent gives it back: the tap counts, with one copy kept', async () => {
    const app = await onTheCopy()
    const before = Date.now()
    await Promise.all([app.goBackToOwnersData('agent'), app.takePhoneBack('tag')])
    expect(copies()).toEqual([expect.stringMatching(/^kept-\d+-owner$/)])
    expect((published() as { ownerTookBackAt: number }).ownerTookBackAt).toBeGreaterThanOrEqual(before)
    expect(mockToasts).toEqual([])
  })

  it('and is told when the app cannot restart, with the next tap trying again', async () => {
    const app = await onTheCopy()
    mockRestart = () => {
      throw new Error('no activity')
    }
    await app.takePhoneBack('tag')
    expect(mockToasts).toEqual(['Lacet could not go back to your data. Tap again, or close it and open it again.'])
    mockRestart = jest.fn()
    await app.takePhoneBack('tag')
    expect(mockRestart).toHaveBeenCalledTimes(1)
  })
})

describe('opening the app on the copy', () => {
  let restarts: number
  beforeEach(async () => {
    await launch().makeCheckCopy()
    restarts = 0
    mockRestart = () => void restarts++
    mockPluggedIn = () => false
  })

  const open = async (app = launched(), databaseOpened = true) => {
    const stop = app.goBackOnceOpenedUnplugged({ databaseOpened })
    await settled()
    return { app, stop }
  }
  const toBackground = () => {
    mockAppState = 'background'
    for (const listener of mockAppStateListeners) listener('background')
  }
  const toFront = async () => {
    mockAppState = 'active'
    for (const listener of mockAppStateListeners) listener('active')
    await settled()
  }
  const expectStays = () => {
    expect(restarts).toBe(0)
    expect(copies()).toEqual([expect.stringMatching(/^open-/)])
  }
  const expectWentBack = () => {
    expect(restarts).toBe(1)
    expect(copies()).toEqual([expect.stringMatching(/^kept-\d+-owner$/)])
  }

  it("unplugged goes back to the owner's data from a cold start", async () => {
    await open()
    expectWentBack()
  })

  it('unplugged goes back from the background', async () => {
    mockPluggedIn = () => true
    await open()
    toBackground()
    mockPluggedIn = () => false
    await settled()
    expectStays()
    await toFront()
    expectWentBack()
  })

  it('waits to know whether a recording is live, and goes by it', async () => {
    const app = launch()
    await open(app)
    expectStays()
    app.useRecordingStore.getState().markResumeSettled()
    await settled()
    expectWentBack()
  })

  it.each([
    ['plugged in', () => true],
    ['with the battery unreadable', () => null],
    [
      'with the battery failing to be read',
      () => {
        throw new Error('no context')
      },
    ],
  ])('%s stays on the copy', async (_, pluggedIn) => {
    mockPluggedIn = pluggedIn
    await open()
    toBackground()
    await toFront()
    expectStays()
  })

  it('in the background, as for a location delivery, stays on the copy', async () => {
    mockAppState = 'background'
    await open()
    expectStays()
  })

  it('unplugged goes back from a copy whose database does not open', async () => {
    await open(launch(), false)
    expectWentBack()
  })

  it('unplugged stays while a recording started through the screen is live, paused included, and goes back once it has ended', async () => {
    const app = launched()
    const id = await recordOn(app)
    await open(app)
    expectStays()
    app.useRecordingStore.getState().setSession({ id, startedAt: START, linkedTrailId: null, pausedAt: START + 9000, pausedMs: 0, currentSegment: 0, segmentStartedAt: START, sport: 'hike', company: [] })
    mockPluggedIn = () => true
    await settled()
    expectStays()
    await app.activitiesRepository.discardSession(id)
    app.useRecordingStore.getState().reset()
    await settled()
    expectWentBack()
  })

  it('unplugged, with a recording holding it there, gives the phone to the owner at once: real GPS, and nothing sent by an agent', async () => {
    const app = launched()
    const id = await recordOn(app)
    const before = Date.now()
    await open(app)
    expectStays()
    expect(mockMockStops).toEqual([{ side: 'owner', copyOpen: true }])
    const theirs = published() as { since: number; ownerTookBackAt: number }
    expect(theirs).toEqual({ side: 'owner', since: theirs.ownerTookBackAt, recording: true, ownerTookBackAt: expect.any(Number) })
    expect(theirs.ownerTookBackAt).toBeGreaterThanOrEqual(before)

    app.useRecordingStore.getState().setSession({ id, startedAt: START, linkedTrailId: null, pausedAt: START + 9000, pausedMs: 0, currentSegment: 0, segmentStartedAt: START, sport: 'hike', company: [] })
    app.keepSidePublished({ databaseOpened: true })
    expect(published()).toEqual(theirs)
  })

  it('keeps the phone with the owner over the death of the app, and goes back at the end of their recording though plugged in', async () => {
    const dying = launched()
    const id = await recordOn(dying)
    await open(dying)
    const theirs = published()

    mockPluggedIn = () => true
    const app = launch()
    app.useRecordingStore.getState().beginSession({ id, startedAt: START, linkedTrailId: null, pausedAt: null, pausedMs: 0, currentSegment: 0, segmentStartedAt: START, sport: 'hike', company: [] })
    app.useRecordingStore.getState().markResumeSettled()
    app.keepSidePublished({ databaseOpened: true })
    expect(published()).toEqual(theirs)
    await open(app)
    expectStays()
    await app.activitiesRepository.discardSession(id)
    app.useRecordingStore.getState().reset()
    await settled()
    expectWentBack()
  })

  it('plugged in leaves the fake position to the agent', async () => {
    mockPluggedIn = () => true
    await open()
    expect(mockMockStops).toEqual([])
    expect(published()).toMatchObject({ side: 'copy' })
  })

  it('unplugged goes back over a recording a hook started, saved on the copy', async () => {
    const app = launched()
    await app.agentSessionRecord.keep(await recordOn(app))
    await open(app)
    expectWentBack()
    expect(contents(join(copiesFolder(), copies()[0], 'onfoot.db')).activities).toHaveLength(2)
  })

  it('unplugged stays on the copy when it cannot be told who started the recording', async () => {
    const app = launched()
    await recordOn(app)
    jest.spyOn(app.agentSessionRecord, 'read').mockRejectedValue(new Error('storage is locked'))
    await open(app)
    expectStays()
  })

  it('no longer watches once stopped', async () => {
    mockPluggedIn = () => true
    const { stop } = await open()
    stop()
    mockPluggedIn = () => false
    toBackground()
    await toFront()
    expectStays()
  })

  it("unplugged does nothing on the owner's data", async () => {
    await launched().goBackToOwnersData('agent')
    await open(launched())
    expect(restarts).toBe(0)
  })
})

describe('the side published for adb', () => {
  it('changes with each change of side, and is written again at each launch', async () => {
    launched()
    expect(published()).toEqual({ side: 'owner', since: null, recording: false, ownerTookBackAt: null })

    const before = Date.now()
    await launch().makeCheckCopy()
    const app = launched()
    const onCopy = published() as { since: number }
    expect(onCopy).toEqual({ side: 'copy', since: expect.any(Number), recording: false, ownerTookBackAt: null })
    expect(onCopy.since).toBeGreaterThanOrEqual(before)

    rmSync(join(mockRoot, 'hooks', 'side.json'))
    launched()
    expect(published()).toEqual(onCopy)

    await app.goBackToOwnersData('agent')
    expect(published()).toEqual({ side: 'owner', since: expect.any(Number), recording: false, ownerTookBackAt: null })
  })

  it('says when the owner took the phone back, still after an agent went back since', async () => {
    await launch().makeCheckCopy()
    jest.spyOn(Date, 'now').mockReturnValue(START)
    await launched().goBackToOwnersData('owner')
    expect(published()).toMatchObject({ side: 'owner', since: START, ownerTookBackAt: START })
    jest.mocked(Date.now).mockReturnValue(START + 5000)
    await launch().makeCheckCopy()
    await launched().goBackToOwnersData('agent')
    jest.restoreAllMocks()
    expect(published()).toMatchObject({ side: 'owner', since: START + 5000, ownerTookBackAt: START })
  })

  it('says whether a recording is live, paused included, and nothing before the launch knows', async () => {
    const app = launch()
    app.keepSidePublished({ databaseOpened: true })
    expect(existsSync(join(mockRoot, 'hooks', 'side.json'))).toBe(false)
    const id = await recordOn(app)
    app.useRecordingStore.getState().markResumeSettled()
    expect(published()).toMatchObject({ recording: true })
    app.useRecordingStore.getState().setSession({ id, startedAt: START, linkedTrailId: null, pausedAt: START + 1, pausedMs: 0, currentSegment: 0, segmentStartedAt: START, sport: 'hike', company: [] })
    expect(published()).toMatchObject({ recording: true })
    app.useRecordingStore.getState().reset()
    expect(published()).toMatchObject({ recording: false })
  })

  it('is written by a launch whose database did not open, with the recording unknown', async () => {
    await launch().makeCheckCopy()
    launch().keepSidePublished({ databaseOpened: false })
    expect(published()).toMatchObject({ side: 'copy', recording: null })
  })

  it('never stops a change of side, with shared storage unmounted', async () => {
    await launch().makeCheckCopy()
    mockStorageMounted = false
    await launched().goBackToOwnersData('agent')
    expect(launch().side).toBe('owner')
  })
})

describe('the offline maps, which both sides share', () => {
  const OWNERS = 'offline:1:outdoors'
  // The first trail an agent adds takes the id the owner's next trail will get.
  const CHECKS = 'offline:2:outdoors'

  // A launch once its offline maps are read, after what the launch before left has been removed.
  const started = async () => {
    const app = launched()
    await app.removeLeftoverMaps()
    await app.useOfflineStore.getState().reload(app.offline).catch(() => {})
    return app
  }
  const onTheCopy = async () => {
    await (await started()).makeCheckCopy()
    downloading = 'a check'
    return started()
  }
  const listed = async (app: ReturnType<typeof launch>) => (await app.offline.listPacks()).map(({ id }) => id)

  beforeEach(() => phoneMaps.set(OWNERS, 'the owner'))

  it("keeps the owner's map when its trail is deleted on the copy, and the trail's delete succeeds", async () => {
    const app = await onTheCopy()
    await app.deleteTrail(1)
    await expect(app.trailsRepository.getTrail(1)).resolves.toBeNull()
    await app.offline.deletePack(OWNERS)
    expect([...phoneMaps]).toEqual([[OWNERS, 'the owner']])
  })
  it('deletes a map downloaded on the copy there', async () => {
    const app = await onTheCopy()
    await app.offline.downloadPack(map(CHECKS))
    await expect(listed(app)).resolves.toEqual([OWNERS, CHECKS])
    await app.offline.deletePack(CHECKS)
    expect([...phoneMaps.keys()]).toEqual([OWNERS])
  })

  it("removes the maps downloaded on the copy as the app goes back, and keeps the owner's", async () => {
    const app = await onTheCopy()
    await app.offline.downloadPack(map(CHECKS))
    await app.goBackToOwnersData('agent')
    expect([...phoneMaps]).toEqual([[OWNERS, 'the owner']])
    await expect(listed(await started())).resolves.toEqual([OWNERS])
  })

  it.each([
    ['the delete does nothing', () => { deletesFail = true }, () => { deletesFail = false }],
    ['the maps cannot be listed', () => { listingFails = true; deletesFail = true }, () => { listingFails = false; deletesFail = false }],
  ])('tries a removal again at each launch until done, and hides the map until then: %s', async (_, fail, recover) => {
    const app = await onTheCopy()
    await app.offline.downloadPack(map(CHECKS))
    fail()
    await app.goBackToOwnersData('agent')
    expect(launch().side).toBe('owner')
    await started()
    expect([...phoneMaps.keys()]).toEqual([OWNERS, CHECKS])
    listingFails = false
    await expect(listed(await started())).resolves.toEqual([OWNERS])

    recover()
    await started()
    expect([...phoneMaps]).toEqual([[OWNERS, 'the owner']])
  })

  it('removes at the next launch what an app killed on its way back left', async () => {
    const app = await onTheCopy()
    await app.offline.downloadPack(map(CHECKS))
    /* eslint-disable-next-line @typescript-eslint/no-require-imports -- the copy thrown away, and nothing after it */
    ;(require('../checkCopies') as typeof import('../checkCopies')).throwCopyAway(START, 'agent')
    expect([...phoneMaps.keys()]).toEqual([OWNERS, CHECKS])
    await started()
    expect([...phoneMaps.keys()]).toEqual([OWNERS])
  })

  it("never removes the map the owner downloads for a later trail of the same id", async () => {
    const onCopy = await onTheCopy()
    await onCopy.offline.downloadPack(map(CHECKS))
    deletesFail = true
    await onCopy.goBackToOwnersData('agent')
    const app = await started()
    downloading = 'the owner'
    await expect(app.offline.downloadPack(map(CHECKS))).rejects.toThrow('still on the phone')
    deletesFail = false
    await app.offline.downloadPack(map(CHECKS))
    await started()
    expect([...phoneMaps]).toEqual([[OWNERS, 'the owner'], [CHECKS, 'the owner']])

    const next = await onTheCopy()
    await next.offline.deletePack(CHECKS)
    await next.goBackToOwnersData('agent')
    await started()
    expect([...phoneMaps.values()]).toEqual(['the owner', 'the owner'])
  })

  it('never removes the map the owner downloads as the launch removes the leftover of the same id', async () => {
    const onCopy = await onTheCopy()
    await onCopy.offline.downloadPack(map(CHECKS))
    deletesFail = true
    await onCopy.goBackToOwnersData('agent')
    deletesFail = false
    downloading = 'the owner'
    const app = launched()
    await Promise.all([app.removeLeftoverMaps(), app.offline.downloadPack(map(CHECKS))])
    expect([...phoneMaps]).toEqual([[OWNERS, 'the owner'], [CHECKS, 'the owner']])
  })

  it("never downloads over a map the copy has no trace of, taken for the owner's", async () => {
    const app = await onTheCopy()
    phoneMaps.set(CHECKS, 'the owner')
    await expect(app.offline.downloadPack(map(CHECKS))).rejects.toThrow("the owner's")
    expect(phoneMaps.get(CHECKS)).toBe('the owner')
  })

  it('downloads again, and resumes, a map downloaded on the copy', async () => {
    const app = await onTheCopy()
    await app.offline.downloadPack(map(CHECKS))
    await app.offline.resumePack(CHECKS)
    expect(phoneMaps.get(CHECKS)).toBe('a check, resumed')
    await app.offline.downloadPack(map(CHECKS))
    expect(phoneMaps.get(CHECKS)).toBe('a check')
  })

  it('keeps the maps downloaded on the copy while the app restarts on it', async () => {
    await (await onTheCopy()).offline.downloadPack(map(CHECKS))
    await expect(listed(await started())).resolves.toEqual([OWNERS, CHECKS])
  })

  it("never downloads or resumes over the owner's map on the copy", async () => {
    const app = await onTheCopy()
    await expect(app.offline.downloadPack(map(OWNERS))).rejects.toThrow("the owner's")
    await expect(app.offline.resumePack(OWNERS)).rejects.toThrow("the owner's")
    await app.offline.deletePack(OWNERS)
    await app.goBackToOwnersData('agent')
    await started()
    expect([...phoneMaps]).toEqual([[OWNERS, 'the owner']])
  })

  it("keeps as the owner's a download of theirs the map SDK does not list yet", async () => {
    const owners = await started()
    owners.useOfflineStore.setState({ progress: { [CHECKS]: { percentage: 3, failed: false }, 'offline:3:outdoors': { percentage: 0, failed: true } } })
    await owners.makeCheckCopy()
    const app = await started()
    await expect(app.offline.downloadPack(map(CHECKS))).rejects.toThrow("the owner's")
    await app.offline.downloadPack(map('offline:3:outdoors'))
  })

  it("makes no copy when the owner's maps cannot be listed", async () => {
    const app = await started()
    listingFails = true
    await expect(app.makeCheckCopy()).rejects.toThrow('the offline maps cannot be listed: tile store unavailable')
    expect(copies()).toEqual([])
  })

  it('starts no download between a change of side and its restart', async () => {
    const owners = await started()
    await owners.makeCheckCopy()
    await expect(owners.offline.downloadPack(map(CHECKS))).rejects.toThrow('changes sides')
    const app = await started()
    await app.goBackToOwnersData('agent')
    await expect(app.offline.downloadPack(map(CHECKS))).rejects.toThrow('changes sides')
    expect([...phoneMaps.keys()]).toEqual([OWNERS])
  })

  it('goes back all the same when the map SDK never answers', async () => {
    const app = await onTheCopy()
    await app.offline.downloadPack(map(CHECKS))
    const answering = mapSdk.deletePack
    mapSdk.deletePack = () => new Promise(() => {})
    await expect(app.goBackToOwnersData('agent')).resolves.toEqual({ savedActivity: null, notSaved: null })
    mapSdk.deletePack = answering
    await started()
    expect([...phoneMaps.keys()]).toEqual([OWNERS])
  })

  it("deletes a trail's maps with it off the copy", async () => {
    const app = await started()
    await app.deleteTrail(1)
    expect([...phoneMaps.keys()]).toEqual([])
  })
})
