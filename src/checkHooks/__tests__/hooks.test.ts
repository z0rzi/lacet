jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))

import type { RecordingPhase } from '../../recording/recordingPhase'
import { createDispatcher } from '../dispatcher'
import { HOOKS, type Cores } from '../hooks'

const read: ReturnType<Cores['readState']> = {
  selection: { kind: 'trail', id: 7 },
  mapMode: 'trail',
  followMode: 'off',
  recording: 'idle',
  build: { commit: 'c7f942b1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7', uncommitted: '', fingerprint: '5f0c1a2b' },
}
const files = {
  database: '/storage/emulated/0/Android/data/com.zorzi.onfootrn/files/hooks/snapshot.db',
  preferences: '/storage/emulated/0/Android/data/com.zorzi.onfootrn/files/hooks/snapshot-preferences.json',
}

const TRAILS = [
  { id: 3, name: 'Tour du Canigou' },
  { id: 5, name: 'climb' },
  { id: 9, name: 'flat' },
]
const ACTIVITIES = [{ id: 12, name: 'Sunday walk' }]

const LEFT = { copy: 1787400000000, activities: [{ id: 20, name: 'Morning hike', distanceMeters: 11800.5 }], unsavedRecording: false }

// The app as the recording hooks see it: one recording at most, and the agent session a hook kept.
let live: { id: number; paused: boolean } | null
let kept: number | null
let side: 'owner' | 'copy'
let calls: string[]

function fakeCores(recording: RecordingPhase = 'idle') {
  return {
    side: () => side,
    publishSide: jest.fn(),
    readState: () => read,
    recordingPhase: () => recording,
    listed: (kind: 'trail' | 'activity') => (kind === 'trail' ? TRAILS : ACTIVITIES),
    showTrail: jest.fn<ReturnType<Cores['showTrail']>, [number]>(() => ({ kind: 'shown' })),
    showActivity: jest.fn<ReturnType<Cores['showActivity']>, [number]>(() => ({ kind: 'shown' })),
    clearSelection: jest.fn(),
    takeSnapshot: () => Promise.resolve(files),
    makeCheckCopy: jest.fn(async () => {
      calls.push('copy')
    }),
    goBackToOwnersData: jest.fn<ReturnType<Cores['goBackToOwnersData']>, []>(async () => {
      calls.push('go back')
      return { savedActivity: null, notSaved: null }
    }),
    keptCopyTimes: jest.fn(() => {
      calls.push('look for the copies')
      return [1787400000000, 1787300000000]
    }),
    leftOnCopy: jest.fn(async (copy: number) => {
      calls.push(`read ${copy}`)
      return LEFT
    }),
    recoverActivity: jest.fn(async ({ copy, id }: { copy: number; id: number }) => {
      calls.push(`recover ${id} of ${copy}`)
      return { id: 31, name: 'Morning hike', added: true }
    }),
    deleteItem: () => Promise.reject(new Error('no delete expected')),
    importTrail: () => Promise.reject(new Error('no import expected')),
    liveSession: () => live,
    agentSession: {
      read: async () => kept,
      keep: async (id: number) => {
        kept = id
      },
      drop: async () => {
        kept = null
      },
    },
    startRecording: jest.fn<ReturnType<Cores['startRecording']>, Parameters<Cores['startRecording']>>(async () => {
      calls.push('start')
      live = { id: 42, paused: false }
      return 'started'
    }),
    pauseRecording: jest.fn(async () => {
      calls.push('pause')
      live = live && { ...live, paused: true }
    }),
    resumeRecording: jest.fn<ReturnType<Cores['resumeRecording']>, []>(async () => {
      calls.push('resume')
      live = live && { ...live, paused: false }
      return 'resumed'
    }),
    discardRecording: jest.fn(async (id: number) => {
      calls.push(`discard ${id}`)
      live = null
    }),
    stopForSave: jest.fn(async () => {
      calls.push('stop for save')
    }),
    loadRecording: jest.fn<ReturnType<Cores['loadRecording']>, []>(async () => {
      calls.push('load')
      return live && {
        session: { id: live.id, startedAt: 0, linkedTrailId: null, pausedAt: 1, pausedMs: 0, currentSegment: 0, segmentStartedAt: 0, sport: 'walk', company: ['Zoé'] },
        segments: [],
      }
    }),
    fieldsWithNothingEntered: (session) => ({ effort: null, rating: null, weather: null, comments: null, people: session.company, tags: [] }),
    saveRecording: jest.fn(async ({ session }: { session: { id: number } }) => {
      calls.push(`save ${session.id}`)
      live = null
      return 31
    }),
    prepareLaunch: jest.fn<ReturnType<Cores['prepareLaunch']>, Parameters<Cores['prepareLaunch']>>(async () => {}),
  } satisfies Cores
}

