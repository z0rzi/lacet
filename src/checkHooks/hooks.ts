import type { ShowActivityOutcome } from '../activities/showActivity'
import type { ActivityFormFields, RecordingSession } from '../data/activities/types'
import type { Recovered } from '../data/db/checkHooks/keptActivities'
import type { DataSide } from '../data/side/sides'
import type { Difficulty } from '../data/trails/types'
import { EFFORTS, type Effort } from '../features'
import { LINKS_FIELDS, type FieldValues, type LinksValues } from '../fields/storedFields'
import type { FollowMode } from '../map/followCamera'
import type { MapMode } from '../map/mapMode'
import type { LoadedRecording } from '../recording/mapRecording'
import type { CaptureCheck } from '../recording/recordingController'
import type { RecordingPhase } from '../recording/recordingPhase'
import { DEFAULT_SPORT, SPORT_CODES, type Sport } from '../sport/sport'
import type { Splash } from '../splash'
import type { Selection } from '../store/mapStore'
import { DIFFICULTIES } from '../trails/difficulty'
import { gpxImportAlert, type GpxImportFailure } from '../trails/importAlerts'
import type { ShowTrailOutcome } from '../trails/showTrail'
import type { ThrownAwayBy } from './checkCopies'
import type { WentBack } from './goBack'
import type { LeftActivity, LeftOnCopy } from './keptCopies'
import {
  agentSessionLive,
  hook,
  mapInFront,
  noArguments,
  noRecordingToCopy,
  notWhileRecording,
  ok,
  okThenRestart,
  onCheckCopy,
  onOwnersData,
  ownerNotRecording,
  recordingLive,
  refused,
  WHILE_RECORDING,
  type AgentSessionRecord,
  type Hook,
  type LiveSession,
} from './hook'

interface StateRead {
  selection: Selection | null
  mapMode: MapMode
  followMode: FollowMode
  recording: RecordingPhase
  // The identity the build command gave the build, as the launch line carries it.
  build: unknown
}

type CaptureCheckRefusal = Exclude<CaptureCheck, 'ready'>

type Kind = Selection['kind']

// A trail or an activity, by its id.
type ItemRef = { kind: Kind; id: number }

interface Listed {
  id: number
}

// Where a snapshot's two files lie in the hook folder, as paths adb pulls.
export interface SnapshotFiles {
  database: string
  preferences: string
}

// A GPX the toolkit pushed into the hook folder, imported under the name the request gives.
interface HookFolderImport {
  file: string
  name: string
  difficulty: Difficulty
  sport: Sport
}

// What the next launch is asked for: its splash, and how long the app's readiness is held back.
export interface PreparedLaunch {
  splash: Splash
  holdMs: number
}

// What the hooks call in the app, the screens' own functions: injected, so a test fakes them.
export interface Cores {
  // The side of the data the app is on.
  side(): DataSide['name']
  // Writes the side, and whether a recording is live, where adb reads them without waking the app.
  publishSide(): void
  readState(): StateRead
  recordingPhase(): RecordingPhase
  // The trails or the activities, as their screen shows them.
  listed(kind: Kind): Listed[]
  showTrail(id: number): ShowTrailOutcome
  showActivity(id: number): ShowActivityOutcome
  clearSelection(): void
  // The database's consistent copy and the preferences without the last camera, in the hook folder.
  takeSnapshot(): Promise<SnapshotFiles>
  // Both choose the side the app opens once it restarts.
  makeCheckCopy(): Promise<void>
  goBackToOwnersData(by: ThrownAwayBy): Promise<WentBack>
  // The check copies thrown away, each by when it was.
  keptCopyTimes(): number[]
  // What one of them holds that the owner's data does not.
  leftOnCopy(copy: number): Promise<LeftOnCopy>
  // Adds one such activity to the owner's data; `added` is false for one it already holds.
  recoverActivity(left: LeftActivity): Promise<Recovered>
  // As the screen's delete does: a trail goes with its offline map, its activities unlinked.
  deleteItem(kind: Kind, id: number): Promise<void>
  importTrail(request: HookFolderImport): Promise<{ ok: true; id: number } | { ok: false; failure: GpxImportFailure }>
  liveSession(): LiveSession | null
  agentSession: AgentSessionRecord
  // A start from the map through the gate that prompts for nothing.
  startRecording(sport: Sport, company: readonly string[]): Promise<'started' | 'already-active' | CaptureCheckRefusal>
  pauseRecording(): Promise<void>
  // A resume through the gate that prompts for nothing.
  resumeRecording(): Promise<'resumed' | CaptureCheckRefusal>
  discardRecording(sessionId: number): Promise<void>
  stopForSave(): Promise<void>
  loadRecording(): Promise<LoadedRecording | null>
  fieldsWithNothingEntered(session: RecordingSession): FieldValues
  saveRecording(recording: LoadedRecording, fields: ActivityFormFields): Promise<number>
  prepareLaunch(launch: PreparedLaunch): Promise<void>
}

