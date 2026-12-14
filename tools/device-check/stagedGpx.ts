import { deletionReport } from './deletionReport'
import { isDevcheckName } from './devcheckData'
import { gpxTitle } from './gpx'
import { gpxFileName } from './routeSpec'

// The phone's shared Download folder, the system file picker's Downloads: a file pushed there is
// listed at once. Only the staged files cleanup deletes are the toolkit's; the rest is the owner's.
export const SHARED_DOWNLOAD = '/sdcard/Download'

// The name gpxFileName gives a DEVCHECK title, and nothing else.
const STAGED = /^DEVCHECK-[A-Za-z0-9-]+\.gpx$/

// Where a GPX is staged for the picker: named after the trail its import makes, which must be a
// DEVCHECK one so that cleanup removes it. An untitled GPX would name its trail after the staged
// file, which no DEVCHECK name matches.
export function stagedPath(xml: string): string {
  const title = gpxTitle(xml, '')
  if (title === '') throw new Error('the GPX has no title: the import would name the trail after the file, not DEVCHECK <name>')
  if (!isDevcheckName(title)) throw new Error(`the trail would be named "${title}": only a GPX titled DEVCHECK is staged`)
  const name = gpxFileName(title)
  if (!STAGED.test(name)) throw new Error(`the title "${title}" holds no letter or digit after DEVCHECK to name the file by`)
  return `${SHARED_DOWNLOAD}/${name}`
}

// The staged files among an `ls -1` of the Download folder, by name.
export function stagedFiles(listing: string): string[] {
  return listing.split(/\r?\n/).filter((name) => STAGED.test(name))
}

// Cleanup's part for shared storage: the staged files it deleted, and those still there after.
export function stagedReport(staged: string[], left: string[]): { report: string; complete: boolean } {
  return deletionReport(
    staged.filter((name) => !left.includes(name)),
    left,
    { deleted: 'staged GPX deleted', failed: 'could not delete from shared storage:' },
  )
}
