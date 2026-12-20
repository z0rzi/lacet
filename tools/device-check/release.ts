import { existsSync } from 'node:fs'
import { serial } from './adb'
import { putOnCopy, throwCopyAway } from './appSide'
import { errorMessage } from './errorMessage'
import { endProcess } from './processes'
import { stopReader } from './reader'
import { stopRecorder } from './recorder'
import type { CheckCopy, GoneHolder } from './reservation'
import { clearHookFolder, clearSnapshots } from './snapshot'
import { clearStaged } from './stage'
import type { Cleaned } from './stagedGpx'
import { walkStop } from './walk'

export interface CleaningStep {
  // What it cleans, as a failure names it.
  name: string
  run(): Promise<Cleaned>
}

const step = (name: string, run: () => Promise<string>): CleaningStep => ({ name, run: async () => ({ report: await run(), complete: true }) })

async function endRecorder(checkout?: string): Promise<string> {
  const { kept, failure } = await stopRecorder(await serial(), checkout)
  const stopped = failure === null ? 'recorder stopped' : `recorder stopped; it had died before: ${failure}`
  return `${stopped}\n${kept === null ? 'no capture to keep' : `capture: ${kept}`}`
}

// What the next agent must not find, each step doing nothing where nothing is left. The walk ends first,
// as it sends positions until then; the recorder after the hooks, whose entries it keeps, in the
// evidence of the checkout given.
const leftovers = (checkout?: string): CleaningStep[] => [
  step('the mock position', () => walkStop(true)),
  step('the check copy', throwCopyAway),
  step('the reader', async () => {
    await stopReader()
    return 'reader stopped'
  }),
  step('the recorder', () => endRecorder(checkout)),
  step('the hook folder', clearHookFolder),
  { name: 'the staged files', run: clearStaged },
]

export const CLEANING: CleaningStep[] = [...leftovers(), step('the snapshots', async () => clearSnapshots())]

// For a command left running to stop what it started: a build its install, a walk its last fix.
const COMMAND_GRACE_MS = 10_000

// Cleans what the holder before may have left, then puts the app on a new check copy, and gives it; null
// when the installed build cannot make one. The cleaning goes by what the phone says, so it is the same
// with nobody `gone`. The first step that fails ends it; a staged file that stays is named.
export async function readyPhone(gone: GoneHolder | null, print: (line: string) => void): Promise<CheckCopy | null> {
  for (const command of gone?.running ?? []) await endProcess(command, COMMAND_GRACE_MS)
  const checkout = gone !== null && existsSync(gone.checkout) ? gone.checkout : undefined
  for (const { run } of leftovers(checkout)) print((await run()).report)
  return putOnCopy(null, print)
}

// A command still running, a build above all, would go on under the next agent's reservation. A walk
// is not one: the cleaning ends it.
export function requireNoneRunning(commands: number[], walker: number | null): void {
  const busy = commands.filter((pid) => pid !== walker)
  if (busy.length > 0) throw new Error(`another command runs under this reservation (pid ${busy.join(', ')}): wait for its end or stop it, then release`)
}

// Runs every cleaning step, whatever became of the one before, then frees the phone: a step that
// failed is named, and never keeps the phone from the next agent. True when all is clean.
export async function cleanThenFree(steps: CleaningStep[], free: (outcome: { clean: boolean }) => Promise<void>, print: (line: string) => void): Promise<boolean> {
  const failed: string[] = []
  for (const { name, run } of steps) {
    try {
      const { report, complete } = await run()
      print(report)
      if (!complete) failed.push(name)
    } catch (error) {
      print(`${name} failed: ${errorMessage(error)}`)
      failed.push(name)
    }
  }
  const clean = failed.length === 0
  await free({ clean })
  print(clean ? 'the phone is free' : `the phone is free, but not clean: ${failed.join(', ')}`)
  return clean
}
