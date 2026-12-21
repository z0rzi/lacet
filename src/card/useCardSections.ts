import { useWindowDimensions } from 'react-native'
import { usePreferencesStore } from '../settings/preferencesStore'
import { cardSubject, type SectionProps } from './sectionProps'
import { cardLayout, hiddenToList, sectionsToShow, type SectionCode, type ShownSections } from './sections'

interface ListedSections extends ShownSections {
  // Those the walker hid that it would show.
  hidden: readonly SectionCode[]
}

const NO_SECTIONS: ListedSections = { head: null, sections: [], hidden: [] }

// The head and the other sections the card of a subject shows, and the hidden ones, none with no subject.
export function useCardSections(props: SectionProps | null): ListedSections {
  const switches = usePreferencesStore((s) => s.featureSwitches)
  const arranged = usePreferencesStore((s) => s.cardLayouts)
  const { fontScale } = useWindowDimensions()
  if (!props) return NO_SECTIONS
  const { sport, card, facts } = cardSubject(props)
  const layout = cardLayout(sport, card, arranged)
  return { ...sectionsToShow(layout, facts, switches, fontScale), hidden: hiddenToList(layout, facts, switches) }
}
