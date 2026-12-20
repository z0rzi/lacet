import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { phoneReservation, type Agent, type Handing } from '../reservation'
import { startScript } from './support/startScript'

const SERIAL = 'PHONE1'

let dir: string
let now: number
// The processes that run, each by its id and its start.
let live: Map<number, string>
let lastPid: number
// When the owner last took the phone back, as the phone tells; null when they never did.
let tookBackAt: number | null

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'devcheck-reservation-'))
  now = new Date(2026, 11, 19, 14, 32).getTime()
  live = new Map()
  lastPid = 100
  tookBackAt = null
})

afterEach(() => rmSync(dir, { recursive: true, force: true }))

function startProcess(pid = ++lastPid): number {
  live.set(pid, `started ${Math.random()}`)
  return pid
}

// A phone with nothing in the way, and ready as it is.
const READY: Handing = { obstacle: async () => null, prepare: async () => null }

// One run of the toolkit: a process of its own, on the phone.
function run(pid = startProcess(), serial = async () => SERIAL) {
  const started = live.get(pid) ?? ''
  const look = async () => ({ ownerTookBackAgo: tookBackAt === null ? null : now - tookBackAt })
  const toolkit = phoneReservation({ dir, serial, now: () => now, look, processes: { self: () => ({ pid, started }), started: (id) => live.get(id) ?? null } })
  return { ...toolkit, reserve: (who: Agent, handing: Partial<Handing> = {}) => toolkit.reserve(who, { ...READY, ...handing }) }
}

const agent = (branch: string, session: number | null = startProcess()): Agent => ({
  branch,
  checkout: `/work/${branch}`,
  session: session === null ? null : { pid: session, started: live.get(session) ?? '' },
})

const REFUSED_A = 'the phone is reserved by feat/a (/work/feat/a) since 14:32: `devcheck queue`, left in the background, waits for your turn'

describe('reserve', () => {
  it('gives a free phone, with the code its commands take', async () => {
    const code = await run().reserve(agent('feat/a'))
    await expect(run().use(code, async () => 'labels')).resolves.toBe('labels')
  })

  it("is refused on a phone taken, naming the holder's branch, since when, and the queue command", async () => {
    await run().reserve(agent('feat/a'))
    now += 60_000
    await expect(run().reserve(agent('feat/b'))).rejects.toThrow(REFUSED_A)
  })
})

const MINUTE = 60_000

describe('what runs only while no agent has the phone', () => {
  it('is refused while one has it, naming who and since when', async () => {
    const code = await run().reserve(agent('feat/a'))
    const refusal = 'the phone is reserved by feat/a (/work/feat/a) since 14:32: run it once they gave it back'
    await expect(run().requireNotHeld()).rejects.toThrow(refusal)
    now += 11 * MINUTE
    await expect(run().requireNotHeld()).resolves.toBeUndefined()
    await run().use(code, async () => {})
    await expect(run().requireNotHeld()).rejects.toThrow('the phone is reserved by feat/a')
  })

  it('runs once the owner took the phone back, agents waiting for their turn or not', async () => {
    await run().reserve(agent('feat/a'))
    now += MINUTE
    tookBackAt = now
    await arrive('feat/b', { obstacle: async () => 'the owner took the phone back' })
    await expect(run().requireNotHeld()).resolves.toBeUndefined()
  })
})

describe('what keeps a free phone from being reserved', () => {
  it('refuses it, with the queue command', async () => {
    await expect(run().reserve(agent('feat/a'), { obstacle: async () => 'the owner is recording' })).rejects.toThrow(
      'the owner is recording: `devcheck queue`, left in the background, waits for your turn',
    )
    await expect(run().reserve(agent('feat/b'))).resolves.toEqual(expect.any(String))
  })

  it('is not looked for on a phone taken', async () => {
    await run().reserve(agent('feat/a'))
    const obstacle = jest.fn(READY.obstacle)
    await expect(run().reserve(agent('feat/b'), { obstacle })).rejects.toThrow(REFUSED_A)
    expect(obstacle).not.toHaveBeenCalled()
  })
})

