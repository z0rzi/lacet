jest.mock('../../log', () => ({ logEvent: jest.fn() }))
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({ __esModule: true, default: jest.fn() }))
jest.mock('../../../modules/loading-lace', () => ({ LoadingLace: jest.fn() }))

import { StyleSheet, useColorScheme, View } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { LoadingLace } from '../../../modules/loading-lace'
import { logEvent } from '../../log'
import { getColors } from '../../theme/colors'
import { LoadingScreen } from '../LoadingScreen'

let root: ReactTestRenderer

const open = () =>
  act(() => {
    root = create(<LoadingScreen />)
  })
const laces = () => root.root.findAllByType(LoadingLace).map(({ props }) => props)
const announced = () => root.root.findAllByType(View).filter(({ props }) => props.accessibilityLabel === 'Loading')

beforeEach(() => {
  jest.useFakeTimers()
  jest.clearAllMocks()
  jest.mocked(useColorScheme).mockReturnValue('light')
  jest.mocked(LoadingLace).mockImplementation(() => <></>)
})

afterEach(() => {
  act(() => root.unmount())
  jest.restoreAllMocks()
  jest.useRealTimers()
})

test('hands the lace to Android from its first render, to be drawn after 0.3 s, and keeps no timer of its own', () => {
  open()
  expect(laces()).toHaveLength(1)
  expect(laces()[0].quietMs).toBe(300)
  expect(StyleSheet.flatten(laces()[0].style)).toEqual({ width: 123, height: 123 })
  expect(jest.getTimerCount()).toBe(0)
})

test('leaves nothing when its page replaces it', () => {
  open()
  act(() => root.update(<View />))
  expect(laces()).toEqual([])
  expect(jest.getTimerCount()).toBe(0)
})

test.each([
  ['light', false],
  ['dark', true],
] as const)("in %s mode the lace is that mode's, on the app's normal background", (mode, dark) => {
  jest.mocked(useColorScheme).mockReturnValue(mode)
  open()
  expect(laces()[0].dark).toBe(dark)
  expect(announced()[0].props.style).toContainEqual({ backgroundColor: getColors(mode).background })
})

test('is announced as loading from its first moment', () => {
  open()
  expect(announced()[0].props).toMatchObject({ accessible: true, accessibilityRole: 'progressbar', accessibilityLiveRegion: 'polite' })
})

test('without the native part it is an empty page, still announced as loading, with one warning', () => {
  jest.spyOn(console, 'error').mockImplementation(() => {})
  jest.mocked(LoadingLace).mockImplementation(() => {
    throw new Error('no lace')
  })
  open()
  expect(laces()).toEqual([])
  expect(announced()).toHaveLength(1)
  expect(jest.mocked(logEvent).mock.calls).toEqual([
    ['warn', 'error', 'the loading lace could not be drawn', expect.objectContaining({ message: 'no lace' })],
  ])
})

test('a lace Android could not draw is logged', () => {
  open()
  act(() => {
    laces()[0].onNotDrawn({ nativeEvent: { errorClass: 'NotFoundException' } })
  })
  expect(jest.mocked(logEvent).mock.calls).toEqual([
    ['warn', 'error', 'the loading lace could not be drawn', { errorClass: 'NotFoundException' }],
  ])
})
