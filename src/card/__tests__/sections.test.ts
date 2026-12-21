import type { Activity } from '../../data/activities/types'
import { routeDisplay } from '../../elevation'
import { FEATURES, type FeatureSwitches } from '../../features'
import { saved, savedTrail } from '../../movingTime/__tests__/support/savedActivities'
import { walk } from '../../movingTime/__tests__/support/walks'
import { SPORT_CODES, type Sport } from '../../sport/sport'
import { cardSubject, type SectionProps } from '../sectionProps'
import { cardLayout, hiddenToList, sectionName, sectionsToShow } from '../sections'

const climb = [walk([{ meters: 1000, grade: 0.1 }])]
const noAltitude = climb.map((segment) => segment.map((point) => ({ ...point, ele: null })))

const trailCard = (sport: Sport, description: string | null = 'Along the river', segments = climb): SectionProps => ({
  card: 'trail',
  trail: { ...savedTrail(4, segments), sport, description },
  display: routeDisplay('trail', segments, 0),
  onSelectActivity: () => {},
})

const activityCard = (sport: Sport, activity: Partial<Activity> = {}, linked = true, segments = climb): SectionProps => ({
  card: 'activity',
  activity: { ...saved(1, 1, sport), comments: 'Windy', people: ['Ana'], ...activity, linkedTrail: linked ? savedTrail(4, climb) : null },
  display: routeDisplay('activity', segments, 0),
  onSelectActivity: () => {},
  onViewLinkedTrail: () => {},
})

const recordingCard = (sport: Sport, segments: typeof climb | null): SectionProps => ({
  card: 'recording',
  sport,
  trail: segments && savedTrail(4, segments),
  display: routeDisplay('trail', segments, 0),
  puck: 0,
})

const resolved = (props: SectionProps, switches: FeatureSwitches = {}, fontScale = 1) => {
  const { sport, card, facts } = cardSubject(props)
  return sectionsToShow(cardLayout(sport, card, {}), facts, switches, fontScale)
}
const shown = (props: SectionProps, switches?: FeatureSwitches) => resolved(props, switches).sections
const head = (props: SectionProps, switches?: FeatureSwitches, fontScale?: number) =>
  resolved(props, switches, fontScale).head

const GRAPH = { section: 'elevation-graph', height: 62 }
// A row of tiles: its 12 dp margin, a 20 dp value, 2 dp, a label of one 15 dp line.
const STATS = { section: 'stats', height: 49 }
// One 20 dp line.
const AHEAD = { section: 'ahead', height: 44 }

test('codes are unique, those of the sections of no feature included', () => {
  const codes = ['stats', 'linked-activities', ...FEATURES.flatMap(({ sections }) => sections.map(({ code }) => code))]
  expect(new Set(codes).size).toBe(codes.length)
})

describe.each(SPORT_CODES)('the sections of a card under its title, for the sport %s', (sport) => {
  test('a trail: Stats, its description, its linked activities', () => {
    expect(shown(trailCard(sport))).toEqual(['stats', 'description', 'linked-activities'])
  })

  test('a recording along a trail with elevation: the ahead lines, the description', () => {
    expect(shown(recordingCard(sport, climb))).toEqual(['ahead', 'description'])
  })

  test('an activity with a linked trail: Stats, its description, who was there, the linked activities', () => {
    expect(shown(activityCard(sport))).toEqual(['stats', 'description', 'people', 'linked-activities'])
  })

  test('with Tags on, an activity has its tags after who was there, and a trail and a recording never', () => {
    expect(shown(activityCard(sport), { tags: true })).toEqual(['stats', 'description', 'people', 'tags', 'linked-activities'])
    expect(shown(trailCard(sport), { tags: true })).toEqual(['stats', 'description', 'linked-activities'])
    expect(shown(recordingCard(sport, climb), { tags: true })).toEqual(['ahead', 'description'])
  })
})

describe.each(SPORT_CODES)('the head of a card, for the sport %s', (sport) => {
  const cards = () => [trailCard(sport), recordingCard(sport, climb), activityCard(sport)]

  test('is the elevation graph on the three cards, and never among the other sections', () => {
    for (const card of cards()) {
      expect(head(card)).toEqual(GRAPH)
      expect(shown(card)).not.toContain('elevation-graph')
    }
  })

  test('with Elevation off, is Stats on a trail and on an activity, taken out of the others', () => {
    expect(resolved(trailCard(sport), { elevation: false })).toEqual({
      head: STATS,
      sections: ['description', 'linked-activities'],
    })
    expect(resolved(activityCard(sport), { elevation: false })).toEqual({
      head: STATS,
      sections: ['description', 'people', 'linked-activities'],
    })
  })

  test('with Elevation off, is the ahead lines on a recording along a trail, and none with no trail', () => {
    expect(resolved(recordingCard(sport, climb), { elevation: false })).toEqual({ head: AHEAD, sections: ['description'] })
    expect(resolved(recordingCard(sport, null), { elevation: false })).toEqual({ head: null, sections: ['description'] })
  })

  test('with Elevation and Ahead off, is none on any recording', () => {
    for (const segments of [climb, noAltitude, null]) {
      expect(head(recordingCard(sport, segments), { elevation: false, ahead: false })).toBeNull()
    }
  })
})

describe('the fixed height of a head', () => {
  const heights = (fontScale: number) =>
    [trailCard('hike'), recordingCard('hike', climb)].map((card) => head(card, { elevation: false }, fontScale)?.height)

  test('follows the font scale when it is text: Stats and the ahead lines', () => {
    expect(heights(1)).toEqual([49, 44])
    expect(heights(1.5)).toEqual([66.5, 64])
    expect(heights(2)).toEqual([84, 84])
  })

  test("gives each ahead line no less than its 18 dp icon, which no font scale shrinks", () => {
    expect(heights(0.8)).toEqual([42, 40])
  })

  test('is the same at any font scale for the graph', () => {
    expect(head(trailCard('hike'), {}, 2)).toEqual(GRAPH)
  })
})

