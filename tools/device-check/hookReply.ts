import { quote } from './adb'
import { describeIdentity, identityOf } from './buildIdentity'
import { seconds } from './duration'
import { APP_PACKAGE } from './phoneState'

// The app's check-hook receiver (modules/check-hooks), registered only by a build with the flag.
const HOOK_ACTION = `${APP_PACKAGE}.CHECK_HOOK`

// The receiver's result codes besides a reply, which comes with data; a broadcast no receiver took
// keeps `am broadcast`'s initial 0.
const RESULT = { none: 0, noReply: 2 }

export type HookReply =
  | { reply: 'ok'; data: unknown }
  | { reply: 'refused'; reason: string }
  | { reply: 'not-ready'; loading: string[] }

export type Broadcast = { kind: 'reply'; reply: HookReply } | { kind: 'no-dispatcher' } | { kind: 'no-reply' }

// The phone's shell line for one hook: an ordered broadcast to Lacet alone, which `am broadcast`
// waits on, sent as a foreground one for its shorter time limit.
export const broadcastCommand = (hook: string, args: Record<string, unknown>) =>
  `am broadcast -a ${HOOK_ACTION} -p ${APP_PACKAGE} --receiver-foreground --es hook ${quote(hook)} --es args ${quote(JSON.stringify(args))}`

function replyOf(json: string): HookReply | null {
  let value: unknown
  try {
    value = JSON.parse(json)
  } catch {
    return null
  }
  if (typeof value !== 'object' || value === null) return null
  const { reply, data, reason, loading } = value as Record<string, unknown>
  if (reply === 'ok') return { reply, data }
  if (reply === 'refused' && typeof reason === 'string') return { reply, reason }
  if (reply === 'not-ready' && Array.isArray(loading) && loading.every((l) => typeof l === 'string')) return { reply, loading }
  return null
}

// `Broadcast completed: result=N[, data="…"]`, the data printed as the app set it, unescaped. The
// app's reply writer (src/checkHooks/reply.ts) is held to this reader by the cross-check test.
export function parseBroadcast(output: string): Broadcast {
  const m = /Broadcast completed: result=(-?\d+)(?:, data="([\s\S]*)")?\s*$/.exec(output)
  if (!m) throw new Error(`\`am broadcast\` printed no result: ${output.trim()}`)
  const code = Number(m[1])
  const data = m[2]
  if (data !== undefined) {
    const reply = replyOf(data)
    if (!reply) throw new Error(`an unreadable reply: ${data}`)
    return { kind: 'reply', reply }
  }
  if (code === RESULT.none) return { kind: 'no-dispatcher' }
  if (code === RESULT.noReply) return { kind: 'no-reply' }
  throw new Error(`\`am broadcast\` printed an unknown result: ${output.trim()}`)
}

// The app's refusal of a hook sent while another one runs.
export const isBusy = (reason: string) => reason.startsWith('busy: ')

const OTHER_BUILD = 'the installed build is not of this toolkit: `devcheck build` installs one that is'

const word = (value: unknown) => (typeof value === 'string' ? value : JSON.stringify(value))

function selectionOf(value: unknown): string {
  if (value === null) return 'none'
  const { kind, id } = (value ?? {}) as Record<string, unknown>
  return `${word(kind)} ${word(id)}`
}

function recordingOf({ recording, agentSession }: Record<string, unknown>): string {
  if (recording === 'idle') return 'idle'
  return `${word(recording)}, ${agentSession === true ? 'agent session' : 'not an agent session'}`
}

// A build that knows no copies is on the owner's data.
const sideOf = (side: unknown) => (side === 'copy' ? 'check copy' : "the owner's")

// The state hook's data, one reading a line.
export function stateReport(data: unknown): string {
  const read = (data ?? {}) as Record<string, unknown>
  const identity = identityOf(read.build)
  return [
    `screen: ${word(read.screen)}`,
    `data: ${sideOf(read.side)}`,
    `selection: ${selectionOf(read.selection)}`,
    `map mode: ${word(read.mapMode)}`,
    `follow mode: ${word(read.followMode)}`,
    `recording: ${recordingOf(read)}`,
    `build: ${identity ? describeIdentity(identity) : 'no identity (not made by `devcheck build`)'}`,
  ].join('\n')
}

