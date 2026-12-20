import { lastSerial, PhoneGone, serial } from './adb'
import { UsageError } from './commandArgs'
import type { Need } from './commandEntry'
import { needOf, parseCommand, readCode, runCommand, startsTheRecorder, type Command } from './commandLine'
import { errorMessage } from './errorMessage'
import { ensureRecorder } from './recorder'
import { allowedForeground } from './screen'
import { readList, runSteps, type Step } from './steps'
import { readMemory } from './phoneStore'
import { thisPhone } from './thisPhone'
import { USAGE } from './usageText'

const EXIT = { usage: 2, phoneGone: 3 }

async function execute(command: Command): Promise<string | undefined> {
  if (startsTheRecorder(command)) await ensureRecorder(await serial())
  return runCommand(command)
}

function reportPhoneGone(error: PhoneGone): void {
  const id = lastSerial()
  const walk = id ? readMemory(id).walk : null
  const where = walk
    ? `the walk reached ${Math.round(walk.mark)} m and the phone may still stand on the mock there`
    : 'if a walk ran, the phone may still be on the mock'
  console.error(`${error.message}; ${where} (\`walk stop\` once it is back)`)
}

function reportFailure(error: unknown): number {
  if (error instanceof UsageError) {
    console.error(`${error.message}\n\n${USAGE}`)
    return EXIT.usage
  }
  if (error instanceof PhoneGone) {
    reportPhoneGone(error)
    return EXIT.phoneGone
  }
  console.error(errorMessage(error))
  return 1
}

// A list's steps, each printed under its header, with its time into a recording when there is one.
function runList(steps: Step[], stepTime?: () => string): Promise<number> {
  return runSteps(steps, {
    // Another app brought in front stops the list; a screen between two activities is left to
    // the step's own guard, which tap and wait-for wait through.
    run: async (step) => {
      await allowedForeground()
      if (stepTime) console.log(`  at ${stepTime()}`)
      // The owner may have taken the phone back since the list began, or the app left the copy.
      if (needOf(step) !== 'nothing') {
        const look = await thisPhone.stillHeld()
        if (needOf(step) === 'copy') look.requireCopy()
      }
      return execute(step)
    },
    print: (text) => console.log(text),
    failed: reportFailure,
  })
}

// Runs what needs the phone only under the reservation the code holds, and what needs the check copy
// only with the app on it.
function underReservation<T>(needs: Need, code: string | null, run: () => Promise<T>): Promise<T> {
  if (needs === 'nothing') return run()
  return thisPhone.use(code, async (look) => {
    if (needs === 'copy') look.requireCopy()
    return run()
  })
}

async function main(argv: string[]): Promise<void> {
  const { code, words } = readCode(argv)
  const list = readList(words)
  if (list) {
    process.exitCode = await underReservation(list.needs, code, () => list.launch(runList))
    return
  }
  const command = parseCommand(words)
  const result = await underReservation(needOf(command), code, () => execute(command))
  if (result !== undefined) console.log(result)
}

main(process.argv.slice(2)).catch((error: unknown) => {
  process.exitCode = reportFailure(error)
})