const NO_ROOM = async () => Promise.reject(new Error('no room for the copy'))

describe('the phone made ready for its new holder', () => {
  it('is freed when that fails, and the cause is given', async () => {
    await expect(run().reserve(agent('feat/a'), { prepare: NO_ROOM })).rejects.toThrow('no room for the copy')
    await expect(run().reserve(agent('feat/b'))).resolves.toEqual(expect.any(String))
  })

  it('is freed when that fails for the first in the queue, whose command ends with the cause', async () => {
    const { first } = await arrive('feat/a', { prepare: NO_ROOM })
    expect(first).toEqual({ refused: 'no room for the copy' })
    await run().reserve(agent('feat/b'))
  })

  it('keeps the first in the queue its place when something came in the way meanwhile', async () => {
    let recording = false
    const first = await arrive('feat/a', {
      obstacle: async () => (recording ? 'the owner is recording' : null),
      prepare: async () => {
        if (recording) return null
        recording = true
        throw new Error('a recording is live')
      },
    })
    expect(first.first).toBe('waiting')
    expect(first.said).toEqual(['place 1 in the queue: the owner is recording'])
    const second = await arrive('feat/b')
    expect(second.said).toEqual(['place 2 in the queue: the phone is free, and goes to the first'])
    recording = false
    expect(await second.look()).toBe('waiting')
  })

  it('is reserved meanwhile, however long it takes, and silence counts from its end', async () => {
    const code = await run().reserve(agent('feat/a'), {
      prepare: async () => {
        now += 15 * MINUTE
        await expect(run().reserve(agent('feat/b'))).rejects.toThrow(REFUSED_A)
        return null
      },
    })
    now += 9 * MINUTE
    await expect(run().reserve(agent('feat/b'))).rejects.toThrow(REFUSED_A)
    expect(await send(code)).toBe('ran')
  })

  it('is freed at once when the command that makes it ready dies: nobody has its code', async () => {
    const dying = startProcess()
    await new Promise<void>((preparing) => {
      const prepare = () => {
        preparing()
        return new Promise<null>(() => {})
      }
      void run(dying).reserve(agent('feat/a'), { prepare })
    })
    live.delete(dying)
    await run().reserve(agent('feat/b'))
  })
})

describe('a process a command starts', () => {
  it('counts as one of its commands, and outlives it as one', async () => {
    const session = startProcess()
    const code = await run().reserve(agent('feat/a', session))
    const [build, install] = [startProcess(), startProcess()]
    const building = run(build)
    await new Promise<void>((recorded) => {
      void building.use(code, async () => {
        await building.alsoRuns({ pid: install, started: live.get(install) ?? '' })
        recorded()
        return new Promise(() => {})
      })
    })
    live.delete(build)
    now += 30 * MINUTE
    await expect(run().reserve(agent('feat/b'))).rejects.toThrow(REFUSED_A)
    live.delete(session)
    const prepare = jest.fn(READY.prepare)
    await run().reserve(agent('feat/b'), { prepare })
    expect(prepare).toHaveBeenCalledWith({ checkout: '/work/feat/a', running: [{ pid: install, started: live.get(install) }] })
  })
})

describe("the check copy made for a reservation", () => {
  const copyOf = (code: string) => {
    const command = run()
    return command.use(code, command.ownCopy)
  }

  it('is known to its commands, after a silence nobody took the phone in too', async () => {
    const code = await run().reserve(agent('feat/a'), { prepare: async () => 1_000 })
    expect(await copyOf(code)).toBe(1_000)
    now += 11 * MINUTE
    expect(await copyOf(code)).toBe(1_000)
  })

  it('is the last one made, and never that of the holder before', async () => {
    const code = await run().reserve(agent('feat/a'), { prepare: async () => 1_000 })
    const build = run()
    await build.use(code, () => build.madeCopy(2_000))
    expect(await copyOf(code)).toBe(2_000)
    now += 11 * MINUTE
    expect(await copyOf(await run().reserve(agent('feat/b')))).toBeNull()
  })
})

