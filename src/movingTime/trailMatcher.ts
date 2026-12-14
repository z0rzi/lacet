import { advanceReplay, indexTrail, smoothProfile, TRAIL_SMOOTHING_METERS, type ElevationProfile, type TrailReplay } from '../elevation'
import type { TrackPoint } from '../data/activities/types'

// The trail's altitude at each point of an outing, null at one off the trail.
export type TrailEles = readonly (number | null)[]

// Matches outings to one trail. The last one matched is remembered: given it again with points
// appended, the same objects before them, only the new ones are matched.
export function trailMatcher(profile: ElevationProfile): (points: readonly TrackPoint[]) => TrailEles {
  const trail = indexTrail(smoothProfile(profile, TRAIL_SMOOTHING_METERS))
  let replay: TrailReplay | null = null
  return (points) => {
    replay = advanceReplay(replay, points, trail)
    return replay.eles
  }
}
