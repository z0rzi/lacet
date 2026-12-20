import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { REGISTRY } from '../commandLine'
import { hostProcesses } from '../processes'
import { actsIn, CODE, sentIn, standInPhone, type StandInPhone } from './support/standInPhone'

let phone: StandInPhone

beforeEach(() => {
  phone = standInPhone()
})

afterEach(() => phone.remove())

const reserve = (session?: number) => phone.reserve(session)

const REFUSED_QUEUE = '`devcheck queue`, left in the background, waits for your turn'

describe('reserve', () => {
  it('returns once the app runs on a copy and says so', async () => {
    await reserve()
    expect(phone.side()).toBe('copy')
    expect(phone.published()).toMatchObject({ side: 'copy' })
  }, 30_000)

  it('cleans what the phone says was left, with no reservation left on the computer, and makes a new copy', async () => {
    await reserve()
    phone.forgetReservations()
    const before = phone.calls().length
    await reserve()
    expect(actsIn(phone.calls().slice(before))).toEqual(['the mock stopped', 'the copy thrown away', 'the reader stopped', 'a copy made'])
    expect(phone.side()).toBe('copy')
  }, 30_000)

  it("stops the recorder a closed session left, and keeps the capture in that holder's evidence folder", async () => {
    const session = phone.openSession()
    const code = await reserve(session.pid)
    const checkout = join(phone.dir, 'their-checkout')
    mkdirSync(checkout)
    expect((await phone.outcome(['--as', code, 'log'])).code).toBe(0)
    const state = join(phone.dir, 'on-foot-device-check')
    const saved = join(state, 'PHONE1.reservation.json')
    const reservation = JSON.parse(readFileSync(saved, 'utf8')) as { holder: object }
    writeFileSync(saved, JSON.stringify({ ...reservation, holder: { ...reservation.holder, checkout } }))
    writeFileSync(join(state, 'PHONE1.app-log.txt'), '12-19 10:00:00.000 42 info map theirs\n')
    const recorder = (JSON.parse(readFileSync(join(state, 'PHONE1.recorder.lock'), 'utf8')) as { pid: number }).pid
    await phone.stop(session)

    await reserve()
    expect(hostProcesses.started(recorder)).toBeNull()
    expect(existsSync(join(state, 'PHONE1.app-log.txt'))).toBe(false)
    const evidence = join(checkout, '.scratch', 'device-checks')
    const [day] = readdirSync(evidence)
    expect(readFileSync(join(evidence, day, '01-app-log.txt'), 'utf8')).toContain('info map theirs')
  }, 30_000)

  it('gives the phone with a build that knows no copies installed over one whose copy is still published', async () => {
    phone.putOn('copy')
    phone.install('no copies')
    const code = await reserve()
    const { stderr } = await phone.outcome(['--as', code, 'clear-selection'])
    expect(stderr).toContain('`devcheck build`')
  }, 30_000)

  it('goes back from a copy whose database does not open', async () => {
    phone.putOn('copy', null)
    phone.breakCopy()
    await reserve()
    expect(actsIn(phone.calls())).toEqual(['the mock stopped', 'the copy thrown away', 'the reader stopped', 'a copy made'])
  }, 30_000)

  it('deletes the files staged for the last holder', async () => {
    phone.download('DEVCHECK-climb.gpx')
    phone.download('holidays.gpx')
    await reserve()
    expect(phone.downloads()).toEqual(['holidays.gpx'])
  }, 30_000)

  it('frees the phone and prints the cause when the copy cannot be made', async () => {
    phone.failCopies('the offline maps cannot be listed: tile store unavailable')
    const failed = await phone.outcome(['reserve'])
    expect(failed).toMatchObject({ code: 1, stdout: '' })
    expect(failed.stderr).toContain('the phone is free again')
    expect(failed.stderr).toContain('make-copy refused: the offline maps cannot be listed: tile store unavailable')
    expect(phone.side()).toBe('owner')
    expect((await phone.outcome(['reserve'])).stderr).toBe(failed.stderr)
  }, 30_000)

  it.each([
    ['records or is paused', () => phone.putOn('owner', true), 'the owner is recording'],
    ['has a recording that cannot be read', () => phone.putOn('owner', null), 'cannot read whether the owner is recording'],
    ['has a side cut while it is written', () => phone.publish('{"side":"own'), 'cannot read whether the owner is recording'],
    ['records, as the system says with nothing published', () => phone.services(readFileSync(join(__dirname, '..', 'fixtures', 'services-recording.txt'), 'utf8')), 'the owner is recording'],
    ['may record, the system giving no answer', () => phone.services('Error: no such service'), 'cannot read whether the owner is recording'],
  ])('is refused while the owner %s, and touches nothing', async (_, given, reason) => {
    given()
    const { code, stderr } = await phone.outcome(['reserve'])
    expect(code).toBe(1)
    expect(stderr).toContain(reason)
    expect(stderr).toContain(REFUSED_QUEUE)
    expect(actsIn(phone.calls())).toEqual([])
  }, 30_000)

  it('is not refused for a recording left on a copy: it is saved there as the copy is thrown away', async () => {
    phone.putOn('copy', true)
    await reserve()
    expect(actsIn(phone.calls())).toContain('the copy thrown away')
  }, 30_000)
})

