jest.mock('../../../log', () => ({ ...jest.requireActual('../../../log/errorClass'), logEvent: jest.fn() }))
jest.mock('../../../theme/useTheme', () => ({ useTheme: () => jest.requireActual('../../../theme/colors').getColors('light') }))

import { Text } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { usePreferencesStore } from '../../../settings/preferencesStore'
import { ElevationPage } from '../ElevationPage'

let root: ReactTestRenderer

beforeEach(() => {
  usePreferencesStore.setState({ elevationSmoothingMeters: 100 })
  act(() => {
    root = create(<ElevationPage />)
  })
})

afterEach(() => act(() => root.unmount()))

const texts = () => root.root.findAllByType(Text).map((node) => node.props.children)

const chips = () =>
  root.root.findAll(
    (node) => typeof node.props.onPress === 'function' && node.props.accessibilityState?.selected !== undefined,
    { deep: false },
  )

const selected = () => chips().filter((chip) => chip.props.accessibilityState.selected).map((chip) => chip.props.accessibilityLabel)

test('a line says what the smoothing acts on', () => {
  expect(texts()).toContain('Evens out the slope colours of the elevation graph and the route.')
})

test('the smoothing is off or one of the presets in metres, each labelled for a screen reader', () => {
  expect(texts()).toEqual(expect.arrayContaining(['Elevation smoothing', 'Off', '25 m', '50 m', '100 m', '200 m']))
  expect(chips().map((chip) => chip.props.accessibilityLabel)).toEqual([
    'Smoothing off',
    'Smoothing 25 m',
    'Smoothing 50 m',
    'Smoothing 100 m',
    'Smoothing 200 m',
  ])
})

test('the stored smoothing is the one selected, and a choice replaces it', () => {
  expect(selected()).toEqual(['Smoothing 100 m'])
  act(() => {
    chips()[0].props.onPress()
  })
  expect(usePreferencesStore.getState().elevationSmoothingMeters).toBe(0)
  expect(selected()).toEqual(['Smoothing off'])
})
