jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))
jest.mock('../../data/namedLinks', () => ({ namesRepository: () => ({ list: jest.fn(async () => []) }) }))
jest.mock('../../data/activities', () => ({ activitiesRepository: {} }))
jest.mock('react-native-keyboard-controller', () => ({ KeyboardAwareScrollView: jest.requireActual('react-native').View }))
// The header's right side, rendered where the form declares it.
jest.mock('expo-router', () => ({
  Stack: {
    Screen: ({ options }: { options: { headerRight: (props: object) => React.ReactNode } }) => options.headerRight({}),
  },
}))

import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { Text, TextInput } from 'react-native'
import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer'
import { chips, selectedChips } from '../../components/__tests__/support/chips'
import { FormField, SubmitButton } from '../../components/form'
import { IconButton } from '../../components/IconButton'
import type { ActivityFormFields } from '../../data/activities/types'
import { usePreferencesStore } from '../../settings/preferencesStore'
import { lightColors } from '../../theme/colors'
import { NAMES_STORES } from '../../store/namesStore'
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

let root: ReactTestRenderer

const DAY = 86_400_000

beforeEach(() => {
  usePreferencesStore.setState({ featureSwitches: {} })
  NAMES_STORES.companions.setState({ names: [] })
  NAMES_STORES.tags.setState({ names: [] })
})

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

