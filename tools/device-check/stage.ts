import { readFileSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { adb, quote, shell, TIMEOUT } from './adb'
import { SHARED_DOWNLOAD, stagedFiles, stagedPath, stagedReport } from './stagedGpx'

// Puts a DEVCHECK GPX where the system file picker lists it, for an import through Trails → Add a
// GPX file.
export async function stageGpx(file: string): Promise<string> {
  const path = resolve(file)
  const remote = stagedPath(readFileSync(path, 'utf8'))
  await adb(['push', path, remote], TIMEOUT.pull)
  return `staged ${remote}; the picker lists it under Downloads as ${basename(remote)}; \`cleanup\` deletes it`
}

const listStaged = async () => stagedFiles(await shell(`ls -1 ${quote(SHARED_DOWNLOAD)}`))

// Cleanup's part for shared storage: every staged GPX deleted, then the folder read again, so a file
// a delete left is named whatever stopped it.
export async function clearStaged(): Promise<{ report: string; complete: boolean }> {
  const staged = await listStaged()
  if (staged.length === 0) return stagedReport([], [])
  await shell(`rm -f ${staged.map((name) => quote(`${SHARED_DOWNLOAD}/${name}`)).join(' ')} || true`)
  return stagedReport(staged, await listStaged())
}
