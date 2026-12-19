jest.mock('../../theme/useTheme', () => ({ useTheme: () => jest.requireActual('../../theme/colors').getColors('light') }))

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }))

import { Text } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import SettingsHome from '../../../app/settings'

let root: ReactTestRenderer

beforeEach(() => {
  act(() => {
    root = create(<SettingsHome />)
  })
})

afterEach(() => act(() => root.unmount()))

test('the Settings home holds its rows and nothing else', () => {
  const texts = root.root.findAllByType(Text).map((node) => [node.props.children].flat().join(''))
  // An icon is a text too, its glyph no letter.
  expect(texts.filter((text) => /\p{L}/u.test(text))).toEqual(['Features', 'Offline maps', 'Debug log'])
})
