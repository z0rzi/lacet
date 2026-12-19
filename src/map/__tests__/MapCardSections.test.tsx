jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), ...jest.requireActual('../../log/decimals'), logEvent: jest.fn() }))
jest.mock('../../data/activities', () => ({ activitiesRepository: {} }))
jest.mock('../../data/trails', () => ({ trailsRepository: {} }))
jest.mock('@gorhom/bottom-sheet', () => ({ __esModule: true, ...jest.requireActual('@gorhom/bottom-sheet/mock') }))
jest.mock('../../features/people/PeoplePage', () => ({ PeoplePage: () => null }))
jest.mock('../../features/tags/TagsPage', () => ({ TagsPage: () => null }))
jest.mock('../../recording/SportSheet', () => ({ SportSheet: () => null }))
jest.mock('../../trails/TrailActions', () => ({ TrailActions: () => null }))
jest.mock('../../activities/ActivityActions', () => ({ ActivityActions: () => null }))
jest.mock('../provider', () => ({ useMapCapabilities: () => ({ styles: [] }) }))
jest.mock('expo-router', () => ({ useIsFocused: () => true, useRouter: () => ({ push: jest.fn() }) }))
jest.mock('../../recording/appActivity', () => ({
  ...jest.requireActual('../../recording/appActivity'),
  useAppActive: () => true,
}))
// Both read the live position of gorhom's sheet, which its mock does not have.
jest.mock('../useSheetOpen', () => ({ useSheetOpen: () => mockOpen }))
jest.mock('../CardFrame', () => ({ CardFrame: ({ children }: { children: React.ReactNode }) => children }))

import { Dimensions, Text, View } from 'react-native'
import Svg from 'react-native-svg'
import { act, create, type ReactTestInstance, type ReactTestRenderer, type ReactTestRendererJSON } from 'react-test-renderer'
import type { Activity, TrackPoint } from '../../data/activities/types'
import type { Trail } from '../../data/trails/types'
import type { RouteDisplay } from '../../elevation'
import type { FeatureSwitches } from '../../features'
import * as graphLook from '../../features/elevation/graphLook'
import { logEvent } from '../../log'
import { overviewRow, saved, savedTrail } from '../../movingTime/__tests__/support/savedActivities'
import { walk } from '../../movingTime/__tests__/support/walks'
import { usePreferencesStore } from '../../settings/preferencesStore'
import { useActivitiesStore } from '../../store/activitiesStore'
import { lightColors } from '../../theme/colors'
import { MapInfoSheet } from '../MapInfoSheet'
import { routeColouring } from '../routeColouring'
import { SheetMotion } from '../SheetMotion'
import { useMapCard } from '../useMapCard'
import { useRouteDisplay } from '../useRouteDisplay'

let mockOpen = false

const segments = [walk([{ meters: 2000 }, { meters: 1000, grade: 0.15 }])]
const noAltitude = segments.map((segment) => segment.map((point) => ({ ...point, ele: null })))
const trail: Trail = { ...savedTrail(4, segments), description: 'Along the river' }
const activity: Activity = { ...saved(1, 1), name: 'Sunday', linkedTrailId: 4, comments: 'Windy', people: ['Ana', 'Ben'], tags: ['snow', 'sunrise'] }
// Another outing of the trail's family, which its list shows.
const relative: Activity = { ...saved(2, 1), name: 'Monday', linkedTrailId: 4, comments: 'Cold' }

const onSelectActivity = jest.fn()
const onViewLinkedTrail = jest.fn()

// Stands in for the map, which draws the route from the same display as the card.
const MapRoute = (_: { display: RouteDisplay | null }) => null

// What the Map shows.
type Subject =
  | { mode: 'trail'; trail: Trail; activity: null; live: TrackPoint[][] }
  | { mode: 'activity'; trail: Trail | null; activity: Activity; live: TrackPoint[][] }
  | { mode: 'recording'; trail: Trail | null; activity: null; live: TrackPoint[][] }

function MapWithCard({ subject: { mode, trail: shownTrail, activity: shownActivity, live } }: { subject: Subject }) {
  const display = useRouteDisplay(mode, shownTrail, shownActivity, live)
  const { rest, head, details } = useMapCard({
    mode,
    trail: shownTrail,
    activity: shownActivity && { ...shownActivity, linkedTrail: shownTrail },
    recordingSport: mode === 'recording' ? 'hike' : null,
    display,
    puck: 0,
    systemInset: 0,
    onSelectActivity,
    onViewLinkedTrail,
    onRemoveTrail: () => {},
  })
  return (
    <>
      <MapRoute display={display} />
      <MapInfoSheet mode={mode} rest={rest} head={head} onSettled={() => {}}>
        {details}
      </MapInfoSheet>
    </>
  )
}

