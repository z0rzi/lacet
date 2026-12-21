jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))

let mockScheme: 'light' | 'dark' = 'light'
jest.mock('../../theme/useTheme', () => ({ useTheme: () => jest.requireActual('../../theme/colors').getColors(mockScheme) }))

let mockAddress: { feature?: string } = {}
jest.mock('expo-router', () => ({ useLocalSearchParams: () => mockAddress, useRouter: () => ({ push: jest.fn() }) }))
jest.mock('../../data/activities', () => ({ activitiesRepository: {} }))
jest.mock('../../data/trails', () => ({ trailsRepository: {} }))
jest.mock('../../features/people/PeoplePage', () => ({ PeoplePage: () => null }))
jest.mock('../../features/tags/TagsPage', () => ({ TagsPage: () => null }))

import { Ionicons } from '@expo/vector-icons'
import { ScrollView, Switch, Text, type LayoutChangeEvent } from 'react-native'
import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer'
import FeaturesScreen from '../../../app/settings/features'
import type { FeatureCode } from '../../features'
import type { FeaturePageCode } from '../../features/components'
import { darkColors, lightColors } from '../../theme/colors'
import { usePreferencesStore } from '../preferencesStore'
import { FeatureList } from '../FeatureList'

let root: ReactTestRenderer
const openPage = jest.fn()
// Elevation, People and Tags have a page, the other features none.
const PAGES: readonly FeatureCode[] = ['elevation', 'people', 'tags']
const hasFeaturePage = (code: FeatureCode): code is FeaturePageCode => PAGES.includes(code)

beforeEach(() => {
  mockScheme = 'light'
  openPage.mockClear()
  usePreferencesStore.setState({ featureSwitches: {} })
  act(() => {
    root = create(<FeatureList hasFeaturePage={hasFeaturePage} openPage={openPage} />)
  })
})

afterEach(() => act(() => root.unmount()))

const texts = () => root.root.findAllByType(Text).map((node) => [node.props.children].flat().join(''))

const switches = (): ReactTestInstance[] => root.root.findAllByType(Switch)

const effortSwitch = () => switches().find((node) => node.props.accessibilityLabel === 'Effort')!

const switchStates = () => switches().map((node) => [node.props.accessibilityLabel, node.props.accessibilityState.checked])

