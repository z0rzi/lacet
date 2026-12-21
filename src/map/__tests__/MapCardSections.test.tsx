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
jest.mock('expo-router', () => ({ useIsFocused: () => mockFocused, useRouter: () => ({ push: mockPush }) }))
jest.mock('../../recording/appActivity', () => ({
  ...jest.requireActual('../../recording/appActivity'),
  useAppActive: () => true,
}))
// Both read the live position of gorhom's sheet, which its mock does not have.
jest.mock('../useSheetOpen', () => ({ useSheetOpen: () => mockOpen }))
jest.mock('../CardFrame', () => ({ CardFrame: ({ children }: { children: React.ReactNode }) => children }))
// The library drags on the UI thread, which Jest does not have: its list, drawn plain.
jest.mock('react-native-sortables', () => ({
  __esModule: true,
  default: { Grid: jest.requireActual('./support/PlainSortable').PlainSortable, Handle: ({ children }: { children: React.ReactNode }) => children },
  useItemContext: () => ({ gesture: jest.requireActual('react-native-gesture-handler').Gesture.Manual() }),
}))

import { Ionicons } from '@expo/vector-icons'
import BottomSheet from '@gorhom/bottom-sheet'
import { Alert, BackHandler, Dimensions, ScrollView, Text, View, type AlertButton, type HardwareBackPressEvent } from 'react-native'
import Svg from 'react-native-svg'
import { GestureDetector, State, type GestureType } from 'react-native-gesture-handler'
import { fireGestureHandler } from 'react-native-gesture-handler/jest-utils'
import { act, create, type ReactTestInstance, type ReactTestRenderer, type ReactTestRendererJSON } from 'react-test-renderer'
import { CardEditor } from '../../card/CardEditor'
import type { CardLayouts } from '../../card/sections'
import type { Activity, TrackPoint } from '../../data/activities/types'
import type { Trail } from '../../data/trails/types'
import type { Sport } from '../../sport/sport'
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
import { PlainSortable } from './support/PlainSortable'

let mockOpen = false
let mockFocused = true
const mockPush = jest.fn()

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
  | { mode: 'recording'; trail: Trail | null; activity: null; live: TrackPoint[][]; sport: Sport }
  | { mode: 'free'; trail: null; activity: null; live: TrackPoint[][] }