describe('queue', () => {
  it("waits for the end of the owner's recording, then gives a code that works on the copy", async () => {
    phone.putOn('owner', true)
    const queue = phone.devcheck(['queue'])
    expect(await queue.line()).toMatch(/^place 1 in the queue: the owner is recording/)
    phone.putOn('owner', false)
    const given = await queue.line()
    expect(given).toMatch(/^\d\d:\d\d: the phone is reserved, code /)
    expect(await queue.line()).toBeUndefined()
    const code = CODE.exec(given ?? '')?.[1] ?? ''
    expect(await phone.outcome(['--as', code, 'clear-selection'])).toMatchObject({ code: 0, stdout: 'selection cleared\n' })
  }, 30_000)
})

describe('release', () => {
  it("takes the app back to the owner's data, whose side stays published, and deletes the snapshots", async () => {
    const code = await reserve()
    const evidence = join(phone.dir, 'evidence', '2026-12-19')
    mkdirSync(evidence, { recursive: true })
    for (const name of ['01-map.png', '02-snapshot.db']) writeFileSync(join(evidence, name), '')
    const { code: exitCode, stdout } = await phone.outcome(['--as', code, 'release'])
    expect(readdirSync(evidence)).toEqual(['01-map.png'])
    expect(stdout).toContain("the check copy is thrown away: the app is back on the owner's data")
    expect(stdout).toMatch(/the phone is free\n$/)
    expect(exitCode).toBe(0)
    expect(phone.side()).toBe('owner')
    expect(phone.published()).toMatchObject({ side: 'owner' })
  }, 30_000)
})