test('a line at the top says the cards and the pill are arranged from the card\'s Edit', () => {
  expect(texts()[0]).toMatch(/cards and the pill.*card's Edit/)
})

test('the features are listed in order, each with its icon, its name and its description', () => {
  const names = ['Time', 'Distance', 'Pace', 'Elevation', 'Ahead', 'Effort', 'Rating', 'Weather', 'Description', 'People', 'Tags']
  expect(texts().filter((text) => names.includes(text))).toEqual(names)
  expect(texts()).toContain('How hard an outing felt, asked when you save it.')
  expect(root.root.findAllByType(Ionicons).map((icon) => icon.props.name)).toEqual([
    'time-outline',
    'footsteps-outline',
    'speedometer-outline',
    'trending-up-outline',
    'chevron-forward',
    'flag-outline',
    'barbell-outline',
    'star-outline',
    'partly-sunny-outline',
    'reader-outline',
    'people-outline',
    'chevron-forward',
    'pricetag-outline',
    'chevron-forward',
  ])
})

test('Elevation, Ahead, Effort, Rating, Weather, Description, People and Tags carry a switch, labelled by the feature, Weather and Tags off by default, and Pace none', () => {
  expect(switchStates()).toEqual([
    ['Elevation', true],
    ['Ahead', true],
    ['Effort', true],
    ['Rating', true],
    ['Weather', false],
    ['Description', true],
    ['People', true],
    ['Tags', false],
  ])
})

test('a switch turns its feature off and on again, at once', () => {
  act(() => {
    effortSwitch().props.onValueChange(false)
  })
  expect(usePreferencesStore.getState().featureSwitches).toEqual({ effort: false })
  expect(switchStates()).toEqual([
    ['Elevation', true],
    ['Ahead', true],
    ['Effort', false],
    ['Rating', true],
    ['Weather', false],
    ['Description', true],
    ['People', true],
    ['Tags', false],
  ])
  act(() => {
    effortSwitch().props.onValueChange(true)
  })
  expect(usePreferencesStore.getState().featureSwitches).toEqual({})
  expect(switchStates()[2]).toEqual(['Effort', true])
})

const switchLook = (node: ReactTestInstance) => ({
  value: node.props.value,
  thumbColor: node.props.thumbColor,
  trackColor: node.props.trackColor,
})

test.each([
  ['light', lightColors],
  ['dark', darkColors],
] as const)('in the %s scheme, a switch wears the theme\'s thumb and track colours, on and off, and shows the stored switch', (name, colors) => {
  mockScheme = name
  act(() => root.update(<FeatureList hasFeaturePage={hasFeaturePage} openPage={openPage} />))
  const tracks = { true: colors.switchTrackOn, false: colors.switchTrackOff }
  expect(switchLook(effortSwitch())).toEqual({ value: true, thumbColor: colors.switchThumbOn, trackColor: tracks })
  act(() => {
    usePreferencesStore.getState().setFeatureOn('effort', false)
  })
  expect(switchLook(effortSwitch())).toEqual({ value: false, thumbColor: colors.switchThumbOff, trackColor: tracks })
})

test('a switch stays the same switch when it is turned, so the platform slides its thumb', () => {
  const before = effortSwitch()
  act(() => {
    before.props.onValueChange(false)
  })
  expect(effortSwitch()).toBe(before)
})

const pressable = (label: string) =>
  root.root.findAll((node) => node.props.accessibilityLabel === label && typeof node.props.onPress === 'function')

test('the People row opens its page from a pressable labelled "Open People", its switch a sibling beside it', () => {
  const [open] = pressable('Open People')
  expect(open.findAllByType(Switch)).toEqual([])
  expect(open.findAllByType(Text).map((node) => node.props.children)).toContain('People')
  act(() => {
    open.props.onPress()
  })
  expect(openPage).toHaveBeenCalledWith('people')
})

test('the People row opens its page with People off too, and its switch still turns it on', () => {
  act(() => {
    usePreferencesStore.getState().setFeatureOn('people', false)
  })
  expect(switchStates()).toContainEqual(['People', false])
  act(() => {
    pressable('Open People')[0].props.onPress()
  })
  expect(openPage).toHaveBeenCalledWith('people')
  act(() => {
    switches().find((node) => node.props.accessibilityLabel === 'People')!.props.onValueChange(true)
  })
  expect(usePreferencesStore.getState().featureSwitches).toEqual({})
})

test('the Tags row opens its page from "Open Tags", with Tags off as it starts, and its switch turns it on', () => {
  expect(switchStates()).toContainEqual(['Tags', false])
  const [open] = pressable('Open Tags')
  expect(open.findAllByType(Switch)).toEqual([])
  act(() => {
    open.props.onPress()
  })
  expect(openPage).toHaveBeenCalledWith('tags')
  act(() => {
    switches().find((node) => node.props.accessibilityLabel === 'Tags')!.props.onValueChange(true)
  })
  expect(usePreferencesStore.getState().featureSwitches).toEqual({ tags: true })
  act(() => {
    pressable('Open Tags')[0].props.onPress()
  })
  expect(openPage).toHaveBeenCalledTimes(2)
})

test('the Elevation row opens its page from "Open Elevation", with Elevation on as it starts and with it off', () => {
  expect(switchStates()).toContainEqual(['Elevation', true])
  act(() => {
    pressable('Open Elevation')[0].props.onPress()
  })
  expect(openPage).toHaveBeenLastCalledWith('elevation')
  act(() => {
    usePreferencesStore.getState().setFeatureOn('elevation', false)
  })
  expect(switchStates()).toContainEqual(['Elevation', false])
  act(() => {
    pressable('Open Elevation')[0].props.onPress()
  })
  expect(openPage).toHaveBeenCalledTimes(2)
  expect(openPage).toHaveBeenLastCalledWith('elevation')
})

test('a feature with no page opens nothing', () => {
  expect(pressable('Open Effort')).toEqual([])
})

describe('the feature the address of the Features page names', () => {
  const scrollTo = jest.fn()
  // Each row 80 dp under the one before it.
  const layOutRows = () =>
    act(() => {
      const rows = root.root.findAll((node) => typeof node.type === 'string' && node.props.onLayout)
      rows.forEach((row, place) => row.props.onLayout({ nativeEvent: { layout: { x: 0, y: 80 * place, width: 328, height: 72 } } } as LayoutChangeEvent))
    })
  const open = (feature?: string) => {
    mockAddress = { feature }
    act(() => root.unmount())
    act(() => {
      root = create(<FeaturesScreen />)
    })
    jest.spyOn(root.root.findByType(ScrollView).instance, 'scrollTo').mockImplementation(scrollTo)
  }

  beforeEach(() => scrollTo.mockClear())

  test('is scrolled to once the rows are laid out, and only then', () => {
    open('ahead')
    expect(scrollTo).not.toHaveBeenCalled()
    layOutRows()
    // Ahead is the fifth row.
    expect(scrollTo).toHaveBeenCalledTimes(1)
    expect(scrollTo).toHaveBeenCalledWith({ y: 320, animated: false })
  })

  test('is not scrolled to again when the rows are laid out anew', () => {
    open('ahead')
    layOutRows()
    layOutRows()
    expect(scrollTo).toHaveBeenCalledTimes(1)
  })

  test.each([undefined, 'altitude', ''])('moves nothing when it is %p', (shown) => {
    open(shown)
    layOutRows()
    expect(scrollTo).not.toHaveBeenCalled()
  })
})