describe('the holder that left without a release', () => {
  // What the next reservation is told of the holder before it.
  const leftTo = async (branch: string, prepare = READY.prepare) => {
    const told = jest.fn(prepare)
    await run().reserve(agent(branch), { prepare: told }).catch(() => {})
    expect(told).toHaveBeenCalledTimes(1)
    return told.mock.calls[0][0]
  }

  it('is named to the next one after its silence, with its checkout', async () => {
    await run().reserve(agent('feat/a'))
    now += 10 * MINUTE
    expect(await leftTo('feat/b')).toEqual({ checkout: '/work/feat/a', running: [] })
  })

  it('is named once its session is closed, with the commands it left running', async () => {
    const session = startProcess()
    const code = await run().reserve(agent('feat/a', session))
    const [walk, shorter] = [startProcess(), startProcess()]
    void run(walk).use(code, () => new Promise(() => {}))
    void run(shorter).use(code, () => new Promise(() => {}))
    await run().use(code, async () => {})
    live.delete(shorter)
    live.delete(session)
    expect(await leftTo('feat/b')).toEqual({ checkout: '/work/feat/a', running: [{ pid: walk, started: live.get(walk) }] })
  })

  it('is nobody on a phone never reserved, or released clean', async () => {
    expect(await leftTo('feat/a')).toBeNull()
    now += 10 * MINUTE
    await release(await run().reserve(agent('feat/b')))
    expect(await leftTo('feat/c')).toBeNull()
  })

  it('is one whose release could not clean the phone', async () => {
    const code = await run().reserve(agent('feat/a'))
    const releasing = run()
    await releasing.use(code, () => releasing.free({ clean: false }))
    expect(await leftTo('feat/b')).toEqual({ checkout: '/work/feat/a', running: [] })
  })

  it('is still named after a reservation that could not make the phone ready', async () => {
    await run().reserve(agent('feat/a'))
    now += 10 * MINUTE
    await leftTo('feat/b', NO_ROOM)
    expect(await leftTo('feat/c')).toEqual({ checkout: '/work/feat/a', running: [] })
  })

  it('is nobody once that holder carried on and released', async () => {
    const code = await run().reserve(agent('feat/a'))
    now += 10 * MINUTE
    expect(await send(code)).toBe('ran')
    await release(code)
    expect(await leftTo('feat/b')).toBeNull()
  })
})

// The owner taps the tag a minute from now, and a second goes by.
function ownerTakesBack(): void {
  now += MINUTE
  tookBackAt = now
  now += 1000
}

const RESERVE_FIRST = 'You need to reserve the phone before you can run anything on it: run `devcheck reserve`, then pass the code it prints, `devcheck --as <code> ...`'

// Sends a command with a code from a process of its own: what it got, and whether it ran.
async function send(code: string | null): Promise<string> {
  const command = jest.fn(async () => 'ran')
  try {
    return await run().use(code, command)
  } catch (error) {
    expect(command).not.toHaveBeenCalled()
    return (error as Error).message
  }
}

const release = (code: string) => {
  const releasing = run()
  return releasing.use(code, () => releasing.free({ clean: true }))
}