const dispatchTo =
  (cores: Cores) =>
  (hook: string, args: unknown = {}, screen: string | null = '/') =>
    createDispatcher({ hooks: HOOKS, cores, app: () => ({ screen, loading: [] }) })({ hook, args: JSON.stringify(args) })

let cores: ReturnType<typeof fakeCores>

beforeEach(() => {
  live = null
  kept = null
  side = 'copy'
  calls = []
  cores = fakeCores()
})

const dispatch = (hook: string, args: unknown = {}, screen: string | null = '/') => dispatchTo(cores)(hook, args, screen)

const anAgentSession = (paused = false) => {
  live = { id: 42, paused }
  kept = 42
}
const aSessionStartedOnScreen = (paused = false) => {
  live = { id: 40, paused }
  kept = null
}

describe('state', () => {
  it('publishes the side again, for a toolkit that deleted the file', async () => {
    await dispatch('state')
    expect(cores.publishSide).toHaveBeenCalledTimes(1)
  })

  it('answers with the screen in front and what the readers say', async () => {
    await expect(dispatch('state', {}, '/settings/log')).resolves.toEqual({
      reply: 'ok',
      data: { screen: '/settings/log', side: 'copy', ...read, agentSession: false },
    })
  })

  it('says whether the recording live is an agent session', async () => {
    anAgentSession()
    await expect(dispatch('state')).resolves.toMatchObject({ data: { agentSession: true } })
    aSessionStartedOnScreen()
    await expect(dispatch('state')).resolves.toMatchObject({ data: { agentSession: false } })
  })

  it('says which side of the data the app is on', async () => {
    side = 'owner'
    await expect(dispatch('state')).resolves.toMatchObject({ data: { side: 'owner' } })
  })

  it('is a read: it answers whatever screen is in front', async () => {
    await expect(dispatch('state', {}, '/activity/save')).resolves.toMatchObject({ reply: 'ok' })
  })

  it('takes no arguments', async () => {
    await expect(dispatch('state', { id: 1 })).resolves.toEqual({ reply: 'refused', reason: 'this hook takes no arguments' })
  })
})

describe('make-copy', () => {
  beforeEach(() => {
    side = 'owner'
  })

  it('makes the copy, then has the app restart, whatever screen is in front', async () => {
    await expect(dispatch('make-copy', {}, '/settings')).resolves.toEqual({ reply: 'ok', data: null, restarts: true })
    expect(calls).toEqual(['copy'])
  })

  it.each(['recording', 'paused'] as const)('is refused while a recording is live (%s)', async (phase) => {
    await expect(dispatchTo(fakeCores(phase))('make-copy')).resolves.toEqual({
      reply: 'refused',
      reason: 'a recording is live: the check copy is made once it has ended',
    })
    expect(calls).toEqual([])
  })

  it('is refused on a copy', async () => {
    side = 'copy'
    await expect(dispatch('make-copy')).resolves.toEqual({ reply: 'refused', reason: "the app is on a check copy, not on the owner's data" })
    expect(calls).toEqual([])
  })

  it('that fails answers with the cause, and the app does not restart', async () => {
    cores.makeCheckCopy.mockRejectedValue(new Error('database or disk is full'))
    await expect(dispatch('make-copy')).resolves.toEqual({ reply: 'refused', reason: 'database or disk is full' })
  })
})

describe('go-back', () => {
  it('goes back from the copy as the agent, says what became of a live recording, then has the app restart', async () => {
    cores.goBackToOwnersData.mockResolvedValue({ savedActivity: 31, notSaved: null })
    await expect(dispatch('go-back', {}, '/activity/save')).resolves.toEqual({ reply: 'ok', data: { savedActivity: 31, notSaved: null }, restarts: true })
    expect(cores.goBackToOwnersData).toHaveBeenCalledWith('agent')
  })

  it("is refused on the owner's data", async () => {
    side = 'owner'
    await expect(dispatch('go-back')).resolves.toEqual({ reply: 'refused', reason: "the app is on the owner's data, not on a check copy" })
    expect(calls).toEqual([])
  })
})

