import { execFile } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { lockFile } from '../lockFile'

describe('a lock file', () => {
  let dir: string
  let live: Map<number, string>

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'devcheck-lock-'))
    live = new Map([[1, 'a'], [2, 'b']])
  })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  const lockOf = (pid: number) =>
    lockFile(join(dir, 'phone.lock'), { self: () => ({ pid, started: live.get(pid) ?? '' }), started: (id) => live.get(id) ?? null })

  it('is held by the process that took it, until it lets go', () => {
    expect(lockOf(1).take()).toBeNull()
    expect(lockOf(2).take()).toEqual({ pid: 1, started: 'a' })
    lockOf(2).release()
    expect(lockOf(2).holder()).toEqual({ pid: 1, started: 'a' })
    lockOf(1).release()
    expect(lockOf(2).take()).toBeNull()
  })

  it('is taken over from a dead process, named until then', () => {
    lockOf(1).take()
    expect(lockOf(2).dead()).toBeNull()
    live.delete(1)
    expect(lockOf(2).dead()).toEqual({ pid: 1, started: 'a' })
    expect(lockOf(2).take()).toBeNull()
    expect(lockOf(2).holder()).toEqual({ pid: 2, started: 'b' })
  })

  it('is taken over when the id of its dead process now names another, which is not named as the dead one', () => {
    lockOf(1).take()
    live.set(1, 'later')
    expect(lockOf(2).holder()).toBeNull()
    expect(lockOf(2).dead()).toBeNull()
    expect(lockOf(2).take()).toBeNull()
  })

  it('is taken over when it names no process', () => {
    writeFileSync(join(dir, 'phone.lock'), '4242')
    expect(lockOf(2).take()).toBeNull()
    expect(lockOf(2).holder()).toEqual({ pid: 2, started: 'b' })
  })

  it('is never held by two real processes at once, however fast it changes hands', async () => {
    const hammer = ['--import', 'tsx', join(__dirname, 'support', 'lockHammer.ts'), join(dir, 'hammered.lock'), String(Date.now() + 3_000)]
    const runs = await Promise.all(Array.from({ length: 4 }, () => promisify(execFile)(process.execPath, hammer)))
    expect(runs.map(({ stdout }) => stdout.trim())).toEqual(['0', '0', '0', '0'])
  }, 30_000)
})