const trailCard = (shown: Trail) => <MapWithCard subject={{ mode: 'trail', trail: shown, activity: null, live: [] }} />
const activityCard = (shown: Activity, linkedTrail: Trail | null = trail) => (
  <MapWithCard subject={{ mode: 'activity', trail: linkedTrail, activity: shown, live: [] }} />
)
const recordingCard = (along: Trail | null, live: TrackPoint[][] = []) => (
  <MapWithCard subject={{ mode: 'recording', trail: along, activity: null, live }} />
)

let root: ReactTestRenderer
const show = (shown: React.JSX.Element) =>
  act(() => {
    if (root) root.update(shown)
    else root = create(shown)
  })

// Each section by words only it draws, in the order the card draws them.
const MARKS: [string, RegExp][] = [
  ['title', /^(Trail 4|Sunday|Hiking.*)$/],
  ['stats', /^Elevation loss$/],
  ['ahead', /^Trail end/],
  ['description', /^(Along the river|Windy)$/],
  ['people', /^Ana, Ben$/],
  ['tags', /^snow, sunrise$/],
  ['linked trail', /^View linked trail: Trail 4$/],
  ['family', /^Completed 1×$/],
]
const words = () => root.root.findAllByType(Text).map((node) => [node.props.children].flat().join(''))
const sections = () => words().flatMap((text) => MARKS.filter(([, mark]) => mark.test(text)).map(([name]) => name))

// What a screen reader reaches: nothing under a view hidden from it.
const hiddenFromReader = (node: ReactTestInstance | null): boolean =>
  node !== null && (node.props.importantForAccessibility === 'no-hide-descendants' || hiddenFromReader(node.parent))
const readable = () =>
  root.root
    .findAllByType(Text)
    .filter((node) => !hiddenFromReader(node))
    .map((node) => [node.props.children].flat().join(''))

// The graph's plot is drawn once its width is known.
const layOutGraph = () =>
  act(() => {
    const plots = root.root.findAllByType(View).filter((node) => node.props.onLayout && node.props.style?.height === 62)
    for (const plot of plots) plot.props.onLayout({ nativeEvent: { layout: { width: 300 } } })
  })
const graphs = () => root.root.findAllByType(Svg).length
const restingHeight = () => root.root.findByType(SheetMotion).props.rest
const openHeight = () => root.root.findByType(SheetMotion).props.open

// How many blocks the open card spaces out: an empty section that kept a place would be one more.
const blocks = () => {
  const spaced = (node: ReactTestRendererJSON): ReactTestRendererJSON[] => [
    ...(node.props.onLayout && node.props.style?.gap === 12 ? [node] : []),
    ...(node.children ?? []).flatMap((child) => (typeof child === 'string' ? [] : spaced(child))),
  ]
  const [details] = [root.toJSON()].flat().flatMap((node) => (node ? spaced(node) : []))
  return details.children?.length
}

const sectionWarnings = () =>
  jest
    .mocked(logEvent)
    .mock.calls.filter(([level]) => level === 'warn')
    .map(([, area, message, detail]) => [area, message, detail?.section, detail?.card])

const turn = (featureSwitches: FeatureSwitches) =>
  act(() => {
    usePreferencesStore.setState({ featureSwitches })
  })

const press = (label: string) => {
  const [button] = root.root.findAll((node) => node.props.accessibilityLabel === label && node.props.onPress)
  act(() => {
    button.props.onPress()
  })
}

beforeEach(() => {
  mockOpen = false
  jest.spyOn(Dimensions, 'get').mockReturnValue({ width: 360, height: 800, scale: 2, fontScale: 1 })
  jest.mocked(logEvent).mockClear()
  usePreferencesStore.setState({ featureSwitches: {} })
  useActivitiesStore.setState({ activities: [overviewRow(relative)] })
})

afterEach(() => {
  act(() => root.unmount())
  root = undefined as never
  jest.restoreAllMocks()
})