// The icon each chip of a row carries, by the chip's accessibility label; null for none.
function chipIcons(root: ReactTestRenderer, field: string): Record<string, string | null> {
  return Object.fromEntries(
    chips(root, field).map((chip) => {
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

// The control a tap on the label reaches.
const pressable = (root: ReactTestRenderer, label: string) =>
  root.root.find((node) => node.props.accessibilityLabel === label && node.props.onPress !== undefined)

const tap = (root: ReactTestRenderer, label: string) =>
  act(() => {
    pressable(root, label).props.onPress()
  })

const saveIcon = (root: ReactTestRenderer) =>
  root.root.findAllByType(IconButton).find((icon) => icon.props.accessibilityLabel === 'Save')!

function input(root: ReactTestRenderer, label: string): ReactTestInstance {
  return root.root.findAllByType(FormField).find((field) => field.props.label === label)!.findByType(TextInput)
}

const HINT = 'A name is needed.'

// The form's own parts, the header's icon aside: its fields, Save, Save's hint and Discard.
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

test('the sport and the name come first, the optional fields in the registry order, then Save, and Discard last', () => {
  act(() => {
    root = create(form('hike'))
  })
  expect(partsTopToBottom(root)).toEqual(['Sport *', 'Name *', 'Effort', 'Rating', 'Description', 'Who was there', 'Save activity', 'Discard activity'])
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
  expect(partsTopToBottom(root).slice(-3)).toEqual(['Save activity', HINT, 'Discard activity'])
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
    pressable(root, 'Effort Hard').props.onPress()
    input(root, 'Name *').props.onChangeText('Morning loop')
    input(root, 'Description').props.onChangeText('Windy')
  })
  await act(async () => {
    await saveIcon(root).props.onPress()
  })
  expect(onSave).toHaveBeenCalledWith({ name: 'Morning loop', sport: 'hike', effort: 'hard', rating: null, weather: null, comments: 'Windy', people: [], tags: [] })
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
  expect(onSave).toHaveBeenCalledWith({ name: 'Hike along Ridge', sport: 'hike', effort: null, rating: null, weather: null, comments: null, people: [], tags: [] })
})

test('Save gives the effort chosen and the trimmed description', async () => {
  const onSave = jest.fn(async () => {})
  act(() => {
    root = create(form('hike', onSave))
  })
  const hard = pressable(root, 'Effort Hard')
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

test('a tap on the effort chosen clears it, a tap on another changes it', () => {
  act(() => {
    root = create(form('hike'))
  })
  tap(root, 'Effort Easy')
  expect(selectedChips(root, 'Effort')).toEqual(['Effort Easy'])
  tap(root, 'Effort Easy')
  expect(selectedChips(root, 'Effort')).toEqual([])
  tap(root, 'Effort Easy')
  tap(root, 'Effort Hard')
  expect(selectedChips(root, 'Effort')).toEqual(['Effort Hard'])
})

test('Save gives no effort once the one chosen is cleared', async () => {
  const onSave = jest.fn(async () => {})
  act(() => {
    root = create(form('hike', onSave))
  })
  tap(root, 'Effort Easy')
  tap(root, 'Effort Easy')
  await act(async () => {
    await saveButton(root).props.onPress()
  })
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ effort: null }))
})

test('a tap on the sport chosen leaves it selected', () => {
  act(() => {
    root = create(form('hike'))
  })
  for (let taps = 0; taps < 2; taps++) {
    tap(root, 'Sport Ride')
    expect(selectedChips(root, 'Sport')).toEqual(['Sport Ride'])
  }
})

test('a blank description is saved as none', async () => {
  const onSave = jest.fn(async () => {})
  act(() => {
    root = create(form('hike', onSave))
  })
  act(() => {
    pressable(root, 'Effort Easy').props.onPress()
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
  expect(partsTopToBottom(root)).toEqual(['Sport *', 'Name *', 'Rating', 'Description', 'Who was there', 'Save activity', 'Discard activity'])
  expect(chipIcons(root, 'Effort')).toEqual({})
  act(() => {
    input(root, 'Description').props.onChangeText('Windy')
  })
  await act(async () => {
    await saveButton(root).props.onPress()
  })
  expect(onSave).toHaveBeenCalledWith({ name: 'Hike along Ridge', sport: 'hike', effort: null, rating: null, weather: null, comments: 'Windy', people: [], tags: [] })
})

test('with Description off, no description is asked and Save gives none', async () => {
  usePreferencesStore.setState({ featureSwitches: { description: false } })
  const onSave = jest.fn(async () => {})
  act(() => {
    root = create(form('hike', onSave))
  })
  expect(partsTopToBottom(root)).toEqual(['Sport *', 'Name *', 'Effort', 'Rating', 'Who was there', 'Save activity', 'Discard activity'])
  await act(async () => {
    await saveButton(root).props.onPress()
  })
  expect(onSave).toHaveBeenCalledWith({ name: 'Hike along Ridge', sport: 'hike', effort: null, rating: null, weather: null, comments: null, people: [], tags: [] })
})

test('with Weather on, its chips are asked after the rating, each with its icon, and Save gives the weather picked', async () => {
  usePreferencesStore.setState({ featureSwitches: { weather: true } })
  const onSave = jest.fn(async () => {})
  act(() => {
    root = create(form('hike', onSave))
  })
  expect(partsTopToBottom(root)).toEqual([
    'Sport *', 'Name *', 'Effort', 'Rating', 'Weather', 'Description', 'Who was there', 'Save activity', 'Discard activity',
  ])
  expect(chipIcons(root, 'Weather')).toEqual({
    'Weather Sunny': 'weather-sunny',
    'Weather Cloudy': 'weather-cloudy',
    'Weather Rain': 'weather-rainy',
    'Weather Snow': 'weather-snowy',
    'Weather Wind': 'weather-windy',
  })
  act(() => {
    pressable(root, 'Weather Rain').props.onPress()
  })
  await act(async () => {
    await saveButton(root).props.onPress()
  })
  expect(onSave).toHaveBeenCalledWith({ name: 'Hike along Ridge', sport: 'hike', effort: null, rating: null, weather: 'rain', comments: null, people: [], tags: [] })
})

describe('the rating', () => {
  const STAR_LABELS = ['1 star', '2 stars', '3 stars', '4 stars', '5 stars']

  // The stars, as a screen reader reaches them, in the order they show.
  const stars = (root: ReactTestRenderer) =>
    root.root.findAll((node) => STAR_LABELS.includes(node.props.accessibilityLabel) && node.props.accessibilityState !== undefined, { deep: false })

  // The labels of the stars lit, which a screen reader hears as selected.
  const lit = (root: ReactTestRenderer) =>
    stars(root).filter((star) => star.props.accessibilityState.selected).map((star) => star.props.accessibilityLabel)

  test('five stars, each labelled by the rating it gives, none lit', () => {
    act(() => {
      root = create(form('hike'))
    })
    expect(stars(root).map((star) => star.props.accessibilityLabel)).toEqual(STAR_LABELS)
    expect(lit(root)).toEqual([])
  })

  test('a tap on the fourth star lights the first four, in the rating colour, the others not', () => {
    act(() => {
      root = create(form('hike'))
    })
    tap(root, '4 stars')
    expect(lit(root)).toEqual(['1 star', '2 stars', '3 stars', '4 stars'])
    expect(stars(root).map((star) => star.findByType(Ionicons).props)).toEqual([
      ...Array(4).fill(expect.objectContaining({ name: 'star', color: lightColors.rating })),
      expect.objectContaining({ name: 'star-outline', color: lightColors.onSurfaceVariant }),
    ])
  })

  test('a tap on the lit star of the rating clears it, a tap on another changes it', () => {
    act(() => {
      root = create(form('hike'))
    })
    tap(root, '4 stars')
    tap(root, '4 stars')
    expect(lit(root)).toEqual([])
    tap(root, '4 stars')
    tap(root, '2 stars')
    expect(lit(root)).toEqual(['1 star', '2 stars'])
  })

  test('Save gives the rating given, and none once it is cleared', async () => {
    const onSave = jest.fn(async () => {})
    act(() => {
      root = create(form('hike', onSave))
    })
    tap(root, '4 stars')
    await act(async () => {
      await saveButton(root).props.onPress()
    })
    expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ rating: 4 }))
    act(() => root.unmount())
    act(() => {
      root = create(form('hike', onSave))
    })
    tap(root, '3 stars')
    tap(root, '3 stars')
    await act(async () => {
      await saveButton(root).props.onPress()
    })
    expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ rating: null }))
  })

  test('with Rating off, no star is asked and Save gives no rating', async () => {
    usePreferencesStore.setState({ featureSwitches: { rating: false } })
    const onSave = jest.fn(async () => {})
    act(() => {
      root = create(form('hike', onSave))
    })
    expect(partsTopToBottom(root)).toEqual(['Sport *', 'Name *', 'Effort', 'Description', 'Who was there', 'Save activity', 'Discard activity'])
    expect(stars(root)).toEqual([])
    await act(async () => {
      await saveButton(root).props.onPress()
    })
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ rating: null }))
  })
})