const isInteger = (value: unknown): value is number => Number.isInteger(value)

const isKind = (value: unknown): value is Kind => value === 'trail' || value === 'activity'

const kindOnly = (args: Record<string, unknown>): { kind: Kind } => {
  if (Object.keys(args).length !== 1 || !isKind(args.kind)) throw new Error('expected { kind: "trail" | "activity" }')
  return { kind: args.kind }
}

const ITEM_ARGUMENTS = 'expected { kind: "trail" | "activity", id: <integer> }'

const itemArgs = (args: Record<string, unknown>): ItemRef => {
  const { kind, id } = args
  if (Object.keys(args).length !== 2 || !isKind(kind) || !isInteger(id)) throw new Error(ITEM_ARGUMENTS)
  return { kind, id }
}

const copyArgs = (args: Record<string, unknown>): { copy: number } => {
  const { copy } = args
  if (Object.keys(args).length !== 1 || !isInteger(copy)) throw new Error('expected { copy: <integer> }')
  return { copy }
}

const leftArgs = (args: Record<string, unknown>): LeftActivity => {
  const { copy, id } = args
  if (Object.keys(args).length !== 2 || !isInteger(copy) || !isInteger(id)) throw new Error('expected { copy: <integer>, id: <integer> }')
  return { copy, id }
}

const inTheList = ({ kind, id }: ItemRef, _app: unknown, cores: Cores) =>
  cores.listed(kind).some((item) => item.id === id) ? null : `no ${kind} ${id}`

// A single name, so a request reads nothing outside the hook folder.
function hookFolderFile(value: unknown): string {
  if (typeof value !== 'string' || !/^[\w.-]+$/.test(value) || /^\.+$/.test(value)) throw new Error('expected the name of a file in the hook folder')
  return value
}

const isName = (value: unknown): value is string => typeof value === 'string' && value.trim() !== ''

function givenName(value: unknown): string {
  if (!isName(value)) throw new Error('expected a name')
  return value
}

function difficulty(value: unknown): Difficulty {
  const known = DIFFICULTIES.find((d) => d === value)
  if (!known) throw new Error('expected difficulty "easy", "medium" or "hard"')
  return known
}

// The effort a request names, none when it names none.
function givenEffort(value: unknown): Effort | null {
  if (value === undefined) return null
  const known = EFFORTS.find((effort) => effort === value)
  if (!known) throw new Error(`effort must be one of ${EFFORTS.join(', ')}`)
  return known
}

// The sport a request names, if it names one.
function givenSport(value: unknown): Sport | undefined {
  if (value === undefined) return undefined
  const known = SPORT_CODES.find((code) => code === value)
  if (!known) throw new Error(`sport must be one of ${SPORT_CODES.join(', ')}`)
  return known
}

function sportOrDefault(value: unknown): Sport {
  return givenSport(value) ?? DEFAULT_SPORT
}

// What a request carries besides the arguments its hook reads.
function noOtherArguments(rest: Record<string, unknown>, allowed: string[] = []): void {
  const unknown = Object.keys(rest).filter((key) => !allowed.includes(key))
  if (unknown.length > 0) throw new Error(`unknown arguments: ${unknown.join(', ')}`)
}

function importArguments(args: Record<string, unknown>): HookFolderImport {
  const { file, name, difficulty: level, sport: chosen, ...rest } = args
  noOtherArguments(rest)
  return { file: hookFolderFile(file), name: givenName(name), difficulty: difficulty(level), sport: sportOrDefault(chosen) }
}

// The cores' own answers, should a recording start between the guards and the core: anything but
// shown is a recording's.
function select({ kind, id }: ItemRef, cores: Cores) {
  const shown = (kind === 'activity' ? cores.showActivity(id) : cores.showTrail(id)).kind === 'shown'
  return shown ? ok(null) : refused(WHILE_RECORDING)
}

