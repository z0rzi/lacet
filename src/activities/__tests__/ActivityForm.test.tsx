jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))
jest.mock('react-native-keyboard-controller', () => ({ KeyboardAwareScrollView: jest.requireActual('react-native').View }))

import { MaterialCommunityIcons } from '@expo/vector-icons'
import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer'
import type { Sport } from '../../sport/sport'
import { ActivityForm } from '../ActivityForm'

const METRICS = { distanceMeters: 1200, durationSeconds: 900, elevationGainMeters: 80, elevationLossMeters: 75 }

function form(initialSport: Sport) {
  return (
    <ActivityForm
      metrics={METRICS}
      initialSport={initialSport}
      linkedTrailName="Ridge"
      startedAt={0}
      initialEffort={null}
      initialComments=""
      onSave={async () => {}}
      onDiscard={async () => {}}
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

// The icon each chip of a row carries, by the chip's accessibility label; null for none.
function chipIcons(root: ReactTestRenderer, field: string): Record<string, string | null> {
  const chips = root.root.findAll(
    (node) => typeof node.type !== 'string' && String(node.props.accessibilityLabel).startsWith(`${field} `) && node.props.onPress !== undefined,
    { deep: false },
  )
  return Object.fromEntries(
    chips.map((chip) => {
      const icons = chip.findAll((node) => node.type === MaterialCommunityIcons)
      return [chip.props.accessibilityLabel, icons.length ? icons[0].props.name : null]
    }),
  )
}

test("each sport's chip carries its sport's icon, and an effort's chip none", () => {
  act(() => {
    root = create(form('hike'))
  })
  expect(chipIcons(root, 'Sport')).toEqual({
    'Sport Walk': 'walk',
    'Sport Hike': 'hiking',
    'Sport Run': 'run',
    'Sport Trail run': 'run-fast',
    'Sport Ride': 'bike',
  })
  expect(Object.values(chipIcons(root, 'Effort'))).toEqual([null, null, null, null])
})
