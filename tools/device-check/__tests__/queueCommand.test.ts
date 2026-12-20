import { standInPhone, type StandInPhone } from './support/standInPhone'

let phone: StandInPhone

beforeEach(() => {
  phone = standInPhone()
})

afterEach(() => phone.remove())

const GIVEN = /^\d\d:\d\d: the phone is reserved, code ([a-z]\d[a-z]): /
const AWAY = 'the phone is unplugged, or adb cannot reach it'

describe('devcheck queue', () => {
  it('ends on one line with the time and a code that works', async () => {
    const queue = phone.devcheck(['queue'])
    const given = await queue.line()
    expect(given).toMatch(GIVEN)
    expect(await queue.line()).toBeUndefined()
    expect(await queue.exitCode).toBe(0)

    const codes = [given?.match(GIVEN)?.[1] ?? '', 'zz']
    expect(await Promise.all(codes.map((code) => phone.devcheck(['--as', code, 'walk', 'status']).exitCode))).toEqual([0, 1])
  }, 30_000)

  it('loses its place once stopped', async () => {
    await phone.devcheck(['reserve']).exitCode
    const first = phone.devcheck(['queue'])
    expect(await first.line()).toMatch(/^place 1 in the queue: the phone is reserved by /)
    const second = phone.devcheck(['queue'])
    expect(await second.line()).toMatch(/^place 2 in the queue: the phone is reserved by /)
    await phone.stop(first.child)
    expect(await second.line()).toMatch(/^place 1 in the queue: /)
  }, 30_000)

  it('gives a place to an agent that arrives while the phone is unplugged', async () => {
    const session = phone.openSession()
    await phone.devcheck(['reserve'], session.pid).exitCode
    await phone.stop(session)
    phone.plug('unplugged')

    const first = phone.devcheck(['queue'])
    expect(await first.line()).toBe(`place 1 in the queue: ${AWAY}`)
    const second = phone.devcheck(['queue'])
    expect(await second.line()).toBe('place 2 in the queue: the phone is free, and goes to the first')
    phone.plug('device')
    expect(await first.line()).toMatch(GIVEN)
    expect(await second.line()).toMatch(/^place 1 in the queue: the phone is reserved by /)
  }, 30_000)

  it('waits for a phone never seen before it has a place, and reserves nothing for a session closed meanwhile', async () => {
    phone.plug('unplugged')
    const session = phone.openSession()
    const orphan = phone.devcheck(['queue'], session.pid)
    const waiting = `${AWAY}: your place in the queue comes once it is back`
    expect(await orphan.line()).toBe(waiting)
    await phone.stop(session)
    phone.plug('device')
    expect(await orphan.line()).toBeUndefined()
    expect(await orphan.exitCode).toBe(1)
    expect(await phone.devcheck(['reserve']).exitCode).toBe(0)
  }, 30_000)
})
