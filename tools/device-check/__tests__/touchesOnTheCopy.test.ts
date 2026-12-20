import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { standInPhone, type StandInPhone } from './support/standInPhone'

const fixture = (name: string) => readFileSync(join(__dirname, '..', 'fixtures', name), 'utf8')
// Its field "Companion name" has the focus.
const SHEET = fixture('server-rename-companion-sheet.xml')
const LIST = fixture('server-trails-owner.xml')

// Each command that sends a touch or a key, on a screen that takes it.
const SENDING: Record<string, { line: string[]; screen: string }> = {
  tap: { line: ['tap', 'Rename'], screen: SHEET },
  'tap --hold': { line: ['tap', 'Rename', '--hold', '700'], screen: SHEET },
  scroll: { line: ['scroll', 'down'], screen: LIST },
  drag: { line: ['drag', 'x', '200,1800', '800,1800', '--hold', '1'], screen: LIST },
  flick: { line: ['flick', '540,1300', '540,2100'], screen: LIST },
  zoom: { line: ['zoom', 'in', '--steps', '3'], screen: LIST },
  back: { line: ['back'], screen: LIST },
  type: { line: ['type', '50%sure'], screen: SHEET },
  clear: { line: ['clear'], screen: SHEET },
  enter: { line: ['enter'], screen: SHEET },
}

const TAKEN_BACK = 'the owner took the phone back, and your reservation ended with it'

let phone: StandInPhone

// What the phone's shell does with a touch or a key, a line each time; `then` runs after each.
const touched = (then = ':') => {
  for (const name of ['input', 'sendevent']) phone.program(name, `echo "${name} $*" >> "${phone.dir}/touches"; ${then}`)
}
const touches = () => (existsSync(join(phone.dir, 'touches')) ? readFileSync(join(phone.dir, 'touches'), 'utf8').trim().split('\n') : [])
// The owner taps the tag as the phone takes its nth touch.
const ownerTapsAtTouch = (nth: number) => touched(`[ "$(wc -l < "${phone.dir}/touches")" -eq ${nth} ] && owner-taps; true`)

beforeEach(() => {
  phone = standInPhone()
  touched()
})

afterEach(() => phone.remove())

describe('a touch or a key', () => {
  it.each(Object.entries(SENDING))('of `%s` reaches the app on the copy', async (_, { line, screen }) => {
    await phone.show(screen)
    const code = await phone.reserve()
    expect(await phone.outcome(['--as', code, ...line])).toMatchObject({ code: 0 })
    expect(touches()).not.toEqual([])
  }, 30_000)

  it.each(Object.entries(SENDING))('of `%s` is not sent once the owner took the phone back, as the command runs', async (_, { line, screen }) => {
    await phone.show(screen)
    const code = await phone.reserve()
    phone.ownerTapsAtNextLookInFront()
    const { code: exitCode, stderr } = await phone.outcome(['--as', code, ...line])
    expect(stderr).toContain(TAKEN_BACK)
    expect(exitCode).toBe(1)
    expect(touches()).toEqual([])
    expect(phone.calls().filter((call) => /^shell (input|sendevent) /.test(call))).toEqual([])
  }, 30_000)
})

describe('a gesture the owner takes the phone back from', () => {
  const interrupted = async (line: string[], nth: number) => {
    await phone.show(LIST)
    const code = await phone.reserve()
    ownerTapsAtTouch(nth)
    const { code: exitCode, stderr } = await phone.outcome(['--as', code, ...line])
    expect(stderr).toContain(TAKEN_BACK)
    expect(exitCode).toBe(1)
    return touches()
  }

  it('goes no further as the finger moves, and lifts it', async () => {
    expect(await interrupted(SENDING.drag.line, 3)).toEqual([
      'input motionevent DOWN 200 1800',
      'input motionevent MOVE 260 1800',
      'input motionevent MOVE 320 1800',
      'input motionevent UP 800 1800',
    ])
  }, 30_000)

  it('takes no shot under a finger held, and lifts it', async () => {
    expect((await interrupted(SENDING.drag.line, 11)).at(-1)).toBe('input motionevent UP 800 1800')
    expect(phone.calls().filter((call) => call.includes('screencap'))).toEqual([])
  }, 30_000)

  it('goes no further as two fingers pinch, and lifts both', async () => {
    // The first frame puts both fingers down; the tap comes in the second.
    const sent = (await interrupted(SENDING.zoom.line, 14)).map((event) => event.replace('sendevent /dev/input/event5 ', ''))
    expect(sent.slice(12)).toEqual(['3 47 0', '3 53 2160', expect.stringMatching(/^3 54 /), '3 47 1', '3 53 2160', expect.stringMatching(/^3 54 /), '0 0 0', '3 47 0', '3 57 -1', '3 47 1', '3 57 -1', '1 330 0', '0 0 0'])
  }, 30_000)

  // The cable drops as the phone takes the nth touch, which ends its shell there; it is back for the next
  // call, the app on the owner's data since.
  it.each([
    ['one finger', SENDING.drag.line, 3, 'input motionevent UP 800 1800'],
    ['two fingers', SENDING.zoom.line, 14, 'sendevent /dev/input/event5 0 0 0'],
  ])('lifts %s left down by a cable that drops, and repeats nothing', async (_, line, nth, lifted) => {
    await phone.show(LIST)
    const code = await phone.reserve()
    touched(`[ "$(wc -l < "${phone.dir}/touches")" -eq ${nth} ] && { owner-taps; touch "${phone.dir}/drops"; kill -9 $PPID; }; true`)
    const { code: exitCode, stderr } = await phone.outcome(['--as', code, ...line])
    expect(exitCode).toBe(1)
    expect(stderr).toContain('the phone dropped off')
    const after = touches().slice(nth)
    expect(after.at(-1)).toBe(lifted)
    expect(after.filter((touch) => /DOWN|MOVE|3 5[34] /.test(touch))).toEqual([])
  }, 30_000)

  it.each([
    ['one finger', SENDING.drag.line, 2],
    ['two fingers', SENDING.zoom.line, 12],
  ])('lifts %s left down by a motion that fails, and says when the lift fails too', async (_, line, nth) => {
    await phone.show(LIST)
    const code = await phone.reserve()
    touched(`[ "$(wc -l < "${phone.dir}/touches")" -lt ${nth} ]`)
    const { code: exitCode, stderr } = await phone.outcome(['--as', code, ...line])
    expect(exitCode).toBe(1)
    expect(touches().length).toBeGreaterThan(nth)
    expect(stderr).toContain('the finger may still be down')
  }, 30_000)

  it('types no further', async () => {
    await phone.show(SHEET)
    const code = await phone.reserve()
    ownerTapsAtTouch(1)
    expect((await phone.outcome(['--as', code, ...SENDING.type.line])).stderr).toContain(TAKEN_BACK)
    expect(touches()).toEqual(['input text 50%'])
  }, 30_000)
})

it('a touch is refused where the app is, when it left the copy otherwise', async () => {
  const code = await phone.reserve()
  // The app publishes the owner's data as the command asks for the size of the screen.
  phone.leaveCopyAtNextSize()
  const { code: exitCode, stderr } = await phone.outcome(['--as', code, ...SENDING.flick.line])
  expect(stderr).toContain("refused: the app is on the owner's data, not on a check copy")
  expect(exitCode).toBe(1)
  expect(touches()).toEqual([])
}, 30_000)