describe('what a command gets', () => {
  describe('on a free phone', () => {
    it('without a code: reserve first', async () => {
      expect(await send(null)).toBe(RESERVE_FIRST)
    })

    it('with the code whose silence ran out: it runs, and the reservation goes on', async () => {
      const code = await run().reserve(agent('feat/a'))
      now += 10 * MINUTE
      expect(await send(code)).toBe('ran')
      await expect(run().reserve(agent('feat/b'))).rejects.toThrow(REFUSED_A)
    })

    it('with any other code: unknown, reserve first', async () => {
      const code = await run().reserve(agent('feat/a'))
      await release(code)
      expect(await send(code)).toBe(`the code ${code} holds no reservation. ${RESERVE_FIRST}`)
      expect(await send('zz')).toBe(`the code zz holds no reservation. ${RESERVE_FIRST}`)
    })
  })

  describe('on a phone held', () => {
    it('without a code: reserve first', async () => {
      await run().reserve(agent('feat/a'))
      expect(await send(null)).toBe(RESERVE_FIRST)
    })

    it("with the holder's code: it runs", async () => {
      expect(await send(await run().reserve(agent('feat/a')))).toBe('ran')
    })

    it('with the code whose silence ran out: expired, the holder and the queue command named', async () => {
      const late = await run().reserve(agent('feat/b'))
      now += 12 * MINUTE
      await run().reserve(agent('feat/a'))
      expect(await send(late)).toBe('your reservation expired after 10 minutes without a command, and the phone is reserved by feat/a (/work/feat/a) since 14:44: `devcheck queue`, left in the background, waits for your turn')
    })

    it('with any other code: unknown, the holder named', async () => {
      await run().reserve(agent('feat/a'))
      expect(await send('zz')).toBe(`the code zz holds no reservation, and ${REFUSED_A}`)
    })
  })

  describe('on a phone the owner took back', () => {
    const TAKEN_BACK = 'the owner took the phone back, and your reservation ended with it: `devcheck queue`, left in the background, waits for your turn, and your check then starts over'

    it('without a code: reserve first', async () => {
      await run().reserve(agent('feat/a'))
      ownerTakesBack()
      expect(await send(null)).toBe(RESERVE_FIRST)
    })

    it("with the holder's code: the owner took the phone back, and the code stays dead", async () => {
      const code = await run().reserve(agent('feat/a'))
      expect(await send(code)).toBe('ran')
      ownerTakesBack()
      expect(await send(code)).toBe(TAKEN_BACK)
      now += 30 * MINUTE
      expect(await send(code)).toBe(TAKEN_BACK)
    })

    it('with the code whose silence ran out: the owner took the phone back', async () => {
      const code = await run().reserve(agent('feat/a'))
      now += 12 * MINUTE
      ownerTakesBack()
      expect(await send(code)).toBe(TAKEN_BACK)
    })

    it('with any other code: unknown, reserve first', async () => {
      await run().reserve(agent('feat/a'))
      ownerTakesBack()
      expect(await send('zz')).toBe(`the code zz holds no reservation. ${RESERVE_FIRST}`)
    })

    it('tells the interrupted agent so once another one has the phone, and names that one', async () => {
      const code = await run().reserve(agent('feat/b'))
      ownerTakesBack()
      now += 12 * MINUTE
      await run().reserve(agent('feat/a'))
      expect(await send(code)).toBe('the owner took the phone back, and the phone is reserved by feat/a (/work/feat/a) since 14:45: `devcheck queue`, left in the background, waits for your turn')
    })

    it('leaves the next holder its code: the tap came before its reservation', async () => {
      await run().reserve(agent('feat/a'))
      ownerTakesBack()
      now += 12 * MINUTE
      expect(await send(await run().reserve(agent('feat/b')))).toBe('ran')
    })
  })

  it('asks nothing of the phone without a code, so an unplugged one is not waited for', async () => {
    const serial = jest.fn(async () => SERIAL)
    await expect(run(startProcess(), serial).use(null, async () => 'ran')).rejects.toThrow(RESERVE_FIRST)
    expect(serial).not.toHaveBeenCalled()
  })

  it('holds for one phone: another is free', async () => {
    await run().reserve(agent('feat/a'))
    await expect(run(startProcess(), async () => 'PHONE2').reserve(agent('feat/b'))).resolves.toEqual(expect.any(String))
  })
})