describe("bringing back what a check copy thrown away holds", () => {
  const ADD = { copy: 1787400000000, id: 20 }
  const HOOKS_OF_IT: [string, object][] = [['recover-copies', {}], ['recover-list', { copy: ADD.copy }], ['recover-add', ADD]]

  beforeEach(() => {
    side = 'owner'
  })

  it("names the kept copies, lists what one holds, and adds one to the owner's data, whatever screen is in front", async () => {
    await expect(dispatch('recover-copies', {}, '/settings')).resolves.toEqual({ reply: 'ok', data: { copies: [1787400000000, 1787300000000] } })
    await expect(dispatch('recover-list', { copy: ADD.copy }, '/settings')).resolves.toEqual({ reply: 'ok', data: LEFT })
    await expect(dispatch('recover-add', ADD, '/settings')).resolves.toEqual({ reply: 'ok', data: { id: 31, name: 'Morning hike', added: true } })
    expect(calls).toEqual(['look for the copies', 'read 1787400000000', 'recover 20 of 1787400000000'])
  })

  it.each(HOOKS_OF_IT)('%s is refused on a copy', async (name, args) => {
    side = 'copy'
    await expect(dispatch(name, args)).resolves.toEqual({ reply: 'refused', reason: "the app is on a check copy, not on the owner's data" })
    expect(calls).toEqual([])
  })

  it.each(HOOKS_OF_IT.flatMap(([name, args]) => (['recording', 'paused'] as const).map((phase) => [name, phase, args] as const)))('%s is refused while the owner records (%s)', async (name, phase, args) => {
    await expect(dispatchTo(fakeCores(phase))(name, args)).resolves.toEqual({ reply: 'refused', reason: 'a recording is live: nothing is recovered until it has ended' })
    expect(calls).toEqual([])
  })

  it.each([{}, { copy: '1' }, { copy: 1.5 }, ADD])('refuses to list with %j, naming the argument', async (args) => {
    await expect(dispatch('recover-list', args)).resolves.toEqual({ reply: 'refused', reason: 'expected { copy: <integer> }' })
    expect(calls).toEqual([])
  })

  it.each([{}, { id: 20 }, { ...ADD, id: '20' }, { ...ADD, copy: 1.5 }, { ...ADD, name: 'x' }])('refuses to add %j, naming the arguments', async (args) => {
    await expect(dispatch('recover-add', args)).resolves.toEqual({ reply: 'refused', reason: 'expected { copy: <integer>, id: <integer> }' })
    expect(calls).toEqual([])
  })
})

describe('list', () => {
  it('gives the id of every item, and no name, which may be the owner\'s', async () => {
    await expect(dispatch('list', { kind: 'trail' })).resolves.toEqual({ reply: 'ok', data: { ids: [3, 5, 9] } })
    await expect(dispatch('list', { kind: 'activity' })).resolves.toEqual({ reply: 'ok', data: { ids: [12] } })
  })

  it('is a read: it answers while recording, whatever screen is in front', async () => {
    await expect(dispatchTo(fakeCores('recording'))('list', { kind: 'trail' }, '/activities')).resolves.toMatchObject({ reply: 'ok' })
  })

  it.each([{}, { kind: 'trails' }, { kind: 'trail', id: 5 }])('refuses %j, naming the argument', async (args) => {
    await expect(dispatch('list', args)).resolves.toEqual({ reply: 'refused', reason: 'expected { kind: "trail" | "activity" }' })
  })
})

const WHILE_RECORDING = 'refused while recording: a hook never changes what the map shows of a recording'

