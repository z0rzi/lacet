import { execFile, execFileSync, spawn, type ChildProcess } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import type { LeftOnCopy } from '../../hookReply'
import { hostProcesses } from '../../processes'
import { SIDE_FILE } from '../../publishedSide'
import { PINNED_READER_VERSION } from '../../readerState'
import { STAND_IN_APP, standInPrograms, type StandInBuild } from './standInApp'
import { scriptArgs, startScript } from './startScript'

const IDLE_SERVICES = 'ACTIVITY MANAGER SERVICES (dumpsys activity services)\n  (nothing)\n'

const CLI = join(__dirname, '..', '..', 'cli.ts')

async function stop(child: ChildProcess) {
  if (child.exitCode !== null || child.signalCode !== null) return
  const closed = once(child, 'close')
  child.kill()
  await closed
}

// The code, as the commands that reserve print it.
export const CODE = /code ([a-z]\d[a-z]):/

// The calls that act on the phone or the app, each by what it does.
const ACTS = {
  'the mock stopped': 'am stopservice',
  'the copy thrown away': "hook 'go-back'",
  'the reader stopped': 'am force-stop io.appium.uiautomator2.server',
  'a copy made': "hook 'make-copy'",
}
export const actsIn = (calls: string[]) => calls.flatMap((call) => Object.entries(ACTS).flatMap(([act, words]) => (call.includes(words) ? [act] : [])))

// The calls commands send, aside from what each reads to know whether it may run: the phone's serial and
// the side the app publishes. The recorder, which runs beside them, names the phone in each of its calls.
const ASIDE = [/^get-serialno$/, /^shell .*side\.json/, /^-s PHONE1 /]
export const sentIn = (calls: string[]) => calls.filter((call) => !ASIDE.some((aside) => aside.test(call)))

export type StandInPhone = ReturnType<typeof standInPhone>

