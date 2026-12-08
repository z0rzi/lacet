import type { OfflinePackInfo } from '../provider/types'
import { livePacks, packsForTrail } from './packId'
import { LiveProgress, TrailOfflineStatus } from './types'

export function offlineStatusForTrail(
  trailId: number,
  packs: OfflinePackInfo[],
  progress: Record<string, LiveProgress>,
): TrailOfflineStatus {
  const live = packsForTrail(livePacks(progress), trailId)
  const liveIds = new Set(live.map(({ pack }) => pack.id))
  const trailPacks = packsForTrail(packs, trailId)

  // Any failure outranks a download in progress. A live failure, or an at-rest pack that errored
  // or was left 'incomplete' (e.g. a download interrupted by an app kill) with no live tracking,
  // is surfaced as failed so it stays visible and resumable rather than looking un-downloaded.
  const stalled = trailPacks.filter(
    ({ pack }) => !liveIds.has(pack.id) && (pack.state === 'error' || pack.state === 'incomplete'),
  )
  if (live.some(({ pack }) => pack.failed) || stalled.length) return { kind: 'failed' }

  // The store keeps a finished pack at 100 % until the rest of its download settles, so averaging
  // every live pack makes the figure only rise.
  if (live.some(({ pack }) => pack.percentage < 100)) {
    const pct = Math.round(live.reduce((s, { pack }) => s + pack.percentage, 0) / live.length)
    return { kind: 'downloading', pct, styleIds: live.map(({ styleId }) => styleId) }
  }

  const downloading = trailPacks.filter(
    ({ pack }) => !liveIds.has(pack.id) && pack.state === 'downloading',
  )
  if (downloading.length) {
    const pct = Math.round(
      downloading.reduce((s, { pack }) => s + pack.percentage, 0) / downloading.length,
    )
    return { kind: 'downloading', pct, styleIds: downloading.map(({ styleId }) => styleId) }
  }

  const complete = trailPacks.filter(({ pack }) => pack.state === 'complete')
  if (complete.length) {
    return { kind: 'available', styleIds: complete.map(({ styleId }) => styleId) }
  }
  return { kind: 'none' }
}
