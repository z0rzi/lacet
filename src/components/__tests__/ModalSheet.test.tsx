jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'))
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default)

import { createRef } from 'react'
import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { ScrollView, Text } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { ModalSheet } from '../ModalSheet'

let root: ReactTestRenderer

afterEach(() => act(() => root.unmount()))

// With the keyboard open, a scroll view left as it is takes a tap outside the focused box to close
// the keyboard, and the button tapped never hears it; told "handled", it lets the button have it.
test('a control in the sheet takes a tap with the keyboard open', () => {
  act(() => {
    root = create(
      <ModalSheet ref={createRef<BottomSheetModal>()} title="Rename">
        <Text>body</Text>
      </ModalSheet>,
    )
  })
  expect(root.root.findByType(ScrollView).props.keyboardShouldPersistTaps).toBe('handled')
})
