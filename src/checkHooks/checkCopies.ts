import { Directory, File, Paths } from 'expo-file-system'
import { ownersData, SIDE_PREFIX_END, type DataSide, type SettingKeys } from '../data/side/sides'

// Every check copy is a folder of its own in the app's private storage, and the folder's name is what
// the copy is: unfinished, open (the mark that puts the app on it) since a time, or kept since the
// time it was thrown away, and by whom. A copy changes state by one rename, which the file system does
// whole or not at all, so an app that dies at any moment opens one whole side.
const UNFINISHED = 'unfinished'
const OPEN = /^open-(\d+)$/
const KEPT = /^kept-(\d+)(-owner)?$/

export type ThrownAwayBy = 'agent' | 'owner'

const root = () => new Directory(Paths.document, 'check-copies')

const folders = (): Directory[] => (root().exists ? root().list().filter((entry) => entry instanceof Directory) : [])

// A path, as the database engine takes it; expo-file-system gives a file:// URI.
const pathOf = ({ uri }: Directory) => decodeURIComponent(uri.replace(/^file:\/\//, '')).replace(/\/$/, '')

const keysUnder = (prefix: string): SettingKeys => ({
  settingKey: (name) => `${prefix}${name}`,
  settingName: (key) => (key.startsWith(prefix) ? key.slice(prefix.length) : null),
})

// One copy at most is open or being made, so its settings need no mark of which copy they belong to.
export const COPY_SETTING_KEYS = keysUnder(`check-copy${SIDE_PREFIX_END}`)

// The packs of offline maps downloaded on a copy, among neither side's settings: they outlive the copy.
export const COPY_PACK_KEYS = keysUnder(`check-copy-pack${SIDE_PREFIX_END}`)

// The side a copy in this folder makes.
export const checkCopyIn = (folder: string): DataSide => ({
  name: 'copy',
  databaseName: ownersData.databaseName,
  databaseDirectory: folder,
  ...COPY_SETTING_KEYS,
})

function openFolder(): { folder: Directory; since: number } | null {
  for (const folder of folders()) {
    const since = OPEN.exec(folder.name)?.[1]
    if (since !== undefined) return { folder, since: Number(since) }
  }
  return null
}

// The copy the next launch opens, and since when; null when it opens the owner's data.
export function openCopy(): { path: string; since: number } | null {
  const open = openFolder()
  return open && { path: pathOf(open.folder), since: open.since }
}

const OWNER_TOOK_BACK_AT = 'owner-took-back-at'

// When the owner took the phone back from the copy still open, null when they did not. It stays open for the
// time it takes to go back, or for as long as their recording holds the app there. Kept beside the copy, so
// the app may die meanwhile.
export function ownerTookBackAt(): number | null {
  const open = openFolder()
  if (!open) return null
  const file = new File(open.folder, OWNER_TOOK_BACK_AT)
  return file.exists ? Number(file.textSync()) : null
}

// The owner takes the phone back from the open copy, if there is one; the first time counts.
export function markOwnerTookBack(at: number): void {
  const open = openFolder()
  if (open && ownerTookBackAt() === null) open.folder.createFile(OWNER_TOOK_BACK_AT, 'text/plain').write(String(at))
}

interface Kept {
  folder: Directory
  thrownAwayAt: number
  byOwner: boolean
}

// The copies thrown away, the last one first.
const keptFolders = (): Kept[] =>
  folders()
    .flatMap((folder) => {
      const read = KEPT.exec(folder.name)
      return read ? [{ folder, thrownAwayAt: Number(read[1]), byOwner: read[2] !== undefined }] : []
    })
    .sort((a, b) => b.thrownAwayAt - a.thrownAwayAt)

// The copies thrown away, the last one first, each with its folder's path.
export const keptCopies = (): { path: string; thrownAwayAt: number }[] =>
  keptFolders().map(({ folder, thrownAwayAt }) => ({ path: pathOf(folder), thrownAwayAt }))

export function deleteKeptCopy(at: number): void {
  for (const { folder } of keptFolders().filter(({ thrownAwayAt }) => thrownAwayAt === at)) folder.delete()
}

// When the app last went back to the owner's data, and when it last did at the owner's hand; null
// with no kept copy to tell it.
export function lastReturns(): { any: number | null; byOwner: number | null } {
  const kept = keptFolders()
  return { any: kept[0]?.thrownAwayAt ?? null, byOwner: kept.find(({ byOwner }) => byOwner)?.thrownAwayAt ?? null }
}

export function deleteUnfinishedCopy(): void {
  const unfinished = new Directory(root(), UNFINISHED)
  if (unfinished.exists) unfinished.delete()
}

// An empty folder for a new copy, in place of one left unfinished; answers its path.
export function startCopy(): string {
  deleteUnfinishedCopy()
  const unfinished = new Directory(root(), UNFINISHED)
  unfinished.create({ intermediates: true })
  return pathOf(unfinished)
}

// The unfinished copy is whole: the next launch opens it.
export function markCopyOpen(at: number): void {
  new Directory(root(), UNFINISHED).rename(`open-${at}`)
}

const keptName = (at: number, by: ThrownAwayBy) => (by === 'owner' ? `kept-${at}-owner` : `kept-${at}`)

// The open copy is thrown away: the next launch opens the owner's data, and the copy is kept.
export function throwCopyAway(at: number, by: ThrownAwayBy): void {
  const open = openFolder()
  if (!open) throw new Error('no check copy is open')
  open.folder.rename(keptName(at, by))
}

// The owner takes the phone back from a copy an agent has just thrown away: it counts as thrown away by
// them, now.
export function markThrownAwayByOwner(at: number): void {
  keptFolders()[0]?.folder.rename(keptName(at, 'owner'))
}
