import { defaultLayout, type CardLayout } from '../sections'
import { readLayout } from '../storedLayout'

const ACTIVITY = defaultLayout('activity')
const ARRANGED: CardLayout = {
  head: 'stats',
  sections: ['people', 'elevation-graph', 'linked-activities', 'description'],
  hidden: ['tags'],
}

test('a layout that names each section its card can hold is read as it is', () => {
  expect(readLayout(ARRANGED, ACTIVITY)).toEqual(ARRANGED)
})

describe('what a card cannot hold is dropped, the rest kept', () => {
  test('a code no section has, and a section of another card', () => {
    const stored = { ...ARRANGED, sections: ['splits', 'people', 'ahead', ...ARRANGED.sections.slice(1)], hidden: ['ahead', 'tags', '__proto__'] }
    expect(readLayout(stored, ACTIVITY)).toEqual(ARRANGED)
  })

  test('a duplicate, whose first place counts: the head, the order, then the hidden', () => {
    const stored = { head: 'stats', sections: ['people', 'stats', 'people', ...ARRANGED.sections.slice(1)], hidden: ['tags', 'description', 'tags'] }
    expect(readLayout(stored, ACTIVITY)).toEqual(ARRANGED)
  })

  test('an entry of a wrong type', () => {
    const stored = { ...ARRANGED, sections: [null, 4, ...ARRANGED.sections, ['stats'], {}], hidden: [undefined, 'tags', true] }
    expect(readLayout(stored, ACTIVITY)).toEqual(ARRANGED)
  })
})

describe('a section not named comes in where the defaults have it', () => {
  test('after the nearest section before it there that the card shows', () => {
    const stored = { head: 'stats', sections: ['linked-activities', 'description', 'elevation-graph'], hidden: ['tags'] }
    expect(readLayout(stored, ACTIVITY).sections).toEqual(['linked-activities', 'description', 'people', 'elevation-graph'])
    // Who was there is hidden, so the tags follow the description.
    const peopleHidden = { head: 'stats', sections: ['linked-activities', 'description', 'elevation-graph'], hidden: ['people'] }
    expect(readLayout(peopleHidden, ACTIVITY).sections).toEqual(['linked-activities', 'description', 'tags', 'elevation-graph'])
  })

  test('first under the head when it follows the head, or nothing', () => {
    const noStats = { head: 'elevation-graph', sections: ['people', 'description', 'linked-activities', 'tags'], hidden: [] }
    expect(readLayout(noStats, ACTIVITY).sections).toEqual(['stats', 'people', 'description', 'linked-activities', 'tags'])
    const noGraph = { ...ARRANGED, sections: ['people', 'linked-activities', 'description'] }
    expect(readLayout(noGraph, ACTIVITY)).toEqual({ ...ARRANGED, sections: ['elevation-graph', 'people', 'linked-activities', 'description'] })
  })

  test('hidden when the defaults hide it', () => {
    const defaults: CardLayout = { head: 'elevation-graph', sections: ['ahead', 'description'], hidden: ['stats'] }
    const stored = { head: 'ahead', sections: ['elevation-graph'], hidden: ['description'] }
    expect(readLayout(stored, defaults)).toEqual({ ...stored, hidden: ['description', 'stats'] })
  })
})

describe('a head that is gone or cannot be one', () => {
  test('gives its place to the first section that can be it', () => {
    for (const head of ['splits', 'ahead', 7, null, undefined]) {
      const stored = { head, sections: ['people', 'description', 'stats', 'elevation-graph', 'linked-activities'], hidden: ['tags'] }
      expect(readLayout(stored, ACTIVITY)).toEqual({
        head: 'stats',
        sections: ['people', 'description', 'elevation-graph', 'linked-activities'],
        hidden: ['tags'],
      })
    }
  })

  test('that cannot be one goes back among the others, at its default place', () => {
    const stored = { head: 'people', sections: ['linked-activities', 'description', 'stats', 'elevation-graph'], hidden: ['tags'] }
    expect(readLayout(stored, ACTIVITY)).toEqual({
      head: 'stats',
      sections: ['linked-activities', 'description', 'people', 'elevation-graph'],
      hidden: ['tags'],
    })
  })

  test('with every section that can be it hidden, is the first of those', () => {
    const stored = { head: 'splits', sections: ['people', 'description', 'linked-activities', 'tags'], hidden: ['stats', 'elevation-graph'] }
    expect(readLayout(stored, ACTIVITY)).toEqual({ head: 'stats', sections: stored.sections, hidden: ['elevation-graph'] })
  })
})

test('what is no layout at all reads as the defaults', () => {
  for (const stored of [undefined, null, 4, 'trail', true, [], ['stats'], {}, { sections: 'stats', hidden: 3 }, { sections: null, hidden: {} }]) {
    expect(readLayout(stored, ACTIVITY)).toEqual(ACTIVITY)
  }
})
