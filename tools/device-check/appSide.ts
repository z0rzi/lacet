import { PhoneGone, shell, sleep } from './adb'
import { clock } from './duration'
import { errorMessage } from './errorMessage'
import { HookRefused, hookData } from './hookData'
import { goBackReport } from './hookReply'
import { publishedSideIn, readSideCommand, SIDE_FILE, type PublishedSide, type Side } from './publishedSide'
import { HELD_MINUTES, type CheckCopy, type Look } from './reservation'
import { fixIntake } from './screen'
import { NoHooks, NoReply } from './sendHook'

const READS = 5
const READ_AGAIN_MS = 100

async function publishedSide(): Promise<PublishedSide | null> {
  for (let reads = 1; ; reads++) {
    const published = publishedSideIn(await shell(readSideCommand))
    if (published === null || !('unreadable' in published)) return published
    if (reads === READS) throw new Error(`cannot read which data On Foot is on: ${published.unreadable}`)
    await sleep(READ_AGAIN_MS)
  }
}

// Has the app say which side it is on when it publishes nothing, as after a build cut short. One that does
// not answer leaves the system to tell of a recording.
export async function askForPublishedSide(): Promise<void> {
  const published = await publishedSide().catch(() => 'unreadable' as const)
  if (published === null) await hookData('state').catch(() => {})
}

// A side published by a build no longer installed says nothing.
export const forgetPublishedSide = () => shell(`rm -f '${SIDE_FILE}'`)

// One look at what the app publishes, which tells a command whether it may run.
interface AppLook extends Look {
  // The app says that it is on the check copy.
  onCopy: boolean
  // Refuses a command that needs the check copy while the app is not on it.
  requireCopy(): void
}

// A side that cannot be read refuses the commands that need the copy alone: the others, `state` and
// `adb` among them, are how an agent finds out why.
export async function lookAtApp(): Promise<AppLook> {
  try {
    const published = await publishedSide()
    return { ownerTookBackAgo: published?.ownerTookBack?.ago ?? null, onCopy: published?.side === 'copy', requireCopy: () => requireOnCopy(published) }
  } catch (error) {
    if (error instanceof PhoneGone) throw error
    return {
      ownerTookBackAgo: null,
      onCopy: false,
      requireCopy: () => {
        throw error
      },
    }
  }
}

function requireOnCopy(published: PublishedSide | null): void {
  if (published === null) throw new Error('refused: the installed build does not say it is on a check copy: `devcheck state` asks it again, `devcheck build` installs one that can make a copy, and makes it')
  if (published.side === 'owner') throw new Error("refused: the app is on the owner's data, not on a check copy: `devcheck release`, then `devcheck reserve`, makes a new one")
}

const RECORDING = 'the owner is recording, and the phone comes free once that ends'
const UNREADABLE = 'cannot read whether the owner is recording'

// The owner's recording as it keeps the phone, or that it cannot be told; null when there is none. A
// recording on a check copy is what a check left.
function recordingOn({ side, recording }: PublishedSide): string | null {
  if (side === 'copy') return null
  return recording === null ? UNREADABLE : recording ? RECORDING : null
}

// The minutes the owner has the phone for once they took it back; null past them.
function ownersTurn({ ownerTookBack }: PublishedSide): string | null {
  if (ownerTookBack === null || ownerTookBack.ago >= HELD_MINUTES * 60_000) return null
  return `the owner took the phone back at ${clock(ownerTookBack.at)}, and has it for ${HELD_MINUTES} minutes from then, longer while they record`
}

// What the published side tells of the owner's use of the phone, as `told` reads it. With nothing
// published, the system tells of a recording, a paused one aside.
async function ownersUse(told: (published: PublishedSide) => string | null): Promise<string | null> {
  try {
    const published = await publishedSide()
    if (published) return told(published)
    const intake = await fixIntake()
    return intake === 'unreadable' ? UNREADABLE : intake === 'taking-fixes' ? RECORDING : null
  } catch (error) {
    if (error instanceof PhoneGone) throw error
    return `${UNREADABLE} (${errorMessage(error)})`
  }
}

// The owner's recording, or that it cannot be told; null when there is none.
export const ownersRecording = () => ownersUse(recordingOn)

// That the owner records, for what is already under way: a recording that cannot be told does not stop it.
export async function ownerStartedRecording(): Promise<string | null> {
  const recording = await ownersRecording()
  return recording === RECORDING ? recording : null
}

