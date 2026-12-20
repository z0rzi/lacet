jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'))
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default)

import { createRef } from 'react'
import { BottomSheetModal } from '@gorhom/bottom-sheet'
import { ScrollView, Text } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { ModalSheet } from '../ModalSheet'
import { SHEET_SPRING } from '../sheetSpring'

let root: ReactTestRenderer

beforeEach(() =>
  act(() => {
    root = create(
      <ModalSheet ref={createRef<BottomSheetModal>()} title="Rename">
        <Text>body</Text>
      </ModalSheet>,
    )
  }),
)

afterEach(() => act(() => root.unmount()))

// With the keyboard open, a scroll view left as it is takes a tap outside the focused box to close
// the keyboard, and the button tapped never hears it; told "handled", it lets the button have it.
test('a control in the sheet takes a tap with the keyboard open', () => {
  expect(root.root.findByType(ScrollView).props.keyboardShouldPersistTaps).toBe('handled')
})

// Left as it is, a sheet raised for the keyboard stays raised once the keyboard is gone, with an empty
// band the keyboard's height under its content.
test('the sheet comes back down when the keyboard closes', () => {
  expect(root.root.findByType(BottomSheetModal).props.keyboardBlurBehavior).toBe('restore')
})

test('the sheet moves on the spring every sheet shares', () => {
  expect(root.root.findByType(BottomSheetModal).props.animationConfigs).toBe(SHEET_SPRING)
  expect(SHEET_SPRING).toEqual({
    damping: 500,
    stiffness: 1000,
    mass: 3,
    overshootClamping: true,
    energyThreshold: 1e-6,
  })
})