const CAPTURE_REFUSALS: Record<CaptureCheckRefusal | 'already-active', string> = {
  'already-active': 'a recording is already live',
  'permission-missing': 'location access "All the time" is missing; grant it on the phone',
  'location-off': 'location is off; turn it on',
  'app-behind': 'Lacet is not in front',
}

const liveSessionId = (cores: Cores) => cores.liveSession()?.id

const pausedOnly = (_args: unknown, _app: unknown, cores: Cores) =>
  cores.liveSession()?.paused ? null : 'only a paused recording is saved; pause it first'

// The names a request gives a links field, by the field's code, if it gives any.
function givenNames(value: unknown, code: string): string[] | undefined {
  if (value === undefined) return undefined
  if (!Array.isArray(value) || !value.every(isName)) throw new Error(`${code} must be a list of names`)
  return value
}

interface StartArguments {
  sport: Sport
  company: readonly string[]
}

// The company is given under the code of the companions' field, as a save gives it.
function startArguments(args: Record<string, unknown>): StartArguments {
  const { sport: chosen, people, ...rest } = args
  noOtherArguments(rest)
  return { sport: sportOrDefault(chosen), company: givenNames(people, 'people') ?? [] }
}

interface SaveArguments {
  name: string
  // None when no effort is given.
  effort: Effort | null
  // The sport that replaces the recording's; the recording's when absent.
  sport: Sport | undefined
  // The names given to a links field, by the field's code: they replace the recording's.
  links: Partial<LinksValues>
}

// A links field's names are given under the field's code: `people`, `tags`.
function saveArguments(args: Record<string, unknown>): SaveArguments {
  const { name, effort, sport: chosen, ...rest } = args
  noOtherArguments(rest, LINKS_FIELDS.map((field) => field.code))
  const links: Partial<LinksValues> = {}
  for (const { code } of LINKS_FIELDS) {
    const names = givenNames(rest[code], code)
    if (names) links[code] = names
  }
  return { name: givenName(name), effort: givenEffort(effort), sport: givenSport(chosen), links }
}

// Android 12 stops a splash's animation after 10 s.
const LONGEST_HOLD_MS = 10_000

function launchArguments(args: Record<string, unknown>): PreparedLaunch {
  const { splash, holdMs, ...rest } = args
  noOtherArguments(rest)
  if (splash !== 'normal' && splash !== 'still') throw new Error('splash must be "normal" or "still"')
  if (typeof holdMs !== 'number' || !Number.isInteger(holdMs) || holdMs < 0 || holdMs > LONGEST_HOLD_MS) {
    throw new Error(`holdMs must be a whole number of milliseconds from 0 to ${LONGEST_HOLD_MS}`)
  }
  return { splash, holdMs }
}

