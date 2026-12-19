import { metricsFirstRowHeight } from '../components/metricsGeometry'
import { FEATURES, featureIsOn, type Feature, type FeatureCode, type FeatureSwitches } from '../features'
import type { Sport } from '../sport/sport'
import type { SectionDeclaration } from './section'
import type { Card, CardSubject } from './sectionProps'

// The sections of no feature: no switch removes them.
const CARD_SECTIONS = [
  { code: 'stats', needs: 'metrics', headHeight: metricsFirstRowHeight },
  { code: 'linked-activities', needs: 'family', headHeight: null },
] as const satisfies readonly SectionDeclaration[]

export type SectionCode = (typeof CARD_SECTIONS)[number]['code'] | Feature['sections'][number]['code']

interface Section extends SectionDeclaration {
  code: SectionCode
  // The feature whose switch removes it, or none.
  feature: FeatureCode | null
}

const SECTIONS: readonly Section[] = [
  ...CARD_SECTIONS.map((section) => ({ ...section, feature: null })),
  ...FEATURES.flatMap(({ code: feature, sections }): Section[] => sections.map((section) => ({ ...section, feature }))),
]

const BY_CODE = new Map<SectionCode, Section>(SECTIONS.map((section) => [section.code, section]))

interface CardLayout {
  head: SectionCode
  // The others, in order under the card's title.
  sections: readonly SectionCode[]
}

const LAYOUTS: Record<Card, CardLayout> = {
  trail: { head: 'elevation-graph', sections: ['stats', 'description', 'linked-activities'] },
  recording: { head: 'elevation-graph', sections: ['ahead', 'description'] },
  activity: { head: 'elevation-graph', sections: ['stats', 'description', 'people', 'tags', 'linked-activities'] },
}

// How a sport's card is laid out. Every sport has the same.
export function cardLayout(_sport: Sport, card: Card): CardLayout {
  return LAYOUTS[card]
}

export interface ShownSections {
  // The section the collapsed card shows, at its fixed height: none when none shown can be it.
  head: { section: SectionCode; height: number } | null
  // The others, in order under the card's title.
  sections: readonly SectionCode[]
}

// The sections a card shows of its layout: those whose feature is on and whose need its subject meets,
// the ones only empty among them. The head is the layout's, or the first of the others that can be one.
export function sectionsToShow(
  layout: CardLayout,
  facts: CardSubject['facts'],
  switches: FeatureSwitches,
  fontScale: number,
): ShownSections {
  const shown = [layout.head, ...layout.sections].filter((code) => {
    const { feature, needs } = BY_CODE.get(code)!
    return (feature === null || featureIsOn(feature, switches)) && (needs === null || facts.includes(needs))
  })
  for (const section of shown) {
    const { headHeight } = BY_CODE.get(section)!
    if (headHeight !== null) {
      return { head: { section, height: headHeight(fontScale) }, sections: shown.filter((code) => code !== section) }
    }
  }
  return { head: null, sections: shown }
}