function MapWithCard({ subject }: { subject: Subject }) {
  const { mode, trail: shownTrail, activity: shownActivity, live } = subject
  const display = useRouteDisplay(mode, shownTrail, shownActivity, live)
  const { rest, head, details, leaveEditor } = useMapCard({
    mode,
    trail: shownTrail,
    activity: shownActivity && { ...shownActivity, linkedTrail: shownTrail },
    recordingSport: subject.mode === 'recording' ? subject.sport : null,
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
      <MapInfoSheet mode={mode} rest={rest} head={head} leaveEditor={leaveEditor} onSettled={() => {}}>
        {details}
      </MapInfoSheet>
    </>
  )
}

const trailCard = (shown: Trail) => <MapWithCard subject={{ mode: 'trail', trail: shown, activity: null, live: [] }} />
const activityCard = (shown: Activity, linkedTrail: Trail | null = trail) => (
  <MapWithCard subject={{ mode: 'activity', trail: linkedTrail, activity: shown, live: [] }} />
)
const recordingCard = (along: Trail | null, live: TrackPoint[][] = [], sport: Sport = 'hike') => (
  <MapWithCard subject={{ mode: 'recording', trail: along, activity: null, live, sport }} />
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

// A finger held still on what is drawn there: the long-press nearest to it answers, if one does.
const hold = (node: ReactTestInstance) => {
  const gestureAt = (at: ReactTestInstance | null): GestureType | null => {
    if (!at) return null
    const gesture = at.type === GestureDetector ? (at.props.gesture as GestureType) : null
    return gesture?.handlerName === 'LongPressGestureHandler' ? gesture : gestureAt(at.parent)
  }
  const gesture = gestureAt(node)
  if (gesture) act(() => fireGestureHandler(gesture, [{ state: State.BEGAN }, { state: State.ACTIVE }, { state: State.END }]))
}
const textNode = (shown: RegExp) => root.root.findAllByType(Text).find((node) => shown.test([node.props.children].flat().join('')))!

beforeEach(() => {
  mockOpen = false
  mockFocused = true
  mockPush.mockClear()
  jest.spyOn(Dimensions, 'get').mockReturnValue({ width: 360, height: 800, scale: 2, fontScale: 1 })
  jest.mocked(logEvent).mockClear()
  usePreferencesStore.setState({ featureSwitches: {}, cardLayouts: {} })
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
  test('on a trail with no description and no activity: its title, its badges, Stats and Edit', () => {
    useActivitiesStore.setState({ activities: [] })
    show(trailCard({ ...trail, description: null }))
    expect(sections()).toEqual(['title', 'stats'])
    expect(blocks()).toBe(4)
  })

  test('on an activity with no description, nobody and no linked trail: the same four', () => {
    show(activityCard({ ...activity, comments: null, people: [] }, null))
    expect(sections()).toEqual(['title', 'stats'])
    expect(blocks()).toBe(4)
  })

  test('on an activity with no tag, with Tags on: no tags block and no gap', () => {
    usePreferencesStore.setState({ featureSwitches: { tags: true } })
    show(activityCard({ ...activity, comments: null, people: [], tags: [] }, null))
    expect(sections()).toEqual(['title', 'stats'])
    expect(blocks()).toBe(4)
  })

  test('on a recording with no trail: its title and Edit', () => {
    show(recordingCard(null))
    expect(blocks()).toBe(2)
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
      [recordingCard(trail), ['ahead', 'title', 'description'], 76],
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

describe('a card arranged by the walker', () => {
  const arrange = (cardLayouts: CardLayouts) =>
    act(() => {
      usePreferencesStore.setState({ cardLayouts })
    })

  test('shows the head, the order and the sections kept of its stored layout', () => {
    show(activityCard(activity))
    arrange({
      hike: { activity: { head: 'stats', sections: ['linked-activities', 'elevation-graph', 'people', 'tags'], hidden: ['description'] } },
    })
    layOutGraph()
    expect(sections()).toEqual(['stats', 'title', 'linked trail', 'family', 'people'])
    expect(restingHeight()).toBe(81)
    expect(graphs()).toBe(1)
    arrange({})
    expect(sections()).toEqual(['title', 'stats', 'description', 'people', 'linked trail', 'family'])
    expect(restingHeight()).toBe(94)
  })

  test('is arranged for its own sport and card alone', () => {
    const arranged: CardLayouts = {
      run: { activity: { head: 'stats', sections: ['elevation-graph', 'people', 'tags', 'linked-activities'], hidden: ['description'] } },
      hike: { recording: { head: 'ahead', sections: ['elevation-graph'], hidden: ['description'] } },
    }
    show(activityCard(activity))
    arrange(arranged)
    expect(sections()).toEqual(['title', 'stats', 'description', 'people', 'linked trail', 'family'])
    show(activityCard({ ...activity, sport: 'run' }))
    expect(sections()).toEqual(['stats', 'title', 'people', 'linked trail', 'family'])
    show(recordingCard(trail))
    expect(sections()).toEqual(['ahead', 'title'])
    expect(restingHeight()).toBe(76)
  })

  test('rests on its pip row and still opens with every section that can be its head hidden or out', () => {
    usePreferencesStore.setState({ featureSwitches: { elevation: false } })
    show(recordingCard(trail))
    arrange({ hike: { recording: { head: 'elevation-graph', sections: ['description'], hidden: ['ahead'] } } })
    expect(sections()).toEqual(['title', 'description'])
    expect(restingHeight()).toBe(44)
    expect(openHeight()).toBeGreaterThan(44)
  })
})

describe('the Edit line', () => {
  test('is the last thing on the three cards, and on one with no section to show under its title', () => {
    for (const shown of [trailCard(trail), activityCard(activity), recordingCard(trail), activityCard({ ...activity, comments: null, people: [] }, null)]) {
      show(shown)
      expect(words().at(-1)).toBe('Edit')
    }
    turn({ description: false })
    show(recordingCard(null))
    expect(sections()).toEqual(['title'])
    expect(words().at(-1)).toBe('Edit')
  })
})

describe('a card being edited', () => {
  // What the editor shows, from its first line down, each row with its controls.
  const controls = ['star', 'star-outline', 'eye-outline', 'eye-off-outline']
  const rows = () => {
    const lines: string[] = []
    const read = (node: ReactTestInstance | string) => {
      if (typeof node === 'string') lines.push(node)
      else if (node.type === Ionicons) {
        if (controls.includes(node.props.name)) lines[lines.length - 1] += ` ${node.props.name}`
      } else node.children.forEach(read)
    }
    read(root.root.findByType(CardEditor))
    return lines
  }

  const edit = (shown: React.JSX.Element) => {
    mockOpen = true
    show(shown)
    press('Edit')
  }

  test("names the card and its sport's title form, a trail's being its intended sport", () => {
    edit(activityCard({ ...activity, sport: 'run' }))
    expect(rows()[0]).toBe('Editing the activity card for Running')
    edit(trailCard({ ...trail, sport: 'trail-run' }))
    expect(rows()[0]).toBe('Editing the trail card for Trail running')
    edit(recordingCard(trail, [], 'ride'))
    expect(rows()[0]).toBe('Editing the recording card for Riding')
  })

  test('is its editor alone under the head: the head, the shown sections, the hidden ones, the ways out', () => {
    usePreferencesStore.setState({
      cardLayouts: {
        hike: { activity: { head: 'elevation-graph', sections: ['people', 'stats', 'description', 'tags'], hidden: ['linked-activities'] } },
      },
    })
    edit(activityCard({ ...activity, comments: null }))
    layOutGraph()
    expect(graphs()).toBe(1)
    expect(sections()).toEqual([])
    expect(rows()).toEqual([
      'Editing the activity card for Hiking',
      'Done',
      'Elevation graph star',
      'Who was there eye-outline',
      'Stats star-outline eye-outline',
      'Description eye-outline',
      'Hidden',
      'Linked activities eye-off-outline',
      'More features in Settings',
      'Reset the activity card for Hiking',
    ])
  })

  test('has no Hidden heading with nothing hidden that could show, and no row for a head it has not', () => {
    usePreferencesStore.setState({
      featureSwitches: { elevation: false },
      cardLayouts: { hike: { recording: { head: 'elevation-graph', sections: ['description'], hidden: ['ahead'] } } },
    })
    edit(recordingCard(null))
    expect(rows().slice(2, -2)).toEqual(['Description eye-outline'])
  })

  const listed = () => rows().slice(2, -2)
  const editing = () => root.root.findAllByType(CardEditor).length === 1
  const labelled = (label: string) => root.root.findAll((node) => node.props.accessibilityLabel === label)
  // What a screen reader is offered on a row, and what it does.
  const moves = (name: string) =>
    labelled(name).filter((node) => typeof node.type === 'string').flatMap((node) => node.props.accessibilityActions ?? []).map(({ label }: { label: string }) => label)
  const move = (name: string, label: string) => {
    const [row] = labelled(name).filter((node) => node.props.onAccessibilityAction)
    const { name: actionName } = row.props.accessibilityActions.find((action: { label: string }) => action.label === label)
    act(() => {
      row.props.onAccessibilityAction({ nativeEvent: { actionName } })
    })
  }

  test('hides a section, last of the hidden ones, and shows it again, last of the others', () => {
    edit(activityCard(activity))
    press('Hide Stats')
    press('Hide Description')
    expect(listed()).toEqual([
      'Elevation graph star', 'Who was there eye-outline', 'Linked activities eye-outline',
      'Hidden', 'Stats eye-off-outline', 'Description eye-off-outline',
    ])
    press('Show Stats')
    expect(listed()).toEqual([
      'Elevation graph star', 'Who was there eye-outline', 'Linked activities eye-outline', 'Stats star-outline eye-outline',
      'Hidden', 'Description eye-off-outline',
    ])
    press('Done')
    expect(sections()).toEqual(['title', 'people', 'linked trail', 'family', 'stats'])
  })

  test('changes its head above the editor as soon as another section is starred, the old one leading the others', () => {
    edit(activityCard(activity))
    layOutGraph()
    expect(graphs()).toBe(1)
    press('Star Stats')
    expect(graphs()).toBe(0)
    expect(sections()).toEqual(['stats'])
    expect(restingHeight()).toBe(81)
    expect(listed().slice(0, 3)).toEqual(['Stats star', 'Elevation graph star-outline eye-outline', 'Description eye-outline'])
    press('Done')
    expect(sections()).toEqual(['stats', 'title', 'description', 'people', 'linked trail', 'family'])
  })

  test('moves a section up and down for a screen reader, each only where it can go', () => {
    edit(activityCard(activity))
    expect(labelled('Elevation graph, starred')).not.toEqual([])
    expect(['Stats', 'Who was there', 'Linked activities', 'Elevation graph, starred'].map(moves)).toEqual([
      ['Move down'], ['Move up', 'Move down'], ['Move up'], [],
    ])
    move('Who was there', 'Move up')
    move('Stats', 'Move down')
    press('Done')
    expect(sections()).toEqual(['title', 'people', 'stats', 'description', 'linked trail', 'family'])
  })

  const handles = () =>
    root.root
      .findAll((node) => typeof node.type === 'string' && /^Drag /.test(node.props.accessibilityLabel ?? ''))
      .map((node) => node.props.accessibilityLabel)

  test('has a handle named after its section on each shown row, none on the head nor on a hidden one', () => {
    edit(activityCard(activity))
    press('Hide Description')
    expect(handles()).toEqual(['Drag Stats', 'Drag Who was there', 'Drag Linked activities'])
    press('Star Stats')
    expect(handles()).toEqual(['Drag Elevation graph', 'Drag Who was there', 'Drag Linked activities'])
  })

  describe('dragged', () => {
    // Lets go of the row at one place over another, both counted among the rows that can be dragged.
    const drop = (from: number, to: number) =>
      act(() => {
        const { data, onDragEnd } = root.root.findByType(PlainSortable).props
        const order = data.filter((_: string, place: number) => place !== from)
        order.splice(to, 0, data[from])
        onDragEnd({ key: data[from], fromIndex: from, toIndex: to, data: from === to ? data : order })
      })
    const changes = () => jest.mocked(logEvent).mock.calls.filter(([, , message]) => message === 'card layout changed')

    test('keeps the order a row is dropped in, as one change, and the card shows it', () => {
      edit(activityCard(activity))
      drop(0, 2)
      expect(listed()).toEqual([
        'Elevation graph star', 'Description eye-outline', 'Who was there eye-outline', 'Stats star-outline eye-outline',
        'Linked activities eye-outline',
      ])
      expect(changes().map(([, , , detail]) => detail)).toEqual([
        { card: 'activity', sport: 'hike', change: 'move', section: 'stats' },
      ])
      press('Done')
      expect(sections()).toEqual(['title', 'description', 'people', 'stats', 'linked trail', 'family'])
    })

    test('stores nothing for a row dropped where it was', () => {
      edit(activityCard(activity))
      drop(1, 1)
      expect(usePreferencesStore.getState().cardLayouts).toEqual({})
      expect(changes()).toEqual([])
    })
  })

  test('lists the section of a feature turned on from the Features page, the editor still there', () => {
    const snap = jest.spyOn(BottomSheet.prototype, 'snapToIndex')
    edit(activityCard(activity))
    snap.mockClear()
    press('More features in Settings')
    expect(mockPush).toHaveBeenCalledWith('/settings/features')
    expect(listed()).not.toContain('Tags eye-outline')
    mockFocused = false
    show(activityCard(activity))
    turn({ tags: true })
    mockFocused = true
    show(activityCard(activity))
    expect(snap).not.toHaveBeenCalled()
    expect(listed()).toEqual([
      'Elevation graph star', 'Stats star-outline eye-outline', 'Description eye-outline', 'Who was there eye-outline',
      'Tags eye-outline', 'Linked activities eye-outline',
    ])
  })

  describe('resets', () => {
    const alert = () => jest.mocked(Alert.alert).mock.lastCall as [string, string, AlertButton[]]
    const resetLine = () => labelled('Reset the activity card for Hiking').find((node) => node.props.onPress)!
    const answer = (text: string) =>
      act(() => {
        alert()[2].find((button) => button.text === text)!.onPress?.()
      })

    beforeEach(() => {
      jest.spyOn(Alert, 'alert').mockImplementation(() => {})
    })

    test('once it is confirmed, this card for this sport and no other', () => {
      const others: CardLayouts = {
        hike: { trail: { head: 'stats', sections: ['elevation-graph', 'description', 'linked-activities'], hidden: [] } },
        run: { activity: { head: 'stats', sections: ['elevation-graph', 'description', 'people', 'tags', 'linked-activities'], hidden: [] } },
      }
      usePreferencesStore.setState({ cardLayouts: others })
      edit(activityCard(activity))
      press('Hide Stats')
      press('Reset the activity card for Hiking')
      expect(alert()[0]).toBe('Reset the activity card for Hiking?')
      answer('Cancel')
      expect(listed()).toContain('Stats eye-off-outline')
      answer('Reset')
      expect(listed()).toEqual([
        'Elevation graph star', 'Stats star-outline eye-outline', 'Description eye-outline', 'Who was there eye-outline',
        'Linked activities eye-outline',
      ])
      expect(usePreferencesStore.getState().cardLayouts).toEqual(others)
    })

    test('only while it is arranged otherwise than its defaults', () => {
      edit(activityCard(activity))
      expect(resetLine().props.disabled).toBe(true)
      press('Hide Linked activities')
      expect(resetLine().props.disabled).toBe(false)
      press('Show Linked activities')
      expect(resetLine().props.disabled).toBe(true)
    })
  })

  describe('is left', () => {
    let backPressed: (() => void)[]
    const back = () =>
      act(() => {
        backPressed.at(-1)!()
      })
    const settle = (index: number) =>
      act(() => {
        root.root.findByType(SheetMotion).props.onSettled(index)
      })

    beforeEach(() => {
      backPressed = []
      jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_, handler) => {
        const pressed = () => void handler({} as HardwareBackPressEvent)
        backPressed.push(pressed)
        return { remove: () => void backPressed.splice(backPressed.indexOf(pressed), 1) }
      })
    })

    test('by Done and by back, the card still open, and a second back collapses it', () => {
      const snap = jest.spyOn(BottomSheet.prototype, 'snapToIndex')
      edit(activityCard(activity))
      snap.mockClear()
      press('Done')
      expect(editing()).toBe(false)
      press('Edit')
      back()
      expect(editing()).toBe(false)
      expect(snap).not.toHaveBeenCalled()
      back()
      expect(snap.mock.calls).toEqual([[0]])
    })

    test('when the card comes to rest collapsed, not when it does open', () => {
      edit(activityCard(activity))
      settle(1)
      expect(editing()).toBe(true)
      settle(0)
      expect(editing()).toBe(false)
    })

    test.each([
      ['another subject', () => activityCard({ ...activity, id: 9 }), () => activityCard(activity)],
      ['another sport', () => activityCard({ ...activity, sport: 'run' }), () => activityCard(activity)],
      ['another mode', () => trailCard(trail), () => activityCard(activity)],
      ['nothing', () => <MapWithCard subject={{ mode: 'free', trail: null, activity: null, live: [] }} />, () => activityCard(activity)],
    ])('for %s, and stays left when the first is shown again', (_, other, first) => {
      edit(first())
      show(other())
      expect(editing()).toBe(false)
      show(first())
      expect(editing()).toBe(false)
    })

    test('not by a change of the same subject', () => {
      edit(activityCard(activity))
      show(activityCard({ ...activity, comments: 'Sunny' }, null))
      expect(editing()).toBe(true)
    })
  })

  test('opens at its top, its scroll not the one the details were left in', () => {
    mockOpen = true
    show(activityCard(activity))
    const scrolled = root.root.findByType(ScrollView).instance
    press('Edit')
    expect(root.root.findByType(ScrollView).instance).not.toBe(scrolled)
  })
})

describe('a long-press on a section', () => {
  const opened = () => mockPush.mock.calls.map(([address]) => address)

  beforeEach(() => {
    mockOpen = true
    usePreferencesStore.setState({ featureSwitches: { tags: true } })
  })

  test("opens its feature's own page, as the head or under the title", () => {
    show(activityCard(activity))
    layOutGraph()
    hold(root.root.findByType(Svg))
    hold(textNode(/^Ana, Ben$/))
    hold(textNode(/^snow, sunrise$/))
    expect(opened()).toEqual(['/settings/elevation', '/settings/people', '/settings/tags'])
    mockPush.mockClear()
    press('Edit')
    press('Star Stats')
    press('Done')
    layOutGraph()
    expect(sections()[0]).toBe('stats')
    hold(root.root.findByType(Svg))
    expect(opened()).toEqual(['/settings/elevation'])
  })

  test("opens the Features page at its feature's row when the feature has no page", () => {
    show(activityCard(activity))
    hold(textNode(/^Windy$/))
    expect(opened()).toEqual(['/settings/features?feature=description'])
    mockPush.mockClear()
    show(recordingCard(trail))
    hold(textNode(/^Trail end/))
    hold(textNode(/^Along the river$/))
    expect(opened()).toEqual(['/settings/features?feature=ahead', '/settings/features?feature=description'])
  })

  test('opens nothing on Stats nor on the linked activities, which still answer a tap', () => {
    show(activityCard(activity))
    hold(textNode(/^Elevation loss$/))
    hold(textNode(/^View linked trail: /))
    hold(textNode(/^Completed 1×$/))
    expect(opened()).toEqual([])
    onSelectActivity.mockClear()
    press('Show Monday on map')
    expect(onSelectActivity).toHaveBeenCalledWith(2)
  })

  test('opens from a recording with no elevation yet, its card as it was on the way back', () => {
    const snap = jest.spyOn(BottomSheet.prototype, 'snapToIndex')
    show(recordingCard(null))
    snap.mockClear()
    hold(textNode(/^No elevation yet$/))
    expect(opened()).toEqual(['/settings/elevation'])
    expect(snap).not.toHaveBeenCalled()
  })

  test("in the editor, opens the same from a row's name, shown, starred or hidden, and the editor stays", () => {
    const snap = jest.spyOn(BottomSheet.prototype, 'snapToIndex')
    show(activityCard(activity))
    press('Edit')
    press('Hide Tags')
    snap.mockClear()
    const rowName = (name: string) =>
      root.root.findByType(CardEditor).findAllByType(Text).find((node) => node.props.children === name)!
    for (const name of ['Elevation graph', 'Description', 'Who was there', 'Stats', 'Linked activities', 'Tags']) hold(rowName(name))
    expect(opened()).toEqual(['/settings/elevation', '/settings/features?feature=description', '/settings/people', '/settings/tags'])
    expect(snap).not.toHaveBeenCalled()
    expect(root.root.findAllByType(CardEditor)).toHaveLength(1)
  })

  test('in the editor, opens from the blank ends of the rows with no handle', () => {
    show(activityCard(activity))
    press('Edit')
    press('Hide Description')
    const lastOf = (row: ReactTestInstance) => row.findAll((node) => typeof node.type === 'string').filter((node) => node.children.length === 0).at(-1)!
    const [head] = root.root.findAll((node) => node.props.accessibilityLabel === 'Elevation graph, starred' && typeof node.type === 'string')
    hold(lastOf(head))
    const [eye] = root.root.findAll((node) => node.props.accessibilityLabel === 'Show Description' && typeof node.type === 'string')
    const rowOf = (node: ReactTestInstance): ReactTestInstance =>
      typeof node.type === 'string' && node.findAllByType(Text).some((text) => text.props.children === 'Description') ? node : rowOf(node.parent!)
    hold(lastOf(rowOf(eye)))
    expect(opened()).toEqual(['/settings/elevation', '/settings/features?feature=description'])
  })

  test("in the editor, opens nothing from a row's star, eye or handle", () => {
    usePreferencesStore.setState({
      cardLayouts: { hike: { activity: { head: 'stats', sections: ['elevation-graph', 'people', 'tags', 'linked-activities'], hidden: ['description'] } } },
    })
    show(activityCard(activity))
    press('Edit')
    for (const label of ['Star Elevation graph', 'Hide Elevation graph', 'Drag Elevation graph', 'Show Description']) {
      const [control] = root.root.findAll((node) => node.props.accessibilityLabel === label && typeof node.type === 'string')
      hold(control)
    }
    expect(opened()).toEqual([])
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

  test('reaches both ahead lines alone on the collapsed card of a recording, and everything once open', () => {
    expect(read(recordingCard(trail), false)).toEqual([expect.stringMatching(/^Trail end in/), expect.stringMatching(/^Next climb in/)])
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
