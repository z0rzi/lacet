jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))
jest.mock('react-native-keyboard-controller', () => ({ KeyboardAwareScrollView: jest.requireActual('react-native').View }))

import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { chips, selectedChips } from '../../components/__tests__/support/chips'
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

let root: ReactTestRenderer

afterEach(() => act(() => root.unmount()))

test('the form opens on the sport it is offered, and follows it until a sport is chosen', () => {
  act(() => {
    root = create(form('hike'))
  })
  expect(selectedChips(root, 'Sport')).toEqual(['Sport Hike'])
  act(() => root.update(form('run')))
  expect(selectedChips(root, 'Sport')).toEqual(['Sport Run'])
})

test('the sport chosen on the form stays when the offered one changes', () => {
  act(() => {
    root = create(form('hike'))
  })
  const ride = chips(root, 'Sport').find((chip) => chip.props.accessibilityLabel === 'Sport Ride')!
  act(() => {
    ride.props.onPress()
  })
  act(() => root.update(form('run')))
  expect(selectedChips(root, 'Sport')).toEqual(['Sport Ride'])
})

test.each(['Sport Ride', 'Difficulty Hard'])('a second tap on %s leaves it selected', (label) => {
  act(() => {
    root = create(form('hike'))
  })
  const [field] = label.split(' ')
  for (let taps = 0; taps < 2; taps++) {
    act(() => {
      chips(root, field).find((chip) => chip.props.accessibilityLabel === label)!.props.onPress()
    })
    expect(selectedChips(root, field)).toEqual([label])
  }
})