describe('select', () => {
  it('shows a trail through the show-trail core', async () => {
    const cores = fakeCores()
    await expect(dispatchTo(cores)('select', { kind: 'trail', id: 5 })).resolves.toEqual({ reply: 'ok', data: null })
    expect(cores.showTrail).toHaveBeenCalledWith(5)
  })

  it('shows an activity through the show-activity core', async () => {
    const cores = fakeCores()
    await expect(dispatchTo(cores)('select', { kind: 'activity', id: 12 })).resolves.toEqual({ reply: 'ok', data: null })
    expect(cores.showActivity).toHaveBeenCalledWith(12)
  })

  it.each<[RecordingPhase, 'trail' | 'activity', number]>([
    ['recording', 'trail', 5],
    ['paused', 'trail', 5],
    ['recording', 'activity', 12],
  ])('is refused while %s, a %s %d too, and calls no core', async (phase, kind, id) => {
    const cores = fakeCores(phase)
    await expect(dispatchTo(cores)('select', { kind, id })).resolves.toEqual({ reply: 'refused', reason: WHILE_RECORDING })
    expect(cores.showTrail).not.toHaveBeenCalled()
    expect(cores.showActivity).not.toHaveBeenCalled()
  })

  it("passes the core's own refusal through", async () => {
    const cores = fakeCores()
    cores.showActivity.mockReturnValue({ kind: 'refused-recording' })
    cores.showTrail.mockReturnValue({ kind: 'differs', recordedAlong: { name: 'Tour du Canigou' } })
    await expect(dispatchTo(cores)('select', { kind: 'activity', id: 12 })).resolves.toEqual({ reply: 'refused', reason: WHILE_RECORDING })
    await expect(dispatchTo(cores)('select', { kind: 'trail', id: 5 })).resolves.toEqual({ reply: 'refused', reason: WHILE_RECORDING })
  })

  it('refuses a trail the core made the recording\'s own, as any answer but shown', async () => {
    const cores = fakeCores()
    cores.showTrail.mockReturnValue({ kind: 'along' })
    await expect(dispatchTo(cores)('select', { kind: 'trail', id: 5 })).resolves.toEqual({ reply: 'refused', reason: WHILE_RECORDING })
  })

  it('refuses an id the list does not hold, naming only the id', async () => {
    const cores = fakeCores()
    await expect(dispatchTo(cores)('select', { kind: 'activity', id: 5 })).resolves.toEqual({ reply: 'refused', reason: 'no activity 5' })
    expect(cores.showActivity).not.toHaveBeenCalled()
  })

  it.each([{ kind: 'trail' }, { kind: 'trail', id: '5' }, { kind: 'trail', id: 1.5 }, { kind: 'route', id: 5 }, { kind: 'trail', id: 5, name: 'x' }])(
    'refuses %j, naming the arguments',
    async (args) => {
      await expect(dispatch('select', args)).resolves.toEqual({ reply: 'refused', reason: 'expected { kind: "trail" | "activity", id: <integer> }' })
    },
  )
})

describe('clear-selection', () => {
  it('clears the selection', async () => {
    const cores = fakeCores()
    await expect(dispatchTo(cores)('clear-selection')).resolves.toEqual({ reply: 'ok', data: null })
    expect(cores.clearSelection).toHaveBeenCalled()
  })

  it.each<RecordingPhase>(['recording', 'paused'])('is refused while %s', async (phase) => {
    const cores = fakeCores(phase)
    await expect(dispatchTo(cores)('clear-selection')).resolves.toEqual({ reply: 'refused', reason: WHILE_RECORDING })
    expect(cores.clearSelection).not.toHaveBeenCalled()
  })

  it('takes no arguments', async () => {
    await expect(dispatch('clear-selection', { kind: 'trail' })).resolves.toEqual({ reply: 'refused', reason: 'this hook takes no arguments' })
  })
})

describe('snapshot', () => {
  it("answers with the paths of the database's copy and the preferences it wrote", async () => {
    await expect(dispatch('snapshot')).resolves.toEqual({ reply: 'ok', data: files })
  })

  it('is a read: it answers while recording, whatever screen is in front', async () => {
    await expect(dispatchTo(fakeCores('recording'))('snapshot', {}, '/activity/save')).resolves.toEqual({ reply: 'ok', data: files })
  })

  it('takes no arguments', async () => {
    await expect(dispatch('snapshot', { name: 'x' })).resolves.toEqual({ reply: 'refused', reason: 'this hook takes no arguments' })
  })

  it('is refused with the cause when the hook folder cannot be written', async () => {
    const takeSnapshot = () => Promise.reject(new Error('the hook folder is unavailable: shared storage is not mounted'))
    await expect(dispatchTo({ ...fakeCores(), takeSnapshot })('snapshot')).resolves.toEqual({
      reply: 'refused',
      reason: 'the hook folder is unavailable: shared storage is not mounted',
    })
  })
})

// The write hooks: the phone's items as the stores hold them, edited by the cores as the app's would.
let items: { trail: { id: number; name: string }[]; activity: { id: number; name: string }[] }
let deleted: string[]
let imported: Parameters<Cores['importTrail']>[0][]

// The cores of the moment, recording included, with deletes and imports that work.
const write = (hook: string, args: unknown = {}, screen: string | null = '/') =>
  dispatchTo({
    ...cores,
    listed: (kind) => items[kind],
    deleteItem: async (kind, id) => {
      if (id === 66) throw new Error('database is locked')
      deleted.push(`${kind} ${id}`)
      items[kind] = items[kind].filter((item) => item.id !== id)
    },
    importTrail: async (request) => {
      if (request.file === 'corrupt.gpx') return { ok: false, failure: 'format' }
      imported.push(request)
      return { ok: true, id: 31 }
    },
  })(hook, args, screen)

beforeEach(() => {
  items = {
    trail: [
      { id: 6, name: 'Col de la Croix' },
      { id: 66, name: 'DEVCHECK locked' },
    ],
    activity: [{ id: 13, name: 'Morning hike' }],
  }
  deleted = []
  imported = []
})

