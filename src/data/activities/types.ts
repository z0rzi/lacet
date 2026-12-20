import type { FieldValues } from '../../fields/storedFields'
import type { Sport } from '../../sport/sport'
import { OverviewFields } from '../geo/overview'

export interface TrackPoint { lat: number; lng: number; ele: number | null; t: number }
export interface LiveTrackPoint extends TrackPoint { segment: number }
export interface ActivityGeometry { segments: TrackPoint[][] }

export interface ActivityMetrics {
  distanceMeters: number
  durationSeconds: number
  elevationGainMeters: number | null
  elevationLossMeters: number | null
}

// What the save form gives.
export interface ActivityFormFields extends FieldValues {
  name: string
  sport: Sport
}

export interface NewActivityInput extends ActivityFormFields {
  linkedTrailId: number | null
  geometry: ActivityGeometry
  metrics: ActivityMetrics
  startedAt: number
  endedAt: number
}

export interface ActivitySummary extends FieldValues {
  id: number
  name: string
  sport: Sport
  metrics: ActivityMetrics
  linkedTrailId: number | null
  startedAt: number
  createdAt: number
}

export interface Activity extends ActivitySummary {
  geometry: ActivityGeometry
  endedAt: number
}

export interface RecordingSession {
  id: number
  startedAt: number
  linkedTrailId: number | null
  pausedAt: number | null
  pausedMs: number
  currentSegment: number
  // When the current segment began; a fix taken earlier does not belong to it.
  segmentStartedAt: number
  sport: Sport
  // The names of the companions on the outing, one per key, in the order picked.
  company: readonly string[]
}

// A summary with what the map's overview draws.
export interface ActivityOverviewRow extends ActivitySummary, OverviewFields {}
