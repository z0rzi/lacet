import { activityMetricTiles } from '../activities/format'
import { MetricsGrid } from '../components/MetricsGrid'
import { trailMetricTiles } from '../trails/format'
import { useCroppedAccessibility } from './partShown'
import type { SectionProps } from './sectionProps'

// The figures stored with a trail or a saved activity, as tiles on the card's own surface. As the head
// of the collapsed card, its first row alone shows.
export function StatsSection(props: SectionProps) {
  const rowAccessibility = useCroppedAccessibility()
  switch (props.card) {
    case 'trail':
      return <MetricsGrid bare rowAccessibility={rowAccessibility} items={trailMetricTiles(props.trail.metrics)} />
    case 'activity':
      return <MetricsGrid bare rowAccessibility={rowAccessibility} items={activityMetricTiles(props.activity.metrics, 'card')} />
    case 'recording':
      return null
  }
}
