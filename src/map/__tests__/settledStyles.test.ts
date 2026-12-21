// The map card stands where its animated styles put it. Reanimated hands those to React once they settle, on a
// timer that has to run for as long as an animated view is on screen: stopped and started again, it can lose the
// card. That needs Reanimated 4.5.3 or later. Expo recommends 4.5.1 for SDK 57, so package.json excludes it from
// `expo install` (`expo.install.exclude`), until an SDK recommends 4.5.3 or later.
// Jest's setup puts a mock in the library's place, so this asks for its `src`.
jest.mock('react-native-reanimated/src/ReanimatedModule', () => ({ ReanimatedModule: { getSettledUpdates: jest.fn(() => []) } }))

const { ReanimatedModule } = jest.requireMock('react-native-reanimated/src/ReanimatedModule')
const { PropsRegistryGarbageCollector: collector } = jest.requireActual('react-native-reanimated/src/PropsRegistryGarbageCollector')

const CARD = 1
const DETECTED = 2
const ONE_READ_MS = 500

const view = () => ({ _syncStylePropsBackToReact: jest.fn() })

beforeEach(() => jest.useFakeTimers())
afterEach(() => jest.useRealTimers())

// A gesture detector and the animated view it wraps are two components on one native view.
test('the card still hands its settled style to React once a gesture detector has left the screen', () => {
  const card = view()
  collector.registerView(CARD, card)
  collector.registerView(DETECTED, view())
  collector.registerView(DETECTED, view())
  collector.unregisterView(DETECTED)
  collector.unregisterView(DETECTED)

  ReanimatedModule.getSettledUpdates.mockReturnValue([{ viewTag: CARD, styleProps: { height: 640 } }])
  jest.advanceTimersByTime(ONE_READ_MS)

  expect(card._syncStylePropsBackToReact).toHaveBeenCalledWith({ height: 640 })
  collector.unregisterView(CARD)
})
