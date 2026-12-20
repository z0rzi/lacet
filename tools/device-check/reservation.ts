import { join } from 'node:path'
import { clock } from './duration'
import { lockFile, underLock } from './lockFile'
import { isRunning, type ProcessRef, type Processes } from './processes'
import { readSaved, save } from './savedJson'

// Who reserves: the checkout the agent works in, with its branch, and the process of its session.
export interface Agent {
  checkout: string
  branch: string
  // Null when none is known, in a terminal: only silence then ends its reservation.
  session: ProcessRef | null
}

// How long a phone stays with whoever has it without a sign from them: an agent that sends no command,
// or the owner who took it back.
export const HELD_MINUTES = 10

// A check copy, named by when it was opened, on the phone's clock, which tells it from any other.
export type CheckCopy = number

interface Holder extends Agent {
  code: string
  since: number
  // The commands running, each by its process.
  running: ProcessRef[]
  // When the last command ended, or the phone was reserved.
  quietSince: number
  // The process making the phone ready for this holder, which nobody has the code of until it is done:
  // the reservation lasts exactly as long as that process does. Null once the phone is ready.
  preparing: ProcessRef | null
  // The check copy made for this holder; null with none made.
  copy: CheckCopy | null
}

// A holder gone without leaving the phone clean: its checkout, and the commands it may have left
// running.
export type GoneHolder = Pick<Holder, 'checkout' | 'running'>

// An agent in the queue, for as long as its command runs and its session is open.
interface Waiter extends Pick<Agent, 'session'> {
  process: ProcessRef
}

interface State {
  holder: Holder | null
  // The last holder that lost the phone without a release, to its own silence or to the owner, and
  // whether another agent reserved since.
  lost: { holder: Holder; to: 'silence' | 'owner'; overtaken: boolean } | null
  // Whose traces the phone may still hold; null once it was made ready for another, or released clean.
  gone: GoneHolder | null
  // In order of arrival.
  queue: Waiter[]
}

const EMPTY: State = { holder: null, lost: null, gone: null, queue: [] }

// What a run reads of the phone before it goes by the reservation.
export interface Look {
  // For how long the owner has had the phone back, in milliseconds; null when the phone tells of no such
  // time.
  ownerTookBackAgo: number | null
}

interface Surroundings<L extends Look> {
  // The folder the state is kept in, one file a phone.
  dir: string
  // Reads the phone's serial, which may wait for a lost phone.
  serial(): Promise<string>
  now(): number
  look(): Promise<L>
  processes: Processes
}

// How a free phone is handed to an agent.
export interface Handing {
  // What keeps a free phone from being reserved now, as the agent is told; null when nothing does.
  obstacle(): Promise<string | null>
  // Makes the phone ready for its new holder, once no one else can reserve it; `gone` is the holder
  // that went away without a release. Gives the check copy it made, null with none made. A throw frees the
  // phone, and is what the agent is told.
  prepare(gone: GoneHolder | null): Promise<CheckCopy | null>
}

// How an agent waits in the queue.
interface Waiting extends Handing {
  // Takes the agent's place and what it waits for, each time one of them changes.
  say(line: string): void
  // Returns when it is time to look at the phone again.
  pause(): Promise<void>
}

// A code refused: it no longer holds the phone, or never did.
export class NotTheHolder extends Error {}

export interface PhoneReservation<L> {
  // Gives the phone to the agent: the code its commands take. Refused while another agent has the
  // phone or waits for it, or something else keeps it.
  reserve(agent: Agent, handing: Handing): Promise<string>
  // Gives the phone to the agent at its turn, first come first served. Its place lasts as long as
  // this process and its session do.
  queue(agent: Agent, waiting: Waiting): Promise<string>
  // Refused while an agent has the phone, for a command that runs with no reservation. Agents that wait
  // for their turn are not in its way.
  requireNotHeld(): Promise<void>
  // Runs a command that uses the phone, refused unless `code` holds it. The phone stays reserved for
  // as long as the command runs, which takes the look that let it in.
  use<T>(code: string | null, command: (look: L) => Promise<T>): Promise<T>
  // Refuses to go on with the command this process runs once the phone went from its holder; gives a new
  // look.
  stillHeld(): Promise<L>
  // Counts a process this command starts among the commands running, so that it keeps the phone, and is
  // known to whoever cleans it, should this command die first.
  alsoRuns(process: ProcessRef): Promise<void>
  // The check copy of the reservation this process runs in; null with none made.
  ownCopy(): Promise<CheckCopy | null>
  // Another check copy was made for that reservation.
  madeCopy(copy: CheckCopy): Promise<void>
  // The processes of the other commands running under the reservation this process runs in.
  otherCommands(): Promise<number[]>
  // Ends the reservation the command this process runs was let in by; `clean` is whether it leaves
  // nothing for the next one to clean.
  free(outcome: { clean: boolean }): Promise<void>
}