describe('once the owner took the phone back while a command of the holder runs', () => {
  const walking = async () => {
    const walk = startProcess()
    const code = await run().reserve(agent('feat/a'))
    void run(walk).use(code, () => new Promise(() => {}))
    await run().use(code, async () => {})
    return { walk, code }
  }

  it('a reserve asks for what keeps the phone with the owner, not for the holder', async () => {
    await walking()
    ownerTakesBack()
    await expect(run().reserve(agent('feat/b'), { obstacle: async () => 'the owner has it' })).rejects.toThrow('the owner has it: `devcheck queue`')
  })

  it('the next one is told of that command, to end it', async () => {
    const { walk } = await walking()
    ownerTakesBack()
    const prepare = jest.fn(READY.prepare)
    await run().reserve(agent('feat/b'), { prepare })
    expect(prepare).toHaveBeenCalledWith({ checkout: '/work/feat/a', running: [{ pid: walk, started: live.get(walk) }] })
  })

  it('the first in the queue learns of it within a minute, and waits for the owner alone', async () => {
    await walking()
    let theirs: string | null = 'the owner has it'
    const first = await arrive('feat/b', { obstacle: async () => theirs })
    ownerTakesBack()
    expect(await first.look()).toBe('waiting')
    expect(first.said).toEqual(['place 1 in the queue: the phone is reserved by feat/a (/work/feat/a) since 14:32', 'place 1 in the queue: the owner has it'])
    theirs = null
    expect(await first.look()).toEqual(GIVEN)
  })

  it('that command is refused its next step', async () => {
    const code = await run().reserve(agent('feat/a'))
    const list = run()
    await list.use(code, async () => {
      await list.stillHeld()
      ownerTakesBack()
      await expect(list.stillHeld()).rejects.toThrow('the owner took the phone back')
    })
  })
})

describe('the phone is freed', () => {
  it('by a release, for the next agent', async () => {
    const code = await run().reserve(agent('feat/a'))
    await release(code)
    await expect(run().reserve(agent('feat/b'))).resolves.toEqual(expect.any(String))
  })

  it("at once when the holder's session is closed, whose code is then unknown", async () => {
    const session = startProcess()
    const code = await run().reserve(agent('feat/a', session))
    live.delete(session)
    expect(await send(code)).toBe(`the code ${code} holds no reservation. ${RESERVE_FIRST}`)
    await run().reserve(agent('feat/b'))
  })

  it("at once when the session's id now belongs to another process", async () => {
    const session = startProcess()
    await run().reserve(agent('feat/a', session))
    startProcess(session)
    await run().reserve(agent('feat/b'))
  })

  it('after ten minutes without a command, counted from the end of the last one', async () => {
    const code = await run().reserve(agent('feat/a'))
    now += 9 * MINUTE
    await send(code)
    now += 10 * MINUTE - 1
    await expect(run().reserve(agent('feat/b'))).rejects.toThrow(REFUSED_A)
    now += 1
    await run().reserve(agent('feat/b'))
  })

  it('by silence alone for a holder with no session, the owner in a terminal', async () => {
    const code = await run().reserve(agent('feat/a', null))
    now += 9 * MINUTE
    expect(await send(code)).toBe('ran')
    now += 10 * MINUTE
    await run().reserve(agent('feat/b'))
  })

  it('never while one of its commands runs, and ten minutes after it ends', async () => {
    const code = await run().reserve(agent('feat/a'))
    let arrive = () => {}
    const walk = run().use(code, () => new Promise<void>((resolve) => (arrive = resolve)))
    await run().use(code, async () => 'a shorter command')
    now += 45 * MINUTE
    await expect(run().reserve(agent('feat/b'))).rejects.toThrow(REFUSED_A)
    arrive()
    await walk
    now += 9 * MINUTE
    await expect(run().reserve(agent('feat/b'))).rejects.toThrow(REFUSED_A)
    now += MINUTE
    await run().reserve(agent('feat/b'))
  })

  it('ten minutes after a command that failed, as after any other', async () => {
    const code = await run().reserve(agent('feat/a'))
    now += 5 * MINUTE
    await expect(run().use(code, async () => Promise.reject(new Error('no "Save" on screen')))).rejects.toThrow('no "Save" on screen')
    now += 9 * MINUTE
    await expect(run().reserve(agent('feat/b'))).rejects.toThrow(REFUSED_A)
    now += MINUTE
    await run().reserve(agent('feat/b'))
  })

  it('ten minutes after a killed command is first seen gone', async () => {
    const code = await run().reserve(agent('feat/a'))
    const walker = startProcess()
    void run(walker).use(code, () => new Promise(() => {}))
    await expect(run().reserve(agent('feat/b'))).rejects.toThrow(REFUSED_A)
    now += 30 * MINUTE
    live.delete(walker)
    await expect(run().reserve(agent('feat/b'))).rejects.toThrow(REFUSED_A)
    now += 10 * MINUTE
    await run().reserve(agent('feat/b'))
  })
})

