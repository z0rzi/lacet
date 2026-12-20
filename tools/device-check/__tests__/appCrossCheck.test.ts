// The dispatcher's debug-log line, which this file does not read, would open the app's database.
jest.mock('../../../src/log', () => ({ ...jest.requireActual('../../../src/log/errorClass'), logEvent: jest.fn() }))

import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { haversineMeters } from '../../../src/data/geo/metrics'
import { buildElevationProfile } from '../../../src/elevation/profile'
import { NO_PROGRESS, indexTrail, stepAlongTrail } from '../../../src/elevation/trailProgress'
import type { LocationFix } from '../../../src/location'
import { logcatLine } from '../../../src/log/logcatLine'
import { gateFixes } from '../../../src/recording/fixGate'
import { RECORDING_OPTIONS } from '../../../src/recording/options'
import { appLogEntries } from '../appLog'
import { IDENTITY_ENV, identityEnv, launchFromCapture } from '../buildIdentity'
import { captureLine, parseCapture } from '../capture'
import { buildRoute, destination, type RoutePoint } from '../geometry'
import { MOCK_SERVICE } from '../walk'
import { PACES, planJump, planMove, type Fix } from '../walkPlan'
import { createDispatcher } from '../../../src/checkHooks/dispatcher'
import { HOOKS, type Cores } from '../../../src/checkHooks/hooks'
import { replyText, type HookReply } from '../../../src/checkHooks/reply'
import { deleteReport, goBackReport, importReport, isBusy, keptCopiesIn, leftOnCopyIn, listReport, parseBroadcast, preparedReport, recordReport, recoverReport, stateReport } from '../hookReply'
import { onlyOnCopy, outcomeOnCopy, publishedSideIn, SIDE_FILE } from '../publishedSide'
import { snapshotFiles } from '../snapshotFiles'
import { EFFORTS as APP_EFFORTS } from '../../../src/features/effort/effort'
import { DIFFICULTIES as APP_DIFFICULTIES } from '../../../src/trails/difficulty'
import { DEFAULT_SPORT as APP_DEFAULT_SPORT, SPORT_CODES as APP_SPORTS } from '../../../src/sport/sport'
import { LINKS_FIELDS } from '../../../src/fields/storedFields'
import { LONGEST_HOLD_MS, SPLASHES } from '../appCommands'
import { parseCommand } from '../commandLine'
import { DEFAULT_SPORT, DIFFICULTIES, EFFORTS, SPORTS } from '../writeCommands'

// A walked route through the app's own pipeline: the location service's distance interval, the fix
// gate, then trail matching. If a change to either makes a planned walk record as something else
// (a dropped Jump, a fix matched to the other branch of a fold), this fails.

const START = { lat: 43.60445, lng: 1.44345 }

// Out 300 m east, a 10 m turn, back 300 m west: the two branches lie inside each other's match radius.
const turn = destination(START, 90, 300)
const back = destination(turn, 0, 10)
const FOLDED: RoutePoint[] = [
  { ...START, ele: 150 },
  { ...turn, ele: 160 },
  { ...back, ele: 160 },
  { ...destination(back, 270, 300), ele: 150 },
]

const T0 = 1_700_000_000_000

// Fixes are stamped a second apart; the service delivers only those 10 m or more from the last one.
function delivered(fixes: Fix[]): (LocationFix & { mark: number })[] {
  const out: (LocationFix & { mark: number })[] = []
  fixes.forEach((fix, i) => {
    const last = out[out.length - 1]
    if (last && haversineMeters(last.lat, last.lng, fix.lat, fix.lng) < RECORDING_OPTIONS.minDistanceM) return
    out.push({ lat: fix.lat, lng: fix.lng, ele: fix.ele, t: T0 + i * 1000, accuracy: fix.accuracy, mark: fix.mark })
  })
  return out
}

