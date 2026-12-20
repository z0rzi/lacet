import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cleanThenFree, requireNoneRunning, type CleaningStep } from '../release'
import { phoneReservation } from '../reservation'

const done = (name: string, report: string): CleaningStep => ({ name, run: async () => ({ report, complete: true }) })

describe('release', () => {
  const dir = mkdtempSync(join(tmpdir(), 'devcheck-release-'))
  afterAll(() => rmSync(dir, { recursive: true, force: true }))

  const run = (pid: number) =>
    phoneReservation({ dir, serial: async () => 'PHONE1', now: () => 0, look: async () => ({ ownerTookBackAgo: null }), processes: { self: () => ({ pid, started: '1' }), started: () => '1' } })
  const ready = { obstacle: async () => null, prepare: async () => null }
  const agent = { checkout: '/work', branch: 'feat/a', session: null }

  it('frees the phone even when a cleaning step fails, runs the others, and names the step', async () => {
    const code = await run(1).reserve(agent, ready)
    const printed: string[] = []
    const steps: CleaningStep[] = [
      done('the mock position', 'mock stopped'),
      { name: 'the test data', run: () => Promise.reject(new Error('the map did not come back')) },
      { name: 'the staged files', run: async () => ({ report: 'could not delete from shared storage:\n  a.gpx', complete: false }) },
      done('the reader', 'reader stopped'),
    ]
    const releasing = run(2)
    const clean = await releasing.use(code, () => cleanThenFree(steps, releasing.free, (line) => printed.push(line)))

    expect(clean).toBe(false)
    expect(printed).toEqual([
      'mock stopped',
      'the test data failed: the map did not come back',
      'could not delete from shared storage:\n  a.gpx',
      'reader stopped',
      'the phone is free, but not clean: the test data, the staged files',
    ])
    const next = await run(3).reserve(agent, ready)
    const releasingNext = run(4)
    await releasingNext.use(next, () => releasingNext.free({ clean: true }))
  })

  it('says so when the phone is free and clean', async () => {
    const printed: string[] = []
    expect(await cleanThenFree([done('the reader', 'reader stopped')], async () => {}, (line) => printed.push(line))).toBe(true)
    expect(printed).toEqual(['reader stopped', 'the phone is free'])
  })

  it('is refused while another command of the holder runs, a moving walk aside', async () => {
    const code = await run(11).reserve(agent, ready)
    const build = run(12)
    await build.use(code, async () => {
      const releasing = run(13)
      const others = await releasing.use(code, releasing.otherCommands)
      expect(() => requireNoneRunning(others, null)).toThrow('another command runs under this reservation (pid 12): wait for its end or stop it, then release')
      expect(() => requireNoneRunning(others, 12)).not.toThrow()
    })
    const releasing = run(14)
    expect(await releasing.use(code, releasing.otherCommands)).toEqual([])
  })
})
