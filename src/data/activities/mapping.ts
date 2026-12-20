import { readFieldValues, writeFieldValues, type FieldColumns, type LinksValues } from '../../fields/storedFields'
import { readSport } from '../../sport/sport'
import { metricsForSegments } from '../geo/metrics'
import { OverviewColumns, overviewColumns, overviewFromColumns, simplifyToOverview } from '../geo/overview'
import { movingDurationMs } from './duration'
import {
  Activity, ActivityFormFields, ActivityGeometry, ActivityMetrics, ActivityOverviewRow, ActivitySummary,
  LiveTrackPoint, NewActivityInput, RecordingSession, TrackPoint,
} from './types'

export interface ActivityRow extends OverviewColumns, FieldColumns {
  id: number
  name: string
  sport: string
  linkedTrailId: number | null
  geometry: string
  distanceMeters: number
  durationSeconds: number
  elevationGainMeters: number | null
  elevationLossMeters: number | null
  startedAt: number
  endedAt: number
  createdAt: number
}

type ActivitySummaryRow = Omit<ActivityRow, 'geometry' | 'endedAt'>

export type ActivityInsertValues = Omit<ActivityRow, 'id'>

export interface RecordingSessionRow {
  id: number
  startedAt: number
  linkedTrailId: number | null
  pausedAt: number | null
  pausedMs: number
  currentSegment: number
  segmentStartedAt: number
  sport: string
  company: string
}

export interface RecordingPointRow {
  id: number
  sessionId: number
  lat: number
  lng: number
  ele: number | null
  t: number
  segment: number
}

export type RecordingPointInsertValues = Omit<RecordingPointRow, 'id'>

export function serializeActivityGeometry(geometry: ActivityGeometry): string {
  return JSON.stringify(geometry)
}

export function deserializeActivityGeometry(json: string): ActivityGeometry {
  const parsed = JSON.parse(json) as { segments?: TrackPoint[][]; points?: TrackPoint[] }
  if (parsed.segments) return { segments: parsed.segments }
  if (parsed.points) return { segments: parsed.points.length ? [parsed.points] : [] }
  return { segments: [] }
}

export function rowToLivePoint(row: RecordingPointRow): LiveTrackPoint {
  return { lat: row.lat, lng: row.lng, ele: row.ele, t: row.t, segment: row.segment }
}

export function groupPointsBySegment(points: LiveTrackPoint[]): TrackPoint[][] {
  const bySegment = new Map<number, TrackPoint[]>()
  for (const point of points) {
    const list = bySegment.get(point.segment) ?? []
    list.push({ lat: point.lat, lng: point.lng, ele: point.ele, t: point.t })
    bySegment.set(point.segment, list)
  }
  return [...bySegment.keys()].sort((a, b) => a - b).map((k) => bySegment.get(k)!)
}

export function lastTrackPoint(segments: TrackPoint[][]): TrackPoint | null {
  for (let i = segments.length - 1; i >= 0; i--) {
    const seg = segments[i]
    if (seg.length > 0) return seg[seg.length - 1]
  }
  return null
}

export function serializeCompany(company: readonly string[]): string {
  return JSON.stringify(company)
}

// A stored company that does not read as names is an empty one, so that the recording still opens.
function deserializeCompany(json: string): readonly string[] {
  try {
    const parsed: unknown = JSON.parse(json)
    return Array.isArray(parsed) && parsed.every((name) => typeof name === 'string') ? parsed : []
  } catch {
    return []
  }
}

export function rowToSession(row: RecordingSessionRow): RecordingSession {
  return {
    id: row.id,
    startedAt: row.startedAt,
    linkedTrailId: row.linkedTrailId,
    pausedAt: row.pausedAt,
    pausedMs: row.pausedMs,
    currentSegment: row.currentSegment,
    segmentStartedAt: row.segmentStartedAt,
    sport: readSport(row.sport),
    company: deserializeCompany(row.company),
  }
}

// A row with the names its links fields hold, which the data layer reads apart.
export function rowToSummary(row: ActivitySummaryRow, links: LinksValues): ActivitySummary {
  return {
    id: row.id,
    name: row.name,
    sport: readSport(row.sport),
    ...readFieldValues(row, links),
    metrics: {
      distanceMeters: row.distanceMeters,
      durationSeconds: row.durationSeconds,
      elevationGainMeters: row.elevationGainMeters,
      elevationLossMeters: row.elevationLossMeters,
    },
    linkedTrailId: row.linkedTrailId,
    startedAt: row.startedAt,
    createdAt: row.createdAt,
  }
}

export function rowToOverviewRow(row: ActivitySummaryRow, links: LinksValues): ActivityOverviewRow {
  return { ...rowToSummary(row, links), ...overviewFromColumns(row) }
}

export function rowToActivity(row: ActivityRow, links: LinksValues): Activity {
  return {
    ...rowToSummary(row, links),
    geometry: deserializeActivityGeometry(row.geometry),
    endedAt: row.endedAt,
  }
}

export function activityMetricsFromSegments(
  segments: TrackPoint[][],
  startedAt: number,
  endedAt: number,
  pausedMs: number,
): ActivityMetrics {
  const m = metricsForSegments(segments)
  return {
    distanceMeters: m.distanceMeters,
    durationSeconds: Math.round(movingDurationMs(startedAt, endedAt, pausedMs) / 1000),
    elevationGainMeters: m.elevationGainMeters,
    elevationLossMeters: m.elevationLossMeters,
  }
}

export function buildNewActivityInput(
  session: RecordingSession,
  segments: TrackPoint[][],
  form: ActivityFormFields,
): NewActivityInput {
  const endedAt = session.pausedAt ?? lastTrackPoint(segments)?.t ?? session.startedAt
  return {
    ...form,
    linkedTrailId: session.linkedTrailId,
    geometry: { segments },
    metrics: activityMetricsFromSegments(segments, session.startedAt, endedAt, session.pausedMs),
    startedAt: session.startedAt,
    endedAt,
  }
}

export function inputToActivityValues(input: NewActivityInput, now: number): ActivityInsertValues {
  return {
    name: input.name,
    sport: input.sport,
    ...writeFieldValues(input),
    linkedTrailId: input.linkedTrailId,
    geometry: serializeActivityGeometry(input.geometry),
    ...overviewColumns(simplifyToOverview(input.geometry.segments)),
    distanceMeters: input.metrics.distanceMeters,
    durationSeconds: input.metrics.durationSeconds,
    elevationGainMeters: input.metrics.elevationGainMeters,
    elevationLossMeters: input.metrics.elevationLossMeters,
    startedAt: input.startedAt,
    endedAt: input.endedAt,
    createdAt: now,
  }
}

export function pointsToInsertValues(
  sessionId: number,
  segment: number,
  points: TrackPoint[],
): RecordingPointInsertValues[] {
  return points.map((p) => ({ sessionId, segment, lat: p.lat, lng: p.lng, ele: p.ele, t: p.t }))
}
