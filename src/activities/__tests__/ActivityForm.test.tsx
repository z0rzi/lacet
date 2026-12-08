jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))
jest.mock('react-native-keyboard-controller', () => ({ KeyboardAwareScrollView: jest.requireActual('react-native').View }))
// The header's right side, rendered where the form declares it.
jest.mock('expo-router', () => ({
  Stack: {
    Screen: ({ options }: { options: { headerRight: (props: object) => React.ReactNode } }) => options.headerRight({}),
  },
}))

import { MaterialCommunityIcons } from '@expo/vector-icons'
import { Text, TextInput } from 'react-native'
import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer'
import { FormField, SubmitButton } from '../../components/form'
import { IconButton } from '../../components/IconButton'
import type { ActivityFormFields } from '../../data/activities/types'
import { usePreferencesStore } from '../../settings/preferencesStore'
import type { Sport } from '../../sport/sport'
import { ActivityForm } from '../ActivityForm'

const METRICS = { distanceMeters: 1200, durationSeconds: 900, elevationGainMeters: 80, elevationLossMeters: 75 }

function form(initialSport: Sport, onSave: (values: ActivityFormFields) => Promise<void> = async () => {}) {
  return (
    <ActivityForm
      metrics={METRICS}
      initialSport={initialSport}
      linkedTrailName="Ridge"
      startedAt={0}
      onSave={onSave}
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

beforeEach(() => usePreferencesStore.setState({ featureSwitches: {} }))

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

const saveButton = (root: ReactTestRenderer) => root.root.findByType(SubmitButton)

const saveIcon = (root: ReactTestRenderer) =>
  root.root.findAllByType(IconButton).find((icon) => icon.props.accessibilityLabel === 'Save')!

function input(root: ReactTestRenderer, label: string): ReactTestInstance {
  return root.root.findAllByType(FormField).find((field) => field.props.label === label)!.findByType(TextInput)
}

const HINT = 'A name is needed.'

// The form's own parts, the header's icon aside: its fields, Discard, Save and Save's hint.
function partsTopToBottom(root: ReactTestRenderer): string[] {
  return root.root
    .findAll(
      (node) =>
        node.type === FormField ||
        node.type === SubmitButton ||
        (node.type === Text && node.props.children === HINT) ||
        (typeof node.type !== 'string' && node.props.accessibilityLabel === 'Discard activity' && node.props.onPress !== undefined),
      { deep: false },
    )
    .map((node) => (node.type === FormField ? node.props.label : node.type === Text ? node.props.children : node.props.accessibilityLabel))
}

const hint = (root: ReactTestRenderer) =>
  root.root.findAllByType(Text).map((text) => text.props.children).filter((children) => typeof children === 'string' && children.endsWith('needed.'))

test('the sport and the name come first, the optional fields in the registry order, then Discard, and Save last', () => {
  act(() => {
    root = create(form('hike'))
  })
  expect(partsTopToBottom(root)).toEqual(['Sport *', 'Name *', 'Effort', 'Description', 'Discard activity', 'Save activity'])
  expect(input(root, 'Description').props.multiline).toBe(true)
})

test('Save needs a name and nothing else, and its hint says so under it', () => {
  act(() => {
    root = create(form('hike'))
  })
  expect(saveButton(root).props.disabled).toBe(false)
  expect(hint(root)).toEqual([])
  act(() => {
    input(root, 'Name *').props.onChangeText('   ')
  })
  expect(saveButton(root).props.disabled).toBe(true)
  expect(partsTopToBottom(root).slice(-2)).toEqual(['Save activity', HINT])
})

test('the header carries a save icon, labelled apart from the button, disabled with it when the name is blank', () => {
  act(() => {
    root = create(form('hike'))
  })
  expect(saveIcon(root).props.icon).toBe('save-outline')
  expect(saveButton(root).props.accessibilityLabel).toBe('Save activity')
  expect(saveIcon(root).props.disabled).toBe(false)
  act(() => {
    input(root, 'Name *').props.onChangeText('   ')
  })
  expect(saveIcon(root).props.disabled).toBe(true)
})

test('a tap on the save icon saves with the form values', async () => {
  const onSave = jest.fn(async () => {})
  act(() => {
    root = create(form('hike', onSave))
  })
  act(() => {
    root.root.find((node) => node.props.accessibilityLabel === 'Effort Hard' && node.props.onPress !== undefined).props.onPress()
    input(root, 'Name *').props.onChangeText('Morning loop')
    input(root, 'Description').props.onChangeText('Windy')
  })
  await act(async () => {
    await saveIcon(root).props.onPress()
  })
  expect(onSave).toHaveBeenCalledWith({ name: 'Morning loop', sport: 'hike', effort: 'hard', comments: 'Windy' })
})

test('a save in flight disables the icon and the button', async () => {
  let finish = () => {}
  const onSave = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)))
  act(() => {
    root = create(form('hike', onSave))
  })
  let saving: Promise<void> = Promise.resolve()
  act(() => {
    saving = saveIcon(root).props.onPress()
  })
  expect(saveIcon(root).props.disabled).toBe(true)
  expect(saveButton(root).props.disabled).toBe(true)
  expect(hint(root)).toEqual([])
  await act(async () => {
    finish()
    await saving
  })
})