// What keeps the phone with the owner, so that no agent reserves it; null when nothing does.
export const keptByOwner = () => ownersUse((published) => recordingOn(published) ?? ownersTurn(published))

// The data the app runs on, as the app itself answers, launched if need be; null when the installed
// build knows no check copies.
async function runningSide(): Promise<Side | null> {
  try {
    const { side } = ((await hookData('state')) ?? {}) as Record<string, unknown>
    return side === 'owner' || side === 'copy' ? side : null
  } catch (error) {
    if (error instanceof NoHooks) return null
    throw error
  }
}

const RESTART_BOUND_MS = 60_000
const POLL_MS = 500

// While it is busy, as when it changes sides, the app leaves a hook with no reply, or refuses it for the
// one still running.
export const passes = (error: unknown) => error instanceof NoReply || (error instanceof HookRefused && error.busy)

const ANSWERING_BOUND_MS = 15_000

// Waits for the app to be done with a hook it gave no reply to, which may still run; false when it is not
// within the bound.
export async function answersAgain(): Promise<boolean> {
  const deadline = Date.now() + ANSWERING_BOUND_MS
  for (;;) {
    try {
      await hookData('state')
      return true
    } catch (error) {
      if (!passes(error)) throw error
    }
    if (Date.now() >= deadline) return false
    await sleep(POLL_MS)
  }
}

// Waits for the app restarted on this side, loaded, and published as being there, and gives what it
// publishes. A side whose database does not open ends the wait with that cause.
async function untilOn(side: Side): Promise<PublishedSide> {
  const deadline = Date.now() + RESTART_BOUND_MS
  for (;;) {
    let seen: string
    try {
      const running = await runningSide()
      const published = await publishedSide()
      if (running === side && published?.side === side) return published
      // Their tap on the new copy's tag, which the app then leaves for good.
      const takenBack = side === 'copy' && published !== null ? ownersTurn(published) : null
      if (takenBack !== null) throw new Error(takenBack)
      seen = running === side ? 'it is there, but does not publish it' : "it is still on the other side's data"
    } catch (error) {
      if (!passes(error)) throw error
      seen = (error as Error).message
    }
    if (Date.now() >= deadline) throw new Error(`On Foot did not restart on the ${side === 'copy' ? 'check copy' : "owner's data"} within ${RESTART_BOUND_MS / 1000} s: ${seen}`)
    await sleep(POLL_MS)
  }
}

// Sends a hook that restarts the app on the other side, waits for it there, and gives what the hook
// answered and what the app then publishes. The restart may take the hook's reply with it, so what the app
// does next tells.
async function changeSide(hook: 'make-copy' | 'go-back', to: Side): Promise<{ data: unknown; published: PublishedSide }> {
  let data: unknown = null
  try {
    data = await hookData(hook)
  } catch (error) {
    if (!(error instanceof NoReply)) throw error
  }
  return { data, published: await untilOn(to) }
}

const goBack = () => changeSide('go-back', 'owner')

// Puts the app on a check copy, and gives it; null when the installed build cannot make one. The copy in
// place stays when it is `own`; any other is thrown away, which is printed, for a new one. Refused when the
// owner took the phone back meanwhile, as the app restarts.
export async function putOnCopy(own: CheckCopy | null, print: (line: string) => void): Promise<CheckCopy | null> {
  const side = await runningSide()
  if (side === null) {
    await forgetPublishedSide()
    return null
  }
  if (side === 'copy') {
    const { since } = await untilOn('copy')
    if (since !== null && since === own) return since
    print(goBackReport((await goBack()).data))
  }
  const kept = await keptByOwner()
  if (kept !== null) throw new Error(kept)
  const { published } = await changeSide('make-copy', 'copy')
  if (published.since === null) throw new Error('On Foot does not say since when its check copy is open')
  return published.since
}

// Whether the app is on a check copy. The app itself tells, as it does when the installed build has
// published nothing yet; the published side does for a copy whose database does not open,
// which refuses `state`.
async function onCopy(): Promise<boolean> {
  try {
    return (await runningSide()) === 'copy'
  } catch (error) {
    if (error instanceof HookRefused && (await publishedSide())?.side === 'copy') return true
    throw error
  }
}

// Throws the check copy away, if the app is on one, and says what was done.
export async function throwCopyAway(): Promise<string> {
  if (!(await onCopy())) return "no check copy: the app is on the owner's data"
  return goBackReport((await goBack()).data)
}