test('with every switchable feature off, the form is the sport, the name, Save and Discard', () => {
  usePreferencesStore.setState({ featureSwitches: { effort: false, rating: false, weather: false, description: false, people: false, tags: false } })
  act(() => {
    root = create(form('hike'))
  })
  expect(partsTopToBottom(root)).toEqual(['Sport *', 'Name *', 'Save activity', 'Discard activity'])
})

// A names field's chips on the form, by the field's label and what one of its names is called.
function namesField(label: string, noun: string) {
  // The pressables labelled as a chip of the names, or as "+", in the order they show.
  const nameChips = (root: ReactTestRenderer) =>
    root.root.findAll(
      (node) =>
        typeof node.type !== 'string' &&
        node.props.onPress !== undefined &&
        (String(node.props.accessibilityLabel).startsWith(`${label} `) || node.props.accessibilityLabel === `Add a ${noun}`),
      { deep: false },
    )

  const chipLabels = (root: ReactTestRenderer) => nameChips(root).map((chip) => chip.props.accessibilityLabel)

  const selectedNames = (root: ReactTestRenderer) =>
    nameChips(root).filter((chip) => chip.props.accessibilityState.selected).map((chip) => chip.props.accessibilityLabel)

  const tapChip = (root: ReactTestRenderer, chipLabel: string) =>
    act(() => {
      nameChips(root).find((chip) => chip.props.accessibilityLabel === chipLabel)!.props.onPress()
    })

  const newNameBox = (root: ReactTestRenderer) =>
    root.root.findAllByType(TextInput).find((box) => box.props.accessibilityLabel === `New ${noun}`)

  function typeAndEnter(root: ReactTestRenderer, typed: string) {
    tapChip(root, `Add a ${noun}`)
    act(() => {
      newNameBox(root)!.props.onChangeText(typed)
    })
    act(() => {
      newNameBox(root)!.props.onSubmitEditing({ nativeEvent: { text: typed } })
    })
  }

  return { chipLabels, selectedNames, tapChip, newNameBox, typeAndEnter }
}