describe('the sections under the title', () => {
  test('of a trail', () => {
    show(trailCard(trail))
    expect(sections()).toEqual(['title', 'stats', 'description', 'family'])
  })

  test('of a recording along a trail', () => {
    show(recordingCard(trail))
    expect(sections()).toEqual(['title', 'ahead', 'description'])
  })

  test('of an activity with a linked trail, the way to it above the linked activities', () => {
    show(activityCard(activity))
    expect(sections()).toEqual(['title', 'stats', 'description', 'people', 'linked trail', 'family'])
  })

  test('leave with their feature and come back in place', () => {
    show(activityCard(activity))
    turn({ description: false, people: false })
    expect(sections()).toEqual(['title', 'stats', 'linked trail', 'family'])
    turn({})
    expect(sections()).toEqual(['title', 'stats', 'description', 'people', 'linked trail', 'family'])
  })

  test('of an activity with Tags on, its tags under their label after who was there', () => {
    usePreferencesStore.setState({ featureSwitches: { tags: true } })
    show(activityCard(activity))
    expect(sections()).toEqual(['title', 'stats', 'description', 'people', 'tags', 'linked trail', 'family'])
    expect(words()).toContain('Tags')
  })

  test('the tags leave with Tags and come back in place, as they were', () => {
    usePreferencesStore.setState({ featureSwitches: { tags: true } })
    show(activityCard(activity))
    turn({})
    expect(sections()).toEqual(['title', 'stats', 'description', 'people', 'linked trail', 'family'])
    expect(words()).not.toContain('Tags')
    turn({ tags: true })
    expect(sections()).toEqual(['title', 'stats', 'description', 'people', 'tags', 'linked trail', 'family'])
  })

  test('a trail and a recording along it have no tags with Tags on', () => {
    usePreferencesStore.setState({ featureSwitches: { tags: true } })
    show(trailCard(trail))
    expect(sections()).toEqual(['title', 'stats', 'description', 'family'])
    show(recordingCard(trail))
    expect(sections()).toEqual(['title', 'ahead', 'description'])
  })

  test("a trail's description leaves with Description, on its card and while recording along it", () => {
    usePreferencesStore.setState({ featureSwitches: { description: false } })
    show(trailCard(trail))
    expect(sections()).toEqual(['title', 'stats', 'family'])
    show(recordingCard(trail))
    expect(sections()).toEqual(['title', 'ahead'])
  })

  test('lead to the linked trail and to an activity of the family', () => {
    show(activityCard(activity))
    press('View linked trail')
    expect(onViewLinkedTrail).toHaveBeenCalledWith(4)
    press('Show Monday on map')
    expect(onSelectActivity).toHaveBeenCalledWith(2)
  })
})

describe('an empty section draws nothing and leaves no gap', () => {
  test('on a trail with no description and no activity: its title, its badges and Stats', () => {
    useActivitiesStore.setState({ activities: [] })
    show(trailCard({ ...trail, description: null }))
    expect(sections()).toEqual(['title', 'stats'])
    expect(blocks()).toBe(3)
  })

  test('on an activity with no description, nobody and no linked trail: the same three', () => {
    show(activityCard({ ...activity, comments: null, people: [] }, null))
    expect(sections()).toEqual(['title', 'stats'])
    expect(blocks()).toBe(3)
  })

  test('on an activity with no tag, with Tags on: no tags block and no gap', () => {
    usePreferencesStore.setState({ featureSwitches: { tags: true } })
    show(activityCard({ ...activity, comments: null, people: [], tags: [] }, null))
    expect(sections()).toEqual(['title', 'stats'])
    expect(blocks()).toBe(3)
  })

  test('on a recording with no trail: its title alone', () => {
    show(recordingCard(null))
    expect(blocks()).toBe(1)
  })
})

describe('the head of the card', () => {
  test('is the elevation graph on the three cards', () => {
    for (const shown of [trailCard(trail), activityCard(activity), recordingCard(trail)]) {
      show(shown)
      layOutGraph()
      expect(graphs()).toBe(1)
      expect(restingHeight()).toBe(94)
    }
  })

  test('keeps its plot drawn when another trail is shown and when a recording along it starts', () => {
    show(trailCard(trail))
    layOutGraph()
    show(trailCard({ ...trail, id: 5 }))
    expect(graphs()).toBe(1)
    show(recordingCard({ ...trail, id: 5 }))
    expect(graphs()).toBe(1)
  })

  test('gives way to the next section that can be it with Elevation off, and comes back with it', () => {
    const along = [
      [trailCard(trail), ['stats', 'title', 'description', 'family'], 81],
      [activityCard(activity), ['stats', 'title', 'description', 'people', 'linked trail', 'family'], 81],
      [recordingCard(trail), ['ahead', 'title', 'description'], 52],
      [recordingCard(null), ['title'], 44],
    ] as const
    for (const [shown, order, height] of along) {
      show(shown)
      turn({ elevation: false })
      layOutGraph()
      expect(graphs()).toBe(0)
      expect(words()).not.toContain('No elevation yet')
      expect(sections()).toEqual(order)
      expect(restingHeight()).toBe(height)
      turn({})
      expect(sections()[0]).toBe('title')
      expect(restingHeight()).toBe(94)
    }
  })

  test('is Stats on a trail with no elevation', () => {
    show(trailCard({ ...trail, geometry: { ...trail.geometry, segments: noAltitude } }))
    expect(sections()).toEqual(['stats', 'title', 'description', 'family'])
    expect(restingHeight()).toBe(81)
  })

  test('grows the open card as it lays out, never the resting one', () => {
    usePreferencesStore.setState({ featureSwitches: { elevation: false } })
    show(activityCard(activity))
    const before = openHeight()
    act(() => {
      for (const node of root.root.findAllByType(View)) node.props.onLayout?.({ nativeEvent: { layout: { width: 328, height: 108 } } })
    })
    expect(restingHeight()).toBe(81)
    // The details' 108 dp, and the 59 dp of the head past its fixed 49.
    expect(openHeight()).toBe(before + 108 + 59)
  })

  test('is an empty graph on a recording with no trail until its first profile, the card resting as high', () => {
    for (const live of [[], noAltitude]) {
      show(recordingCard(null, live))
      layOutGraph()
      expect(words()).toContain('No elevation yet')
      expect(graphs()).toBe(0)
      expect(restingHeight()).toBe(94)
    }
    show(recordingCard(null, segments))
    layOutGraph()
    expect(words()).not.toContain('No elevation yet')
    expect(graphs()).toBe(1)
    expect(restingHeight()).toBe(94)
  })
})