describe('once the owner took the phone back', () => {
  const MINUTE = 60_000
  const TAKEN_BACK = 'the owner took the phone back'

  it('refuses every next command of the holder before anything is sent to the phone, release and adb included', async () => {
    const code = await reserve()
    phone.ownerTookBack()
    const from = phone.calls().length
    const lines = [['clear-selection'], ['tap', 'Save'], ['labels'], ['state'], ['adb', 'shell', 'true'], ['release'], ['do', 'labels', 'back']]
    for (const { code: exitCode, stdout, stderr } of await Promise.all(lines.map((line) => phone.outcome(['--as', code, ...line])))) {
      expect(stderr).toContain(TAKEN_BACK)
      expect([exitCode, stdout]).toEqual([1, ''])
    }
    expect(sent(from)).toEqual([])
  }, 60_000)

  it('stops a list at its next step, one that only reads included', async () => {
    const code = await reserve()
    phone.ownerTapsAtNextHook()
    const { code: exitCode, stdout, stderr } = await phone.outcome(['--as', code, 'do', 'select trail 1', 'state'])
    expect(stdout).toContain('selected trail 1')
    expect(stdout).not.toContain('screen: /')
    expect(stderr).toContain(TAKEN_BACK)
    expect(exitCode).toBe(1)
  }, 30_000)

  it('refuses a reserve for ten minutes, and touches nothing', async () => {
    phone.ownerTookBack(9 * MINUTE)
    const { code, stderr } = await phone.outcome(['reserve'])
    expect(code).toBe(1)
    expect(stderr).toMatch(/the owner took the phone back at \d\d:\d\d, and has it for 10 minutes from then/)
    expect(stderr).toContain(REFUSED_QUEUE)
    expect(actsIn(phone.calls())).toEqual([])
    phone.ownerTookBack(10 * MINUTE + 1_000)
    await reserve()
  }, 30_000)

  it('refuses a reserve past the ten minutes while the owner records', async () => {
    phone.ownerTookBack(30 * MINUTE, true)
    expect((await phone.outcome(['reserve'])).stderr).toContain('the owner is recording')
  }, 30_000)

  it('has the queue wait for the end of the ten minutes, then of a recording', async () => {
    await reserve()
    phone.ownerTookBack()
    const queue = phone.devcheck(['queue'])
    expect(await queue.line()).toMatch(/^place 1 in the queue: the owner took the phone back at /)
    phone.ownerTookBack(11 * MINUTE, true)
    expect(await queue.line()).toMatch(/^place 1 in the queue: the owner is recording/)
    phone.ownerTookBack(11 * MINUTE)
    expect(CODE.exec((await queue.line()) ?? '')).not.toBeNull()
  }, 30_000)

  it('makes no copy over the owner who took the phone back while it was made ready', async () => {
    phone.putOn('copy')
    phone.ownerTapsAtNextHook()
    const { code, stderr } = await phone.outcome(['reserve'])
    expect(code).toBe(1)
    expect(stderr).toContain(TAKEN_BACK)
    expect(actsIn(phone.calls())).not.toContain('a copy made')
    expect(phone.side()).toBe('owner')
  }, 30_000)
})

describe('a tap on the tag of the copy `reserve` just made', () => {
  it('ends the wait for that copy with what the owner did, at once', async () => {
    phone.ownerTapsAtNextHook()
    const { code, stderr } = await phone.outcome(['reserve'])
    expect(code).toBe(1)
    expect(stderr).toContain('the owner took the phone back at')
    expect(stderr).not.toContain('did not restart')
  }, 30_000)
})

// A line each command that needs the copy reads.
const ON_THE_COPY: Record<string, string[]> = {
  tap: ['tap', 'Save'],
  scroll: ['scroll', 'down'],
  drag: ['drag', 'x', '1,1', '2,2', '--hold', '1'],
  flick: ['flick', '1,1', '2,2'],
  back: ['back'],
  type: ['type', 'x'],
  clear: ['clear'],
  enter: ['enter'],
  zoom: ['zoom', 'in'],
  select: ['select', 'trail', '1'],
  'clear-selection': ['clear-selection'],
  'prepare-launch': ['prepare-launch', 'still'],
  'walk-to': ['walk', 'to', 'end', '--pace', 'fast'],
  'walk-jump': ['walk', 'jump', 'end'],
  'import-gpx': ['import-gpx', 'x.gpx'],
  'stage-gpx': ['stage-gpx', 'x.gpx'],
  'record-start': ['record', 'start'],
  'record-pause': ['record', 'pause'],
  'record-resume': ['record', 'resume'],
  'record-discard': ['record', 'discard'],
  'record-save': ['record', 'save', 'x'],
  delete: ['delete', 'trail', '1'],
}

// What commands sent since.
const sent = (from: number) => sentIn(phone.calls().slice(from))

describe('a command that needs the copy', () => {
  it('is each of those that drive the app, write to it or move the position', () => {
    const declared = Object.entries(REGISTRY).filter(([, { needs }]) => needs === 'copy')
    expect(declared.map(([kind]) => kind).sort()).toEqual(Object.keys(ON_THE_COPY).sort())
  })

  it("is refused on the owner's data, before anything is sent to the phone", async () => {
    const code = await reserve()
    phone.putOn('owner')
    const from = phone.calls().length
    const lines = [...Object.values(ON_THE_COPY), ['do', 'labels', 'back'], ['video', 'x', 'back']]
    const got = await Promise.all(lines.map((line) => phone.outcome(['--as', code, ...line])))
    for (const { code: exitCode, stderr, stdout } of got) {
      expect(stderr).toContain("the app is on the owner's data, not on a check copy")
      expect([exitCode, stdout]).toEqual([1, ''])
    }
    expect(sent(from)).toEqual([])
  }, 60_000)

  it('is refused in a list from the step where the app has left the copy', async () => {
    const code = await reserve()
    phone.leaveCopyAfterNextHook()
    const { code: exitCode, stdout, stderr } = await phone.outcome(['--as', code, 'do', 'select trail 1', 'clear-selection'])
    expect(stdout).toContain('selected trail 1')
    expect(stdout).not.toContain('selection cleared')
    expect(stderr).toContain("the app is on the owner's data, not on a check copy")
    expect(exitCode).toBe(1)
  }, 30_000)
})