// A known name, used on an activity each number of days ago.
const known = (id: number, name: string, ...daysAgo: number[]) => ({
  id,
  name,
  activityStarts: daysAgo.map((days) => Date.now() - days * DAY),
})

describe('who was there', () => {
  const { chipLabels, selectedNames, tapChip, newNameBox, typeAndEnter } = namesField('Who was there', 'companion')

  const suggested = (root: ReactTestRenderer) =>
    root.root
      .findAll(
        (node) => typeof node.type !== 'string' && String(node.props.accessibilityLabel).startsWith('Suggested ') && node.props.onPress !== undefined,
        { deep: false },
      )
      .map((node) => node.props.accessibilityLabel)

  async function savedPeople(root: ReactTestRenderer, onSave: jest.Mock): Promise<string[]> {
    await act(async () => {
      await saveButton(root).props.onPress()
    })
    return onSave.mock.calls[0][0].people
  }

  beforeEach(() => {
    NAMES_STORES.companions.setState({ names: [known(1, 'Ana', 3, 10), known(2, 'Anouk', 20), known(3, 'Ben', 1)] })
  })

  test('the known names render as chips, the usual company first, then "+"', () => {
    act(() => {
      root = create(form('hike'))
    })
    expect(chipLabels(root)).toEqual(['Who was there Ben', 'Who was there Ana', 'Who was there Anouk', 'Add a companion'])
    expect(selectedNames(root)).toEqual([])
  })

  test('with no companion yet, "+" alone', () => {
    NAMES_STORES.companions.setState({ names: [] })
    act(() => {
      root = create(form('hike'))
    })
    expect(chipLabels(root)).toEqual(['Add a companion'])
  })

  test('a tap selects a chip, another unselects it', () => {
    act(() => {
      root = create(form('hike'))
    })
    tapChip(root, 'Who was there Ana')
    expect(selectedNames(root)).toEqual(['Who was there Ana'])
    tapChip(root, 'Who was there Ana')
    expect(selectedNames(root)).toEqual([])
  })

  test('"+" becomes a focused text box, suggesting the known names that start with the typed one', () => {
    act(() => {
      root = create(form('hike'))
    })
    tapChip(root, 'Add a companion')
    expect(chipLabels(root)).not.toContain('Add a companion')
    expect(newNameBox(root)!.props.autoFocus).toBe(true)
    act(() => {
      newNameBox(root)!.props.onChangeText('an')
    })
    expect(suggested(root)).toEqual(['Suggested Ana', 'Suggested Anouk'])
  })

  test('a tap on a suggestion selects it, and the box turns back into "+"', () => {
    act(() => {
      root = create(form('hike'))
    })
    tapChip(root, 'Add a companion')
    act(() => {
      newNameBox(root)!.props.onChangeText('ano')
    })
    act(() => {
      pressable(root, 'Suggested Anouk').props.onPress()
    })
    expect(selectedNames(root)).toEqual(['Who was there Anouk'])
    expect(newNameBox(root)).toBeUndefined()
  })

  test('Enter on a new name adds it selected, and the box turns back into "+"', () => {
    act(() => {
      root = create(form('hike'))
    })
    typeAndEnter(root, ' Zoé ')
    expect(chipLabels(root)).toEqual(['Who was there Ben', 'Who was there Ana', 'Who was there Anouk', 'Who was there Zoé', 'Add a companion'])
    expect(selectedNames(root)).toEqual(['Who was there Zoé'])
    expect(newNameBox(root)).toBeUndefined()
  })

  test('Enter on "ana" with "Ana" known selects "Ana" and adds no chip', () => {
    act(() => {
      root = create(form('hike'))
    })
    typeAndEnter(root, 'ana')
    expect(chipLabels(root)).toEqual(['Who was there Ben', 'Who was there Ana', 'Who was there Anouk', 'Add a companion'])
    expect(selectedNames(root)).toEqual(['Who was there Ana'])
  })

  test('a name added just before, typed again in another case, adds nothing', () => {
    act(() => {
      root = create(form('hike'))
    })
    typeAndEnter(root, 'Zoé')
    typeAndEnter(root, 'ZOÉ')
    expect(chipLabels(root).filter((label) => label.endsWith('Zoé') || label.endsWith('ZOÉ'))).toEqual(['Who was there Zoé'])
    expect(selectedNames(root)).toEqual(['Who was there Zoé'])
  })

  test('Enter on a blank box does nothing, and the box turns back into "+"', () => {
    act(() => {
      root = create(form('hike'))
    })
    typeAndEnter(root, '   ')
    expect(chipLabels(root)).toEqual(['Who was there Ben', 'Who was there Ana', 'Who was there Anouk', 'Add a companion'])
    expect(selectedNames(root)).toEqual([])
  })

  test('leaving the box without Enter drops the text, and the box turns back into "+"', () => {
    act(() => {
      root = create(form('hike'))
    })
    tapChip(root, 'Add a companion')
    act(() => {
      newNameBox(root)!.props.onChangeText('Zoé')
    })
    act(() => {
      newNameBox(root)!.props.onBlur()
    })
    expect(chipLabels(root)).toEqual(['Who was there Ben', 'Who was there Ana', 'Who was there Anouk', 'Add a companion'])
  })

  test('a tap on a chip while the box is open selects it, drops the text and turns the box back into "+"', () => {
    act(() => {
      root = create(form('hike'))
    })
    tapChip(root, 'Add a companion')
    act(() => {
      newNameBox(root)!.props.onChangeText('Zoé')
    })
    tapChip(root, 'Who was there Ben')
    expect(selectedNames(root)).toEqual(['Who was there Ben'])
    expect(chipLabels(root)).toEqual(['Who was there Ben', 'Who was there Ana', 'Who was there Anouk', 'Add a companion'])
  })

  describe('with the keyboard open', () => {
    // How far above the keyboard the form keeps the focused box: the KeyboardAwareScrollView's
    // bottomOffset, the mock rendering it as a View with its props.
    const roomKept = (root: ReactTestRenderer) => root.root.findAll((node) => node.props.bottomOffset !== undefined)[0].props.bottomOffset

    // The block of suggestions reports its height, as on the phone once laid out.
    function suggestionsLaidOut(root: ReactTestRenderer, height: number) {
      const holders = root.root.findAll(
        (node) =>
          typeof node.props.onLayout === 'function' &&
          node.findAll((inner) => String(inner.props.accessibilityLabel).startsWith('Suggested ')).length > 0,
      )
      act(() => {
        holders[holders.length - 1].props.onLayout({ nativeEvent: { layout: { x: 0, y: 60, width: 320, height } } })
      })
    }

    test('the suggestions are kept above it with the box, 8 under the box', () => {
      act(() => {
        root = create(form('hike'))
      })
      expect(roomKept(root)).toBe(16)
      tapChip(root, 'Add a companion')
      act(() => {
        newNameBox(root)!.props.onChangeText('an')
      })
      suggestionsLaidOut(root, 120)
      expect(roomKept(root)).toBe(16 + 8 + 120)
      act(() => {
        newNameBox(root)!.props.onChangeText('ano')
      })
      suggestionsLaidOut(root, 50)
      expect(roomKept(root)).toBe(16 + 8 + 50)
    })

    test('the room goes when no name is suggested, and when the box turns back into "+"', () => {
      act(() => {
        root = create(form('hike'))
      })
      tapChip(root, 'Add a companion')
      act(() => {
        newNameBox(root)!.props.onChangeText('an')
      })
      suggestionsLaidOut(root, 120)
      act(() => {
        newNameBox(root)!.props.onChangeText('anz')
      })
      expect(roomKept(root)).toBe(16)
      act(() => {
        newNameBox(root)!.props.onChangeText('an')
      })
      suggestionsLaidOut(root, 120)
      act(() => {
        newNameBox(root)!.props.onBlur()
      })
      expect(roomKept(root)).toBe(16)
    })
  })

  test('Save passes the selected names, one per key', async () => {
    const onSave = jest.fn(async () => {})
    act(() => {
      root = create(form('hike', onSave))
    })
    tapChip(root, 'Who was there Ben')
    typeAndEnter(root, 'Zoé')
    typeAndEnter(root, 'zoé')
    typeAndEnter(root, 'ana')
    expect(await savedPeople(root, onSave)).toEqual(['Ben', 'Zoé', 'Ana'])
  })

  test('with People off, no chip is asked and no name is saved', async () => {
    usePreferencesStore.setState({ featureSwitches: { people: false } })
    const onSave = jest.fn(async () => {})
    act(() => {
      root = create(form('hike', onSave))
    })
    expect(partsTopToBottom(root)).toEqual(['Sport *', 'Name *', 'Effort', 'Rating', 'Description', 'Save activity', 'Discard activity'])
    expect(chipLabels(root)).toEqual([])
    expect(await savedPeople(root, onSave)).toEqual([])
  })
})