describe('the side of the data each hook works on', () => {
  // Every hook that changes something, under names with and without the prefix of the staged files.
  const CHANGES: [string, Record<string, unknown>][] = [
    ['record-start', {}],
    ['record-pause', {}],
    ['record-resume', {}],
    ['record-discard', {}],
    ['record-save', { name: 'Sunday walk', people: ['Ana'], tags: ['snow'] }],
    ['record-save', { name: 'DEVCHECK climb', people: ['DEVCHECK Ana'], tags: ['DEVCHECK snow'] }],
    ['select', { kind: 'trail', id: 6 }],
    ['clear-selection', {}],
    ['delete', { kind: 'trail', id: 6 }],
    ['delete', { kind: 'activity', id: 13 }],
    ['import-gpx', { file: 'import.gpx', name: 'Col de la Croix', difficulty: 'medium' }],
    ['import-gpx', { file: 'import.gpx', name: 'DEVCHECK climb', difficulty: 'medium' }],
    ['prepare-launch', { splash: 'still', holdMs: 3000 }],
  ]
  const READS = ['state', 'list', 'snapshot']
  const SIDE_CHANGES = ['make-copy', 'go-back']
  // The one write to the owner's data, and the two reads that list what it can add.
  const RECOVERY = ['recover-copies', 'recover-list', 'recover-add']

  it('is said of every hook the app answers', () => {
    expect([...new Set([...CHANGES.map(([name]) => name), ...READS, ...SIDE_CHANGES, ...RECOVERY])].sort()).toEqual(Object.keys(HOOKS).sort())
  })

  it.each(CHANGES)("has %s refused on the owner's data, and nothing changed: %j", async (name, args) => {
    side = 'owner'
    anAgentSession(true)
    await expect(write(name, args)).resolves.toEqual({ reply: 'refused', reason: "the app is on the owner's data, not on a check copy" })
    expect({ calls, deleted, imported, kept, live }).toEqual({ calls: [], deleted: [], imported: [], kept: 42, live: { id: 42, paused: true } })
    expect(cores.showTrail).not.toHaveBeenCalled()
    expect(cores.clearSelection).not.toHaveBeenCalled()
    expect(cores.prepareLaunch).not.toHaveBeenCalled()
  })

  it.each(CHANGES)('has %s run on the copy: %j', async (name, args) => {
    if (name !== 'record-start') aSessionStartedOnScreen(true)
    await expect(write(name, args)).resolves.toMatchObject({ reply: 'ok' })
  })
})

describe('delete', () => {
  it('deletes a trail or an activity by its id, whatever its name, and does not say the name', async () => {
    await expect(write('delete', { kind: 'trail', id: 6 })).resolves.toEqual({ reply: 'ok', data: { kind: 'trail', id: 6 } })
    await expect(write('delete', { kind: 'activity', id: 13 })).resolves.toEqual({ reply: 'ok', data: { kind: 'activity', id: 13 } })
    expect(deleted).toEqual(['trail 6', 'activity 13'])
  })

  it('answers a delete that fails with the cause', async () => {
    await expect(write('delete', { kind: 'trail', id: 66 })).resolves.toEqual({ reply: 'refused', reason: 'database is locked' })
  })

  it('refuses an id the app does not hold', async () => {
    await expect(write('delete', { kind: 'activity', id: 6 })).resolves.toEqual({ reply: 'refused', reason: 'no activity 6' })
  })

  it('refuses with another screen in front', async () => {
    await expect(write('delete', { kind: 'trail', id: 6 }, '/trails')).resolves.toEqual({
      reply: 'refused',
      reason: 'the map must be in front, not /trails',
    })
    expect(deleted).toEqual([])
  })

  it.each([[{ kind: 'route', id: 5 }], [{ kind: 'trail' }], [{ kind: 'trail', id: '5' }], [{ kind: 'trail', id: 5.5 }]])('refuses the arguments %j', async (args) => {
    await expect(write('delete', args)).resolves.toEqual({ reply: 'refused', reason: 'expected { kind: "trail" | "activity", id: <integer> }' })
  })
})

