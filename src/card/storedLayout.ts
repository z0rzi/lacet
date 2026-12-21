import { canBeHead, type CardLayout, type SectionCode } from './sections'

// A card's layout from what was stored of it, whatever that is. What the card cannot hold is dropped, a
// section named twice keeps its first place, and one not named comes in where the defaults have it: after
// the nearest shown section before it there, or hidden.
export function readLayout(stored: unknown, defaults: CardLayout): CardLayout {
  const entries = (stored ?? {}) as Record<string, unknown>
  const defaultOrder = [defaults.head, ...defaults.sections]
  const unnamed = new Set<unknown>([...defaultOrder, ...defaults.hidden])
  // Moves the codes given from the unnamed to the list, those no longer unnamed left out.
  const takeInto = (list: SectionCode[], codes: unknown) => {
    if (!Array.isArray(codes)) return
    for (const code of codes) if (unnamed.delete(code)) list.push(code)
  }

  const storedHead = defaultOrder.concat(defaults.hidden).find((code) => code === entries.head && canBeHead(code))
  const order: SectionCode[] = []
  const hidden: SectionCode[] = []
  takeInto(order, [storedHead])
  takeInto(order, entries.sections)
  takeInto(hidden, entries.hidden)

  defaultOrder.forEach((code, place) => {
    if (!unnamed.has(code)) return
    const before = defaultOrder.slice(0, place).findLast((other) => order.includes(other))
    order.splice(before ? order.indexOf(before) + 1 : storedHead ? 1 : 0, 0, code)
  })
  hidden.push(...defaults.hidden.filter((code) => unnamed.has(code)))

  // The stored head comes first when there is one, and the defaults' own can always be one.
  const head = [...order, ...hidden].find(canBeHead) ?? defaults.head
  const others = (sections: SectionCode[]) => sections.filter((code) => code !== head)
  return { head, sections: others(order), hidden: others(hidden) }
}