describe('the tags', () => {
  const tags = namesField('Tags', 'tag')
  const people = namesField('Who was there', 'companion')
  const TAGS_ON = { tags: true }

  async function saved(root: ReactTestRenderer, onSave: jest.Mock): Promise<ActivityFormFields> {
    await act(async () => {
      await saveButton(root).props.onPress()
    })
    return onSave.mock.calls[0][0]
  }

  beforeEach(() => {
    NAMES_STORES.tags.setState({ names: [known(1, 'snow', 30, 40), known(2, 'sunrise', 50), known(3, 'Training', 20, 25)] })
  })

  test('with Tags on, they are asked last, as chips then "Add a tag"', () => {
    usePreferencesStore.setState({ featureSwitches: TAGS_ON })
    act(() => {
      root = create(form('hike'))
    })
    expect(partsTopToBottom(root)).toEqual([
      'Sport *', 'Name *', 'Effort', 'Rating', 'Description', 'Who was there', 'Tags', 'Save activity', 'Discard activity',
    ])
    expect(tags.chipLabels(root)).toEqual(['Tags Training', 'Tags snow', 'Tags sunrise', 'Add a tag'])
    expect(tags.selectedNames(root)).toEqual([])
  })

  test('with no tag yet, "Add a tag" alone', () => {
    usePreferencesStore.setState({ featureSwitches: TAGS_ON })
    NAMES_STORES.tags.setState({ names: [] })
    act(() => {
      root = create(form('hike'))
    })
    expect(tags.chipLabels(root)).toEqual(['Add a tag'])
  })

  test('a tap selects a tag, another unselects it', () => {
    usePreferencesStore.setState({ featureSwitches: TAGS_ON })
    act(() => {
      root = create(form('hike'))
    })
    tags.tapChip(root, 'Tags snow')
    expect(tags.selectedNames(root)).toEqual(['Tags snow'])
    tags.tapChip(root, 'Tags snow')
    expect(tags.selectedNames(root)).toEqual([])
  })

  test('a new tag is added selected; a known one typed in another case selects the known chip', () => {
    usePreferencesStore.setState({ featureSwitches: TAGS_ON })
    act(() => {
      root = create(form('hike'))
    })
    tags.typeAndEnter(root, ' with the dog ')
    tags.typeAndEnter(root, 'SNOW')
    expect(tags.chipLabels(root)).toEqual(['Tags Training', 'Tags snow', 'Tags sunrise', 'Tags with the dog', 'Add a tag'])
    expect(tags.selectedNames(root)).toEqual(['Tags snow', 'Tags with the dog'])
    expect(tags.newNameBox(root)).toBeUndefined()
  })

  test('a tag used on the last activity is among the first three chips', () => {
    usePreferencesStore.setState({ featureSwitches: TAGS_ON })
    NAMES_STORES.tags.setState({
      names: [known(1, 'snow', 5, 6, 7, 8), known(2, 'sunrise', 9, 10, 11), known(3, 'Training', 12, 13), known(4, 'dog', 0.5)],
    })
    act(() => {
      root = create(form('hike'))
    })
    expect(tags.chipLabels(root).slice(0, 3)).toContain('Tags dog')
  })

  test('with People on too, each "+" adds to its own field, and the save gives both', async () => {
    usePreferencesStore.setState({ featureSwitches: TAGS_ON })
    NAMES_STORES.companions.setState({ names: [known(1, 'Ana', 3)] })
    const onSave = jest.fn(async () => {})
    act(() => {
      root = create(form('hike', onSave))
    })
    people.typeAndEnter(root, 'Snow')
    tags.typeAndEnter(root, 'snow')
    tags.typeAndEnter(root, 'dusk')
    people.tapChip(root, 'Who was there Ana')
    expect(people.selectedNames(root)).toEqual(['Who was there Ana', 'Who was there Snow'])
    expect(tags.selectedNames(root)).toEqual(['Tags snow', 'Tags dusk'])
    expect(await saved(root, onSave)).toMatchObject({ people: ['Snow', 'Ana'], tags: ['snow', 'dusk'] })
  })

  test('with People on too, opening one box closes the other, whatever blur comes after', () => {
    usePreferencesStore.setState({ featureSwitches: TAGS_ON })
    act(() => {
      root = create(form('hike'))
    })
    people.tapChip(root, 'Add a companion')
    act(() => {
      people.newNameBox(root)!.props.onChangeText('Zo')
    })
    const companionBoxBlurred: () => void = people.newNameBox(root)!.props.onBlur
    tags.tapChip(root, 'Add a tag')
    expect(tags.newNameBox(root)).toBeDefined()
    expect(people.newNameBox(root)).toBeUndefined()
    expect(people.chipLabels(root)).toContain('Add a companion')
    act(() => {
      companionBoxBlurred()
    })
    expect(tags.newNameBox(root)).toBeDefined()
    people.tapChip(root, 'Add a companion')
    expect(people.newNameBox(root)!.props.value).toBe('')
    expect(tags.newNameBox(root)).toBeUndefined()
  })

  test('with Tags off, the default, no tag chip is asked and the save gives no tag', async () => {
    const onSave = jest.fn(async () => {})
    act(() => {
      root = create(form('hike', onSave))
    })
    expect(partsTopToBottom(root)).not.toContain('Tags')
    expect(tags.chipLabels(root)).toEqual([])
    expect(await saved(root, onSave)).toMatchObject({ tags: [] })
  })
})