describe('import-gpx', () => {
  const request = { file: 'import.gpx', name: 'Col de la Croix', difficulty: 'medium' }

  it('imports the GPX the toolkit pushed, under the name it gives, and answers its id', async () => {
    await expect(write('import-gpx', request)).resolves.toEqual({ reply: 'ok', data: { id: 31, name: 'Col de la Croix' } })
    expect(imported).toEqual([{ ...request, sport: 'hike' }])
  })

  it('imports a trail for the sport given, a hike when none is', async () => {
    await expect(write('import-gpx', { ...request, sport: 'ride' })).resolves.toMatchObject({ reply: 'ok' })
    await write('import-gpx', request)
    expect(imported.map((trail) => trail.sport)).toEqual(['ride', 'hike'])
  })

  it('refuses with another screen in front', async () => {
    await expect(write('import-gpx', request, '/trail/new')).resolves.toMatchObject({ reason: 'the map must be in front, not /trail/new' })
    expect(imported).toEqual([])
  })

  it("refuses a file the app cannot import, with the screen's reason", async () => {
    await expect(write('import-gpx', { ...request, file: 'corrupt.gpx' })).resolves.toEqual({
      reply: 'refused',
      reason: 'the GPX is not imported: This file could not be read as GPX.',
    })
  })

  it.each([
    [{ ...request, file: '../databases/onfoot.db' }, 'expected the name of a file in the hook folder'],
    [{ ...request, file: '..' }, 'expected the name of a file in the hook folder'],
    [{ ...request, file: 3 }, 'expected the name of a file in the hook folder'],
    [{ ...request, name: undefined }, 'expected a name'],
    [{ ...request, name: ' ' }, 'expected a name'],
    [{ ...request, difficulty: 'Medium' }, 'expected difficulty "easy", "medium" or "hard"'],
    [{ ...request, description: 'x' }, 'unknown arguments: description'],
    [{ ...request, sport: 'unicycle' }, 'sport must be one of walk, hike, run, trail-run, ride'],
    [{ ...request, sport: null }, 'sport must be one of walk, hike, run, trail-run, ride'],
  ])('refuses the arguments %j', async (args, reason) => {
    await expect(write('import-gpx', args)).resolves.toEqual({ reply: 'refused', reason })
    expect(imported).toEqual([])
  })
})

describe('record-start', () => {
  it('starts a recording and keeps it as the agent session', async () => {
    await expect(dispatch('record-start')).resolves.toEqual({ reply: 'ok', data: { sessionId: 42 } })
    expect(kept).toBe(42)
  })

  it('starts a hike with no company when none is given', async () => {
    await dispatch('record-start')
    expect(cores.startRecording).toHaveBeenCalledWith('hike', [])
  })

  it('starts with the sport given', async () => {
    await expect(dispatch('record-start', { sport: 'trail-run' })).resolves.toMatchObject({ reply: 'ok' })
    expect(cores.startRecording).toHaveBeenCalledWith('trail-run', [])
  })

  it('starts with the company given', async () => {
    await expect(dispatch('record-start', { people: ['Ana', 'Ben'] })).resolves.toMatchObject({ reply: 'ok' })
    expect(cores.startRecording).toHaveBeenCalledWith('hike', ['Ana', 'Ben'])
  })

  it.each([
    [{ sport: 'unicycle' }, 'sport must be one of walk, hike, run, trail-run, ride'],
    [{ sport: 'Ride' }, 'sport must be one of walk, hike, run, trail-run, ride'],
    [{ sport: null }, 'sport must be one of walk, hike, run, trail-run, ride'],
    [{ effort: 'easy' }, 'unknown arguments: effort'],
    [{ people: 'Ana' }, 'people must be a list of names'],
    [{ people: ['Ana', ' '] }, 'people must be a list of names'],
    [{ tags: ['snow'] }, 'unknown arguments: tags'],
  ])('refuses the arguments %j', async (args, reason) => {
    await expect(dispatch('record-start', args)).resolves.toEqual({ reply: 'refused', reason })
    expect(cores.startRecording).not.toHaveBeenCalled()
  })

  it.each([
    ['already-active', 'a recording is already live'],
    ['permission-missing', 'location access "All the time" is missing; grant it on the phone'],
    ['location-off', 'location is off; turn it on'],
    ['app-behind', 'Lacet is not in front'],
  ] as const)('refuses rather than prompts: %s', async (outcome, reason) => {
    jest.mocked(cores.startRecording).mockResolvedValue(outcome)
    await expect(dispatch('record-start')).resolves.toEqual({ reply: 'refused', reason })
    expect(kept).toBeNull()
  })

  it('refuses with another screen in front', async () => {
    await expect(dispatch('record-start', {}, '/trails')).resolves.toEqual({
      reply: 'refused',
      reason: 'the map must be in front, not /trails',
    })
    expect(cores.startRecording).not.toHaveBeenCalled()
  })
})