test('Save with a name and no effort gives no effort', async () => {
  const onSave = jest.fn(async () => {})
  act(() => {
    root = create(form('hike', onSave))
  })
  await act(async () => {
    await saveButton(root).props.onPress()
  })
  expect(onSave).toHaveBeenCalledWith({ name: 'Hike along Ridge', sport: 'hike', effort: null, comments: null })
})

test('Save gives the effort chosen and the trimmed description', async () => {
  const onSave = jest.fn(async () => {})
  act(() => {
    root = create(form('hike', onSave))
  })
  const hard = root.root.find((node) => node.props.accessibilityLabel === 'Effort Hard' && node.props.onPress !== undefined)
  act(() => {
    hard.props.onPress()
    input(root, 'Description').props.onChangeText('  Windy on the ridge  ')
  })
  await act(async () => {
    await saveButton(root).props.onPress()
  })
  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({ effort: 'hard', comments: 'Windy on the ridge', sport: 'hike' }),
  )
})

test('a blank description is saved as none', async () => {
  const onSave = jest.fn(async () => {})
  act(() => {
    root = create(form('hike', onSave))
  })
  act(() => {
    root.root.find((node) => node.props.accessibilityLabel === 'Effort Easy' && node.props.onPress !== undefined).props.onPress()
    input(root, 'Description').props.onChangeText('   ')
  })
  await act(async () => {
    await saveButton(root).props.onPress()
  })
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ effort: 'easy', comments: null }))
})

test('with Effort off, no effort chip is asked and Save gives no effort', async () => {
  usePreferencesStore.setState({ featureSwitches: { effort: false } })
  const onSave = jest.fn(async () => {})
  act(() => {
    root = create(form('hike', onSave))
  })
  expect(partsTopToBottom(root)).toEqual(['Sport *', 'Name *', 'Description', 'Discard activity', 'Save activity'])
  expect(chipIcons(root, 'Effort')).toEqual({})
  act(() => {
    input(root, 'Description').props.onChangeText('Windy')
  })
  await act(async () => {
    await saveButton(root).props.onPress()
  })
  expect(onSave).toHaveBeenCalledWith({ name: 'Hike along Ridge', sport: 'hike', effort: null, comments: 'Windy' })
})

test('with Description off, no description is asked and Save gives none', async () => {
  usePreferencesStore.setState({ featureSwitches: { description: false } })
  const onSave = jest.fn(async () => {})
  act(() => {
    root = create(form('hike', onSave))
  })
  expect(partsTopToBottom(root)).toEqual(['Sport *', 'Name *', 'Effort', 'Discard activity', 'Save activity'])
  await act(async () => {
    await saveButton(root).props.onPress()
  })
  expect(onSave).toHaveBeenCalledWith({ name: 'Hike along Ridge', sport: 'hike', effort: null, comments: null })
})

test('with every switchable feature off, the form is the sport, the name, Discard and Save', () => {
  usePreferencesStore.setState({ featureSwitches: { effort: false, description: false } })
  act(() => {
    root = create(form('hike'))
  })
  expect(partsTopToBottom(root)).toEqual(['Sport *', 'Name *', 'Discard activity', 'Save activity'])
})