// The import-gpx hook's data: the new trail.
export function importReport(data: unknown): string {
  const { id, name } = (data ?? {}) as Record<string, unknown>
  return `imported trail ${word(id)} "${word(name)}"`
}

// The delete hook's data: the item it deleted.
export function deleteReport(data: unknown): string {
  const { kind, id } = (data ?? {}) as Record<string, unknown>
  return `deleted ${word(kind)} ${word(id)}`
}

// The go-back hook's data: what became of a recording live on the check copy thrown away.
export function goBackReport(data: unknown): string {
  const { savedActivity, notSaved } = (data ?? {}) as Record<string, unknown>
  const recording = typeof savedActivity === 'number' ? '; the recording live on it is saved there' : typeof notSaved === 'string' ? `; the recording live on it could not be saved there: ${notSaved}` : ''
  return `the check copy is thrown away: the app is back on the owner's data${recording}`
}

// A check copy thrown away, named by when it was: what it holds that the owner's data does not, or why
// it cannot be read.
export type LeftOnCopy = { copy: number; activities: { id: number; name: string; distanceMeters: number }[]; unsavedRecording: boolean } | { copy: number; unreadable: string }

// The recover-copies hook's data: the kept copies, each by when it was thrown away.
export function keptCopiesIn(data: unknown): number[] {
  const { copies } = (data ?? {}) as { copies?: number[] }
  if (!Array.isArray(copies)) throw new Error(OTHER_BUILD)
  return copies
}

// The recover-list hook's data: what one copy holds.
export function leftOnCopyIn(data: unknown): LeftOnCopy {
  const left = (data ?? {}) as LeftOnCopy
  if (!('unreadable' in left) && !Array.isArray(left.activities)) throw new Error(OTHER_BUILD)
  return left
}

// The recover-add hook's data: the activity in the owner's data, added or there before.
export function recoverReport(data: unknown): string {
  const { id, name, added } = (data ?? {}) as Record<string, unknown>
  return added === true
    ? `added "${word(name)}" to the owner's data, as activity ${word(id)}`
    : `nothing added: the owner's data already holds it, as activity ${word(id)} "${word(name)}"`
}

const RECORD_DONE: Record<string, string> = {
  'record-start': 'started',
  'record-pause': 'paused',
  'record-resume': 'resumed',
  'record-discard': 'discarded',
  'record-save': 'saved',
}

// A recording hook's data: the recording it acted on, and the activity a save made.
export function recordReport(hook: string, data: unknown): string {
  const { sessionId, activityId } = (data ?? {}) as Record<string, unknown>
  const done = `recording ${word(sessionId)} ${RECORD_DONE[hook] ?? hook}`
  return activityId === undefined ? done : `${done} as activity ${word(activityId)}`
}

// The prepare-launch hook's data: what it asked of the next launch.
export function preparedReport(data: unknown): string {
  const { splash, holdMs } = (data ?? {}) as Record<string, unknown>
  const shows = `the next launch shows the ${word(splash)} splash`
  return typeof holdMs === 'number' && holdMs > 0 ? `${shows}, its readiness held back ${seconds(holdMs)}` : shows
}

const PLURAL = { trail: 'trails', activity: 'activities' } as const

// The list hook's data: the id of every item.
export function listReport(kind: 'trail' | 'activity', data: unknown): string {
  const { ids } = (data ?? {}) as Record<string, unknown>
  if (!Array.isArray(ids)) throw new Error(OTHER_BUILD)
  if (ids.length === 0) return `no ${PLURAL[kind]}`
  return `${ids.length} ${ids.length === 1 ? kind : PLURAL[kind]}: ${ids.map(word).join(', ')}`
}