describe('a screen reader', () => {
  const read = (shown: React.JSX.Element, open: boolean) => {
    mockOpen = open
    show(shown)
    return readable()
  }

  beforeEach(() => {
    usePreferencesStore.setState({ featureSwitches: { elevation: false } })
  })

  test('reaches the first row of tiles alone on the collapsed card of an activity, and everything once open', () => {
    const collapsed = read(activityCard(activity), false).filter((text) => /[a-z]{3}/i.test(text))
    expect(collapsed).toEqual(['Distance', 'Duration', 'Average pace'])
    const opened = read(activityCard(activity), true)
    expect(opened).toEqual(expect.arrayContaining(['Distance', 'Elevation gain', 'Elevation loss', 'Sunday', 'Windy']))
  })

  test('reaches the first ahead line alone on the collapsed card of a recording, and everything once open', () => {
    expect(read(recordingCard(trail), false)).toEqual([expect.stringMatching(/^Trail end in/)])
    const opened = read(recordingCard(trail), true)
    expect(opened).toEqual(expect.arrayContaining([expect.stringMatching(/^Trail end in/), expect.stringMatching(/^Next climb in/), 'Along the river']))
  })
})

test('with Elevation off, the route keeps its slope colours and the ahead lines their times', () => {
  const seen = () => [
    routeColouring(root.root.findByType(MapRoute).props.display, lightColors),
    words().filter((text) => / in ~?\d/.test(text)),
  ]
  show(recordingCard(trail))
  const before = seen()
  expect(before.map((part) => part?.length)).toEqual([2, 2])
  turn({ elevation: false })
  expect(seen()).toEqual(before)
})

describe('a section that throws', () => {
  // Stats alone reads a trail's metrics.
  const faulty: Trail = { ...trail, id: 5, metrics: null as never }

  beforeEach(() => {
    // React reports every caught render error to the console too.
    jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  test('leaves the others on the card and writes one warning naming it and the card', () => {
    show(trailCard(faulty))
    expect(sections()).toEqual(['title', 'description'])
    expect(sectionWarnings()).toEqual([['error', 'section failed to render', 'stats', 'trail']])
  })

  test('writes one warning when it was drawn for the subject before', () => {
    show(trailCard(trail))
    show(trailCard(faulty))
    expect(sections()).toEqual(['title', 'description'])
    expect(sectionWarnings()).toHaveLength(1)
  })

  test('as the head, leaves the rest of the card and its resting height, and writes one warning', () => {
    jest.spyOn(graphLook, 'graphLook').mockImplementation(() => {
      throw new Error('no such colour')
    })
    show(trailCard(trail))
    layOutGraph()
    expect(graphs()).toBe(0)
    expect(sections()).toEqual(['title', 'stats', 'description', 'family'])
    expect(restingHeight()).toBe(94)
    expect(sectionWarnings()).toEqual([['error', 'section failed to render', 'elevation-graph', 'trail']])
  })

  test('is tried again when another subject is shown, and when this one is shown again', () => {
    show(trailCard(faulty))
    show(trailCard(trail))
    expect(sections()).toEqual(['title', 'stats', 'description', 'family'])
    expect(sectionWarnings()).toHaveLength(1)
    show(trailCard(faulty))
    expect(sections()).toEqual(['title', 'description'])
    expect(sectionWarnings()).toHaveLength(2)
  })
})
