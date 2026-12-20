import { askIfThere, phoneAnswers, serial, sleep } from './adb'
import { keptByOwner, lookAtApp } from './appSide'
import { noArguments } from './commandArgs'
import { entry } from './commandEntry'
import { clock } from './duration'
import { lastPhone, runningMove } from './phoneStore'
import { hostProcesses } from './processes'
import { cleanThenFree, CLEANING, readyPhone, requireNoneRunning } from './release'
import { HELD_MINUTES, type Agent, type CheckCopy, type GoneHolder, type Look } from './reservation'
import { pluggedPhone, reservationOf, thisPhone } from './thisPhone'
import { branchName, REPO_ROOT } from './workingTree'

// Claude Code names its session's process in the environment of every command it runs.
function thisAgent(): Agent {
  const pid = Number(process.env.CLAUDE_PID)
  const started = Number.isInteger(pid) && pid > 0 ? hostProcesses.started(pid) : null
  return { checkout: REPO_ROOT, branch: branchName(), session: started === null ? null : { pid, started } }
}

const reserved = (code: string) => `the phone is reserved, code ${code}: pass it before every command, \`devcheck --as ${code} labels\``

// What making the phone ready says goes to stderr, as every start of a helper does: the code is what
// the command prints.
const tell = (line: string) => process.stderr.write(`${line}\n`)

async function prepare(gone: GoneHolder | null): Promise<CheckCopy | null> {
  let copy: CheckCopy | null
  try {
    copy = await readyPhone(gone, tell)
  } catch (error) {
    tell('the phone could not be made ready, so the phone is free again; the next reservation cleans it')
    throw error
  }
  if (copy === null) tell("the app stays on the owner's data: the installed build cannot make a check copy. `devcheck build`, with your code, installs one that can, and makes it; until then the commands that drive the app are refused")
  return copy
}

async function reserve(): Promise<string> {
  const code = await thisPhone.reserve(thisAgent(), { obstacle: keptByOwner, prepare })
  return [
    reserved(code),
    `\`devcheck --as ${code} release\` cleans the phone and gives it back; ${HELD_MINUTES} minutes without a command lose it`,
  ].join('\n')
}

const LOOK_EVERY_MS = 2_000
const AWAY = 'the phone is unplugged, or adb cannot reach it'

const say = (line: string) => console.log(line)
const pause = () => sleep(LOOK_EVERY_MS)

// The phone whose queue an agent joins: the one plugged in, else the last one seen, so that a place
// is taken while it is away. One never seen has no queue until it is plugged in.
async function phoneToQueueFor(): Promise<string> {
  if (await phoneAnswers()) return pluggedPhone()
  const last = lastPhone()
  if (last !== null) return last
  say(`${AWAY}: your place in the queue comes once it is back`)
  do await pause()
  while (!(await phoneAnswers()))
  return pluggedPhone()
}

async function queue(): Promise<string> {
  const agent = thisAgent()
  const phone = await phoneToQueueFor()
  const obstacle = () => askIfThere<string | null>(keptByOwner, AWAY, phone)
  const look = () => askIfThere<Look>(lookAtApp, { ownerTookBackAgo: null }, phone)
  const code = await reservationOf(async () => phone, look).queue(agent, { obstacle, prepare, say, pause })
  return `${clock(Date.now())}: ${reserved(code)}`
}

const TAKES_THE_PHONE = { refused: 'a list runs under a reservation already taken: run it on its own, first' }

// The commands that take the phone and give it back.
export const RESERVATION_COMMANDS = {
  reserve: entry({
    usage: 'reserve',
    help: [
      'take the phone for yourself and print the code every command then takes before its',
      'words: cleans what the last holder left, then puts the app on a new check copy of',
      "the owner's data. Refused while another agent has the phone or waits for it, while",
      `the owner records, and for ${HELD_MINUTES} minutes after they took the phone back. It is lost by`,
      `release, when the session that reserved is closed, after ${HELD_MINUTES} minutes with no command`,
      'running, or when the owner takes the phone back',
    ],
    parse: noArguments('reserve'),
    run: reserve,
    step: TAKES_THE_PHONE,
    startsTheRecorder: false,
    needs: 'nothing',
  }),
  queue: entry({
    usage: 'queue',
    help: [
      'wait for your turn to take the phone, first come first served: leave it in the',
      'background, it prints your place, takes the phone for you at your turn, prints the',
      'time and the code, and ends. Stopped, it loses your place; a phone unplugged, or in',
      "the owner's hands, keeps it",
    ],
    parse: noArguments('queue'),
    run: queue,
    step: TAKES_THE_PHONE,
    startsTheRecorder: false,
    needs: 'nothing',
  }),
  // It stops the recorder itself, and a dead recorder's failure is reported there, not in the way.
  release: entry({
    usage: 'release',
    help: [
      "clean the phone and give it back: stop the mock position and a moving walk, throw the",
      "check copy away so that the app is back on the owner's data, stop the reader",
      'and the recorder and copy the capture into the evidence folder, delete the snapshots',
      'from that folder, empty the hook folder and delete the staged GPX files; names what',
      'it could not clean, and frees the phone all the same; refused while another command',
      'of yours runs, a walk aside',
    ],
    parse: noArguments('release'),
    run: async () => {
      requireNoneRunning(await thisPhone.otherCommands(), runningMove(await serial()))
      const clean = await cleanThenFree(CLEANING, thisPhone.free, (line) => console.log(line))
      if (!clean) process.exitCode = 1
      return undefined
    },
    step: { refused: 'it ends the reservation the list runs under: run it on its own, last' },
    startsTheRecorder: false,
    needs: 'reservation',
  }),
}
