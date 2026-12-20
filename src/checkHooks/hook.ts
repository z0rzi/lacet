import type { DataSide } from '../data/side/sides'
import type { RecordingPhase } from '../recording/recordingPhase'
import type { HookReply, Loading } from './reply'

// What a hook reads of the app besides its cores: the route in front and what still loads.
export interface AppView {
  screen: string | null
  loading: Loading[]
  // Why the database did not open, when it did not: the app then never loads.
  databaseError?: string
}

type Answer = Exclude<HookReply, { reply: 'not-ready' }>

export const ok = (data: unknown): Answer => ({ reply: 'ok', data })
export const okThenRestart = (data: unknown): Answer => ({ reply: 'ok', data, restarts: true })
export const refused = (reason: string): Answer => ({ reply: 'refused', reason })
// A throw is answered with its message: the reply goes to adb, never into the log.
export const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error))
export const refusalOf = (error: unknown): Answer => refused(messageOf(error))

// A rule applied before a hook's core runs: null lets it run, a string is the refusal.
type Guard<A, C> = (args: A, app: AppView, cores: C) => string | null | Promise<string | null>

interface HookDeclaration<A, C> {
  // The request's arguments read into what the hook runs on; a throw is the refusal.
  parse(args: Record<string, unknown>): A
  guards: Guard<A, C>[]
  // All the hook waits for: the rest may still load, or the database may not have opened. A hook that
  // does not say waits for the whole app.
  waitsOnlyFor?: Loading[]
  run(args: A, cores: C, app: AppView): Answer | Promise<Answer>
}

export interface Hook<C> {
  waitsOnlyFor?: Loading[]
  answer(args: Record<string, unknown>, app: AppView, cores: C): Promise<Answer>
}

export function hook<A, C>({ parse, guards, waitsOnlyFor, run }: HookDeclaration<A, C>): Hook<C> {
  return {
    waitsOnlyFor,
    answer: async (args, app, cores) => {
      let parsed: A
      try {
        parsed = parse(args)
      } catch (error) {
        return refusalOf(error)
      }
      for (const guard of guards) {
        const reason = await guard(parsed, app, cores)
        if (reason !== null) return refused(reason)
      }
      return run(parsed, cores, app)
    },
  }
}

export const noArguments = (args: Record<string, unknown>): object => {
  if (Object.keys(args).length > 0) throw new Error('this hook takes no arguments')
  return {}
}

const MAP_ROUTE = '/'

// A write never pulls a recording or a trail from under another screen.
export const mapInFront: Guard<unknown, unknown> = (_args, { screen }) =>
  screen === MAP_ROUTE ? null : `the map must be in front, not ${screen ?? 'no screen'}`

// While recording, the map shows the recording and the trail it follows: no hook changes that.
export const WHILE_RECORDING = 'refused while recording: a hook never changes what the map shows of a recording'

const whileIdle =
  (reason: string): Guard<unknown, { recordingPhase(): RecordingPhase }> =>
  (_args, _app, cores) =>
    cores.recordingPhase() === 'idle' ? null : reason

export const notWhileRecording = whileIdle(WHILE_RECORDING)

interface SideRead {
  side(): DataSide['name']
}

export const onOwnersData: Guard<unknown, SideRead> = (_args, _app, cores) =>
  cores.side() === 'owner' ? null : "the app is on a check copy, not on the owner's data"

// The one rule that protects the owner's data: a hook that changes anything runs on a check copy alone,
// but for the one that brings an activity back to the owner's data.
export const onCheckCopy: Guard<unknown, SideRead> = (_args, _app, cores) =>
  cores.side() === 'copy' ? null : "the app is on the owner's data, not on a check copy"

export const RECORDING_LIVE = 'a recording is live: the check copy is made once it has ended'

export const noRecordingToCopy = whileIdle(RECORDING_LIVE)

export const ownerNotRecording = whileIdle('a recording is live: nothing is recovered until it has ended')

// The recording live now, as the recording store mirrors its durable row.
export interface LiveSession {
  id: number
  paused: boolean
}

// The session a `record start` hook started, kept across a relaunch.
export interface AgentSessionRecord {
  read(): Promise<number | null>
  keep(sessionId: number): Promise<void>
  drop(): Promise<void>
}

interface RecordingRead {
  liveSession(): LiveSession | null
  agentSession: Pick<AgentSessionRecord, 'read'>
}

// Whether the recording live now is one a hook started.
export async function agentSessionLive(cores: RecordingRead): Promise<boolean> {
  const live = cores.liveSession()
  return live !== null && live.id === (await cores.agentSession.read())
}

export const recordingLive: Guard<unknown, Pick<RecordingRead, 'liveSession'>> = (_args, _app, cores) =>
  cores.liveSession() ? null : 'no recording is live'
