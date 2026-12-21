import { metricsFirstRowHeight } from '../components/metricsGeometry'
import { FEATURES, featureIsOn, type Feature, type FeatureCode, type FeatureSwitches } from '../features'
import type { Sport } from '../sport/sport'
import type { SectionDeclaration } from './section'
import type { Card, CardSubject } from './sectionProps'

// The sections of no feature: no switch removes them.
const CARD_SECTIONS = [
  { code: 'stats', name: 'Stats', needs: 'metrics', headHeight: metricsFirstRowHeight },
  { code: 'linked-activities', name: 'Linked activities', needs: 'family', headHeight: null },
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

export const canBeHead = (section: SectionCode): boolean => BY_CODE.get(section)!.headHeight !== null

export const sectionName = (section: SectionCode): string => BY_CODE.get(section)!.name

export const sectionFeature = (section: SectionCode): FeatureCode | null => BY_CODE.get(section)!.feature

// How a card is arranged. It names every section the card can hold, each once, whatever the features
// turned off and the subject shown, so that one left out has its place to come back to.
export interface CardLayout {
  head: SectionCode
  // The others, in order under the card's title.
  sections: readonly SectionCode[]
  // Those the walker keeps off the card, in the order they were hidden.
  hidden: readonly SectionCode[]
}

const codesOf = ({ head, sections, hidden }: CardLayout) => [[head], sections, hidden].map((codes) => codes.join()).join('|')

export const sameLayout = (a: CardLayout, b: CardLayout): boolean => codesOf(a) === codesOf(b)

const LAYOUTS: Record<Card, CardLayout> = {
  trail: { head: 'elevation-graph', sections: ['stats', 'description', 'linked-activities'], hidden: [] },
  recording: { head: 'elevation-graph', sections: ['ahead', 'description'], hidden: [] },
  activity: { head: 'elevation-graph', sections: ['stats', 'description', 'people', 'tags', 'linked-activities'], hidden: [] },
}

export const CARDS = Object.keys(LAYOUTS) as readonly Card[]

// How a card is laid out until the walker arranges it, the same for every sport.
export const defaultLayout = (card: Card): CardLayout => LAYOUTS[card]

// The layouts the walker arranged, by sport and card; one absent from it is on its defaults.
export type CardLayouts = Partial<Record<Sport, Partial<Record<Card, CardLayout>>>>

export const isArranged = (sport: Sport, card: Card, arranged: CardLayouts): boolean => arranged[sport]?.[card] !== undefined

export function cardLayout(sport: Sport, card: Card, arranged: CardLayouts): CardLayout {
  return arranged[sport]?.[card] ?? defaultLayout(card)
}

export interface ShownSections {
  // The section the collapsed card shows, at its fixed height: none when none shown can be it.
  head: { section: SectionCode; height: number } | null
  // The others, in order under the card's title.
  sections: readonly SectionCode[]
}

// Whether a card has a section for its subject: its feature is on and its need is met.
const isIn = (code: SectionCode, facts: CardSubject['facts'], switches: FeatureSwitches): boolean => {
  const { feature, needs } = BY_CODE.get(code)!
  return (feature === null || featureIsOn(feature, switches)) && (needs === null || facts.includes(needs))
}

// The hidden sections of a layout that the card would show, in the order they were hidden.
export function hiddenToList(layout: CardLayout, facts: CardSubject['facts'], switches: FeatureSwitches): readonly SectionCode[] {
  return layout.hidden.filter((code) => isIn(code, facts, switches))
}

// The sections a card shows of its layout: those whose feature is on and whose need its subject meets,
// the ones only empty among them. The head is the layout's, or the first of the others that can be one.
export function sectionsToShow(
  layout: CardLayout,
  facts: CardSubject['facts'],
  switches: FeatureSwitches,
  fontScale: number,
): ShownSections {
  const shown = [layout.head, ...layout.sections].filter((code) => isIn(code, facts, switches))
  for (const section of shown) {
    const { headHeight } = BY_CODE.get(section)!
    if (headHeight !== null) {
      return { head: { section, height: headHeight(fontScale) }, sections: shown.filter((code) => code !== section) }
    }
  }
  return { head: null, sections: shown }
}
