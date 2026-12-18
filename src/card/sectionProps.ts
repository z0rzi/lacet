import type { ComponentType } from 'react'
import type { ActivityWithLinkedTrail } from '../activities/linkedTrail'
import type { Trail } from '../data/trails/types'
import type { RouteDisplay } from '../elevation'
import type { Sport } from '../sport/sport'
import type { SubjectFact } from './section'

// What a section's component is given: the card's subject, the elevation view of the route it shows
// (none without elevations) and what the card can do, by the card it is on. For a subject it
// has nothing of, it draws its own empty state, which may be nothing.
export type SectionProps =
  | {
      card: 'trail'
      trail: Trail
      display: RouteDisplay | null
      onSelectActivity: (id: number) => void
    }
  | {
      card: 'recording'
      sport: Sport
      trail: Trail | null
      display: RouteDisplay | null
      // The walk's place on the display's profile, as a distance: along the trail, null being off it and
      // undefined not known yet, or the end of a track recorded along none.
      puck: number | null | undefined
    }
  | {
      card: 'activity'
      activity: ActivityWithLinkedTrail
      display: RouteDisplay | null
      onSelectActivity: (id: number) => void
      onViewLinkedTrail: (trailId: number) => void
    }

export type SectionComponent = ComponentType<SectionProps>

export type Card = SectionProps['card']

// What choosing and drawing a card's sections reads of its subject, whatever the card.
export interface CardSubject {
  card: Card
  // Tells one subject of the card from another.
  id: number | null
  sport: Sport
  facts: readonly SubjectFact[]
}

export function cardSubject(props: SectionProps): CardSubject {
  const elevation: SubjectFact[] = props.display ? ['elevation'] : []
  switch (props.card) {
    case 'trail':
      return {
        card: props.card,
        id: props.trail.id,
        sport: props.trail.sport,
        facts: ['metrics', 'family', ...elevation],
      }
    case 'recording':
      return {
        card: props.card,
        id: props.trail?.id ?? null,
        sport: props.sport,
        facts: !props.trail ? ['elevation'] : props.display ? ['elevation', 'trail-ahead'] : [],
      }
    case 'activity':
      return {
        card: props.card,
        id: props.activity.id,
        sport: props.activity.sport,
        facts: ['metrics', 'saved-activity', ...(props.activity.linkedTrail ? ['family' as const] : []), ...elevation],
      }
  }
}