const UNPLUGGED = 'it waits for the phone, which is unplugged'

// An agent in the queue, from a process of its own: it looks at the phone once as it arrives, then
// each time `look` is called.
async function arrive(branch: string, { session = startProcess(), obstacle = READY.obstacle, prepare = READY.prepare } = {}) {
  const pid = startProcess()
  const said: string[] = []
  let again = () => {}
  let paused = () => {}
  const nextPause = () => new Promise<void>((resolve) => (paused = resolve))
  let pausing = nextPause()
  const ended = run(pid)
    .queue(agent(branch, session), {
      obstacle,
      prepare,
      say: (line) => said.push(line),
      pause: () =>
        new Promise((resolve) => {
          again = resolve
          paused()
        }),
    })
    .then((code) => ({ code }), (error: Error) => ({ refused: error.message }))
  const waiting = async () => Promise.race([ended, pausing.then(() => 'waiting' as const)])
  const first = await waiting()
  return {
    first,
    said,
    stop: () => live.delete(pid),
    look: () => {
      pausing = nextPause()
      again()
      return waiting()
    },
  }
}

const GIVEN = { code: expect.stringMatching(/^[a-z]\d[a-z]$/) }
const codeOf = (got: unknown) => (got as { code: string }).code

describe('the queue', () => {
  it('gives a free phone at once, with a code that works', async () => {
    const { first } = await arrive('feat/a')
    expect(first).toEqual(GIVEN)
    expect(await send(codeOf(first))).toBe('ran')
    await expect(run().reserve(agent('feat/b'))).rejects.toThrow(REFUSED_A)
  })

  it('gives the phone to three waiting agents in their order of arrival', async () => {
    const holding = await run().reserve(agent('feat/a'))
    const waiters = [await arrive('feat/b'), await arrive('feat/c'), await arrive('feat/d')]
    expect(waiters.map(({ first }) => first)).toEqual(['waiting', 'waiting', 'waiting'])

    await release(holding)
    for (const [i, next] of waiters.entries()) {
      for (const later of waiters.slice(i + 1).reverse()) expect(await later.look()).toBe('waiting')
      const got = await next.look()
      expect(got).toEqual(GIVEN)
      for (const later of waiters.slice(i + 1)) expect(await later.look()).toBe('waiting')
      await release(codeOf(got))
    }
    await run().reserve(agent('feat/e'))
  })

  it('says the place and who holds the phone, again only when that changes', async () => {
    const holding = await run().reserve(agent('feat/a'))
    const second = await arrive('feat/b')
    const third = await arrive('feat/c')
    await third.look()
    expect(second.said).toEqual(['place 1 in the queue: the phone is reserved by feat/a (/work/feat/a) since 14:32'])
    expect(third.said).toEqual(['place 2 in the queue: the phone is reserved by feat/a (/work/feat/a) since 14:32'])

    await release(holding)
    now += MINUTE
    await second.look()
    await third.look()
    expect(third.said.slice(1)).toEqual(['place 1 in the queue: the phone is reserved by feat/b (/work/feat/b) since 14:33'])
  })

  it('skips a waiting agent whose command was stopped', async () => {
    const holding = await run().reserve(agent('feat/a'))
    const stopped = await arrive('feat/b')
    const next = await arrive('feat/c')
    stopped.stop()
    await release(holding)
    expect(await next.look()).toEqual(GIVEN)
  })

  it('skips a waiting agent whose session is closed, and ends its command', async () => {
    const holding = await run().reserve(agent('feat/a'))
    const session = startProcess()
    const orphan = await arrive('feat/b', { session })
    const next = await arrive('feat/c')
    live.delete(session)
    await release(holding)
    expect(await next.look()).toEqual(GIVEN)
    expect(await orphan.look()).toEqual({ refused: 'this command lost its place in the queue: the session that started it is closed' })
  })

  it('gives no place to an agent whose session closed before it arrived', async () => {
    const late = agent('feat/b', startProcess())
    live.delete(late.session?.pid ?? 0)
    await expect(run().queue(late, { ...READY, say: () => {}, pause: async () => {} })).rejects.toThrow('this command lost its place in the queue: the session that started it is closed')
    await run().reserve(agent('feat/c'))
  })

  it('keeps a phone that comes free for its first agent, from a reserve sent at that moment', async () => {
    const holding = await run().reserve(agent('feat/a'))
    const first = await arrive('feat/b')
    await arrive('feat/c')
    await release(holding)
    await expect(run().reserve(agent('feat/d'))).rejects.toThrow('the phone is free, but 2 agents wait for it: `devcheck queue`, left in the background, waits for your turn')
    expect(await first.look()).toEqual(GIVEN)
  })

  it('gives a reserve the phone once nobody waits any more', async () => {
    const holding = await run().reserve(agent('feat/a'))
    const stopped = await arrive('feat/b')
    await release(holding)
    await expect(run().reserve(agent('feat/c'))).rejects.toThrow('the phone is free, but 1 agent waits for it')
    stopped.stop()
    await expect(run().reserve(agent('feat/c'))).resolves.toEqual(expect.any(String))
  })

  it.each([
    ['whose session is closed', (session: number) => live.delete(session)],
    ['silent for ten minutes', () => (now += 10 * MINUTE)],
  ])('gives the phone of a holder %s', async (_, leave) => {
    const session = startProcess()
    await run().reserve(agent('feat/a', session))
    const next = await arrive('feat/b')
    leave(session)
    expect(await next.look()).toEqual(GIVEN)
  })

  it('keeps the first its place while the phone is unplugged, and says what it waits for', async () => {
    const holding = await run().reserve(agent('feat/a'))
    let unplugged = false
    const first = await arrive('feat/b', { obstacle: async () => (unplugged ? UNPLUGGED : null) })
    const second = await arrive('feat/c')
    await release(holding)
    unplugged = true
    expect(await first.look()).toBe('waiting')
    expect(await second.look()).toBe('waiting')
    expect(first.said.at(-1)).toBe(`place 1 in the queue: ${UNPLUGGED}`)
    expect(second.said.at(-1)).toBe('place 2 in the queue: the phone is free, and goes to the first')
    await expect(run().reserve(agent('feat/d'))).rejects.toThrow('the phone is free, but 2 agents wait for it')

    unplugged = false
    expect(await second.look()).toBe('waiting')
    expect(await first.look()).toEqual(GIVEN)
  })

  it('lets a holder whose silence ran out carry on while the first waits for the phone', async () => {
    const code = await run().reserve(agent('feat/a'))
    const first = await arrive('feat/b', { obstacle: async () => UNPLUGGED })
    now += 10 * MINUTE
    expect(await first.look()).toBe('waiting')
    expect(await send(code)).toBe('ran')
    expect(await first.look()).toBe('waiting')
    expect(first.said.at(-1)).toBe('place 1 in the queue: the phone is reserved by feat/a (/work/feat/a) since 14:32')
  })

  it('reserves nothing when that holder carried on while the first looked for the phone', async () => {
    const code = await run().reserve(agent('feat/a'))
    const first = await arrive('feat/b', {
      obstacle: async () => {
        expect(await send(code)).toBe('ran')
        return null
      },
    })
    now += 10 * MINUTE
    expect(await first.look()).toBe('waiting')
    expect(await send(code)).toBe('ran')
  })
})

