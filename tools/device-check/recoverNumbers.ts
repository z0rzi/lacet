import { homedir } from 'node:os'
import { join } from 'node:path'
import { lockFile, underLock } from './lockFile'
import { hostProcesses } from './processes'
import { readSaved, save } from './savedJson'

// Outlives a restart of the computer, where `phoneStore.ts` keeps what need not: a number started again
// from 1 would name another activity than the one an agent read it for.
const NUMBERS_DIR = join(process.env.XDG_STATE_HOME ?? join(homedir(), '.local', 'state'), 'on-foot-device-check')

const pathOf = (serial: string) => join(NUMBERS_DIR, `${serial}.recover.json`)

// An activity left on a check copy: the copy, by when it was thrown away, and the activity's id there.
interface LeftActivity {
  copy: number
  id: number
}

const given = (serial: string): LeftActivity[] => readSaved<{ given: LeftActivity[] }>(pathOf(serial))?.given ?? []

const same = (a: LeftActivity) => (b: LeftActivity) => a.copy === b.copy && a.id === b.id

// Each activity with its number, from 1. It keeps the one it was given first, and nothing else ever
// takes it: a number read in a list names the same activity whatever was added or listed since.
export function withNumbers<A extends LeftActivity>(serial: string, activities: A[]): Promise<(A & { number: number })[]> {
  return underLock(lockFile(`${pathOf(serial)}.lock`, hostProcesses), { doing: 'numbering the activities' }, () => {
    const before = given(serial)
    const all = [...before, ...activities.filter((activity) => !before.some(same(activity))).map(({ copy, id }) => ({ copy, id }))]
    save(pathOf(serial), { given: all })
    return activities.map((activity) => ({ ...activity, number: all.findIndex(same(activity)) + 1 }))
  })
}

// The activity this number was given to; undefined when it was given to none.
export const activityNumbered = (serial: string, number: number): LeftActivity | undefined => given(serial)[number - 1]
