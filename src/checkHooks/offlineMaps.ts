import { Directory, File } from 'expo-file-system'
import { createSerialQueue } from '../async/serialQueue'
import { openedSide } from '../data/side/openedSide'
import { settingsOf } from '../data/settings/settingsStorage'
import { errorClass, logEvent } from '../log'
import type { MapProvider } from '../map/provider/types'
import { COPY_PACK_KEYS, openCopy } from './checkCopies'
import { fileUri } from './fileUri'

// The map provider keeps the offline maps in one store, outside the two sides of the data. So the
// owner's packs are listed in the copy's folder as the copy is made, and each pack downloaded on a
// copy is written down here before its download starts, by its id, with the time of the copy it was
// downloaded on. Once that copy is no longer the open one, the pack is a leftover: hidden, and removed.
const copyPacks = settingsOf(COPY_PACK_KEYS)

const isLeftover = (copySince: string | null) => copySince !== null && copySince !== String(openCopy()?.since)

const leftoverIds = async () => (await copyPacks.entries()).filter(([, copySince]) => isLeftover(copySince)).map(([id]) => id)

const OWNERS_PACKS = 'owners-packs.json'

// Into the folder of a copy being made, so the list is there once the copy is open.
export function writeOwnersPacks(folder: string, ids: string[]): void {
  new Directory(fileUri(folder)).createFile(OWNERS_PACKS, 'application/json').write(JSON.stringify(ids))
}

const readOwnersPacks = (folder: string) => JSON.parse(new File(fileUri(`${folder}/${OWNERS_PACKS}`)).textSync()) as string[]

const OWNERS_PACK = "this offline map is the owner's: a check copy never changes it"

// Set with the provider the app runs on, which holds the store to remove from.
let removeLeftovers = async (): Promise<void> => {}

// The map provider with the owner's offline maps out of a check copy's reach. On a copy, a pack not
// written down as downloaded on one is the owner's.
export function keepingOwnersMaps(provider: MapProvider): MapProvider {
  const { offline } = provider
  // This runtime's copy, which stays its own between a change of side and the restart.
  const copy = openedSide.name === 'copy' ? openCopy() : null
  // One call at a time: a listing fails when a pack it reads is removed meanwhile, and a removal
  // never meets the download of the same pack.
  const inTurn = createSerialQueue()

  const isListed = async (id: string) => (await offline.listPacks()).some((pack) => pack.id === id)

  // Nothing to do for a pack no longer written down: the owner may have downloaded it since.
  const removeIfLeftover = async (id: string) => {
    if (!isLeftover(await copyPacks.getItem(id))) return
    await offline.deletePack(id)
    if (await isListed(id)) throw new Error('the offline map is still on the phone')
    await copyPacks.removeItem(id)
  }

  // Each removal apart: one that fails leaves the rest to go, and stays written down for the next launch.
  removeLeftovers = async () => {
    const removals = await Promise.allSettled((await leftoverIds()).map((id) => inTurn(() => removeIfLeftover(id))))
    const failed = removals.filter((removal) => removal.status === 'rejected')
    if (failed.length > 0) logNotRemoved(failed[0].reason, failed.length)
  }

  return {
    ...provider,
    offline: {
      ...offline,
      downloadPack: (descriptor) =>
        inTurn(async () => {
          const { id } = descriptor
          if (openCopy()?.since !== copy?.since) throw new Error('the app changes sides: download once it has restarted')
          await removeIfLeftover(id)
          if (copy && (await copyPacks.getItem(id)) === null) {
            if (readOwnersPacks(copy.path).includes(id) || (await isListed(id))) throw new Error(OWNERS_PACK)
            await copyPacks.setItem(id, String(copy.since))
          }
          await offline.downloadPack(descriptor)
        }),
      resumePack: (id) =>
        inTurn(async () => {
          if (copy && (await copyPacks.getItem(id)) === null) throw new Error(OWNERS_PACK)
          await offline.resumePack(id)
        }),
      // A pack deleted on the copy stays written down, so the way back confirms it is gone.
      deletePack: (id) =>
        inTurn(async () => {
          const copySince = await copyPacks.getItem(id)
          if (isLeftover(copySince)) return removeIfLeftover(id)
          if (copy && copySince === null) return
          await offline.deletePack(id)
        }),
      listPacks: () =>
        inTurn(async () => {
          const leftovers = new Set(await leftoverIds())
          return (await offline.listPacks()).filter(({ id }) => !leftovers.has(id))
        }),
    },
  }
}

// Removes what the copies thrown away left. Never rejects: what stays is tried again at the next launch.
export async function removeLeftoverMaps(): Promise<void> {
  try {
    await removeLeftovers()
  } catch (error) {
    logNotRemoved(error)
  }
}

const logNotRemoved = (error: unknown, packs?: number) =>
  logEvent('warn', 'hooks', 'offline maps of a check copy not removed', { packs, errorClass: errorClass(error) })