describe('a code whose silence ran out', () => {
  it('stays expired once the agent that reserved since has released', async () => {
    const late = await run().reserve(agent('feat/b'))
    now += 12 * MINUTE
    await release(await run().reserve(agent('feat/a')))
    expect(await send(late)).toBe(`your reservation expired after 10 minutes without a command, and another agent had the phone since. ${RESERVE_FIRST}`)
  })

  it('is unknown once its session is closed', async () => {
    const session = startProcess()
    const code = await run().reserve(agent('feat/a', session))
    now += 10 * MINUTE
    await expect(run().reserve(agent('feat/b'))).resolves.toEqual(expect.any(String))
    live.delete(session)
    expect(await send(code)).toMatch(`the code ${code} holds no reservation, and the phone is reserved by feat/b`)
  })
})

describe('a command that ends after its reservation did', () => {
  it('leaves the next holder the phone', async () => {
    const session = startProcess()
    const code = await run().reserve(agent('feat/a', session))
    let arrive = () => {}
    const orphan = run()
    const walk = orphan.use(code, () => new Promise<void>((resolve) => (arrive = resolve)).then(() => orphan.free({ clean: true })))
    await run().use(code, async () => {})
    live.delete(session)
    const next = await run().reserve(agent('feat/b'))
    arrive()
    await walk
    expect(await send(next)).toBe('ran')
  })
})

