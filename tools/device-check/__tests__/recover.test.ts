import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { sentIn, standInPhone, type StandInPhone } from './support/standInPhone'

let phone: StandInPhone

beforeEach(() => {
  phone = standInPhone()
})

afterEach(() => phone.remove())

const FIRST = new Date(2026, 11, 12, 9, 30).getTime()
const LAST = new Date(2026, 11, 18, 23, 59).getTime()

const HIKE = { id: 20, name: 'Morning hike', distanceMeters: 11800.5 }
const WALK = { id: 21, name: 'To the shop', distanceMeters: 640.2 }

const recover = (...args: string[]) => phone.outcome(['recover', ...args])

const hooksSent = () => phone.calls().filter((call) => call.includes("hook '"))

describe('recover', () => {
  it("lists each activity's name, distance and the copy's day, and the copies it cannot read with the reason", async () => {
    phone.leftOnCopies([
      { copy: LAST, activities: [HIKE, WALK], unsavedRecording: false },
      { copy: FIRST, unreadable: 'made by a newer build' },
    ])
    expect(await recover()).toMatchObject({
      code: 0,
      stdout: ['1: "Morning hike", 11.8 km, on the copy of 2026-12-18', '2: "To the shop", 640 m, on the copy of 2026-12-18', 'not read, the copy of 2026-12-12: made by a newer build', ''].join('\n'),
    })
  }, 30_000)

  it('asks for each copy in a call of its own', async () => {
    phone.leftOnCopies([
      { copy: LAST, activities: [HIKE], unsavedRecording: false },
      { copy: FIRST, activities: [WALK], unsavedRecording: false },
    ])
    await recover()
    expect(hooksSent().map((call) => /hook '([\w-]+)' --es args '(.*)'/.exec(call)?.slice(1))).toEqual([
      ['recover-copies', '{}'],
      ['recover-list', JSON.stringify({ copy: LAST })],
      ['recover-list', JSON.stringify({ copy: FIRST })],
    ])
  }, 30_000)

  it('lists a copy whose call gets no reply with that reason, and waits for the app before the others', async () => {
    const middle = LAST - 1000
    phone.leftOnCopies([{ copy: LAST, activities: [HIKE], unsavedRecording: false }, { copy: middle }, { copy: FIRST, activities: [WALK], unsavedRecording: false }])
    expect(await recover()).toMatchObject({
      code: 0,
      stdout: expect.stringMatching(/^1: "Morning hike".*\n2: "To the shop".*\nnot read, the copy of 2026-12-18: On Foot gave no reply.*\n$/) as string,
    })
  }, 30_000)

  it('names the copies it could not ask for, with what it read before, when the app never answers again', async () => {
    phone.hang()
    phone.leftOnCopies([{ copy: LAST, activities: [HIKE], unsavedRecording: false }, { copy: LAST - 1000 }, { copy: FIRST, activities: [WALK], unsavedRecording: false }])
    const { code, stdout } = await recover()
    expect(code).toBe(0)
    expect(stdout).toContain('1: "Morning hike"')
    expect(stdout).toContain('not read, the copy of 2026-12-12: not asked for: On Foot stopped answering on another copy')
  }, 60_000)

  it('does not say that nothing is left when a copy was not read', async () => {
    phone.leftOnCopies([{ copy: LAST, unreadable: 'made by a newer build' }])
    expect((await recover()).stdout).toBe("no activity to bring back on the kept check copies that could be read\nnot read, the copy of 2026-12-18: made by a newer build\n")
  }, 30_000)

  it('says when there is nothing to bring back', async () => {
    expect(await recover()).toMatchObject({ code: 0, stdout: "no kept check copy holds an activity the owner's data does not\n" })
  }, 30_000)

  it('names the copy that holds a recording never saved', async () => {
    phone.leftOnCopies([{ copy: LAST, activities: [], unsavedRecording: true }])
    expect((await recover()).stdout).toContain('a recording never saved, on the copy of 2026-12-18')
  }, 30_000)

  it('keeps the number of each for good: one added, a copy come or gone, or the computer restarted since, moves none', async () => {
    phone.leftOnCopies([{ copy: FIRST, activities: [HIKE, WALK], unsavedRecording: false }])
    await recover()
    phone.forgetReservations()
    phone.leftOnCopies([
      { copy: LAST, activities: [HIKE], unsavedRecording: false },
      { copy: FIRST, activities: [WALK], unsavedRecording: false },
    ])
    expect((await recover()).stdout).toBe('3: "Morning hike", 11.8 km, on the copy of 2026-12-18\n2: "To the shop", 640 m, on the copy of 2026-12-12\n')
    expect((await recover('2')).stdout).toBe(`added "21 of ${FIRST}" to the owner's data, as activity 31\n`)
    expect((await recover('1')).stdout).toBe(`added "20 of ${FIRST}" to the owner's data, as activity 31\n`)
  }, 30_000)

  it('refuses a number it never gave, with nothing asked of the app', async () => {
    const { code, stderr } = await recover('4')
    expect(code).toBe(1)
    expect(stderr).toContain('no activity 4: `devcheck recover` gives the numbers')
    expect(hooksSent()).toEqual([])
  }, 30_000)

  it.each([
    ['records or is paused', () => phone.putOn('owner', true), 'the owner is recording'],
    ['has a recording that cannot be read', () => phone.putOn('owner', null), 'cannot read whether the owner is recording'],
    ['records, as the system says with nothing published', () => phone.services(readFileSync(join(__dirname, '..', 'fixtures', 'services-recording.txt'), 'utf8')), 'the owner is recording'],
  ])('is refused while the owner %s, with nothing asked of the app', async (_, given, reason) => {
    given()
    for (const args of [[], ['1']]) {
      const { code, stderr } = await recover(...args)
      expect(code).toBe(1)
      expect(stderr).toContain(reason)
    }
    expect(hooksSent()).toEqual([])
  }, 30_000)

  it('is refused while the phone is reserved, to its holder too, with nothing asked of the app', async () => {
    const code = await phone.reserve()
    const from = phone.calls().length
    for (const line of [['recover'], ['recover', '1'], ['--as', code, 'recover']]) {
      const refused = await phone.outcome(line)
      expect(refused.code).toBe(1)
      expect(refused.stderr).toContain('the phone is reserved by ')
    }
    expect(sentIn(phone.calls().slice(from))).toEqual([])
  }, 60_000)

  it('runs in the ten minutes the owner has the phone for', async () => {
    await phone.reserve()
    phone.ownerTookBack()
    phone.leftOnCopies([{ copy: LAST, activities: [HIKE], unsavedRecording: false }])
    expect((await recover()).stdout).toContain('"Morning hike"')
  }, 30_000)
})