describe('a build installed over an open copy, by other means than `devcheck build`', () => {
  // The published side is still the copy's, as the app before it left it.
  const refused = async (code: string, line: string[]) => {
    const from = phone.calls().length
    const { code: exitCode, stdout, stderr } = await phone.outcome(['--as', code, ...line])
    expect([exitCode, stdout]).toEqual([1, ''])
    expect(sent(from)).toEqual([])
    expect(phone.published()).toMatchObject({ side: 'copy' })
    return stderr
  }

  it("that knows no copies, so opens the owner's data, has a tap refused, with nothing sent to the phone", async () => {
    const code = await reserve()
    phone.install('no copies')
    expect(await refused(code, ['tap', 'DELETE'])).toContain('`devcheck build`')
    expect(await refused(code, ['do', 'tap DELETE'])).toContain('`devcheck build`')
  }, 30_000)

  it('that knows copies has commands run again once it says it is on the copy', async () => {
    const code = await reserve()
    phone.install('copies')
    expect(await refused(code, ['clear-selection'])).toContain('`devcheck state`')
    expect(await phone.outcome(['--as', code, 'state'])).toMatchObject({ code: 0 })
    expect(await phone.outcome(['--as', code, 'clear-selection'])).toMatchObject({ code: 0 })
  }, 30_000)

  it('has a command refused with the cause when the time of the install cannot be read', async () => {
    const code = await reserve()
    phone.installedAt('')
    expect(await refused(code, ['tap', 'DELETE'])).toContain('the phone does not say when Lacet was installed')
  }, 30_000)

  it("has the owner's recording read from the system by reserve", async () => {
    phone.putOn('copy')
    phone.install('no copies')
    phone.services(readFileSync(join(__dirname, '..', 'fixtures', 'services-recording.txt'), 'utf8'))
    const { code, stderr } = await phone.outcome(['reserve'])
    expect(code).toBe(1)
    expect(stderr).toContain('the owner is recording')
    expect(actsIn(phone.calls())).toEqual([])
  }, 30_000)

  it('has reserve refused with the cause when the time of the install cannot be read', async () => {
    phone.putOn('copy')
    phone.installedAt('')
    const { code, stderr } = await phone.outcome(['reserve'])
    expect(code).toBe(1)
    expect(stderr).toMatch(/cannot read whether the owner is recording .*the phone does not say when Lacet was installed/)
    expect(actsIn(phone.calls())).toEqual([])
  }, 30_000)
})

describe('a build that knows no copies', () => {
  beforeEach(() => phone.install('no copies'))

  it('is named by reserve, which gives the phone', async () => {
    const { code, stdout, stderr } = await phone.outcome(['reserve'])
    expect(code).toBe(0)
    expect(stdout).toMatch(CODE)
    expect(stderr).toContain('the installed build cannot make a check copy')
    expect(stderr).toContain('build')
  }, 30_000)

  it('lets state and adb run, and has the others name build', async () => {
    const code = await reserve()
    expect(await phone.outcome(['--as', code, 'state'])).toMatchObject({ code: 0 })
    expect(await phone.outcome(['--as', code, 'adb', 'shell', 'true'])).toMatchObject({ code: 0 })
    const from = phone.calls().length
    const { code: exitCode, stderr } = await phone.outcome(['--as', code, 'clear-selection'])
    expect(exitCode).toBe(1)
    expect(stderr).toContain('`devcheck build`')
    expect(sent(from)).toEqual([])
  }, 30_000)
})
