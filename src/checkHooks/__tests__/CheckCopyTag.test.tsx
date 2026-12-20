let mockSide: 'owner' | 'copy'
let mockInsets: () => { top: number }
jest.mock('../../data/side/openedSide', () => ({
  openedSide: {
    get name() {
      return mockSide
    },
  },
}))
jest.mock('../takePhoneBack', () => ({ takePhoneBack: jest.fn(async () => {}) }))
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => mockInsets() }))
jest.mock('../../log', () => ({ logEvent: jest.fn() }))

import { StyleSheet, Text, View } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { logEvent } from '../../log'
import { CheckCopyTag } from '../CheckCopyTag'
import { takePhoneBack } from '../takePhoneBack'

let root: ReactTestRenderer

beforeEach(() => {
  jest.clearAllMocks()
  mockSide = 'copy'
  mockInsets = () => ({ top: 24 })
})
afterEach(() => act(() => root.unmount()))

const draw = () =>
  act(() => {
    root = create(<CheckCopyTag />)
  })
const button = () => root.root.findAll(({ props }) => props.accessibilityLabel === 'Back to my data' && props.onPress !== undefined)[0]
const texts = () => root.root.findAllByType(Text).map(({ props }) => props.children as unknown)

test('on the copy it reads "Check copy", with the button "Back to my data"', () => {
  draw()
  expect(texts()).toEqual(expect.arrayContaining(['Check copy', 'Back to my data']))
  expect(button().props).toMatchObject({ accessibilityRole: 'button', accessibilityLabel: 'Back to my data' })
})

test("on the owner's data nothing is drawn", () => {
  mockSide = 'owner'
  draw()
  expect(root.toJSON()).toBeNull()
})

test('a tap takes the phone back at once', () => {
  draw()
  act(() => {
    button().props.onPress()
  })
  expect(takePhoneBack).toHaveBeenCalledWith('tag')
})

test('it floats over the screen, at its top, and lets the touches beside it through', () => {
  draw()
  const { style, pointerEvents } = root.root.findAllByType(View)[0].props
  expect(StyleSheet.flatten(style)).toMatchObject({ position: 'absolute', top: 24 })
  expect(pointerEvents).toBe('box-none')
})

test('when it cannot be drawn, the rest of the app goes on, the copy is still named and the log says why', () => {
  mockInsets = () => {
    throw new Error('no insets')
  }
  const silenced = jest.spyOn(console, 'error').mockImplementation(() => {})
  draw()
  silenced.mockRestore()
  expect(texts()).toEqual(['Check copy'])
  expect(logEvent).toHaveBeenCalledWith('error', 'error', 'the check copy tag was not drawn', expect.objectContaining({ message: 'no insets' }))
})