function recordWalk(speed: number) {
  const route = buildRoute(FOLDED)
  const fixes = [planJump(route, { mark: 0, offset: 0 }, 4), ...planMove(route, { mark: 0, offset: 0 }, { mark: route.length, offset: 0 }, speed, 4)]
  const points = delivered(fixes)
  const gate = gateFixes(points, null, null)
  const profile = buildElevationProfile([FOLDED])
  if (!profile) throw new Error('degenerate route')
  const trail = indexTrail(profile)
  let progress = NO_PROGRESS
  const offBranch: { mark: number; s: number | null }[] = []
  for (const point of points) {
    progress = stepAlongTrail(progress, point, trail)
    if (!progress.matched || progress.s === null || Math.abs(progress.s - point.mark) > 5) offBranch.push({ mark: point.mark, s: progress.s })
  }
  return { points, gate, offBranch }
}

describe.each([
  ['fast', PACES.fast],
  ['walk', PACES.walk],
])('a %s walk along a folded route, through the app', (_pace, speed) => {
  const { points, gate, offBranch } = recordWalk(speed)

  it('passes the fix gate whole', () => {
    expect(gate.droppedJump).toBe(0)
    expect(gate.droppedAccuracy).toBe(0)
    expect(gate.kept).toHaveLength(points.length)
  })

  it('stays matched to the branch being walked', () => {
    expect(offBranch).toEqual([])
  })
})

it('records fast walks about 16 m apart', () => {
  const { points } = recordWalk(PACES.fast)
  const gaps = points.slice(1, 15).map((p, i) => haversineMeters(points[i].lat, points[i].lng, p.lat, p.lng))
  for (const gap of gaps) expect(gap).toBeCloseTo(16, 0)
})

describe("the toolkit's reading of the app's debug-log mirror", () => {
  it("reads back what the app's writer puts in logcat, through the capture too", () => {
    const line = logcatLine({ t: 1_763_194_321_640, level: 'info', area: 'map', message: 'heading watch', detail: '{"on":false}' })
    const entry = { time: '11-15 09:12:01.640', pid: 21603, area: 'map', text: 'info map heading watch {"on":false}' }
    const read = appLogEntries(`11-15 09:12:01.640 21603 21650 I ReactNativeJS: ${line}`)
    expect(read).toEqual([entry])
    expect(parseCapture(read.map(captureLine).join('\n'))).toEqual([{ kind: 'entry', entry }])
  })
})

