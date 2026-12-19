import type { Activity } from '../../../data/activities/types'
import type { GpxPoint, Trail } from '../../../data/trails/types'
import type { Sport } from '../../../sport/sport'
import { walk } from './walks'

// Tobler's flat speed (Tobler, 1993): 6 · e^(−0.175) km/h.
export const toblerFlatKmh = 6 * Math.exp(-0.175)

// A saved 3 km flat activity walked at `factor` times Tobler's time.
export const saved = (id: number, factor: number, sport: Sport = 'hike'): Activity => ({
  id,
  name: `Activity ${id}`,
  effort: 'moderate',
  rating: null,
  weather: null,
  sport,
  comments: null,
  people: [], tags: [],
  linkedTrailId: null,
  metrics: { distanceMeters: 3000, durationSeconds: 3600, elevationGainMeters: 0, elevationLossMeters: 0 },
  geometry: { segments: [walk([{ meters: 3000, factor }])] },
  startedAt: id,
  createdAt: id,
  endedAt: id + 1,
})

export const overviewRow = (activity: Activity) => ({ ...activity, overviewGeometry: null, start: null })

export const savedTrail = (id: number, segments: GpxPoint[][]): Trail => ({
  id,
  name: `Trail ${id}`,
  difficulty: 'medium',
  sport: 'hike',
  description: null,
  metrics: { distanceMeters: 3000, elevationGainMeters: null, elevationLossMeters: null },
  geometry: { segments, waypoints: [] },
  createdAt: id,
  updatedAt: id,
})