// Seldom: each look is a call to a phone another agent is checking.
const LOOK_WHILE_HELD_MS = 60_000

const RESERVE_FIRST =
  'You need to reserve the phone before you can run anything on it: run `devcheck reserve`, then pass the code it prints, `devcheck --as <code> ...`'
const EXPIRED = `your reservation expired after ${HELD_MINUTES} minutes without a command, and`
const QUEUE = '`devcheck queue`, left in the background, waits for your turn'

const TAKEN_BACK = 'the owner took the phone back, and'
// What an agent is told when it had the phone as the owner took it back.
const TAKEN_BACK_FROM_YOU = `${TAKEN_BACK} your reservation ended with it: ${QUEUE}, and your check then starts over`

const heldBy = ({ branch, checkout, since }: Holder) => `the phone is reserved by ${branch} (${checkout}) since ${clock(since)}`
const taken = (holder: Holder) => `${heldBy(holder)}: ${QUEUE}`
const awaited = (waiting: number) => `the phone is free, but ${waiting === 1 ? '1 agent waits' : `${waiting} agents wait`} for it: ${QUEUE}`

// No letter or digit that reads as another.
const LETTERS = 'abcdefghjkmnpqrstuvwxyz'
const DIGITS = '23456789'
const pick = (from: string) => from[Math.floor(Math.random() * from.length)]
const newCode = () => pick(LETTERS) + pick(DIGITS) + pick(LETTERS)

const goneAs = ({ checkout, running }: Holder): GoneHolder => ({ checkout, running })

function requireFree({ holder, queue }: State): void {
  if (holder !== null) throw new Error(taken(holder))
  if (queue.length > 0) throw new Error(awaited(queue.length))
}

