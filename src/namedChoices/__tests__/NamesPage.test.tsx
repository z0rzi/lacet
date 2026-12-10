jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'))
jest.mock('../../components/toast', () => ({ showToast: jest.fn() }))
jest.mock('react-native-keyboard-controller', () => ({ KeyboardAwareScrollView: jest.requireActual('react-native').View }))
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default)

import { BottomSheetModal } from '@gorhom/bottom-sheet'
import { Alert, type AlertButton, Modal, Text, TextInput } from 'react-native'
import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer'
import { showToast } from '../../components/toast'
import type { RenameOutcome } from '../../data/namedLinks/types'
import type { ListedName, NameChanges } from '../nameChanges'
import { NamesPage } from '../NamesPage'

const ANA: ListedName = { id: 1, name: 'Ana', count: 4 }
const ANNA: ListedName = { id: 2, name: 'Anna', count: 1 }
const ELODIE: ListedName = { id: 3, name: 'élodie', count: 0 }

let root: ReactTestRenderer
let changes: { [K in keyof NameChanges]: jest.Mock }
const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
const present = jest.spyOn(BottomSheetModal.prototype, 'present')
const dismiss = jest.spyOn(BottomSheetModal.prototype, 'dismiss')

function page(names: ListedName[]) {
  return <NamesPage names={names} noun="companion" icon="people-outline" emptyMessage="No one yet." changes={changes} />
}

// Each ⋮ reports a frame when measured, as on the phone.
function render(names: ListedName[]) {
  act(() => {
    root = create(page(names))
  })
  for (const node of root.root.findAll((n) => n.props.accessibilityLabel === 'Companion actions' && n.instance?.measureInWindow)) {
    node.instance.measureInWindow = (report: (...frame: number[]) => void) => report(300, 100, 44, 44)
  }
}

beforeEach(() => {
  jest.clearAllMocks()
  changes = {
    rename: jest.fn(async (): Promise<RenameOutcome> => ({ kind: 'renamed' })),
    merge: jest.fn(async () => {}),
    remove: jest.fn(async () => {}),
  }
})

afterEach(() => act(() => root.unmount()))

const texts = () => root.root.findAllByType(Text).map((node) => [node.props.children].flat().join(''))

// The outermost pressable a label names, in the page, the menu or the sheet, which the mock always renders.
const pressable = (label: string, within: ReactTestInstance = root.root): ReactTestInstance =>
  within.findAll((node) => node.props.accessibilityLabel === label && typeof node.props.onPress === 'function')[0]

const sheet = () => root.root.findByType(BottomSheetModal)
const menu = () => root.root.findAllByType(Modal)[0]

const press = async (label: string, within?: ReactTestInstance) => {
  await act(async () => pressable(label, within).props.onPress())
}

const renameButton = () => pressable('Rename', sheet())

const nameBox = () => root.root.findByType(TextInput)

function type(text: string) {
  act(() => {
    nameBox().props.onChangeText(text)
  })
}

// The buttons of the last Alert, by their text.
const lastAlert = () => {
  const [title, message, buttons] = alert.mock.lastCall as [string, string, AlertButton[]]
  return { title, message, button: (text: string) => buttons.find((b) => b.text === text)! }
}

const choose = async (text: string) => {
  await act(async () => lastAlert().button(text).onPress?.())
}

async function openRename(name: string) {
  await press(`Actions for ${name}`)
  await press('Rename', menu())
}

test('lists each name with its count of activities, in the order given', () => {
  render([ELODIE, ANNA, ANA])
  const listed = texts().filter((text) => ['Ana', 'Anna', 'élodie'].includes(text))
  expect(listed).toEqual(['élodie', 'Anna', 'Ana'])
  expect(texts()).toEqual(expect.arrayContaining(['4 activities', '1 activity', '0 activities']))
})

test('says there is no one yet when there is no name', () => {
  render([])
  expect(texts()).toContain('No one yet.')
})

test('a tap on a row or on its ⋮ opens the menu with Rename and Delete', async () => {
  render([ANA])
  await press('Actions for Ana')
  expect(pressable('Rename', menu())).toBeDefined()
  expect(pressable('Delete', menu())).toBeDefined()
  await press('Close menu')
  expect(menu()).toBeUndefined()
  await press('Companion actions')
  expect(pressable('Delete', menu())).toBeDefined()
})

