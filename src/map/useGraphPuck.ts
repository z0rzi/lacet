import { useMemo, useState } from 'react'
import { advanceReplay, indexTrail, puckDistance, type RouteDisplay, type TrailReplay } from '../elevation'
import type { MapMode } from './mapMode'
import { useMapVisible } from './useMapVisible'
import type { LiveTrackPoint } from '../data/activities/types'

// Where the graph's puck sits, as a profile distance, or null for none. Only a recording has one:
// along a trail it is the recording's place on the trail, along no trail the live profile's end.
// The trail replay runs only while the Map is visible, a step per batch. While it is not, the place
// last found on the trail holds, since the card stays in sight as the Map is being covered or left,
// and is undefined with none looked for yet. It is stepped in render, so the visible card is never
// drawn on a place older than its points.
export function useGraphPuck(
  mode: MapMode,
  display: RouteDisplay | null,
  livePoints: LiveTrackPoint[],
): number | null | undefined {
  const visible = useMapVisible()
  const recording = mode === 'recording'
  const trailProfile = display?.kind === 'trail' ? display.profile : null
  const trail = useMemo(() => (trailProfile ? indexTrail(trailProfile) : null), [trailProfile])
  const [held, setHeld] = useState<{ points: LiveTrackPoint[]; replay: TrailReplay } | null>(null)
  if (recording && visible && trail && (held?.replay.trail !== trail || held.points !== livePoints)) {
    setHeld({ points: livePoints, replay: advanceReplay(held?.replay ?? null, livePoints, trail) })
  } else if (!recording && held) {
    setHeld(null)
  }

  if (!recording || !display) return null
  if (display.kind === 'live') return display.profile.totalDistance
  return held?.replay.trail === trail ? puckDistance(held.replay.progress) : undefined
}