// One agent's exclusive use of a phone, shared by every toolkit run on this machine.
export function phoneReservation<L extends Look>({ dir, serial, now, look, processes }: Surroundings<L>): PhoneReservation<L> {
  // The code that let in the command this process runs.
  let letInBy: string | null = null

  const running = (process: ProcessRef) => isRunning(processes, process)
  const closed = ({ session }: Pick<Agent, 'session'>) => session !== null && !running(session)

  // Who has the phone as time and the processes left it: a holder whose session is closed or whose
  // silence ran out no longer holds the phone. A command found gone without having said it ended
  // counts as ending now.
  function settledHolder({ holder, lost, gone }: State): Omit<State, 'queue'> {
    const past = lost !== null && closed(lost.holder) ? null : lost
    if (holder === null) return { holder, lost: past, gone }
    // Its session closed, the process goes on with the phone all the same: the next one waits for it.
    if (holder.preparing) return { holder: running(holder.preparing) ? holder : null, lost: past, gone }
    const commands = holder.running.filter(running)
    const quietSince = commands.length < holder.running.length ? now() : holder.quietSince
    const current = { ...holder, running: commands, quietSince }
    if (closed(holder)) return { holder: null, lost: past, gone: goneAs(current) }
    if (commands.length === 0 && now() - quietSince >= HELD_MINUTES * 60_000) return { holder: null, lost: { holder: current, to: 'silence', overtaken: false }, gone: goneAs(current) }
    return { holder: current, lost: past, gone }
  }

  const settled = (state: State): State => ({
    ...settledHolder(state),
    queue: state.queue.filter((waiter) => running(waiter.process) && !closed(waiter)),
  })

  // The state once the owner took the phone back at this time: the reservation it came in has ended, its
  // code included. A holder the phone is being made ready for has no code yet, and learns of it then.
  function takenBack(state: State, ownerTookBackAt: number | null): State {
    const { holder, lost } = state
    if (ownerTookBackAt === null || holder?.preparing) return state
    const last = holder ?? (lost?.overtaken ? null : lost?.holder)
    if (!last || ownerTookBackAt <= last.since) return state
    return { ...state, holder: null, gone: holder ? goneAs(holder) : state.gone, lost: { holder: last, to: 'owner', overtaken: false } }
  }

  // Reads the state, then writes what `decide` makes of it, with no other run in between. A run that
  // looked at the phone gives its look, which tells whether the owner took it back.
  async function change<T>(decide: (state: State) => { state: State; result: T }, seen: Look | null = null): Promise<T> {
    const path = join(dir, `${await serial()}.reservation`)
    return underLock(lockFile(`${path}.lock`, processes), { doing: 'changing the reservation' }, () => {
      const ownerTookBackAt = seen === null || seen.ownerTookBackAgo === null ? null : now() - seen.ownerTookBackAgo
      const current = takenBack(settled({ ...EMPTY, ...readSaved<State>(`${path}.json`) }), ownerTookBackAt)
      // A refusal keeps what was settled: a killed command's end is dated once.
      save(`${path}.json`, current)
      const { state, result } = decide(current)
      save(`${path}.json`, state)
      return result
    })
  }

  // The holder the code lets in, the one whose silence ran out when nobody reserved since.
  function holderFor(code: string, { holder, lost }: State): Holder {
    if (holder?.code === code) return holder
    if (lost?.holder.code === code) {
      if (lost.to === 'owner') throw new NotTheHolder(holder === null ? TAKEN_BACK_FROM_YOU : `${TAKEN_BACK} ${taken(holder)}`)
      if (holder !== null) throw new NotTheHolder(`${EXPIRED} ${taken(holder)}`)
      if (lost.overtaken) throw new NotTheHolder(`${EXPIRED} another agent had the phone since. ${RESERVE_FIRST}`)
      return lost.holder
    }
    const unknown = `the code ${code} holds no reservation`
    throw new NotTheHolder(holder === null ? `${unknown}. ${RESERVE_FIRST}` : `${unknown}, and ${taken(holder)}`)
  }

  // A free phone given to an agent, under a new code, for this process to make ready.
  function given(state: State, { checkout, branch, session }: Agent): { state: State; result: string } {
    const { lost } = state
    let code = newCode()
    while (code === lost?.holder.code) code = newCode()
    const at = now()
    return {
      state: {
        ...state,
        holder: { code, checkout, branch, session, since: at, running: [], quietSince: at, preparing: processes.self(), copy: null },
        lost: lost && { ...lost, overtaken: true },
      },
      result: code,
    }
  }

  const isThisProcess = ({ pid }: ProcessRef) => pid === processes.self().pid
  const othersIn = (holder: Holder) => holder.running.filter((one) => !isThisProcess(one))
  const runsThisProcess = (holder: Holder | null): holder is Holder => holder !== null && holder.running.some(isThisProcess)

  const begin = (code: string, seen: Look) =>
    change((state) => {
      const holder = holderFor(code, state)
      const resumed = holder !== state.holder
      return {
        state: { ...state, holder: { ...holder, running: [...holder.running, processes.self()] }, ...(resumed ? { lost: null, gone: null } : {}) },
        result: undefined,
      }
    }, seen)

  // Nothing to end once the reservation is freed, or went to another agent.
  const end = () =>
    change((state) => {
      const { holder } = state
      if (!runsThisProcess(holder)) return { state, result: undefined }
      return { state: { ...state, holder: { ...holder, running: othersIn(holder), quietSince: now() } }, result: undefined }
    })

  // Where this process stands in the queue, 1 for the first.
  const standing = (seen: Look | null) =>
    change((state) => {
      const place = state.queue.findIndex((waiter) => isThisProcess(waiter.process)) + 1
      if (place === 0) throw new Error('this command lost its place in the queue: the session that started it is closed')
      return { state, result: { place, holder: state.holder } }
    }, seen)

  // Gives the phone to the first in the queue, this process; null when a holder whose silence had
  // run out carried on since it looked.
  const takeTurn = (agent: Agent) =>
    change<string | null>((state) => {
      if (state.holder !== null) return { state, result: null }
      return given({ ...state, queue: state.queue.filter((waiter) => !isThisProcess(waiter.process)) }, agent)
    })

  // Makes the phone just given to an agent ready, then lets its code in. Freed when that fails, the
  // phone still holds what the holder before left.
  async function handedOver(code: string, { prepare }: Handing): Promise<string> {
    let copy: CheckCopy | null
    try {
      copy = await prepare(await change((state) => ({ state, result: state.gone })))
    } catch (error) {
      await change((state) => ({ state: { ...state, holder: null }, result: undefined }))
      throw error
    }
    await change((state) => ({ state: { ...state, holder: state.holder && { ...state.holder, preparing: null, copy, quietSince: now() }, gone: null }, result: undefined }))
    return code
  }

  return {
    reserve: async (agent, handing) => {
      await change((state) => {
        requireFree(state)
        return { state, result: undefined }
      }, await look())
      const blockedBy = await handing.obstacle()
      if (blockedBy !== null) throw new Error(`${blockedBy}: ${QUEUE}`)
      const code = await change((state) => {
        requireFree(state)
        return given(state, agent)
      })
      return handedOver(code, handing)
    },
    queue: async (agent, { say, pause, ...handing }) => {
      const waiter: Waiter = { process: processes.self(), session: agent.session }
      await change((state) => ({ state: { ...state, queue: [...state.queue, waiter] }, result: undefined }))
      let said: string | null = null
      let lookedAt = -Infinity
      for (;;) {
        // A command of the holder's may run for long after the owner took the phone back, and tell nobody.
        const due = now() - lookedAt >= LOOK_WHILE_HELD_MS
        if (due) lookedAt = now()
        const { place, holder } = await standing(due ? await look() : null)
        const myTurn = place === 1 && holder === null
        const blockedBy = myTurn ? await handing.obstacle() : null
        if (myTurn && blockedBy === null) {
          const code = await takeTurn(agent)
          if (code === null) continue
          try {
            return await handedOver(code, handing)
          } catch (error) {
            // Unplugged, or recorded on by the owner, since it was looked at: the agent waits that out
            // too, first as it was.
            if ((await handing.obstacle()) === null) throw error
            await change((state) => ({ state: { ...state, queue: [waiter, ...state.queue] }, result: undefined }))
          }
          continue
        }
        const line = `place ${place} in the queue: ${holder === null ? (blockedBy ?? 'the phone is free, and goes to the first') : heldBy(holder)}`
        if (line !== said) say(line)
        said = line
        await pause()
      }
    },
    requireNotHeld: async () => {
      await change((state) => {
        if (state.holder !== null) throw new Error(`${heldBy(state.holder)}: run it once they gave it back`)
        return { state, result: undefined }
      }, await look())
    },
    use: async (code, command) => {
      if (code === null) throw new Error(RESERVE_FIRST)
      const seen = await look()
      await begin(code, seen)
      letInBy = code
      try {
        return await command(seen)
      } finally {
        await end()
      }
    },
    stillHeld: async () => {
      const code = letInBy
      if (code === null) throw new Error(RESERVE_FIRST)
      const seen = await look()
      await change((state) => {
        holderFor(code, state)
        return { state, result: undefined }
      }, seen)
      return seen
    },
    alsoRuns: (process) =>
      change((state) => ({
        state: runsThisProcess(state.holder) ? { ...state, holder: { ...state.holder, running: [...state.holder.running, process] } } : state,
        result: undefined,
      })),
    ownCopy: () => change((state) => ({ state, result: runsThisProcess(state.holder) ? state.holder.copy : null })),
    madeCopy: (copy) =>
      change((state) => ({
        state: runsThisProcess(state.holder) ? { ...state, holder: { ...state.holder, copy } } : state,
        result: undefined,
      })),
    otherCommands: () =>
      change((state) => ({
        state,
        result: runsThisProcess(state.holder) ? othersIn(state.holder).map(({ pid }) => pid) : [],
      })),
    free: ({ clean }) =>
      change((state) => {
        const { holder } = state
        if (!runsThisProcess(holder)) return { state, result: undefined }
        const gone = clean ? null : goneAs({ ...holder, running: othersIn(holder) })
        return { state: { ...state, holder: null, gone }, result: undefined }
      }),
  }
}
