import { createInterface } from 'node:readline'
import { hostProcesses } from '../../processes'
import { phoneReservation } from '../../reservation'

// A toolkit run that reserves each phone named on its input, `<serial> <instant>`, at that instant,
// and prints `<serial> <code>`, or `<serial> refused: <reason>`. With `dies`, it ends in the middle
// of its first reservation instead, holding the reservation's lock.
const [dir, branch, fate] = process.argv.slice(2)

const reservation = (serial: string) =>
  phoneReservation({
    dir,
    serial: async () => serial,
    now: () => (fate === 'dies' ? process.exit(0) : Date.now()),
    look: async () => ({ ownerTookBackAgo: null }),
    processes: hostProcesses,
  })

async function reserve(line: string): Promise<void> {
  const [serial, instant] = line.split(' ')
  while (Date.now() < Number(instant)) {
    // Spins to the instant, which a timer would miss by a millisecond or more.
  }
  const got = await reservation(serial)
    .reserve({ checkout: '/work', branch, session: null }, { obstacle: async () => null, prepare: async () => null })
    .catch((error: Error) => `refused: ${error.message}`)
  console.log(`${serial} ${got}`)
}

async function main(): Promise<void> {
  console.log('ready')
  for await (const line of createInterface({ input: process.stdin })) await reserve(line)
}

void main()
