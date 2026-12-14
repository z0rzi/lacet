import { useMemo } from 'react'
import { useActivitiesStore } from '../store/activitiesStore'
import { familiesByTrail } from '../data/activities/family'
import type { ActivityOverviewRow } from '../data/activities/types'

type Activities = readonly ActivityOverviewRow[]

// The families of one list of the store's activities, grouped once however many trails read them,
// as the Trails list's rows each do.
const families = new WeakMap<Activities, Map<number, ActivityOverviewRow[]>>()

function familiesOf(activities: Activities): Map<number, ActivityOverviewRow[]> {
  let grouped = families.get(activities)
  if (!grouped) {
    grouped = familiesByTrail(activities)
    families.set(activities, grouped)
  }
  return grouped
}

// A trail's family activities from the activities store, most recent first; none while it has none.
export function useFamily(trailId: number): Activities {
  const activities = useActivitiesStore((s) => s.activities)
  return useMemo(() => familiesOf(activities).get(trailId) ?? [], [activities, trailId])
}