// The toolkit's real command line, with a stand-in for adb that knows one phone, plugged in or not,
// with On Foot on the owner's data. `onOtherCalls` is the shell script it runs for the calls that
// neither look for the phone, nor come from the recorder, nor ask anything of the app.
export function standInPhone(onOtherCalls = ':') {
  const dir = mkdtempSync(join(tmpdir(), 'devcheck-phone-'))
  const inDir = (name: string) => join(dir, name)
  const children: ChildProcess[] = []

  const plug = (state: 'device' | 'unplugged') => writeFileSync(inDir('state'), state)
  plug('device')
  const write = (name: string, text: string) => writeFileSync(inDir(name), text)
  // As `dumpsys package` gives a time, on the phone's clock.
  const timeText = (at: number) => new Date(at).toLocaleString('sv-SE')
  const installedAt = (time: string) => write('installed', time)
  const sideFile = inDir(SIDE_FILE)
  // Installed a minute ago, over a side published, if any, a minute before that: whatever is published
  // from here on is later than the install by more than the second these times are in.
  const install = (build: StandInBuild) => {
    const now = Date.now()
    write('build', build)
    installedAt(timeText(now - 60_000))
    if (existsSync(sideFile)) utimesSync(sideFile, new Date(now - 120_000), new Date(now - 120_000))
  }
  write('build', 'copies')
  installedAt(timeText(Date.now() - 3_600_000))
  write('side', 'owner')
  write('recording', 'false')
  write('tookBack', 'null')
  write('since', String(Date.now() - 3_600_000))
  write('kept', '{"copies":[]}')
  write('services', IDLE_SERVICES)
  mkdirSync(inDir('sdcard/Download'), { recursive: true })
  const tools = join(dir, 'sdk', 'platform-tools')
  mkdirSync(tools, { recursive: true })
  const adb = `#!/bin/sh
DIR='${dir}'
echo "$*" >> '${inDir('calls')}'
if [ "$(cat '${inDir('state')}')" = unplugged ]; then echo 'error: no devices/emulators found' >&2; exit 1; fi
case "$*" in
  *get-state) echo device ;;
  *get-serialno) echo PHONE1 ;;
  '-s PHONE1 logcat'*) echo "$PPID" > '${inDir('recorder')}' ;;
  '-s PHONE1 shell'*) echo '12-19 10:00:00.000' ;;
  '-s PHONE1 wait-for-device') ;;
${STAND_IN_APP}
  *)
${onOtherCalls}
  ;;
esac
`
  writeFileSync(join(tools, 'adb'), adb, { mode: 0o755 })

  // Programs the toolkit runs by name, in place of the system's.
  mkdirSync(inDir('bin'))
  const program = (name: string, script: string) => writeFileSync(join(dir, 'bin', name), `#!/bin/sh\n${script}\n`, { mode: 0o755 })
  program('dumpsys', `[ "$1" = package ] && echo "    lastUpdateTime=$(cat '${inDir('installed')}')"`)
  for (const [name, script] of Object.entries(standInPrograms(dir))) program(name, script)

  // The reader on the phone, which reads the screen given; none answers until then.
  const reader = { port: 1, xml: '' }
  const server = createServer(({ url = '', method }, response) => {
    const value = url === '/status' ? { ready: true, build: { version: PINNED_READER_VERSION } } : url.endsWith('/source') ? reader.xml : method === 'GET' ? [{ id: 'one' }] : null
    response.end(JSON.stringify({ value }))
  })

  const envOf = (session = process.pid) => ({ ...process.env, DEVCHECK_READER_PORT: String(reader.port), PATH: `${inDir('bin')}:${process.env.PATH}`, ANDROID_HOME: inDir('sdk'), XDG_RUNTIME_DIR: dir, XDG_STATE_HOME: inDir('state-home'), DEVCHECK_EVIDENCE: inDir('evidence'), CLAUDE_PID: String(session) })

  // The recorder leads a process group of its own, and outlives the command that started it.
  async function stopRecorder() {
    if (!existsSync(inDir('recorder'))) return
    const pid = Number(readFileSync(inDir('recorder'), 'utf8'))
    if (hostProcesses.started(pid) === null) return
    process.kill(-pid, 'SIGTERM')
    while (hostProcesses.started(pid) !== null) await sleep(20)
  }

  const putOn = (side: 'owner' | 'copy', recording: boolean | null = false) => {
    write('side', side)
    write('recording', String(recording))
    execFileSync(inDir('bin/publish'), [side])
  }

  const outcome = (args: string[], session?: number) =>
    new Promise<{ code: number | null; stdout: string; stderr: string }>((resolve) => {
      const child = execFile(process.execPath, scriptArgs(CLI, args), { env: envOf(session) }, (_, stdout, stderr) => resolve({ code: child.exitCode, stdout, stderr }))
      children.push(child)
    })

  return {
    // The folder its state is kept in.
    dir,
    plug,
    stop,
    // A build installed in place of the one there; what that one published stays, older than the install.
    install,
    // What the system says of the time of the last install.
    installedAt,
    // What the app runs on now, as it would find it at its launch.
    side: () => readFileSync(inDir('side'), 'utf8').trim(),
    // The app on this side, its side published.
    putOn,
    // The owner took the phone back this long ago, and the app is on their data since.
    ownerTookBack: (agoMs = 0, recording = false) => {
      write('tookBack', String(Date.now() - agoMs))
      putOn('owner', recording)
    },
    // The published side, whole, cut or gone.
    publish: (text: string | null) => {
      mkdirSync(dirname(sideFile), { recursive: true })
      if (text === null) rmSync(sideFile, { force: true })
      else writeFileSync(sideFile, text)
    },
    published: (): unknown => (existsSync(sideFile) ? JSON.parse(readFileSync(sideFile, 'utf8')) : null),
    leaveCopyAfterNextHook: () => write('leave', ''),
    leaveCopyAtNextSize: () => write('leaveAtSize', ''),
    ownerTapsAtNextHook: () => write('taps', ''),
    ownerTapsAtNextLookInFront: () => write('tapsInFront', ''),
    // The screen in front, as the reader reads it.
    show: async (xml: string) => {
      reader.xml = xml
      if (!server.listening) await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
      reader.port = (server.address() as AddressInfo).port
    },
    breakCopy: () => write('broken', ''),
    failCopies: (cause: string) => write('cause', cause),
    // What the check copies thrown away hold, as the app lists it; a copy alone gets no answer.
    leftOnCopies: (copies: (LeftOnCopy | { copy: number })[]) => {
      write('kept', JSON.stringify({ copies: copies.map(({ copy }) => copy) }))
      for (const kept of copies) write(`kept-${kept.copy}`, Object.keys(kept).length === 1 ? '' : JSON.stringify(kept))
    },
    // A hook that gives no answer then never ends.
    hang: () => write('hangs', ''),
    // The shared Download folder.
    download: (name: string) => writeFileSync(inDir(`sdcard/Download/${name}`), ''),
    downloads: () => readdirSync(inDir('sdcard/Download')),
    // What `dumpsys activity services` says of the app.
    services: (dumpsys: string) => write('services', dumpsys),
    // A program of this name, a shell script.
    program,
    // Every trace on the computer of who reserved, as a restart of it leaves none.
    forgetReservations: () => rmSync(join(dir, 'on-foot-device-check'), { recursive: true, force: true }),
    // A process that stands for an agent's session, until it is stopped.
    openSession: (): ChildProcess => {
      const session = spawn('sleep', ['600'], { stdio: 'ignore' })
      children.push(session)
      return session
    },
    // Starts a command of the toolkit, in a session that stays open unless one is given.
    devcheck: (args: string[], session?: number) => {
      const started = startScript(CLI, args, { env: envOf(session), stderr: 'ignore' })
      children.push(started.child)
      return started
    },
    // Runs a command of the toolkit to its end.
    outcome,
    // Reserves the phone, and gives the code.
    reserve: async (session?: number): Promise<string> => {
      const { stdout, stderr } = await outcome(['reserve'], session)
      const code = CODE.exec(stdout)?.[1]
      if (code === undefined) throw new Error(`no code in: ${stdout}${stderr}`)
      return code
    },
    // The calls adb got so far, each as one line.
    calls: () => (existsSync(inDir('calls')) ? readFileSync(inDir('calls'), 'utf8').trimEnd().split('\n') : []),
    remove: async () => {
      await Promise.all(children.map(stop))
      await stopRecorder()
      server.closeAllConnections()
      server.close()
      rmSync(dir, { recursive: true, force: true })
    },
  }
}
