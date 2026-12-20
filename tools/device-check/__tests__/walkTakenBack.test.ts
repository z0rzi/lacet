import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { destination } from '../geometry'
import { standInPhone, type StandInPhone } from './support/standInPhone'

const TAKEN_BACK = 'the owner took the phone back, and your reservation ended with it'
const START = { lat: 43.60445, lng: 1.44345 }

let phone: StandInPhone

beforeEach(() => {
  phone = standInPhone()
  // What the phone's shell does with the fake position's service, a line each time.
  phone.program('am', `echo "$1" >> "${phone.dir}/service"`)
  const points = [START, destination(START, 90, 2_000)].map(({ lat, lng }) => `<trkpt lat="${lat}" lon="${lng}"/>`)
  writeFileSync(route(), `<gpx><trk><trkseg>${points.join('')}</trkseg></trk></gpx>`)
})

afterEach(() => phone.remove())

const route = () => join(phone.dir, 'route.gpx')
const service = () => (existsSync(join(phone.dir, 'service')) ? readFileSync(join(phone.dir, 'service'), 'utf8').trim().split('\n') : [])

async function until(what: () => boolean): Promise<void> {
  while (!what()) await new Promise((resolve) => setTimeout(resolve, 50))
}

describe('a walk under way', () => {
  const walking = async () => {
    const code = await phone.reserve()
    const walk = phone.outcome(['--as', code, 'walk', 'to', 'end', '--pace', 'walk', '--route', route()])
    await until(() => service().length >= 2)
    return { ended: walk }
  }

  it('sends no position once the owner took the phone back, and ends saying so', async () => {
    const { ended } = await walking()
    phone.ownerTookBack()
    const sent = service().length
    const { code, stderr } = await ended
    expect(stderr).toContain(TAKEN_BACK)
    expect(code).toBe(1)
    // At most the one on its way as the owner tapped, then undone.
    expect([[], ['start-foreground-service', 'stopservice'], ['stopservice']]).toContainEqual(service().slice(sent))
  }, 30_000)

  it('ends when the app left the copy, and says where it is', async () => {
    const { ended } = await walking()
    phone.putOn('owner')
    const { code, stderr } = await ended
    expect(stderr).toContain("the app is on the owner's data, not on a check copy")
    expect(code).toBe(1)
  }, 30_000)

  it('goes on past a side cut while it is written', async () => {
    const { ended } = await walking()
    phone.publish('{"side":"co')
    setTimeout(() => phone.putOn('copy'), 150)
    const sent = service().length
    await until(() => service().length >= sent + 2)
    phone.putOn('owner')
    expect((await ended).code).toBe(1)
  }, 30_000)
})
