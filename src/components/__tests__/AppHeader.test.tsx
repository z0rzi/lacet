jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default)
jest.mock('../useGoBackOrHome', () => ({ useGoBackOrHome: () => () => {} }))
jest.mock('../../recording/RecordingBanner', () => ({ RecordingBanner: () => null }))

import { Text } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { AppHeader } from '../AppHeader'
import { IconButton } from '../IconButton'
import { HeaderIcon } from '../HeaderAction'
import { lightColors } from '../../theme/colors'

let root: ReactTestRenderer

afterEach(() => act(() => root.unmount()))

function header(options: object) {
  // The header reads its options and the route's name alone; the rest of a navigator's props is not built.
  const props = { options, route: { name: 'activity/save', key: 'save' }, navigation: {}, back: undefined } as any
  return <AppHeader {...props} recordingBanner={false} />
}

test("a screen's headerRight is drawn on the title's line, right of the title, in Back's size and colour", () => {
  const action = () => <HeaderIcon icon="save-outline" accessibilityLabel="Save" onPress={() => {}} />
  act(() => {
    root = create(header({ title: 'Save activity', headerRight: action }))
  })
  const title = root.root.find((node) => node.type === Text && node.props.accessibilityRole === 'header')
  const order = title.parent!.children.map((child) =>
    typeof child === 'string' ? child : child === title ? 'title' : child.props.accessibilityLabel,
  )
  expect(order).toEqual(['Back', 'title', 'Save'])
  const looks = root.root.findAllByType(IconButton).map(({ props }) => ({ size: props.size, color: props.color }))
  expect(looks).toEqual([
    { size: 24, color: lightColors.onSurface },
    { size: 24, color: lightColors.onSurface },
  ])
})

test('a screen with no headerRight has the back button and the title alone', () => {
  act(() => {
    root = create(header({ title: 'Settings' }))
  })
  expect(root.root.findAllByType(IconButton).map((icon) => icon.props.accessibilityLabel)).toEqual(['Back'])
})
