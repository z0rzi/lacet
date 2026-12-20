import { nextFrame } from '../async/nextFrame'
import { activitiesRepository, type Activity } from '../data/activities'
import { nameKey } from '../data/namedLinks/nameKey'
import { trailsRepository } from '../data/trails'
import { buildElevationProfile } from '../elevation'
import type { Sport } from '../sport/sport'
import { measureOuting, type OutingMeasure } from './outingMeasure'
import { outingIds } from './personalCurve'
import { trailMatcher, type TrailEles } from './trailMatcher'

// Whose curve is learned: the walker's, or a companion's, by the key of their name.
export const WALKER = null
export type CurveOwner = string | typeof WALKER

export interface SavedOuting {
  measure: OutingMeasure
  companionCount: number
}

// Gives the outings of a sport its owner's curve is learned from: all of them for the walker, those they
// were on for a companion. The list is read at once. Each outing is read and measured once, whichever
// curves it serves, with a frame between two: the curves are to be asked for one after the other. An
// overtaken read stops there, and what it returns is to be dropped.
export function savedOutingsReader(
  sport: Sport,
): (owner: CurveOwner, isOvertaken: () => boolean) => Promise<SavedOuting[]> {
  const readSummaries = async () => activitiesRepository.listOverviewRows()
  const summaries = readSummaries()
  // Each curve's read meets the failure when its turn comes, which may be long after it.
  summaries.catch(() => {})
  const trailElesOf = trailElesReader()
  const readOuting = async (id: number): Promise<SavedOuting | null> => {
    const activity = await activitiesRepository.getActivity(id)
    if (!activity) return null
    const measure = measureOuting(activity.geometry.segments, await trailElesOf(activity))
    return { measure, companionCount: activity.people.length }
  }
  const read = new Map<number, Promise<SavedOuting | null>>()

  return async (owner, isOvertaken) => {
    const all = await summaries
    const candidates = owner === WALKER
      ? all
      : all.filter(({ people }) => people.some((name) => nameKey(name) === owner))
    const outings: SavedOuting[] = []
    for (const id of outingIds(candidates, sport, Date.now())) {
      if (!read.has(id) && read.size > 0) await nextFrame()
      if (isOvertaken()) break
      const reading = read.get(id) ?? readOuting(id)
      read.set(id, reading)
      const outing = await reading
      if (outing) outings.push(outing)
    }
    return outings
  }
}

// Gives the altitudes of an outing's linked trail along its points, none without a trail or where the
// trail has no profile. Each trail is read once.
function trailElesReader(): (activity: Activity) => Promise<TrailEles> {
  const matchers = new Map<number, ReturnType<typeof trailMatcher> | null>()
  return async ({ linkedTrailId, geometry }) => {
    if (linkedTrailId === null) return []
    let matcher = matchers.get(linkedTrailId)
    if (matcher === undefined) {
      const trail = await trailsRepository.getTrail(linkedTrailId)
      const profile = trail && buildElevationProfile(trail.geometry.segments)
      matcher = profile && trailMatcher(profile)
      matchers.set(linkedTrailId, matcher)
    }
    return matcher ? matcher(geometry.segments.flat()) : []
  }
}