describe('a graph its subject can never fill is left out', () => {
  test('of a trail and an activity with no elevation, whose head is Stats', () => {
    expect(resolved(trailCard('hike', null, noAltitude))).toEqual({ head: STATS, sections: ['description', 'linked-activities'] })
    expect(resolved(activityCard('hike', {}, true, noAltitude))).toEqual({
      head: STATS,
      sections: ['description', 'people', 'linked-activities'],
    })
  })

  test('of a recording along a trail with no elevation, which has no head', () => {
    expect(resolved(recordingCard('hike', noAltitude))).toEqual({ head: null, sections: ['description'] })
  })

  test('but is the head of a recording with no trail from its first second', () => {
    expect(head(recordingCard('hike', null))).toEqual(GRAPH)
  })
})

describe("with the head's section out", () => {
  const facts = cardSubject(trailCard('hike')).facts

  test('the head is the first section still in that can be one, taken out of the others', () => {
    // A trail has no ahead lines, and no description is a head.
    const layout = { head: 'ahead', sections: ['description', 'elevation-graph', 'stats'], hidden: [] } as const
    expect(sectionsToShow(layout, facts, {}, 1)).toEqual({ head: GRAPH, sections: ['description', 'stats'] })
  })
})

describe('a hidden section', () => {
  const facts = cardSubject(trailCard('hike')).facts

  test('is left out, its feature on and its need met', () => {
    const layout = { head: 'elevation-graph', sections: ['linked-activities', 'stats'], hidden: ['description'] } as const
    expect(sectionsToShow(layout, facts, {}, 1)).toEqual({ head: GRAPH, sections: ['linked-activities', 'stats'] })
  })

  test('is never the head: there is none when every section that can be it is hidden or out', () => {
    const layout = { head: 'elevation-graph', sections: ['description', 'linked-activities'], hidden: ['stats'] } as const
    expect(sectionsToShow(layout, facts, { elevation: false }, 1)).toEqual({
      head: null,
      sections: ['description', 'linked-activities'],
    })
  })
})

describe('the hidden sections the editor lists', () => {
  const layout = { head: 'elevation-graph', sections: ['stats'], hidden: ['tags', 'linked-activities', 'ahead', 'description'] } as const
  const listed = (props: SectionProps, switches: FeatureSwitches = {}) => hiddenToList(layout, cardSubject(props).facts, switches)

  test('are those that would show, in the order they were hidden, the empty ones among them', () => {
    expect(listed(activityCard('hike', { comments: null, tags: [] }), { tags: true })).toEqual(['tags', 'linked-activities', 'description'])
  })

  test('are without those whose feature is off and those whose need is not met', () => {
    expect(listed(activityCard('hike', {}, false))).toEqual(['description'])
    expect(listed(recordingCard('hike', climb), { description: false })).toEqual(['ahead'])
  })
})

test('every section has the name its declaration gives', () => {
  const { head: first, sections } = cardLayout('hike', 'activity', {})
  expect([first, ...sections, 'ahead' as const].map(sectionName)).toEqual([
    'Elevation graph', 'Stats', 'Description', 'Who was there', 'Tags', 'Linked activities', 'Ahead',
  ])
})

describe('a section its subject can never fill is left out', () => {
  test('the ahead lines of a recording with no trail', () => {
    expect(shown(recordingCard('hike', null))).toEqual(['description'])
  })

  test('the ahead lines of a recording along a trail with no elevation', () => {
    expect(shown(recordingCard('hike', noAltitude))).toEqual(['description'])
  })

  test('the linked activities of an activity with no linked trail', () => {
    expect(shown(activityCard('hike', {}, false))).toEqual(['stats', 'description', 'people'])
  })
})

describe('a section that is only empty is kept', () => {
  test('the description of a trail that has none', () => {
    expect(shown(trailCard('hike', null))).toEqual(['stats', 'description', 'linked-activities'])
  })

  test('the description and who was there of an activity that has neither', () => {
    expect(shown(activityCard('hike', { comments: null, people: [] }))).toEqual([
      'stats', 'description', 'people', 'linked-activities',
    ])
  })
})

describe('a feature turned off has its sections in no card', () => {
  const cards = () => [trailCard('hike'), recordingCard('hike', climb), activityCard('hike')]

  test('Ahead', () => {
    expect(cards().map((card) => shown(card, { ahead: false }))).toEqual([
      ['stats', 'description', 'linked-activities'],
      ['description'],
      ['stats', 'description', 'people', 'linked-activities'],
    ])
  })

  test("Description, a trail's description included", () => {
    expect(cards().map((card) => shown(card, { description: false }))).toEqual([
      ['stats', 'linked-activities'],
      ['ahead'],
      ['stats', 'people', 'linked-activities'],
    ])
  })

  test('People', () => {
    expect(cards().map((card) => shown(card, { people: false }))).toEqual([
      ['stats', 'description', 'linked-activities'],
      ['ahead', 'description'],
      ['stats', 'description', 'linked-activities'],
    ])
  })

  test('Tags, off at the start', () => {
    for (const switches of [{}, { tags: false }]) {
      expect(cards().map((card) => shown(card, switches))).toEqual([
        ['stats', 'description', 'linked-activities'],
        ['ahead', 'description'],
        ['stats', 'description', 'people', 'linked-activities'],
      ])
    }
  })

  test('and has them back in their place once on again', () => {
    expect(shown(activityCard('hike'), { description: true, people: true })).toEqual([
      'stats', 'description', 'people', 'linked-activities',
    ])
  })
})
