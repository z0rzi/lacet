import { useWindowDimensions } from 'react-native'
import { usePreferencesStore } from '../settings/preferencesStore'
import { cardSubject, type SectionProps } from './sectionProps'
import { cardLayout, sectionsToShow, type ShownSections } from './sections'

const NO_SECTIONS: ShownSections = { head: null, sections: [] }

// The head and the other sections the card of a subject shows, none with no subject.
export function useCardSections(props: SectionProps | null): ShownSections {
  const switches = usePreferencesStore((s) => s.featureSwitches)
  const { fontScale } = useWindowDimensions()
  if (!props) return NO_SECTIONS
  const { sport, card, facts } = cardSubject(props)
  return sectionsToShow(cardLayout(sport, card), facts, switches, fontScale)
}