describe('the hooks on the live recording', () => {
  it('pauses it', async () => {
    anAgentSession()
    await expect(dispatch('record-pause')).resolves.toEqual({ reply: 'ok', data: { sessionId: 42 } })
    expect(calls).toEqual(['pause'])
  })

  it('resumes it', async () => {
    anAgentSession(true)
    await expect(dispatch('record-resume')).resolves.toEqual({ reply: 'ok', data: { sessionId: 42 } })
    expect(calls).toEqual(['resume'])
  })

  it('refuses a resume rather than prompts', async () => {
    anAgentSession(true)
    jest.mocked(cores.resumeRecording).mockResolvedValue('location-off')
    await expect(dispatch('record-resume')).resolves.toEqual({ reply: 'refused', reason: 'location is off; turn it on' })
  })

  it('discards it and forgets it', async () => {
    anAgentSession()
    await expect(dispatch('record-discard')).resolves.toEqual({ reply: 'ok', data: { sessionId: 42 } })
    expect(calls).toEqual(['discard 42'])
    expect(kept).toBeNull()
  })

  it('saves it paused, the trail followed linked first, and forgets it', async () => {
    anAgentSession(true)
    await expect(dispatch('record-save', { name: 'climb', effort: 'hard' })).resolves.toEqual({
      reply: 'ok',
      data: { sessionId: 42, activityId: 31 },
    })
    expect(calls).toEqual(['stop for save', 'load', 'save 42'])
    expect(cores.saveRecording).toHaveBeenCalledWith(expect.anything(), { name: 'climb', effort: 'hard', rating: null, weather: null, sport: 'walk', comments: null, people: ['Zoé'], tags: [] })
    expect(kept).toBeNull()
  })

  it("saves it with the companions given, in place of the recording's company", async () => {
    anAgentSession(true)
    await expect(dispatch('record-save', { name: 'climb', people: ['Ana', 'Ben'] })).resolves.toMatchObject({ reply: 'ok' })
    expect(cores.saveRecording).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ people: ['Ana', 'Ben'] }))
  })

  it("keeps the recording's company when no companion is given", async () => {
    anAgentSession(true)
    await dispatch('record-save', { name: 'climb' })
    expect(cores.saveRecording).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ people: ['Zoé'] }))
  })

  it('saves it with the tags given, beside its companions', async () => {
    anAgentSession(true)
    await expect(dispatch('record-save', { name: 'climb', people: ['Ana'], tags: ['snow', 'dawn'] })).resolves.toMatchObject({ reply: 'ok' })
    expect(cores.saveRecording).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ people: ['Ana'], tags: ['snow', 'dawn'] }))
  })

  it('saves with no tag when none is given', async () => {
    anAgentSession(true)
    await dispatch('record-save', { name: 'climb', people: ['Ana'] })
    expect(cores.saveRecording).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ tags: [] }))
  })

  it('saves with no effort when none is given', async () => {
    anAgentSession(true)
    await expect(dispatch('record-save', { name: 'climb' })).resolves.toMatchObject({ reply: 'ok' })
    expect(cores.saveRecording).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ effort: null }))
  })

  it("keeps the recording's sport when no sport is given", async () => {
    anAgentSession(true)
    await dispatch('record-save', { name: 'climb', effort: 'easy' })
    expect(cores.saveRecording).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ sport: 'walk' }))
  })

  it("replaces the recording's sport with the one given", async () => {
    anAgentSession(true)
    await expect(dispatch('record-save', { name: 'climb', effort: 'easy', sport: 'ride' })).resolves.toMatchObject({ reply: 'ok' })
    expect(cores.saveRecording).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ sport: 'ride' }))
  })

  it('saves only a paused recording', async () => {
    anAgentSession()
    await expect(dispatch('record-save', { name: 'climb', effort: 'easy' })).resolves.toEqual({
      reply: 'refused',
      reason: 'only a paused recording is saved; pause it first',
    })
    expect(calls).toEqual([])
  })

  it.each([
    [{ effort: 'easy' }, 'expected a name'],
    [{ name: '', effort: 'easy' }, 'expected a name'],
    [{ name: 'climb', people: [' '] }, 'people must be a list of names'],
    [{ name: 'climb', effort: 'brutal' }, 'effort must be one of easy, moderate, hard, max'],
    [{ name: 'climb', effort: null }, 'effort must be one of easy, moderate, hard, max'],
    [{ name: 'climb', effort: 'easy', comments: 'x' }, 'unknown arguments: comments'],
    [{ name: 'climb', effort: 'easy', sport: 'unicycle' }, 'sport must be one of walk, hike, run, trail-run, ride'],
    [{ name: 'climb', effort: 'easy', sport: null }, 'sport must be one of walk, hike, run, trail-run, ride'],
    [{ name: 'climb', people: 'Ana' }, 'people must be a list of names'],
    [{ name: 'climb', people: ['Ana', 3] }, 'people must be a list of names'],
    [{ name: 'climb', people: null }, 'people must be a list of names'],
    [{ name: 'climb', tags: [' '] }, 'tags must be a list of names'],
    [{ name: 'climb', tags: 'snow' }, 'tags must be a list of names'],
    [{ name: 'climb', tags: ['snow', 3] }, 'tags must be a list of names'],
    [{ name: 'climb', tags: null }, 'tags must be a list of names'],
  ])('refuses a save with malformed arguments: %j', async (args, reason) => {
    anAgentSession(true)
    await expect(dispatch('record-save', args)).resolves.toEqual({ reply: 'refused', reason })
  })

  it('refuses a save whose recording ended under it', async () => {
    anAgentSession(true)
    jest.mocked(cores.loadRecording).mockResolvedValue(null)
    await expect(dispatch('record-save', { name: 'climb', effort: 'easy' })).resolves.toEqual({
      reply: 'refused',
      reason: 'the recording ended before its save',
    })
    expect(kept).toBe(42)
  })
})

