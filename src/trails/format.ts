import type { TrailMetrics } from '../data/trails/types'
import { formatDistance, formatDuration, formatElevation } from '../format/units'
import type { TrailAhead } from '../elevation'
import type { MetricTile } from '../components/MetricsGrid'

// How many activities a trail's family holds (D105).
export function formatCompleted(count: number): string {
  return `Completed ${count}×`
}

export function formatTrailSummary(metrics: TrailMetrics): string {
  const distance = formatDistance(metrics.distanceMeters)
  return metrics.elevationGainMeters === null
    ? `${distance} · no elevation data`
    : `${distance} · ${formatElevation(metrics.elevationGainMeters)} gain`
}

// A trail's metrics as the trail card and the trail form show them.
export function trailMetricTiles(metrics: TrailMetrics): MetricTile[] {
  return [
    { label: 'Distance', value: formatDistance(metrics.distanceMeters) },
    { label: 'Elevation gain', value: formatElevation(metrics.elevationGainMeters) },
    { label: 'Elevation loss', value: formatElevation(metrics.elevationLossMeters) },
  ]
}

export type AheadLineKind = 'end' | 'climb' | 'offTrail'

interface AheadLine {
  kind: AheadLineKind
  text: string
}

// null is no place on the trail: the recording is off it, or has matched no point yet.
export function formatTrailAhead(ahead: TrailAhead | null): AheadLine[] {
  if (!ahead) return [{ kind: 'offTrail', text: 'Not on the trail' }]
  return [
    { kind: 'end', text: formatEnd(ahead) },
    { kind: 'climb', text: formatClimb(ahead) },
  ]
}

// With no distance to read, there is no time to give either.
function formatEnd({ leftMeters, movingSeconds, rough }: TrailAhead): string {
  const distance = formatDistance(leftMeters)
  if (distance === formatDistance(0)) return 'At the trail end'
  return `Trail end in ${timeAndDistance(movingSeconds, rough, distance)}`
}

function formatClimb({ climb, rough }: TrailAhead): string {
  switch (climb.kind) {
    case 'next':
      return `Next climb in ${timeAndDistance(climb.movingSeconds, rough, formatDistance(climb.distanceMeters))} · ${formatElevation(climb.heightMeters)} to climb`
    case 'climbing': {
      const height = formatElevation(climb.heightMeters)
      return climb.movingSeconds === null
        ? `Climbing · ${height} to the top`
        : `Climbing · ${formatMovingTime(climb.movingSeconds, rough)} to the top (${height} up)`
    }
    case 'none':
      return 'No climb left'
  }
}

// The time to a place with its distance in brackets, or the distance alone with no time.
function timeAndDistance(movingSeconds: number | null, rough: boolean, distance: string): string {
  return movingSeconds === null ? distance : `${formatMovingTime(movingSeconds, rough)} (${distance})`
}

function formatMovingTime(seconds: number, rough: boolean): string {
  const time = formatDuration(Math.max(1, Math.round(seconds / 60)) * 60)
  return rough ? `~${time}` : time
}
