// What a card's subject may have, each a name a section can need:
// - metrics: figures stored with it, a trail's or a saved activity's
// - saved-activity: it is one
// - family: a trail's, or that of a saved activity's linked trail
// - trail-ahead: a recording along a trail with elevation
// - elevation: the elevations of the route shown, or a recording with no trail, whose own may come
export type SubjectFact = 'metrics' | 'saved-activity' | 'family' | 'trail-ahead' | 'elevation'

// One block of a card's content, declared as data by its feature (src/features/feature.ts) or, when
// it belongs to none, beside the card (./sections.ts). It names no component, so a declaration loads
// none.
export interface SectionDeclaration {
  code: string
  // What the card's editor calls it.
  name: string
  // What the card's subject must have for the section to ever hold data: none when any subject may. A
  // section whose need is met and that is only empty draws its own empty state, which may be nothing.
  needs: SubjectFact | null
  // The fixed height it has as the card's head, where the collapsed card crops it, from the phone's font
  // scale alone: the card rests on it with nothing laid out. None when it cannot be the head.
  headHeight: ((fontScale: number) => number) | null
}