describe('every recording hook but start', () => {
  const hooks: [string, Record<string, unknown>][] = [
    ['record-pause', {}],
    ['record-resume', {}],
    ['record-discard', {}],
    ['record-save', { name: 'climb', effort: 'easy' }],
  ]

  it.each(hooks)('%s acts on a recording started on the screen', async (name, args) => {
    aSessionStartedOnScreen(true)
    await expect(dispatch(name, args)).resolves.toMatchObject({ reply: 'ok', data: { sessionId: 40 } })
  })

  it.each(hooks)('%s refuses with no recording live', async (name, args) => {
    kept = 42
    await expect(dispatch(name, args)).resolves.toEqual({ reply: 'refused', reason: 'no recording is live' })
  })

  it.each(hooks)('%s refuses with the save form in front', async (name, args) => {
    anAgentSession(true)
    await expect(dispatch(name, args, '/activity/save')).resolves.toEqual({
      reply: 'refused',
      reason: 'the map must be in front, not /activity/save',
    })
    expect(calls).toEqual([])
  })
})

describe('prepare-launch', () => {
  it.each(['normal', 'still'])('gives the next launch the %s splash, and says so', async (splash) => {
    await expect(dispatch('prepare-launch', { splash, holdMs: 0 })).resolves.toEqual({ reply: 'ok', data: { splash, holdMs: 0 } })
    expect(cores.prepareLaunch).toHaveBeenCalledWith({ splash, holdMs: 0 })
  })

  it('holds its readiness back', async () => {
    await dispatch('prepare-launch', { splash: 'normal', holdMs: 3000 })
    expect(cores.prepareLaunch).toHaveBeenCalledWith({ splash: 'normal', holdMs: 3000 })
  })

  it('answers whatever screen is in front, and during an agent session', async () => {
    anAgentSession(true)
    await expect(dispatch('prepare-launch', { splash: 'still', holdMs: 0 }, '/settings')).resolves.toMatchObject({ reply: 'ok' })
  })

  it('is refused with the cause when Android refuses the splash', async () => {
    cores.prepareLaunch.mockRejectedValue(new Error('the splash module is missing'))
    await expect(dispatch('prepare-launch', { splash: 'still', holdMs: 0 })).resolves.toEqual({
      reply: 'refused',
      reason: 'the splash module is missing',
    })
  })

  it.each([
    [{ splash: 'first', holdMs: 0 }, 'splash must be "normal" or "still"'],
    [{ holdMs: 0 }, 'splash must be "normal" or "still"'],
    [{ splash: 'still' }, 'holdMs must be a whole number of milliseconds from 0 to 10000'],
    [{ splash: 'still', holdMs: -1 }, 'holdMs must be a whole number of milliseconds from 0 to 10000'],
    [{ splash: 'still', holdMs: 10001 }, 'holdMs must be a whole number of milliseconds from 0 to 10000'],
    [{ splash: 'still', holdMs: 0.5 }, 'holdMs must be a whole number of milliseconds from 0 to 10000'],
    [{ splash: 'still', holdMs: 0, times: 2 }, 'unknown arguments: times'],
  ])('refuses the arguments %j', async (args, reason) => {
    await expect(dispatch('prepare-launch', args)).resolves.toEqual({ reply: 'refused', reason })
    expect(cores.prepareLaunch).not.toHaveBeenCalled()
  })
})
