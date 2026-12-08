jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))
jest.mock('react-native-keyboard-controller', () => ({ KeyboardAwareScrollView: jest.requireActual('react-native').View }))

import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer'
import type { Sport } from '../../sport/sport'
import { TrailForm } from '../TrailForm'

const METRICS = { distanceMeters: 1200, elevationGainMeters: 80, elevationLossMeters: 75 }

function form(initialSport: Sport) {
  return (
    <TrailForm
      metrics={METRICS}
      initialName="Ridge"
      initialDifficulty={null}
      initialSport={initialSport}
      initialDescription=""
      submitLabel="I'm done"
      onSubmit={async () => {}}
    />
  )
}

// The Sport row's chips, as the components that render them.
function sportChips(root: ReactTestRenderer): ReactTestInstance[] {
  return root.root.findAll(
    (node) => typeof node.type !== 'string' && String(node.props.accessibilityLabel).startsWith('Sport ') && node.props.onPress !== undefined,
    { deep: false },
  )
}

function selectedSports(root: ReactTestRenderer): string[] {
  return sportChips(root).filter((chip) => chip.props.accessibilityState.selected).map((chip) => chip.props.accessibilityLabel)
}

let root: ReactTestRenderer

afterEach(() => act(() => root.unmount()))

test('the form opens on the sport it is offered, and follows it until a sport is chosen', () => {
  act(() => {
    root = create(form('hike'))
  })
  expect(selectedSports(root)).toEqual(['Sport Hike'])
  act(() => root.update(form('run')))
  expect(selectedSports(root)).toEqual(['Sport Run'])
})

test('the sport chosen on the form stays when the offered one changes', () => {
  act(() => {
    root = create(form('hike'))
  })
  const ride = sportChips(root).find((chip) => chip.props.accessibilityLabel === 'Sport Ride')!
  act(() => {
    ride.props.onPress()
  })
  act(() => root.update(form('run')))
  expect(selectedSports(root)).toEqual(['Sport Ride'])
})
