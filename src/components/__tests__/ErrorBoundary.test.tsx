jest.mock('../../log', () => ({ logEvent: jest.fn() }))

import { Text } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { logEvent } from '../../log'
import { RootErrorBoundary } from '../ErrorBoundary'

let fault: Error | null
function Screen() {
  if (fault) throw fault
  return <Text>The app</Text>
}

let root: ReactTestRenderer
const texts = () => root.root.findAllByType(Text).map((node) => node.props.children)

beforeEach(() => {
  // React reports every caught render error to the console too.
  jest.spyOn(console, 'error').mockImplementation(() => {})
  jest.mocked(logEvent).mockClear()
  fault = new Error('no such trail')
  act(() => {
    root = create(
      <RootErrorBoundary>
        <Screen />
      </RootErrorBoundary>,
    )
  })
})

afterEach(() => {
  act(() => root.unmount())
  jest.restoreAllMocks()
})

test('a screen that throws gives way to its message, and the log keeps where it came from', () => {
  expect(texts()).toEqual(['Something went wrong', 'no such trail', 'Try again'])
  expect(jest.mocked(logEvent).mock.calls).toEqual([
    [
      'error',
      'error',
      'error boundary caught a render error',
      { message: 'no such trail', stack: fault!.stack, componentStack: expect.any(String) },
    ],
  ])
})

test('"Try again" draws the screen again', () => {
  fault = null
  const [tryAgain] = root.root.findAll((node) => node.props.accessibilityLabel === 'Try again' && node.props.onPress)
  act(() => {
    tryAgain.props.onPress()
  })
  expect(texts()).toEqual(['The app'])
})
