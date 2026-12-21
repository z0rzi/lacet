import type { FeatureSwitches } from '../../features'
import { changedLayout, type LayoutChange } from '../layoutChanges'
import type { SubjectFact } from '../section'
import { sectionsToShow, type CardLayout } from '../sections'

const LAYOUT: CardLayout = {
  head: 'elevation-graph',
  sections: ['stats', 'description', 'people', 'tags', 'linked-activities'],
  hidden: [],
}
const EVERY_FACT: readonly SubjectFact[] = ['metrics', 'saved-activity', 'family', 'trail-ahead', 'elevation']
const ALL_ON: FeatureSwitches = { tags: true }

const shownOf = (layout: CardLayout, switches = ALL_ON, facts = EVERY_FACT) => sectionsToShow(layout, facts, switches, 1)

// The layout after a change made on a card that shows it with these switches and facts.
const after = (layout: CardLayout, change: LayoutChange, switches?: FeatureSwitches, facts?: readonly SubjectFact[]) =>
  changedLayout(layout, shownOf(layout, switches, facts), change)

describe('a move', () => {
  test('puts a section where it is dropped, the others making room', () => {
    expect(after(LAYOUT, { kind: 'move', section: 'tags', to: 0 })).toEqual({
      ...LAYOUT,
      sections: ['tags', 'stats', 'description', 'people', 'linked-activities'],
    })
    expect(after(LAYOUT, { kind: 'move', section: 'stats', to: 4 }).sections).toEqual([
      'description', 'people', 'tags', 'linked-activities', 'stats',
    ])
  })

  test('leaves a section that is not listed at its index, its feature off or its need not met', () => {
    // Tags is off: the linked activities go past it, to the first place.
    expect(after(LAYOUT, { kind: 'move', section: 'linked-activities', to: 0 }, {}).sections).toEqual([
      'linked-activities', 'stats', 'description', 'tags', 'people',
    ])
    // No linked trail, so no linked activities: they stay second.
    const arranged: CardLayout = { ...LAYOUT, sections: ['stats', 'linked-activities', 'description', 'people', 'tags'] }
    const alone = EVERY_FACT.filter((fact) => fact !== 'family')
    expect(after(arranged, { kind: 'move', section: 'stats', to: 3 }, ALL_ON, alone).sections).toEqual([
      'description', 'linked-activities', 'people', 'tags', 'stats',
    ])
  })

  test('has a section back where it was once its feature is on again', () => {
    const arranged = after(LAYOUT, { kind: 'move', section: 'stats', to: 1 }, { tags: true, people: false })
    expect(shownOf(arranged).sections).toEqual(['description', 'stats', 'people', 'tags', 'linked-activities'])
  })

  test('above the head, past the last, of the head or of a section not listed is refused', () => {
    expect(after(LAYOUT, { kind: 'move', section: 'stats', to: -1 })).toBe(LAYOUT)
    expect(after(LAYOUT, { kind: 'move', section: 'stats', to: 5 })).toBe(LAYOUT)
    expect(after(LAYOUT, { kind: 'move', section: 'elevation-graph', to: 2 })).toBe(LAYOUT)
    expect(after(LAYOUT, { kind: 'move', section: 'tags', to: 0 }, {})).toBe(LAYOUT)
  })

  test('to the place it has changes nothing', () => {
    expect(after(LAYOUT, { kind: 'move', section: 'description', to: 1 })).toBe(LAYOUT)
  })

  test('under a head shown in place of the one chosen leaves that head at its index, and is undone by the move back', () => {
    // A trail with no elevation: Stats is the head, though the description comes before it.
    const arranged: CardLayout = { ...LAYOUT, sections: ['description', 'stats', 'people', 'tags', 'linked-activities'] }
    const flat = EVERY_FACT.filter((fact) => fact !== 'elevation')
    const next = after(arranged, { kind: 'move', section: 'people', to: 0 }, ALL_ON, flat)
    expect(next.sections).toEqual(['people', 'stats', 'description', 'tags', 'linked-activities'])
    expect(shownOf(next, ALL_ON, flat)).toEqual({
      head: { section: 'stats', height: 49 },
      sections: ['people', 'description', 'tags', 'linked-activities'],
    })
    expect(after(next, { kind: 'move', section: 'people', to: 1 }, ALL_ON, flat)).toEqual(arranged)
  })
})

