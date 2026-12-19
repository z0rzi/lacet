import { ActivitySummary } from '../data/activities/types'
import { EntityListItem } from '../components/EntityListItem'
import { EntitySummary } from '../components/EntitySummary'
import type { MenuAnchor } from '../components/ActionsMenu'
import { formatDuration } from '../format/units'
import { activityShows } from '../fields/fields'
import { usePreferencesStore } from '../settings/preferencesStore'
import { sportInfo } from '../sport/sport'
import { formatActivityDate, formatActivitySummary } from './format'

// An activity's row: in the Activities list with its actions, or compact in a list over the map. In
// its trail's family the distance is the trail's, so the row gives the date and the duration, and
// the activity's description tells the outings apart. Who was there is one more line, in every list.
export function ActivityListItem({
  activity,
  onSelect,
  onOpenActions,
  variant,
  selected,
  inFamily = false,
}: {
  activity: ActivitySummary
  onSelect: (id: number) => void
  onOpenActions?: (activity: ActivitySummary, anchor: MenuAnchor) => void
  variant?: 'card' | 'compact'
  selected?: boolean
  inFamily?: boolean
}) {
  const switches = usePreferencesStore((s) => s.featureSwitches)
  const shows = activityShows(activity, switches)
  const date = formatActivityDate(activity.startedAt)
  const lines: [string, ...string[]] = inFamily
    ? [`${date} · ${formatDuration(activity.metrics.durationSeconds)}`]
    : [formatActivitySummary(activity.metrics), date]
  if (shows.namesLine !== null) lines.push(shows.namesLine)
  return (
    <EntityListItem
      variant={variant}
      selected={selected}
      icon={{ set: 'material', name: sportInfo(activity.sport).icon }}
      title={activity.name}
      summary={<EntitySummary badges={shows.badges} lines={lines} />}
      description={inFamily ? shows.description : null}
      onPress={() => onSelect(activity.id)}
      pressAccessibilityLabel={`Show ${activity.name} on map`}
      actions={
        onOpenActions && { accessibilityLabel: 'Activity actions', onOpen: (anchor) => onOpenActions(activity, anchor) }
      }
    />
  )
}
