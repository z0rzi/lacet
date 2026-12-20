import type { ChildProcess } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { hostProcesses } from '../processes'
import { SIDE_FILE } from '../publishedSide'
import { actsIn, sentIn, standInPhone, type StandInPhone } from './support/standInPhone'

let phone: StandInPhone

beforeEach(() => {
  phone = standInPhone()
})

afterEach(() => phone.remove())

// A build reads the whole checkout for its fingerprint first, which a busy machine makes long.
const LIMIT_MS = 180_000

// What the system says of the app while it takes fixes.
const RECORDS = readFileSync(join(__dirname, '..', 'fixtures', 'services-recording.txt'), 'utf8')
const OWNER_RECORDS = 'the owner is recording, and the phone comes free once that ends'

describe('devcheck build', () => {
  it('keeps the copy in place', async () => {
    phone.program('npx', 'exit 0')
    const code = await phone.reserve()
    const from = phone.calls().length
    expect(await phone.outcome(['--as', code, 'build'])).toMatchObject({ code: 0 })
    expect(actsIn(phone.calls().slice(from))).toEqual([])
    expect(phone.published()).toMatchObject({ side: 'copy' })
  }, LIMIT_MS)

  it('over a build that knows no copies, deletes the published side before it installs, and ends on a copy', async () => {
    phone.install('no copies')
    const code = await phone.reserve()
    phone.publish('{"side":"copy","since":1,"recording":false,"ownerTookBackAt":null}')
    phone.program('npx', `[ -e "${phone.dir}${SIDE_FILE}" ] && exit 9; printf copies > "${phone.dir}/build"`)
    const { code: exitCode, stdout } = await phone.outcome(['--as', code, 'build'])
    expect(stdout).toContain('the app is on a check copy')
    expect(exitCode).toBe(0)
    expect(phone.published()).toMatchObject({ side: 'copy' })
  }, LIMIT_MS)

  it('that failed leaves the copy of the build still installed usable', async () => {
    phone.program('npx', 'exit 4')
    const code = await phone.reserve()
    expect(await phone.outcome(['--as', code, 'build'])).toMatchObject({ code: 4 })
    expect(await phone.outcome(['--as', code, 'clear-selection'])).toMatchObject({ code: 0 })
  }, LIMIT_MS)

  it('is stopped whole once the owner takes the phone back, sends nothing more, and says so', async () => {
    const code = await phone.reserve()
    phone.program('npx', `echo $$ > "${phone.dir}/npx"; sleep 600 & echo $! > "${phone.dir}/install"; wait`)
    const build = phone.outcome(['--as', code, 'build'])
    while (!existsSync(join(phone.dir, 'install'))) await sleep(100)
    const from = phone.calls().length
    phone.plug('unplugged')
    // It has looked at the phone, and found it away.
    while (!phone.calls().slice(from).includes('get-state')) await sleep(100)
    expect(hostProcesses.started(Number(readFileSync(join(phone.dir, 'npx'), 'utf8')))).not.toBeNull()
    phone.plug('device')
    phone.ownerTookBack()
    const { code: exitCode, stderr } = await build
    expect(stderr).toContain('the owner took the phone back, and your reservation ended with it')
    expect(exitCode).toBe(1)
    expect(sentIn(phone.calls().slice(from)).filter((call) => !call.includes('get-state'))).toEqual([])
    for (const name of ['npx', 'install']) expect(hostProcesses.started(Number(readFileSync(join(phone.dir, name), 'utf8')))).toBeNull()
  }, LIMIT_MS)

  it('whose install comes right after the tap makes no copy, and says so', async () => {
    const code = await phone.reserve()
    // The tap, then an install over what it published.
    phone.program('npx', `echo "$(date +%s)000" > "${phone.dir}/tookBack"; echo owner > "${phone.dir}/side"; rm -f "${phone.dir}${SIDE_FILE}"`)
    await sleep(1_000)
    const from = phone.calls().length
    const { code: exitCode, stderr } = await phone.outcome(['--as', code, 'build'])
    expect(stderr).toContain('the owner took the phone back, and your reservation ended with it')
    expect(exitCode).toBe(1)
    expect(actsIn(phone.calls().slice(from))).toEqual([])
  }, LIMIT_MS)

  it('started right after a tap it has not seen yet says that the owner took the phone back', async () => {
    const code = await phone.reserve()
    await sleep(1_500)
    const tap = Date.now()
    await sleep(1_500)
    phone.program('npx', `echo ${tap} > "${phone.dir}/tookBack"; echo owner > "${phone.dir}/side"; rm -f "${phone.dir}${SIDE_FILE}"`)
    const { code: exitCode, stderr } = await phone.outcome(['--as', code, 'build'])
    expect(stderr).toContain('the owner took the phone back, and your reservation ended with it')
    expect(exitCode).toBe(1)
  }, LIMIT_MS)

  it('that the owner took the phone back before goes on', async () => {
    const code = await phone.reserve()
    phone.ownerTookBack(30 * 60_000)
    phone.putOn('copy')
    phone.program('npx', 'exit 0')
    expect(await phone.outcome(['--as', code, 'build'])).toMatchObject({ code: 0 })
  }, LIMIT_MS)

  it("makes a new copy when the one in place is an earlier agent's, left there by a build that knew no copies", async () => {
    await phone.reserve()
    const { since } = phone.published() as { since: number }
    phone.install('no copies')
    phone.forgetReservations()
    const code = await phone.reserve()
    phone.program('npx', `printf copies > "${phone.dir}/build"`)
    const from = phone.calls().length
    const { code: exitCode, stdout } = await phone.outcome(['--as', code, 'build'])
    expect(stdout).toContain('the check copy is thrown away')
    expect(exitCode).toBe(0)
    expect(actsIn(phone.calls().slice(from))).toEqual(['the copy thrown away', 'a copy made'])
    const own = phone.published() as { side: string; since: number }
    expect(own.side).toBe('copy')
    expect(own.since).toBeGreaterThan(since)
    // That copy is now the reservation's own.
    const again = phone.calls().length
    expect(await phone.outcome(['--as', code, 'build'])).toMatchObject({ code: 0 })
    expect(actsIn(phone.calls().slice(again))).toEqual([])
  }, LIMIT_MS)

  describe("with the app on the owner's data, as a build that knows no copies leaves it", () => {
    it.each([
      ['as the system says', () => phone.services(RECORDS)],
      ['or is paused, as the app says', () => {
        phone.install('copies')
        phone.putOn('owner', true)
      }],
    ])('installs nothing while the owner records, %s', async (_, records) => {
      phone.install('no copies')
      const code = await phone.reserve()
      phone.program('npx', `touch "${phone.dir}/npx"`)
      records()
      const { code: exitCode, stderr } = await phone.outcome(['--as', code, 'build'])
      expect(stderr).toContain(`refused: ${OWNER_RECORDS}`)
      expect(exitCode).toBe(1)
      expect(existsSync(join(phone.dir, 'npx'))).toBe(false)
    }, LIMIT_MS)

    it('is stopped whole once the owner starts recording, and says so', async () => {
      phone.install('no copies')
      const code = await phone.reserve()
      phone.program('npx', `echo $$ > "${phone.dir}/npx"; sleep 40 & echo $! > "${phone.dir}/install"; wait`)
      const build = phone.outcome(['--as', code, 'build'])
      while (!existsSync(join(phone.dir, 'install'))) await sleep(100)
      phone.services(RECORDS)
      const { code: exitCode, stderr } = await build
      expect(stderr).toContain(`the build is stopped: ${OWNER_RECORDS}`)
      expect(exitCode).toBe(1)
      for (const name of ['npx', 'install']) expect(hostProcesses.started(Number(readFileSync(join(phone.dir, name), 'utf8')))).toBeNull()
    }, LIMIT_MS)
  })

  it.each([
    ['', () => {}],
    [', with nothing published since a build cut short', () => phone.publish(null)],
  ])("goes on over a recording of the agent's on the copy%s", async (_, given) => {
    const code = await phone.reserve()
    phone.putOn('copy', true)
    phone.services(RECORDS)
    given()
    phone.program('npx', 'exit 0')
    expect(await phone.outcome(['--as', code, 'build'])).toMatchObject({ code: 0 })
    expect(phone.published()).toMatchObject({ side: 'copy' })
  }, LIMIT_MS)

  it.each([
    ['', () => {}],
    [', though the command itself was killed', (build: ChildProcess) => build.kill('SIGKILL')],
  ])('left running by a closed session has its install stopped by the next reserve%s', async (_, meanwhile) => {
    const session = phone.openSession()
    phone.program('npx', `echo $$ > "${phone.dir}/npx"; sleep 600 & echo $! > "${phone.dir}/install"; echo installing; wait`)
    const build = phone.devcheck(['--as', await phone.reserve(session.pid), 'build'], session.pid)
    let line = await build.line()
    while (line !== undefined && line !== 'installing') line = await build.line()
    expect(line).toBe('installing')
    const installing = ['npx', 'install'].map((name) => Number(readFileSync(join(phone.dir, name), 'utf8')))
    meanwhile(build.child)
    await phone.stop(session)

    await phone.reserve()
    const left = installing.filter((pid) => hostProcesses.started(pid) !== null)
    // One left alive would hold the build's output open, and this test with it.
    for (const pid of left) process.kill(pid)
    expect(left).toEqual([])
    await build.exitCode
  }, LIMIT_MS)
})
