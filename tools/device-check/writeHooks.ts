import { resolve } from 'node:path'
import { adb, quote, shell, TIMEOUT } from './adb'
import { deleteReport, importReport } from './hookReply'
import { hookData } from './hookData'
import { HOOK_FOLDER } from './phoneState'
import { importName } from './routeFile'

// The name a GPX takes in the hook folder while the app imports it: one at a time.
const PUSHED_GPX = 'import.gpx'

// Imports a GPX under the name the app's picker would give it.
export async function importGpx(file: string, difficulty: string, sport: string): Promise<string> {
  const path = resolve(file)
  const name = importName(path)
  const remote = `${HOOK_FOLDER}/${PUSHED_GPX}`
  await shell(`mkdir -p ${quote(HOOK_FOLDER)}`)
  await adb(['push', path, remote], TIMEOUT.pull)
  try {
    return importReport(await hookData('import-gpx', { file: PUSHED_GPX, name, difficulty, sport }))
  } finally {
    await shell(`rm -f ${quote(remote)}`)
  }
}

export async function deleteItem(kind: 'trail' | 'activity', id: number): Promise<string> {
  return deleteReport(await hookData('delete', { kind, id }))
}