// Every hook the app answers, by the name the toolkit sends.
export const HOOKS: Record<string, Hook<Cores>> = {
  // It publishes the side too: a build deletes the published one before it installs, and a build that
  // failed starts no launch to write it again.
  state: hook({
    parse: noArguments,
    guards: [],
    run: async (_args, cores, app) => {
      cores.publishSide()
      return ok({ screen: app.screen, side: cores.side(), ...cores.readState(), agentSession: await agentSessionLive(cores) })
    },
  }),
  'make-copy': hook<object, Cores>({
    parse: noArguments,
    guards: [onOwnersData, noRecordingToCopy],
    run: async (_args, cores) => {
      await cores.makeCheckCopy()
      return okThenRestart(null)
    },
  }),
  'go-back': hook<object, Cores>({
    parse: noArguments,
    guards: [onCheckCopy],
    waitsOnlyFor: ['recording'],
    run: async (_args, cores) => okThenRestart(await cores.goBackToOwnersData('agent')),
  }),
  'recover-copies': hook<object, Cores>({
    parse: noArguments,
    guards: [onOwnersData, ownerNotRecording],
    run: (_args, cores) => ok({ copies: cores.keptCopyTimes() }),
  }),
  // One copy a call: a reply has a time limit, which reading them all could pass. Names leave the app
  // here, as the owner picks the activity by its name.
  'recover-list': hook<{ copy: number }, Cores>({
    parse: copyArgs,
    guards: [onOwnersData, ownerNotRecording],
    run: async ({ copy }, cores) => ok(await cores.leftOnCopy(copy)),
  }),
  // The one hook that writes to the owner's data.
  'recover-add': hook<LeftActivity, Cores>({
    parse: leftArgs,
    guards: [onOwnersData, ownerNotRecording],
    run: async (left, cores) => ok(await cores.recoverActivity(left)),
  }),
  'record-start': hook<StartArguments, Cores>({
    parse: startArguments,
    guards: [onCheckCopy, mapInFront],
    run: async (args, cores) => {
      const outcome = await cores.startRecording(args.sport, args.company)
      if (outcome !== 'started') return refused(CAPTURE_REFUSALS[outcome])
      const live = cores.liveSession()
      if (!live) throw new Error('the recording started but no session is live')
      await cores.agentSession.keep(live.id)
      return ok({ sessionId: live.id })
    },
  }),
  'record-pause': hook<object, Cores>({
    parse: noArguments,
    guards: [onCheckCopy, mapInFront, recordingLive],
    run: async (_args, cores) => {
      await cores.pauseRecording()
      return ok({ sessionId: liveSessionId(cores) })
    },
  }),
  'record-resume': hook<object, Cores>({
    parse: noArguments,
    guards: [onCheckCopy, mapInFront, recordingLive],
    run: async (_args, cores) => {
      const outcome = await cores.resumeRecording()
      return outcome === 'resumed' ? ok({ sessionId: liveSessionId(cores) }) : refused(CAPTURE_REFUSALS[outcome])
    },
  }),
  'record-discard': hook<object, Cores>({
    parse: noArguments,
    guards: [onCheckCopy, mapInFront, recordingLive],
    run: async (_args, cores) => {
      const sessionId = liveSessionId(cores)
      if (sessionId === undefined) throw new Error('no recording is live')
      await cores.discardRecording(sessionId)
      await cores.agentSession.drop()
      return ok({ sessionId })
    },
  }),
  'record-save': hook<SaveArguments, Cores>({
    parse: saveArguments,
    guards: [onCheckCopy, mapInFront, recordingLive, pausedOnly],
    run: async ({ name, effort, sport, links }, cores) => {
      const sessionId = liveSessionId(cores)
      await cores.stopForSave()
      const recording = await cores.loadRecording()
      if (!recording || recording.session.id !== sessionId) throw new Error('the recording ended before its save')
      const fields = { ...cores.fieldsWithNothingEntered(recording.session), effort, ...links }
      const activityId = await cores.saveRecording(recording, { name, sport: sport ?? recording.session.sport, ...fields })
      await cores.agentSession.drop()
      return ok({ sessionId, activityId })
    },
  }),
  // Ids only: the names may be the owner's, on a check copy too.
  list: hook({
    parse: kindOnly,
    guards: [],
    run: ({ kind }, cores: Cores) => ok({ ids: cores.listed(kind).map(({ id }) => id) }),
  }),
  select: hook({
    parse: itemArgs,
    guards: [onCheckCopy, notWhileRecording, inTheList],
    run: (args, cores: Cores) => select(args, cores),
  }),
  'clear-selection': hook<object, Cores>({
    parse: noArguments,
    guards: [onCheckCopy, notWhileRecording],
    run: (_args, cores) => {
      cores.clearSelection()
      return ok(null)
    },
  }),
  snapshot: hook({
    parse: noArguments,
    guards: [],
    run: async (_args, cores) => ok(await cores.takeSnapshot()),
  }),
  delete: hook({
    parse: itemArgs,
    guards: [onCheckCopy, mapInFront, inTheList],
    run: async ({ kind, id }, cores: Cores) => {
      await cores.deleteItem(kind, id)
      return ok({ kind, id })
    },
  }),
  'import-gpx': hook<HookFolderImport, Cores>({
    parse: importArguments,
    guards: [onCheckCopy, mapInFront],
    run: async (request, cores) => {
      const imported = await cores.importTrail(request)
      return imported.ok ? ok({ id: imported.id, name: request.name }) : refused(`the GPX is not imported: ${gpxImportAlert(imported.failure).message}`)
    },
  }),
  'prepare-launch': hook<PreparedLaunch, Cores>({
    parse: launchArguments,
    guards: [onCheckCopy],
    run: async (launch, cores) => {
      await cores.prepareLaunch(launch)
      return ok(launch)
    },
  }),
}
