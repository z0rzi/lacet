import { TrailSummary } from '../data/trails/types'
import { EntitySummary } from '../components/EntitySummary'
import { enumBadge } from '../fields/badge'
import { difficultyField } from './difficulty'
import { formatCompleted, formatTrailSummary } from './format'
import { useTrailShows } from './useTrailShows'

// A trail's difficulty badge, then what it shows of its family, leading its distance and gain on one
// line, as the Trails list and the recording card show them; under it, when given and not zero, how
// often it was completed.
export function TrailSummaryRow({ trail, completed = 0 }: { trail: TrailSummary; completed?: number }) {
  const familyBadges = useTrailShows(trail.id)
  return (
    <EntitySummary
      badges={[enumBadge(difficultyField, trail.difficulty), ...familyBadges]}
      lines={completed > 0 ? [formatTrailSummary(trail.metrics), formatCompleted(completed)] : [formatTrailSummary(trail.metrics)]}
    />
  )
}
