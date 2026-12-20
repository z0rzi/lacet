jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'))
jest.mock('../../components/toast', () => ({ showToast: jest.fn() }))
jest.mock('react-native-keyboard-controller', () => ({ KeyboardAwareScrollView: jest.requireActual('react-native').View }))
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default)
jest.mock('expo-router', () => ({ Stack: { Screen: () => null } }))
jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))
jest.mock('../../data/activities', () => ({ activitiesRepository: { listOverviewRows: jest.fn(async () => []) } }))
// Each pair's names, in memory.
jest.mock('../../data/namedLinks', () => {
  const { nameKey } = jest.requireActual('../../data/namedLinks/nameKey')
  const repositories = new Map<string, object>()
  const repository = () => {
    let names: NamedUses[] = []
    return {
      hold: (held: NamedUses[]) => (names = held),
      list: jest.fn(async () => names),
      rename: jest.fn(async (id: number, name: string) => {
        const holder = names.find((n) => nameKey(n.name) === nameKey(name))
        if (holder && holder.id !== id) return { kind: 'taken', id: holder.id }
        names = names.map((n) => (n.id === id ? { ...n, name } : n))
        return { kind: 'renamed' }
      }),
      merge: jest.fn(async (fromId: number) => {
        names = names.filter((n) => n.id !== fromId)
        return 1
      }),
    }
  }
  return {
    namesRepository: (pair: string) => {
      if (!repositories.has(pair)) repositories.set(pair, repository())
      return repositories.get(pair)
    },
  }
})

import { BottomSheetModal } from '@gorhom/bottom-sheet'
import { Alert, Keyboard, TextInput } from 'react-native'
import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer'
import { chips, selectedChips } from '../../components/__tests__/support/chips'
import { choose, lastAlert } from '../../components/__tests__/support/lastAlert'
import { FormField, SubmitButton } from '../../components/form'
import { showToast } from '../../components/toast'
import type { ActivityFormFields } from '../../data/activities/types'
import { namesRepository } from '../../data/namedLinks'
import type { NamedUses } from '../../data/namedLinks/types'
import type { NamedLinksPairCode } from '../../fields/storedFields'
import { usePreferencesStore } from '../../settings/preferencesStore'
import { NAMES_STORES } from '../../store/namesStore'
import { ActivityForm } from '../ActivityForm'

const METRICS = { distanceMeters: 1200, durationSeconds: 900, elevationGainMeters: 80, elevationLossMeters: 75 }

const FIELDS: { pair: NamedLinksPairCode; code: 'people' | 'tags'; label: string; noun: string; Noun: string }[] = [
  { pair: 'companions', code: 'people', label: 'Who was there', noun: 'companion', Noun: 'Companion' },
  { pair: 'tags', code: 'tags', label: 'Tags', noun: 'tag', Noun: 'Tag' },
]

let root: ReactTestRenderer
let onSave: jest.Mock<Promise<void>, [ActivityFormFields]>
const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
const closeKeyboard = jest.spyOn(Keyboard, 'dismiss')
const present = jest.spyOn(BottomSheetModal.prototype, 'present')
// A sheet dismissed tells its holder, as on the phone.
const dismiss = jest.spyOn(BottomSheetModal.prototype, 'dismiss').mockImplementation(function (this: BottomSheetModal) {
  ;(this as unknown as { props: { onDismiss?: () => void } }).props.onDismiss?.()
})

beforeEach(() => {
  jest.clearAllMocks()
  onSave = jest.fn(async (_values: ActivityFormFields) => {})
  usePreferencesStore.setState({ featureSwitches: { tags: true } })
})

afterEach(() => act(() => root.unmount()))

