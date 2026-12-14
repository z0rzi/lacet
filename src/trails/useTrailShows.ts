import type { Badge } from '../fields/badge'
import { trailShows } from '../fields/fields'
import { usePreferencesStore } from '../settings/preferencesStore'
import { useFamily } from '../activities/useFamily'

// The badges a trail shows of its family's field values, with the switches on now.
export function useTrailShows(trailId: number): Badge[] {
  const family = useFamily(trailId)
  const switches = usePreferencesStore((s) => s.featureSwitches)
  return trailShows(family, switches)
}
