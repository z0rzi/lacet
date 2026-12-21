import { canBeHead, type CardLayout, type SectionCode, type ShownSections } from './sections'

// What the walker does to a card's layout. A move's `to` is a place among the sections listed under the
// head.
export type LayoutChange =
  | { kind: 'move'; section: SectionCode; to: number }
  | { kind: 'hide' | 'show' | 'star'; section: SectionCode }

// The layout once changed, from what the card shows of it, which is what the walker acts on. The same
// layout, not a copy, when the change is refused or changes nothing.
export function changedLayout(layout: CardLayout, shown: ShownSections, change: LayoutChange): CardLayout {
  switch (change.kind) {
    case 'move':
      return moved(layout, shown, change.section, change.to)
    case 'hide':
      return hidden(layout, shown, change.section)
    case 'show':
      return unhidden(layout, change.section)
    case 'star':
      return starred(layout, shown, change.section)
  }
}

const without = (sections: readonly SectionCode[], ...codes: readonly SectionCode[]) =>
  sections.filter((section) => !codes.includes(section))

// The sections not listed under the head keep their index, a head shown in place of the layout's own
// among them.
function moved(layout: CardLayout, shown: ShownSections, section: SectionCode, to: number): CardLayout {
  const from = shown.sections.indexOf(section)
  if (from === -1 || to === from || to < 0 || to >= shown.sections.length) return layout
  const order = without(shown.sections, section)
  order.splice(to, 0, section)
  const listed = new Set(order)
  const next = order.values()
  return { ...layout, sections: layout.sections.map((code) => (listed.has(code) ? next.next().value! : code)) }
}

function hidden(layout: CardLayout, shown: ShownSections, section: SectionCode): CardLayout {
  if (!shown.sections.includes(section)) return layout
  return { ...layout, sections: without(layout.sections, section), hidden: [...layout.hidden, section] }
}

function unhidden(layout: CardLayout, section: SectionCode): CardLayout {
  if (!layout.hidden.includes(section)) return layout
  return { ...layout, sections: [...layout.sections, section], hidden: without(layout.hidden, section) }
}

// The head shown leads the others, then the layout's own when another was shown in its place.
function starred(layout: CardLayout, shown: ShownSections, section: SectionCode): CardLayout {
  if (!shown.head || !shown.sections.includes(section) || !canBeHead(section)) return layout
  const replaced = [...new Set([shown.head.section, layout.head])]
  return { ...layout, head: section, sections: [...replaced, ...without(layout.sections, section, ...replaced)] }
}
