import type { ReactNode } from 'react'
import { ActivityInfoSheet } from '../activities/ActivityInfoSheet'
import type { ActivityWithLinkedTrail } from '../activities/linkedTrail'
import { CardSection } from '../card/CardSection'
import type { SectionProps } from '../card/sectionProps'
import { useCardSections } from '../card/useCardSections'
import type { Trail } from '../data/trails/types'
import type { RouteDisplay } from '../elevation'
import { RecordingInfoSheet } from '../recording/RecordingInfoSheet'
import type { Sport } from '../sport/sport'
import { TrailInfoSheet } from '../trails/TrailInfoSheet'
import type { MapMode } from './mapMode'
import { SHEET_NAV_ROW_HEIGHT } from './SheetNavRow'
import { sheetRest, type SheetRest } from './sheetRest'

// The Map's card for what the Map shows: its resting position, which the map's controls and the camera
// read too, its head and its details. Neither head nor details with nothing to show, or before it is
// read.
export function useMapCard({
  mode,
  trail,
  activity,
  recordingSport,
  display,
  puck,
  systemInset,
  onSelectActivity,
  onViewLinkedTrail,
  onRemoveTrail,
}: {
  mode: MapMode
  trail: Trail | null
  activity: ActivityWithLinkedTrail | null
  recordingSport: Sport | null
  display: RouteDisplay | null
  puck: number | null | undefined
  // The system's bottom inset (gesture or button bar).
  systemInset: number
  onSelectActivity: (id: number) => void
  onViewLinkedTrail: (trailId: number) => void
  // Ends the trail a recording follows.
  onRemoveTrail: () => void
}): { rest: SheetRest; head: ReactNode; details: ReactNode } {
  const content: SectionProps | null =
    mode === 'trail' && trail
      ? { card: 'trail', trail, display, onSelectActivity }
      : mode === 'activity' && activity
        ? { card: 'activity', activity, display, onSelectActivity, onViewLinkedTrail }
        : mode === 'recording' && recordingSport
          ? { card: 'recording', sport: recordingSport, trail, display, puck }
          : null
  const { head } = useCardSections(content)
  return {
    rest: sheetRest({
      mode,
      headHeight: head && head.height,
      navRowHeight: SHEET_NAV_ROW_HEIGHT,
      systemInset,
    }),
    head: content && head && <CardSection section={head.section} {...content} />,
    details:
      content?.card === 'trail' ? (
        <TrailInfoSheet {...content} />
      ) : content?.card === 'activity' ? (
        <ActivityInfoSheet {...content} />
      ) : content?.card === 'recording' ? (
        <RecordingInfoSheet {...content} onRemoveTrail={onRemoveTrail} />
      ) : null,
  }
}