describe('hiding', () => {
  const TWO_HIDDEN: CardLayout = { ...LAYOUT, sections: ['stats', 'people', 'linked-activities'], hidden: ['tags', 'description'] }

  test('takes a section out of the order and puts it last of the hidden', () => {
    const once = after(LAYOUT, { kind: 'hide', section: 'tags' })
    expect(after(once, { kind: 'hide', section: 'description' })).toEqual(TWO_HIDDEN)
  })

  test('the head shown is refused, the one chosen or the one in its place', () => {
    expect(after(LAYOUT, { kind: 'hide', section: 'elevation-graph' })).toBe(LAYOUT)
    expect(after(LAYOUT, { kind: 'hide', section: 'stats' }, { elevation: false })).toBe(LAYOUT)
  })

  test('a section hidden already, or not listed, changes nothing', () => {
    expect(after(TWO_HIDDEN, { kind: 'hide', section: 'tags' })).toBe(TWO_HIDDEN)
    expect(after(LAYOUT, { kind: 'hide', section: 'tags' }, {})).toBe(LAYOUT)
  })

  test('is undone by showing, which puts a section last of the order', () => {
    expect(after(TWO_HIDDEN, { kind: 'show', section: 'tags' })).toEqual({
      ...LAYOUT,
      sections: ['stats', 'people', 'linked-activities', 'tags'],
      hidden: ['description'],
    })
  })

  test('showing a section that is not hidden changes nothing', () => {
    expect(after(TWO_HIDDEN, { kind: 'show', section: 'people' })).toBe(TWO_HIDDEN)
    expect(after(TWO_HIDDEN, { kind: 'show', section: 'elevation-graph' })).toBe(TWO_HIDDEN)
  })
})

describe('starring', () => {
  test('makes a section the head, the head it replaces leading the others', () => {
    const arranged: CardLayout = { ...LAYOUT, sections: ['description', 'stats', 'people', 'linked-activities'], hidden: ['tags'] }
    expect(after(arranged, { kind: 'star', section: 'stats' })).toEqual({
      head: 'stats',
      sections: ['elevation-graph', 'description', 'people', 'linked-activities'],
      hidden: ['tags'],
    })
  })

  test('over a head shown in place of the one chosen puts the one shown first, and the one chosen after it', () => {
    // The graph chosen, out with Elevation off; Stats in its place, the ahead lines starred.
    const layout: CardLayout = { head: 'elevation-graph', sections: ['description', 'stats', 'ahead'], hidden: [] }
    expect(after(layout, { kind: 'star', section: 'ahead' }, { elevation: false })).toEqual({
      head: 'ahead',
      sections: ['stats', 'elevation-graph', 'description'],
      hidden: [],
    })
  })

  test('a section that cannot be a head, is hidden or is not listed is refused', () => {
    const hidden: CardLayout = { ...LAYOUT, sections: ['description', 'people', 'tags', 'linked-activities'], hidden: ['stats'] }
    const noMetrics = EVERY_FACT.filter((fact) => fact !== 'metrics')
    expect(after(LAYOUT, { kind: 'star', section: 'description' })).toBe(LAYOUT)
    expect(after(hidden, { kind: 'star', section: 'stats' })).toBe(hidden)
    expect(after(LAYOUT, { kind: 'star', section: 'stats' }, ALL_ON, noMetrics)).toBe(LAYOUT)
  })

  test('the head shown changes nothing, the one chosen or the one in its place', () => {
    expect(after(LAYOUT, { kind: 'star', section: 'elevation-graph' })).toBe(LAYOUT)
    expect(after(LAYOUT, { kind: 'star', section: 'stats' }, { elevation: false })).toBe(LAYOUT)
  })
})
