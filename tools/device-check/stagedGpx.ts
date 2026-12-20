import { gpxFileName } from './routeSpec'

// The phone's shared Download folder, the system file picker's Downloads: a file pushed there is
// listed at once. Only the staged files `release` deletes are the toolkit's; the rest is the owner's.
export const SHARED_DOWNLOAD = '/sdcard/Download'

// The prefix of every staged file, and of nothing else in that folder: `release` finds them by it.
const STAGED_PREFIX = 'DEVCHECK-'
const STAGED = new RegExp(`^${STAGED_PREFIX}[A-Za-z0-9-]+\\.gpx$`)

// Where the GPX of a trail of this name is staged for the picker.
export const stagedPath = (name: string) => `${SHARED_DOWNLOAD}/${STAGED_PREFIX}${gpxFileName(name)}`

// The staged files among an `ls -1` of the Download folder, by name.
export function stagedFiles(listing: string): string[] {
  return listing.split(/\r?\n/).filter((name) => STAGED.test(name))
}

// What a cleaning step printed, and whether it left nothing behind.
export interface Cleaned {
  report: string
  complete: boolean
}

// Release's part for shared storage: how many staged files it deleted and which, then, indented under their
// heading, those still there after.
export function stagedReport(staged: string[], left: string[]): Cleaned {
  const deleted = staged.filter((name) => !left.includes(name))
  const lines = [
    `staged GPX deleted ${deleted.length}${deleted.length > 0 ? `: ${deleted.join(', ')}` : ''}`,
    ...(left.length > 0 ? ['could not delete from shared storage:', ...left.map((name) => `  ${name}`)] : []),
  ]
  return { report: lines.join('\n'), complete: left.length === 0 }
}