describe('two real processes that reserve at the same instant', () => {
  const PHONES = Array.from({ length: 20 }, (_, i) => `PHONE${i}`)

  // Starts a run of the toolkit, resolved once it waits for the phones to reserve.
  async function startReserver(branch: string, fate = 'lives') {
    const { child, line } = startScript(join(__dirname, 'support', 'reserver.ts'), [dir, branch, fate])
    await line()
    return {
      reserve: async (wanted: string[]) => {
        child.stdin?.end(wanted.map((phone) => `${phone}\n`).join(''))
        const got = new Map<string, string>()
        for (let answer = await line(); answer !== undefined; answer = await line()) {
          const end = answer.indexOf(' ')
          got.set(answer.slice(0, end), answer.slice(end + 1))
        }
        return got
      },
    }
  }

  async function race(phones: string[]) {
    const racers = await Promise.all([startReserver('feat/a'), startReserver('feat/b')])
    const start = Date.now() + 50
    const got = await Promise.all(racers.map((racer) => racer.reserve(phones.map((phone, i) => `${phone} ${start + i * 15}`))))
    return phones.map((phone) => got.map((codes) => codes.get(phone) ?? 'no answer'))
  }

  const expectOneHolderEach = (got: string[][]) => {
    for (const answers of got) {
      const [refused, ...more] = answers.filter((answer) => answer.startsWith('refused: the phone is reserved by feat/'))
      expect(more).toEqual([])
      expect(answers.filter((answer) => answer !== refused)).toEqual([expect.stringMatching(/^[a-z]\d[a-z]$/)])
    }
  }

  it('gives the phone to one, and refuses it to the other', async () => {
    expectOneHolderEach(await race(PHONES))
  }, 30_000)

  it('does so where a process died in the middle of reserving', async () => {
    const phones = PHONES.slice(0, 4)
    const dying = await Promise.all(phones.map(() => startReserver('feat/dead', 'dies')))
    await Promise.all(dying.map((one, i) => one.reserve([`${phones[i]} 0`])))
    expectOneHolderEach(await race(phones))
  }, 30_000)
})