describe('renaming', () => {
  test('opens a sheet with the name in its box, Rename disabled while the name is blank or unchanged', async () => {
    render([ANA])
    await openRename('Ana')
    expect(present).toHaveBeenCalled()
    expect(nameBox().props.value).toBe('Ana')
    expect(renameButton().props.disabled).toBe(true)
    type('  ')
    expect(renameButton().props.disabled).toBe(true)
    type(' Ana ')
    expect(renameButton().props.disabled).toBe(true)
    type('ana')
    expect(renameButton().props.disabled).toBe(false)
  })

  test('the sheet quotes the name it renames, which the box may no longer hold', async () => {
    render([ANA])
    await openRename('Ana')
    type('Ana B.')
    expect(sheet().findAllByType(Text).map((node) => [node.props.children].flat().join(''))).toEqual(
      expect.arrayContaining(['Rename companion', '"Ana"']),
    )
  })

  test('renames, closes the sheet and confirms it', async () => {
    render([ANA])
    await openRename('Ana')
    type('Ana B.')
    await press('Rename', sheet())
    expect(changes.rename).toHaveBeenCalledWith(1, 'Ana B.')
    expect(dismiss).toHaveBeenCalled()
    expect(showToast).toHaveBeenCalledWith('Companion renamed')
  })

  test('a name another holds asks to merge, quoting both names', async () => {
    changes.rename.mockResolvedValue({ kind: 'taken', id: 1 })
    render([ANA, ANNA])
    await openRename('Anna')
    type('ana')
    await press('Rename', sheet())
    expect(lastAlert().title).toBe('Merge companion')
    expect(lastAlert().message).toBe('Merge "Anna" into "Ana"? Every activity with "Anna" will list "Ana".')
    await choose('Merge')
    expect(changes.merge).toHaveBeenCalledWith(2, 1)
    expect(dismiss).toHaveBeenCalled()
    expect(showToast).toHaveBeenCalledWith('Companion merged')
  })

  test('a name held by one the list does not know yet asks to merge into it, quoting the name typed', async () => {
    changes.rename.mockResolvedValue({ kind: 'taken', id: 9 })
    render([ANNA])
    await openRename('Anna')
    type(' Zoé ')
    await press('Rename', sheet())
    expect(lastAlert().message).toBe('Merge "Anna" into "Zoé"? Every activity with "Anna" will list "Zoé".')
    await choose('Merge')
    expect(changes.merge).toHaveBeenCalledWith(2, 9)
  })

  test('Cancel on the merge changes nothing and keeps the sheet open', async () => {
    changes.rename.mockResolvedValue({ kind: 'taken', id: 1 })
    render([ANA, ANNA])
    await openRename('Anna')
    type('Ana')
    await press('Rename', sheet())
    await choose('Cancel')
    expect(changes.merge).not.toHaveBeenCalled()
    expect(dismiss).not.toHaveBeenCalled()
    expect(showToast).not.toHaveBeenCalled()
  })

  test('a rename that fails says so and keeps the sheet open', async () => {
    changes.rename.mockRejectedValue(new Error('disk'))
    render([ANA])
    await openRename('Ana')
    type('Ana B.')
    await press('Rename', sheet())
    expect(showToast).toHaveBeenCalledWith('Could not rename the companion')
    expect(dismiss).not.toHaveBeenCalled()
  })

  test('a merge that fails says so', async () => {
    changes.rename.mockResolvedValue({ kind: 'taken', id: 1 })
    changes.merge.mockRejectedValue(new Error('disk'))
    render([ANA, ANNA])
    await openRename('Anna')
    type('Ana')
    await press('Rename', sheet())
    await choose('Merge')
    expect(showToast).toHaveBeenCalledWith('Could not merge the companion')
  })

  test('the sheet opened again holds the name again, not the text left in it', async () => {
    render([ANA])
    await openRename('Ana')
    type('Typo')
    await act(async () => sheet().props.onDismiss())
    await openRename('Ana')
    expect(nameBox().props.value).toBe('Ana')
  })
})

describe('deleting', () => {
  test('asks, quoting the name and giving its count of activities', async () => {
    render([ANA])
    await press('Actions for Ana')
    await press('Delete', menu())
    expect(lastAlert().title).toBe('Delete companion')
    expect(lastAlert().message).toBe('Delete "Ana"? "Ana" is removed from 4 activities. The activities are kept.')
  })

  test('Delete deletes it and confirms it', async () => {
    render([ANA])
    await press('Actions for Ana')
    await press('Delete', menu())
    await choose('Delete')
    expect(changes.remove).toHaveBeenCalledWith(1)
    expect(showToast).toHaveBeenCalledWith('Companion deleted')
  })

  test('Cancel changes nothing', async () => {
    render([ANA])
    await press('Actions for Ana')
    await press('Delete', menu())
    await choose('Cancel')
    expect(changes.remove).not.toHaveBeenCalled()
    expect(showToast).not.toHaveBeenCalled()
  })

  test('a delete that fails says so', async () => {
    changes.remove.mockRejectedValue(new Error('disk'))
    render([ANA])
    await press('Actions for Ana')
    await press('Delete', menu())
    await choose('Delete')
    expect(showToast).toHaveBeenCalledWith('Could not delete the companion')
  })
})
