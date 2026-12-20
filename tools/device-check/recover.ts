import { serial } from './adb'
import { answersAgain, ownersRecording, passes } from './appSide'
import { day } from './duration'
import { errorMessage } from './errorMessage'
import { hookData } from './hookData'
import { keptCopiesIn, leftOnCopyIn, recoverReport, type LeftOnCopy } from './hookReply'
import { activityNumbered, withNumbers } from './recoverNumbers'
import { thisPhone } from './thisPhone'

const distance = (meters: number) => (meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${meters.toFixed(0)} m`)

// What each kept copy holds, asked one copy at a time: one that gives no reply costs the others nothing,
// unless the app never answers again.
async function readCopies(): Promise<LeftOnCopy[]> {
  const read: LeftOnCopy[] = []
  let answering = true
  for (const copy of keptCopiesIn(await hookData('recover-copies'))) {
    if (!answering) {
      read.push({ copy, unreadable: 'not asked for: On Foot stopped answering on another copy' })
      continue
    }
    try {
      read.push(leftOnCopyIn(await hookData('recover-list', { copy })))
    } catch (error) {
      if (!passes(error)) throw error
      read.push({ copy, unreadable: errorMessage(error) })
      answering = await answersAgain()
    }
  }
  return read
}

async function listLeft(): Promise<string> {
  const copies = await readCopies()
  const left = copies.flatMap((kept) => ('activities' in kept ? kept.activities.map((activity) => ({ ...activity, copy: kept.copy })) : []))
  const allRead = copies.every((kept) => 'activities' in kept)
  const nothing = allRead ? "no kept check copy holds an activity the owner's data does not" : 'no activity to bring back on the kept check copies that could be read'
  const numbered = await withNumbers(await serial(), left)
  return [
    ...(left.length === 0 ? [nothing] : []),
    ...numbered.map(({ number, name, distanceMeters, copy }) => `${number}: "${name}", ${distance(distanceMeters)}, on the copy of ${day(copy)}`),
    ...copies.flatMap((kept) => ('activities' in kept && kept.unsavedRecording ? [`not listed, a recording never saved, on the copy of ${day(kept.copy)}: \`recover\` cannot add it`] : [])),
    ...copies.flatMap((kept) => ('unreadable' in kept ? [`not read, the copy of ${day(kept.copy)}: ${kept.unreadable}`] : [])),
  ].join('\n')
}

async function add(number: number): Promise<string> {
  const left = activityNumbered(await serial(), number)
  if (!left) throw new Error(`no activity ${number}: \`devcheck recover\` gives the numbers`)
  return recoverReport(await hookData('recover-add', { copy: left.copy, id: left.id }))
}

// Lists the activities left on the check copies thrown away, or adds the one of this number to the
// owner's data. The app refuses it on a check copy.
export async function recover(number: number | null): Promise<string> {
  await thisPhone.requireNotHeld()
  const recording = await ownersRecording()
  if (recording !== null) throw new Error(`refused: ${recording}`)
  return number === null ? listLeft() : add(number)
}
