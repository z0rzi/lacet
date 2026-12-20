import { mkdirSync, rmdirSync } from 'node:fs'
import { lockFile } from '../../lockFile'
import { hostProcesses } from '../../processes'

// Takes and releases one lock until the instant given, and prints how often it held the lock while
// another process did: each marks its turn with a folder only one can make.
const [path, until] = process.argv.slice(2)
const lock = lockFile(path, hostProcesses)
const turn = `${path}.turn`

let overlaps = 0
while (Date.now() < Number(until)) {
  if (lock.take() !== null) continue
  try {
    mkdirSync(turn)
    rmdirSync(turn)
  } catch {
    overlaps++
  }
  lock.release()
}
process.stdout.write(String(overlaps))
