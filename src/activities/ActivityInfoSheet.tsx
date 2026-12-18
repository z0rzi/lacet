import { useState } from 'react'
import type { ActivityWithLinkedTrail } from './linkedTrail'
import { formatActivityDate } from './format'
import { CardSections } from '../card/CardSections'
import type { MenuAnchor } from '../components/ActionsMenu'
import { CardSummaryRow, CardTitleRow } from '../components/CardRows'
import type { RouteDisplay } from '../elevation'
import { enumBadge } from '../fields/badge'
import { activityShows } from '../fields/fields'
import { usePreferencesStore } from '../settings/preferencesStore'
import { sportField } from '../sport/sport'
import { ActivityActions } from './ActivityActions'

export function ActivityInfoSheet({
  activity,
  display,
  onViewLinkedTrail,
  onSelectActivity,
}: {
  activity: ActivityWithLinkedTrail
  display: RouteDisplay | null
  onViewLinkedTrail: (trailId: number) => void
  onSelectActivity: (id: number) => void
}) {
  const [menuAnchor, setMenuAnchor] = useState<MenuAnchor | null>(null)
  const switches = usePreferencesStore((s) => s.featureSwitches)
  const { badges } = activityShows(activity, switches)

  return (
    <>
      <CardTitleRow
        name={activity.name}
        actions={{ accessibilityLabel: 'Activity actions', onOpen: setMenuAnchor }}
      />
      <CardSummaryRow
        badges={[...badges, enumBadge(sportField, activity.sport)]}
        text={formatActivityDate(activity.startedAt)}
      />

      <CardSections
        card="activity"
        activity={activity}
        display={display}
        onSelectActivity={onSelectActivity}
        onViewLinkedTrail={onViewLinkedTrail}
      />

      <ActivityActions activity={activity} anchor={menuAnchor} onCloseMenu={() => setMenuAnchor(null)} />
    </>
  )
}