describe("the build's identity, from the build command to the toolkit", () => {
  const identity = { commit: 'c7f942b1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7', uncommitted: '9a8b7c6d5e4f', fingerprint: '5f0c1a2b3c4d5e6f708192a3b4c5d6e7f8091a2b' }

  // The config as the build embeds it for expo-constants (its own script, run as Gradle runs it)
  // under the build command's environment, then the app's launch line as logcat and the capture
  // carry it. The script runs outside Jest, whose `process.env` the config loader does not see.
  function launchLineOf(env: Record<string, string>): string {
    const root = join(__dirname, '..', '..', '..')
    const out = mkdtempSync(join(tmpdir(), 'app-config-'))
    try {
      const childEnv: NodeJS.ProcessEnv = { ...process.env }
      for (const name of Object.values(IDENTITY_ENV)) delete childEnv[name]
      const run = spawnSync(process.execPath, [join(root, 'node_modules', 'expo-constants', 'scripts', 'getAppConfig.js'), root, out], { env: { ...childEnv, ...env }, encoding: 'utf8' })
      if (run.status !== 0) throw new Error(`getAppConfig failed: ${run.stderr}`)
      const config: unknown = JSON.parse(readFileSync(join(out, 'app.config'), 'utf8'))
      let line = ''
      jest.isolateModules(() => {
        jest.doMock('expo-constants', () => ({ __esModule: true, default: { expoConfig: config } }))
        const { coldStartDetail } = jest.requireActual('../../../src/log/launchDetail') as typeof import('../../../src/log/launchDetail')
        line = logcatLine({ t: 1_763_194_321_640, level: 'info', area: 'launch', message: 'cold start', detail: JSON.stringify(coldStartDetail()) })
      })
      return line
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  }

  const launchOf = (env: Record<string, string>) =>
    launchFromCapture(appLogEntries(`11-15 09:12:01.640 21603 21650 I ReactNativeJS: ${launchLineOf(env)}`).map(captureLine).join('\n'))

  it('is read back from the launch line of a build the command made', () => {
    expect(launchOf(identityEnv(identity))).toEqual({ time: '11-15 09:12:01.640', identity })
    expect(launchOf(identityEnv({ ...identity, uncommitted: null }))).toEqual({ time: '11-15 09:12:01.640', identity: { ...identity, uncommitted: null } })
  })

  it('is none on the launch line of a build made without the command', () => {
    expect(launchOf({})).toEqual({ time: '11-15 09:12:01.640', identity: null })
  })
})

describe("the toolkit's reading of a check hook's reply", () => {
  // As `am broadcast` prints the result the app's receiver set (modules/check-hooks).
  const printed = (reply: HookReply) =>
    `Broadcasting: Intent { act=com.zorzi.onfootrn.CHECK_HOOK flg=0x10400000 pkg=com.zorzi.onfootrn (has extras) }\nBroadcast completed: result=1, data="${replyText(reply)}"\n`

  it.each<HookReply>([
    { reply: 'ok', data: { id: 3, name: '"quoted" climb' } },
    { reply: 'refused', reason: 'the map must be in front, not /activity/save' },
    { reply: 'not-ready', loading: ['launch', 'offline packs'] },
  ])('reads back what the app wrote: $reply', (reply) => {
    expect(parseBroadcast(printed(reply))).toEqual({ kind: 'reply', reply })
  })

  const build = { commit: 'c7f942b1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7', uncommitted: '9a8b7c6d5e4f', fingerprint: '5f0c1a2b3c4d' }
  const trails = [
    { id: 3, name: 'Tour du Canigou' },
    { id: 5, name: 'climb' },
  ]
  const files = {
    database: '/storage/emulated/0/Android/data/com.zorzi.onfootrn/files/hooks/snapshot.db',
    preferences: '/storage/emulated/0/Android/data/com.zorzi.onfootrn/files/hooks/snapshot-preferences.json',
  }
  // The agent session is 42; a session 40 was started on the screen.
  const appWith = (recording: 'idle' | 'recording' | 'paused', sessionId = 42): Cores => {
    let live = recording === 'idle' ? null : { id: sessionId, paused: recording === 'paused' }
    return {
      side: () => 'copy',
      publishSide: () => undefined,
      readState: () => ({ selection: { kind: 'activity', id: 12 }, mapMode: 'activity', followMode: 'off', recording, build }),
      recordingPhase: () => recording,
      listed: (kind) => ({ trail: trails, activity: [{ id: 12, name: 'Sunday walk' }] })[kind],
      showTrail: () => ({ kind: 'shown' }),
      showActivity: () => ({ kind: 'shown' }),
      clearSelection: () => undefined,
      takeSnapshot: () => Promise.resolve(files),
      makeCheckCopy: async () => {},
      goBackToOwnersData: async () => ({ savedActivity: null, notSaved: null }),
      keptCopyTimes: () => [1787400000000, 1787300000000],
      leftOnCopy: async (copy) =>
        copy === 1787300000000 ? { copy, unreadable: 'made by a newer build' } : { copy, activities: [{ id: 20, name: 'Morning "hike"', distanceMeters: 11800.5 }], unsavedRecording: true },
      recoverActivity: async ({ copy, id }) => ({ id: 31, name: `${id} of ${copy}`, added: id === 20 }),
      liveSession: () => live,
      agentSession: { read: async () => 42, keep: async () => {}, drop: async () => {} },
      startRecording: async () => {
        live = { id: 42, paused: false }
        return 'started'
      },
      pauseRecording: async () => {},
      resumeRecording: async () => 'resumed',
      discardRecording: async () => {},
      stopForSave: async () => {},
      loadRecording: async () => ({
        session: { id: sessionId, startedAt: 0, linkedTrailId: null, pausedAt: 1, pausedMs: 0, currentSegment: 0, segmentStartedAt: 0, sport: 'hike', company: [] },
        segments: [],
      }),
      fieldsWithNothingEntered: (session) => ({ effort: null, rating: null, weather: null, comments: null, people: session.company, tags: [] }),
      saveRecording: async () => 31,
      deleteItem: async (_kind, id) => {
        if (id === 9) throw new Error('database is locked')
      },
      importTrail: async () => ({ ok: true, id: 31 }),
      prepareLaunch: async () => {},
    }
  }

  async function answered(cores: Cores, hook: string, args: Record<string, unknown> = {}): Promise<unknown> {
    const dispatch = createDispatcher({ hooks: HOOKS, cores, app: () => ({ screen: '/', loading: [] }) })
    const read = parseBroadcast(printed(await dispatch({ hook, args: JSON.stringify(args) })))
    if (read.kind !== 'reply' || read.reply.reply !== 'ok') throw new Error(`${hook}: no ok reply`)
    return read.reply.data
  }
  const dataOf = (hook: string, args: Record<string, unknown> = {}) => answered(appWith('idle'), hook, args)

  it("prints the app's list hook answer: how many items, and their ids", async () => {
    expect(listReport('trail', await dataOf('list', { kind: 'trail' }))).toBe('2 trails: 3, 5')
    expect(listReport('activity', await dataOf('list', { kind: 'activity' }))).toBe('1 activity: 12')
    expect(listReport('activity', await answered({ ...appWith('idle'), listed: () => [] }, 'list', { kind: 'activity' }))).toBe('no activities')
  })

  it('says that a build which lists its items another way is to be built again, rather than that there are none', () => {
    expect(() => listReport('trail', { devcheck: [], others: 3 })).toThrow('the installed build is not of this toolkit: `devcheck build` installs one that is')
  })

  it("prints the app's import-gpx and delete answers", async () => {
    expect(importReport(await dataOf('import-gpx', { file: 'import.gpx', name: 'Col de la "Croix"', difficulty: 'easy', sport: 'ride' }))).toBe('imported trail 31 "Col de la "Croix""')
    expect(deleteReport(await dataOf('delete', { kind: 'trail', id: 5 }))).toBe('deleted trail 5')
  })

  it("prints the app's go-back answer, and what became of the recording live on the copy", async () => {
    expect(goBackReport(await dataOf('go-back'))).toBe("the check copy is thrown away: the app is back on the owner's data")
    const wentBack = (went: Awaited<ReturnType<Cores['goBackToOwnersData']>>) => answered({ ...appWith('recording'), goBackToOwnersData: async () => went }, 'go-back')
    expect(goBackReport(await wentBack({ savedActivity: 31, notSaved: null }))).toContain('; the recording live on it is saved there')
    expect(goBackReport(await wentBack({ savedActivity: null, notSaved: 'disk full' }))).toContain('; the recording live on it could not be saved there: disk full')
  })

  it("reads the app's answers on the activities left on check copies", async () => {
    const onOwnersData: Cores = { ...appWith('idle'), side: () => 'owner' }
    const copies = keptCopiesIn(await answered(onOwnersData, 'recover-copies'))
    expect(copies).toEqual(onOwnersData.keptCopyTimes())
    for (const copy of copies) expect(leftOnCopyIn(await answered(onOwnersData, 'recover-list', { copy }))).toEqual(await onOwnersData.leftOnCopy(copy))
    const added = (id: number) => answered(onOwnersData, 'recover-add', { copy: 1787400000000, id })
    expect(recoverReport(await added(20))).toBe('added "20 of 1787400000000" to the owner\'s data, as activity 31')
    expect(recoverReport(await added(21))).toBe('nothing added: the owner\'s data already holds it, as activity 31 "21 of 1787400000000"')
  })

  it('tells a hook refused for another one still running', async () => {
    let finish = (_: typeof files) => {}
    const dispatch = createDispatcher({
      hooks: HOOKS,
      cores: { ...appWith('idle'), takeSnapshot: () => new Promise((resolve) => (finish = resolve)) },
      app: () => ({ screen: '/', loading: [] }),
    })
    const running = dispatch({ hook: 'snapshot', args: '{}' })
    const busy = await dispatch({ hook: 'state', args: '{}' })
    finish(files)
    await running
    expect(busy.reply === 'refused' && isBusy(busy.reason)).toBe(true)
    expect(isBusy('the database did not open: file is not a database')).toBe(false)
  })

  it("prints the app's state hook answer", async () => {
    expect(stateReport(await dataOf('state'))).toBe(
      [
        'screen: /',
        'data: check copy',
        'selection: activity 12',
        'map mode: activity',
        'follow mode: off',
        'recording: idle',
        'build: c7f942b1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7, uncommitted changes 9a8b7c6d5e4f, native fingerprint 5f0c1a2b3c4d',
      ].join('\n'),
    )
  })

  it('says whose recording the state hook found', async () => {
    expect(stateReport(await answered(appWith('paused'), 'state'))).toContain('recording: paused, agent session')
    expect(stateReport(await answered(appWith('recording', 40), 'state'))).toContain('recording: recording, not an agent session')
  })

  it.each([
    ['record-start', 'idle', {}, 'recording 42 started'],
    ['record-start', 'idle', { sport: 'ride' }, 'recording 42 started'],
    ['record-start', 'idle', { people: ['Ana'] }, 'recording 42 started'],
    ['record-pause', 'recording', {}, 'recording 42 paused'],
    ['record-resume', 'paused', {}, 'recording 42 resumed'],
    ['record-discard', 'paused', {}, 'recording 42 discarded'],
    ['record-save', 'paused', { name: 'climb', effort: 'easy' }, 'recording 42 saved as activity 31'],
    ['record-save', 'paused', { name: 'climb' }, 'recording 42 saved as activity 31'],
    ['record-save', 'paused', { name: 'climb', effort: 'easy', sport: 'ride' }, 'recording 42 saved as activity 31'],
    ['record-save', 'paused', { name: 'climb', people: ['Ana'] }, 'recording 42 saved as activity 31'],
    ['record-save', 'paused', { name: 'climb', people: ['Ana'], tags: ['snow'] }, 'recording 42 saved as activity 31'],
  ] as const)("prints the app's %s answer", async (hook, recording, args, printedAnswer) => {
    expect(recordReport(hook, await answered(appWith(recording), hook, args))).toBe(printedAnswer)
  })

  it("prints the app's prepare-launch answer, for each splash and up to the longest hold the toolkit sends", async () => {
    const printedFor = async (splash: string, holdMs: number) => preparedReport(await dataOf('prepare-launch', { splash, holdMs }))
    expect(await Promise.all(SPLASHES.map((splash) => printedFor(splash, 0)))).toEqual([
      'the next launch shows the normal splash',
      'the next launch shows the still splash',
    ])
    expect(await printedFor('normal', LONGEST_HOLD_MS)).toBe('the next launch shows the normal splash, its readiness held back 10.00 s')
    await expect(dataOf('prepare-launch', { splash: 'normal', holdMs: LONGEST_HOLD_MS + 1 })).rejects.toThrow('no ok reply')
  })

  it("reads the paths of the app's snapshot hook answer", async () => {
    expect(snapshotFiles(await dataOf('snapshot'))).toEqual(files)
  })
})

// What the app's writer puts in the hook folder, on this side and with this recording.
function publishedBy(side: 'owner' | 'copy', recording: 'idle' | 'paused' | null, byOwner: number | null): { name: string; text: string } {
  const written: { name: string; text: string }[] = []
  jest.isolateModules(() => {
    jest.doMock('../../../src/checkHooks/hookFolder', () => ({ writeHookFile: (name: string, text: string) => written.push({ name, text }) }))
    jest.doMock('../../../src/checkHooks/checkCopies', () => ({ openCopy: () => (side === 'copy' ? { path: '/copy', since: 1 } : null), lastReturns: () => ({ any: byOwner, byOwner }), ownerTookBackAt: () => null }))
    jest.doMock('../../../src/data/side/openedSide', () => ({ openedSide: { name: side } }))
    jest.doMock('../../../src/recording/recordingStore', () => ({
      useRecordingStore: { getState: () => ({ resumeSettled: recording !== null }) },
      currentRecordingPhase: () => recording,
    }))
    const { publishSide } = jest.requireActual('../../../src/checkHooks/publishedSide') as typeof import('../../../src/checkHooks/publishedSide')
    publishSide()
  })
  return written[0]
}

describe("the toolkit's reading of the side the app publishes", () => {
  it.each([
    ['owner', 'idle', false, null],
    ['owner', 'paused', true, 1_787_400_000_000],
    ['copy', 'idle', false, null],
    ['copy', null, null, 1_787_400_000_000],
  ] as const)('reads back the side %s with a recording %s, from the file it is in', (side, recording, live, tookBackAt) => {
    const { name, text } = publishedBy(side, recording, tookBackAt)
    expect(SIDE_FILE).toMatch(new RegExp(`/hooks/${name}$`))
    const output = `written=2026-12-19 10:00:01\nnow=1787400060\n${text}\ninstalled=lastUpdateTime=2026-12-19 10:00:00\n`
    expect(publishedSideIn(output)).toEqual({ side, since: side === 'copy' ? 1 : tookBackAt, recording: live, ownerTookBack: tookBackAt && { at: tookBackAt, ago: 60_000 } })
  })
})

it("sends what only a copy takes by the side the app's own writer publishes", () => {
  const dir = mkdtempSync(join(tmpdir(), 'devcheck-side-'))
  try {
    const sentOn = (side: 'owner' | 'copy') => {
      mkdirSync(join(dir, dirname(SIDE_FILE)), { recursive: true })
      writeFileSync(join(dir, SIDE_FILE), publishedBy(side, 'idle', null).text)
      return spawnSync('sh', ['-c', onlyOnCopy(['true']).replaceAll('/sdcard', `${dir}/sdcard`)], { encoding: 'utf8' }).stdout
    }
    expect([sentOn('copy'), sentOn('owner')].map(outcomeOnCopy)).toEqual(['sent', 'not sent'])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

describe('the service that fakes the position', () => {
  const androidOf = (path: string) => readFileSync(join(__dirname, '..', '..', '..', 'modules', 'check-hooks', 'android', 'src', 'main', path), 'utf8')

  it('is stopped by the app under the name the toolkit starts it by, its package visible to the app', () => {
    const [name, service] = MOCK_SERVICE.split('/')
    expect(androidOf('java/expo/modules/checkhooks/CheckHooksModule.kt')).toContain(`ComponentName("${name}", "${name}${service}")`)
    expect(androidOf('AndroidManifest.xml')).toContain(`<package android:name="${name}" />`)
  })
})

describe("the toolkit's copies of the app's values", () => {
  it("takes the app's difficulties and efforts, and sends them as the app spells them", () => {
    expect(DIFFICULTIES.map((d) => d.toLowerCase())).toEqual(APP_DIFFICULTIES)
    expect(EFFORTS.map((e) => e.toLowerCase())).toEqual(APP_EFFORTS)
  })

  it("takes the app's sports and its default one, spelled as the app stores them", () => {
    expect(SPORTS).toEqual(APP_SPORTS)
    expect(DEFAULT_SPORT).toBe(APP_DEFAULT_SPORT)
  })

  it("gives record save the names of every links field of the app, by the field's code", () => {
    expect(parseCommand(['record', 'save', 'climb', '--with', 'Ana', '--tag', 'Ana'])).toEqual(
      expect.objectContaining({ names: Object.fromEntries(LINKS_FIELDS.map((field) => [field.code, ['Ana']])) }),
    )
  })
})