describe.each(FIELDS)('a long-press on a chip of $label', ({ pair, code, label, noun, Noun }) => {
  const repository = () => jest.mocked(namesRepository(pair))

  // Ana, Anna and Ben are stored, on an activity each, the last used first.
  async function render() {
    const names = ['Ana', 'Anna', 'Ben'].map((name, index) => ({ id: index + 1, name, activityStarts: [Date.now() - (index + 1) * 1000] }))
    ;(namesRepository(pair) as unknown as { hold: (names: NamedUses[]) => void }).hold(names)
    await act(async () => {
      await NAMES_STORES[pair].getState().loadNames()
      root = create(
        <ActivityForm metrics={METRICS} initialSport="hike" initialValues={{}} linkedTrailName={null} startedAt={0} onSave={onSave} onDiscard={async () => {}} />,
      )
    })
  }

  const pressable = (name: string, within: ReactTestInstance = root.root) =>
    within.findAll((node) => node.props.accessibilityLabel === name && typeof node.props.onPress === 'function')[0]
  const press = (name: string, within?: ReactTestInstance) => act(async () => pressable(name, within).props.onPress())
  const tapChip = (name: string) => press(`${label} ${name}`)
  // The control the finger rests on, which takes the long-press itself.
  const hostChip = (name: string) =>
    root.root.findAll((node) => node.props.accessibilityLabel === `${label} ${name}` && typeof node.props.onAccessibilityAction === 'function')[0]
  const longPress = (name: string) => act(async () => hostChip(name).props.onLongPress())

  const shown = () => chips(root, label).map((chip) => chip.props.accessibilityLabel.slice(label.length + 1))
  const selected = () => selectedChips(root, label).map((chip) => chip.slice(label.length + 1))
  const sheets = () => root.root.findAllByType(BottomSheetModal)
  const renameBox = () => sheets()[0].findByType(TextInput)
  const newNameBox = () => root.root.findAllByType(TextInput).find((box) => box.props.accessibilityLabel === `New ${noun}`)

  async function renameTo(typed: string) {
    await act(async () => renameBox().props.onChangeText(typed))
    await press('Rename', sheets()[0])
  }

  async function addNew(typed: string) {
    await press(`Add a ${noun}`)
    await act(async () => newNameBox()!.props.onChangeText(typed))
    await act(async () => newNameBox()!.props.onSubmitEditing())
  }

  const saveButton = () => root.root.findAllByType(SubmitButton).find((button) => button.props.accessibilityLabel === 'Save activity')!

  async function saved() {
    await act(async () => saveButton().props.onPress())
    return onSave.mock.calls[0][0][code]
  }

  test('renames a selected name, which stays selected under its new one, the only one saved', async () => {
    await render()
    await tapChip('Ana')
    await tapChip('Ben')
    await longPress('Ana')
    expect(present).toHaveBeenCalledTimes(1)
    expect(renameBox().props.value).toBe('Ana')
    await renameTo('Chloé')
    expect(repository().rename).toHaveBeenCalledWith(1, 'Chloé')
    expect(dismiss).toHaveBeenCalled()
    expect(showToast).toHaveBeenCalledWith(`${Noun} renamed`)
    expect(shown()).toEqual(['Chloé', 'Anna', 'Ben'])
    expect(selected()).toEqual(['Chloé', 'Ben'])
    expect(await saved()).toEqual(['Chloé', 'Ben'])
  })

  test('renames a name that is not selected, which stays so', async () => {
    await render()
    await tapChip('Ben')
    await longPress('Ana')
    await renameTo('Chloé')
    expect(shown()).toEqual(['Chloé', 'Anna', 'Ben'])
    expect(await saved()).toEqual(['Ben'])
  })

  test('a name another holds asks to merge, and the one it went into is selected', async () => {
    await render()
    await tapChip('Anna')
    await longPress('Anna')
    await renameTo('ana')
    expect(lastAlert().title).toBe(`Merge ${noun}`)
    expect(lastAlert().message).toBe('Merge "Anna" into "Ana"? Every activity with "Anna" will list "Ana".')
    expect(selected()).toEqual(['Anna'])
    await choose('Merge')
    expect(repository().merge).toHaveBeenCalledWith(2, 1)
    expect(showToast).toHaveBeenCalledWith(`${Noun} merged`)
    expect(shown()).toEqual(['Ana', 'Ben'])
    expect(await saved()).toEqual(['Ana'])
  })

  test('merged into a name already selected, that one is selected once', async () => {
    await render()
    await tapChip('Anna')
    await tapChip('Ana')
    await longPress('Anna')
    await renameTo('Ana')
    await choose('Merge')
    expect(selected()).toEqual(['Ana'])
    expect(await saved()).toEqual(['Ana'])
  })

  test('Cancel on the merge changes nothing', async () => {
    await render()
    await tapChip('Anna')
    await longPress('Anna')
    await renameTo('Ana')
    await choose('Cancel')
    expect(repository().merge).not.toHaveBeenCalled()
    expect(selected()).toEqual(['Anna'])
  })

  test('a name not stored yet changes in the selection alone, with nothing written', async () => {
    await render()
    await addNew('Zoe')
    await longPress('Zoe')
    await renameTo('zoé')
    expect(shown()).toEqual(['Ana', 'Anna', 'Ben', 'zoé'])
    await longPress('zoé')
    await renameTo('Zoé')
    expect(shown()).toEqual(['Ana', 'Anna', 'Ben', 'Zoé'])
    expect(selected()).toEqual(['Zoé'])
    expect(sheets()).toEqual([])
    expect(repository().rename).not.toHaveBeenCalled()
    expect(await saved()).toEqual(['Zoé'])
  })

  test('a name not stored yet renamed to a known one becomes it, with no question', async () => {
    await render()
    await tapChip('Ben')
    await addNew('Zoe')
    await longPress('Zoe')
    await renameTo('ana')
    expect(selected()).toEqual(['Ana', 'Ben'])
    await addNew('Zoe')
    await longPress('Zoe')
    await renameTo('BEN')
    expect(alert).not.toHaveBeenCalled()
    expect(repository().rename).not.toHaveBeenCalled()
    expect(await saved()).toEqual(['Ben', 'Ana'])
  })

  test('a rename that fails says so and changes nothing', async () => {
    await render()
    await tapChip('Ana')
    await longPress('Ana')
    repository().rename.mockRejectedValueOnce(new Error('disk'))
    await renameTo('Chloé')
    expect(showToast).toHaveBeenCalledWith(`Could not rename the ${noun}`)
    expect(dismiss).not.toHaveBeenCalled()
    expect(shown()).toEqual(['Ana', 'Anna', 'Ben'])
    expect(selected()).toEqual(['Ana'])
  })

  test('a merge that fails says so and changes nothing', async () => {
    await render()
    await tapChip('Anna')
    await longPress('Anna')
    await renameTo('Ana')
    repository().merge.mockRejectedValueOnce(new Error('disk'))
    await choose('Merge')
    expect(showToast).toHaveBeenCalledWith(`Could not merge the ${noun}`)
    expect(shown()).toEqual(['Ana', 'Anna', 'Ben'])
    expect(selected()).toEqual(['Anna'])
  })

  test('the activity cannot be saved while a merge is being written, then can', async () => {
    await render()
    await tapChip('Anna')
    await longPress('Anna')
    await renameTo('Ana')
    let written = () => {}
    repository().merge.mockImplementationOnce(() => new Promise((resolve) => (written = () => resolve(1))))
    await choose('Merge')
    expect(saveButton().props.disabled).toBe(true)
    // A chip tapped meanwhile stays selected.
    await tapChip('Ben')
    await act(async () => written())
    expect(saveButton().props.disabled).toBe(false)
    expect(await saved()).toEqual(['Ana', 'Ben'])
  })

  test('the rest of the form keeps what was typed, and an open box turns back into "+"', async () => {
    await render()
    const activityName = () => root.root.findAllByType(FormField).find((field) => field.props.label === 'Name *')!.findByType(TextInput)
    await act(async () => activityName().props.onChangeText('Morning loop'))
    await press(`Add a ${noun}`)
    await longPress('Ana')
    expect(newNameBox()).toBeUndefined()
    await renameTo('Chloé')
    expect(activityName().props.value).toBe('Morning loop')
  })

  test('the keyboard closes as the sheet opens, and again as it closes, so no box of the form takes it', async () => {
    await render()
    await longPress('Ana')
    expect(closeKeyboard).toHaveBeenCalledTimes(1)
    await renameTo('Chloé')
    expect(closeKeyboard).toHaveBeenCalledTimes(2)
  })

  test('is offered to a screen reader as Rename', async () => {
    await render()
    expect(hostChip('Ana').props.accessibilityActions).toEqual([{ name: 'longpress', label: 'Rename' }])
    await act(async () => hostChip('Ana').props.onAccessibilityAction({ nativeEvent: { actionName: 'longpress' } }))
    expect(renameBox().props.value).toBe('Ana')
  })
})
